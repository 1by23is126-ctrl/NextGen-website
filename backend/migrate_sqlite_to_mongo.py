"""
Safe, idempotent SQLite -> MongoDB Atlas migration & verification utility for NextGen Interiors.

Preserves original SQLite files untouched (opens read-only and creates an atomic SQLite
snapshot backup before migrating), migrates all persistent collections (`users`, `projects`,
`leads` [consultations & enquiries], `analytics_events`, `blog_posts`, `media`), streams
SQLite image binaries + WebP variants into MongoDB GridFS (`media_fs`), remaps GridFS ObjectIds
while keeping `media.id` and `/api/media/{id}` URLs intact, and verifies post-migration counts,
relationships, timestamps, project ordering, and GridFS SHA-256 checksums.

Usage:
    python migrate_sqlite_to_mongo.py --dry-run
    TARGET_MONGO_URL="mongodb+srv://..." python migrate_sqlite_to_mongo.py
    TARGET_MONGO_URL="mongodb+srv://..." python migrate_sqlite_to_mongo.py --verify-only
"""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import os
import re
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from bson import ObjectId
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorGridFSBucket

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

DEFAULT_COLLECTIONS = ("users", "projects", "leads", "analytics_events", "blog_posts", "media")
CRED_RE = re.compile(r"(mongodb(?:\+srv)?://)([^:@/\s]+):([^@/\s]+)@")


def redact_mongo_uri(uri: str) -> str:
    if not uri:
        return "<unset>"
    return CRED_RE.sub(r"\1***:***@", uri.strip())


def _canonical_json(doc: Dict[str, Any]) -> str:
    clean = {k: v for k, v in doc.items() if k != "_id"}
    return json.dumps(clean, sort_keys=True, ensure_ascii=False, separators=(",", ":"))


def create_sqlite_backup(sqlite_path: Path, backup_dir: Path) -> Path:
    if not sqlite_path.exists():
        raise FileNotFoundError(f"Source SQLite database not found: {sqlite_path}")
    backup_dir.mkdir(parents=True, exist_ok=True)
    ts = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    backup_path = backup_dir / f"{sqlite_path.stem}-backup-{ts}.db"
    # Read-only connection + sqlite3 online backup preserves WAL consistency without touching original
    src_uri = f"file:{sqlite_path.resolve()}?mode=ro"
    src_conn = sqlite3.connect(src_uri, uri=True)
    dst_conn = sqlite3.connect(str(backup_path))
    try:
        src_conn.backup(dst_conn)
    finally:
        dst_conn.close()
        src_conn.close()
    return backup_path


def load_sqlite_snapshot(sqlite_path: Path) -> Tuple[Dict[str, List[Dict[str, Any]]], Dict[str, Tuple[str, Dict[str, Any], bytes]]]:
    if not sqlite_path.exists():
        raise FileNotFoundError(f"Source SQLite database not found: {sqlite_path}")
    src_uri = f"file:{sqlite_path.resolve()}?mode=ro"
    conn = sqlite3.connect(src_uri, uri=True)
    try:
        collections: Dict[str, List[Dict[str, Any]]] = {col: [] for col in DEFAULT_COLLECTIONS}
        rows = conn.execute("SELECT collection, row_key, doc_json FROM kv_docs ORDER BY rowid ASC").fetchall()
        for col, _row_key, raw_json in rows:
            doc = json.loads(raw_json)
            doc.pop("_id", None)
            collections.setdefault(col, []).append(doc)

        blobs: Dict[str, Tuple[str, Dict[str, Any], bytes]] = {}
        blob_rows = conn.execute("SELECT file_id, filename, metadata_json, data FROM media_blobs").fetchall()
        for file_id, filename, meta_raw, data in blob_rows:
            meta = json.loads(meta_raw) if meta_raw else {}
            blobs[str(file_id)] = (filename, meta, bytes(data))
        return collections, blobs
    finally:
        conn.close()


def _lead_breakdown(leads: List[Dict[str, Any]]) -> Dict[str, int]:
    consultations = sum(1 for item in leads if item.get("source") == "consultation")
    enquiries = len(leads) - consultations
    return {"consultations": consultations, "enquiries": enquiries}


def _match_filter(collection: str, doc: Dict[str, Any]) -> Dict[str, Any]:
    if collection == "users" and doc.get("email"):
        return {"email": str(doc["email"]).lower().strip()}
    if collection in ("projects", "blog_posts") and doc.get("slug"):
        return {"slug": str(doc["slug"]).lower().strip()}
    return {"id": doc["id"]}


async def ensure_mongo_indexes(mongo_db: Any) -> None:
    await mongo_db.users.create_index("email", unique=True)
    await mongo_db.projects.create_index("slug", unique=True)
    await mongo_db.projects.create_index([("status", 1), ("sort_order", 1), ("year", -1)])
    await mongo_db.blog_posts.create_index("slug", unique=True)
    await mongo_db.leads.create_index("created_at")
    await mongo_db.leads.create_index("status")
    await mongo_db.media.create_index("created_at")
    await mongo_db.analytics_events.create_index("timestamp")
    await mongo_db.analytics_events.create_index([("event_type", 1), ("timestamp", -1)])


async def _find_existing_gridfs_bytes(bucket: Any, key: str) -> Optional[bytes]:
    if not key:
        return None
    try:
        oid = ObjectId(str(key))
    except Exception:
        return None
    try:
        stream = await bucket.open_download_stream(oid)
        return await stream.read()
    except Exception:
        return None


async def _upsert_document(coll: Any, filt: Dict[str, Any], doc: Dict[str, Any]) -> str:
    payload = {k: v for k, v in doc.items() if k != "_id"}
    existing = await coll.find_one(filt, {"_id": 0})
    if existing is None:
        await coll.insert_one(payload)
        return "inserted"
    if _canonical_json(existing) == _canonical_json(payload):
        return "unchanged"
    await coll.replace_one(filt, payload)
    return "updated"


async def migrate_and_verify(
    sqlite_path: Path,
    mongo_db: Optional[Any],
    gridfs_bucket: Optional[Any],
    *,
    backup_dir: Optional[Path] = None,
    dry_run: bool = False,
    verify_only: bool = False,
) -> Dict[str, Any]:
    backup_path: Optional[Path] = None
    if backup_dir is not None and not verify_only:
        backup_path = create_sqlite_backup(sqlite_path, backup_dir)

    collections, blobs = load_sqlite_snapshot(sqlite_path)
    source_counts = {col: len(collections.get(col, [])) for col in DEFAULT_COLLECTIONS}
    source_counts["leads_breakdown"] = _lead_breakdown(collections.get("leads", []))
    source_counts["media_blobs"] = len(blobs)

    report: Dict[str, Any] = {
        "sqlite_path": str(sqlite_path),
        "backup_path": str(backup_path) if backup_path else None,
        "mode": "dry_run" if dry_run else ("verify_only" if verify_only else "migrate"),
        "source_counts": source_counts,
        "destination_counts": {},
        "stats": {
            "inserted": {col: 0 for col in DEFAULT_COLLECTIONS},
            "updated": {col: 0 for col in DEFAULT_COLLECTIONS},
            "unchanged": {col: 0 for col in DEFAULT_COLLECTIONS},
            "gridfs_uploaded": 0,
            "gridfs_reused": 0,
        },
        "failed_records": [],
        "verification": {
            "counts_match": False,
            "ids_and_timestamps_match": False,
            "projects_order_and_links_match": False,
            "gridfs_integrity_match": False,
            "gridfs_checked_blobs": 0,
            "integrity_passed": False,
        },
    }

    if dry_run or mongo_db is None:
        return report

    if not verify_only:
        await ensure_mongo_indexes(mongo_db)

        # 1. Migrate non-media collections idempotently
        for col in ("users", "projects", "leads", "analytics_events", "blog_posts"):
            target_coll = getattr(mongo_db, col)
            for doc in collections.get(col, []):
                try:
                    filt = _match_filter(col, doc)
                    outcome = await _upsert_document(target_coll, filt, doc)
                    report["stats"][outcome][col] += 1
                except Exception as exc:
                    report["failed_records"].append(
                        {"collection": col, "id": doc.get("id"), "error": str(exc)}
                    )

        # 2. Migrate media binaries into GridFS + upsert media metadata with remapped ObjectIds
        for m_doc in collections.get("media", []):
            media_id = m_doc.get("id")
            try:
                updated_doc = json.loads(json.dumps(m_doc))
                updated_doc.pop("_id", None)

                if updated_doc.get("storage_backend", "gridfs") == "gridfs":
                    if gridfs_bucket is None:
                        raise RuntimeError("GridFS bucket is required for GridFS media migration")
                    existing_target = await mongo_db.media.find_one({"id": media_id}, {"_id": 0})
                    existing_variants = (existing_target or {}).get("variants") or {}
                    new_variants: Dict[str, Any] = {}

                    for vkey, vmeta in (updated_doc.get("variants") or {}).items():
                        src_blob_key = str(vmeta.get("key") or "")
                        if src_blob_key not in blobs:
                            raise KeyError(f"Missing SQLite blob {src_blob_key} for media {media_id}:{vkey}")
                        blob_filename, blob_meta, blob_bytes = blobs[src_blob_key]
                        src_sha = hashlib.sha256(blob_bytes).hexdigest()

                        reused = False
                        existing_v = existing_variants.get(vkey)
                        if existing_v and existing_v.get("key"):
                            dl_bytes = await _find_existing_gridfs_bytes(gridfs_bucket, existing_v["key"])
                            if dl_bytes is not None and hashlib.sha256(dl_bytes).hexdigest() == src_sha:
                                new_key = str(existing_v["key"])
                                reused = True
                                report["stats"]["gridfs_reused"] += 1

                        if not reused:
                            oid = await gridfs_bucket.upload_from_stream(
                                blob_filename or f"{media_id}/{vkey}/{updated_doc.get('filename', 'asset')}",
                                blob_bytes,
                                metadata={
                                    **(blob_meta or {}),
                                    "media_id": media_id,
                                    "variant": vkey,
                                    "mime_type": vmeta.get("mime_type") or updated_doc.get("mime_type", "image/jpeg"),
                                    "sha256": src_sha,
                                },
                            )
                            new_key = str(oid)
                            report["stats"]["gridfs_uploaded"] += 1

                        new_variants[vkey] = {**vmeta, "key": new_key, "bytes": len(blob_bytes)}

                    updated_doc["variants"] = new_variants
                    if "original" in new_variants:
                        updated_doc["storage_key"] = new_variants["original"]["key"]

                outcome = await _upsert_document(mongo_db.media, {"id": media_id}, updated_doc)
                report["stats"][outcome]["media"] += 1
            except Exception as exc:
                report["failed_records"].append(
                    {"collection": "media", "id": media_id, "error": str(exc)}
                )

    # 3. Verify destination counts, IDs, relationships, timestamps, project order, and GridFS binaries
    dest_counts: Dict[str, Any] = {}
    counts_ok = True
    ids_ok = True
    projects_ok = True
    gridfs_ok = True
    gridfs_checked = 0

    for col in DEFAULT_COLLECTIONS:
        target_coll = getattr(mongo_db, col)
        dest_docs = await target_coll.find({}, {"_id": 0}).to_list(length=200000)
        dest_counts[col] = len(dest_docs)
        if col == "leads":
            dest_counts["leads_breakdown"] = _lead_breakdown(dest_docs)

        src_docs = collections.get(col, [])
        if len(dest_docs) < len(src_docs):
            counts_ok = False

        dest_by_id = {d.get("id"): d for d in dest_docs if d.get("id")}
        for s_doc in src_docs:
            sid = s_doc.get("id")
            d_doc = dest_by_id.get(sid)
            if not d_doc:
                ids_ok = False
                report["failed_records"].append(
                    {"collection": col, "id": sid, "error": "Missing in destination during verification"}
                )
                continue
            if s_doc.get("created_at") and d_doc.get("created_at") != s_doc.get("created_at"):
                ids_ok = False
                report["failed_records"].append(
                    {"collection": col, "id": sid, "error": "created_at mismatch"}
                )

        if col == "projects":
            for s_proj in src_docs:
                d_proj = dest_by_id.get(s_proj.get("id"))
                if not d_proj:
                    projects_ok = False
                    continue
                if d_proj.get("sort_order") != s_proj.get("sort_order") or d_proj.get("status") != s_proj.get("status"):
                    projects_ok = False
                if d_proj.get("cover_media_id") != s_proj.get("cover_media_id"):
                    projects_ok = False
                src_g_ids = [g.get("media_id") for g in (s_proj.get("gallery_meta") or [])]
                dst_g_ids = [g.get("media_id") for g in (d_proj.get("gallery_meta") or [])]
                if src_g_ids != dst_g_ids:
                    projects_ok = False

        if col == "media":
            for s_media in src_docs:
                mid = s_media.get("id")
                d_media = dest_by_id.get(mid)
                if not d_media:
                    gridfs_ok = False
                    continue
                if d_media.get("project_ids") != s_media.get("project_ids"):
                    projects_ok = False
                if d_media.get("storage_backend", "gridfs") != "gridfs":
                    continue
                for vkey, s_vmeta in (s_media.get("variants") or {}).items():
                    s_key = str(s_vmeta.get("key") or "")
                    d_vmeta = (d_media.get("variants") or {}).get(vkey)
                    if s_key not in blobs or not d_vmeta or not d_vmeta.get("key"):
                        gridfs_ok = False
                        continue
                    _fn, _meta, src_bytes = blobs[s_key]
                    dst_bytes = await _find_existing_gridfs_bytes(gridfs_bucket, str(d_vmeta["key"]))
                    if dst_bytes is None or hashlib.sha256(dst_bytes).hexdigest() != hashlib.sha256(src_bytes).hexdigest():
                        gridfs_ok = False
                        report["failed_records"].append(
                            {"collection": "media_fs", "id": f"{mid}:{vkey}", "error": "GridFS checksum or download failed"}
                        )
                    else:
                        gridfs_checked += 1

    dest_counts["gridfs_verified_blobs"] = gridfs_checked
    report["destination_counts"] = dest_counts
    report["verification"] = {
        "counts_match": counts_ok,
        "ids_and_timestamps_match": ids_ok,
        "projects_order_and_links_match": projects_ok,
        "gridfs_integrity_match": gridfs_ok,
        "gridfs_checked_blobs": gridfs_checked,
        "integrity_passed": counts_ok and ids_ok and projects_ok and gridfs_ok and not report["failed_records"],
    }
    return report


async def _async_main(args: argparse.Namespace) -> int:
    sqlite_path = Path(args.sqlite_path).resolve()
    backup_dir = Path(args.backup_dir).resolve()
    mongo_url = (args.mongo_url or os.environ.get("TARGET_MONGO_URL") or os.environ.get("MONGO_URL") or "").strip()
    db_name = (args.db_name or os.environ.get("DB_NAME") or "nextgen_interiors").strip()

    if args.dry_run:
        report = await migrate_and_verify(
            sqlite_path,
            None,
            None,
            backup_dir=backup_dir,
            dry_run=True,
        )
        print(json.dumps(report, indent=2))
        return 0

    if not mongo_url.startswith(("mongodb://", "mongodb+srv://")):
        print(
            "ERROR: A valid MongoDB Atlas URI (mongodb:// or mongodb+srv://) is required via --mongo-url or TARGET_MONGO_URL.",
            file=sys.stderr,
        )
        return 2

    print(f"Connecting to target MongoDB: {redact_mongo_uri(mongo_url)} (db={db_name})")
    client = AsyncIOMotorClient(mongo_url, serverSelectionTimeoutMS=8000)
    try:
        await client.admin.command("ping")
        mongo_db = client[db_name]
        bucket = AsyncIOMotorGridFSBucket(mongo_db, bucket_name="media_fs")
        report = await migrate_and_verify(
            sqlite_path,
            mongo_db,
            bucket,
            backup_dir=backup_dir,
            dry_run=False,
            verify_only=args.verify_only,
        )
        print(json.dumps(report, indent=2))
        return 0 if report["verification"]["integrity_passed"] else 1
    finally:
        client.close()


def main() -> int:
    parser = argparse.ArgumentParser(description="Migrate NextGen SQLite database to MongoDB Atlas + GridFS.")
    parser.add_argument("--sqlite-path", default=str(ROOT_DIR / "nextgen_local.db"))
    parser.add_argument("--backup-dir", default=str(ROOT_DIR / "backups"))
    parser.add_argument("--mongo-url", default="")
    parser.add_argument("--db-name", default="")
    parser.add_argument("--dry-run", action="store_true", help="Create backup and inspect SQLite counts without writing to MongoDB.")
    parser.add_argument("--verify-only", action="store_true", help="Verify destination counts, IDs, relationships, and GridFS hashes.")
    args = parser.parse_args()
    return asyncio.run(_async_main(args))


if __name__ == "__main__":
    raise SystemExit(main())
