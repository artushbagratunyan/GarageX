import secrets
from contextlib import redirect_stdout
from datetime import datetime, timedelta
from io import StringIO
from unittest.mock import patch
from urllib.parse import parse_qsl

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core import mail
from django.core.cache import cache
from django.db import IntegrityError, connection, transaction
from django.db.migrations.executor import MigrationExecutor
from django.test import override_settings
from rest_framework.test import APIClient, APITestCase, APITransactionTestCase

from accounts.models import User
from accounts.recovery import delivery

ROOT = "/api/auth/"
PROFILE = {"first_name", "last_name", "username", "email", "date_joined"}


class EmailMigrationTests(APITransactionTestCase):
    def test_conflicts_stop_upgrade_without_rewriting_legacy_accounts(self):
        # Django's isolated test database starts at the current schema.
        previous = [("accounts", "0001_initial")]
        current = [("accounts", "0002_unique_email_ci")]
        executor = MigrationExecutor(connection)
        executor.migrate(previous)
        legacy = executor.loader.project_state(previous).apps.get_model("accounts", "User")
        try:
            legacy.objects.create(username="first", email="Old@example.com")
            legacy.objects.create(username="second", email=" old@example.com ")
            legacy.objects.create(username="blank1", email="")
            legacy.objects.create(username="blank2", email="")
            before = list(legacy.objects.order_by("pk").values_list("pk", "email"))
            with self.assertRaisesRegex(RuntimeError, "Conflicting email addresses"):
                MigrationExecutor(connection).migrate(current)
            self.assertEqual(before, list(legacy.objects.order_by("pk").values_list("pk", "email")))
        finally:
            # Simulate resolving the conflicting address, then restore the test schema.
            legacy.objects.filter(username="second").update(email="other@example.com")
            MigrationExecutor(connection).migrate(current)
        self.assertEqual(User.objects.count(), 4)
        self.assertEqual(User.objects.filter(email="").count(), 2)


class AuthRequests:
    def setUp(self):
        super().setUp()
        cache.clear()
        self.client = APIClient(enforce_csrf_checks=True)
        self.password = secrets.token_urlsafe(28)
        self.fields = {
            "first_name": "Alex", "last_name": "Lane",
            "username": "alex.lane", "email": "Alex.Lane@example.com",
        }

    def create_user(self, **extra):
        return User.objects.create_user(**(self.fields | extra), password=self.password)

    def write(self, route, data=None, method="post", **headers):
        token = self.client.get(ROOT + "csrf/").json()["csrfToken"]
        return getattr(self.client, method)(
            ROOT + route + "/", data or {}, format="json", HTTP_X_CSRFTOKEN=token, **headers,
        )

    def register(self, **extra):
        return self.write("register", {
            **self.fields, "password": self.password, "confirm_password": self.password, **extra
        })


class AccountTests(AuthRequests, APITestCase):
    def test_registration_starts_private_session_and_hashes_password(self):
        result = self.register()
        self.assertEqual(result.status_code, 201)
        self.assertEqual(set(result.json()), PROFILE)
        self.assertTrue(User.objects.get().check_password(self.password))
        self.assertTrue(result.cookies[settings.SESSION_COOKIE_NAME]["httponly"])
        me = self.client.get(ROOT + "me/")
        self.assertEqual(me.json(), result.json())
        self.assertIn("no-store", me["Cache-Control"])

    def test_duplicate_email_and_username(self):
        self.create_user()
        result = self.register(email=self.fields["email"].swapcase())
        self.assertEqual(result.status_code, 400)
        self.assertEqual(set(result.json()["errors"]), {"email", "username"})
        self.assertEqual(User.objects.count(), 1)

    def test_database_uniqueness_and_legacy_blanks(self):
        self.create_user()
        with self.assertRaises(IntegrityError), transaction.atomic():
            User.objects.create(username="other", email=" ALEX.LANE@example.com ")
        for username in ("older", "oldest"):
            User.objects.create(username=username, email="")
        self.assertEqual(User.objects.count(), 3)

    def test_invalid_registration_and_weak_passwords(self):
        invalid = self.register(first_name=" ", last_name="", username="bad @", email="bad")
        self.assertEqual(invalid.status_code, 400)
        self.assertEqual(set(invalid.json()["errors"]), set(self.fields))
        mismatch = self.register(confirm_password="different")
        self.assertIn("confirm_password", mismatch.json()["errors"])
        for password in ("123", "password", self.fields["username"]):
            result = self.register(password=password, confirm_password=password)
            self.assertIn("password", result.json()["errors"])
        self.assertFalse(User.objects.exists())

    def test_login_by_username_or_email_session_and_logout(self):
        self.create_user()
        for identifier in (self.fields["username"], self.fields["email"].swapcase()):
            result = self.write("login", {"identifier": identifier, "password": self.password})
            self.assertEqual(result.status_code, 200)
            self.assertEqual(set(result.json()), PROFILE)
            self.assertEqual(self.client.get(ROOT + "me/").json(), result.json())
            self.assertEqual(self.write("logout").status_code, 204)
            self.assertEqual(self.client.get(ROOT + "me/").status_code, 401)

    def test_bad_credentials_and_inactive_accounts(self):
        user = self.create_user()

        def attempt(identifier, password):
            result = self.write("login", {"identifier": identifier, "password": password})
            self.assertEqual(result.status_code, 400)
            return result.json()

        failure = attempt(user.username, "wrong")
        self.assertEqual(attempt("missing", "wrong"), failure)
        user.is_active = False
        user.save()
        self.assertEqual(attempt(user.email, self.password), failure)
        self.assertEqual(self.client.get(ROOT + "me/").status_code, 401)

    def test_all_writes_require_csrf_even_before_authentication(self):
        for route in ("register", "login", "forgot-password", "reset-password",
                      "logout", "change-password", "me"):
            method = self.client.patch if route == "me" else self.client.post
            with self.subTest(route=route):
                result = method(ROOT + route + "/", {}, format="json")
                self.assertEqual(result.status_code, 403)
                self.assertIn("errors", result.json())
        old = self.client.get(ROOT + "csrf/").json()["csrfToken"]
        self.assertEqual(self.register().status_code, 201)
        self.assertEqual(self.client.post(ROOT + "logout/", HTTP_X_CSRFTOKEN=old).status_code, 403)
        self.assertEqual(self.client.patch(ROOT + "me/", {}, format="json").status_code, 403)

    @override_settings(CORS_ALLOWED_ORIGINS=["http://localhost:3000"],
                       CSRF_TRUSTED_ORIGINS=["http://localhost:3000"])
    def test_cross_origin_credentials_and_csrf_origin(self):
        origin = "http://localhost:3000"
        preflight = self.client.options(
            ROOT + "login/", HTTP_ORIGIN=origin, HTTP_ACCESS_CONTROL_REQUEST_METHOD="POST",
            HTTP_ACCESS_CONTROL_REQUEST_HEADERS="x-csrftoken,content-type",
        )
        self.assertEqual(preflight["Access-Control-Allow-Origin"], origin)
        self.assertEqual(preflight["Access-Control-Allow-Credentials"], "true")
        self.assertIn("x-csrftoken", preflight["Access-Control-Allow-Headers"])
        result = self.write("login", HTTP_ORIGIN="https://invalid.example")
        self.assertEqual(result.status_code, 403)
        self.assertNotIn("Access-Control-Allow-Origin", result)

    def test_unauthenticated_profile_and_password_access(self):
        self.assertEqual(self.client.get(ROOT + "me/").status_code, 401)
        self.assertEqual(self.write("me", {"first_name": "Alex"}, "patch").status_code, 401)
        self.assertEqual(self.write("change-password").status_code, 401)
        self.assertEqual(self.write("logout").status_code, 401)

    def test_edit_only_current_users_names(self):
        self.register()
        other = self.create_user(email="other@example.com", username="other")
        bad = self.write("me", {"id": other.pk, "first_name": "New", "is_staff": True,
                                "email": other.email, "username": other.username}, "patch")
        self.assertEqual(bad.status_code, 400)
        self.assertEqual(self.write("me", {"first_name": " "}, "patch").status_code, 400)
        self.assertEqual(self.write("me", {}, "patch").status_code, 400)
        result = self.write("me", {"first_name": "Jamie"}, "patch")
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json()["first_name"], "Jamie")
        self.assertEqual(result.json()["last_name"], self.fields["last_name"])
        other.refresh_from_db()
        self.assertEqual(other.first_name, self.fields["first_name"])

    def test_change_password_preserves_only_current_session(self):
        self.register()
        other = APIClient()
        other.force_login(User.objects.get())
        new = secrets.token_urlsafe(28)
        data = {"current_password": self.password, "new_password": new, "confirm_password": new}
        wrong = self.write("change-password", data | {"current_password": "wrong"})
        self.assertIn("current_password", wrong.json()["errors"])
        weak = self.write("change-password", data | {"new_password": "1", "confirm_password": "1"})
        self.assertIn("new_password", weak.json()["errors"])
        self.assertEqual(self.write("change-password", data).status_code, 200)
        self.assertTrue(User.objects.get().check_password(new))
        self.assertEqual(self.client.get(ROOT + "me/").status_code, 200)
        self.assertEqual(other.get(ROOT + "me/").status_code, 401)

    def test_login_throttled(self):
        for _ in range(15):
            self.assertEqual(self.write("login").status_code, 400)
        result = self.write("login", HTTP_X_FORWARDED_FOR="192.0.2.42")
        self.assertEqual(result.status_code, 429)
        self.assertIn("Retry-After", result)
        self.assertIn("errors", result.json())


class RecoveryTests(AuthRequests, APITransactionTestCase):
    def forgot(self, email):
        # Wait for the real delivery worker before inspecting Django's test outbox.
        futures = []
        submit = delivery.submit

        def record(*args):
            futures.append(submit(*args))
            return futures[-1]

        with patch.object(delivery, "submit", record):
            result = self.write("forgot-password", {"email": email})
        for future in futures:
            future.result(timeout=10)
        return result

    def test_recovery_disclosure_and_address_throttling(self):
        user = self.create_user()
        unknown = self.forgot("unknown@example.com")
        self.assertEqual(len(mail.outbox), 0)
        known = self.forgot(user.email)
        self.assertEqual(known.status_code, 200)
        self.assertEqual(known.json(), unknown.json())
        self.assertEqual(len(mail.outbox), 1)
        user.is_active = False
        user.save()
        self.assertEqual(self.forgot(user.email).json(), known.json())
        self.assertEqual(len(mail.outbox), 1)
        self.forgot(user.email)
        self.assertEqual(self.forgot(user.email.swapcase()).status_code, 429)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.console.EmailBackend")
    def test_local_console_mail_contains_link_only_in_delivery(self):
        user = self.create_user()
        with redirect_stdout(StringIO()) as console:
            result = self.forgot(user.email)
        self.assertTrue("/reset-password#uid=" in console.getvalue())
        self.assertFalse(self.password in console.getvalue())
        self.assertNotIn("token", result.content.decode())

    def test_reset_link_is_single_use_and_expires(self):
        self.register()
        user = User.objects.get()
        self.forgot(user.email.swapcase())
        self.assertEqual(mail.outbox[0].to, [user.email])
        link = mail.outbox[0].body.splitlines()[2]
        self.assertTrue(link.startswith(settings.FRONTEND_URL + "/reset-password#"))
        new = secrets.token_urlsafe(28)
        data = dict(parse_qsl(link.split("#")[1])) | {"new_password": new, "confirm_password": new}
        old_time = datetime.now() - timedelta(seconds=settings.PASSWORD_RESET_TIMEOUT + 60)
        with patch.object(default_token_generator, "_now", return_value=old_time):
            expired = default_token_generator.make_token(user)
        for invalid in ({"uid": "bad"}, {"token": "wrong"}, {"token": expired}):
            result = self.write("reset-password", data | invalid)
            self.assertEqual(result.status_code, 400)
            self.assertIn("token", result.json()["errors"])
        weak = self.write("reset-password", data | {"new_password": "1", "confirm_password": "1"})
        self.assertIn("new_password", weak.json()["errors"])
        mismatch = self.write("reset-password", data | {"confirm_password": "different"})
        self.assertIn("confirm_password", mismatch.json()["errors"])
        self.assertEqual(self.write("reset-password", data).status_code, 200)
        self.assertEqual(self.write("reset-password", data).status_code, 400)
        self.assertEqual(self.client.get(ROOT + "me/").status_code, 401)
        user.refresh_from_db()
        self.assertTrue(user.check_password(new))
