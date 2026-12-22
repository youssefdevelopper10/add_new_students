"""DeepSeek adapter (OpenAI-compatible Chat Completions API, stdlib only).

Configuration (environment variables / .env):
  DEEPSEEK_API_KEY   required to enable AI generation
  DEEPSEEK_MODEL     default: deepseek-chat
  DEEPSEEK_BASE_URL  default: https://api.deepseek.com
  DEEPSEEK_TIMEOUT   seconds, default: 45

The key never leaves the server. Any failure returns None so the engine can
silently fall back to the local template builder.
"""

import json
import os
import re
import sys
import time
import urllib.request

DEFAULT_BASE_URL = "https://api.deepseek.com"
DEFAULT_MODEL = "deepseek-chat"
DEFAULT_TIMEOUT = 45

LANGUAGE_NAMES = {
    "ar": "arabe (العربية)",
    "fr": "français",
    "en": "anglais (English)",
    "es": "espagnol (Español)",
}

# Rappel strict : le modèle a tendance à répondre en français quand le prompt est en français.
LANGUAGE_HINTS = {
    "ar": "Consigne stricte : toute la fiche (titres des phases, objectifs, étapes, notes) doit être rédigée en arabe, jamais en français.",
    "en": "Strict rule: the whole fiche (phase titles, objectives, steps, notes) must be written in English only, never in French. Example phase title: “Phase 1: Warm-up and discovery (10 min)”.",
    "es": "Regla estricta: toda la ficha (títulos de las fases, objetivos, etapas, notas) debe estar redactada en español, nunca en francés. Ejemplo de título de fase: «Fase 1: Situación inicial y descubrimiento (10 min)». Strict rule: write everything in Spanish, never in French.",
}

SUBJECT_NAMES = {
    "arabe": "Langue arabe",
    "francais": "Langue française",
    "anglais": "Anglais",
    "espagnol": "Espagnol",
    "amazigh": "Langue amazighe",
    "maths": "Mathématiques",
    "sciences": "Sciences",
    "svt": "Sciences de la vie et de la Terre (SVT)",
    "pc": "Physique-Chimie",
    "informatique": "Informatique",
    "social": "Histoire-Géographie",
    "islamique": "Éducation islamique",
    "philosophie": "Philosophie",
    "economie": "Sciences économiques",
    "gestion": "Sciences de gestion",
    "droit": "Droit",
    "art": "Éducation artistique",
    "sport": "Éducation physique",
}

LEVEL_NAMES = {
    "cp": "CP (1ère année primaire)",
    "ce1": "CE1 (2ème année primaire)",
    "ce2": "CE2 (3ème année primaire)",
    "cm1": "CM1 (4ème année primaire)",
    "cm2": "CM2 (5ème année primaire)",
    "6ap": "6AP (6ème année primaire)",
    "1ac": "1AC (1ère année collège)",
    "2ac": "2AC (2ème année collège)",
    "3ac": "3AC (3ème année collège)",
    "tc": "Tronc commun (lycée)",
    "1bac": "1BAC (1ère année du baccalauréat)",
    "2bac": "2BAC (2ème année du baccalauréat)",
}

SYSTEM_PROMPT = (
    "Tu es un(e) inspecteur(rice) pédagogique de l'enseignement scolaire au Maroc "
    "(primaire, collège, lycée). Tu rédiges des joudadas (fiches pédagogiques) claires, "
    "réalistes et conformes aux pratiques de classe. Tu réponds UNIQUEMENT avec un objet "
    "JSON valide, sans texte autour, sans balises Markdown."
)

PROMPT_TEMPLATE = """Rédige une joudada complète pour la leçon demandée, ENTIÈREMENT en {language_name}.
{strict_hint}

Schéma JSON exact attendu :
{{
  "lecon": "string : résumé de la leçon en 1 à 2 phrases",
  "objectifs": ["string", "string", "..."],
  "materiel": "string : matériel lisible, séparé par des virgules",
  "phases": [
    {{
      "titre": "string : nom de la phase avec sa durée, ex. Phase 1 : ... (10 min)",
      "etapes": [
        {{ "nom": "string", "prof": "string", "eleve": "string" }}
      ]
    }}
  ],
  "notes": "string : conseil pratique pour l'enseignant (ou chaîne vide)"
}}

Règles :
- 2 à 6 objectifs formulés avec des verbes d'action, adaptés au niveau et au cycle indiqués (primaire, collège ou lycée/baccalauréat).
- Exactement 3 phases dans l'ordre pédagogique (mise en situation/découverte, construction/entraînement, évaluation/clôture).
- Chaque phase contient 1 à 3 étapes ; chaque étape décrit l'étape, l'activité du professeur et celle de l'apprenant.
- La somme des durées des phases est égale à la durée totale de la séance.
- Le contenu doit porter précisément sur la leçon indiquée (pas de généralités).
- Utilise le matériel indiqué par l'enseignant s'il est fourni ; sinon propose un matériel réaliste d'une classe marocaine.
- Pour l'éducation islamique, reste général et n'invente pas de rulings religieux.
- Aucun contenu dangereux, discriminatoire ou hors programme. Pas de HTML.

Données de la leçon :
- Niveau : {level}
- Matière : {subject}
- Cycle : {cycle}
- Unité : {unit}
- Leçon (sujet choisi par l'enseignant) : {title}
- Durée totale : {duration} minutes
- Matériel pédagogique : {material}
- Consignes supplémentaires : {notes}
"""


def is_configured():
    return bool(os.environ.get("DEEPSEEK_API_KEY", "").strip())


def endpoint():
    base = os.environ.get("DEEPSEEK_BASE_URL", DEFAULT_BASE_URL).strip().rstrip("/")
    if not base:
        base = DEFAULT_BASE_URL
    if base.endswith("/chat/completions"):
        return base
    return base + "/chat/completions"


def model_name():
    return os.environ.get("DEEPSEEK_MODEL", DEFAULT_MODEL).strip() or DEFAULT_MODEL


def cycle_name(level):
    if level in ("cp", "ce1", "ce2", "cm1", "cm2", "6ap"):
        return "primaire"
    if level in ("1ac", "2ac", "3ac"):
        return "collège (secondaire collégial)"
    if level in ("tc", "1bac", "2bac"):
        return "lycée (secondaire qualifiant, baccalauréat)"
    return "primaire"


def build_prompt(payload):
    level = payload.get("level") or "ce2"
    lang = payload.get("language") or "fr"
    return PROMPT_TEMPLATE.format(
        language_name=LANGUAGE_NAMES.get(lang, "français"),
        strict_hint=LANGUAGE_HINTS.get(lang, ""),
        level=LEVEL_NAMES.get(level, level),
        cycle=cycle_name(level),
        subject=SUBJECT_NAMES.get(payload.get("subject"), payload.get("subject") or ""),
        unit=payload.get("unit") or "(non précisée)",
        title=payload.get("title") or "",
        duration=payload.get("duration") or 45,
        material=payload.get("material") or "(au choix de l'enseignant)",
        notes=payload.get("notes") or "(aucune)",
    )


def _parse_json(text):
    """Extract a JSON object even if the model wrapped it in code fences."""
    if not text:
        return None
    text = text.strip()
    fence = re.search(r"```(?:json)?\s*(.*?)```", text, re.S)
    if fence:
        text = fence.group(1).strip()
    try:
        return json.loads(text)
    except (ValueError, TypeError):
        start = text.find("{")
        end = text.rfind("}")
        if start >= 0 and end > start:
            try:
                return json.loads(text[start : end + 1])
            except (ValueError, TypeError):
                return None
        return None


def _usage_from_response(data, elapsed):
    """Build the usage dict returned to the browser, or None if absent."""
    source = (data or {}).get("usage")
    if not isinstance(source, dict):
        return None
    prompt_details = source.get("prompt_tokens_details") or {}
    completion_details = source.get("completion_tokens_details") or {}

    def num(value):
        try:
            return max(0, int(value or 0))
        except (TypeError, ValueError):
            return 0

    return {
        "model": model_name(),
        "prompt_tokens": num(source.get("prompt_tokens")),
        "completion_tokens": num(source.get("completion_tokens")),
        "total_tokens": num(source.get("total_tokens")),
        "cached_tokens": num(
            source.get("prompt_cache_hit_tokens", prompt_details.get("cached_tokens", 0))
        ),
        "reasoning_tokens": num(completion_details.get("reasoning_tokens", 0)),
        "duration_ms": int(round(elapsed * 1000)),
    }


def _log_usage(usage, elapsed):
    """Print the API usage of one DeepSeek request to the terminal."""
    if not usage:
        print(f"[deepseek] usage: unavailable (duration={elapsed:.2f}s)", flush=True)
        return
    print(
        "[deepseek] usage: "
        f"model={usage.get('model')} "
        f"prompt_tokens={usage.get('prompt_tokens')} "
        f"completion_tokens={usage.get('completion_tokens')} "
        f"total_tokens={usage.get('total_tokens')} "
        f"cached_tokens={usage.get('cached_tokens')} "
        f"reasoning_tokens={usage.get('reasoning_tokens')} "
        f"duration={elapsed:.2f}s",
        flush=True,
    )


def generate_with_deepseek(payload):
    """Call DeepSeek and return (parsed JSON, usage), or (None, None) on failure."""
    if not is_configured():
        return None, None

    try:
        timeout = float(os.environ.get("DEEPSEEK_TIMEOUT", DEFAULT_TIMEOUT))
    except (TypeError, ValueError):
        timeout = DEFAULT_TIMEOUT

    body = json.dumps(
        {
            "model": model_name(),
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": build_prompt(payload)},
            ],
            "temperature": 0.5,
            "response_format": {"type": "json_object"},
            "stream": False,
        }
    ).encode("utf-8")

    request = urllib.request.Request(
        endpoint(),
        data=body,
        headers={
            "Content-Type": "application/json",
            "Authorization": "Bearer " + os.environ["DEEPSEEK_API_KEY"].strip(),
        },
        method="POST",
    )

    started = time.perf_counter()
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            data = json.loads(response.read().decode("utf-8"))
        elapsed = time.perf_counter() - started
        usage = _usage_from_response(data, elapsed)
        _log_usage(usage, elapsed)
        text = data["choices"][0]["message"]["content"]
        parsed = _parse_json(text)
        if not isinstance(parsed, dict):
            print("[deepseek] response was not a JSON object", file=sys.stderr, flush=True)
            return None, usage
        return parsed, usage
    except Exception as exc:  # network, auth, quota, malformed response...
        print(f"[deepseek] generation failed: {exc}", file=sys.stderr, flush=True)
        return None, None
