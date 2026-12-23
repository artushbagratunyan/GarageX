"""Opt-in WebGL checks on the isolated browser test database."""

import base64
import json
from io import BytesIO

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import expect

from accounts.browser import FRONTEND
from garage.browser import GarageBrowserBase
from garage.test_photos import ASSETS
from vehicles.models import VehicleVariant
from vehicles.registry import M4


class StudioBrowserBase(GarageBrowserBase):
    def setUp(self):
        super().setUp()
        self.requests = []
        self.page.on("request", lambda req: self.requests.append(1) if req.url.endswith(".glb") else None)
        self.prepare_asset()
        self.register()
        self.add_m4()

    def prepare_asset(self):
        pass

    def add_m4(self):
        page = self.page
        page.get_by_role("button", name="Choose from catalog").click()
        page.get_by_role("searchbox", name="Search catalog").wait_for()
        self.check_layout("catalog-desktop")
        page.get_by_role("searchbox", name="Search catalog").fill("3D BMW")
        page.locator(".catalog-card").click()
        self.click("Save vehicle")
        self.heading("2021 BMW M4 Competition")

    def frame(self):
        page = self.page
        page.locator(".studio-canvas canvas").wait_for(timeout=45000)
        page.wait_for_timeout(1000)
        return Image.open(BytesIO(page.locator(".studio-canvas").screenshot())).convert("RGB")

    def changed(self, a, b):
        diff = ImageChops.difference(a, b)
        self.assertGreater(sum(ImageStat.Stat(diff).mean), 0.8)


class StudioBrowser(StudioBrowserBase):
    def test_viewer(self):
        page = self.page
        expect(page.get_by_role("button", name="3D view")).to_have_attribute("aria-pressed", "true")
        front = self.frame()
        self.check_layout("wave4-viewer")
        canvas = page.locator(".studio-canvas")
        rect = canvas.bounding_box()
        x, y = rect["x"] + rect["width"] / 2, rect["y"] + rect["height"] / 2
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + 165, y + 35, steps=6)
        page.mouse.up()
        turned = self.frame()
        self.changed(front, turned)
        self.click("Zoom in")
        zoomed = self.frame()
        self.changed(turned, zoomed)
        self.click("Zoom out")
        self.click("Reset camera")
        reset = self.frame()
        self.changed(zoomed, reset)
        canvas.press("ArrowRight")
        self.changed(reset, self.frame())
        expect(page.get_by_role("button", name="Auto rotate")).to_have_count(0)
        previous = self.frame()
        for view in ("front", "rear", "left", "right", "quarter"):
            page.get_by_label("Camera view").select_option(view)
            next_frame = self.frame()
            self.changed(previous, next_frame)
            previous = next_frame
        self.assertIsNone(ImageChops.difference(previous, self.frame()).getbbox())
        if page.evaluate("document.fullscreenEnabled"):
            self.click("Fullscreen")
            self.click("Exit fullscreen")
        self.click("Reset camera")
        self.click("Customize")
        self.click("Racing Red")
        red = self.frame()
        self.check_layout("wave4-red")
        self.click("Matte")
        matte = self.frame()
        self.changed(red, matte)
        self.click("Metallic")
        self.changed(matte, self.frame())
        field = page.get_by_label("HEX color")
        field.fill("#123")
        expect(page.get_by_role("button", name="Save customization")).to_be_disabled()
        field.fill("#42d3a8")
        self.changed(red, self.frame())
        self.click("Restore original paint")
        expect(field).to_have_value("#F5F5F5")
        self.click("Royal Blue")
        self.click("Cancel")
        page.get_by_text("Alpine White", exact=False).wait_for()
        self.click("Customize")
        self.click("Racing Red")
        self.click("Metallic")
        self.assertEqual(len(self.requests), 1)
        self.click("Save customization")
        page.get_by_text("Paint saved.").wait_for()
        page.reload()
        page.get_by_text("Racing Red · Metallic").wait_for()
        self.click("Customize")
        self.click("Midnight Purple")
        page.set_viewport_size({"width": 820, "height": 1050})
        self.frame()
        self.check_layout("wave4-tablet")
        page.set_viewport_size({"width": 390, "height": 844})
        canvas.scroll_into_view_if_needed()
        phone = self.frame()
        self.check_layout("wave4-mobile")
        if page.context.browser.browser_type.name == "chromium":
            self.touch_gestures(canvas, phone)
        page.route("**/customizations/", lambda route: route.fulfill(
            status=400, json={"errors": {"color": ["Test failure"]}},
            headers={"Access-Control-Allow-Origin": FRONTEND, "Access-Control-Allow-Credentials": "true"},
        ))
        self.click("Save customization")
        page.get_by_role("alert").wait_for()
        self.click("Cancel")
        page.get_by_text("Racing Red · Metallic").wait_for()
        page.unroute("**/customizations/")
        self.click("2D image")
        page.locator(".g-preview img").wait_for()
        self.click("Add a car")
        self.add_m4()
        self.click("3D view")
        self.click("Customize")
        self.click("Royal Blue")
        self.click("Save customization")
        page.get_by_text("Paint saved.").wait_for()
        page.get_by_label("Active vehicle").select_option(index=0)
        page.get_by_text("Racing Red · Metallic").wait_for()
        self.click("Logout")
        page.wait_for_url(FRONTEND + "/")
        page.goto(FRONTEND + "/login")
        self.fill("identifier", "trackday")
        self.fill("password", self.secret)
        self.click("Log In")
        page.get_by_role("link", name="My Garage").click()
        page.get_by_text("Racing Red · Metallic").wait_for()
        page.get_by_label("Active vehicle").select_option(index=1)
        page.get_by_text("Royal Blue · Glossy").wait_for()
        self.assertEqual(self.errors, [])

    def touch_gestures(self, canvas, before):
        # Exercise genuine browser touch events on the phone layout.
        cdp = self.page.context.new_cdp_session(self.page)
        cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 2})
        rect = canvas.bounding_box()
        x = rect["x"] + rect["width"] / 2
        y = rect["y"] + rect["height"] / 2

        def dispatch(kind, *offsets):
            cdp.send("Input.dispatchTouchEvent", {
                "type": "touch" + kind,
                "touchPoints": [{"x": x + dx, "y": y, "id": i} for i, dx in enumerate(offsets)],
            })

        try:
            dispatch("Start", -40)
            for offset in (-15, 0, 25, 60):
                dispatch("Move", offset)
            dispatch("End")
            turned = self.frame()
            self.changed(before, turned)
            dispatch("Start", -25, 25)
            for offset in (35, 45, 60):
                dispatch("Move", -offset, offset)
            dispatch("End")
            self.changed(turned, self.frame())
        finally:
            cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": False})
            cdp.detach()

    def test_unmapped_vehicle_never_loads_a_substitute(self):
        page = self.page
        self.click("Edit vehicle")
        page.get_by_role("combobox", name="Model", exact=True).select_option(label="M3")
        self.requests.clear()
        self.click("Save vehicle")
        page.get_by_text("3D is unavailable", exact=False).wait_for()
        expect(page.locator(".g-preview img")).to_have_attribute("src", "/catalog/bmw-m3-g80-2021-competition.webp")
        self.check_layout("catalog-reference")
        expect(page.locator(".studio-canvas")).to_have_count(0)
        for label in ("3D demo", "Customize", "Save customization"):
            expect(page.get_by_role("button", name=label)).to_have_count(0)
        self.assertFalse(self.requests)
        self.assertEqual(self.errors, [])

    def test_fallbacks(self):
        page = self.page
        # The first GLB fetch starts on entry. Test failure on a fresh navigation
        # so the successful in-flight request cannot be reused by the loader.
        page.route("**/*.glb", lambda route: route.fulfill(status=404, body=""))
        page.reload()
        failure = page.locator(".studio [role=alert]")
        expect(failure).to_contain_text("load the 3D vehicle", timeout=15000)
        page.locator(".g-preview img").wait_for()
        page.unroute("**/*.glb")
        page.route("**/*.glb", lambda route: route.fulfill(status=200, body="invalid model"))
        self.click("Retry 3D")
        expect(failure).to_contain_text("load the 3D vehicle", timeout=15000)
        page.locator(".g-preview img").wait_for()
        page.unroute("**/*.glb")
        self.click("Retry 3D")
        self.frame()
        page.locator("canvas").evaluate("node => node.dispatchEvent(new Event('webglcontextlost'))")
        page.get_by_text("graphics connection was lost", exact=False).wait_for()
        page.evaluate("""() => {
            const original = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function(kind, ...args) {
                return kind === 'webgl2' ? null : original.call(this, kind, ...args);
            };
        }""")
        self.click("Retry 3D")
        page.get_by_text("WebGL 2 is unavailable", exact=False).wait_for()
        page.locator(".g-preview img").wait_for()
        self.check_layout("wave4-fallback")
        self.click("Edit vehicle")
        page.get_by_role("combobox", name="Model", exact=True).select_option(label="M3")
        self.click("Save vehicle")
        page.get_by_text("3D is unavailable", exact=False).wait_for()
        self.assertEqual(page.locator("canvas").count(), 0)


class GltfBrowser(StudioBrowserBase):
    def seed_catalog(self):
        super().seed_catalog()
        manifest = M4 | {"path": M4["path"].replace(".glb", ".gltf"), "id": "test-m4-gltf"}
        variant = VehicleVariant.objects.get(code="bmw-m4-g82-2021-competition")
        variant.asset_config = manifest
        variant.full_clean()
        variant.save(update_fields=["asset_config"])

    def prepare_asset(self):
        # Repackage our licensed binary as JSON glTF for this isolated request only.
        data = (ASSETS / M4["path"].lstrip("/")).read_bytes()
        end = 20 + int.from_bytes(data[12:16], "little")
        document = json.loads(data[20:end])
        document["buffers"][0]["uri"] = (
            "data:application/octet-stream;base64," + base64.b64encode(data[end + 8:]).decode()
        )
        self.page.route("**/*.gltf", lambda route: route.fulfill(
            content_type="model/gltf+json", body=json.dumps(document),
        ))

    def test_custom_manifest_gltf(self):
        page = self.page
        self.frame()
        self.click("Customize")
        self.click("Racing Red")
        self.click("Save customization")
        self.page.get_by_text("Paint saved.").wait_for()
        self.assertFalse(self.requests)
        self.assertEqual(self.errors, [])
