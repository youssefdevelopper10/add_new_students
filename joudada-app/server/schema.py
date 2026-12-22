"""Validation for generation requests and generated joudada content.

The AI returns JSON only. Everything is cleaned, length-limited and stripped
of HTML before it reaches the browser (the browser escapes on render too).
"""

import re
from datetime import date

# Système éducatif marocain : primaire (1AP→6AP), collège (1AC→3AC), lycée (TC, 1BAC, 2BAC)
LEVELS = ["cp", "ce1", "ce2", "cm1", "cm2", "6ap", "1ac", "2ac", "3ac", "tc", "1bac", "2bac"]
# Toutes les matières (primaire, collège, lycée / baccalauréat)
SUBJECTS = [
    "arabe", "francais", "anglais", "espagnol", "amazigh",
    "maths", "sciences", "svt", "pc", "informatique",
    "social", "islamique", "philosophie", "economie", "gestion",
    "droit", "art", "sport",
]
# Accepted for older saved fiches / external callers.
ACCEPTED_SUBJECTS = SUBJECTS
LANGUAGES = ["ar", "fr", "en", "es"]

# Matières linguistiques : en mode automatique, chacune donne sa propre langue.
SUBJECT_LANGUAGES = {
    "arabe": "ar",
    "francais": "fr",
    "anglais": "en",
    "espagnol": "es",
    "islamique": "ar",
}

ARABIC_RE = re.compile(r"[\u0600-\u06FF]")
SCRIPT_RE = re.compile(r"<(script|style)\b[^>]*>.*?</\1\s*>", re.IGNORECASE | re.DOTALL)
TAG_RE = re.compile(r"<[^>]*>")
SPACE_RE = re.compile(r"\s+")


class ValidationError(ValueError):
    """Invalid request or unusable AI output (message is user-readable)."""

    def __init__(self, message, code="validation.error"):
        super().__init__(message)
        self.code = code


def _clean(value, limit=500):
    text = str(value or "")
    text = SCRIPT_RE.sub(" ", text)
    text = SPACE_RE.sub(" ", TAG_RE.sub(" ", text)).strip()
    return text[:limit]


def detect_language(payload):
    """Explicit language wins; else language subject (anglais -> en, espagnol -> es...);
    else Arabic script -> ar; else French."""
    explicit = str(payload.get("language") or "").strip().lower()
    if explicit in LANGUAGES:
        return explicit

    subject = payload.get("subject")
    if subject in SUBJECT_LANGUAGES:
        return SUBJECT_LANGUAGES[subject]

    blob = " ".join(
        str(payload.get(key) or "")
        for key in ("title", "unit", "material", "notes")
    )
    if ARABIC_RE.search(blob):
        return "ar"
    return "fr"


def validate_payload(payload):
    if not isinstance(payload, dict):
        raise ValidationError("Requête invalide.", "validation.payload")

    title = _clean(payload.get("title"), 120)
    if len(title) < 3:
        raise ValidationError(
            "Le titre de la leçon est requis (3 caractères minimum).",
            "validation.title",
        )

    raw_duration = payload.get("duration", payload.get("duration_min"))
    if raw_duration in (None, ""):
        duration = 45
    else:
        try:
            duration = int(raw_duration)
        except (TypeError, ValueError):
            raise ValidationError(
                "La durée doit être un nombre compris entre 15 et 180 minutes.",
                "validation.duration",
            )
    if duration < 15 or duration > 180:
        raise ValidationError(
            "La durée doit être comprise entre 15 et 180 minutes.",
            "validation.duration",
        )

    level = payload.get("level") if payload.get("level") in LEVELS else "ce2"
    subject = payload.get("subject") if payload.get("subject") in ACCEPTED_SUBJECTS else "francais"

    return {
        "level": level,
        "subject": subject,
        "unit": _clean(payload.get("unit"), 80),
        "title": title,
        "duration": duration,
        "material": _clean(payload.get("material"), 500),
        "language": detect_language(payload),
        "notes": _clean(payload.get("notes"), 500),
    }


def _clean_list(value, max_items, limit):
    if isinstance(value, str):
        value = [line for line in value.splitlines() if line.strip()]
    if not isinstance(value, list):
        return []
    items = []
    for item in value:
        text = _clean(item, limit)
        if text:
            items.append(text)
    return items[:max_items]


def normalize_content(data, payload):
    """Validate and clean the model output. Raises ValidationError if unusable."""
    if not isinstance(data, dict):
        raise ValidationError("Réponse du modèle invalide.", "validation.ai")

    title = payload["title"]
    objectifs = _clean_list(data.get("objectifs"), 6, 300)
    if not objectifs:
        raise ValidationError("Objectifs manquants dans la réponse du modèle.", "validation.objectifs")

    phases = []
    raw_phases = data.get("phases") if isinstance(data.get("phases"), list) else []
    for index, phase in enumerate(raw_phases[:4]):
        if not isinstance(phase, dict):
            continue
        steps = []
        raw_steps = phase.get("etapes") if isinstance(phase.get("etapes"), list) else []
        for step in raw_steps[:3]:
            if not isinstance(step, dict):
                continue
            cleaned = {
                "nom": _clean(step.get("nom"), 120),
                "prof": _clean(step.get("prof"), 700),
                "eleve": _clean(step.get("eleve"), 700),
            }
            if cleaned["nom"] or cleaned["prof"] or cleaned["eleve"]:
                steps.append(cleaned)
        if not steps:
            continue
        phases.append(
            {
                "titre": _clean(phase.get("titre"), 160) or f"Phase {index + 1}",
                "etapes": steps,
            }
        )
    if not phases:
        raise ValidationError("Phases manquantes dans la réponse du modèle.", "validation.phases")

    raw_date = _clean(data.get("date"), 10)
    content_date = raw_date if re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw_date) else date.today().isoformat()

    lecon = _clean(data.get("lecon"), 800) or title
    materiel = _clean(data.get("materiel"), 500) or payload.get("material", "")
    notes = _clean(data.get("notes"), 500) or payload.get("notes", "")

    return {
        "meta": {
            "level": payload["level"],
            "subject": payload["subject"],
            "unit": payload.get("unit", ""),
            "title": title,
            "duration_min": payload["duration"],
            "language": payload["language"],
            "date": content_date,
        },
        "lecon": lecon,
        "objectifs": objectifs,
        "materiel": materiel,
        "phases": phases,
        "notes": notes,
        "competence": _clean(data.get("competence"), 800),
        "prerequis": _clean(data.get("prerequis"), 600),
        "evaluation": _clean(data.get("evaluation"), 600),
        "remediation": _clean(data.get("remediation"), 600),
        "prolongement": _clean(data.get("prolongement"), 600),
    }
