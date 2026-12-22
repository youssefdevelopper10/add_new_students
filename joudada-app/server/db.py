"""SQLite database for user accounts (standard library only, no extra dependency).

Database file: joudada-app/instance/fiches.sqlite (override with DATABASE_PATH).
"""

import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB = APP_DIR / "instance" / "fiches.sqlite"


def db_path():
    return os.environ.get("DATABASE_PATH") or str(DEFAULT_DB)


def get_connection():
    path = db_path()
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, timeout=10)
    conn.row_factory = sqlite3.Row
    return conn


@contextmanager
def connect():
    """Open a connection, commit on success and always close it (Windows file locks)."""
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    with connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                school TEXT NOT NULL DEFAULT '',
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            "CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email COLLATE NOCASE)"
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS fiches (
                id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                author TEXT NOT NULL DEFAULT '',
                author_email TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'published',
                visibility TEXT NOT NULL DEFAULT 'private',
                provider TEXT NOT NULL DEFAULT '',
                design TEXT NOT NULL DEFAULT 'classic',
                color TEXT NOT NULL DEFAULT '#6A3D9A',
                content TEXT NOT NULL,
                usage TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        columns = {row["name"] for row in conn.execute("PRAGMA table_info(fiches)").fetchall()}
        if "usage" not in columns:
            conn.execute("ALTER TABLE fiches ADD COLUMN usage TEXT NOT NULL DEFAULT ''")
        if "design" not in columns:
            conn.execute("ALTER TABLE fiches ADD COLUMN design TEXT NOT NULL DEFAULT 'classic'")
        if "color" not in columns:
            conn.execute("ALTER TABLE fiches ADD COLUMN color TEXT NOT NULL DEFAULT '#6A3D9A'")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_fiches_user ON fiches(user_id)")


def public_user(user):
    if not user:
        return None
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "school": user.get("school", ""),
        "created_at": user["created_at"],
    }


def create_user(name, email, password_hash, school=""):
    created_at = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with connect() as conn:
        cur = conn.execute(
            "INSERT INTO users (name, email, school, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
            (name, email, school, password_hash, created_at),
        )
        user_id = cur.lastrowid
    return public_user(get_user_by_id(user_id))


def get_user_by_id(user_id):
    with connect() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return dict(row) if row else None


def get_user_by_email(email):
    with connect() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ? COLLATE NOCASE", (email,)
        ).fetchone()
        return dict(row) if row else None


def update_user(user_id, name, school):
    with connect() as conn:
        conn.execute(
            "UPDATE users SET name = ?, school = ? WHERE id = ?", (name, school, user_id)
        )
    return public_user(get_user_by_id(user_id))


# ---------- Fiches enregistrées par compte ----------
def fiche_to_public(row):
    if not row:
        return None
    try:
        content = json.loads(row["content"]) if row["content"] else {}
    except (ValueError, TypeError):
        content = {}
    raw_usage = row["usage"] if "usage" in row.keys() else ""
    try:
        usage = json.loads(raw_usage) if raw_usage else None
    except (ValueError, TypeError):
        usage = None
    design = row["design"] if "design" in row.keys() and row["design"] else "classic"
    color = row["color"] if "color" in row.keys() and row["color"] else "#6A3D9A"
    return {
        "id": row["id"],
        "author": row["author"],
        "author_email": row["author_email"],
        "status": row["status"],
        "visibility": row["visibility"],
        "provider": row["provider"],
        "design": design,
        "color": color,
        "content": content,
        "usage": usage if isinstance(usage, dict) else None,
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def list_fiches(user_id):
    with connect() as conn:
        rows = conn.execute(
            "SELECT * FROM fiches WHERE user_id = ? ORDER BY updated_at DESC", (user_id,)
        ).fetchall()
        return [dict(row) for row in rows]


def get_fiche(fiche_id):
    with connect() as conn:
        row = conn.execute("SELECT * FROM fiches WHERE id = ?", (fiche_id,)).fetchone()
        return dict(row) if row else None


def save_fiche(record):
    with connect() as conn:
        conn.execute(
            """
            INSERT INTO fiches (id, user_id, author, author_email, status, visibility, provider, design, color, content, usage, created_at, updated_at)
            VALUES (:id, :user_id, :author, :author_email, :status, :visibility, :provider, :design, :color, :content, :usage, :created_at, :updated_at)
            ON CONFLICT(id) DO UPDATE SET
                author = excluded.author,
                author_email = excluded.author_email,
                status = excluded.status,
                visibility = excluded.visibility,
                provider = excluded.provider,
                design = excluded.design,
                color = excluded.color,
                content = excluded.content,
                usage = excluded.usage,
                updated_at = excluded.updated_at
            """,
            record,
        )


def delete_fiche(fiche_id, user_id):
    with connect() as conn:
        cur = conn.execute(
            "DELETE FROM fiches WHERE id = ? AND user_id = ?", (fiche_id, user_id)
        )
        return cur.rowcount > 0
