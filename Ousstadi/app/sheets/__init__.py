from flask import Blueprint

bp = Blueprint("sheets", __name__)

from . import routes  # noqa: E402,F401
