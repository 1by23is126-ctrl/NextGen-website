from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import asyncio
import csv
import io
import logging
import os
import re
import time
import uuid
from collections import defaultdict
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Literal, Optional
from urllib.parse import urlparse

import bcrypt
import jwt
from fastapi import APIRouter, Depends, FastAPI, File, Form, HTTPException, Request, Response, UploadFile
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, EmailStr, Field, field_validator
from pymongo import UpdateOne
from pymongo.errors import PyMongoError
from starlette.datastructures import MutableHeaders
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.gzip import GZipMiddleware

try:
    from .analytics_utils import (
        aggregate_dashboard,
        classify_device,
        classify_referrer,
        compute_visitor_hash,
        is_bot_user_agent,
    )
    from .db_adapter import init_database
    from .media_utils import (
        MediaStorage,
        build_webp_variants_with_pillow,
        compute_sha256,
        find_media_references,
        inspect_image_bytes,
        read_upload_bounded,
        sanitize_filename,
    )
except ImportError:
    from analytics_utils import (
        aggregate_dashboard,
        classify_device,
        classify_referrer,
        compute_visitor_hash,
        is_bot_user_agent,
    )
    from db_adapter import init_database
    from media_utils import (
        MediaStorage,
        build_webp_variants_with_pillow,
        compute_sha256,
        find_media_references,
        inspect_image_bytes,
        read_upload_bounded,
        sanitize_filename,
    )

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------- DB ----------
mongo_url = os.environ.get("MONGO_URL", "").strip()
db_name = os.environ.get("DB_NAME", "nextgen_interiors")
db_init_error: Optional[str] = None
client = None
db = None

if not mongo_url:
    db_init_error = "MONGO_URL environment variable is not configured."
    logger.error(db_init_error)
else:
    client, db, db_init_error = init_database(mongo_url, db_name)
    if db_init_error:
        logger.error(db_init_error)

media_store = MediaStorage()


def get_db():
    if db is None:
        raise HTTPException(
            status_code=503,
            detail=db_init_error or "Database connection is not initialized.",
        )
    return db


# ---------- Rate Limiting ----------
class SlidingRateLimiter:
    def __init__(self):
        self._buckets: Dict[str, List[float]] = defaultdict(list)

    def check(self, key: str, limit: int, window_seconds: int) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        entries = [t for t in self._buckets[key] if t > cutoff]
        if len(self._buckets) > 2000:
            stale = [k for k, vals in self._buckets.items() if not vals or vals[-1] < cutoff]
            for sk in stale:
                del self._buckets[sk]
        if len(entries) >= limit:
            self._buckets[key] = entries
            raise HTTPException(status_code=429, detail="Too many requests. Please wait a moment and try again.")
        entries.append(now)
        self._buckets[key] = entries


rate_limiter = SlidingRateLimiter()
TRUST_PROXY = os.environ.get("TRUST_PROXY", "").lower() == "true" or bool(os.environ.get("RENDER"))


def get_client_ip(request: Request) -> str:
    if TRUST_PROXY:
        fwd = request.headers.get("X-Forwarded-For", "").split(",")[-1].strip()
        if fwd:
            return fwd
    return request.client.host if request.client else "0.0.0.0"


PRODUCTION_CORS_ORIGINS = (
    "https://next-gen-website-rho.vercel.app",
)


def get_allowed_origins() -> List[str]:
    env_origins = [
        origin.strip().rstrip("/")
        for origin in os.environ.get(
            "CORS_ORIGINS",
            "http://localhost:3000,http://localhost:3001,http://localhost:3002,http://127.0.0.1:3000,http://127.0.0.1:3001,http://127.0.0.1:3002,https://next-gen-website-rho.vercel.app",
        ).split(",")
        if origin.strip() and origin.strip() != "*"
    ]
    merged: List[str] = []
    for origin in [*env_origins, *PRODUCTION_CORS_ORIGINS]:
        clean = origin.strip().rstrip("/")
        if clean and clean not in merged:
            merged.append(clean)
    return merged


def cors_headers_for_request(request: Request) -> Dict[str, str]:
    origin = (request.headers.get("Origin") or "").strip().rstrip("/")
    if origin and origin in set(get_allowed_origins()):
        return {
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Credentials": "true",
            "Vary": "Origin",
        }
    return {}


def verify_cookie_csrf(request: Request) -> None:
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return
    if not request.cookies.get("access_token"):
        return
    origin = (request.headers.get("Origin") or "").rstrip("/")
    referer = request.headers.get("Referer") or ""
    allowed = set(get_allowed_origins())
    if origin:
        if origin not in allowed:
            raise HTTPException(status_code=403, detail="Cross-site request blocked")
        return
    if referer:
        parsed_ref = f"{urlparse(referer).scheme}://{urlparse(referer).netloc}".rstrip("/")
        if parsed_ref not in allowed:
            raise HTTPException(status_code=403, detail="Cross-site request blocked")


# ---------- Auth helpers ----------
JWT_ALGORITHM = "HS256"
IS_HTTPS_COOKIE = (
    os.environ.get("COOKIE_SECURE", "").lower() == "true"
    or os.environ.get("ENVIRONMENT", "").lower() == "production"
    or bool(os.environ.get("RENDER"))
)


def get_jwt_secret() -> str:
    secret = os.environ.get("JWT_SECRET", "").strip()
    if len(secret) < 32:
        raise RuntimeError("JWT_SECRET must be configured with at least 32 characters.")
    return secret


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception as exc:
        logger.warning("Password verification failed: %s", exc)
        return False


def create_access_token(user_id: str, email: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "email": email,
        "iat": now.timestamp(),
        "exp": now + timedelta(hours=8),
        "type": "access",
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def extract_token(request: Request) -> Optional[str]:
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return auth[7:]
    return request.cookies.get("access_token")


async def resolve_optional_admin(request: Request) -> Optional[dict]:
    token = extract_token(request)
    if not token:
        return None
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            return None
        active_db = get_db()
        user = await active_db.users.find_one({"id": payload["sub"]})
        if not user or user.get("role") != "admin":
            return None
        revoked_before = user.get("tokens_revoked_before")
        if revoked_before and payload.get("iat") and float(payload["iat"]) < float(revoked_before):
            return None
        user.pop("password_hash", None)
        user.pop("_id", None)
        return user
    except Exception:
        return None


async def get_current_user(request: Request) -> dict:
    verify_cookie_csrf(request)
    token = extract_token(request)
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        active_db = get_db()
        user = await active_db.users.find_one({"id": payload["sub"]})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        if user.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Admin access required")
        revoked_before = user.get("tokens_revoked_before")
        if revoked_before and payload.get("iat") and float(payload["iat"]) < float(revoked_before):
            raise HTTPException(status_code=401, detail="Session revoked")
        user.pop("password_hash", None)
        user.pop("_id", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ---------- Validators & Helpers ----------
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
ALLOWED_LEAD_STATUSES = {"new", "contacted", "scheduled", "completed", "closed", "qualified"}


def validate_safe_image_url(value: str) -> str:
    v = (value or "").strip()
    if not v:
        return v
    if v.startswith("/assets/") or v.startswith("/api/media/"):
        if ".." in v:
            raise ValueError("Invalid media path")
        return v
    parsed = urlparse(v)
    if parsed.scheme in ("https", "http") and parsed.netloc:
        return v
    raise ValueError("Image URL must use https://, /assets/, or /api/media/")


def extract_media_id(url: Optional[str]) -> Optional[str]:
    if not url:
        return None
    m = re.search(r"/api/media/([a-fA-F0-9-]+)", url)
    return m.group(1) if m else None


def csv_safe(val: Any) -> str:
    s = "" if val is None else str(val)
    stripped = s.lstrip(" \t\r\n")
    if (s and s[0] in ("=", "+", "-", "@", "\t", "\r", "\n")) or (stripped and stripped[0] in ("=", "+", "-", "@")):
        return f"'{s}"
    return s


# ---------- Models ----------
class LoginInput(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=256)


class LeadCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=160)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=40)
    project_type: Optional[str] = Field(default=None, max_length=120)
    budget: Optional[str] = Field(default=None, max_length=120)
    timeline: Optional[str] = Field(default=None, max_length=120)
    location: Optional[str] = Field(default=None, max_length=160)
    preferred_date: Optional[str] = Field(default=None, max_length=40)
    message: Optional[str] = Field(default=None, max_length=4000)
    source: Optional[str] = Field(default="contact", max_length=40)


class Lead(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    phone: str
    project_type: Optional[str] = None
    budget: Optional[str] = None
    timeline: Optional[str] = None
    location: Optional[str] = None
    preferred_date: Optional[str] = None
    message: Optional[str] = None
    source: Optional[str] = "contact"
    status: str = "new"  # new | contacted | scheduled | completed | closed
    notes: str = ""
    created_at: str = Field(default_factory=utc_now_iso)
    updated_at: str = Field(default_factory=utc_now_iso)


class LeadUpdate(BaseModel):
    status: Optional[str] = None
    preferred_date: Optional[str] = Field(default=None, max_length=40)
    notes: Optional[str] = Field(default=None, max_length=10000)


class BlogPostCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=240)
    slug: str = Field(..., min_length=2, max_length=200)
    excerpt: str = Field(..., min_length=2, max_length=600)
    cover_image: str = Field(..., min_length=4, max_length=1000)
    content: str = Field(..., min_length=2, max_length=50000)
    category: str = Field(..., min_length=2, max_length=100)
    read_time: Optional[int] = Field(default=5, ge=1, le=120)
    author: Optional[str] = Field(default="NextGen Studio", max_length=120)
    published: bool = True

    @field_validator("slug")
    @classmethod
    def check_blog_slug(cls, v: str) -> str:
        s = v.strip().lower()
        if not SLUG_RE.match(s):
            raise ValueError("Slug must contain lowercase letters, numbers, and hyphens only")
        return s

    @field_validator("cover_image")
    @classmethod
    def check_cover_url(cls, v: str) -> str:
        return validate_safe_image_url(v)


class BlogPost(BlogPostCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=utc_now_iso)
    updated_at: str = Field(default_factory=utc_now_iso)


class GalleryItem(BaseModel):
    media_id: Optional[str] = None
    src: str = Field(..., min_length=1, max_length=1000)
    alt: str = Field(default="", max_length=320)
    caption: str = Field(default="", max_length=500)
    width: Optional[int] = None
    height: Optional[int] = None
    order: int = 0

    @field_validator("src")
    @classmethod
    def check_src(cls, v: str) -> str:
        return validate_safe_image_url(v)


class TimelinePhase(BaseModel):
    phase: str = Field(..., min_length=1, max_length=120)
    duration: str = Field(..., min_length=1, max_length=80)


class ProjectCreate(BaseModel):
    slug: str = Field(..., min_length=2, max_length=200)
    title: str = Field(..., min_length=2, max_length=240)
    category: str = Field(default="residence", min_length=2, max_length=80)
    status: Literal["draft", "published"] = "published"
    sort_order: int = 0
    featured: bool = False
    location: str = Field(..., min_length=2, max_length=180)
    year: int = Field(default=2025, ge=1990, le=2100)
    area: str = Field(default="", max_length=80)
    duration: str = Field(default="", max_length=80)
    cover_image: str = Field(..., min_length=2, max_length=1000)
    cover_media_id: Optional[str] = None
    cover_width: Optional[int] = None
    cover_height: Optional[int] = None
    cover_alt: str = Field(default="", max_length=320)
    gallery: List[str] = []
    gallery_meta: List[GalleryItem] = []
    overview: str = Field(default="", max_length=3000)
    challenge: str = Field(default="", max_length=3000)
    concept: str = Field(default="", max_length=3000)
    materials: List[str] = []
    timeline_phases: List[TimelinePhase] = []
    testimonial_quote: Optional[str] = Field(default=None, max_length=1500)
    testimonial_author: Optional[str] = Field(default=None, max_length=200)

    @field_validator("slug")
    @classmethod
    def check_slug(cls, v: str) -> str:
        s = v.strip().lower()
        if not SLUG_RE.match(s):
            raise ValueError("Slug must contain lowercase letters, numbers, and hyphens only")
        return s

    @field_validator("cover_image")
    @classmethod
    def check_cover(cls, v: str) -> str:
        return validate_safe_image_url(v)

    @field_validator("gallery")
    @classmethod
    def check_gallery_urls(cls, items: List[str]) -> List[str]:
        return [validate_safe_image_url(i) for i in items if i and i.strip()]


class ProjectPatch(BaseModel):
    status: Optional[Literal["draft", "published"]] = None
    featured: Optional[bool] = None
    sort_order: Optional[int] = None


class ProjectReorderInput(BaseModel):
    ordered_ids: List[str] = Field(..., min_length=1)


class Project(ProjectCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=utc_now_iso)
    updated_at: str = Field(default_factory=utc_now_iso)


class MediaVariant(BaseModel):
    key: str
    url: str
    width: int
    height: int
    bytes: int
    mime_type: str


class MediaAsset(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    alt: str = ""
    caption: str = ""
    mime_type: str
    storage_backend: Literal["s3", "gridfs"] = "gridfs"
    width: int
    height: int
    bytes: int
    sha256: str
    url: str
    variants: Dict[str, MediaVariant] = {}
    project_ids: List[str] = []
    tags: List[str] = []
    created_at: str = Field(default_factory=utc_now_iso)
    updated_at: str = Field(default_factory=utc_now_iso)


class MediaUpdate(BaseModel):
    alt: Optional[str] = Field(default=None, max_length=320)
    caption: Optional[str] = Field(default=None, max_length=500)
    tags: Optional[List[str]] = None
    project_ids: Optional[List[str]] = None


class AnalyticsEventIn(BaseModel):
    session_id: str = Field(..., min_length=4, max_length=64)
    path: str = Field(..., min_length=1, max_length=300)
    project_slug: Optional[str] = Field(default=None, max_length=200)
    event_type: Literal["page_view", "project_view", "consultation_start", "lead_submit"] = "page_view"
    referrer: Optional[str] = Field(default=None, max_length=500)
    utm_source: Optional[str] = Field(default=None, max_length=100)
    viewport_width: Optional[int] = Field(default=None, ge=100, le=10000)


# ---------- Project Normalization & Sync Helpers ----------
async def normalize_project_payload(raw: Dict[str, Any], active_db: Optional[Any] = None) -> Dict[str, Any]:
    data = dict(raw)
    gallery_meta = list(data.get("gallery_meta") or [])
    gallery = list(data.get("gallery") or [])

    if gallery_meta:
        gallery_meta = sorted(gallery_meta, key=lambda item: item.get("order", 0))
        cleaned_meta: List[Dict[str, Any]] = []
        for idx, item in enumerate(gallery_meta):
            entry = dict(item)
            entry["order"] = idx
            extracted_id = extract_media_id(entry.get("src"))
            entry["media_id"] = extracted_id or entry.get("media_id")
            if active_db is not None and entry.get("media_id") and (not entry.get("width") or not entry.get("height")):
                m_doc = await active_db.media.find_one({"id": entry["media_id"]}, {"_id": 0})
                if m_doc:
                    entry["width"] = m_doc.get("width")
                    entry["height"] = m_doc.get("height")
            cleaned_meta.append(entry)
        data["gallery_meta"] = cleaned_meta
        data["gallery"] = [item["src"] for item in cleaned_meta]
    elif gallery:
        cleaned_meta = []
        for idx, src in enumerate(gallery):
            mid = extract_media_id(src)
            w_val = None
            h_val = None
            if active_db is not None and mid:
                m_doc = await active_db.media.find_one({"id": mid}, {"_id": 0})
                if m_doc:
                    w_val, h_val = m_doc.get("width"), m_doc.get("height")
            cleaned_meta.append({
                "media_id": mid,
                "src": src,
                "alt": "",
                "caption": "",
                "width": w_val,
                "height": h_val,
                "order": idx,
            })
        data["gallery_meta"] = cleaned_meta

    cover_extracted = extract_media_id(data.get("cover_image"))
    data["cover_media_id"] = cover_extracted
    if active_db is not None and cover_extracted and (not data.get("cover_width") or not data.get("cover_height")):
        c_doc = await active_db.media.find_one({"id": cover_extracted}, {"_id": 0})
        if c_doc:
            data["cover_width"] = c_doc.get("width")
            data["cover_height"] = c_doc.get("height")
    elif not cover_extracted:
        data["cover_width"] = data.get("cover_width")
        data["cover_height"] = data.get("cover_height")
    return data


async def sync_media_project_links(active_db: Any, project_id: str, project_doc: Dict[str, Any]) -> None:
    linked_ids = set()
    if project_doc.get("cover_media_id"):
        linked_ids.add(project_doc["cover_media_id"])
    for item in project_doc.get("gallery_meta") or []:
        if item.get("media_id"):
            linked_ids.add(item["media_id"])

    # Unlink media removed from this project and link current assets
    async for m_doc in active_db.media.find({"project_ids": project_id}, {"_id": 0}):
        if m_doc.get("id") not in linked_ids:
            await active_db.media.update_one({"id": m_doc["id"]}, {"$pull": {"project_ids": project_id}})
    for mid in linked_ids:
        await active_db.media.update_one({"id": mid}, {"$addToSet": {"project_ids": project_id}})


_startup_seeded = False
_seed_lock = asyncio.Lock()


async def ensure_seeded_on_demand() -> None:
    global _startup_seeded
    if _startup_seeded or db is None:
        return
    async with _seed_lock:
        if _startup_seeded or db is None:
            return
        await seed_admin()
        await seed_data()
        _startup_seeded = True


# ---------- App ----------
@asynccontextmanager
async def lifespan(app_instance: FastAPI):
    global _startup_seeded
    try:
        get_jwt_secret()
    except RuntimeError as exc:
        logger.error("JWT configuration issue: %s", exc)
    if db is not None:
        try:
            await db.users.create_index("email", unique=True)
            await db.projects.create_index("slug", unique=True)
            await db.projects.create_index([("status", 1), ("sort_order", 1), ("year", -1)])
            await db.blog_posts.create_index("slug", unique=True)
            await db.leads.create_index("created_at")
            await db.leads.create_index("status")
            await db.media.create_index("created_at")
            await db.analytics_events.create_index("timestamp")
            await db.analytics_events.create_index([("event_type", 1), ("timestamp", -1)])
            await seed_admin()
            await seed_data()
            _startup_seeded = True
            logger.info("Startup complete (storage=%s, sqlite=%s)", media_store.backend_name, getattr(db, "is_sqlite", False))
        except Exception as exc:
            logger.warning("Database startup tasks skipped: %s", exc)
    else:
        logger.error("Skipping startup tasks: %s", db_init_error)
    yield
    if client is not None:
        client.close()


app = FastAPI(title="NextGen Interiors API", lifespan=lifespan)
api_router = APIRouter(prefix="/api")


@app.exception_handler(HTTPException)
async def http_exception_with_cors(request: Request, exc: HTTPException):
    headers = {**(exc.headers or {}), **cors_headers_for_request(request)}
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail}, headers=headers)


@app.exception_handler(PyMongoError)
async def pymongo_exception_handler(request: Request, exc: PyMongoError):
    logger.error("MongoDB operation failed on %s: %s", request.url.path, type(exc).__name__)
    return JSONResponse(
        status_code=503,
        content={"detail": f"Database temporarily unavailable: {type(exc).__name__}"},
        headers=cors_headers_for_request(request),
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s", request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
        headers=cors_headers_for_request(request),
    )


@api_router.get("/")
async def root():
    return {"name": "NextGen Interiors API", "version": "2.0.0"}


@api_router.get("/health")
async def health():
    if client is None or db is None:
        raise HTTPException(
            status_code=503,
            detail=db_init_error or "Database client not initialized.",
        )
    try:
        await client.admin.command("ping")
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unreachable: {type(exc).__name__}")
    return {
        "status": "ok",
        "database": "connected",
        "media_storage": media_store.backend_name,
    }


# ---------- Auth ----------
@api_router.post("/auth/login")
async def login(data: LoginInput, request: Request, response: Response):
    rate_limiter.check(f"login:{get_client_ip(request)}", limit=15, window_seconds=60)
    active_db = get_db()
    await ensure_seeded_on_demand()
    email = data.email.lower().strip()
    user = await active_db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["id"], user["email"])
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=IS_HTTPS_COOKIE,
        samesite="none" if IS_HTTPS_COOKIE else "lax",
        max_age=8 * 3600,
        path="/",
    )
    return {
        "token": token,
        "user": {"id": user["id"], "email": user["email"], "name": user.get("name"), "role": user.get("role")},
    }


@api_router.post("/auth/logout")
async def logout(response: Response, revoke_all: bool = False, user: dict = Depends(get_current_user)):
    if revoke_all:
        active_db = get_db()
        await active_db.users.update_one(
            {"id": user["id"]},
            {"$set": {"tokens_revoked_before": datetime.now(timezone.utc).timestamp()}},
        )
    response.delete_cookie(
        "access_token",
        path="/",
        secure=IS_HTTPS_COOKIE,
        samesite="none" if IS_HTTPS_COOKIE else "lax",
    )
    return {"success": True}


@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


# ---------- Analytics ----------
@api_router.post("/analytics/events", status_code=202)
async def record_analytics_event(payload: AnalyticsEventIn, request: Request):
    rate_limiter.check(f"analytics:{get_client_ip(request)}", limit=120, window_seconds=60)
    ua = request.headers.get("User-Agent", "")
    if payload.path.startswith("/admin") or is_bot_user_agent(ua):
        return {"recorded": False}

    active_db = get_db()
    salt = os.environ.get("JWT_SECRET", "nextgen-analytics-salt")
    vhash = compute_visitor_hash(get_client_ip(request), ua, salt)
    own_hosts = ("nextgeninteriors", "next-gen-website", "localhost", "127.0.0.1")
    ref_src = classify_referrer(payload.referrer, payload.utm_source, own_hosts)
    device = classify_device(payload.viewport_width, ua)

    doc = {
        "id": str(uuid.uuid4()),
        "session_id": payload.session_id,
        "visitor_hash": vhash,
        "path": payload.path,
        "project_slug": payload.project_slug,
        "event_type": payload.event_type,
        "referrer_source": ref_src,
        "device_type": device,
        "timestamp": utc_now_iso(),
    }
    await active_db.analytics_events.insert_one(doc)
    return {"recorded": True}


@api_router.get("/admin/dashboard")
@api_router.get("/admin/analytics")
async def admin_dashboard(
    range: str = "30d",
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    user: dict = Depends(get_current_user),
):
    active_db = get_db()
    return await aggregate_dashboard(active_db, range_key=range, date_from=date_from, date_to=date_to)


# ---------- Leads & Consultations ----------
@api_router.post("/leads", response_model=Lead)
async def create_lead(data: LeadCreate, request: Request):
    rate_limiter.check(f"leads:{get_client_ip(request)}", limit=20, window_seconds=600)
    active_db = get_db()
    norm_email = str(data.email).strip().lower()
    norm_source = (data.source or "contact").strip().lower()

    # Prevent accidental duplicate form submissions within a 5-minute window
    cutoff = (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat()
    recent = await active_db.leads.find(
        {"email": norm_email, "created_at": {"$gte": cutoff}},
        {"_id": 0},
    ).sort("created_at", -1).to_list(length=5)
    for existing in recent:
        if (existing.get("source") or "contact").lower() == norm_source and (existing.get("message") or "").strip() == (data.message or "").strip():
            return Lead(**existing)

    lead_payload = data.model_dump()
    lead_payload["email"] = norm_email
    lead_payload["source"] = norm_source
    lead = Lead(**lead_payload)
    await active_db.leads.insert_one(lead.model_dump())

    # Also record conversion event for analytics accuracy without failing submission
    try:
        salt = os.environ.get("JWT_SECRET", "nextgen-analytics-salt")
        ua = request.headers.get("User-Agent", "")
        await active_db.analytics_events.insert_one({
            "id": str(uuid.uuid4()),
            "session_id": f"lead-{lead.id[:12]}",
            "visitor_hash": compute_visitor_hash(get_client_ip(request), ua, salt),
            "path": "/consultation" if norm_source == "consultation" else "/contact",
            "project_slug": None,
            "event_type": "lead_submit",
            "referrer_source": "direct",
            "device_type": classify_device(None, ua),
            "timestamp": utc_now_iso(),
        })
    except Exception:
        pass

    return lead


async def _query_leads(
    active_db: Any,
    status: Optional[str] = None,
    source: Optional[str] = None,
    q: Optional[str] = None,
    sort: str = "desc",
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
) -> List[Lead]:
    direction = 1 if sort == "asc" else -1
    docs = await active_db.leads.find({}, {"_id": 0}).sort("created_at", direction).to_list(length=5000)

    out: List[Lead] = []
    q_lower = q.strip().lower() if q else ""
    for doc in docs:
        raw_status = doc.get("status", "new")
        # Normalize legacy 'qualified' seamlessly while matching filters
        norm_status = "scheduled" if raw_status == "qualified" else raw_status
        doc["status"] = norm_status

        if status and status != "all" and norm_status != status:
            continue
        if source and source != "all" and (doc.get("source") or "contact") != source:
            continue
        created = str(doc.get("created_at") or "")
        if date_from and created[:10] < date_from:
            continue
        if date_to and created[:10] > date_to:
            continue
        if q_lower:
            haystack = " ".join(
                str(doc.get(k) or "")
                for k in ("name", "email", "phone", "project_type", "location", "message", "notes")
            ).lower()
            if q_lower not in haystack:
                continue
        out.append(Lead(**doc))
    return out


@api_router.get("/leads", response_model=List[Lead])
async def list_leads(
    status: Optional[str] = None,
    source: Optional[str] = None,
    q: Optional[str] = None,
    sort: str = "desc",
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    user: dict = Depends(get_current_user),
):
    active_db = get_db()
    return await _query_leads(active_db, status=status, source=source, q=q, sort=sort, date_from=date_from, date_to=date_to)


@api_router.get("/admin/leads/export.csv")
async def export_leads_csv(
    status: Optional[str] = None,
    source: Optional[str] = None,
    q: Optional[str] = None,
    sort: str = "desc",
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    user: dict = Depends(get_current_user),
):
    active_db = get_db()
    rows = await _query_leads(active_db, status=status, source=source, q=q, sort=sort, date_from=date_from, date_to=date_to)
    buf = io.StringIO()
    buf.write("\ufeff")
    writer = csv.writer(buf)
    writer.writerow([
        "ID",
        "Name",
        "Email",
        "Phone",
        "Source",
        "Status",
        "Project Type",
        "Budget",
        "Timeline",
        "Location",
        "Consultation Date",
        "Requirements",
        "Internal Notes",
        "Submitted At",
    ])
    for item in rows:
        writer.writerow([
            csv_safe(item.id),
            csv_safe(item.name),
            csv_safe(item.email),
            csv_safe(item.phone),
            csv_safe(item.source),
            csv_safe(item.status),
            csv_safe(item.project_type),
            csv_safe(item.budget),
            csv_safe(item.timeline),
            csv_safe(item.location),
            csv_safe(item.preferred_date),
            csv_safe(item.message),
            csv_safe(item.notes),
            csv_safe(item.created_at),
        ])
    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    return Response(
        content=buf.getvalue().encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="nextgen-enquiries-{stamp}.csv"',
            "Cache-Control": "no-store",
        },
    )


@api_router.patch("/leads/{lead_id}", response_model=Lead)
async def update_lead(lead_id: str, payload: LeadUpdate, user: dict = Depends(get_current_user)):
    active_db = get_db()
    doc = await active_db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Lead not found")

    updates: Dict[str, Any] = {"updated_at": utc_now_iso()}
    if payload.status is not None:
        if payload.status not in ALLOWED_LEAD_STATUSES:
            raise HTTPException(status_code=400, detail="Invalid lead status")
        updates["status"] = "scheduled" if payload.status == "qualified" else payload.status
    if payload.preferred_date is not None:
        updates["preferred_date"] = payload.preferred_date
    if payload.notes is not None:
        updates["notes"] = payload.notes

    await active_db.leads.update_one({"id": lead_id}, {"$set": updates})
    doc.update(updates)
    return Lead(**doc)


@api_router.delete("/leads/{lead_id}")
async def delete_lead(lead_id: str, user: dict = Depends(get_current_user)):
    active_db = get_db()
    result = await active_db.leads.delete_one({"id": lead_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Lead not found")
    return {"success": True}


# ---------- Blog ----------
@api_router.get("/admin/blog", response_model=List[BlogPost])
async def admin_list_blog(user: dict = Depends(get_current_user)):
    active_db = get_db()
    cursor = active_db.blog_posts.find({}, {"_id": 0}).sort("created_at", -1)
    return [BlogPost(**doc) async for doc in cursor]


@api_router.get("/blog", response_model=List[BlogPost])
async def list_blog(response: Response, category: Optional[str] = None, limit: int = 50, offset: int = 0):
    active_db = get_db()
    await ensure_seeded_on_demand()
    query: Dict[str, Any] = {"published": True}
    if category and category != "all":
        query["category"] = category
    cursor = active_db.blog_posts.find(query, {"_id": 0}).sort("created_at", -1).skip(max(0, offset)).limit(min(max(1, limit), 100))
    response.headers["Cache-Control"] = "public, max-age=60, stale-while-revalidate=300"
    return [BlogPost(**doc) async for doc in cursor]


@api_router.get("/blog/{slug}", response_model=BlogPost)
async def get_blog(slug: str, response: Response):
    active_db = get_db()
    await ensure_seeded_on_demand()
    doc = await active_db.blog_posts.find_one({"slug": slug, "published": True}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Article not found")
    response.headers["Cache-Control"] = "public, max-age=60, stale-while-revalidate=300"
    return BlogPost(**doc)


@api_router.post("/blog", response_model=BlogPost)
async def create_blog(data: BlogPostCreate, user: dict = Depends(get_current_user)):
    active_db = get_db()
    existing = await active_db.blog_posts.find_one({"slug": data.slug})
    if existing:
        raise HTTPException(status_code=400, detail="Slug already exists")
    post = BlogPost(**data.model_dump())
    await active_db.blog_posts.insert_one(post.model_dump())
    return post


@api_router.put("/blog/{post_id}", response_model=BlogPost)
async def update_blog(post_id: str, data: BlogPostCreate, user: dict = Depends(get_current_user)):
    active_db = get_db()
    doc = await active_db.blog_posts.find_one({"id": post_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Post not found")
    conflict = await active_db.blog_posts.find_one({"slug": data.slug, "id": {"$ne": post_id}})
    if conflict:
        raise HTTPException(status_code=400, detail="Slug already exists")
    update = data.model_dump()
    update["updated_at"] = utc_now_iso()
    await active_db.blog_posts.update_one({"id": post_id}, {"$set": update})
    doc.update(update)
    return BlogPost(**doc)


@api_router.delete("/blog/{post_id}")
async def delete_blog(post_id: str, user: dict = Depends(get_current_user)):
    active_db = get_db()
    result = await active_db.blog_posts.delete_one({"id": post_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Post not found")
    return {"success": True}


# ---------- Projects (Public & Admin CMS) ----------
@api_router.get("/projects", response_model=List[Project])
async def list_projects(
    response: Response,
    category: Optional[str] = None,
    featured: Optional[bool] = None,
    limit: int = 50,
    offset: int = 0,
):
    active_db = get_db()
    await ensure_seeded_on_demand()
    query: Dict[str, Any] = {"status": {"$ne": "draft"}}
    if category and category != "all":
        query["category"] = category
    if featured is not None:
        query["featured"] = featured
    docs = (
        await active_db.projects.find(query, {"_id": 0})
        .sort([("sort_order", 1), ("year", -1)])
        .skip(max(0, offset))
        .limit(min(max(1, limit), 100))
        .to_list(length=100)
    )
    response.headers["Cache-Control"] = "no-cache, must-revalidate"
    return [Project(**doc) for doc in docs]


@api_router.get("/projects/{slug}", response_model=Project)
async def get_project(
    slug: str,
    request: Request,
    response: Response,
    preview: bool = False,
):
    active_db = get_db()
    await ensure_seeded_on_demand()
    doc = await active_db.projects.find_one({"slug": slug}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    if doc.get("status", "published") == "draft":
        admin = await resolve_optional_admin(request) if preview else None
        if not admin:
            raise HTTPException(status_code=404, detail="Project not found")
        response.headers["Cache-Control"] = "no-store"
    else:
        response.headers["Cache-Control"] = "no-cache, must-revalidate"
    return Project(**doc)


@api_router.get("/admin/projects", response_model=List[Project])
async def admin_list_projects(
    status: str = "all",
    category: Optional[str] = None,
    q: Optional[str] = None,
    user: dict = Depends(get_current_user),
):
    active_db = get_db()
    docs = await active_db.projects.find({}, {"_id": 0}).sort([("sort_order", 1), ("year", -1)]).to_list(length=500)
    q_lower = q.strip().lower() if q else ""
    out: List[Project] = []
    for doc in docs:
        st = doc.get("status", "published")
        if status != "all" and st != status:
            continue
        if category and category != "all" and doc.get("category") != category:
            continue
        if q_lower:
            hay = f"{doc.get('title', '')} {doc.get('slug', '')} {doc.get('location', '')}".lower()
            if q_lower not in hay:
                continue
        out.append(Project(**doc))
    return out


@api_router.get("/admin/projects/{project_id}", response_model=Project)
async def admin_get_project(project_id: str, user: dict = Depends(get_current_user)):
    active_db = get_db()
    doc = await active_db.projects.find_one({"$or": [{"id": project_id}, {"slug": project_id}]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    return Project(**doc)


@api_router.post("/admin/projects", response_model=Project)
async def admin_create_project(data: ProjectCreate, user: dict = Depends(get_current_user)):
    active_db = get_db()
    existing = await active_db.projects.find_one({"slug": data.slug})
    if existing:
        raise HTTPException(status_code=400, detail="Project slug already exists")
    payload = await normalize_project_payload(data.model_dump(), active_db)
    if not payload.get("sort_order"):
        existing_all = await active_db.projects.find({}, {"_id": 0, "sort_order": 1}).to_list(length=500)
        max_order = max((int(p.get("sort_order") or 0) for p in existing_all), default=0)
        payload["sort_order"] = max_order + 10 if existing_all else 10
    project = Project(**payload)
    doc = project.model_dump()
    await active_db.projects.insert_one(doc)
    await sync_media_project_links(active_db, project.id, doc)
    return project


@api_router.put("/admin/projects/{project_id}", response_model=Project)
async def admin_update_project(project_id: str, data: ProjectCreate, user: dict = Depends(get_current_user)):
    active_db = get_db()
    doc = await active_db.projects.find_one({"$or": [{"id": project_id}, {"slug": project_id}]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    conflict = await active_db.projects.find_one({"slug": data.slug, "id": {"$ne": doc["id"]}})
    if conflict:
        raise HTTPException(status_code=400, detail="Another project already uses this slug")
    updates = await normalize_project_payload(data.model_dump(), active_db)
    if data.sort_order == 0 and doc.get("sort_order"):
        updates["sort_order"] = doc["sort_order"]
    updates["updated_at"] = utc_now_iso()
    await active_db.projects.update_one({"id": doc["id"]}, {"$set": updates})
    doc.update(updates)
    await sync_media_project_links(active_db, doc["id"], doc)
    return Project(**doc)


@api_router.patch("/admin/projects/{project_id}", response_model=Project)
async def admin_patch_project(project_id: str, payload: ProjectPatch, user: dict = Depends(get_current_user)):
    active_db = get_db()
    doc = await active_db.projects.find_one({"$or": [{"id": project_id}, {"slug": project_id}]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    updates["updated_at"] = utc_now_iso()
    await active_db.projects.update_one({"id": doc["id"]}, {"$set": updates})
    doc.update(updates)
    return Project(**doc)


@api_router.post("/admin/projects/reorder")
async def admin_reorder_projects(payload: ProjectReorderInput, user: dict = Depends(get_current_user)):
    active_db = get_db()
    now = utc_now_iso()
    ops = [
        UpdateOne({"id": pid}, {"$set": {"sort_order": idx * 10, "updated_at": now}})
        for idx, pid in enumerate(payload.ordered_ids)
    ]
    if ops:
        await active_db.projects.bulk_write(ops)
    return {"success": True}


@api_router.delete("/admin/projects/{project_id}")
async def admin_delete_project(project_id: str, user: dict = Depends(get_current_user)):
    active_db = get_db()
    doc = await active_db.projects.find_one({"$or": [{"id": project_id}, {"slug": project_id}]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    real_id = doc["id"]
    await active_db.projects.delete_one({"id": real_id})
    # Safely unlink project_ids on media assets without deleting shared photography
    await active_db.media.update_many({"project_ids": real_id}, {"$pull": {"project_ids": real_id}})
    return {"success": True}


# ---------- Media Library (Persistent S3 / GridFS) ----------
async def _store_media_binary_and_variants(
    active_db: Any,
    media_id: str,
    filename: str,
    raw_bytes: bytes,
    pre_variants: Optional[Dict[int, bytes]] = None,
) -> Dict[str, Any]:
    mime, orig_w, orig_h = inspect_image_bytes(raw_bytes)
    sha = compute_sha256(raw_bytes)
    backend = media_store.backend_name

    orig_key = await media_store.put_blob(active_db, media_id, "original", filename, raw_bytes, mime)
    variants: Dict[str, Dict[str, Any]] = {
        "original": {
            "key": orig_key,
            "url": f"/api/media/{media_id}?v={sha[:8]}",
            "width": orig_w,
            "height": orig_h,
            "bytes": len(raw_bytes),
            "mime_type": mime,
        }
    }

    # Prefer Pillow server-side variants (offloaded off event loop); otherwise validate & store WebP variants
    generated = await asyncio.to_thread(build_webp_variants_with_pillow, raw_bytes, orig_w, orig_h)
    if not generated and pre_variants:
        for tw, vbytes in pre_variants.items():
            if not vbytes or tw >= orig_w:
                continue
            vmime, vw, vh = inspect_image_bytes(vbytes)
            generated[f"w{tw}"] = (vbytes, vw, vh, vmime)

    for vkey, (vbytes, vw, vh, vmime) in generated.items():
        w_num = vkey.lstrip("w")
        stored_key = await media_store.put_blob(
            active_db, media_id, vkey, f"{Path(filename).stem}.webp", vbytes, vmime
        )
        variants[vkey] = {
            "key": stored_key,
            "url": f"/api/media/{media_id}?w={w_num}&v={sha[:8]}",
            "width": vw,
            "height": vh,
            "bytes": len(vbytes),
            "mime_type": vmime,
        }

    return {
        "mime_type": mime,
        "width": orig_w,
        "height": orig_h,
        "bytes": len(raw_bytes),
        "sha256": sha,
        "storage_backend": backend,
        "url": f"/api/media/{media_id}?v={sha[:8]}",
        "variants": variants,
    }


@api_router.get("/admin/media")
async def admin_list_media(
    project_id: Optional[str] = None,
    unused: bool = False,
    q: Optional[str] = None,
    limit: int = 80,
    offset: int = 0,
    user: dict = Depends(get_current_user),
):
    active_db = get_db()
    docs = await active_db.media.find({}, {"_id": 0}).sort("created_at", -1).to_list(length=2000)

    # Compute live usage set from projects & blog posts
    referenced_ids = set()
    async for proj in active_db.projects.find({}, {"_id": 0}):
        if proj.get("cover_media_id"):
            referenced_ids.add(proj["cover_media_id"])
        mid = extract_media_id(proj.get("cover_image"))
        if mid:
            referenced_ids.add(mid)
        for item in proj.get("gallery_meta") or []:
            if isinstance(item, dict):
                m_id = item.get("media_id") or extract_media_id(item.get("src"))
                if m_id:
                    referenced_ids.add(m_id)
        for src in proj.get("gallery") or []:
            m_id = extract_media_id(src)
            if m_id:
                referenced_ids.add(m_id)
    async for post in active_db.blog_posts.find({}, {"_id": 0}):
        for field_val in (post.get("cover_image"), post.get("content")):
            m_id = extract_media_id(str(field_val or ""))
            if m_id:
                referenced_ids.add(m_id)

    q_lower = q.strip().lower() if q else ""
    filtered: List[Dict[str, Any]] = []
    for doc in docs:
        if project_id and project_id != "all" and project_id not in (doc.get("project_ids") or []):
            continue
        if unused and doc.get("id") in referenced_ids:
            continue
        if q_lower:
            hay = f"{doc.get('filename', '')} {doc.get('alt', '')} {doc.get('caption', '')} {' '.join(doc.get('tags') or [])}".lower()
            if q_lower not in hay:
                continue
        doc["in_use"] = doc.get("id") in referenced_ids
        filtered.append(doc)

    total = len(filtered)
    sliced = filtered[max(0, offset) : max(0, offset) + min(max(1, limit), 100)]
    return {"items": sliced, "total": total}


@api_router.post("/admin/media/upload", response_model=MediaAsset)
async def admin_upload_media(
    request: Request,
    file: UploadFile = File(...),
    alt: str = Form(""),
    caption: str = Form(""),
    project_id: Optional[str] = Form(None),
    tags: str = Form(""),
    variant_480: Optional[UploadFile] = File(None),
    variant_960: Optional[UploadFile] = File(None),
    variant_1600: Optional[UploadFile] = File(None),
    user: dict = Depends(get_current_user),
):
    rate_limiter.check(f"media-up:{get_client_ip(request)}", limit=40, window_seconds=60)
    active_db = get_db()
    raw = await read_upload_bounded(file)
    pre_variants: Dict[int, bytes] = {}
    for width_key, vfile in ((480, variant_480), (960, variant_960), (1600, variant_1600)):
        if vfile is not None:
            vbytes = await read_upload_bounded(vfile)
            if vbytes:
                pre_variants[width_key] = vbytes

    media_id = str(uuid.uuid4())
    clean_name = sanitize_filename(file.filename or "photograph.jpg")
    stored = await _store_media_binary_and_variants(active_db, media_id, clean_name, raw, pre_variants)
    tag_list = [t.strip() for t in tags.split(",") if t.strip()] if tags else []
    project_ids = [project_id.strip()] if project_id and project_id.strip() else []

    asset = MediaAsset(
        id=media_id,
        filename=clean_name,
        alt=alt.strip(),
        caption=caption.strip(),
        project_ids=project_ids,
        tags=tag_list,
        **stored,
    )
    await active_db.media.insert_one(asset.model_dump())
    return asset


@api_router.post("/admin/media/bulk")
async def admin_bulk_upload_media(
    request: Request,
    files: List[UploadFile] = File(...),
    project_id: Optional[str] = Form(None),
    user: dict = Depends(get_current_user),
):
    rate_limiter.check(f"media-bulk:{get_client_ip(request)}", limit=15, window_seconds=60)
    if len(files) > 20:
        raise HTTPException(status_code=400, detail="Maximum 20 photographs per bulk upload")
    active_db = get_db()
    uploaded: List[Dict[str, Any]] = []
    errors: List[Dict[str, str]] = []
    project_ids = [project_id.strip()] if project_id and project_id.strip() else []

    for f in files:
        clean_name = sanitize_filename(f.filename or "photograph.jpg")
        try:
            raw = await read_upload_bounded(f)
            media_id = str(uuid.uuid4())
            stored = await _store_media_binary_and_variants(active_db, media_id, clean_name, raw)
            asset = MediaAsset(
                id=media_id,
                filename=clean_name,
                alt="",
                caption="",
                project_ids=project_ids,
                tags=[],
                **stored,
            )
            doc = asset.model_dump()
            await active_db.media.insert_one(doc)
            uploaded.append(doc)
        except HTTPException as exc:
            errors.append({"filename": clean_name, "error": str(exc.detail)})
        except Exception as exc:
            errors.append({"filename": clean_name, "error": str(exc)})

    return {"uploaded": uploaded, "errors": errors}


@api_router.patch("/admin/media/{media_id}", response_model=MediaAsset)
async def admin_update_media(media_id: str, payload: MediaUpdate, user: dict = Depends(get_current_user)):
    active_db = get_db()
    doc = await active_db.media.find_one({"id": media_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Media asset not found")
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    updates["updated_at"] = utc_now_iso()
    await active_db.media.update_one({"id": media_id}, {"$set": updates})
    doc.update(updates)

    # Propagate alt/caption updates cleanly to referencing projects
    if payload.alt is not None or payload.caption is not None:
        media_prefix = f"/api/media/{media_id}"
        async for proj in active_db.projects.find({}, {"_id": 0}):
            changed = False
            p_updates: Dict[str, Any] = {}
            if payload.alt is not None and (
                proj.get("cover_media_id") == media_id or media_prefix in str(proj.get("cover_image") or "")
            ):
                p_updates["cover_alt"] = payload.alt
                changed = True
            g_meta = list(proj.get("gallery_meta") or [])
            for item in g_meta:
                if isinstance(item, dict) and (
                    item.get("media_id") == media_id or media_prefix in str(item.get("src") or "")
                ):
                    if payload.alt is not None:
                        item["alt"] = payload.alt
                    if payload.caption is not None:
                        item["caption"] = payload.caption
                    changed = True
            if changed:
                p_updates["gallery_meta"] = g_meta
                p_updates["updated_at"] = utc_now_iso()
                await active_db.projects.update_one({"id": proj["id"]}, {"$set": p_updates})

    return MediaAsset(**doc)


@api_router.post("/admin/media/{media_id}/replace", response_model=MediaAsset)
async def admin_replace_media(
    request: Request,
    media_id: str,
    file: UploadFile = File(...),
    variant_480: Optional[UploadFile] = File(None),
    variant_960: Optional[UploadFile] = File(None),
    variant_1600: Optional[UploadFile] = File(None),
    user: dict = Depends(get_current_user),
):
    rate_limiter.check(f"media-rep:{get_client_ip(request)}", limit=30, window_seconds=60)
    active_db = get_db()
    doc = await active_db.media.find_one({"id": media_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Media asset not found")

    old_backend = doc.get("storage_backend", "gridfs")
    old_variants = doc.get("variants") or {}

    raw = await read_upload_bounded(file)
    pre_variants: Dict[int, bytes] = {}
    for width_key, vfile in ((480, variant_480), (960, variant_960), (1600, variant_1600)):
        if vfile is not None:
            vbytes = await read_upload_bounded(vfile)
            if vbytes:
                pre_variants[width_key] = vbytes

    clean_name = sanitize_filename(file.filename or doc.get("filename") or "photograph.jpg")
    stored = await _store_media_binary_and_variants(active_db, media_id, clean_name, raw, pre_variants)
    stored["filename"] = clean_name
    stored["updated_at"] = utc_now_iso()

    await active_db.media.update_one({"id": media_id}, {"$set": stored})

    # Update referencing projects' gallery_meta URL/dimensions so cache-busted ?v= propagates live
    new_url = stored["url"]
    new_w = stored["width"]
    new_h = stored["height"]
    media_prefix = f"/api/media/{media_id}"
    async for proj in active_db.projects.find({}, {"_id": 0}):
        changed = False
        p_updates: Dict[str, Any] = {}
        if proj.get("cover_media_id") == media_id or media_prefix in str(proj.get("cover_image") or ""):
            p_updates["cover_image"] = new_url
            p_updates["cover_media_id"] = media_id
            p_updates["cover_width"] = new_w
            p_updates["cover_height"] = new_h
            changed = True
        g_meta = list(proj.get("gallery_meta") or [])
        for item in g_meta:
            if isinstance(item, dict) and (item.get("media_id") == media_id or media_prefix in str(item.get("src") or "")):
                item["src"] = new_url
                item["width"] = new_w
                item["height"] = new_h
                item["media_id"] = media_id
                changed = True
        if changed:
            p_updates["gallery_meta"] = g_meta
            p_updates["gallery"] = [it["src"] for it in g_meta]
            p_updates["updated_at"] = utc_now_iso()
            await active_db.projects.update_one({"id": proj["id"]}, {"$set": p_updates})

    # Remove superseded blobs after DB references are updated cleanly
    for v in old_variants.values():
        if isinstance(v, dict) and v.get("key"):
            await media_store.delete_blob(active_db, old_backend, v["key"])

    doc.update(stored)
    return MediaAsset(**doc)


@api_router.delete("/admin/media/{media_id}")
async def admin_delete_media(media_id: str, force: bool = False, user: dict = Depends(get_current_user)):
    active_db = get_db()
    doc = await active_db.media.find_one({"id": media_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Media asset not found")

    refs = await find_media_references(active_db, media_id, doc.get("url", ""))
    if refs and not force:
        raise HTTPException(
            status_code=409,
            detail={
                "message": "This photograph is currently used in live projects or articles.",
                "references": refs,
            },
        )

    backend = doc.get("storage_backend", "gridfs")
    for variant in (doc.get("variants") or {}).values():
        if isinstance(variant, dict) and variant.get("key"):
            await media_store.delete_blob(active_db, backend, variant["key"])
    await active_db.media.delete_one({"id": media_id})
    return {"success": True}


@api_router.get("/media/{media_id}")
async def serve_media(
    media_id: str,
    request: Request,
    w: Optional[str] = None,
    v: Optional[str] = None,
):
    active_db = get_db()
    doc = await active_db.media.find_one({"id": media_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Media not found")

    variants = doc.get("variants") or {}
    variant_key = "original"
    if w and w != "original":
        candidate = f"w{w}"
        if candidate in variants:
            variant_key = candidate
    chosen = variants.get(variant_key) or variants.get("original")
    if not chosen:
        raise HTTPException(status_code=404, detail="Media binary missing")

    etag = f'"{doc.get("sha256", media_id)[:16]}-{variant_key}"'
    if request.headers.get("if-none-match") == etag:
        return Response(status_code=304, headers={"ETag": etag})

    data = await media_store.get_blob(active_db, doc.get("storage_backend", "gridfs"), chosen["key"])
    cache_hdr = "public, max-age=31536000, immutable" if v else "public, max-age=3600, must-revalidate"
    return StreamingResponse(
        io.BytesIO(data),
        media_type=chosen.get("mime_type") or doc.get("mime_type") or "application/octet-stream",
        headers={
            "ETag": etag,
            "Cache-Control": cache_hdr,
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'none'",
        },
    )


@api_router.get("/stats")
async def stats(response: Response):
    active_db = get_db()
    pub_count = await active_db.projects.count_documents({"status": {"$ne": "draft"}})
    response.headers["Cache-Control"] = "public, max-age=120, stale-while-revalidate=600"
    return {
        "projects_completed": max(240, 238 + pub_count),
        "years_experience": 12,
        "cities": 14,
        "happy_clients": 320,
    }


class SecurityHeadersAndErrorMiddleware:
    """Pure ASGI middleware applying security headers and converting unhandled errors inside CORSMiddleware."""

    SECURITY_HEADERS = (
        ("X-Content-Type-Options", "nosniff"),
        ("X-Frame-Options", "DENY"),
        ("Referrer-Policy", "strict-origin-when-cross-origin"),
        ("Permissions-Policy", "camera=(), microphone=(), geolocation=()"),
    )

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        response_started = False

        async def send_with_headers(message):
            nonlocal response_started
            if message["type"] == "http.response.start":
                response_started = True
                hdrs = MutableHeaders(scope=message)
                for k, v in self.SECURITY_HEADERS:
                    hdrs.setdefault(k, v)
            await send(message)

        try:
            await self.app(scope, receive, send_with_headers)
        except Exception as exc:
            if response_started:
                raise
            request = Request(scope, receive=receive)
            headers = {
                **{k: v for k, v in self.SECURITY_HEADERS},
                **cors_headers_for_request(request),
            }
            if isinstance(exc, PyMongoError):
                logger.error("MongoDB middleware catch on %s: %s", scope.get("path"), type(exc).__name__)
                res = JSONResponse(
                    status_code=503,
                    content={"detail": f"Database temporarily unavailable: {type(exc).__name__}"},
                    headers=headers,
                )
            else:
                logger.exception("Unhandled error on %s", scope.get("path"))
                res = JSONResponse(
                    status_code=500,
                    content={"detail": "Internal server error"},
                    headers=headers,
                )
            await res(scope, receive, send)


app.include_router(api_router)
app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(SecurityHeadersAndErrorMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=get_allowed_origins(),
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- Seeders ----------
async def seed_admin():
    email = os.environ.get("ADMIN_EMAIL", "").strip().lower()
    password = os.environ.get("ADMIN_PASSWORD", "")
    if not email or not password:
        logger.warning("ADMIN_EMAIL or ADMIN_PASSWORD not set; skipping admin user seeding.")
        return
    existing = await db.users.find_one({"email": email})
    if existing is None:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": email,
            "password_hash": hash_password(password),
            "name": "NextGen Admin",
            "role": "admin",
            "created_at": utc_now_iso(),
        })
        logger.info("Seeded admin account")
    elif not verify_password(password, existing.get("password_hash", "")):
        await db.users.update_one(
            {"email": email},
            {"$set": {"password_hash": hash_password(password)}},
        )
        logger.info("Synchronized admin password from environment")


SEED_PROJECTS = [
    {
        "slug": "shilpa-vijay-residence",
        "title": "Shilpa Vijay's Residence",
        "category": "residence",
        "status": "published",
        "sort_order": 10,
        "location": "Nagarbhavi, Bengaluru",
        "year": 2025,
        "area": "3,800 sq ft",
        "duration": "9 months",
        "cover_image": "/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase.jpg",
        "cover_width": 1024,
        "cover_height": 438,
        "cover_alt": "Shilpa Vijay's Residence, Nagarbhavi — main living pavilion, staircase, and fluted walnut TV wall",
        "gallery": [
            "/assets/projects/shilpa-vijay-residence/02-living-tv-walnut-showcase.jpg",
            "/assets/projects/shilpa-vijay-residence/03-living-dining-vista.jpg",
            "/assets/projects/shilpa-vijay-residence/04-foyer-entrance-elevator.jpg",
            "/assets/projects/shilpa-vijay-residence/05-kitchen-greige-elevation.jpg",
            "/assets/projects/shilpa-vijay-residence/06-utility-balcony-wet-kitchen.jpg",
            "/assets/projects/shilpa-vijay-residence/07-balcony-dining-glimpse.jpg",
            "/assets/projects/shilpa-vijay-residence/08-upper-lounge-study-nook.jpg",
        ],
        "gallery_meta": [
            {"src": "/assets/projects/shilpa-vijay-residence/02-living-tv-walnut-showcase.jpg", "alt": "Shilpa Vijay's Residence, Nagarbhavi — fluted walnut and marble media wall with illuminated glass display", "width": 1024, "height": 438, "order": 0},
            {"src": "/assets/projects/shilpa-vijay-residence/03-living-dining-vista.jpg", "alt": "Shilpa Vijay's Residence, Nagarbhavi — open-plan living and dining perspective with sage fluted niche", "width": 1024, "height": 438, "order": 1},
            {"src": "/assets/projects/shilpa-vijay-residence/04-foyer-entrance-elevator.jpg", "alt": "Shilpa Vijay's Residence, Nagarbhavi — carved timber main entrance and black marble elevator surround", "width": 1024, "height": 576, "order": 2},
            {"src": "/assets/projects/shilpa-vijay-residence/05-kitchen-greige-elevation.jpg", "alt": "Shilpa Vijay's Residence, Nagarbhavi — matte greige modular kitchen with marble backsplash and cove lighting", "width": 1024, "height": 475, "order": 3},
            {"src": "/assets/projects/shilpa-vijay-residence/06-utility-balcony-wet-kitchen.jpg", "alt": "Shilpa Vijay's Residence, Nagarbhavi — utility wet-kitchen balcony with teak open shelving and glass balustrade", "width": 1024, "height": 472, "order": 4},
            {"src": "/assets/projects/shilpa-vijay-residence/07-balcony-dining-glimpse.jpg", "alt": "Shilpa Vijay's Residence, Nagarbhavi — sunlit utility terrace looking into the formal dining room", "width": 1024, "height": 475, "order": 5},
            {"src": "/assets/projects/shilpa-vijay-residence/08-upper-lounge-study-nook.jpg", "alt": "Shilpa Vijay's Residence, Nagarbhavi — upper lounge window seat, curved waterfall desk, and backlit shelving", "width": 1024, "height": 475, "order": 6},
        ],
        "overview": "A multi-level family residence in Nagarbhavi, Bengaluru, shaped around fluted walnut joinery, veined marble surfaces, sage fluted niches, and warm architectural cove lighting.",
        "challenge": "Unify an expansive multi-floor layout — complete with a private elevator, open kitchen, utility terrace, and upper study lounge — into one calm, cohesive material language.",
        "concept": "Continuous warm stone flooring, fluted timber panelling, and concealed linear lighting link every threshold from the carved teak entrance through the bedroom suites.",
        "materials": ["Fluted walnut", "Veined marble", "Matte greige lacquer", "Sage fluted panelling", "Warm cove LED"],
        "timeline_phases": [
            {"phase": "Discovery & Concept", "duration": "4 weeks"},
            {"phase": "Design Development", "duration": "8 weeks"},
            {"phase": "Procurement", "duration": "10 weeks"},
            {"phase": "Execution", "duration": "14 weeks"},
            {"phase": "Styling & Handover", "duration": "2 weeks"},
        ],
        "testimonial_quote": "Every corner of the house feels effortless — from the staircase lighting to the quiet warmth of the kitchen.",
        "testimonial_author": "Shilpa & Vijay, Homeowners · Nagarbhavi",
        "featured": True,
    },
    {
        "slug": "prasad-residence",
        "title": "Prasad's Residence",
        "category": "residence",
        "status": "published",
        "sort_order": 20,
        "location": "Tarikere, Chikkamagaluru",
        "year": 2025,
        "area": "3,400 sq ft",
        "duration": "8 months",
        "cover_image": "/assets/projects/prasad-residence/01-living-lounge-fluted-screen.jpg",
        "cover_width": 2822,
        "cover_height": 1588,
        "cover_alt": "Prasad's Residence, Tarikere — main living lounge with brass fluted-glass screen and botanical relief",
        "gallery": [
            "/assets/projects/prasad-residence/02-living-botanical-relief-wall.jpg",
            "/assets/projects/prasad-residence/03-living-travertine-tv-wall.jpg",
            "/assets/projects/prasad-residence/04-brass-fluted-glass-partition.jpg",
            "/assets/projects/prasad-residence/05-formal-dining-coffered-ceiling.jpg",
            "/assets/projects/prasad-residence/06-dining-walnut-crockery-unit.jpg",
            "/assets/projects/prasad-residence/07-dining-backlit-vanity-console.jpg",
            "/assets/projects/prasad-residence/08-dining-to-living-vista.jpg",
        ],
        "gallery_meta": [
            {"src": "/assets/projects/prasad-residence/02-living-botanical-relief-wall.jpg", "alt": "Prasad's Residence, Tarikere — living room feature wall with gold botanical relief and cognac leather seating", "width": 2822, "height": 1588, "order": 0},
            {"src": "/assets/projects/prasad-residence/03-living-travertine-tv-wall.jpg", "alt": "Prasad's Residence, Tarikere — fluted oak and travertine media wall with floating stone plinth", "width": 903, "height": 508, "order": 1},
            {"src": "/assets/projects/prasad-residence/04-brass-fluted-glass-partition.jpg", "alt": "Prasad's Residence, Tarikere — bespoke brass and fluted-glass architectural room divider", "width": 2822, "height": 1588, "order": 2},
            {"src": "/assets/projects/prasad-residence/05-formal-dining-coffered-ceiling.jpg", "alt": "Prasad's Residence, Tarikere — formal eight-seat dining room beneath a coffered timber ceiling", "width": 903, "height": 508, "order": 3},
            {"src": "/assets/projects/prasad-residence/06-dining-walnut-crockery-unit.jpg", "alt": "Prasad's Residence, Tarikere — custom walnut crockery and display cabinetry with curved detailing", "width": 2822, "height": 1588, "order": 4},
            {"src": "/assets/projects/prasad-residence/07-dining-backlit-vanity-console.jpg", "alt": "Prasad's Residence, Tarikere — backlit marble dining vanity console with fluted wall panelling and sconces", "width": 903, "height": 508, "order": 5},
            {"src": "/assets/projects/prasad-residence/08-dining-to-living-vista.jpg", "alt": "Prasad's Residence, Tarikere — axial vista from the dining table through the fluted glass screen", "width": 2822, "height": 1588, "order": 6},
        ],
        "overview": "A sunlit residence in Tarikere, Chikkamagaluru, defined by a bespoke brass and fluted-glass screen, travertine and oak millwork, botanical wall reliefs, and a coffered timber dining ceiling.",
        "challenge": "Maintain visual openness and daylight across the living and dining volumes while giving each gathering space its own architectural intimacy.",
        "concept": "A sculptural brass-framed fluted-glass partition filters daylight between the living lounge and eight-seat dining room, echoed by warm travertine plinths and custom walnut cabinetry.",
        "materials": ["Brushed brass", "Fluted glass", "Honed travertine", "Natural oak & walnut", "Botanical wall relief"],
        "timeline_phases": [
            {"phase": "Discovery & Concept", "duration": "3 weeks"},
            {"phase": "Design Development", "duration": "8 weeks"},
            {"phase": "Procurement", "duration": "8 weeks"},
            {"phase": "Execution", "duration": "13 weeks"},
            {"phase": "Styling & Handover", "duration": "2 weeks"},
        ],
        "testimonial_quote": "The fluted glass partition and dining room have become the heart of our home.",
        "testimonial_author": "Prasad, Homeowner · Tarikere",
        "featured": True,
    },
]


SEED_BLOG = [
    {
        "title": "The Quiet Luxury of Restraint",
        "slug": "quiet-luxury-of-restraint",
        "excerpt": "Why the most expensive homes we design are often the ones with the fewest objects in them.",
        "cover_image": "/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase.jpg",
        "content": "There is a particular silence we try to design into every project — the silence of a room that has had everything unnecessary taken out of it. It is the hardest brief in interior architecture, because subtraction has no upper bound. You can keep removing forever.\n\nIn our studio we have a phrase: *one moment per room*. A single sculptural object, a single material gesture, a single piece of millwork that deserves a full pause. Everything else is the supporting cast.\n\nThis is not minimalism. Minimalism is an aesthetic. Restraint is an editorial discipline — the same discipline that separates a great magazine spread from a busy one.\n\nThe homes we love most, years after handover, are not the ones where we added the most. They are the ones where we knew when to stop.",
        "category": "Philosophy",
        "read_time": 4,
        "author": "NextGen Studio",
        "published": True,
    },
    {
        "title": "Material Diaries — Travertine, Now",
        "slug": "material-diaries-travertine",
        "excerpt": "A field guide to specifying the most over-used stone of the decade without making it look that way.",
        "cover_image": "/assets/projects/prasad-residence/03-living-travertine-tv-wall.jpg",
        "content": "Travertine is having a moment, and like most moments, it will end. The question for any studio that specifies it now is: can we use it in a way that will still feel correct in ten years?\n\nWe think the answer lies in three quiet rules.\n\n**Rule one — choose the right cut.** Vein-cut travertine reads contemporary and disciplined. Cross-cut reads like a 1970s hotel lobby. There is a place for both, but they are not interchangeable.\n\n**Rule two — let it touch warm materials.** Travertine against a cold metal can look clinical. Travertine against oak, against linen, against patinated brass — it becomes architecture.\n\n**Rule three — finish matters.** A honed finish is almost always the answer. Polished travertine is a finish from another era.",
        "category": "Materials",
        "read_time": 6,
        "author": "NextGen Studio",
        "published": True,
    },
    {
        "title": "A Letter to a Future Client",
        "slug": "letter-to-a-future-client",
        "excerpt": "Notes from twelve years of designing homes, written for someone who has not yet found us.",
        "cover_image": "/assets/projects/prasad-residence/01-living-lounge-fluted-screen.jpg",
        "content": "Dear Future Client,\n\nYou will spend more time thinking about your home over the next year than you have in any year previous. This is normal. A home, for most people, is the single largest design project of a lifetime.\n\nBefore we meet, three things.\n\n**One — bring us moods, not images.** We do not want a folder of Pinterest pins. We want a description of how you want to feel on a Tuesday evening. The image library is our job.\n\n**Two — tell us your dealbreakers early.** Every project has them. A child with sensory needs. An aging parent moving in. A cat that climbs everything. These are not edge cases; they are the brief.\n\n**Three — trust the discomfort.** The middle of a renovation is the worst part of a renovation. We will get you to the other side.",
        "category": "Practice",
        "read_time": 5,
        "author": "Founder, NextGen Studio",
        "published": True,
    },
    {
        "title": "On Light, Mostly",
        "slug": "on-light-mostly",
        "excerpt": "Why we now design lighting before we design anything else — and what that has changed.",
        "cover_image": "/assets/projects/shilpa-vijay-residence/02-living-tv-walnut-showcase.jpg",
        "content": "Five years ago we designed light at the end of a project, after the millwork and the upholstery and the art. Now we design it first.\n\nThe shift came from realising that almost every emotion in an interior — calm, intimacy, focus, joy — is a function of light. Not of furniture, not of finish. Of light.\n\nWe now write a lighting brief before we draw a plan. How does this room behave at 7am? At 4pm? At 10pm? What does the ceiling look like when the sun goes? What is the room's relationship to its own shadow?\n\nThe answers reshape everything that follows.",
        "category": "Craft",
        "read_time": 4,
        "author": "Lead Designer, NextGen Studio",
        "published": True,
    },
    {
        "title": "Renovating an Older Home, Slowly",
        "slug": "renovating-older-home-slowly",
        "excerpt": "A case for the long renovation — twelve to eighteen months — and what it gives you back.",
        "cover_image": "/assets/projects/shilpa-vijay-residence/05-kitchen-greige-elevation.jpg",
        "content": "Most renovation timelines are written by impatience. Six months. Four months. Sometimes ninety days.\n\nWe have done those projects and we have done their opposite. The opposite — a renovation that takes a year, sometimes longer — is almost always the better building.\n\nTime lets you change your mind. Time lets a wall be plastered three times until it is right. Time lets a piece of stone be replaced when it arrives wrong. Time lets you live in a room before it is finished and notice the things drawings cannot show.\n\nThe fast renovation is a financial product. The slow renovation is a home.",
        "category": "Practice",
        "read_time": 5,
        "author": "NextGen Studio",
        "published": True,
    },
]


async def seed_data():
    active_db = get_db()
    for p in SEED_PROJECTS:
        existing = await active_db.projects.find_one({"slug": p["slug"]}, {"_id": 0})
        if not existing:
            project = Project(**p)
            await active_db.projects.insert_one(project.model_dump())
        elif not existing.get("gallery_meta"):
            await active_db.projects.update_one(
                {"slug": p["slug"]},
                {
                    "$set": {
                        "status": existing.get("status", "published"),
                        "sort_order": existing.get("sort_order", p["sort_order"]),
                        "cover_width": existing.get("cover_width", p.get("cover_width")),
                        "cover_height": existing.get("cover_height", p.get("cover_height")),
                        "cover_alt": existing.get("cover_alt", p.get("cover_alt", "")),
                        "gallery_meta": p["gallery_meta"],
                    }
                },
            )
    for b in SEED_BLOG:
        existing = await active_db.blog_posts.find_one({"slug": b["slug"]})
        if not existing:
            post = BlogPost(**b)
            await active_db.blog_posts.insert_one(post.model_dump())
