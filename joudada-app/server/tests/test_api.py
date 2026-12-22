"""Backend tests: run from joudada-app/ with:
    python -m unittest discover -s server/tests -v
"""

import json
import os
import sys
import tempfile
import unittest
import urllib.parse
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from server import deepseek  # noqa: E402
from server.app import create_app  # noqa: E402
from server.fallback import build_content  # noqa: E402
from server.schema import (  # noqa: E402
    ValidationError,
    detect_language,
    normalize_content,
    validate_payload,
)


class FakeResponse:
    def __init__(self, payload):
        self._data = json.dumps(payload).encode("utf-8")

    def read(self):
        return self._data

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


def ai_http_response(content, usage=None):
    if not isinstance(content, str):
        content = json.dumps(content)
    payload = {"choices": [{"message": {"content": content}}]}
    if usage is not None:
        payload["usage"] = usage
    return FakeResponse(payload)


VALID_AI_CONTENT = {
    "lecon": "Leçon sur les fractions.",
    "objectifs": ["Identifier une fraction.", "Comparer deux fractions."],
    "materiel": "Bandes de papier, tableau",
    "phases": [
        {
            "titre": "Phase 1 : Découverte (10 min)",
            "etapes": [
                {"nom": "Mise en situation", "prof": "Présente la situation.", "eleve": "Observe."}
            ],
        },
        {
            "titre": "Phase 2 : Construction (25 min)",
            "etapes": [
                {"nom": "Atelier", "prof": "Guide les groupes.", "eleve": "Manipule et compare."}
            ],
        },
        {
            "titre": "Phase 3 : Évaluation (10 min)",
            "etapes": [
                {"nom": "Exercice", "prof": "Évalue.", "eleve": "Réalise l'exercice."}
            ],
        },
    ],
    "notes": "Prévoir des bandes de papier.",
}

BASE_PAYLOAD = {
    "level": "ce2",
    "subject": "maths",
    "unit": "Unité 2",
    "title": "Les fractions simples",
    "duration": 45,
    "material": "Tableau, craie, bandes de papier",
    "language": "",
    "notes": "",
}

NO_SUPABASE = {
    "SUPABASE_URL": "",
    "SUPABASE_ANON_KEY": "",
    "SUPABASE_SERVICE_ROLE_KEY": "",
}


class SchemaTests(unittest.TestCase):
    def test_detect_language_arabic_script(self):
        payload = {"title": "الجملة الفعلية", "subject": "arabe", "language": ""}
        self.assertEqual(detect_language(payload), "ar")

    def test_detect_language_arabic_subject(self):
        payload = {"title": "Les piliers de l'islam", "subject": "islamique", "language": ""}
        self.assertEqual(detect_language(payload), "ar")

    def test_detect_language_defaults_to_french(self):
        payload = {"title": "Le cycle de l'eau", "subject": "sciences", "language": ""}
        self.assertEqual(detect_language(payload), "fr")

    def test_detect_language_explicit_wins(self):
        payload = {"title": "Le cycle de l'eau", "subject": "sciences", "language": "en"}
        self.assertEqual(detect_language(payload), "en")

    def test_detect_language_follows_language_subjects(self):
        self.assertEqual(detect_language({"subject": "anglais", "title": "Present simple", "language": ""}), "en")
        self.assertEqual(detect_language({"subject": "espagnol", "title": "Los verbos", "language": ""}), "es")
        self.assertEqual(detect_language({"subject": "arabe", "title": "La phrase", "language": ""}), "ar")
        self.assertEqual(detect_language({"subject": "francais", "title": "La phrase", "language": ""}), "fr")
        self.assertEqual(detect_language({"subject": "maths", "title": "Les fractions", "language": ""}), "fr")
        self.assertEqual(detect_language({"subject": "maths", "title": "الكسور", "language": ""}), "ar")
        # la langue choisie explicitement reste prioritaire
        self.assertEqual(detect_language({"subject": "anglais", "title": "Present simple", "language": "fr"}), "fr")

    def test_fallback_espagnol(self):
        payload = validate_payload(
            {"level": "1ac", "subject": "espagnol", "title": "Los verbos regulares", "duration": 50}
        )
        self.assertEqual(payload["language"], "es")
        content = build_content(payload)
        self.assertEqual(content["meta"]["language"], "es")
        self.assertIn("Español", content["lecon"])
        self.assertIn("Fase 1", content["phases"][0]["titre"])

    def test_validate_payload_rejects_short_title(self):
        with self.assertRaises(ValidationError) as ctx:
            validate_payload({"title": "ab"})
        self.assertEqual(ctx.exception.code, "validation.title")

    def test_validate_payload_rejects_bad_duration(self):
        for duration in (5, 500, "abc"):
            with self.assertRaises(ValidationError) as ctx:
                validate_payload({"title": "Les fractions", "duration": duration})
            self.assertEqual(ctx.exception.code, "validation.duration")

    def test_validate_payload_keeps_material(self):
        payload = validate_payload(dict(BASE_PAYLOAD))
        self.assertEqual(payload["material"], "Tableau, craie, bandes de papier")
        self.assertEqual(payload["language"], "fr")

    def test_validate_payload_accepts_all_cycles_and_subjects(self):
        for level in ("cp", "6ap", "1ac", "3ac", "tc", "1bac", "2bac"):
            for subject in ("arabe", "anglais", "amazigh", "svt", "pc", "philosophie", "economie", "gestion", "droit", "informatique"):
                payload = validate_payload(
                    {"level": level, "subject": subject, "title": "Leçon de test", "duration": 50}
                )
                self.assertEqual(payload["level"], level)
                self.assertEqual(payload["subject"], subject)
        # valeurs inconnues -> valeurs par défaut
        fallback = validate_payload({"level": "inconnu", "subject": "inconnu", "title": "Leçon de test"})
        self.assertEqual(fallback["level"], "ce2")
        self.assertEqual(fallback["subject"], "francais")

    def test_fallback_lycee_bac(self):
        payload = validate_payload(
            {"level": "2bac", "subject": "philosophie", "title": "La liberté", "duration": 60, "language": "fr"}
        )
        content = build_content(payload)
        self.assertEqual(content["meta"]["level"], "2bac")
        self.assertEqual(content["meta"]["subject"], "philosophie")
        self.assertIn("Philosophie", content["lecon"])
        self.assertEqual(len(content["phases"]), 3)

    def test_normalize_content_strips_html_and_uses_payload_meta(self):
        dirty = json.loads(json.dumps(VALID_AI_CONTENT))
        dirty["objectifs"] = ["<b>Identifier</b> une fraction.", "Comparer <script>alert(1)</script>"]
        payload = validate_payload(dict(BASE_PAYLOAD))
        content = normalize_content(dirty, payload)
        self.assertEqual(content["meta"]["title"], "Les fractions simples")
        self.assertEqual(content["meta"]["language"], "fr")
        self.assertNotIn("<", " ".join(content["objectifs"]))
        self.assertNotIn("alert(1)", " ".join(content["objectifs"]))

    def test_normalize_content_rejects_missing_phases(self):
        payload = validate_payload(dict(BASE_PAYLOAD))
        with self.assertRaises(ValidationError):
            normalize_content({"objectifs": ["Un objectif"], "phases": []}, payload)

    def test_fallback_uses_material_and_three_phases(self):
        payload = validate_payload(dict(BASE_PAYLOAD))
        content = build_content(payload)
        self.assertEqual(content["materiel"], "Tableau, craie, bandes de papier")
        self.assertEqual(len(content["phases"]), 3)
        self.assertTrue(
            any("bandes de papier" in step["prof"] for step in content["phases"][0]["etapes"])
        )
        self.assertEqual(content["meta"]["title"], "Les fractions simples")

    def test_fallback_arabic(self):
        payload = validate_payload(
            {"level": "cm1", "subject": "arabe", "title": "الجملة الفعلية", "duration": 45}
        )
        content = build_content(payload)
        self.assertEqual(content["meta"]["language"], "ar")
        self.assertIn("الجملة الفعلية", content["lecon"])
        self.assertEqual(len(content["phases"]), 3)


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.env = mock.patch.dict(os.environ, NO_SUPABASE, clear=False)
        self.env.start()
        self.app = create_app()
        self.client = self.app.test_client()

    def tearDown(self):
        self.env.stop()

    def _post(self, payload):
        return self.client.post("/api/generate", json=payload)

    def test_index_and_public_assets_are_served(self):
        index = self.client.get("/")
        self.assertEqual(index.status_code, 200)
        self.assertIn("text/html", index.content_type)
        css = self.client.get("/assets/css/base.css")
        self.assertEqual(css.status_code, 200)
        self.assertIn("text/css", css.content_type)

    def test_private_files_are_not_served(self):
        for path in (
            "/server/app.py",
            "/server/.env",
            "/.env",
            "/run.py",
            "/requirements.txt",
            "/assets/%2e%2e/server/app.py",
            "/assets/../../server/app.py",
        ):
            response = self.client.get(path)
            self.assertIn(response.status_code, (400, 404), msg=path)

    @mock.patch.dict(os.environ, {"DEEPSEEK_API_KEY": ""}, clear=False)
    def test_generate_without_key_uses_template_fallback(self):
        response = self._post(
            {
                "level": "ce2",
                "subject": "sciences",
                "title": "Le cycle de l'eau",
                "duration": 45,
                "material": "Bécher, eau, images",
                "language": "",
            }
        )
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data["provider"], "template")
        self.assertIsNone(data["usage"])
        content = data["content"]
        self.assertEqual(content["meta"]["title"], "Le cycle de l'eau")
        self.assertEqual(content["meta"]["language"], "fr")
        self.assertEqual(content["meta"]["duration_min"], 45)
        self.assertEqual(len(content["phases"]), 3)
        self.assertEqual(content["materiel"], "Bécher, eau, images")
        for phase in content["phases"]:
            self.assertTrue(phase["titre"])
            self.assertGreaterEqual(len(phase["etapes"]), 1)
            for step in phase["etapes"]:
                self.assertEqual(set(step.keys()), {"nom", "prof", "eleve"})

    @mock.patch.dict(os.environ, {"DEEPSEEK_API_KEY": ""}, clear=False)
    def test_generate_auto_detects_arabic(self):
        response = self._post(
            {
                "level": "cm1",
                "subject": "arabe",
                "title": "الجملة الفعلية",
                "duration": 45,
                "language": "",
            }
        )
        self.assertEqual(response.status_code, 200)
        content = response.get_json()["content"]
        self.assertEqual(content["meta"]["language"], "ar")
        self.assertIn("الجملة الفعلية", content["lecon"])

    def test_generate_rejects_bad_requests(self):
        short = self._post({"title": "ab"})
        self.assertEqual(short.status_code, 400)
        self.assertEqual(short.get_json()["code"], "validation.title")

        duration = self._post({"title": "Les fractions", "duration": 4})
        self.assertEqual(duration.status_code, 400)
        self.assertEqual(duration.get_json()["code"], "validation.duration")

        not_json = self.client.post(
            "/api/generate", data="not json", content_type="application/json"
        )
        self.assertEqual(not_json.status_code, 400)

    @mock.patch.dict(os.environ, {"DEEPSEEK_API_KEY": ""}, clear=False)
    def test_health_reports_no_ai(self):
        data = self.client.get("/api/health").get_json()
        self.assertTrue(data["ok"])
        self.assertFalse(data["ai_configured"])
        self.assertEqual(data["provider"], "template")

    @mock.patch.dict(os.environ, {"DEEPSEEK_API_KEY": ""}, clear=False)
    def test_generate_english_subject_auto(self):
        response = self._post(
            {"level": "2ac", "subject": "anglais", "title": "The present simple", "duration": 45, "language": ""}
        )
        self.assertEqual(response.status_code, 200)
        content = response.get_json()["content"]
        self.assertEqual(content["meta"]["language"], "en")
        self.assertIn("English lesson", content["lecon"])

    @mock.patch.dict(os.environ, {"DEEPSEEK_API_KEY": ""}, clear=False)
    def test_generate_handles_arabic_lesson_in_french_ui(self):
        response = self._post(
            {"level": "ce1", "subject": "maths", "title": "La phrase négative", "duration": 30}
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["content"]["meta"]["language"], "fr")


class DeepSeekAdapterTests(unittest.TestCase):
    def setUp(self):
        self.env = mock.patch.dict(os.environ, NO_SUPABASE, clear=False)
        self.env.start()
        self.app = create_app()
        self.client = self.app.test_client()

    def tearDown(self):
        self.env.stop()

    @mock.patch.dict(
        os.environ,
        {"DEEPSEEK_API_KEY": "sk-test-key", "DEEPSEEK_MODEL": "deepseek-chat"},
        clear=False,
    )
    @mock.patch("server.deepseek.urllib.request.urlopen")
    def test_deepseek_used_when_configured(self, urlopen):
        usage = {
            "prompt_tokens": 120,
            "completion_tokens": 240,
            "total_tokens": 360,
            "prompt_cache_hit_tokens": 40,
            "completion_tokens_details": {"reasoning_tokens": 0},
        }
        urlopen.return_value = ai_http_response(VALID_AI_CONTENT, usage=usage)
        response = self.client.post("/api/generate", json=BASE_PAYLOAD)
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data["provider"], "deepseek")
        self.assertEqual(data["content"]["meta"]["title"], "Les fractions simples")
        self.assertEqual(data["content"]["lecon"], "Leçon sur les fractions.")
        self.assertEqual(len(data["content"]["phases"]), 3)
        self.assertEqual(data["usage"]["model"], "deepseek-chat")
        self.assertEqual(data["usage"]["prompt_tokens"], 120)
        self.assertEqual(data["usage"]["completion_tokens"], 240)
        self.assertEqual(data["usage"]["total_tokens"], 360)
        self.assertEqual(data["usage"]["cached_tokens"], 40)
        self.assertEqual(data["usage"]["reasoning_tokens"], 0)
        self.assertGreaterEqual(data["usage"]["duration_ms"], 0)

        request = urlopen.call_args[0][0]
        self.assertEqual(request.full_url, "https://api.deepseek.com/chat/completions")
        self.assertEqual(request.get_header("Authorization"), "Bearer sk-test-key")
        body = json.loads(request.data.decode("utf-8"))
        self.assertEqual(body["model"], "deepseek-chat")
        self.assertEqual(body["response_format"], {"type": "json_object"})
        prompt = body["messages"][1]["content"]
        self.assertIn("Les fractions simples", prompt)
        self.assertIn("Tableau, craie, bandes de papier", prompt)

    @mock.patch.dict(os.environ, {"DEEPSEEK_API_KEY": "sk-test-key"}, clear=False)
    @mock.patch("server.deepseek.urllib.request.urlopen")
    def test_deepseek_accepts_fenced_json(self, urlopen):
        fenced = "```json\n" + json.dumps(VALID_AI_CONTENT) + "\n```"
        urlopen.return_value = ai_http_response(fenced)
        with mock.patch.dict(os.environ, {"DEEPSEEK_MODEL": "deepseek-chat"}):
            response = self.client.post("/api/generate", json=BASE_PAYLOAD)
        self.assertEqual(response.get_json()["provider"], "deepseek")

    @mock.patch.dict(os.environ, {"DEEPSEEK_API_KEY": "sk-test-key"}, clear=False)
    @mock.patch("server.deepseek.urllib.request.urlopen")
    def test_network_failure_falls_back_to_template(self, urlopen):
        urlopen.side_effect = OSError("offline")
        response = self.client.post("/api/generate", json=BASE_PAYLOAD)
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data["provider"], "template")
        self.assertEqual(data["content"]["meta"]["title"], "Les fractions simples")

    @mock.patch.dict(os.environ, {"DEEPSEEK_API_KEY": "sk-test-key"}, clear=False)
    @mock.patch("server.deepseek.urllib.request.urlopen")
    def test_invalid_ai_json_falls_back_to_template(self, urlopen):
        urlopen.return_value = ai_http_response("désolé, je ne peux pas répondre en JSON")
        response = self.client.post("/api/generate", json=BASE_PAYLOAD)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["provider"], "template")

    @mock.patch.dict(os.environ, {"DEEPSEEK_API_KEY": "sk-test-key"}, clear=False)
    @mock.patch("server.deepseek.urllib.request.urlopen")
    def test_incomplete_ai_content_falls_back_to_template(self, urlopen):
        urlopen.return_value = ai_http_response({"objectifs": [], "phases": []})
        response = self.client.post("/api/generate", json=BASE_PAYLOAD)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["provider"], "template")

    @mock.patch.dict(
        os.environ,
        {"DEEPSEEK_API_KEY": "sk-test-key", "DEEPSEEK_BASE_URL": "https://example.test/v1"},
        clear=False,
    )
    def test_base_url_is_configurable(self):
        self.assertEqual(deepseek.endpoint(), "https://example.test/v1/chat/completions")


class AuthTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db_file = os.path.join(self.tmp.name, "auth-test.sqlite")
        self.env = mock.patch.dict(
            os.environ,
            dict(NO_SUPABASE, DATABASE_PATH=self.db_file, SECRET_KEY="unit-test-secret"),
            clear=False,
        )
        self.env.start()
        self.app = create_app()
        self.client = self.app.test_client()

    def tearDown(self):
        self.env.stop()
        self.tmp.cleanup()

    def _signup(self, client=None, **overrides):
        payload = {"name": "Youssef El Baz", "email": "youssef@example.ma", "password": "secret123"}
        payload.update(overrides)
        return (client or self.client).post("/api/auth/signup", json=payload)

    def test_signup_me_logout_login_flow(self):
        response = self._signup(email="Youssef@Example.MA")
        self.assertEqual(response.status_code, 201)
        user = response.get_json()["user"]
        self.assertEqual(user["email"], "youssef@example.ma")
        self.assertNotIn("password_hash", user)

        me = self.client.get("/api/auth/me").get_json()
        self.assertEqual(me["user"]["name"], "Youssef El Baz")

        self.assertEqual(self.client.post("/api/auth/logout").status_code, 200)
        self.assertIsNone(self.client.get("/api/auth/me").get_json()["user"])

        bad = self.client.post(
            "/api/auth/login", json={"email": "youssef@example.ma", "password": "wrongpass"}
        )
        self.assertEqual(bad.status_code, 401)
        self.assertEqual(bad.get_json()["code"], "invalid_credentials")

        ok = self.client.post(
            "/api/auth/login", json={"email": "youssef@example.ma", "password": "secret123"}
        )
        self.assertEqual(ok.status_code, 200)
        self.assertEqual(
            self.client.get("/api/auth/me").get_json()["user"]["email"], "youssef@example.ma"
        )

    def test_signup_duplicate_email_is_rejected(self):
        self.assertEqual(self._signup().status_code, 201)
        dup = self._signup(email="YOUSSEF@example.ma")
        self.assertEqual(dup.status_code, 409)
        self.assertEqual(dup.get_json()["code"], "email_exists")

    def test_signup_validation(self):
        self.assertEqual(self._signup(name="A").get_json()["code"], "validation.name")
        self.assertEqual(self._signup(email="not-an-email").get_json()["code"], "validation.email")
        self.assertEqual(self._signup(password="123").get_json()["code"], "validation.password")

    def test_accounts_persist_in_database(self):
        self.assertEqual(self._signup().status_code, 201)
        # Nouvelle instance Flask + nouveau client : le compte vient bien de SQLite
        app2 = create_app()
        client2 = app2.test_client()
        response = client2.post(
            "/api/auth/login", json={"email": "youssef@example.ma", "password": "secret123"}
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(client2.get("/api/auth/me").get_json()["user"]["name"], "Youssef El Baz")

    def test_profile_update_requires_login(self):
        response = self.client.post("/api/auth/profile", json={"name": "X Y", "school": "Ecole"})
        self.assertEqual(response.status_code, 401)
        self._signup()
        response = self.client.post(
            "/api/auth/profile", json={"name": "Youssef E.", "school": "Ecole Al Amal"}
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["user"]["school"], "Ecole Al Amal")
        me = self.client.get("/api/auth/me").get_json()["user"]
        self.assertEqual(me["name"], "Youssef E.")


class FichesAccountTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db_file = os.path.join(self.tmp.name, "fiches-test.sqlite")
        self.env = mock.patch.dict(
            os.environ,
            dict(NO_SUPABASE, DATABASE_PATH=self.db_file, SECRET_KEY="unit-test-secret"),
            clear=False,
        )
        self.env.start()
        self.app = create_app()
        self.client = self.app.test_client()

    def tearDown(self):
        self.env.stop()
        self.tmp.cleanup()

    def _signup(self, client, email, name="Prof"):
        return client.post(
            "/api/auth/signup",
            json={"name": name, "email": email, "password": "secret123"},
        )

    @staticmethod
    def _fiche(fiche_id="f-test1", title="Ma fiche", visibility="public"):
        return {
            "id": fiche_id,
            "author": "Prof",
            "author_email": "prof@example.ma",
            "status": "published",
            "visibility": visibility,
            "provider": "deepseek",
            "design": "modern",
            "color": "#2563eb",
            "usage": {
                "model": "deepseek-chat",
                "prompt_tokens": 500,
                "completion_tokens": 600,
                "total_tokens": 1100,
                "cached_tokens": 100,
                "reasoning_tokens": 0,
                "duration_ms": 3210,
            },
            "content": {
                "meta": {
                    "level": "ce2",
                    "subject": "anglais",
                    "unit": "Unit 1",
                    "title": title,
                    "duration_min": 45,
                    "language": "en",
                    "date": "2026-12-19",
                },
                "lecon": "Lesson about " + title,
                "objectifs": ["Objective 1", "Objective 2"],
                "materiel": "Board, cards",
                "phases": [
                    {
                        "titre": "Phase 1",
                        "etapes": [{"nom": "Warm-up", "prof": "Asks.", "eleve": "Answers."}],
                    }
                ],
                "notes": "",
            },
        }

    def test_fiches_require_login(self):
        self.assertEqual(self.client.get("/api/fiches").status_code, 401)
        self.assertEqual(self.client.post("/api/fiches", json=self._fiche()).status_code, 401)

    def test_account_fiche_crud_is_isolated_per_user(self):
        self.assertEqual(self._signup(self.client, "a@example.ma", "Prof A").status_code, 201)

        created = self.client.post("/api/fiches", json=self._fiche())
        self.assertEqual(created.status_code, 200)
        self.assertEqual(created.get_json()["fiche"]["id"], "f-test1")
        self.assertEqual(created.get_json()["fiche"]["content"]["meta"]["title"], "Ma fiche")

        listed = self.client.get("/api/fiches").get_json()["fiches"]
        self.assertEqual(len(listed), 1)
        self.assertEqual(listed[0]["visibility"], "public")
        self.assertEqual(listed[0]["provider"], "deepseek")
        self.assertEqual(listed[0]["design"], "modern")
        self.assertEqual(listed[0]["color"], "#2563EB")
        self.assertEqual(listed[0]["usage"]["total_tokens"], 1100)
        self.assertEqual(listed[0]["usage"]["duration_ms"], 3210)

        # Valeurs invalides -> valeurs par défaut / existantes conservées
        weird = self._fiche(title="Ma fiche modifiée")
        weird["design"] = "inconnu"
        weird["color"] = "rouge"
        self.assertEqual(self.client.post("/api/fiches", json=weird).status_code, 200)
        listed = self.client.get("/api/fiches").get_json()["fiches"]
        self.assertEqual(listed[0]["design"], "modern")
        self.assertEqual(listed[0]["color"], "#2563EB")

        # Mise à jour (visibilité + contenu) par le propriétaire
        updated = self._fiche(title="Ma fiche modifiée", visibility="private")
        self.assertEqual(self.client.post("/api/fiches", json=updated).status_code, 200)
        listed = self.client.get("/api/fiches").get_json()["fiches"]
        self.assertEqual(len(listed), 1)
        self.assertEqual(listed[0]["visibility"], "private")
        self.assertEqual(listed[0]["content"]["meta"]["title"], "Ma fiche modifiée")

        # Un autre compte ne voit rien et ne peut ni voler l'id ni supprimer
        other = self.app.test_client()
        self.assertEqual(self._signup(other, "b@example.ma", "Prof B").status_code, 201)
        self.assertEqual(other.get("/api/fiches").get_json()["fiches"], [])
        conflict = other.post("/api/fiches", json=self._fiche(fiche_id="f-test1"))
        self.assertEqual(conflict.status_code, 409)
        self.assertEqual(other.delete("/api/fiches/f-test1").status_code, 404)

        # Suppression par le propriétaire
        self.assertEqual(self.client.delete("/api/fiches/f-test1").status_code, 200)
        self.assertEqual(self.client.get("/api/fiches").get_json()["fiches"], [])

    def test_account_fiches_persist_in_database(self):
        self._signup(self.client, "persist@example.ma")
        self.assertEqual(self.client.post("/api/fiches", json=self._fiche(fiche_id="f-persist")).status_code, 200)

        # Nouvelle instance Flask (comme un autre appareil) : les fiches viennent de SQLite
        app2 = create_app()
        client2 = app2.test_client()
        login = client2.post(
            "/api/auth/login", json={"email": "persist@example.ma", "password": "secret123"}
        )
        self.assertEqual(login.status_code, 200)
        fiches = client2.get("/api/fiches").get_json()["fiches"]
        self.assertEqual([f["id"] for f in fiches], ["f-persist"])
        self.assertEqual(fiches[0]["usage"]["prompt_tokens"], 500)
        self.assertEqual(fiches[0]["usage"]["cached_tokens"], 100)
        self.assertEqual(fiches[0]["design"], "modern")
        self.assertEqual(fiches[0]["color"], "#2563EB")


class SupabaseBackendTests(unittest.TestCase):
    """Tests the Supabase branch (Auth admin + PostgREST) with a fake client."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db_file = os.path.join(self.tmp.name, "never-used.sqlite")
        self.env = mock.patch.dict(
            os.environ,
            {
                "DATABASE_PATH": self.db_file,
                "SECRET_KEY": "unit-test-secret",
                "SUPABASE_URL": "https://demo.supabase.co",
                "SUPABASE_ANON_KEY": "anon-key",
                "SUPABASE_SERVICE_ROLE_KEY": "service-key",
            },
            clear=False,
        )
        self.env.start()
        self.state = {"users": {}, "passwords": {}, "by_email": {}, "fiches": {}, "next": 1}
        self.patcher = mock.patch("server.supabase_store._request", side_effect=self._fake_request)
        self.patcher.start()
        self.app = create_app()
        self.client = self.app.test_client()

    def tearDown(self):
        self.patcher.stop()
        self.env.stop()
        self.tmp.cleanup()

    def _fake_request(self, method, path, body=None, headers=None, timeout=20):
        state = self.state
        if method == "POST" and path == "/auth/v1/admin/users":
            email = body["email"].lower()
            if email in state["by_email"]:
                return 422, {"msg": "User already registered"}
            uid = "11111111-1111-1111-1111-11111111%04d" % state["next"]
            state["next"] += 1
            user = {
                "id": uid,
                "email": email,
                "user_metadata": body.get("user_metadata") or {},
                "created_at": "2026-12-21T00:00:00+00:00",
            }
            state["users"][uid] = user
            state["passwords"][uid] = body["password"]
            state["by_email"][email] = uid
            return 200, user
        if method == "POST" and path == "/rest/v1/profiles":
            return 201, None
        if method == "POST" and path.startswith("/auth/v1/token"):
            email = body["email"].lower()
            uid = state["by_email"].get(email)
            if not uid or state["passwords"].get(uid) != body["password"]:
                return 400, {"error": "invalid_grant"}
            return 200, {"access_token": "token", "user": state["users"][uid]}
        if path.startswith("/auth/v1/admin/users/"):
            uid = urllib.parse.unquote(path.rsplit("/", 1)[-1])
            user = state["users"].get(uid)
            if not user:
                return 404, {"msg": "not found"}
            if method == "GET":
                return 200, user
            if method == "PUT":
                user["user_metadata"] = body.get("user_metadata") or {}
                return 200, user
        if method == "PATCH" and path.startswith("/rest/v1/profiles"):
            return 204, None
        if path.startswith("/rest/v1/fiches"):
            parsed = urllib.parse.urlparse(path)
            query = urllib.parse.parse_qs(parsed.query)
            if method == "GET" and "user_id" in query:
                uid = query["user_id"][0].replace("eq.", "")
                rows = [r for r in state["fiches"].values() if r["user_id"] == uid]
                rows.sort(key=lambda r: r["updated_at"], reverse=True)
                return 200, rows
            if method == "GET" and "id" in query:
                fid = query["id"][0].replace("eq.", "")
                row = state["fiches"].get(fid)
                return 200, [row] if row else []
            if method == "POST":
                state["fiches"][body["id"]] = dict(body)
                return 201, [body]
            if method == "DELETE":
                fid = query["id"][0].replace("eq.", "")
                uid = query["user_id"][0].replace("eq.", "")
                row = state["fiches"].get(fid)
                if row and row["user_id"] == uid:
                    del state["fiches"][fid]
                    return 200, [row]
                return 200, []
        raise AssertionError("Unexpected Supabase call: %s %s" % (method, path))

    def test_supabase_menu_flow_and_fiches(self):
        health = self.client.get("/api/health").get_json()
        self.assertEqual(health["storage"], "supabase")

        signup = self.client.post(
            "/api/auth/signup",
            json={"name": "Prof Supa", "email": "supa@example.ma", "password": "secret123", "school": "Ecole"},
        )
        self.assertEqual(signup.status_code, 201)
        user = signup.get_json()["user"]
        self.assertTrue(user["id"].startswith("11111111"))
        self.assertEqual(user["name"], "Prof Supa")
        self.assertEqual(self.client.get("/api/auth/me").get_json()["user"]["email"], "supa@example.ma")

        # Profil
        profile = self.client.post("/api/auth/profile", json={"name": "Prof Supa 2", "school": "Lycée"})
        self.assertEqual(profile.status_code, 200)
        self.assertEqual(profile.get_json()["user"]["name"], "Prof Supa 2")
        self.assertEqual(self.client.get("/api/auth/me").get_json()["user"]["school"], "Lycée")

        # Doublon e-mail
        dup = self.client.post(
            "/api/auth/signup",
            json={"name": "Doublon", "email": "SUPA@example.ma", "password": "secret123"},
        )
        self.assertEqual(dup.status_code, 409)
        self.assertEqual(dup.get_json()["code"], "email_exists")

        # Fiche (design, couleur, usage)
        fiche = {
            "id": "f-supa1",
            "author": "Prof Supa",
            "status": "published",
            "visibility": "private",
            "provider": "deepseek",
            "design": "modern",
            "color": "#2563eb",
            "usage": {"model": "deepseek-chat", "prompt_tokens": 10, "completion_tokens": 20, "total_tokens": 30},
            "content": {"meta": {"title": "Fiche Supa", "level": "ce2", "subject": "anglais"}, "phases": []},
        }
        saved = self.client.post("/api/fiches", json=fiche)
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(saved.get_json()["fiche"]["design"], "modern")
        self.assertEqual(saved.get_json()["fiche"]["color"], "#2563EB")
        listed = self.client.get("/api/fiches").get_json()["fiches"]
        self.assertEqual([f["id"] for f in listed], ["f-supa1"])
        self.assertEqual(listed[0]["usage"]["total_tokens"], 30)

        # Déconnexion / reconnexion
        self.assertEqual(self.client.post("/api/auth/logout").status_code, 200)
        self.assertIsNone(self.client.get("/api/auth/me").get_json()["user"])
        bad = self.client.post("/api/auth/login", json={"email": "supa@example.ma", "password": "wrong"})
        self.assertEqual(bad.status_code, 401)
        self.assertEqual(bad.get_json()["code"], "invalid_credentials")
        good = self.client.post("/api/auth/login", json={"email": "supa@example.ma", "password": "secret123"})
        self.assertEqual(good.status_code, 200)

        # Isolation entre comptes
        other = self.app.test_client()
        other.post(
            "/api/auth/signup",
            json={"name": "Autre", "email": "autre@example.ma", "password": "secret123"},
        )
        self.assertEqual(other.get("/api/fiches").get_json()["fiches"], [])
        self.assertEqual(other.post("/api/fiches", json=fiche).status_code, 409)
        self.assertEqual(other.delete("/api/fiches/f-supa1").status_code, 404)

        # Suppression par le propriétaire
        self.assertEqual(self.client.delete("/api/fiches/f-supa1").status_code, 200)
        self.assertEqual(self.client.get("/api/fiches").get_json()["fiches"], [])


if __name__ == "__main__":
    unittest.main()
