"""Data access layer backed by Supabase PostgREST (no SQLite)."""

import copy
import json
import re
from datetime import datetime, timezone

from .db import get_db

USERS = "oustadi_users"
SHEETS = "oustadi_sheets"
FAVORITES = "oustadi_favorites"
GENERATIONS = "oustadi_generations"


def _now():
    return datetime.now(timezone.utc).isoformat()


def _first(payload):
    return payload[0] if isinstance(payload, list) and payload else None


def _total_from_headers(headers, fallback):
    raw = ""
    for key, value in (headers or {}).items():
        if key.lower() == "content-range":
            raw = str(value)
            break
    if "/" in raw:
        tail = raw.rsplit("/", 1)[1].strip()
        if tail.isdigit():
            return int(tail)
    return fallback


def _sheet(row):
    if row is None:
        return None
    data = dict(row)
    try:
        data["content"] = json.loads(data.get("content") or "{}")
    except (TypeError, ValueError):
        data["content"] = {}
    if not isinstance(data["content"], dict):
        data["content"] = {}
    return data


def _attach_author_names(client, rows):
    rows = [dict(row) for row in rows]
    ids = sorted({row.get("author_id") for row in rows if row.get("author_id") is not None})
    names = {}
    if ids:
        payload, _ = client.request(
            "GET",
            USERS,
            params={"select": "id,name", "id": f"in.({','.join(str(i) for i in ids)})"},
        )
        for user in payload or []:
            names[user.get("id")] = user.get("name") or ""
    for row in rows:
        row["author_name"] = names.get(row.get("author_id"), "")
    return rows


def _duration(meta):
    return int(meta.get("duration_min") or meta.get("duration") or 45)


def get_user(user_id):
    if not user_id:
        return None
    try:
        uid = int(user_id)
    except (TypeError, ValueError):
        return None
    payload, _ = get_db().request(
        "GET", USERS, params={"select": "*", "id": f"eq.{uid}", "limit": 1}
    )
    return dict(_first(payload)) if _first(payload) else None


def get_user_by_email(email):
    clean = (email or "").strip().lower()
    if not clean:
        return None
    payload, _ = get_db().request(
        "GET", USERS, params={"select": "*", "email": f"eq.{clean}", "limit": 1}
    )
    row = _first(payload)
    return dict(row) if row else None


def create_user(name, email, password_hash, school=None, locale="ar", role="teacher"):
    payload, _ = get_db().request(
        "POST",
        USERS,
        data={
            "name": name,
            "email": (email or "").strip().lower(),
            "password_hash": password_hash,
            "school": school or None,
            "locale": locale,
            "role": role,
        },
        prefer="return=representation",
    )
    row = _first(payload)
    return row["id"] if row else None


def update_user_locale(user_id, locale):
    get_db().request(
        "PATCH",
        USERS,
        params={"id": f"eq.{int(user_id)}"},
        data={"locale": locale},
        prefer="return=minimal",
    )


def create_sheet(author_id, meta, content, status="draft", visibility="private"):
    payload, _ = get_db().request(
        "POST",
        SHEETS,
        data={
            "author_id": int(author_id),
            "level": meta.get("level", "ce2"),
            "subject": meta.get("subject", "arabe"),
            "unit": (meta.get("unit") or "").strip(),
            "title": (meta.get("title") or "").strip(),
            "duration_min": _duration(meta),
            "language": meta.get("language", "ar"),
            "content": json.dumps(content, ensure_ascii=False),
            "status": status,
            "visibility": visibility,
        },
        prefer="return=representation",
    )
    row = _first(payload)
    return row["id"] if row else None


def update_sheet(sheet_id, author_id, meta, content):
    payload, _ = get_db().request(
        "PATCH",
        SHEETS,
        params={"id": f"eq.{int(sheet_id)}", "author_id": f"eq.{int(author_id)}"},
        data={
            "level": meta.get("level", "ce2"),
            "subject": meta.get("subject", "arabe"),
            "unit": (meta.get("unit") or "").strip(),
            "title": (meta.get("title") or "").strip(),
            "duration_min": _duration(meta),
            "language": meta.get("language", "ar"),
            "content": json.dumps(content, ensure_ascii=False),
            "updated_at": _now(),
        },
        prefer="return=representation",
    )
    return bool(payload)


def get_sheet(sheet_id):
    try:
        sid = int(sheet_id)
    except (TypeError, ValueError):
        return None
    client = get_db()
    payload, _ = client.request(
        "GET", SHEETS, params={"select": "*", "id": f"eq.{sid}", "limit": 1}
    )
    row = _first(payload)
    if not row:
        return None
    rows = _attach_author_names(client, [row])
    return _sheet(rows[0])


def list_user_sheets(user_id):
    client = get_db()
    payload, _ = client.request(
        "GET",
        SHEETS,
        params={
            "select": "*",
            "author_id": f"eq.{int(user_id)}",
            "order": "updated_at.desc,id.desc",
        },
    )
    rows = _attach_author_names(client, payload or [])
    return [_sheet(row) for row in rows]


def list_public_sheets(q="", level="", subject="", language="", page=1, per_page=9):
    client = get_db()
    page = max(1, int(page or 1))
    per_page = max(1, int(per_page or 9))
    offset = (page - 1) * per_page
    params = {
        "select": "*",
        "visibility": "eq.public",
        "status": "eq.published",
        "order": "created_at.desc,id.desc",
        "limit": per_page,
        "offset": offset,
    }
    if q:
        safe = re.sub(r"[,()*]", " ", q).strip()
        if safe:
            params["or"] = f"(title.ilike.*{safe}*,unit.ilike.*{safe}*)"
    if level:
        params["level"] = f"eq.{level}"
    if subject:
        params["subject"] = f"eq.{subject}"
    if language:
        params["language"] = f"eq.{language}"
    payload, headers = client.request(
        "GET", SHEETS, params=params, prefer="count=exact"
    )
    rows = payload or []
    total = _total_from_headers(headers, len(rows))
    pages = max(1, (total + per_page - 1) // per_page)
    rows = _attach_author_names(client, rows)
    return [_sheet(row) for row in rows], total, pages


def delete_sheet(sheet_id, author_id):
    payload, _ = get_db().request(
        "DELETE",
        SHEETS,
        params={"id": f"eq.{int(sheet_id)}", "author_id": f"eq.{int(author_id)}"},
        prefer="return=representation",
    )
    return bool(payload)


def set_visibility(sheet_id, author_id, public):
    payload, _ = get_db().request(
        "PATCH",
        SHEETS,
        params={"id": f"eq.{int(sheet_id)}", "author_id": f"eq.{int(author_id)}"},
        data={
            "visibility": "public" if public else "private",
            "status": "published" if public else "draft",
            "updated_at": _now(),
        },
        prefer="return=representation",
    )
    return bool(payload)


def duplicate_sheet(sheet_id, author_id):
    source = get_sheet(sheet_id)
    if not source:
        return None
    content = copy.deepcopy(source["content"])
    meta = content.setdefault("meta", {})
    meta["title"] = ((meta.get("title") or "").strip() + " (copie)").strip()
    return create_sheet(author_id, meta, content, status="draft", visibility="private")


def _count(table, filters=None):
    params = {"select": "id", "limit": 1}
    params.update(filters or {})
    payload, headers = get_db().request(
        "GET", table, params=params, prefer="count=exact"
    )
    return _total_from_headers(headers, len(payload or []))


def count_public_sheets():
    return _count(
        SHEETS, {"visibility": "eq.public", "status": "eq.published"}
    )


def count_user_sheets(user_id):
    return _count(SHEETS, {"author_id": f"eq.{int(user_id)}"})


def log_generation(user_id, provider, status="ok", tokens_in=None, tokens_out=None):
    get_db().request(
        "POST",
        GENERATIONS,
        data={
            "user_id": int(user_id) if user_id else None,
            "provider": provider,
            "status": status,
            "tokens_in": tokens_in,
            "tokens_out": tokens_out,
        },
        prefer="return=minimal",
    )
