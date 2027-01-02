"""Explicit live browser checks. Use only the test database and credited fixtures."""

import os
import secrets
from pathlib import Path
from unittest import skipUnless

from django.core.management import call_command
from playwright.sync_api import expect

from accounts.browser import BrowserBase, FRONTEND

from . import segmentation
from .test_photos import ASSETS, pair


class GarageBrowserBase(BrowserBase):
    def seed_catalog(self):
        call_command("import_catalog")

    def setUp(self):
        self.seed_catalog()
        super().setUp()
        self.page.set_default_timeout(60000)
        self.secret = secrets.token_urlsafe(24)

    def register(self):
        page = self.page
        page.goto(FRONTEND + "/register")
        for field, value in {
            "first_name": "Test", "last_name": "Driver", "username": "trackday",
            "email": "garage@example.com", "password": self.secret, "confirm_password": self.secret,
        }.items():
            self.fill(field, value)
        self.click("Sign Up")
        page.get_by_role("heading", name="Add your first car").wait_for()

    def check_layout(self, name):
        page = self.page
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(500)
        self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), page.viewport_size["width"])
        if os.environ.get("GARAGEX_GARAGE_SCREENSHOTS") == "1":
            path = Path(__file__).resolve().parents[2] / ".local" / f"garage-{name}.png"
            page.screenshot(path=path, full_page=True)

    def heading(self, title):
        self.page.get_by_role("heading", name=title, exact=True).wait_for()


class GarageBrowser(GarageBrowserBase):
    def test_onboarding_catalog_switch_reload_and_delete(self):
        page = self.page
        page.goto(FRONTEND + "/garage")
        page.wait_for_url(FRONTEND + "/login")
        self.register()
        self.check_layout("welcome")
        page.set_viewport_size({"width": 390, "height": 844})
        self.check_layout("phone")
        page.get_by_role("button", name="Choose from catalog").click()
        make = page.get_by_role("combobox", name="Brand", exact=True)
        search = page.get_by_role("searchbox", name="Search catalog")
        search.fill("missing variant")
        page.get_by_text("No matching vehicles.").wait_for()
        self.click("Clear search")
        for term, make_prefix in (("por", "Porsche"), ("bm", "BMW"), ("mer", "Mercedes-Benz"),
                                  ("e39", "BMW"), ("w211", "Mercedes-Benz")):
            search.fill(term)
            expect(page.locator(".catalog-card").first).to_contain_text(make_prefix)
        for term, count in (("fk8", 3), ("gr86", 2), ("brz", 2)):
            search.fill(term)
            expect(page.locator(".catalog-card")).to_have_count(1)
            selector = page.locator(".catalog-group select")
            expect(selector.locator("option")).to_have_count(count)
            selector.select_option(index=1)
            self.assertEqual(selector.evaluate("s=>s.selectedIndex"), 1)
        for term, expected in (("Li Xiang", "L7"), ("Li Auto", "L7"), ("Golf 4", "2001"),
                               ("Golf 8", "2021"), ("Avante", "Elantra")):
            search.fill(term)
            expect(page.locator(".catalog-card")).to_have_count(1)
            expect(page.locator(".catalog-card")).to_contain_text(expected)
        search.fill("civic 2018 306")
        self.check_layout("catalog-search")
        page.locator(".catalog-card").click()
        self.assertEqual(make.input_value(), "vHonda")
        engine = page.get_by_role("combobox", name="Engine", exact=True)
        self.assertIn("306", engine.input_value())
        page.get_by_role("combobox", name="Year", exact=True).select_option(label="2019")
        self.assertIn("320", engine.input_value())
        transmission = page.get_by_role("combobox", name="Transmission", exact=True)
        make.select_option(label="Subaru")
        transmission.select_option(label="6-speed manual")
        page.get_by_alt_text("2022 Subaru BRZ").wait_for()
        make.select_option(label="Toyota")
        page.get_by_role("combobox", name="Model", exact=True).select_option(label="GR86")
        self.assertEqual(transmission.input_value(), "")
        transmission.select_option(label="6-speed automatic")
        page.get_by_alt_text("2022 Toyota GR86").wait_for()
        self.check_layout("catalog")
        self.fill("odometer_km", "0")
        self.click("Save vehicle")
        self.heading("2022 Toyota GR86")
        self.click("Edit vehicle")
        self.fill("color", "Red")
        self.click("Save vehicle")
        page.get_by_text("Red", exact=True).wait_for()
        self.click("Add a car")
        page.get_by_role("button", name="Choose from catalog").click()
        make.select_option(label="Subaru")
        transmission.select_option(label="6-speed manual")
        self.click("Save vehicle")
        self.heading("2022 Subaru BRZ")
        page.get_by_label("Active vehicle").select_option(index=0)
        self.heading("2022 Toyota GR86")
        page.reload()
        self.heading("2022 Toyota GR86")
        self.click("Logout")
        page.wait_for_url(FRONTEND + "/")
        page.goto(FRONTEND + "/login")
        self.fill("identifier", "trackday")
        self.fill("password", self.secret)
        self.click("Log In")
        page.get_by_role("link", name="My Garage").click()
        self.heading("2022 Toyota GR86")
        self.check_layout("switcher")
        for title in ("2022 Subaru BRZ", "Add your first car"):
            self.click("Delete")
            self.click("Delete vehicle")
            self.heading(title)
        self.assertEqual(self.errors, [])

    @skipUnless(segmentation.MODEL.is_file(), "Install the local vehicle model")
    def test_upload_retry_brush_and_reprocess(self):
        page = self.page
        self.register()
        page.get_by_role("button", name="Upload your car").click()
        field = page.locator('input[type="file"]')
        field.set_input_files(ASSETS / "images/maintenance.webp")
        page.get_by_text("No car detected.", exact=False).wait_for()
        self.click("Select manually")
        canvas = page.locator("canvas")
        canvas.wait_for()
        expect(page.get_by_role("button", name="Confirm cutout")).to_be_enabled(timeout=30000)
        canvas.focus()
        page.keyboard.press("ArrowLeft")
        page.keyboard.press("Space")
        self.click("Undo")
        self.click("Retry processing")
        page.get_by_text("No car detected.", exact=False).wait_for()
        field.set_input_files({"name": "pair.png", "mimeType": "image/png", "buffer": pair()})
        page.get_by_text("Choose one car to keep.").wait_for()
        page.get_by_role("button", name="Car 2").click()
        expect(page.get_by_role("button", name="Confirm cutout")).to_be_enabled(timeout=30000)
        self.check_layout("selection")
        self.click("Erase")
        canvas.click()
        self.click("Undo")
        self.click("Restore")
        canvas.click()
        self.click("Undo")
        field.set_input_files(ASSETS / "catalog/gr86.webp")
        page.get_by_text("Check the outline before confirming.").wait_for()
        self.click("Confirm cutout")
        self.fill("make", "Toyota")
        self.fill("model", "GR86")
        self.fill("year", "2022")
        self.click("Save vehicle")
        self.heading("2022 Toyota GR86")
        page.reload()
        self.heading("2022 Toyota GR86")
        page.wait_for_function("document.querySelector('.g-finished img')?.naturalWidth > 0")
        self.check_layout("cutout")
        page.set_viewport_size({"width": 360, "height": 800})
        self.check_layout("cutout-phone")
        self.click("Edit vehicle")
        self.click("Reprocess original")
        page.get_by_text("Check the outline before confirming.").wait_for()
        self.check_layout("editor-phone")
        self.click("Confirm cutout")
        self.click("Save vehicle")
        self.heading("2022 Toyota GR86")
        self.click("Delete")
        self.click("Delete vehicle")
        self.heading("Add your first car")
        self.assertEqual(self.errors, [])
