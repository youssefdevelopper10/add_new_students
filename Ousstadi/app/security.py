import re
import secrets
from functools import wraps

from flask import abort, current_app, flash, g, redirect, request, session, url_for
from werkzeug.security import check_password_hash, generate_password_hash

from .i18n import t

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def csrf_token():
    token = session.get("csrf_token")
    if not token:
        token = secrets.token_urlsafe(32)
        session["csrf_token"] = token
    return token


def validate_csrf():
    if request.method not in ("POST", "PUT", "PATCH", "DELETE"):
        return
    if current_app.config.get("DISABLE_CSRF"):
        return
    token = session.get("csrf_token")
    sent = request.form.get("csrf_token") or request.headers.get("X-CSRF-Token")
    if not token or not sent or not secrets.compare_digest(token, sent):
        abort(400)


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if g.user is None:
            flash(t("errors.login_required"), "error")
            target = request.full_path if request.query_string else request.path
            return redirect(url_for("auth.login", next=target))
        return view(*args, **kwargs)

    return wrapped


def safe_next(target, fallback):
    if target and target.startswith("/") and not target.startswith("//"):
        return target
    return fallback


def hash_password(password):
    return generate_password_hash(password)


def password_matches(password, password_hash):
    return check_password_hash(password_hash, password)


def valid_email(email):
    return bool(EMAIL_RE.match(email or ""))
