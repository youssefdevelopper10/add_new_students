import re
import unittest
import uuid

from app import create_app
from app.db import get_db


def _unique_email(prefix="teacher"):
    return f"{prefix}-{uuid.uuid4().hex[:10]}@example.com"


def _delete_users(app, emails):
    with app.app_context():
        client = get_db()
        for email in emails:
            rows, _ = client.request(
                "GET",
                "oustadi_users",
                params={"select": "id", "email": f"eq.{email}"},
            )
            for row in rows or []:
                uid = row["id"]
                client.request(
                    "DELETE",
                    "oustadi_generations",
                    params={"user_id": f"eq.{uid}"},
                    prefer="return=minimal",
                )
                client.request(
                    "DELETE",
                    "oustadi_users",
                    params={"id": f"eq.{uid}"},
                    prefer="return=minimal",
                )


class OustadiSmokeTest(unittest.TestCase):
    def setUp(self):
        self.app = create_app(
            {
                "TESTING": True,
                "SEED": False,
                "DISABLE_CSRF": True,
                "SECRET_KEY": "test-secret",
            }
        )
        self.client = self.app.test_client()
        self.emails = []
        self.email = ""

    def tearDown(self):
        _delete_users(self.app, self.emails)

    def signup(self, email=None):
        email = email or _unique_email()
        self.email = email
        self.emails.append(email)
        return self.client.post(
            "/auth/signup",
            data={
                "name": "Test Teacher",
                "email": email,
                "password": "secret123",
                "school": "Test School",
            },
            follow_redirects=True,
        )

    def create_sheet(self):
        self.signup()
        response = self.client.post(
            "/generate",
            data={
                "level": "ce2",
                "subject": "arabe",
                "unit": "الوحدة 1",
                "title": "الجملة الفعلية",
                "duration": "45",
                "language": "ar",
                "notes": "",
            },
        )
        self.assertEqual(response.status_code, 302)
        match = re.search(r"/sheets/(\d+)/edit", response.headers.get("Location", ""))
        self.assertIsNotNone(match)
        sheet_id = int(match.group(1))
        page = self.client.get(f"/sheets/{sheet_id}/edit")
        return page, sheet_id

    def test_pages_load(self):
        for path in ("/", "/library", "/auth/login", "/auth/signup"):
            response = self.client.get(path)
            self.assertEqual(response.status_code, 200, path)

    def test_language_switch(self):
        response = self.client.get("/lang/fr", follow_redirects=True)
        self.assertEqual(response.status_code, 200)
        self.assertIn("Oustadi", response.get_data(as_text=True))

    def test_signup_login_logout(self):
        response = self.signup()
        self.assertEqual(response.status_code, 200)
        self.assertIn("Test Teacher", response.get_data(as_text=True))

        response = self.client.post("/auth/logout", follow_redirects=True)
        self.assertEqual(response.status_code, 200)

        response = self.client.post(
            "/auth/login",
            data={"email": self.email, "password": "secret123"},
            follow_redirects=True,
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("Test Teacher", response.get_data(as_text=True))

    def test_generate_edit_and_export(self):
        response, sheet_id = self.create_sheet()
        self.assertEqual(response.status_code, 200)
        body = response.get_data(as_text=True)
        self.assertIn("الجملة الفعلية", body)

        response = self.client.get(f"/sheets/{sheet_id}/edit")
        self.assertEqual(response.status_code, 200)

        response = self.client.post(
            f"/sheets/{sheet_id}/edit",
            data={
                "level": "ce2",
                "subject": "arabe",
                "unit": "الوحدة 1",
                "title": "الجملة الفعلية",
                "duration": "45",
                "language": "ar",
                "date": "2026-01-01",
                "competence": "كفاية",
                "objectifs": "هدف أول\nهدف ثان",
                "prerequis": "مكتسبات",
                "materiel": "وسائل",
                "p0_t": "الانطلاق",
                "p0_d": "15",
                "p0_s0_n": "خطوة",
                "p0_s0_p": "نشاط الأستاذ",
                "p0_s0_e": "نشاط المتعلم",
                "evaluation": "تقويم",
                "remediation": "دعم",
                "prolongement": "تمديد",
                "notes": "",
            },
            follow_redirects=True,
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("هدف ثان", response.get_data(as_text=True))

        response = self.client.post(f"/sheets/{sheet_id}/publish", follow_redirects=True)
        self.assertEqual(response.status_code, 200)

        response = self.client.get("/library")
        self.assertEqual(response.status_code, 200)
        self.assertIn("الجملة الفعلية", response.get_data(as_text=True))

        response = self.client.get(f"/sheets/{sheet_id}/print")
        self.assertEqual(response.status_code, 200)

        response = self.client.get(f"/sheets/{sheet_id}/word")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data[:2], b"PK")
        self.assertIn("wordprocessingml", response.mimetype)

    def test_public_library_for_guests(self):
        _, sheet_id = self.create_sheet()
        self.client.post(f"/sheets/{sheet_id}/publish")
        self.client.post("/auth/logout")

        response = self.client.get("/library")
        self.assertEqual(response.status_code, 200)
        response = self.client.get(f"/sheets/{sheet_id}")
        self.assertEqual(response.status_code, 200)

    def test_private_sheet_hidden(self):
        _, sheet_id = self.create_sheet()
        self.client.post("/auth/logout")
        response = self.client.get(f"/sheets/{sheet_id}")
        self.assertEqual(response.status_code, 403)

    def test_validation_rejects_short_title(self):
        self.signup()
        response = self.client.post(
            "/generate",
            data={
                "level": "ce2",
                "subject": "arabe",
                "title": "ab",
                "duration": "45",
                "language": "ar",
            },
        )
        self.assertEqual(response.status_code, 400)


class ContentEngineTest(unittest.TestCase):
    def test_templates_cover_all_subjects_and_languages(self):
        from app.generate.engine import build_content

        for level in ("cp", "cm2"):
            for subject in (
                "arabe",
                "francais",
                "maths",
                "sciences",
                "islamique",
                "social",
                "art",
                "sport",
            ):
                for language in ("ar", "fr", "en"):
                    content = build_content(
                        {
                            "level": level,
                            "subject": subject,
                            "unit": "U",
                            "title": "Lesson",
                            "duration": 45,
                            "language": language,
                        }
                    )
                    self.assertEqual(len(content["phases"]), 3)
                    self.assertTrue(content["objectifs"])
                    total = sum(phase["duree"] for phase in content["phases"])
                    self.assertEqual(total, 45)

    def test_translations_share_keys(self):
        from app.i18n import DICTS

        base = set(DICTS["ar"])
        self.assertEqual(base, set(DICTS["fr"]))
        self.assertEqual(base, set(DICTS["en"]))

    def test_docx_package_is_valid(self):
        import io
        import zipfile
        from xml.etree import ElementTree

        from app.export.docx_writer import build_docx
        from app.generate.engine import build_content

        content = build_content(
            {
                "level": "cm2",
                "subject": "sciences",
                "unit": "Unité 1",
                "title": "Le cycle de l'eau",
                "duration": 50,
                "language": "fr",
            }
        )
        sheet = {
            "id": 1,
            "author_name": "Teacher",
            "content": content,
        }
        data = build_docx(sheet)
        self.assertEqual(data[:2], b"PK")

        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            names = set(archive.namelist())
            for name in (
                "[Content_Types].xml",
                "_rels/.rels",
                "word/document.xml",
                "word/styles.xml",
                "word/_rels/document.xml.rels",
                "docProps/core.xml",
                "docProps/app.xml",
            ):
                self.assertIn(name, names)
            for name in names:
                if name.endswith(".xml") or name.endswith(".rels"):
                    ElementTree.fromstring(archive.read(name))
            document = archive.read("word/document.xml").decode("utf-8")
        self.assertIn("Le cycle de l", document)

    def test_arabic_docx_is_rtl(self):
        import io
        import zipfile

        from app.export.docx_writer import build_docx
        from app.generate.engine import build_content

        content = build_content(
            {
                "level": "cp",
                "subject": "arabe",
                "unit": "الوحدة 1",
                "title": "الجملة",
                "duration": 30,
                "language": "ar",
            }
        )
        data = build_docx({"id": 1, "author_name": "أستاذ", "content": content})
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            document = archive.read("word/document.xml").decode("utf-8")
        self.assertIn("<w:bidi/>", document)
        self.assertIn("الجملة", document)


class CsrfTest(unittest.TestCase):
    def setUp(self):
        self.app = create_app(
            {
                "TESTING": True,
                "SEED": False,
                "DISABLE_CSRF": False,
                "SECRET_KEY": "test-secret",
            }
        )
        self.client = self.app.test_client()
        self.emails = []

    def tearDown(self):
        _delete_users(self.app, self.emails)

    def test_post_without_token_is_rejected(self):
        response = self.client.post(
            "/auth/signup",
            data={
                "name": "No Token",
                "email": _unique_email("nocsrf"),
                "password": "secret123",
            },
        )
        self.assertEqual(response.status_code, 400)

    def test_post_with_token_is_accepted(self):
        page = self.client.get("/auth/signup").get_data(as_text=True)
        match = re.search(r'name="csrf_token" value="([^"]+)"', page)
        self.assertIsNotNone(match)
        token = match.group(1)
        email = _unique_email("csrf")
        self.emails.append(email)

        response = self.client.post(
            "/auth/signup",
            data={
                "name": "With Token",
                "email": email,
                "password": "secret123",
                "csrf_token": token,
            },
            follow_redirects=True,
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("With Token", response.get_data(as_text=True))


if __name__ == "__main__":
    unittest.main()
