"""Per-account fiches API: /api/fiches (list, upsert, delete).

Each logged-in user only sees and modifies their own fiches. Stored in Supabase
PostgreSQL when configured, otherwise in the local SQLite database.
"""

import json
import re
import uuid
from datetime import datetime, timezone

from flask import Blueprint, jsonify, request, session

from . import db, supabase_store as supa

fiches_bp = Blueprint("fiches", __name__, url_prefix="/api/fiches")

ID_RE = re.compile(r"^[A-Za-z0-9_-]{3,64}$")
COLOR_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
STATUSES = ("published", "draft")
VISIBILITIES = ("public", "private")
DESIGNS = ("classic", "modern", "minimal", "royal")
DEFAULT_DESIGN = "classic"
DEFAULT_COLOR = "#6A3D9A"


def _error(message, code, status):
    return jsonify({"error": message, "code": code}), status


def _user_id():
    return session.get("user_id")


def _clean_usage(value):
    """Keep only known numeric usage fields from the client (or None)."""
    if not isinstance(value, dict):
        return None

    def num(key):
        try:
            return max(0, int(value.get(key) or 0))
        except (TypeError, ValueError):
            return 0

    cleaned = {
        "model": str(value.get("model") or "")[:40],
        "prompt_tokens": num("prompt_tokens"),
        "completion_tokens": num("completion_tokens"),
        "total_tokens": num("total_tokens"),
        "cached_tokens": num("cached_tokens"),
        "reasoning_tokens": num("reasoning_tokens"),
        "duration_ms": num("duration_ms"),
    }
    if not (cleaned["total_tokens"] or cleaned["prompt_tokens"] or cleaned["completion_tokens"]):
        return None
    return cleaned


@fiches_bp.route("", methods=["GET"])
def list_fiches():
    user_id = _user_id()
    if not user_id:
        return _error("Connectez-vous d'abord.", "login_required", 401)
    if supa.is_configured():
        try:
            rows = supa.list_fiches(user_id)
        except supa.SupabaseError:
            return _error("Lecture des fiches impossible.", "server_error", 503)
        return jsonify({"fiches": [supa.fiche_to_public(row) for row in rows]})
    rows = db.list_fiches(user_id)
    return jsonify({"fiches": [db.fiche_to_public(row) for row in rows]})


@fiches_bp.route("", methods=["POST"])
def save_fiche():
    user_id = _user_id()
    if not user_id:
        return _error("Connectez-vous d'abord.", "login_required", 401)

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return _error("Requête invalide.", "validation.payload", 400)

    content = data.get("content")
    if (
        not isinstance(content, dict)
        or not isinstance(content.get("meta"), dict)
        or not str(content.get("meta", {}).get("title") or "").strip()
    ):
        return _error("Contenu de fiche invalide.", "validation.content", 400)

    fiche_id = str(data.get("id") or "").strip()
    if not ID_RE.match(fiche_id):
        fiche_id = "f-" + uuid.uuid4().hex[:14]

    use_supa = supa.is_configured()
    try:
        existing = supa.get_fiche(fiche_id) if use_supa else db.get_fiche(fiche_id)
    except Exception:
        existing = None
    if existing and str(existing.get("user_id")) != str(user_id):
        return _error("Identifiant de fiche déjà utilisé.", "conflict", 409)

    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    status = data.get("status") if data.get("status") in STATUSES else "published"
    visibility = data.get("visibility") if data.get("visibility") in VISIBILITIES else "private"

    design = str(data.get("design") or "").strip().lower()
    if design not in DESIGNS:
        existing_design = existing.get("design") if existing else None
        design = existing_design if existing_design in DESIGNS else DEFAULT_DESIGN

    color = str(data.get("color") or "").strip()
    if not COLOR_RE.match(color):
        existing_color = existing.get("color") if existing else None
        color = existing_color if existing_color and COLOR_RE.match(existing_color) else DEFAULT_COLOR
    color = color.upper()

    usage = _clean_usage(data.get("usage"))
    if usage is None and existing and existing.get("usage") and "usage" not in data:
        existing_usage = existing["usage"]
        if isinstance(existing_usage, str):
            try:
                existing_usage = json.loads(existing_usage)
            except (ValueError, TypeError):
                existing_usage = None
        usage = _clean_usage(existing_usage)

    record = {
        "id": fiche_id,
        "user_id": user_id,
        "author": str(data.get("author") or "")[:80],
        "author_email": str(data.get("author_email") or "")[:120],
        "status": status,
        "visibility": visibility,
        "provider": str(data.get("provider") or "")[:20],
        "design": design,
        "color": color,
        "content": json.dumps(content, ensure_ascii=False),
        "usage": json.dumps(usage, ensure_ascii=False) if usage else "",
        "created_at": (existing["created_at"] if existing else str(data.get("created_at") or now)[:40]) or now,
        "updated_at": now,
    }

    if use_supa:
        try:
            supa.save_fiche(record)
            saved = supa.fiche_to_public(supa.get_fiche(fiche_id))
        except Exception:
            return _error("Enregistrement de la fiche impossible.", "server_error", 503)
    else:
        db.save_fiche(record)
        saved = db.fiche_to_public(db.get_fiche(fiche_id))
    return jsonify({"fiche": saved})


@fiches_bp.route("/<fiche_id>", methods=["DELETE"])
def delete_fiche(fiche_id):
    user_id = _user_id()
    if not user_id:
        return _error("Connectez-vous d'abord.", "login_required", 401)
    if supa.is_configured():
        try:
            deleted = supa.delete_fiche(fiche_id, user_id)
        except Exception:
            return _error("Suppression impossible.", "server_error", 503)
    else:
        deleted = db.delete_fiche(fiche_id, user_id)
    if not deleted:
        return _error("Fiche introuvable.", "not_found", 404)
    return jsonify({"ok": True})
