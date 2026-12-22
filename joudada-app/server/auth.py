"""Account API: signup, login, logout, me, profile.

Uses Supabase Auth when configured (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY),
otherwise falls back to the local SQLite database. Passwords are always hashed
by the auth backend (werkzeug locally, bcrypt in Supabase) and never stored in
clear. The session is a signed, HttpOnly cookie managed by Flask.
"""

import re
import sqlite3

from flask import Blueprint, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

from . import db, supabase_store as supa

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def _error(message, code, status):
    return jsonify({"error": message, "code": code}), status


def _current_user():
    user_id = session.get("user_id")
    if not user_id:
        return None
    if supa.is_configured():
        try:
            user = supa.get_user(user_id)
        except Exception:
            user = None
    else:
        user = db.get_user_by_id(user_id)
    if not user:
        session.clear()
        return None
    if supa.is_configured():
        return user
    return db.public_user(user)


@auth_bp.get("/me")
def me():
    return jsonify({"user": _current_user()})


@auth_bp.post("/signup")
def signup():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name") or "").strip()[:80]
    email = str(data.get("email") or "").strip().lower()[:120]
    password = str(data.get("password") or "")
    school = str(data.get("school") or "").strip()[:100]

    if len(name) < 2:
        return _error("Le nom est requis (2 caractères minimum).", "validation.name", 400)
    if not EMAIL_RE.match(email):
        return _error("E-mail invalide.", "validation.email", 400)
    if len(password) < 6:
        return _error("Mot de passe trop court (6 caractères minimum).", "validation.password", 400)

    if supa.is_configured():
        try:
            user = supa.signup(name, email, password, school)
        except supa.SupabaseError as exc:
            if exc.code == "email_exists":
                return _error("Cet e-mail est déjà utilisé.", "email_exists", 409)
            return _error("Service de comptes indisponible. Réessayez.", "server_error", 503)
    else:
        if db.get_user_by_email(email):
            return _error("Cet e-mail est déjà utilisé.", "email_exists", 409)
        try:
            user = db.create_user(name, email, generate_password_hash(password), school)
        except sqlite3.IntegrityError:
            return _error("Cet e-mail est déjà utilisé.", "email_exists", 409)

    session.clear()
    session["user_id"] = user["id"]
    session.permanent = True
    return jsonify({"user": user}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email") or "").strip().lower()
    password = str(data.get("password") or "")

    if supa.is_configured():
        try:
            user = supa.login(email, password)
        except supa.SupabaseError as exc:
            if exc.code == "invalid_credentials":
                return _error("Identifiants incorrects.", "invalid_credentials", 401)
            return _error("Service de comptes indisponible. Réessayez.", "server_error", 503)
    else:
        user = db.get_user_by_email(email) if email else None
        if not user or not check_password_hash(user["password_hash"], password):
            return _error("Identifiants incorrects.", "invalid_credentials", 401)
        user = db.public_user(user)

    session.clear()
    session["user_id"] = user["id"]
    session.permanent = True
    return jsonify({"user": user})


@auth_bp.post("/logout")
def logout():
    session.clear()
    return jsonify({"ok": True})


@auth_bp.post("/profile")
def profile():
    user = _current_user()
    if not user:
        return _error("Connectez-vous d'abord.", "login_required", 401)

    data = request.get_json(silent=True) or {}
    name = str(data.get("name") or "").strip()[:80]
    school = str(data.get("school") or "").strip()[:100]
    if len(name) < 2:
        return _error("Le nom est requis (2 caractères minimum).", "validation.name", 400)

    if supa.is_configured():
        try:
            updated = supa.update_user(user["id"], name, school)
        except supa.SupabaseError:
            return _error("Mise à jour du profil impossible.", "server_error", 503)
    else:
        updated = db.update_user(user["id"], name, school)
    return jsonify({"user": updated})
