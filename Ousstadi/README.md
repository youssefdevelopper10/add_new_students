# Oustadi — أستاذي

**Oustadi** is a lightweight web app that helps Moroccan primary-school teachers create, edit and
share *joudada* (lesson-plan) sheets in minutes, then export them to **PDF** (browser print) or
**Word (.docx)**.

> أستاذي: منصة بسيطة لإنشاء الجذاذات التربوية وتعديلها ومشاركتها وتصديرها في دقائق.

---

## Features (MVP / Phase 1)

- **Smart generator** — pick a level (CP → CM2), a subject, a title and a duration; the built-in
  template engine writes a complete, structured joudada in Arabic, French or English.
- **AI-ready** — the content engine has a Gemini adapter. Add an API key later and the same UI
  produces AI-authored content; without a key it silently falls back to templates.
- **Live editor** — edit every field with an A4 live preview, add/remove phases and steps,
  switch the document language, then save.
- **My joudadas** — private list, edit, duplicate, publish/unpublish, delete.
- **Public library** — anyone (even guests) can browse, search and filter published joudadas
  by level, subject and document language.
- **Exports** — print-ready A4 page (→ *Save as PDF*) and a native `.docx` with RTL support
  generated with the Python standard library only.
- **Accounts** — real sign-up / login with hashed passwords and CSRF-protected forms, stored in
  **Supabase PostgreSQL** (via the Supabase REST API; no SQLite).
- **Trilingual UI** — Arabic-first RTL, plus French and English, switchable per visitor.

## Requirements

- Python 3.10+
- `Flask` (runtime) and `gunicorn` (production server) — see `requirements.txt`

## Quick start

```powershell
cd C:\Users\LENOVO\Documents\python\Ousstadi

# optional but recommended
python -m venv .venv
.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
python run.py
```

Open <http://127.0.0.1:5000>.

The data is stored in **Supabase PostgreSQL** (tables `oustadi_users`, `oustadi_sheets`,
`oustadi_favorites`, `oustadi_generations`). On first run, if `oustadi_sheets` is empty, a demo
account and seven public joudadas are inserted automatically:

| Email             | Password   |
| ----------------- | ---------- |
| `demo@oustadi.ma` | `demo1234` |

### Supabase setup

1. Create (or reuse) a Supabase project.
2. In the SQL editor, run `supabase/schema.sql` (creates the `oustadi_*` tables with RLS enabled
   and grants only to `service_role`).
3. Copy `.env.example` to `.env` and set:

```ini
SECRET_KEY=change-me-to-a-long-random-string
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
AI_PROVIDER=            # set to "gemini" to enable AI generation
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.0-flash
FLASK_DEBUG=1
PORT=5000
```

The `service_role` key is used server-side only (never exposed in the browser). No SQLite file or
database password is needed.

AI generation is only attempted when `AI_PROVIDER=gemini` **and** `GEMINI_API_KEY` is set;
any failure falls back to the template engine, so the app never breaks for lack of a key.

## Tests

```powershell
python -m unittest discover -s tests -v
```

The smoke suite runs against the configured **Supabase** project (set `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` in `.env`; test users are deleted automatically after each test). It
covers pages, language switching, authentication, generate → edit → publish → library, guest
access, private-sheet protection, validation errors, every subject × language template, i18n key
parity, `.docx` package validity and Arabic RTL output.

## Project layout

```
Ousstadi/
├─ run.py                 # local entry point
├─ config.py              # tiny .env loader
├─ requirements.txt       # Flask + gunicorn
├─ .env.example           # variables to configure (copy to .env)
├─ app/
│  ├─ __init__.py         # app factory, blueprints, error handlers, CSRF hook
│  ├─ db.py               # Supabase REST client (service_role, server-side)
│  ├─ models.py           # users / sheets / library queries via Supabase
│  ├─ seed.py             # demo user + sample public joudadas
│  ├─ i18n.py             # translation loader, locale helpers
│  ├─ i18n/               # ar.json, fr.json, en.json
│  ├─ generate/           # schema, templates, engine, AI adapter, routes
│  ├─ export/             # print view + stdlib .docx writer
│  ├─ static/             # css/app.css, js/app.js, js/editor.js
│  ├─ auth/               # signup / login / logout routes
│  ├─ sheets/             # my sheets, view, edit, publish, duplicate
│  ├─ main/               # home, public library, language switch
│  └─ templates/          # Jinja2 pages and partials
├─ supabase/schema.sql    # tables oustadi_* (Supabase Postgres, RLS)
└─ tests/test_smoke.py    # smoke tests (need Supabase env vars)
```

## Deploy on Render.com

- **Root Directory**: `Ousstadi`
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `gunicorn "app:create_app()" --bind 0.0.0.0:$PORT`
- **Environment variables**: `SECRET_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `FLASK_DEBUG=0`
  (optional: `AI_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL`)

No persistent disk is needed: all data lives in Supabase PostgreSQL.

## Notes

- Passwords are hashed with `werkzeug.security`; sessions are signed cookies.
- Every state-changing form posts a CSRF token (see `app/security.py`).
- Exports use the `Oustadi` brand footer and keep Arabic RTL formatting in Word.
- `joudada-app/` (Fiches.ma) is a separate project and is not part of this folder.
