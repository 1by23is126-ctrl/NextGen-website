import asyncio
import json
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Dict, List, Tuple

import pytest
from pymongo.errors import ServerSelectionTimeoutError

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import server  # noqa: E402

VERCEL_ORIGIN = "https://next-gen-website-rho.vercel.app"
EVIL_ORIGIN = "https://evil-attacker.example"


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def _wait_ready(port: int, timeout: float = 12.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/health", timeout=1.5) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.15)
    raise TimeoutError(f"uvicorn did not start on {port}")


def _http(
    method: str,
    url: str,
    body: dict | None = None,
    headers: dict | None = None,
) -> Tuple[int, Dict[str, str], str]:
    hdrs = dict(headers or {})
    data = json.dumps(body).encode("utf-8") if body is not None else None
    if data is not None:
        hdrs["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            return resp.status, {k.lower(): v for k, v in resp.headers.items()}, resp.read().decode("utf-8")
    except urllib.error.HTTPError as err:
        return err.code, {k.lower(): v for k, v in err.headers.items()}, err.read().decode("utf-8")


async def _call_asgi(
    method: str,
    path: str,
    headers: Dict[str, str],
    body: bytes = b"",
) -> Tuple[int, Dict[str, str], str]:
    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": method,
        "scheme": "https",
        "path": path,
        "raw_path": path.encode("ascii"),
        "query_string": b"",
        "root_path": "",
        "headers": [(k.lower().encode("latin-1"), v.encode("latin-1")) for k, v in headers.items()],
        "client": ("127.0.0.1", 55000),
        "server": ("127.0.0.1", 443),
    }
    sent = False
    done = asyncio.Event()
    status_code = 500
    resp_headers: Dict[str, str] = {}
    chunks: List[bytes] = []

    async def receive():
        nonlocal sent
        if not sent:
            sent = True
            return {"type": "http.request", "body": body, "more_body": False}
        await done.wait()
        return {"type": "http.disconnect"}

    async def send(message):
        nonlocal status_code, resp_headers
        if message["type"] == "http.response.start":
            status_code = message["status"]
            resp_headers = {k.decode("latin-1").lower(): v.decode("latin-1") for k, v in message.get("headers", [])}
        elif message["type"] == "http.response.body":
            chunks.append(message.get("body", b""))
            if not message.get("more_body", False):
                done.set()

    await server.app(scope, receive, send)
    return status_code, resp_headers, b"".join(chunks).decode("utf-8", "replace")


def test_live_uvicorn_cors_preflight_login_and_admin_access(tmp_path):
    port = _free_port()
    db_file = tmp_path / "cors_auth_test.db"
    env = {
        **__import__("os").environ,
        "MONGO_URL": f"sqlite:///{db_file}",
        "DB_NAME": "nextgen_test",
        "CORS_ORIGINS": "http://localhost:3000",  # Intentionally omit Vercel here to prove get_allowed_origins() keeps it!
    }
    proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "server:app", "--host", "127.0.0.1", "--port", str(port)],
        cwd=str(BACKEND_DIR),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    try:
        _wait_ready(port)
        base = f"http://127.0.0.1:{port}/api"

        # 1. OPTIONS preflight from exact Vercel origin
        st, hdrs, _ = _http(
            "OPTIONS",
            f"{base}/auth/login",
            headers={
                "Origin": VERCEL_ORIGIN,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Content-Type, Authorization",
            },
        )
        assert st == 200
        assert hdrs.get("access-control-allow-origin") == VERCEL_ORIGIN
        assert hdrs.get("access-control-allow-credentials") == "true"

        # 2. Disallowed origin must not receive ACAO or wildcard
        st_bad, hdrs_bad, _ = _http(
            "OPTIONS",
            f"{base}/auth/login",
            headers={"Origin": EVIL_ORIGIN, "Access-Control-Request-Method": "POST"},
        )
        assert "access-control-allow-origin" not in hdrs_bad

        # 3. Wrong credentials return 401 WITH exact Vercel CORS headers
        st_401, hdrs_401, _ = _http(
            "POST",
            f"{base}/auth/login",
            body={"email": "admin@nextgeninteriors.in", "password": "WrongPassword!"},
            headers={"Origin": VERCEL_ORIGIN},
        )
        assert st_401 == 401
        assert hdrs_401.get("access-control-allow-origin") == VERCEL_ORIGIN
        assert hdrs_401.get("access-control-allow-credentials") == "true"

        # 4. Correct credentials return 200 with JWT + CORS headers
        st_ok, hdrs_ok, raw_ok = _http(
            "POST",
            f"{base}/auth/login",
            body={"email": "admin@nextgeninteriors.in", "password": "NextGen@2025"},
            headers={"Origin": VERCEL_ORIGIN},
        )
        assert st_ok == 200, raw_ok
        assert hdrs_ok.get("access-control-allow-origin") == VERCEL_ORIGIN
        assert hdrs_ok.get("access-control-allow-credentials") == "true"
        token = json.loads(raw_ok)["token"]

        # 5. Authenticated /api/auth/me and /api/admin/dashboard succeed with CORS headers
        st_me, hdrs_me, _ = _http(
            "GET",
            f"{base}/auth/me",
            headers={"Origin": VERCEL_ORIGIN, "Authorization": f"Bearer {token}"},
        )
        assert st_me == 200
        assert hdrs_me.get("access-control-allow-origin") == VERCEL_ORIGIN

        st_dash, hdrs_dash, _ = _http(
            "GET",
            f"{base}/admin/dashboard?range=30d",
            headers={"Origin": VERCEL_ORIGIN, "Authorization": f"Bearer {token}"},
        )
        assert st_dash == 200
        assert hdrs_dash.get("access-control-allow-origin") == VERCEL_ORIGIN
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()


@pytest.mark.anyio
async def test_db_timeout_and_unhandled_exceptions_preserve_cors_headers(monkeypatch):
    class _BrokenUsers:
        async def find_one(self, *args, **kwargs):
            raise ServerSelectionTimeoutError("Simulated Atlas timeout")

    class _BrokenDb:
        users = _BrokenUsers()

    monkeypatch.setattr(server, "_startup_seeded", True)
    monkeypatch.setattr(server, "get_db", lambda: _BrokenDb())

    payload = json.dumps({"email": "admin@nextgeninteriors.in", "password": "NextGen@2025"}).encode("utf-8")
    headers = {"Origin": VERCEL_ORIGIN, "Content-Type": "application/json", "Content-Length": str(len(payload))}

    st, hdrs, raw = await _call_asgi("POST", "/api/auth/login", headers, payload)
    assert st == 503, raw
    assert hdrs.get("access-control-allow-origin") == VERCEL_ORIGIN
    assert hdrs.get("access-control-allow-credentials") == "true"
    assert "ServerSelectionTimeoutError" in json.loads(raw)["detail"]

    async def _boom(*args, **kwargs):
        raise RuntimeError("Unexpected failure")

    monkeypatch.setattr(_BrokenUsers, "find_one", _boom)
    st2, hdrs2, raw2 = await _call_asgi("POST", "/api/auth/login", headers, payload)
    assert st2 == 500, raw2
    assert hdrs2.get("access-control-allow-origin") == VERCEL_ORIGIN
    assert hdrs2.get("access-control-allow-credentials") == "true"
