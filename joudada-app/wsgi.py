"""WSGI entrypoint for online hosting (Render, Railway, etc.).

Local development: python run.py
Production:        gunicorn wsgi:app --bind 0.0.0.0:$PORT
"""

from server.app import create_app

app = create_app()
