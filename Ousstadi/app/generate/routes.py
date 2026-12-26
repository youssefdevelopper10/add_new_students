from flask import flash, g, redirect, render_template, request, url_for

from ..i18n import t
from ..models import create_sheet, log_generation
from ..security import login_required
from . import bp
from .engine import generate_content
from .schema import ValidationError, validate_payload


@bp.route("", methods=["GET", "POST"])
@login_required
def index():
    if request.method == "POST":
        raw = {
            "level": request.form.get("level"),
            "subject": request.form.get("subject"),
            "unit": request.form.get("unit"),
            "title": request.form.get("title"),
            "duration": request.form.get("duration"),
            "language": request.form.get("language"),
            "notes": request.form.get("notes"),
        }
        try:
            payload = validate_payload(raw)
        except ValidationError as error:
            flash(t(str(error)), "error")
            return render_template("sheets/form.html", form=raw), 400

        content, provider = generate_content(payload)
        sheet_id = create_sheet(g.user["id"], content["meta"], content)
        log_generation(g.user["id"], provider, "ok")
        flash(t("toast.generated"), "success")
        return redirect(url_for("sheets.edit", sheet_id=sheet_id))

    return render_template("sheets/form.html", form={})
