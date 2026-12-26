import os
from datetime import datetime

from flask import Flask, g, render_template, session

from config import load_env


def create_app(test_config=None):
    load_env()

    app = Flask(__name__, instance_relative_config=True)
    app.config.from_mapping(
        SECRET_KEY=os.environ.get("SECRET_KEY", "dev-secret-change-me"),
        SUPABASE_URL=os.environ.get("SUPABASE_URL", ""),
        SUPABASE_SERVICE_ROLE_KEY=os.environ.get("SUPABASE_SERVICE_ROLE_KEY", ""),
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        MAX_CONTENT_LENGTH=2 * 1024 * 1024,
        SEED=True,
        DISABLE_CSRF=False,
    )
    if test_config:
        app.config.update(test_config)

    from . import db

    db.init_app(app)

    from . import i18n

    i18n.init_app(app)

    from .models import get_user

    @app.before_request
    def load_logged_in_user():
        user_id = session.get("user_id")
        g.user = get_user(user_id) if user_id else None

    from .security import validate_csrf

    app.before_request(validate_csrf)

    with app.app_context():
        db.init_db()
        if app.config.get("SEED", True):
            from .seed import seed_if_empty

            seed_if_empty()

    from .auth import bp as auth_bp
    from .export import bp as export_bp
    from .generate import bp as generate_bp
    from .main import bp as main_bp
    from .sheets import bp as sheets_bp

    app.register_blueprint(auth_bp, url_prefix="/auth")
    app.register_blueprint(main_bp)
    app.register_blueprint(generate_bp, url_prefix="/generate")
    app.register_blueprint(sheets_bp, url_prefix="/sheets")
    app.register_blueprint(export_bp)

    from .generate.schema import LANGUAGES, LEVELS, SUBJECTS

    @app.context_processor
    def inject_globals():
        return {
            "current_year": datetime.now().year,
            "levels": LEVELS,
            "subjects": SUBJECTS,
            "languages": LANGUAGES,
        }

    from .security import csrf_token

    app.jinja_env.globals["csrf_token"] = csrf_token

    register_error_handlers(app)
    return app


def register_error_handlers(app):
    from . import i18n

    def render_error(code):
        messages = {
            400: i18n.t("errors.bad_request"),
            403: i18n.t("errors.forbidden"),
            404: i18n.t("errors.not_found"),
            500: i18n.t("errors.server"),
        }
        return (
            render_template(
                "errors/error.html", code=code, message=messages.get(code, "")
            ),
            code,
        )

    @app.errorhandler(400)
    def bad_request(error):
        return render_error(400)

    @app.errorhandler(403)
    def forbidden(error):
        return render_error(403)

    @app.errorhandler(404)
    def not_found(error):
        return render_error(404)

    @app.errorhandler(500)
    def server_error(error):
        return render_error(500)
