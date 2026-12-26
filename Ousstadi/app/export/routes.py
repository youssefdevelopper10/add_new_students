from urllib.parse import quote

from flask import Blueprint, Response, abort, g, render_template

from ..models import get_sheet
from .docx_writer import build_docx

from . import bp


def _readable(sheet_id):
    sheet = get_sheet(sheet_id)
    if not sheet:
        abort(404)
    is_owner = bool(g.user and sheet["author_id"] == g.user["id"])
    is_public = sheet["visibility"] == "public" and sheet["status"] == "published"
    if not (is_owner or is_public):
        abort(403)
    return sheet


@bp.route("/sheets/<int:sheet_id>/print")
def print_sheet(sheet_id):
    sheet = _readable(sheet_id)
    return render_template("print.html", sheet=sheet)


@bp.route("/sheets/<int:sheet_id>/word")
def word(sheet_id):
    sheet = _readable(sheet_id)
    data = build_docx(sheet)
    title = (sheet["content"].get("meta", {}).get("title") or "joudada").strip()
    safe = "".join(c for c in title if c not in '\\/:*?"<>|')[:60].strip() or "joudada"
    filename = safe + ".docx"
    disposition = (
        'attachment; filename="oustadi.docx"; '
        f"filename*=UTF-8''{quote(filename)}"
    )
    return Response(
        data,
        mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": disposition},
    )
