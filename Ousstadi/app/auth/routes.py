from flask import (
    flash,
    g,
    redirect,
    render_template,
    request,
    session,
    url_for,
)

from ..i18n import get_locale, t
from ..models import create_user, get_user_by_email
from ..security import hash_password, password_matches, safe_next, valid_email

from . import bp


@bp.route("/signup", methods=["GET", "POST"])
def signup():
    if g.user:
        return redirect(url_for("main.home"))

    if request.method == "POST":
        name = (request.form.get("name") or "").strip()
        email = (request.form.get("email") or "").strip().lower()
        password = request.form.get("password") or ""
        school = (request.form.get("school") or "").strip()

        errors = []
        if len(name) < 2:
            errors.append(t("auth.error_name"))
        if not valid_email(email):
            errors.append(t("auth.error_email"))
        if len(password) < 6:
            errors.append(t("auth.error_password"))
        if not errors and get_user_by_email(email):
            errors.append(t("auth.error_exists"))

        if errors:
            for error in errors:
                flash(error, "error")
            return (
                render_template(
                    "auth/signup.html", name=name, email=email, school=school
                ),
                400,
            )

        locale = get_locale()
        user_id = create_user(name, email, hash_password(password), school, locale)
        session.clear()
        session["user_id"] = user_id
        session["lang"] = locale
        flash(t("auth.welcome", name=name), "success")
        return redirect(url_for("main.home"))

    return render_template("auth/signup.html", name="", email="", school="")


@bp.route("/login", methods=["GET", "POST"])
def login():
    if g.user:
        return redirect(url_for("main.home"))

    next_url = request.args.get("next") or request.form.get("next") or ""

    if request.method == "POST":
        email = (request.form.get("email") or "").strip().lower()
        password = request.form.get("password") or ""
        user = get_user_by_email(email)

        if not user or not password_matches(password, user["password_hash"]):
            flash(t("auth.error_invalid"), "error")
            return (
                render_template(
                    "auth/login.html", email=email, next_url=next_url
                ),
                400,
            )

        session.clear()
        session["user_id"] = user["id"]
        session["lang"] = user.get("locale") or get_locale()
        flash(t("auth.welcome", name=user["name"]), "success")
        return redirect(safe_next(next_url, url_for("main.home")))

    return render_template("auth/login.html", email="", next_url=next_url)


@bp.route("/logout", methods=["POST"])
def logout():
    session.clear()
    flash(t("auth.logged_out"), "success")
    return redirect(url_for("main.home"))
