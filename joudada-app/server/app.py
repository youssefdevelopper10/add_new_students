"""Flask entry point for Fiches.ma.

Serves the static frontend and a small JSON API on the same origin:
  GET  /api/health    -> whether AI generation is configured
  POST /api/generate  -> { level, subject, title, unit, duration, material, language, notes }
                         returns { content, provider }

Only whitelisted frontend files are served (never server/, .env, etc.).
"""

import os
import secrets
import threading
import time
from datetime import timedelta
from pathlib import Path

from flask import Flask, abort, jsonify, request, send_from_directory

from . import db, deepseek, supabase_store
from .auth import auth_bp
from .fiches import fiches_bp
from .engine import generate_content
from .env import load_env
from .schema import ValidationError, validate_payload

SERVER_DIR = Path(__file__).resolve().parent
APP_DIR = SERVER_DIR.parent

# Load .env once at import (joudada-app/.env, then server/.env as a fallback).
load_env(APP_DIR / ".env")
load_env(SERVER_DIR / ".env")

PUBLIC_FILES = {
    "index.html",
    "bibliotheque.html",
    "generator.html",
    "joudada.html",
    "mes-fiches.html",
    "auth.html",
    "settings.html",
    "admin.html",
}
PUBLIC_DIRS = ("assets", "locales")

# Limite de générations par visiteur (protège la clé API quand le site est partagé publiquement).
RATE_LIMIT_PER_HOUR = int(os.environ.get("GENERATE_LIMIT_PER_HOUR", "30") or 30)
_GENERATE_HITS = {}
_GENERATE_LOCK = threading.Lock()


def _client_ip():
    return (
        request.headers.get("CF-Connecting-IP")
        or request.headers.get("X-Forwarded-For", "").split(",")[0].strip()
        or request.remote_addr
        or "unknown"
    )


def _rate_limited(ip):
    now = time.time()
    window_start = now - 3600
    with _GENERATE_LOCK:
        hits = [t for t in _GENERATE_HITS.get(ip, []) if t > window_start]
        if len(hits) >= RATE_LIMIT_PER_HOUR:
            _GENERATE_HITS[ip] = hits
            return True
        hits.append(now)
        _GENERATE_HITS[ip] = hits
        if len(_GENERATE_HITS) > 500:
            for key in list(_GENERATE_HITS):
                recent = [t for t in _GENERATE_HITS[key] if t > window_start]
                if recent:
                    _GENERATE_HITS[key] = recent
                else:
                    del _GENERATE_HITS[key]
    return False


def _safe_public_path(filename):
    """Return a normalized public filename or abort(404)."""
    filename = (filename or "").replace("\\", "/").lstrip("/")
    if filename in PUBLIC_FILES:
        return filename
    parts = filename.split("/")
    if ".." in parts or "" in parts:
        abort(404)
    if len(parts) < 2 or parts[0] not in PUBLIC_DIRS:
        abort(404)
    allowed_root = (APP_DIR / parts[0]).resolve()
    target = (APP_DIR / filename).resolve()
    if allowed_root not in target.parents or not target.is_file():
        abort(404)
    return filename


def create_app():
    app = Flask(__name__, static_folder=None)
    app.config["MAX_CONTENT_LENGTH"] = 64 * 1024
    app.json.ensure_ascii = False

    # Signed session cookie for accounts (SECRET_KEY from .env / environment).
    app.secret_key = os.environ.get("SECRET_KEY", "").strip() or secrets.token_hex(32)
    app.config.update(
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        PERMANENT_SESSION_LIFETIME=timedelta(days=30),
    )

    if not supabase_store.is_configured():
        db.init_db()
    app.register_blueprint(auth_bp)
    app.register_blueprint(fiches_bp)

    @app.get("/")
    def home():
        return send_from_directory(APP_DIR, "index.html")

    @app.get("/<path:filename>")
    def public_files(filename):
        safe = _safe_public_path(filename)
        response = send_from_directory(APP_DIR, safe)
        if safe.endswith(".html"):
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/api/health")
    def health():
        configured = deepseek.is_configured()
        return jsonify(
            {
                "ok": True,
                "ai_configured": configured,
                "provider": "deepseek" if configured else "template",
                "model": deepseek.model_name() if configured else None,
                "storage": "supabase" if supabase_store.is_configured() else "sqlite",
            }
        )

    @app.post("/api/generate")
    def generate():
        if _rate_limited(_client_ip()):
            return (
                jsonify(
                    {
                        "error": "Limite de générations atteinte pour le moment. Réessayez plus tard.",
                        "code": "rate_limit",
                    }
                ),
                429,
            )

        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Requête JSON invalide.", "code": "validation.payload"}), 400
        try:
            validate_payload(data)
        except ValidationError as error:
            return jsonify({"error": str(error), "code": error.code}), 400

        content, provider, usage = generate_content(data)
        return jsonify({"content": content, "provider": provider, "usage": usage})

    @app.errorhandler(413)
    def too_large(_error):
        return jsonify({"error": "Requête trop volumineuse.", "code": "validation.size"}), 413

    @app.errorhandler(404)
    def not_found(_error):
        if request.path.startswith("/api/"):
            return jsonify({"error": "Introuvable.", "code": "not_found"}), 404
        return "Not found", 404

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(
        host=os.environ.get("HOST", "0.0.0.0"),
        port=int(os.environ.get("PORT", "5000")),
        debug=os.environ.get("FLASK_DEBUG", "0") == "1",
    )
