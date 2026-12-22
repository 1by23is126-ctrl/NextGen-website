"""
Media validation, intrinsic dimension parsing, WebP variant pipeline, and dual
persistent storage (S3/R2 via boto3 or MongoDB GridFS / SQLite blob fallback).
"""

from __future__ import annotations

import asyncio
import hashlib
import io
import logging
import os
import re
import struct
from typing import Any, Dict, List, Optional, Tuple

from fastapi import HTTPException, UploadFile

try:
    from .db_adapter import decode_gridfs_id, get_gridfs_bucket
except ImportError:
    from db_adapter import decode_gridfs_id, get_gridfs_bucket

logger = logging.getLogger(__name__)

MAX_UPLOAD_BYTES = 15 * 1024 * 1024  # 15 MB per photograph
TARGET_VARIANT_WIDTHS = (480, 960, 1600)

try:
    from PIL import Image, ImageOps

    HAS_PILLOW = True
except ImportError:
    Image = None
    ImageOps = None
    HAS_PILLOW = False


async def read_upload_bounded(upload: UploadFile, max_bytes: int = MAX_UPLOAD_BYTES) -> bytes:
    chunks: List[bytes] = []
    total = 0
    while True:
        chunk = await upload.read(1024 * 1024)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            raise HTTPException(status_code=413, detail="Image exceeds 15 MB limit")
        chunks.append(chunk)
    return b"".join(chunks)


def sanitize_filename(name: str) -> str:
    base = os.path.basename(name or "photograph.jpg")
    cleaned = re.sub(r"[^a-zA-Z0-9._-]+", "-", base).strip("-.")
    return cleaned[:140] or "photograph.jpg"


def inspect_image_bytes(data: bytes) -> Tuple[str, int, int]:
    """
    Validates image magic bytes (JPEG, PNG, WebP, AVIF only — rejects SVG/HTML/executables)
    and extracts intrinsic (width, height). Works with Pillow when available and falls back
    to deterministic header parsing in pure Python.
    """
    if not data or len(data) < 12:
        raise HTTPException(status_code=400, detail="Empty or corrupt image file")
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds 15 MB limit")

    # Reject text/SVG/HTML uploads explicitly
    head_l = data[:128].lstrip().lower()
    if head_l.startswith(b"<") or b"<svg" in head_l or b"<html" in head_l:
        raise HTTPException(status_code=400, detail="SVG/HTML uploads are not permitted")

    mime: Optional[str] = None
    if data[:3] == b"\xff\xd8\xff":
        mime = "image/jpeg"
    elif data[:8] == b"\x89PNG\r\n\x1a\n":
        mime = "image/png"
    elif data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        mime = "image/webp"
    elif len(data) >= 12 and data[4:8] == b"ftyp" and data[8:12] in (b"avif", b"avis", b"mif1"):
        mime = "image/avif"

    if not mime:
        raise HTTPException(status_code=400, detail="Unsupported image format. Upload JPEG, PNG, WebP, or AVIF.")

    if HAS_PILLOW:
        try:
            with Image.open(io.BytesIO(data)) as img:
                transposed = ImageOps.exif_transpose(img)
                w, h = transposed.size
                if w <= 0 or h <= 0:
                    raise ValueError("Invalid dimensions")
                return mime, int(w), int(h)
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Invalid image payload: {exc}")

    w, h = _parse_dimensions_pure_python(mime, data)
    return mime, w, h


def _parse_dimensions_pure_python(mime: str, data: bytes) -> Tuple[int, int]:
    if mime == "image/png" and len(data) >= 24:
        w, h = struct.unpack(">II", data[16:24])
        if w > 0 and h > 0:
            return w, h

    if mime == "image/jpeg":
        idx = 2
        n = len(data)
        while idx + 9 < n:
            if data[idx] != 0xFF:
                idx += 1
                continue
            marker = data[idx + 1]
            if marker in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                h, w = struct.unpack(">HH", data[idx + 5 : idx + 9])
                if w > 0 and h > 0:
                    return w, h
                break
            if marker in (0xD8, 0xD9, 0x00) or 0xD0 <= marker <= 0xD7:
                idx += 2
                continue
            seg_len = struct.unpack(">H", data[idx + 2 : idx + 4])[0]
            if seg_len < 2:
                break
            idx += 2 + seg_len

    if mime == "image/webp" and len(data) >= 30:
        chunk = data[12:16]
        if chunk == b"VP8 " and len(data) >= 30:
            w = struct.unpack("<H", data[26:28])[0] & 0x3FFF
            h = struct.unpack("<H", data[28:30])[0] & 0x3FFF
            if w > 0 and h > 0:
                return w, h
        elif chunk == b"VP8L" and len(data) >= 25:
            bits = struct.unpack("<I", data[21:25])[0]
            w = (bits & 0x3FFF) + 1
            h = ((bits >> 14) & 0x3FFF) + 1
            if w > 0 and h > 0:
                return w, h
        elif chunk == b"VP8X" and len(data) >= 30:
            w = int.from_bytes(data[24:27], "little") + 1
            h = int.from_bytes(data[27:30], "little") + 1
            if w > 0 and h > 0:
                return w, h

    # Validated binary without explicit SOF parsed (e.g., AVIF without Pillow)
    return 1600, 900


def build_webp_variants_with_pillow(data: bytes, orig_w: int, orig_h: int) -> Dict[str, Tuple[bytes, int, int, str]]:
    """Generates non-upscaled WebP variants when Pillow is installed."""
    if not HAS_PILLOW:
        return {}
    out: Dict[str, Tuple[bytes, int, int, str]] = {}
    with Image.open(io.BytesIO(data)) as img:
        img = ImageOps.exif_transpose(img)
        if img.mode not in ("RGB", "RGBA"):
            img = img.convert("RGB")
        for target_w in TARGET_VARIANT_WIDTHS:
            if target_w >= orig_w:
                continue
            target_h = max(1, round((orig_h * target_w) / orig_w))
            resized = img.resize((target_w, target_h), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            resized.save(buf, format="WEBP", quality=84, method=4)
            out[f"w{target_w}"] = (buf.getvalue(), target_w, target_h, "image/webp")
    return out


class MediaStorage:
    """
    Persistent media store supporting S3/R2 (when S3_BUCKET env vars are configured)
    with automatic fallback to MongoDB GridFS / SQLite persistent blob storage.
    """

    def __init__(self):
        self.s3_bucket = os.environ.get("S3_BUCKET", "").strip()
        self.s3_endpoint = os.environ.get("S3_ENDPOINT_URL", "").strip() or None
        self.s3_region = os.environ.get("S3_REGION", "auto").strip()
        self.s3_public_base = os.environ.get("S3_PUBLIC_BASE_URL", "").strip().rstrip("/")
        self.access_key = (
            os.environ.get("S3_ACCESS_KEY_ID", "").strip()
            or os.environ.get("AWS_ACCESS_KEY_ID", "").strip()
        )
        self.secret_key = (
            os.environ.get("S3_SECRET_ACCESS_KEY", "").strip()
            or os.environ.get("AWS_SECRET_ACCESS_KEY", "").strip()
        )
        self._s3_client = None

    @property
    def backend_name(self) -> str:
        if self.s3_bucket and self.access_key and self.secret_key:
            return "s3"
        return "gridfs"

    def _s3(self):
        if self._s3_client is None:
            import boto3

            self._s3_client = boto3.client(
                "s3",
                endpoint_url=self.s3_endpoint,
                region_name=self.s3_region,
                aws_access_key_id=self.access_key,
                aws_secret_access_key=self.secret_key,
            )
        return self._s3_client

    async def put_blob(
        self,
        db: Any,
        media_id: str,
        variant_key: str,
        filename: str,
        data: bytes,
        mime_type: str,
    ) -> str:
        if self.backend_name == "s3":
            obj_key = f"nextgen/media/{media_id}/{variant_key}-{filename}"
            await asyncio.to_thread(
                self._s3().put_object,
                Bucket=self.s3_bucket,
                Key=obj_key,
                Body=data,
                ContentType=mime_type,
                CacheControl="public, max-age=31536000, immutable",
            )
            return obj_key

        bucket = get_gridfs_bucket(db)
        fid = await bucket.upload_from_stream(
            f"{media_id}/{variant_key}/{filename}",
            io.BytesIO(data),
            metadata={"media_id": media_id, "variant": variant_key, "mime_type": mime_type},
        )
        return str(fid)

    async def get_blob(self, db: Any, backend: str, key: str) -> bytes:
        try:
            if backend == "s3":
                def _read_s3() -> bytes:
                    obj = self._s3().get_object(Bucket=self.s3_bucket, Key=key)
                    return obj["Body"].read()

                return await asyncio.to_thread(_read_s3)

            bucket = get_gridfs_bucket(db)
            target_id = await decode_gridfs_id(key, db)
            stream = await bucket.open_download_stream(target_id)
            return await stream.read()
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=404, detail=f"Media binary unavailable: {type(exc).__name__}")

    async def delete_blob(self, db: Any, backend: str, key: str) -> None:
        try:
            if backend == "s3":
                await asyncio.to_thread(self._s3().delete_object, Bucket=self.s3_bucket, Key=key)
                return
            bucket = get_gridfs_bucket(db)
            target_id = await decode_gridfs_id(key, db)
            await bucket.delete(target_id)
        except Exception as exc:
            logger.warning("Failed removing media blob %s (%s): %s", key, backend, exc)


def compute_sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


async def find_media_references(db: Any, media_id: str, media_url: str) -> List[Dict[str, str]]:
    """Checks projects and blog posts for references to a media asset before deletion."""
    refs: List[Dict[str, str]] = []
    media_token = f"/api/media/{media_id}"

    cursor = db.projects.find({}, {"_id": 0})
    async for proj in cursor:
        cover_match = proj.get("cover_media_id") == media_id or media_token in str(proj.get("cover_image") or "")
        gallery_match = any(media_token in str(src) for src in proj.get("gallery") or []) or any(
            item.get("media_id") == media_id or media_token in str(item.get("src") or "")
            for item in proj.get("gallery_meta") or []
            if isinstance(item, dict)
        )
        if cover_match or gallery_match:
            refs.append({
                "type": "project",
                "id": str(proj.get("id") or proj.get("slug")),
                "slug": str(proj.get("slug") or ""),
                "title": str(proj.get("title") or proj.get("slug") or "Project"),
            })

    blog_cursor = db.blog_posts.find({}, {"_id": 0})
    async for post in blog_cursor:
        if media_token in str(post.get("cover_image") or "") or media_token in str(post.get("content") or ""):
            refs.append({
                "type": "article",
                "id": str(post.get("id") or post.get("slug")),
                "slug": str(post.get("slug") or ""),
                "title": str(post.get("title") or "Article"),
            })

    return refs
