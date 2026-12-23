"""Run explicitly against a built frontend, using only the Django test database."""

import os
import secrets
from pathlib import Path

from django.core import mail
from django.core.cache import cache
from django.test import LiveServerTestCase, override_settings
from playwright.sync_api import Error as BrowserError, sync_playwright

FRONTEND = "http://127.0.0.1:" + str(int(os.environ.get("GARAGEX_FRONTEND_PORT", "3000")))


@override_settings(
    STATIC_URL="/static/",
    MEDIA_URL="/media/",
    FRONTEND_URL=FRONTEND,
    CSRF_TRUSTED_ORIGINS=[FRONTEND],
    CORS_ALLOWED_ORIGINS=[FRONTEND],
    SESSION_COOKIE_SECURE=False,
    CSRF_COOKIE_SECURE=False,
)
class BrowserBase(LiveServerTestCase):
    host = "127.0.0.1"
    port = int(os.environ.get("GARAGEX_TEST_PORT", "8000"))

    def setUp(self):
        super().setUp()
        cache.clear()
        runner = self.enterContext(sync_playwright())
        if os.environ.get("GARAGEX_BROWSER") == "firefox":
            browser = runner.firefox.launch(headless=True)
        else:
            browser = runner.chromium.launch(channel="chrome", headless=True)
        self.addCleanup(browser.close)
        self.page = browser.new_page(viewport={"width": 1440, "height": 960})
        # Allow time for the CSRF request and password validation on slower machines.
        self.page.set_default_timeout(30000)
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(error.name))

    def snapshot(self, name):
        if os.environ.get("GARAGEX_SCREENSHOTS") == "1":
            target = Path(__file__).resolve().parents[2] / ".local" / f"auth-{name}.png"
            self.page.screenshot(path=target, full_page=True)

    def fill(self, name, value):
        try:
            self.page.locator(f'input[name="{name}"]').fill(value)
        except BrowserError:
            raise AssertionError(f"Unable to populate {name}") from None

    def click(self, name):
        self.page.get_by_role("button", name=name, exact=True).click()


class BrowserTests(BrowserBase):
    def test_account_lifecycle(self):
        page = self.page
        original, changed, reset = (secrets.token_urlsafe(24) for _ in range(3))
        email = "driver@example.com"
        page.goto(FRONTEND + "/profile")
        page.wait_for_url(FRONTEND + "/login")
        # Use locator waits instead of assertion snapshots that can include form values.
        page.get_by_label("Email or username").wait_for()
        self.snapshot("login")
        page.get_by_role("link", name="Sign Up").click()
        self.click("Sign Up")
        page.locator('input[aria-invalid="true"]').nth(5).wait_for()
        for field, value in {
            "first_name": "Alex", "last_name": "Lane", "username": "roadster",
            "email": email, "password": original, "confirm_password": original,
        }.items():
            self.fill(field, value)
        self.click("Show password")
        page.locator('input[name="password"][type="text"]').wait_for()
        self.click("Hide password")
        self.click("Sign Up")
        page.get_by_role("heading", name="Add your first car").wait_for()
        page.get_by_role("link", name="Skip for now").click()
        page.wait_for_url(FRONTEND + "/profile")
        page.get_by_text(email, exact=True).wait_for()
        page.reload()
        page.get_by_text("roadster", exact=True).wait_for()
        cookies = {item["name"]: item for item in page.context.cookies()}
        for name in ("sessionid", "csrftoken"):
            self.assertTrue(cookies[name]["httpOnly"])
        self.assertEqual(page.evaluate("localStorage.length"), 0)
        self.fill("first_name", "Jamie")
        self.click("Save changes")
        page.get_by_text("Profile saved.").wait_for()
        page.reload()
        page.get_by_role("heading", name="Jamie Lane").wait_for()
        self.snapshot("profile")
        self.fill("current_password", original)
        self.fill("new_password", changed)
        self.fill("confirm_password", changed)
        self.click("Update password")
        page.get_by_text("Password updated.").wait_for()
        page.get_by_label("GarageX home").click()
        page.get_by_text("API online").wait_for()
        page.get_by_role("link", name="roadster Profile").wait_for()
        self.snapshot("home")
        self.click("Logout")
        page.get_by_role("link", name="Log In").click()
        self.fill("identifier", email.upper())
        self.fill("password", original)
        self.click("Log In")
        page.get_by_text("Invalid username, email or password.").wait_for()
        self.fill("password", changed)
        self.click("Log In")
        page.get_by_text(email, exact=True).wait_for()
        page.context.clear_cookies()
        page.evaluate("window.dispatchEvent(new Event('focus'))")
        page.get_by_text("Your session ended.", exact=False).wait_for()
        page.get_by_role("link", name="Forgot password?").click()
        self.fill("email", email)
        self.click("Send reset link")
        page.get_by_role("heading", name="Check your email").wait_for()
        for _ in range(50):
            if mail.outbox:
                break
            page.wait_for_timeout(100)
        self.assertEqual(len(mail.outbox), 1)
        link = mail.outbox[0].body.splitlines()[2]
        try:
            page.goto(link)
        except BrowserError:
            raise AssertionError("Could not navigate to the reset form") from None
        self.fill("new_password", reset)
        self.assertTrue(page.url == FRONTEND + "/reset-password")
        self.fill("confirm_password", reset)
        self.click("Reset password")
        page.get_by_role("heading", name="Password reset").wait_for()
        page.get_by_role("link", name="Back to login").click()
        self.fill("identifier", "roadster")
        self.fill("password", reset)
        self.click("Log In")
        page.get_by_text(email, exact=True).wait_for()
        self.assertEqual(self.errors, [])

    def test_layouts_and_preview_navigation(self):
        page = self.page
        for width in (1440, 900, 390, 320):
            page.set_viewport_size({"width": width, "height": 900})
            page.goto(FRONTEND)
            page.get_by_text("API online").wait_for()
            if width < 1161:
                self.click("Open navigation")
            self.click("Studio")
            page.get_by_role("dialog", name="Customization Studio").wait_for()
            page.keyboard.press("Escape")
            if width < 1161:
                self.click("Open navigation")
            page.get_by_role("link", name="Sign Up").click()
            page.get_by_label("First name").wait_for()
            page.evaluate("document.fonts.ready")
            page.wait_for_timeout(350)
            self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
            self.snapshot(f"register-{width}")
        self.assertEqual(self.errors, [])
