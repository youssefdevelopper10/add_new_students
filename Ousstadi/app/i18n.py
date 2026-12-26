import json
import os

from flask import session

LOCALES = ("ar", "fr", "en")
DEFAULT_LOCALE = "ar"

_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "i18n")


def _load():
    data = {}
    for loc in LOCALES:
        with open(os.path.join(_DIR, f"{loc}.json"), "r", encoding="utf-8") as fh:
            data[loc] = json.load(fh)
    return data


DICTS = _load()


def get_locale():
    loc = session.get("lang")
    return loc if loc in LOCALES else DEFAULT_LOCALE


def dir_for(loc):
    return "rtl" if (loc or DEFAULT_LOCALE) == "ar" else "ltr"


def tl(lang, key, **vars):
    """Translate a key into a specific language."""
    lang = lang if lang in LOCALES else DEFAULT_LOCALE
    value = DICTS.get(lang, {}).get(key)
    if value is None:
        value = DICTS.get("en", {}).get(key, key)
    for name, replacement in vars.items():
        value = value.replace("{" + name + "}", str(replacement))
    return value


def t(key, **vars):
    """Translate a key into the current interface language."""
    return tl(get_locale(), key, **vars)


PREVIEW_KEYS = [
    "sheet.title",
    "sheet.meta_level",
    "sheet.meta_subject",
    "sheet.meta_unit",
    "sheet.meta_duration",
    "sheet.meta_language",
    "sheet.meta_date",
    "sheet.meta_author",
    "sheet.competence",
    "sheet.objectifs",
    "sheet.prerequis",
    "sheet.materiel",
    "sheet.steps",
    "sheet.teacher",
    "sheet.learner",
    "sheet.phase",
    "sheet.phase_title",
    "sheet.duration",
    "sheet.evaluation",
    "sheet.remediation",
    "sheet.prolongement",
    "sheet.notes",
    "sheet.generated_by",
]


def preview_labels():
    """Labels needed by the client-side live preview, for all languages."""
    out = {}
    for lang in LOCALES:
        d = DICTS[lang]
        out[lang] = {
            "levels": {lvl: d.get("levels." + lvl, lvl) for lvl in
                       ("cp", "ce1", "ce2", "cm1", "cm2")},
            "subjects": {sub: d.get("subjects." + sub, sub) for sub in
                         ("arabe", "francais", "maths", "sciences",
                          "islamique", "social", "art", "sport")},
            "labels": {key.split(".")[-1]: d.get(key, key) for key in PREVIEW_KEYS},
            "minutes": d.get("common.minutes", "min"),
            "confirm_phase": d.get("common.confirm_delete_phase", ""),
        }
    return out


def init_app(app):
    app.jinja_env.globals.update(
        t=t,
        tl=tl,
        locale=get_locale,
        dir_for=dir_for,
        locales=LOCALES,
    )
