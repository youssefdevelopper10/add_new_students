"""Optional Gemini adapter.

The app is fully usable without an API key. When AI_PROVIDER=gemini and
GEMINI_API_KEY are set, generation goes through Gemini first and falls back
to the template engine if anything fails.
"""

import json
import os
import urllib.request

PROMPT = """You are an experienced Moroccan primary school teacher who writes
high-quality pedagogical sheets (joudadas) in Arabic, French or English.

Write one complete joudada for the lesson described below, following the
Moroccan primary curriculum style. Return ONLY valid JSON, with no markdown,
matching exactly this schema:

{
  "meta": {
    "level": "cp|ce1|ce2|cm1|cm2",
    "subject": "arabe|francais|maths|sciences|islamique|social|art|sport",
    "unit": "string",
    "title": "string",
    "duration_min": 45,
    "language": "ar|fr|en",
    "date": "YYYY-MM-DD"
  },
  "competence": "string",
  "objectifs": ["string", "string", "string"],
  "prerequis": "string",
  "materiel": "string",
  "phases": [
    {
      "titre": "string",
      "duree": 15,
      "etapes": [
        {"nom": "string", "prof": "string", "eleve": "string"}
      ]
    }
  ],
  "evaluation": "string",
  "remediation": "string",
  "prolongement": "string",
  "notes": "string"
}

Rules:
- Write all content in the requested lesson language.
- Produce 3 phases (warm-up/discovery, construction/practice, assessment/wrap-up)
  whose durations add up to the lesson duration.
- Each phase has 1 to 3 steps.
- Be concrete, pedagogical and appropriate for the grade.
- Do not invent religious rulings; stay general for Islamic education.

Lesson request:
{payload}
"""


def is_configured():
    provider = os.environ.get("AI_PROVIDER", "").strip().lower()
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    return provider == "gemini" and bool(key)


def _payload_text(payload):
    return (
        f"- Level: {payload.get('level')}\n"
        f"- Subject: {payload.get('subject')}\n"
        f"- Unit: {payload.get('unit') or '-'}\n"
        f"- Lesson title: {payload.get('title')}\n"
        f"- Duration: {payload.get('duration')} minutes\n"
        f"- Language: {payload.get('language')}\n"
        f"- Teacher notes: {payload.get('notes') or '-'}\n"
    )


def generate_with_ai(payload):
    if not is_configured():
        return None

    key = os.environ["GEMINI_API_KEY"].strip()
    model = os.environ.get("GEMINI_MODEL", "gemini-2.0-flash").strip()
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"{model}:generateContent?key={key}"
    )
    prompt = PROMPT.replace("{payload}", _payload_text(payload))
    body = json.dumps(
        {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.6,
                "responseMimeType": "application/json",
            },
        }
    ).encode("utf-8")
    request = urllib.request.Request(
        url, data=body, headers={"Content-Type": "application/json"}
    )
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            data = json.loads(response.read().decode("utf-8"))
        text = data["candidates"][0]["content"]["parts"][0]["text"]
        return json.loads(text)
    except Exception:
        return None
