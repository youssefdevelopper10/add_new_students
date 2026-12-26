from datetime import date

from . import ai
from .content import PHASE_TITLES, PROFILES
from .schema import normalize_content, validate_payload


def split_duration(total):
    """Split a lesson duration into three phase durations (5-minute steps)."""
    total = max(15, min(180, int(total)))
    first = max(5, round(total * 0.3 / 5) * 5)
    last = max(5, round(total * 0.2 / 5) * 5)
    middle = total - first - last
    if middle < 5:
        middle = 5
        while first + middle + last > total and first > 5:
            first -= 5
        while first + middle + last > total and last > 5:
            last -= 5
    return [first, middle, last]


def fill(text, title):
    return str(text or "").replace("{title}", title)


def build_content(payload):
    payload = validate_payload(payload)
    lang = payload["language"]
    subject = payload["subject"]
    profile = PROFILES[subject][lang]
    title = payload["title"]
    durations = split_duration(payload["duration"])

    phases = []
    for index, phase in enumerate(profile["phases"]):
        phases.append(
            {
                "titre": PHASE_TITLES[lang][index],
                "duree": durations[index],
                "etapes": [
                    {
                        "nom": fill(step[0], title),
                        "prof": fill(step[1], title),
                        "eleve": fill(step[2], title),
                    }
                    for step in phase["steps"]
                ],
            }
        )

    content = {
        "meta": {
            "level": payload["level"],
            "subject": subject,
            "unit": payload["unit"],
            "title": title,
            "duration_min": payload["duration"],
            "language": lang,
            "date": date.today().isoformat(),
        },
        "competence": fill(profile["competence"], title),
        "objectifs": [fill(item, title) for item in profile["objectifs"]],
        "prerequis": fill(profile["prerequis"], title),
        "materiel": fill(profile["materiel"], title),
        "phases": phases,
        "evaluation": fill(profile["evaluation"], title),
        "remediation": fill(profile["remediation"], title),
        "prolongement": fill(profile["prolongement"], title),
        "notes": payload.get("notes", ""),
    }
    return normalize_content(content, payload)


def generate_content(payload):
    """Try AI when configured; otherwise use the subject-aware template engine."""
    if ai.is_configured():
        data = ai.generate_with_ai(payload)
        if data:
            try:
                return normalize_content(data, payload), "gemini"
            except Exception:
                pass
    return build_content(payload), "template"
