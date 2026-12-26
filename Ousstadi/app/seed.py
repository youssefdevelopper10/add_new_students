import json
from datetime import datetime, timedelta, timezone

from werkzeug.security import generate_password_hash

from .db import get_db
from .generate.engine import build_content

SEED_EMAIL = "demo@oustadi.ma"
SEED_PASSWORD = "demo1234"

SEEDS = [
    {
        "level": "ce2",
        "subject": "arabe",
        "unit": "الوحدة 3",
        "title": "الجملة الفعلية",
        "duration": 45,
        "language": "ar",
        "notes": "يُكيَّف الدرس حسب وتيرة القسم.",
    },
    {
        "level": "cm1",
        "subject": "maths",
        "unit": "الوحدة 2",
        "title": "جمع الأعداد العشرية",
        "duration": 45,
        "language": "ar",
        "notes": "",
    },
    {
        "level": "ce1",
        "subject": "francais",
        "unit": "Unité 4",
        "title": "La phrase négative",
        "duration": 40,
        "language": "fr",
        "notes": "",
    },
    {
        "level": "cm2",
        "subject": "sciences",
        "unit": "Unité 1",
        "title": "Le cycle de l'eau",
        "duration": 50,
        "language": "fr",
        "notes": "",
    },
    {
        "level": "cm1",
        "subject": "maths",
        "unit": "Unit 5",
        "title": "Fractions on a number line",
        "duration": 45,
        "language": "en",
        "notes": "",
    },
    {
        "level": "cp",
        "subject": "islamique",
        "unit": "الوحدة 1",
        "title": "أركان الإسلام",
        "duration": 30,
        "language": "ar",
        "notes": "",
    },
    {
        "level": "cm2",
        "subject": "social",
        "unit": "الوحدة 4",
        "title": "المغرب في العصر الوسيط",
        "duration": 45,
        "language": "ar",
        "notes": "",
    },
]


def seed_if_empty():
    db = get_db()
    existing, _ = db.request(
        "GET", "oustadi_sheets", params={"select": "id", "limit": 1}
    )
    if existing:
        return

    users, _ = db.request(
        "GET",
        "oustadi_users",
        params={"select": "id", "email": f"eq.{SEED_EMAIL}", "limit": 1},
    )
    if users:
        author_id = users[0]["id"]
    else:
        created, _ = db.request(
            "POST",
            "oustadi_users",
            data={
                "name": "أستاذ تجريبي",
                "email": SEED_EMAIL,
                "password_hash": generate_password_hash(SEED_PASSWORD),
                "school": "المدرسة الابتدائية النموذجية",
                "locale": "ar",
                "role": "teacher",
            },
            prefer="return=representation",
        )
        author_id = created[0]["id"]

    now = datetime.now(timezone.utc)
    rows = []
    for index, payload in enumerate(SEEDS):
        content = build_content(payload)
        meta = content["meta"]
        created = (now - timedelta(days=index)).isoformat(timespec="seconds")
        rows.append(
            {
                "author_id": author_id,
                "level": meta["level"],
                "subject": meta["subject"],
                "unit": meta["unit"],
                "title": meta["title"],
                "duration_min": meta["duration_min"],
                "language": meta["language"],
                "content": json.dumps(content, ensure_ascii=False),
                "status": "published",
                "visibility": "public",
                "created_at": created,
                "updated_at": created,
            }
        )
    db.request("POST", "oustadi_sheets", data=rows, prefer="return=minimal")
    print("[oustadi] Demo library seeded (demo@oustadi.ma / demo1234).")
