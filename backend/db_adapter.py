"""
Database abstraction supporting production MongoDB (Motor + GridFS) and
a persistent WAL-mode SQLite backend when MONGO_URL uses sqlite:/// for local testing.
"""

from __future__ import annotations

import asyncio
import json
import sqlite3
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorGridFSBucket
from pymongo import UpdateOne


def _match_condition(value: Any, cond: Any) -> bool:
    if isinstance(cond, dict):
        for op, target in cond.items():
            if op == "$ne":
                if value == target:
                    return False
            elif op == "$in":
                if value not in target:
                    return False
            elif op == "$gte":
                if value is None or value < target:
                    return False
            elif op == "$lte":
                if value is None or value > target:
                    return False
            elif op == "$gt":
                if value is None or value <= target:
                    return False
            elif op == "$lt":
                if value is None or value >= target:
                    return False
            elif op == "$regex":
                import re

                flags = re.IGNORECASE if cond.get("$options") == "i" else 0
                if not isinstance(value, str) or not re.search(target, value, flags):
                    return False
        return True
    if isinstance(value, list):
        return cond in value
    return value == cond


def _matches_query(doc: Dict[str, Any], query: Optional[Dict[str, Any]]) -> bool:
    if not query:
        return True
    for k, cond in query.items():
        if k == "$or":
            if not any(_matches_query(doc, branch) for branch in cond):
                return False
        elif k == "$and":
            if not all(_matches_query(doc, branch) for branch in cond):
                return False
        elif "." in k:
            # Dotted field lookup (e.g., gallery_meta.media_id)
            parts = k.split(".")
            cur: Any = doc
            for part in parts[:-1]:
                if isinstance(cur, list):
                    break
                cur = cur.get(part) if isinstance(cur, dict) else None
            leaf = parts[-1]
            if isinstance(cur, list):
                if not any(isinstance(item, dict) and _match_condition(item.get(leaf), cond) for item in cur):
                    return False
            elif isinstance(cur, dict):
                if not _match_condition(cur.get(leaf), cond):
                    return False
            else:
                return False
        else:
            if not _match_condition(doc.get(k), cond):
                return False
    return True


def _apply_projection(doc: Dict[str, Any], projection: Optional[Dict[str, int]]) -> Dict[str, Any]:
    out = dict(doc)
    if projection and projection.get("_id") == 0:
        out.pop("_id", None)
    return out


class _SqliteResult:
    def __init__(self, matched_count: int = 0, deleted_count: int = 0):
        self.matched_count = matched_count
        self.deleted_count = deleted_count


class _SqliteCursor:
    def __init__(self, docs: List[Dict[str, Any]]):
        self._docs = docs
        self._sort_specs: List[Tuple[str, int]] = []
        self._skip_n = 0
        self._limit_n: Optional[int] = None

    def sort(self, key_or_list: Any, direction: int = 1) -> "_SqliteCursor":
        if isinstance(key_or_list, list):
            self._sort_specs = list(key_or_list)
        else:
            self._sort_specs = [(key_or_list, direction)]
        return self

    def skip(self, n: int) -> "_SqliteCursor":
        self._skip_n = max(0, n)
        return self

    def limit(self, n: int) -> "_SqliteCursor":
        self._limit_n = max(0, n)
        return self

    def _materialized(self) -> List[Dict[str, Any]]:
        docs = list(self._docs)

        def _sort_key(d: Dict[str, Any], field: str):
            val = d.get(field)
            if val is None:
                return (0, 0, "")
            if isinstance(val, bool):
                return (1, int(val), "")
            if isinstance(val, (int, float)):
                return (1, float(val), "")
            return (2, 0, str(val))

        for field, direction in reversed(self._sort_specs):
            docs.sort(key=lambda d: _sort_key(d, field), reverse=(direction < 0))
        if self._skip_n:
            docs = docs[self._skip_n :]
        if self._limit_n is not None:
            docs = docs[: self._limit_n]
        return docs

    def __aiter__(self):
        self._iter = iter(self._materialized())
        return self

    async def __anext__(self) -> Dict[str, Any]:
        try:
            return next(self._iter)
        except StopIteration:
            raise StopAsyncIteration

    async def to_list(self, length: Optional[int] = None) -> List[Dict[str, Any]]:
        items = self._materialized()
        if length is not None:
            return items[:length]
        return items


class _SqliteCollection:
    def __init__(self, db_ref: "_SqliteDatabase", name: str):
        self._db = db_ref
        self._name = name

    def _all_rows(self) -> List[Tuple[str, Dict[str, Any]]]:
        with self._db._lock:
            cur = self._db._conn.execute(
                "SELECT row_key, doc_json FROM kv_docs WHERE collection = ?",
                (self._name,),
            )
            return [(row[0], json.loads(row[1])) for row in cur.fetchall()]

    async def create_index(self, *args, **kwargs):
        return None

    async def find_one(self, query: Optional[Dict[str, Any]] = None, projection: Optional[Dict[str, int]] = None) -> Optional[Dict[str, Any]]:
        for _, doc in self._all_rows():
            if _matches_query(doc, query):
                return _apply_projection(doc, projection)
        return None

    def find(self, query: Optional[Dict[str, Any]] = None, projection: Optional[Dict[str, int]] = None) -> _SqliteCursor:
        matched = [_apply_projection(doc, projection) for _, doc in self._all_rows() if _matches_query(doc, query)]
        return _SqliteCursor(matched)

    async def count_documents(self, query: Optional[Dict[str, Any]] = None) -> int:
        return sum(1 for _, doc in self._all_rows() if _matches_query(doc, query))

    async def insert_one(self, doc: Dict[str, Any]):
        payload = dict(doc)
        row_key = str(payload.get("id") or payload.get("slug") or uuid.uuid4())
        with self._db._lock:
            self._db._conn.execute(
                "INSERT OR REPLACE INTO kv_docs (collection, row_key, doc_json) VALUES (?, ?, ?)",
                (self._name, row_key, json.dumps(payload)),
            )
            self._db._conn.commit()
        return _SqliteResult(matched_count=1)

    async def update_one(self, query: Dict[str, Any], update: Dict[str, Any], upsert: bool = False) -> _SqliteResult:
        rows = self._all_rows()
        for row_key, doc in rows:
            if _matches_query(doc, query):
                self._apply_update(doc, update)
                with self._db._lock:
                    self._db._conn.execute(
                        "UPDATE kv_docs SET doc_json = ? WHERE collection = ? AND row_key = ?",
                        (json.dumps(doc), self._name, row_key),
                    )
                    self._db._conn.commit()
                return _SqliteResult(matched_count=1)
        if upsert:
            new_doc = {k: v for k, v in query.items() if not k.startswith("$") and not isinstance(v, dict)}
            self._apply_update(new_doc, update)
            await self.insert_one(new_doc)
            return _SqliteResult(matched_count=1)
        return _SqliteResult(matched_count=0)

    def _apply_update(self, doc: Dict[str, Any], update: Dict[str, Any]) -> None:
        for k, v in update.get("$set", {}).items():
            doc[k] = v
        for k, v in update.get("$addToSet", {}).items():
            lst = doc.setdefault(k, [])
            if isinstance(lst, list) and v not in lst:
                lst.append(v)
        for k, v in update.get("$pull", {}).items():
            lst = doc.get(k)
            if isinstance(lst, list):
                doc[k] = [item for item in lst if item != v]

    async def update_many(self, query: Dict[str, Any], update: Dict[str, Any]) -> _SqliteResult:
        count = 0
        rows = self._all_rows()
        with self._db._lock:
            for row_key, doc in rows:
                if _matches_query(doc, query):
                    self._apply_update(doc, update)
                    self._db._conn.execute(
                        "UPDATE kv_docs SET doc_json = ? WHERE collection = ? AND row_key = ?",
                        (json.dumps(doc), self._name, row_key),
                    )
                    count += 1
            self._db._conn.commit()
        return _SqliteResult(matched_count=count)

    async def bulk_write(self, ops: List[Any]):
        for op in ops:
            if isinstance(op, UpdateOne):
                await self.update_one(op._filter, op._doc, upsert=op._upsert)

    async def delete_one(self, query: Dict[str, Any]) -> _SqliteResult:
        for row_key, doc in self._all_rows():
            if _matches_query(doc, query):
                with self._db._lock:
                    self._db._conn.execute(
                        "DELETE FROM kv_docs WHERE collection = ? AND row_key = ?",
                        (self._name, row_key),
                    )
                    self._db._conn.commit()
                return _SqliteResult(deleted_count=1)
        return _SqliteResult(deleted_count=0)


class _SqliteDownloadStream:
    def __init__(self, data: bytes):
        self._data = data

    async def read(self) -> bytes:
        return self._data


class _SqliteGridFSBucket:
    def __init__(self, db_ref: "_SqliteDatabase"):
        self._db = db_ref

    async def upload_from_stream(self, filename: str, source: Any, metadata: Optional[Dict[str, Any]] = None) -> str:
        file_id = str(uuid.uuid4())
        data = source.read() if hasattr(source, "read") else bytes(source)
        with self._db._lock:
            self._db._conn.execute(
                "INSERT INTO media_blobs (file_id, filename, metadata_json, data) VALUES (?, ?, ?, ?)",
                (file_id, filename, json.dumps(metadata or {}), data),
            )
            self._db._conn.commit()
        return file_id

    async def open_download_stream(self, file_id: str) -> _SqliteDownloadStream:
        with self._db._lock:
            cur = self._db._conn.execute(
                "SELECT data FROM media_blobs WHERE file_id = ?",
                (str(file_id),),
            )
            row = cur.fetchone()
        if not row:
            raise FileNotFoundError(f"Blob {file_id} not found")
        return _SqliteDownloadStream(row[0])

    async def delete(self, file_id: str) -> None:
        with self._db._lock:
            self._db._conn.execute("DELETE FROM media_blobs WHERE file_id = ?", (str(file_id),))
            self._db._conn.commit()


class _SqliteAdmin:
    async def command(self, name: str) -> Dict[str, Any]:
        return {"ok": 1}


class _SqliteClient:
    def __init__(self, db_ref: "_SqliteDatabase"):
        self.admin = _SqliteAdmin()
        self._db = db_ref

    def close(self) -> None:
        with self._db._lock:
            self._db._conn.close()


class _SqliteDatabase:
    def __init__(self, db_path: str):
        import threading

        Path(db_path).parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(db_path, check_same_thread=False)
        self._conn.execute("PRAGMA journal_mode=WAL")
        self._conn.execute(
            "CREATE TABLE IF NOT EXISTS kv_docs (collection TEXT, row_key TEXT, doc_json TEXT, PRIMARY KEY (collection, row_key))"
        )
        self._conn.execute(
            "CREATE TABLE IF NOT EXISTS media_blobs (file_id TEXT PRIMARY KEY, filename TEXT, metadata_json TEXT, data BLOB)"
        )
        self._conn.commit()
        self._lock = threading.Lock()
        self.is_sqlite = True
        self.users = _SqliteCollection(self, "users")
        self.projects = _SqliteCollection(self, "projects")
        self.blog_posts = _SqliteCollection(self, "blog_posts")
        self.leads = _SqliteCollection(self, "leads")
        self.media = _SqliteCollection(self, "media")
        self.analytics_events = _SqliteCollection(self, "analytics_events")

    def gridfs_bucket(self) -> _SqliteGridFSBucket:
        return _SqliteGridFSBucket(self)


def init_database(mongo_url: str, db_name: str):
    """Initializes either production Motor MongoDB or local SQLite persistence."""
    if mongo_url.startswith("sqlite:///"):
        sqlite_path = mongo_url[len("sqlite:///") :]
        db = _SqliteDatabase(sqlite_path)
        return _SqliteClient(db), db, None

    parsed_host = urlparse(mongo_url).hostname or "<unknown-host>"
    try:
        client = AsyncIOMotorClient(mongo_url, serverSelectionTimeoutMS=5000)
        db = client[db_name]
        return client, db, None
    except Exception as exc:
        return None, None, f"MongoDB DNS/configuration failed for host '{parsed_host}': {exc}"


def get_gridfs_bucket(db: Any):
    if hasattr(db, "gridfs_bucket"):
        return db.gridfs_bucket()
    return AsyncIOMotorGridFSBucket(db, bucket_name="media_fs")


async def decode_gridfs_id(file_id: str, db: Any):
    if hasattr(db, "gridfs_bucket"):
        return file_id
    from bson import ObjectId

    return ObjectId(file_id)
