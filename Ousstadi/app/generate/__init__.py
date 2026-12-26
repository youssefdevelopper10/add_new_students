from flask import Blueprint

bp = Blueprint("generate", __name__)

from . import routes  # noqa: E402,F401
