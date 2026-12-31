"""Local-only prototype account and session storage."""
import hashlib
import hmac
import os
import re
import secrets
import sqlite3
import threading
import time
from collections import deque
from contextlib import contextmanager
from pathlib import Path

from fastapi import HTTPException, Request, Response
from pydantic import BaseModel, Field

DB_PATH = Path(os.environ.get("REPORTMITRA_DB", Path(__file__).resolve().parent / ".reportmitra" / "accounts.sqlite3"))
COOKIE = "mitra_session"
SESSION_AGE = 12 * 3600
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$")
_lock = threading.Lock()
_hash_slots = threading.BoundedSemaphore(2)
_attempts = {}


class Credentials(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)


@contextmanager
def db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=10)
    try:
        conn.execute("PRAGMA foreign_keys = ON")
        conn.executescript("""
        CREATE TABLE IF NOT EXISTS users(
            id INTEGER PRIMARY KEY,
            email TEXT NOT NULL UNIQUE,
            salt BLOB NOT NULL,
            password_hash BLOB NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sessions(
            token_hash TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            expires_at INTEGER NOT NULL
        );
        """)
        with conn:
            yield conn
    finally:
        conn.close()


def same_origin(request: Request):
    origin = request.headers.get("origin")
    if origin and origin != f"{request.url.scheme}://{request.url.netloc}":
        raise HTTPException(403, "Cross-origin requests are not allowed.")
    if request.headers.get("sec-fetch-site") == "cross-site":
        raise HTTPException(403, "Cross-origin requests are not allowed.")


def throttle(request: Request, guest: bool = False):
    """Separate guest access from password attempts; use server-resolved client IP."""
    now = time.monotonic()
    key = (request.client.host if request.client else "unknown", guest)
    with _lock:
        for k, q in list(_attempts.items()):
            while q and q[0] < now - 60:
                q.popleft()
            if not q:
                del _attempts[k]
        if len(_attempts) >= 2000 and key not in _attempts:
            raise HTTPException(429, "Too many attempts. Please wait a minute.")
        q = _attempts.setdefault(key, deque())
        if len(q) >= (30 if guest else 12):
            raise HTTPException(429, "Too many attempts. Please wait a minute.")
        q.append(now)


def prune_sessions(conn):
    conn.execute("DELETE FROM sessions WHERE expires_at<=?", (int(time.time()),))
    conn.execute("DELETE FROM users WHERE (email='guest' OR email LIKE 'guest:%') AND NOT EXISTS (SELECT 1 FROM sessions WHERE sessions.user_id=users.id)")


def password_hash(password: str, salt: bytes) -> bytes:
    with _hash_slots:
        return hashlib.scrypt(password.encode("utf-8"), salt=salt,
                              n=2**17, r=8, p=1, maxmem=256*1024*1024, dklen=32)


def normalized_email(email: str) -> str:
    email = email.strip().lower()
    if not EMAIL_RE.fullmatch(email):
        raise HTTPException(400, "Enter an email-shaped username, such as you@example.test.")
    return email


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def current_user(request: Request):
    token = request.cookies.get(COOKIE, "")
    if not token or len(token) > 128:
        return None
    with db() as conn:
        prune_sessions(conn)
        result = conn.execute(
            "SELECT users.id, users.email FROM sessions JOIN users ON users.id=sessions.user_id WHERE token_hash=? AND expires_at>?",
            (token_hash(token), int(time.time()))
        ).fetchone()
        if result and (result[1] == "guest" or result[1].startswith("guest:")):
            return (result[0], "guest")
        return result


def require_user(request: Request):
    user = current_user(request)
    if not user:
        raise HTTPException(401, "Please sign in.")
    return user


def clear_session(request: Request):
    old = request.cookies.get(COOKIE, "")
    if old and len(old) <= 128:
        with db() as conn:
            conn.execute("DELETE FROM sessions WHERE token_hash=?", (token_hash(old),))
            prune_sessions(conn)


def make_session(request: Request, response: Response, user_id: int, email: str):
    clear_session(request)
    token = secrets.token_urlsafe(32)
    now = int(time.time())
    with db() as conn:
        conn.execute("DELETE FROM sessions WHERE expires_at<=?", (now,))
        conn.execute("INSERT INTO sessions VALUES(?,?,?)", (token_hash(token), user_id, now+SESSION_AGE))
    response.set_cookie(COOKIE, token, max_age=SESSION_AGE, httponly=True,
                        samesite="strict", secure=request.url.scheme == "https", path="/")
    response.headers["Cache-Control"] = "no-store"
    return {"email": email}


def install_routes(app):
    @app.post("/api/account/register")
    def register(data: Credentials, request: Request, response: Response):
        same_origin(request)
        throttle(request)
        email = normalized_email(data.email)
        if len(data.password) < 8:
            raise HTTPException(400, "Choose a password with at least 8 characters.")
        salt = secrets.token_bytes(16)
        digest = password_hash(data.password, salt)
        try:
            with db() as conn:
                row = conn.execute("INSERT INTO users (email,salt,password_hash) VALUES(?,?,?)", (email, salt, digest))
                user_id = row.lastrowid
        except sqlite3.IntegrityError:
            raise HTTPException(409, "An account with that email already exists.") from None
        return make_session(request, response, user_id, email)

    @app.post("/api/account/login")
    def login(data: Credentials, request: Request, response: Response):
        same_origin(request)
        throttle(request)
        email = normalized_email(data.email)
        with db() as conn:
            row = conn.execute("SELECT id,salt,password_hash FROM users WHERE email=?", (email,)).fetchone()
        # Perform the same expensive calculation for nonexistent accounts.
        actual = password_hash(data.password, row[1] if row else b"\0"*16)
        if not row or not hmac.compare_digest(actual, row[2]):
            raise HTTPException(401, "Incorrect email or password.")
        return make_session(request, response, row[0], email)

    @app.get("/api/account/me")
    def me(request: Request, response: Response):
        user = require_user(request)
        response.headers["Cache-Control"] = "no-store"
        return {"email": user[1]}

    @app.post("/api/account/guest")
    def guest(request: Request, response: Response):
        same_origin(request)
        throttle(request, guest=True)
        clear_session(request)
        token = secrets.token_urlsafe(32)
        now = int(time.time())
        with db() as conn:
            prune_sessions(conn)
            row = conn.execute("INSERT INTO users (email,salt,password_hash) VALUES(?,x'00',x'00')", ("guest:"+secrets.token_hex(16),))
            conn.execute("INSERT INTO sessions VALUES(?,?,?)", (token_hash(token), row.lastrowid, now+SESSION_AGE))
        response.set_cookie(COOKIE, token, max_age=SESSION_AGE, httponly=True,
                            samesite="strict", secure=request.url.scheme == "https", path="/")
        response.headers["Cache-Control"] = "no-store"
        return {"email": "guest"}

    @app.post("/api/account/logout")
    def logout(request: Request, response: Response):
        same_origin(request)
        clear_session(request)
        response.delete_cookie(COOKIE, path="/", httponly=True, samesite="strict")
        response.headers["Cache-Control"] = "no-store"
        return {"ok": True}
