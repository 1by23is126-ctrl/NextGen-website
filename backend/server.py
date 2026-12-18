from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import logging
from contextlib import asynccontextmanager
from urllib.parse import urlparse
import bcrypt
import jwt
import uuid
from datetime import datetime, timezone, timedelta
from typing import List, Optional

from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends, Response
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.gzip import GZipMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
from pymongo.errors import ConfigurationError

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

# ---------- DB ----------
mongo_url = os.environ.get("MONGO_URL", "").strip()
db_init_error: Optional[str] = None
client: Optional[AsyncIOMotorClient] = None
db = None

if not mongo_url:
    db_init_error = "MONGO_URL environment variable is not configured."
    logger.error(db_init_error)
else:
    parsed_host = urlparse(mongo_url).hostname or "<unknown-host>"
    try:
        client = AsyncIOMotorClient(mongo_url, serverSelectionTimeoutMS=5000)
        db = client[os.environ.get("DB_NAME", "nextgen_interiors")]
    except ConfigurationError as exc:
        db_init_error = f"MongoDB DNS/configuration failed for host '{parsed_host}': {exc}"
        logger.error(db_init_error)


def get_db():
    if db is None:
        raise HTTPException(
            status_code=503,
            detail=db_init_error or "Database connection is not initialized.",
        )
    return db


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
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=8),
        "type": "access",
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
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
        user.pop("password_hash", None)
        user.pop("_id", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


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
    message: Optional[str] = Field(default=None, max_length=4000)
    source: Optional[str] = Field(default="contact", max_length=40)  # contact | consultation


class Lead(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    phone: str
    project_type: Optional[str] = None
    budget: Optional[str] = None
    timeline: Optional[str] = None
    location: Optional[str] = None
    message: Optional[str] = None
    source: Optional[str] = "contact"
    status: str = "new"  # new | contacted | qualified | closed
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class LeadStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(new|contacted|qualified|closed)$")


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


class BlogPost(BlogPostCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class Project(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    slug: str
    title: str
    category: str  # residential | commercial | kitchen | bedroom | office | villa | apartment
    location: str
    year: int
    area: str
    duration: str
    cover_image: str
    gallery: List[str] = []
    overview: str
    challenge: str
    concept: str
    materials: List[str] = []
    timeline_phases: List[dict] = []
    testimonial_quote: Optional[str] = None
    testimonial_author: Optional[str] = None
    featured: bool = False


# ---------- App ----------
@asynccontextmanager
async def lifespan(app_instance: FastAPI):
    if db is not None:
        try:
            await db.users.create_index("email", unique=True)
            await db.projects.create_index("slug", unique=True)
            await db.blog_posts.create_index("slug", unique=True)
            await db.leads.create_index("created_at")
            await seed_admin()
            await seed_data()
            logger.info("Startup complete")
        except Exception as exc:
            logger.warning("Database startup tasks skipped: %s", exc)
    else:
        logger.error("Skipping startup tasks: %s", db_init_error)
    yield
    if client is not None:
        client.close()


app = FastAPI(title="NextGen Interiors API", lifespan=lifespan)
api_router = APIRouter(prefix="/api")


@api_router.get("/")
async def root():
    return {"name": "NextGen Interiors API", "version": "1.0.0"}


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
    return {"status": "ok", "database": "connected"}


# ---------- Auth ----------
@api_router.post("/auth/login")
async def login(data: LoginInput, response: Response):
    active_db = get_db()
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
async def logout(response: Response, user: dict = Depends(get_current_user)):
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


# ---------- Leads ----------
@api_router.post("/leads", response_model=Lead)
async def create_lead(data: LeadCreate):
    active_db = get_db()
    lead = Lead(**data.model_dump())
    await active_db.leads.insert_one(lead.model_dump())
    return lead


@api_router.get("/leads", response_model=List[Lead])
async def list_leads(user: dict = Depends(get_current_user)):
    active_db = get_db()
    cursor = active_db.leads.find({}, {"_id": 0}).sort("created_at", -1)
    return [Lead(**doc) async for doc in cursor]


@api_router.patch("/leads/{lead_id}")
async def update_lead_status(lead_id: str, payload: LeadStatusUpdate, user: dict = Depends(get_current_user)):
    active_db = get_db()
    result = await active_db.leads.update_one({"id": lead_id}, {"$set": {"status": payload.status}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Lead not found")
    return {"success": True}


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
    query = {"published": True}
    if category and category != "all":
        query["category"] = category
    cursor = active_db.blog_posts.find(query, {"_id": 0}).sort("created_at", -1).skip(max(0, offset)).limit(min(max(1, limit), 100))
    response.headers["Cache-Control"] = "public, max-age=300, stale-while-revalidate=600"
    return [BlogPost(**doc) async for doc in cursor]


@api_router.get("/blog/{slug}", response_model=BlogPost)
async def get_blog(slug: str, response: Response):
    active_db = get_db()
    doc = await active_db.blog_posts.find_one({"slug": slug, "published": True}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Article not found")
    response.headers["Cache-Control"] = "public, max-age=300, stale-while-revalidate=600"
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
    update["updated_at"] = datetime.now(timezone.utc).isoformat()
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


# ---------- Projects ----------
@api_router.get("/projects", response_model=List[Project])
async def list_projects(response: Response, category: Optional[str] = None, featured: Optional[bool] = None, limit: int = 50, offset: int = 0):
    active_db = get_db()
    query = {}
    if category and category != "all":
        query["category"] = category
    if featured is not None:
        query["featured"] = featured
    cursor = active_db.projects.find(query, {"_id": 0}).sort("year", -1).skip(max(0, offset)).limit(min(max(1, limit), 100))
    response.headers["Cache-Control"] = "public, max-age=300, stale-while-revalidate=600"
    return [Project(**doc) async for doc in cursor]


@api_router.get("/projects/{slug}", response_model=Project)
async def get_project(slug: str, response: Response):
    active_db = get_db()
    doc = await active_db.projects.find_one({"slug": slug}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project not found")
    response.headers["Cache-Control"] = "public, max-age=300, stale-while-revalidate=600"
    return Project(**doc)


@api_router.get("/health")
async def health():
    return {"status": "ok", "db_ready": db is not None}


@api_router.get("/stats")
async def stats(response: Response):
    response.headers["Cache-Control"] = "public, max-age=600, stale-while-revalidate=1200"
    return {
        "projects_completed": 240,
        "years_experience": 12,
        "cities": 14,
        "happy_clients": 320,
    }


app.include_router(api_router)
app.add_middleware(GZipMiddleware, minimum_size=500)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    return response

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[
        origin.strip()
        for origin in os.environ.get(
            "CORS_ORIGINS",
            "http://localhost:3000,http://localhost:3001,http://localhost:3002,https://next-gen-website-rho.vercel.app",
        ).split(",")
        if origin.strip()
    ],
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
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
            "created_at": datetime.now(timezone.utc).isoformat(),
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
        "location": "Nagarbhavi, Bengaluru",
        "year": 2025,
        "area": "3,800 sq ft",
        "duration": "9 months",
        "cover_image": "/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase.jpg",
        "gallery": [
            "/assets/projects/shilpa-vijay-residence/02-living-tv-walnut-showcase.jpg",
            "/assets/projects/shilpa-vijay-residence/03-living-dining-vista.jpg",
            "/assets/projects/shilpa-vijay-residence/04-foyer-entrance-elevator.jpg",
            "/assets/projects/shilpa-vijay-residence/05-kitchen-greige-elevation.jpg",
            "/assets/projects/shilpa-vijay-residence/06-utility-balcony-wet-kitchen.jpg",
            "/assets/projects/shilpa-vijay-residence/07-balcony-dining-glimpse.jpg",
            "/assets/projects/shilpa-vijay-residence/08-upper-lounge-study-nook.jpg",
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
        "location": "Tarikere, Chikkamagaluru",
        "year": 2025,
        "area": "3,400 sq ft",
        "duration": "8 months",
        "cover_image": "/assets/projects/prasad-residence/01-living-lounge-fluted-screen.jpg",
        "gallery": [
            "/assets/projects/prasad-residence/02-living-botanical-relief-wall.jpg",
            "/assets/projects/prasad-residence/03-living-travertine-tv-wall.jpg",
            "/assets/projects/prasad-residence/04-brass-fluted-glass-partition.jpg",
            "/assets/projects/prasad-residence/05-formal-dining-coffered-ceiling.jpg",
            "/assets/projects/prasad-residence/06-dining-walnut-crockery-unit.jpg",
            "/assets/projects/prasad-residence/07-dining-backlit-vanity-console.jpg",
            "/assets/projects/prasad-residence/08-dining-to-living-vista.jpg",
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
        "cover_image": "https://images.pexels.com/photos/13201479/pexels-photo-13201479.jpeg",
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
        "cover_image": "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=1600",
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
        "cover_image": "https://images.pexels.com/photos/34538288/pexels-photo-34538288.jpeg",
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
        "cover_image": "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1600",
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
        "cover_image": "https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=1600",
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
        existing = await active_db.projects.find_one({"slug": p["slug"]})
        if not existing:
            project = Project(**p)
            await active_db.projects.insert_one(project.model_dump())
    for b in SEED_BLOG:
        existing = await active_db.blog_posts.find_one({"slug": b["slug"]})
        if not existing:
            post = BlogPost(**b)
            await active_db.blog_posts.insert_one(post.model_dump())
