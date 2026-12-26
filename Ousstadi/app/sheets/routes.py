from flask import (
    Blueprint,
    abort,
    flash,
    g,
    redirect,
    render_template,
    request,
    url_for,
)

from ..generate.schema import ValidationError, content_from_form
from ..i18n import preview_labels, t
from ..models import (
    delete_sheet,
    duplicate_sheet,
    get_sheet,
    list_user_sheets,
    set_visibility,
    update_sheet,
)
from ..security import login_required

from . import bp


def _owned(sheet_id):
    sheet = get_sheet(sheet_id)
    if not sheet:
        abort(404)
    if not g.user or sheet["author_id"] != g.user["id"]:
        abort(403)
    return sheet


@bp.route("")
@login_required
def mine():
    sheets = list_user_sheets(g.user["id"])
    return render_template("sheets/my.html", sheets=sheets)


@bp.route("/<int:sheet_id>")
def view(sheet_id):
    sheet = get_sheet(sheet_id)
    if not sheet:
        abort(404)
    is_owner = bool(g.user and sheet["author_id"] == g.user["id"])
    is_public = sheet["visibility"] == "public" and sheet["status"] == "published"
    if not (is_owner or is_public):
        abort(403)
    return render_template("sheets/view.html", sheet=sheet, is_owner=is_owner)


@bp.route("/<int:sheet_id>/edit", methods=["GET", "POST"])
@login_required
def edit(sheet_id):
    sheet = _owned(sheet_id)

    if request.method == "POST":
        try:
            payload, content = content_from_form(request.form)
        except ValidationError as error:
            flash(t(str(error)), "error")
            return (
                render_template(
                    "sheets/edit.html", sheet=sheet, labels=preview_labels()
                ),
                400,
            )
        update_sheet(sheet_id, g.user["id"], payload, content)
        flash(t("toast.saved"), "success")
        return redirect(url_for("sheets.edit", sheet_id=sheet_id))

    return render_template("sheets/edit.html", sheet=sheet, labels=preview_labels())


@bp.route("/<int:sheet_id>/delete", methods=["POST"])
@login_required
def delete(sheet_id):
    _owned(sheet_id)
    delete_sheet(sheet_id, g.user["id"])
    flash(t("toast.deleted"), "success")
    return redirect(url_for("sheets.mine"))


@bp.route("/<int:sheet_id>/publish", methods=["POST"])
@login_required
def publish(sheet_id):
    sheet = _owned(sheet_id)
    make_public = sheet["visibility"] != "public"
    set_visibility(sheet_id, g.user["id"], make_public)
    flash(t("toast.published" if make_public else "toast.unpublished"), "success")
    return redirect(url_for("sheets.edit", sheet_id=sheet_id))


@bp.route("/<int:sheet_id>/duplicate", methods=["POST"])
@login_required
def duplicate(sheet_id):
    _owned(sheet_id)
    new_id = duplicate_sheet(sheet_id, g.user["id"])
    flash(t("toast.duplicated"), "success")
    return redirect(url_for("sheets.edit", sheet_id=new_id))
