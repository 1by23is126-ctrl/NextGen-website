import hashlib
import json
import sys
import uuid
from pathlib import Path

import pytest
from bson import ObjectId

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from db_adapter import _SqliteDatabase, _matches_query, _apply_projection  # noqa: E402
from migrate_sqlite_to_mongo import (  # noqa: E402
    create_sqlite_backup,
    migrate_and_verify,
    redact_mongo_uri,
)


class _FakeAsyncCursor:
    def __init__(self, docs):
        self._docs = list(docs)

    async def to_list(self, length=None):
        return self._docs[:length] if length else self._docs


class _FakeMongoCollection:
    """In-memory async collection enforcing unique indexes like Motor/MongoDB."""

    def __init__(self):
        self.docs = []
        self.unique_fields = set()

    async def create_index(self, field, unique=False, **kwargs):
        if unique and isinstance(field, str):
            self.unique_fields.add(field)

    async def find_one(self, query, projection=None):
        for doc in self.docs:
            if _matches_query(doc, query):
                return _apply_projection(doc, projection)
        return None

    def find(self, query, projection=None):
        matched = [_apply_projection(d, projection) for d in self.docs if _matches_query(d, query)]
        return _FakeAsyncCursor(matched)

    async def insert_one(self, doc):
        for uf in self.unique_fields:
            val = doc.get(uf)
            if val is not None and any(existing.get(uf) == val for existing in self.docs):
                raise RuntimeError(f"E11000 duplicate key error on {uf}={val}")
        stored = dict(doc)
        stored.setdefault("_id", ObjectId())
        self.docs.append(stored)

    async def replace_one(self, filt, doc):
        for idx, existing in enumerate(self.docs):
            if _matches_query(existing, filt):
                replacement = dict(doc)
                replacement["_id"] = existing.get("_id", ObjectId())
                self.docs[idx] = replacement
                return


class _FakeGridStream:
    def __init__(self, data: bytes):
        self._data = data

    async def read(self) -> bytes:
        return self._data


class _FakeMongoGridFSBucket:
    def __init__(self):
        self.files = {}

    async def upload_from_stream(self, filename, source, metadata=None):
        oid = ObjectId()
        data = source.read() if hasattr(source, "read") else bytes(source)
        self.files[oid] = {"filename": filename, "metadata": metadata or {}, "data": data}
        return oid

    async def open_download_stream(self, file_id):
        if not isinstance(file_id, ObjectId) or file_id not in self.files:
            raise FileNotFoundError(f"Missing ObjectId {file_id}")
        return _FakeGridStream(self.files[file_id]["data"])


class _FakeMongoDatabase:
    def __init__(self):
        self.users = _FakeMongoCollection()
        self.projects = _FakeMongoCollection()
        self.leads = _FakeMongoCollection()
        self.analytics_events = _FakeMongoCollection()
        self.blog_posts = _FakeMongoCollection()
        self.media = _FakeMongoCollection()


@pytest.mark.anyio
async def test_idempotent_sqlite_to_mongo_and_gridfs_migration(tmp_path):
    sqlite_file = tmp_path / "source_nextgen.db"
    backup_dir = tmp_path / "backups"
    src_db = _SqliteDatabase(str(sqlite_file))
    src_bucket = src_db.gridfs_bucket()

    sample_png = (
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x02\x00\x00\x00\x02"
        b"\x08\x02\x00\x00\x00\xfd\xd4\x9as\x00\x00\x00\x14IDATx\x9cc`\x00\x00"
        b"\x00\x04\x00\x01\xf6\x178U\x00\x00\x00\x00IEND\xaeB`\x82"
    )
    sample_webp = b"RIFF\x18\x00\x00\x00WEBPVP8 \x0c\x00\x00\x000\x01\x00\x9d\x01*\x02\x00\x02\x00\x00\x00"

    media_id = str(uuid.uuid4())
    orig_blob_id = await src_bucket.upload_from_stream("cover.png", sample_png, {"variant": "original"})
    w480_blob_id = await src_bucket.upload_from_stream("cover-480.webp", sample_webp, {"variant": "w480"})

    admin_id = str(uuid.uuid4())
    proj_id = str(uuid.uuid4())
    consult_id = str(uuid.uuid4())
    enquiry_id = str(uuid.uuid4())
    analytics_id = str(uuid.uuid4())
    blog_id = str(uuid.uuid4())

    await src_db.users.insert_one({
        "id": admin_id,
        "email": "admin@nextgeninteriors.in",
        "password_hash": "$2b$12$examplehash",
        "name": "NextGen Admin",
        "role": "admin",
        "created_at": "2026-12-20T10:00:00+00:00",
    })
    await src_db.media.insert_one({
        "id": media_id,
        "filename": "cover.png",
        "mime_type": "image/png",
        "size_bytes": len(sample_png),
        "width": 1200,
        "height": 800,
        "sha256": hashlib.sha256(sample_png).hexdigest(),
        "storage_backend": "gridfs",
        "storage_key": orig_blob_id,
        "variants": {
            "original": {"key": orig_blob_id, "mime_type": "image/png", "width": 1200, "height": 800, "bytes": len(sample_png)},
            "w480": {"key": w480_blob_id, "mime_type": "image/webp", "width": 480, "height": 320, "bytes": len(sample_webp)},
        },
        "project_ids": [proj_id],
        "created_at": "2026-12-20T10:05:00+00:00",
    })
    await src_db.projects.insert_one({
        "id": proj_id,
        "slug": "teak-courtyard-home",
        "title": "Teak Courtyard Home",
        "status": "published",
        "sort_order": 5,
        "location": "Bengaluru",
        "cover_image": f"/api/media/{media_id}",
        "cover_media_id": media_id,
        "gallery": [f"/api/media/{media_id}"],
        "gallery_meta": [{"media_id": media_id, "src": f"/api/media/{media_id}", "width": 1200, "height": 800, "order": 0}],
        "created_at": "2026-12-20T10:06:00+00:00",
    })
    await src_db.leads.insert_one({
        "id": consult_id,
        "name": "Meera Nair",
        "phone": "+919845011122",
        "source": "consultation",
        "status": "scheduled",
        "preferred_date": "2026-12-28",
        "notes": "Morning walkthrough",
        "created_at": "2026-12-21T08:00:00+00:00",
    })
    await src_db.leads.insert_one({
        "id": enquiry_id,
        "name": "Arjun Rao",
        "phone": "+919845033344",
        "source": "contact",
        "status": "new",
        "created_at": "2026-12-21T09:00:00+00:00",
    })
    await src_db.analytics_events.insert_one({
        "id": analytics_id,
        "event_type": "project_view",
        "path": "/portfolio/teak-courtyard-home",
        "project_slug": "teak-courtyard-home",
        "visitor_hash": "hash123",
        "timestamp": "2026-12-21T10:00:00+00:00",
    })
    await src_db.blog_posts.insert_one({
        "id": blog_id,
        "slug": "teak-and-stone",
        "title": "Teak and Stone",
        "published": True,
        "created_at": "2026-12-21T11:00:00+00:00",
    })
    src_db._conn.close()

    mongo_db = _FakeMongoDatabase()
    mongo_bucket = _FakeMongoGridFSBucket()
    # Simulate an Atlas DB where seed_admin() already inserted a fresh UUID for the same admin email
    await mongo_db.users.insert_one({
        "id": str(uuid.uuid4()),
        "email": "admin@nextgeninteriors.in",
        "password_hash": "$2b$12$differentseed",
        "role": "admin",
        "created_at": "2026-12-22T00:00:00+00:00",
    })

    # Run 1: Migrate + Backup + Verify
    report1 = await migrate_and_verify(sqlite_file, mongo_db, mongo_bucket, backup_dir=backup_dir)
    assert report1["verification"]["integrity_passed"] is True
    assert report1["failed_records"] == []
    assert Path(report1["backup_path"]).exists()
    assert report1["source_counts"]["leads_breakdown"] == {"consultations": 1, "enquiries": 1}
    assert report1["destination_counts"]["leads"] == 2
    assert report1["destination_counts"]["gridfs_verified_blobs"] == 2
    assert report1["stats"]["gridfs_uploaded"] == 2

    # Verify MongoDB media doc remapped UUID keys -> real ObjectIds while preserving media.id
    migrated_media = await mongo_db.media.find_one({"id": media_id}, {"_id": 0})
    assert ObjectId.is_valid(migrated_media["storage_key"])
    assert migrated_media["storage_key"] != orig_blob_id
    assert migrated_media["project_ids"] == [proj_id]

    # Verify original SQLite admin ID replaced pre-seeded random admin ID without duplicating user
    users = await mongo_db.users.find({}, {"_id": 0}).to_list(length=10)
    assert len(users) == 1
    assert users[0]["id"] == admin_id

    # Run 2: Repeat migration -> zero duplicates, reuses existing GridFS binaries
    report2 = await migrate_and_verify(sqlite_file, mongo_db, mongo_bucket, backup_dir=backup_dir)
    assert report2["verification"]["integrity_passed"] is True
    assert report2["stats"]["gridfs_uploaded"] == 0
    assert report2["stats"]["gridfs_reused"] == 2
    assert sum(report2["stats"]["inserted"].values()) == 0
    assert report2["destination_counts"] == report1["destination_counts"]


def test_redact_mongo_uri_hides_credentials():
    uri = "mongodb+srv://nextgen_user:SuperSecret123@cluster0.abcde.mongodb.net/?retryWrites=true"
    redacted = redact_mongo_uri(uri)
    assert "nextgen_user" not in redacted
    assert "SuperSecret123" not in redacted
    assert "cluster0.abcde.mongodb.net" in redacted
