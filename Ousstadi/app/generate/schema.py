import re
from datetime import date

LEVELS = ["cp", "ce1", "ce2", "cm1", "cm2"]
SUBJECTS = ["arabe", "francais", "maths", "sciences", "islamique", "social", "art", "sport"]
LANGUAGES = ["ar", "fr", "en"]


class ValidationError(ValueError):
    """Raised with an i18n key, translated by the route."""


def _text(value, limit=5000):
    return str(value or "").strip()[:limit]


def validate_payload(payload):
    title = _text(payload.get("title"), 120)
    if len(title) < 3:
        raise ValidationError("validation.title")

    try:
        duration = int(payload.get("duration") or payload.get("duration_min") or 45)
    except (TypeError, ValueError):
        duration = 45
    if duration < 15 or duration > 180:
        raise ValidationError("validation.duration")

    level = payload.get("level") if payload.get("level") in LEVELS else "ce2"
    subject = payload.get("subject") if payload.get("subject") in SUBJECTS else "arabe"
    language = payload.get("language") if payload.get("language") in LANGUAGES else "ar"

    return {
        "level": level,
        "subject": subject,
        "unit": _text(payload.get("unit"), 80),
        "title": title,
        "duration": duration,
        "language": language,
        "notes": _text(payload.get("notes"), 500),
    }


def normalize_content(data, payload=None):
    payload = payload or {}
    meta = data.get("meta") or {}

    level = meta.get("level") if meta.get("level") in LEVELS else payload.get("level", "ce2")
    subject = meta.get("subject") if meta.get("subject") in SUBJECTS else payload.get("subject", "arabe")
    language = meta.get("language") if meta.get("language") in LANGUAGES else payload.get("language", "ar")
    title = _text(meta.get("title") or payload.get("title"), 120)
    if len(title) < 3:
        raise ValidationError("validation.title")

    try:
        duration = int(meta.get("duration_min") or payload.get("duration") or 45)
    except (TypeError, ValueError):
        duration = 45
    if duration < 15 or duration > 180:
        raise ValidationError("validation.duration")

    objectives = []
    for item in data.get("objectifs") or []:
        text = _text(item, 300)
        if text:
            objectives.append(text)
    if not objectives:
        raise ValidationError("validation.objectifs")
    objectives = objectives[:6]

    phases = []
    for phase in (data.get("phases") or [])[:4]:
        steps = []
        for step in (phase.get("etapes") or [])[:3]:
            step_data = {
                "nom": _text(step.get("nom"), 120),
                "prof": _text(step.get("prof"), 700),
                "eleve": _text(step.get("eleve"), 700),
            }
            if step_data["nom"] or step_data["prof"] or step_data["eleve"]:
                steps.append(step_data)
        if not steps:
            continue
        phases.append(
            {
                "titre": _text(phase.get("titre"), 160) or "Phase",
                "duree": _safe_int(phase.get("duree"), 0),
                "etapes": steps,
            }
        )
    if not phases:
        raise ValidationError("validation.phases")

    return {
        "meta": {
            "level": level,
            "subject": subject,
            "unit": _text(meta.get("unit") if meta.get("unit") is not None else payload.get("unit"), 80),
            "title": title,
            "duration_min": duration,
            "language": language,
            "date": _text(meta.get("date"), 20) or date.today().isoformat(),
        },
        "competence": _text(data.get("competence"), 1200),
        "objectifs": objectives,
        "prerequis": _text(data.get("prerequis"), 1200),
        "materiel": _text(data.get("materiel"), 1200),
        "phases": phases,
        "evaluation": _text(data.get("evaluation"), 1200),
        "remediation": _text(data.get("remediation"), 1200),
        "prolongement": _text(data.get("prolongement"), 1200),
        "notes": _text(data.get("notes"), 500),
    }


def _safe_int(value, fallback=0):
    try:
        return int(value)
    except (TypeError, ValueError):
        return fallback


def content_from_form(form):
    payload = validate_payload(
        {
            "level": form.get("level"),
            "subject": form.get("subject"),
            "unit": form.get("unit"),
            "title": form.get("title"),
            "duration": form.get("duration"),
            "language": form.get("language"),
            "notes": form.get("notes"),
        }
    )

    objectives = [
        line.strip()
        for line in (form.get("objectifs") or "").splitlines()
        if line.strip()
    ]

    phase_indices = set()
    step_indices = {}
    for key in form.keys():
        match = re.match(r"^p(\d+)_t$", key)
        if match:
            phase_indices.add(int(match.group(1)))
        match = re.match(r"^p(\d+)_s(\d+)_n$", key)
        if match:
            step_indices.setdefault(int(match.group(1)), set()).add(int(match.group(2)))

    phases = []
    for phase_index in sorted(phase_indices):
        steps = []
        for step_index in sorted(step_indices.get(phase_index, set())):
            step = {
                "nom": (form.get(f"p{phase_index}_s{step_index}_n") or "").strip(),
                "prof": (form.get(f"p{phase_index}_s{step_index}_p") or "").strip(),
                "eleve": (form.get(f"p{phase_index}_s{step_index}_e") or "").strip(),
            }
            if step["nom"] or step["prof"] or step["eleve"]:
                steps.append(step)
        phases.append(
            {
                "titre": (form.get(f"p{phase_index}_t") or "").strip(),
                "duree": _safe_int(form.get(f"p{phase_index}_d"), 0),
                "etapes": steps,
            }
        )

    content = {
        "meta": {
            "level": payload["level"],
            "subject": payload["subject"],
            "unit": payload["unit"],
            "title": payload["title"],
            "duration_min": payload["duration"],
            "language": payload["language"],
            "date": (form.get("date") or date.today().isoformat()),
        },
        "competence": (form.get("competence") or "").strip(),
        "objectifs": objectives,
        "prerequis": (form.get("prerequis") or "").strip(),
        "materiel": (form.get("materiel") or "").strip(),
        "phases": phases,
        "evaluation": (form.get("evaluation") or "").strip(),
        "remediation": (form.get("remediation") or "").strip(),
        "prolongement": (form.get("prolongement") or "").strip(),
        "notes": (form.get("notes") or "").strip(),
    }
    return payload, normalize_content(content, payload)
