"""Supabase backend (Auth admin + PostgREST) using the standard library only.

Enabled automatically when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set
(see .env). Otherwise the app keeps using the local SQLite database.

Security: the service_role key stays server-side (never sent to the browser).
"""

import json
import os
import urllib.error
import urllib.parse
import urllib.request


class SupabaseError(Exception):
    def __init__(self, code, message="", status=400):
        super().__init__(message or code)
        self.code = code
        self.message = message
        self.status = status


def _env(name):
    return os.environ.get(name, "").strip()


def is_configured():
    return bool(_env("SUPABASE_URL") and _env("SUPABASE_SERVICE_ROLE_KEY"))


def _base_url():
    return _env("SUPABASE_URL").rstrip("/")


def _anon_key():
    return _env("SUPABASE_ANON_KEY") or _env("SUPABASE_SERVICE_ROLE_KEY")


def _request(method, path, body=None, headers=None, timeout=20):
    """Call Supabase and return (status, parsed_json). status 0 = network error."""
    url = _base_url() + path
    request_headers = {
        "apikey": _env("SUPABASE_SERVICE_ROLE_KEY"),
        "Authorization": "Bearer " + _env("SUPABASE_SERVICE_ROLE_KEY"),
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    if headers:
        request_headers.update(headers)
    data = json.dumps(body, ensure_ascii=False).encode("utf-8") if body is not None else None
    request = urllib.request.Request(url, data=data, headers=request_headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            raw = response.read().decode("utf-8")
            return response.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", "replace")
        try:
            payload = json.loads(raw) if raw else {}
        except ValueError:
            payload = {"message": raw}
        return exc.code, payload
    except Exception as exc:  # network, timeout, DNS...
        return 0, {"message": str(exc)}


def _profile_from_user(user, fallback_name="", fallback_school=""):
    if not isinstance(user, dict):
        return None
    meta = user.get("user_metadata") or {}
    email = user.get("email") or ""
    name = meta.get("full_name") or meta.get("name") or fallback_name or email.split("@")[0]
    return {
        "id": user.get("id"),
        "name": name,
        "email": email,
        "school": meta.get("school") or fallback_school or "",
        "created_at": user.get("created_at") or "",
    }


# ---------- Auth ----------
def signup(name, email, password, school=""):
    status, payload = _request(
        "POST",
        "/auth/v1/admin/users",
        {
            "email": email,
            "password": password,
            "email_confirm": True,
            "user_metadata": {"full_name": name, "school": school},
        },
    )
    if status in (200, 201) and isinstance(payload, dict) and payload.get("id"):
        user = _profile_from_user(payload, name, school)
        # Le trigger SQL crée le profil ; on s'assure qu'il existe aussi.
        _request(
            "POST",
            "/rest/v1/profiles",
            {"id": user["id"], "full_name": name, "school": school},
            headers={"Prefer": "resolution=merge-duplicates,return=minimal"},
        )
        return user

    if status == 422:
        raise SupabaseError("email_exists", "Cet e-mail est déjà utilisé.", 409)
    raise SupabaseError("server_error", "Service de comptes indisponible.", 503)


def login(email, password):
    status, payload = _request(
        "POST",
        "/auth/v1/token?grant_type=password",
        {"email": email, "password": password},
        headers={
            "apikey": _anon_key(),
            "Authorization": "Bearer " + _anon_key(),
        },
    )
    if status == 200 and isinstance(payload, dict) and isinstance(payload.get("user"), dict):
        return _profile_from_user(payload["user"])
    if status in (400, 401, 422):
        raise SupabaseError("invalid_credentials", "Identifiants incorrects.", 401)
    raise SupabaseError("server_error", "Service de comptes indisponible.", 503)


def get_user(user_id):
    if not user_id:
        return None
    status, payload = _request("GET", "/auth/v1/admin/users/" + urllib.parse.quote(str(user_id)))
    if status == 200 and isinstance(payload, dict) and payload.get("id"):
        return _profile_from_user(payload)
    return None


def update_user(user_id, name, school):
    status, payload = _request(
        "PUT",
        "/auth/v1/admin/users/" + urllib.parse.quote(str(user_id)),
        {"user_metadata": {"full_name": name, "school": school}},
    )
    if status != 200 or not isinstance(payload, dict):
        raise SupabaseError("server_error", "Mise à jour du profil impossible.", 503)
    _request(
        "PATCH",
        "/rest/v1/profiles?id=eq." + urllib.parse.quote(str(user_id)),
        {"full_name": name, "school": school},
        headers={"Prefer": "return=minimal"},
    )
    return _profile_from_user(payload, name, school)


# ---------- Fiches ----------
def fiche_to_public(row):
    if not row:
        return None
    content = row.get("content")
    if isinstance(content, str):
        try:
            content = json.loads(content)
        except (ValueError, TypeError):
            content = {}
    if not isinstance(content, dict):
        content = {}
    usage = row.get("usage")
    if isinstance(usage, str):
        try:
            usage = json.loads(usage)
        except (ValueError, TypeError):
            usage = None
    return {
        "id": row.get("id"),
        "user_id": row.get("user_id"),
        "author": row.get("author") or "",
        "author_email": row.get("author_email") or "",
        "status": row.get("status") or "published",
        "visibility": row.get("visibility") or "private",
        "provider": row.get("provider") or "",
        "design": row.get("design") or "classic",
        "color": row.get("color") or "#6A3D9A",
        "content": content,
        "usage": usage if isinstance(usage, dict) else None,
        "created_at": row.get("created_at") or "",
        "updated_at": row.get("updated_at") or "",
    }


def list_fiches(user_id):
    query = (
        "/rest/v1/fiches?select=*&user_id=eq."
        + urllib.parse.quote(str(user_id))
        + "&order=updated_at.desc"
    )
    status, payload = _request("GET", query)
    if status == 200 and isinstance(payload, list):
        return payload
    raise SupabaseError("server_error", "Lecture des fiches impossible.", 503)


def get_fiche(fiche_id):
    if not fiche_id:
        return None
    query = (
        "/rest/v1/fiches?select=*&id=eq."
        + urllib.parse.quote(str(fiche_id), safe="")
        + "&limit=1"
    )
    status, payload = _request("GET", query)
    if status == 200 and isinstance(payload, list):
        return payload[0] if payload else None
    return None


def save_fiche(record):
    content = record.get("content")
    if isinstance(content, str):
        content = json.loads(content) if content else {}
    usage = record.get("usage") or ""
    if isinstance(usage, str):
        usage = json.loads(usage) if usage else None
    row = {
        "id": record["id"],
        "user_id": record["user_id"],
        "author": record.get("author") or "",
        "author_email": record.get("author_email") or "",
        "status": record.get("status") or "published",
        "visibility": record.get("visibility") or "private",
        "provider": record.get("provider") or "",
        "design": record.get("design") or "classic",
        "color": record.get("color") or "#6A3D9A",
        "content": content,
        "usage": usage if isinstance(usage, dict) else None,
        "created_at": record.get("created_at") or None,
        "updated_at": record.get("updated_at") or None,
    }
    status, payload = _request(
        "POST",
        "/rest/v1/fiches?on_conflict=id",
        row,
        headers={"Prefer": "resolution=merge-duplicates,return=representation"},
    )
    if status not in (200, 201):
        raise SupabaseError("server_error", "Enregistrement de la fiche impossible.", 503)
    return payload


def delete_fiche(fiche_id, user_id):
    query = (
        "/rest/v1/fiches?id=eq."
        + urllib.parse.quote(str(fiche_id), safe="")
        + "&user_id=eq."
        + urllib.parse.quote(str(user_id))
    )
    status, payload = _request("DELETE", query, headers={"Prefer": "return=representation"})
    if status in (200, 204):
        return bool(payload) if isinstance(payload, list) else status == 204
    return False
