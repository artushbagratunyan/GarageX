"""Opt-in browser checks against synthetic driver records and the shipped M4."""
import base64
import os
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import expect

from accounts.browser import FRONTEND
from customization.browser import StudioBrowserBase


class PlateBrowser(StudioBrowserBase):
    def prepare_asset(self):
        # Set this before navigation so OrbitControls starts without damping.
        # A fixed delay cannot guarantee the same orbit on software WebGL.
        self.page.emulate_media(reduced_motion="reduce")

    def test_confirmed_plate(self):
        page = self.page
        self.frame()
        self.click("Edit vehicle")
        self.click("AM")
        field = page.locator("input[name=plate_text]")
        self.check_layout("45-plate-empty")
        field.focus()
        page.keyboard.insert_text("35aa555")
        expect(field).to_have_value("35 AA 555")
        field.press("Backspace")
        expect(field).to_have_value("35 AA 55")
        field.press("5")
        field.evaluate("input => input.setSelectionRange(3,5)")
        page.keyboard.insert_text("bc")
        expect(field).to_have_value("35 BC 555")
        field.fill("99АА555")
        expect(field).to_have_attribute("aria-invalid","true")
        field.fill("35aa555")
        self.check_layout("45-plate-editor")
        # Check the actual ink, including font fallback, independently of the
        # editor's CSS size. Exclude the inset border from both sampling areas.
        sample = page.locator(".gx-sample canvas")
        expect(sample).to_have_attribute("height", "310")
        expect(sample).to_have_attribute("width", "1440")
        ink = sample.evaluate("""canvas => {
            const ctx = canvas.getContext('2d');
            function bounds(left, width) {
                const pixels = ctx.getImageData(left, 36, width, canvas.height - 72).data;
                let top = canvas.height, bottom = -1;
                for (let i = 0; i < pixels.length; i += 4) {
                    if (Math.min(pixels[i], pixels[i+1], pixels[i+2]) >= 90) continue;
                    const y = 36 + Math.floor(i / (4 * width));
                    top = Math.min(top, y);
                    bottom = Math.max(bottom, y);
                }
                return [top, bottom];
            }
            return [bounds(50, 185), bounds(250, 1140)];
        }""")
        for top, bottom in ink:
            self.assertGreater(bottom - top, 90)
            self.assertAlmostEqual((top + bottom) / 2, 154.5, delta=3)
        self.click("Save vehicle")
        self.heading("2021 BMW M4 Competition")
        page.get_by_text("AM · 35 AA 555", exact=True).wait_for()
        self.frame()
        self.click("Customize")
        self.click("Racing Red")
        self.click("Metallic")
        self.click("Save customization")
        page.get_by_text("Paint saved.").wait_for()
        start = self.frame()
        self.check_layout("45-m4")
        scene = page.locator(".studio-canvas")
        for _ in range(3):
            scene.press("ArrowLeft")
        self.frame()
        self.check_layout("45-front-full")
        self.click("Zoom in")
        self.changed(start, self.frame())
        self.check_layout("45-front")
        self.click("Reset camera")
        for _ in range(7):
            scene.press("ArrowRight")
        self.frame()
        self.check_layout("45-rear-full")
        self.click("Zoom in")
        rear = self.frame()
        self.check_layout("45-rear")
        loads = len(self.requests)
        self.click("Edit plate")
        field.fill("00xy099")
        draft = self.frame()
        self.assertLess(sum(ImageStat.Stat(ImageChops.difference(draft, rear)).mean), 0.4)
        self.click("Cancel plate")
        self.assertLess(sum(ImageStat.Stat(ImageChops.difference(self.frame(), rear)).mean), 0.4)
        self.click("Edit plate")
        expect(field).to_have_value("35 AA 555")
        field.fill("00xy099")
        page.route("**/garage/vehicles/*/", lambda route: route.fulfill(
            status=400, json={"errors": {"plate_text": ["Plate save failed"]}},
            headers={"Access-Control-Allow-Origin": FRONTEND, "Access-Control-Allow-Credentials": "true"},
        ))
        self.click("Confirm plate")
        page.locator(".gx-inline [role=alert]").wait_for()
        page.get_by_text("AM · 35 AA 555", exact=True).wait_for()
        self.assertLess(sum(ImageStat.Stat(ImageChops.difference(self.frame(), rear)).mean), 0.4)
        page.unroute("**/garage/vehicles/*/")
        self.click("Confirm plate")
        page.get_by_text("AM · 00 XY 099", exact=True).wait_for()
        confirmed = self.frame()
        # Only the rear plate changes. Camera, body paint and saved vehicle stay in place.
        diff = sum(ImageStat.Stat(ImageChops.difference(rear, confirmed)).mean)
        self.assertGreater(diff, .01)
        self.assertLess(diff, 3)
        self.assertEqual(len(self.requests), loads)
        self.check_layout("45-confirmed")
        # Change a confirmed plate on the paused, zoomed rear view. Compare
        # the same canvas in memory so page movement cannot mimic a repaint.
        self.click("2D image")
        still = page.locator(".studio-still[data-ready]")
        still.wait_for()
        previous = still.evaluate_handle("canvas => ({canvas, pixels: canvas.toDataURL()})")
        self.click("Edit plate")
        field.fill("35aa555")
        self.assertTrue(previous.evaluate("p => p.canvas.toDataURL() === p.pixels"))
        self.click("Confirm plate")
        page.get_by_text("AM · 35 AA 555", exact=True).wait_for()
        page.wait_for_function("p => p.canvas.isConnected && p.canvas.toDataURL() !== p.pixels",
                               arg=previous, polling=150, timeout=10000)
        previous.dispose()
        self.click("3D view")
        self.assertLess(sum(ImageStat.Stat(ImageChops.difference(self.frame(), rear)).mean), 0.4)
        self.assertEqual(len(self.requests), loads)
        for _ in range(5):
            scene.press("ArrowRight")
        self.frame()
        self.check_layout("45-side")
        self.click("Reset camera")
        reset = self.frame()
        self.assertLess(sum(ImageStat.Stat(ImageChops.difference(start, reset)).mean), 1.5)
        page.set_viewport_size({"width":390,"height":844})
        self.frame()
        self.check_layout("45-mobile")
        self.click("2D image")
        page.locator(".studio-still[data-ready]").wait_for()
        self.check_layout("45-m4-image")
        self.click("Edit vehicle")
        field.fill("00aa009")
        self.check_layout("45-mobile-plate")
        self.click("Cancel")
        page.get_by_text("AM · 35 AA 555", exact=True).wait_for()
        self.click("Edit vehicle")
        field.fill("00aa009")
        page.route("**/garage/vehicles/*/", lambda route: route.fulfill(
            status=400, json={"errors":{"plate_text":["Save failed"]}},
            headers={"Access-Control-Allow-Origin": FRONTEND, "Access-Control-Allow-Credentials": "true"},
        ))
        self.click("Save vehicle")
        page.get_by_text("Save failed", exact=False).wait_for()
        page.unroute("**/garage/vehicles/*/")
        page.reload()
        page.get_by_text("AM · 35 AA 555", exact=True).wait_for()
        self.click("Edit vehicle")
        field.fill("77OM077")
        self.click("Save vehicle")
        page.get_by_text("AM · 77 OM 077", exact=True).wait_for()
        self.click("Logout")
        page.wait_for_url(FRONTEND + "/")
        page.goto(FRONTEND + "/login")
        self.fill("identifier", "trackday")
        self.fill("password", self.secret)
        self.click("Log In")
        page.get_by_role("link", name="My Garage").click()
        page.get_by_text("AM · 77 OM 077", exact=True).wait_for()
        page.get_by_text("Racing Red · Metallic").wait_for()
        self.click("Edit vehicle")
        self.click("No plate")
        self.click("Save vehicle")
        self.heading("2021 BMW M4 Competition")
        expect(page.get_by_text("Plate", exact=True)).to_have_count(0)
        page.get_by_text("Racing Red · Metallic").wait_for()
        self.assertEqual(self.errors, [])


class AppearanceBrowser(StudioBrowserBase):
    def prepare_asset(self):
        # Read back the actual rendered alpha mask in this test only. An opaque
        # pixel belongs to the vehicle, unlike the floor, reflection or CSS set.
        self.page.add_init_script("""
            const create = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function(type, options) {
                return create.call(this, type, type === 'webgl2'
                    ? {...options, preserveDrawingBuffer: true} : options);
            };
        """)

    def silhouette(self, name):
        data = self.page.locator(".studio-canvas canvas").evaluate("c => c.toDataURL().split(',')[1]")
        image = Image.open(BytesIO(base64.b64decode(data))).convert("RGBA")
        bounds = image.getchannel("A").point(lambda a: 255 if a > 242 else 0).getbbox()
        self.assertIsNotNone(bounds)
        x0, y0, x1, y1 = bounds
        ratio = (x1-x0)/image.width
        print(f"{name}: {x1-x0}/{image.width} px ({ratio:.1%}), margins {x0}, {y0}, {image.width-x1}, {image.height-y1}")
        self.assertGreater(min(x0, y0, image.width-x1, image.height-y1), 3)
        return ratio

    def capture(self, name, locator=".studio-stage"):
        if os.environ.get("GARAGEX_GARAGE_SCREENSHOTS") == "1":
            root = Path(__file__).resolve().parents[2] / ".local"
            self.page.locator(locator).screenshot(path=root / f"garage-polish-{name}.png")

    def test_frame_plate_and_livery(self):
        page = self.page
        self.frame()
        self.click("Edit plate")
        self.click("AM")
        self.fill("plate_text", "35aa555")
        self.capture("editor", ".gx-inline")
        self.click("Confirm plate")
        page.get_by_text("AM · 35 AA 555").wait_for()
        white = self.frame()
        self.capture("white")
        ratio = self.silhouette("desktop")
        self.assertTrue(.70 <= ratio <= .75)
        self.click("Customize")
        solid = page.get_by_role("button", name="Solid color")
        expect(solid).to_have_attribute("aria-pressed", "true")
        self.assertEqual(self.frame().size, white.size)
        self.assertAlmostEqual(self.silhouette("panel"), ratio, places=2)
        self.click("Jet Black")
        self.changed(white, self.frame())
        self.capture("black")
        self.click("Racing Red")
        self.click("Metallic")
        red = self.frame()
        self.capture("red")
        self.capture("panel", ".studio")
        self.click("M Performance livery")
        self.changed(red, self.frame())
        self.capture("livery")
        self.click("Save customization")
        page.get_by_text("Paint saved.").wait_for()
        self.assertEqual(len(self.requests), 1)
        page.reload()
        self.frame()
        self.click("Customize")
        expect(page.get_by_role("button", name="M Performance livery")).to_have_attribute("aria-pressed", "true")
        self.click("Solid color")
        self.click("Matte")
        self.changed(red, self.frame())
        self.capture("matte")
        self.click("Metallic")
        self.click("Save customization")
        page.get_by_text("Paint saved.").wait_for()
        page.reload()
        self.frame()
        self.click("Customize")
        expect(solid).to_have_attribute("aria-pressed", "true")
        self.click("Cancel")
        self.frame()
        self.check_layout("polish-desktop")
        scene = page.locator(".studio-canvas")
        for _ in range(4):
            scene.press("ArrowRight")
        self.frame()
        self.capture("rear-angle")
        self.click("Reset camera")
        for width, height in [(820, 1050), (390, 844)]:
            page.set_viewport_size({"width": width, "height": height})
            self.frame()
            self.silhouette(str(width))
            self.check_layout(f"polish-{width}")
        self.click("Customize")
        self.frame()
        self.check_layout("polish-mobile-panel")
        self.assertEqual(self.errors, [])
