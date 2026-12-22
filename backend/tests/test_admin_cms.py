"""
Comprehensive integration & security test suite for NextGen Interiors Admin Command Centre & CMS.
Launches a real ephemeral uvicorn HTTP server backed by persistent SQLite storage and verifies
auth, media security/variants/replace/safe-delete, project CMS, CRM/CSV, analytics, and restarts.
"""

import os
import socket
import struct
import subprocess
import sys
import time
import uuid
import zlib
from pathlib import Path

import pytest
import requests

BACKEND_DIR = Path(__file__).resolve().parents[1]
PYTHON = sys.executable


def make_tiny_png(width: int = 1280, height: int = 720) -> bytes:
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    raw_row = b"\x00" + (b"\x20\x1c\x18" * 4)
    idat = zlib.compress(raw_row)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")


def free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def start_uvicorn(port: int, db_path: Path):
    env = os.environ.copy()
    env["MONGO_URL"] = f"sqlite:///{db_path.as_posix()}"
    env["DB_NAME"] = "nextgen_test"
    env["JWT_SECRET"] = "test-super-secret-jwt-key-minimum-32-chars-ok"
    env["ADMIN_EMAIL"] = "admin@nextgeninteriors.in"
    env["ADMIN_PASSWORD"] = "NextGen@2025"

    proc = subprocess.Popen(
        [PYTHON, "-m", "uvicorn", "server:app", "--host", "127.0.0.1", "--port", str(port)],
        cwd=str(BACKEND_DIR),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    base_url = f"http://127.0.0.1:{port}"
    for _ in range(40):
        try:
            r = requests.get(f"{base_url}/api/health", timeout=1)
            if r.status_code == 200:
                return proc, base_url
        except Exception:
            pass
        time.sleep(0.25)
    proc.terminate()
    raise RuntimeError("Ephemeral uvicorn did not start cleanly")


@pytest.fixture(scope="module")
def server_ctx(tmp_path_factory):
    db_file = tmp_path_factory.mktemp("ngi_cms") / "cms_test.db"
    port = free_port()
    proc, base_url = start_uvicorn(port, db_file)
    yield {"proc": proc, "base_url": base_url, "db_file": db_file, "port": port}
    if proc.poll() is None:
        proc.terminate()
        proc.wait(timeout=5)


def login_headers(base_url: str) -> dict:
    r = requests.post(
        f"{base_url}/api/auth/login",
        json={"email": "admin@nextgeninteriors.in", "password": "NextGen@2025"},
        timeout=5,
    )
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


class TestAdminCMSAndPersistence:
    def test_auth_required_on_admin_endpoints(self, server_ctx):
        base = server_ctx["base_url"]
        for method, path in (
            ("GET", "/api/admin/dashboard"),
            ("GET", "/api/admin/projects"),
            ("POST", "/api/admin/projects"),
            ("GET", "/api/admin/media"),
            ("GET", "/api/leads"),
            ("GET", "/api/admin/leads/export.csv"),
        ):
            res = requests.request(method, f"{base}{path}", timeout=5)
            assert res.status_code == 401, f"{method} {path} returned {res.status_code}"

    def test_media_upload_security_replace_project_publish_and_restart(self, server_ctx):
        base = server_ctx["base_url"]
        headers = login_headers(base)

        # Reject SVG XSS payload
        bad = requests.post(
            f"{base}/api/admin/media/upload",
            headers=headers,
            files={"file": ("xss.svg", b"<svg onload=alert(1)></svg>", "image/svg+xml")},
            timeout=5,
        )
        assert bad.status_code == 400

        # Upload valid 1400x800 PNG + verify intrinsic dimensions & security headers
        png_bytes = make_tiny_png(1400, 800)
        up = requests.post(
            f"{base}/api/admin/media/upload",
            headers=headers,
            files={"file": ("living-study.png", png_bytes, "image/png")},
            data={"alt": "Living room study", "tags": "living, oak"},
            timeout=5,
        )
        assert up.status_code == 200, up.text
        asset = up.json()
        assert asset["width"] == 1400
        assert asset["height"] == 800

        stream = requests.get(f"{base}{asset['url']}", timeout=5)
        assert stream.status_code == 200
        assert stream.content == png_bytes
        assert stream.headers.get("content-security-policy") == "default-src 'none'"
        assert stream.headers.get("x-content-type-options") == "nosniff"

        # Bulk upload
        bulk = requests.post(
            f"{base}/api/admin/media/bulk",
            headers=headers,
            files=[
                ("files", ("plate-a.png", make_tiny_png(1600, 900), "image/png")),
                ("files", ("plate-b.png", make_tiny_png(1024, 438), "image/png")),
            ],
            timeout=10,
        )
        assert bulk.status_code == 200
        assert len(bulk.json()["uploaded"]) == 2
        plate_a = bulk.json()["uploaded"][0]

        # Create draft project referencing uploaded media
        slug = f"courtyard-villa-{uuid.uuid4().hex[:6]}"
        proj_payload = {
            "slug": slug,
            "title": "Courtyard Villa",
            "category": "villa",
            "status": "draft",
            "location": "Bengaluru",
            "year": 2025,
            "area": "4,500 sq ft",
            "duration": "10 months",
            "cover_image": asset["url"],
            "cover_media_id": asset["id"],
            "gallery_meta": [
                {
                    "media_id": plate_a["id"],
                    "src": plate_a["url"],
                    "alt": "Kitchen view",
                    "width": 1600,
                    "height": 900,
                    "order": 0,
                }
            ],
            "overview": "Architectural overview.",
            "challenge": "Brief text.",
            "concept": "Concept text.",
            "materials": ["Teak", "Travertine"],
            "featured": True,
        }
        created = requests.post(f"{base}/api/admin/projects", headers=headers, json=proj_payload, timeout=5)
        assert created.status_code == 200, created.text
        proj = created.json()

        # Draft hidden publicly, visible via admin preview
        assert requests.get(f"{base}/api/projects/{slug}", timeout=5).status_code == 404
        assert requests.get(f"{base}/api/projects/{slug}?preview=true", headers=headers, timeout=5).status_code == 200

        # Safe deletion guard 409 while in use
        assert requests.delete(f"{base}/api/admin/media/{asset['id']}", headers=headers, timeout=5).status_code == 409

        # In-place replacement updates dimensions
        rep = requests.post(
            f"{base}/api/admin/media/{asset['id']}/replace",
            headers=headers,
            files={"file": ("living-replaced.png", make_tiny_png(1920, 1080), "image/png")},
            timeout=5,
        )
        assert rep.status_code == 200
        assert rep.json()["width"] == 1920

        # Publish & verify public visibility
        assert requests.patch(
            f"{base}/api/admin/projects/{proj['id']}",
            headers=headers,
            json={"status": "published"},
            timeout=5,
        ).status_code == 200
        assert requests.get(f"{base}/api/projects/{slug}", timeout=5).status_code == 200

        # Consultation deduplication, status validation (400), notes, CSV, analytics
        lead_payload = {
            "name": "Aarav Menon",
            "email": "aarav@example.com",
            "phone": "+91 98450 11111",
            "project_type": "Residence",
            "preferred_date": "2026-01-15",
            "message": "=CMD() formula test",
            "source": "consultation",
        }
        l1 = requests.post(f"{base}/api/leads", json=lead_payload, timeout=5)
        l2 = requests.post(f"{base}/api/leads", json=lead_payload, timeout=5)
        assert l1.status_code == 200 and l2.status_code == 200
        assert l1.json()["id"] == l2.json()["id"]

        assert requests.patch(
            f"{base}/api/leads/{l1.json()['id']}",
            headers=headers,
            json={"status": "bogus"},
            timeout=5,
        ).status_code == 400

        assert requests.patch(
            f"{base}/api/leads/{l1.json()['id']}",
            headers=headers,
            json={"status": "scheduled", "notes": "Confirmed studio meeting"},
            timeout=5,
        ).status_code == 200

        csv_res = requests.get(f"{base}/api/admin/leads/export.csv", headers=headers, timeout=5)
        assert csv_res.status_code == 200
        assert "'=CMD()" in csv_res.text  # CSV formula injection neutralized

        bot_ev = requests.post(
            f"{base}/api/analytics/events",
            headers={"User-Agent": "Googlebot/2.1 (+http://www.google.com/bot.html)"},
            json={"session_id": "bot123", "path": "/", "event_type": "page_view"},
            timeout=5,
        )
        assert bot_ev.status_code == 202 and bot_ev.json()["recorded"] is False

        human_ev = requests.post(
            f"{base}/api/analytics/events",
            headers={"User-Agent": "Mozilla/5.0 Chrome/120.0.0.0"},
            json={
                "session_id": "human-sess-1",
                "path": f"/portfolio/{slug}",
                "project_slug": slug,
                "event_type": "project_view",
                "viewport_width": 1440,
            },
            timeout=5,
        )
        assert human_ev.status_code == 202 and human_ev.json()["recorded"] is True

        dash = requests.get(f"{base}/api/admin/dashboard?range=30d", headers=headers, timeout=5).json()
        assert dash["kpis"]["total_views"] >= 1
        assert any(p["slug"] == slug for p in dash["top_projects"])

        # Hard server restart against same persistent storage file!
        server_ctx["proc"].terminate()
        server_ctx["proc"].wait(timeout=5)
        new_proc, new_base = start_uvicorn(server_ctx["port"], server_ctx["db_file"])
        server_ctx["proc"] = new_proc
        server_ctx["base_url"] = new_base

        new_headers = login_headers(new_base)
        assert requests.get(f"{new_base}/api/projects/{slug}", timeout=5).status_code == 200
        persisted_leads = requests.get(f"{new_base}/api/leads", headers=new_headers, timeout=5).json()
        assert any(l["notes"] == "Confirmed studio meeting" for l in persisted_leads)
