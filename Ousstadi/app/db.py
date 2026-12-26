"""Supabase (PostgREST) client — Oustadi storage layer.

No SQLite: every read/write goes through the Supabase REST API using the
service_role key on the server side only. Tables are prefixed ``oustadi_``
so they can live safely next to the Fiches.ma tables in the same project.
"""

import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request

import click
from flask import current_app, g


class SupabaseError(RuntimeError):
    """Raised when Supabase returns an HTTP error or cannot be reached."""


class SupabaseClient:
    def __init__(self, url, key, timeout=20):
        self.url = str(url or "").rstrip("/")
        self.key = str(key or "")
        self.timeout = timeout

    def request(self, method, table, params=None, data=None, prefer=None, retries=2):
        if not self.url or not self.key:
            raise SupabaseError(
                "SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis."
            )
        url = f"{self.url}/rest/v1/{table.lstrip('/')}"
        if params:
            url += "?" + urllib.parse.urlencode(params)
        headers = {
            "apikey": self.key,
            "Authorization": "Bearer " + self.key,
            "Accept": "application/json",
            "Content-Type": "application/json",
        }
        if prefer:
            headers["Prefer"] = prefer
        body = (
            json.dumps(data, ensure_ascii=False).encode("utf-8")
            if data is not None
            else None
        )
        last_error = None
        for attempt in range(retries + 1):
            req = urllib.request.Request(url, data=body, method=method, headers=headers)
            try:
                with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                    raw = resp.read().decode("utf-8")
                    payload = json.loads(raw) if raw else None
                    return payload, dict(resp.headers)
            except urllib.error.HTTPError as exc:
                detail = exc.read().decode("utf-8", errors="replace")
                error = SupabaseError(f"Supabase {exc.code}: {detail[:400]}")
                if exc.code in (429, 500, 502, 503, 504) and attempt < retries:
                    last_error = error
                    time.sleep(0.5 * (attempt + 1))
                    continue
                raise error from exc
            except (urllib.error.URLError, TimeoutError, OSError) as exc:
                reason = getattr(exc, "reason", exc)
                last_error = SupabaseError(f"Supabase inaccessible: {reason}")
                if attempt < retries:
                    time.sleep(0.5 * (attempt + 1))
                    continue
                raise last_error from exc
        raise last_error or SupabaseError("Supabase inaccessible.")


def get_db():
    if "db" not in g:
        g.db = SupabaseClient(
            current_app.config.get("SUPABASE_URL")
            or os.environ.get("SUPABASE_URL", ""),
            current_app.config.get("SUPABASE_SERVICE_ROLE_KEY")
            or os.environ.get("SUPABASE_SERVICE_ROLE_KEY", ""),
        )
    return g.db


def close_db(error=None):
    g.pop("db", None)


def init_db():
    """Check that Supabase is configured and the oustadi_* tables exist."""
    client = get_db()
    client.request(
        "GET",
        "oustadi_users",
        params={"select": "id", "limit": 1},
        prefer="count=exact",
    )


@click.command("init-db")
def init_db_command():
    """Verify the Supabase connection and tables."""
    init_db()
    click.echo("Supabase connection OK.")


def init_app(app):
    app.teardown_appcontext(close_db)
    app.cli.add_command(init_db_command)
