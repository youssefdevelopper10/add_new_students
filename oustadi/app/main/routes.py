from urllib.parse import urlparse

from flask import (
    Blueprint,
    g,
    redirect,
    render_template,
    request,
    session,
    url_for,
)

from ..i18n import LOCALES
from ..models import list_public_sheets, update_user_locale

from . import bp


@bp.route("/")
def home():
    latest, total, _ = list_public_sheets(page=1, per_page=6)
    return render_template("home.html", latest=latest, total_public=total)


@bp.route("/library")
def library():
    q = (request.args.get("q") or "").strip()
    level = (request.args.get("level") or "").strip()
    subject = (request.args.get("subject") or "").strip()
    language = (request.args.get("language") or "").strip()
    page = max(1, request.args.get("page", 1, type=int))

    sheets, total, pages = list_public_sheets(q, level, subject, language, page, 9)
    return render_template(
        "library.html",
        sheets=sheets,
        total=total,
        pages=pages,
        page=page,
        q=q,
        level=level,
        subject=subject,
        language=language,
    )


@bp.route("/lang/<loc>")
def set_lang(loc):
    if loc in LOCALES:
        session["lang"] = loc
        if g.user:
            update_user_locale(g.user["id"], loc)

    referrer = request.referrer
    if referrer and urlparse(referrer).netloc == request.host:
        return redirect(referrer)
    return redirect(url_for("main.home"))
