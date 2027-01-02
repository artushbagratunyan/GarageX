"""Studio tests with credited public fixtures and isolated owner accounts."""
import base64
import os
from unittest import skipUnless

from playwright.sync_api import expect

from garage import segmentation
from garage.browser import GarageBrowserBase
from garage.test_photos import ASSETS


class ImageStudio(GarageBrowserBase):
    def touch_corner(self):
        page = self.page
        if page.context.browser.browser_type.name != "chromium":
            return
        cdp = page.context.new_cdp_session(page)
        cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": True})
        try:
            handle = page.locator(".gx-handle").first
            # Dispatch at the rendered hit target, after both scroll containers have settled.
            handle.evaluate("node => node.scrollIntoView({block:'center',inline:'center',behavior:'instant'})")
            expect(handle).to_be_in_viewport(ratio=1)
            box = handle.bounding_box()
            x, y = box["x"] + box["width"]/2, box["y"] + box["height"]/2
            self.assertTrue(handle.evaluate("(node, p) => document.elementFromPoint(...p) === node", [x,y]))
            before = handle.evaluate("node => node.style.left")
            for event, offset in [("Start", 0), ("Move", 8), ("Move", 16), ("End", 0)]:
                cdp.send("Input.dispatchTouchEvent", {
                    "type": "touch" + event, "touchPoints": [] if event == "End" else [{"x": x+offset, "y": y}],
                })
            page.wait_for_function("old => document.querySelector('.gx-handle').style.left !== old",
                                   arg=before, timeout=4000)
            self.click("Undo placement")
            page.wait_for_function("old => document.querySelector('.gx-handle').style.left === old",
                                   arg=before, timeout=4000)
        finally:
            cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": False})
            cdp.detach()

    def choose(self, query):
        self.page.get_by_role("button", name="Choose from catalog").click()
        self.page.get_by_role("searchbox", name="Search catalog").fill(query)
        self.page.locator(".catalog-card").click()

    def verify_projection(self):
        canvas = self.page.locator(".gx-projection")
        canvas.wait_for()
        self.assertTrue(canvas.evaluate("""node => {
            const b = node.getBoundingClientRect(), p = node.parentNode.getBoundingClientRect();
            return b.width > 4 && b.height > 3 && b.left > p.left && b.right < p.right
                && b.top > p.top && b.bottom < p.bottom;
        }"""))

    def test_catalog_plate(self):
        page = self.page
        self.register()
        self.choose("BRZ manual")
        self.click("US")
        page.get_by_role("combobox", name="US state").select_option("CA")
        self.fill("plate_text", "TEST007")
        page.get_by_label("Horizontal position").press("ArrowRight")
        self.click("Save vehicle")
        self.heading("2022 Subaru BRZ")
        self.verify_projection()
        self.check_layout("45-brz")
        self.click("Add a car")
        self.choose("GR86 automatic")
        self.click("AM")
        self.fill("plate_text", "00om007")
        page.get_by_label("Horizontal position").press("ArrowLeft")
        self.click("Save vehicle")
        self.heading("2022 Toyota GR86")
        self.verify_projection()
        self.check_layout("45-gr86")
        self.click("Edit plate")
        self.fill("plate_text", "35aa555")
        self.assertNotIn("TEST007", page.locator("body").inner_text())
        page.get_by_text("AM · 00 OM 007", exact=True).wait_for()
        page.get_by_label("Active vehicle").select_option(index=0)
        page.get_by_text("US · CA · TEST007", exact=True).wait_for()
        self.assertNotIn("00 OM 007", page.locator("body").inner_text())
        expect(page.locator("input[name=plate_text]")).to_have_count(0)
        self.click("Edit vehicle")
        expect(page.get_by_label("Horizontal position")).to_have_value("0.01")
        self.click("RU")
        self.fill("plate_text","A123BC77")
        self.click("Save vehicle")
        page.get_by_text("RU · A123BC77", exact=True).wait_for()
        self.verify_projection()
        page.get_by_label("Active vehicle").select_option(index=1)
        page.get_by_text("AM · 00 OM 007", exact=True).wait_for()
        self.click("Edit vehicle")
        expect(page.get_by_label("Horizontal position")).to_have_value("-0.01")
        self.assertEqual(self.errors, [])

    def test_side_only_source(self):
        self.register()
        page = self.page
        page.get_by_role("button", name="Choose from catalog").click()
        # An independent transparent side-view fixture also works with a fully photographed catalog.
        raw = page.evaluate("""() => {
            const canvas = document.createElement('canvas');
            canvas.width = 1400; canvas.height = 900;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#465675';
            ctx.fill(new Path2D('M170 500 L200 460 L375 450 L466 364 L640 364 L730 450 L860 490 L860 545 L170 545 Z'));
            ctx.fillStyle = '#131519';
            for (const x of [310, 730]) {
                ctx.beginPath();
                ctx.arc(x, 535, 52, 0, 2*Math.PI);
                ctx.fill();
            }
            return canvas.toDataURL().split(',')[1];
        }""")
        api = self.live_server_url + "/api/"
        headers = {"X-CSRFToken": page.request.get(api + "auth/csrf/").json()["csrfToken"]}
        file = {"name": "side.png", "mimeType": "image/png", "buffer": base64.b64decode(raw)}
        result = page.request.post(api+"garage/photos/", headers=headers, multipart={"image": file})
        photo = result.json()["id"]
        confirmed = page.request.post(api+"garage/photos/"+photo+"/confirm/", headers=headers, multipart={"mask": file})
        self.assertTrue(confirmed.ok)
        car = page.request.post(api+"garage/vehicles/", headers=headers, data={
            "make":"Synthetic","model":"Side view","photo_id":photo,"plate_country":"AM","plate_text":"00AA007",
        })
        self.assertTrue(car.ok)
        page.reload()
        self.heading("Synthetic Side view")
        page.get_by_text("A side view cannot show the front.",exact=False).wait_for()
        page.locator(".gx-object img").wait_for()
        expect(page.locator(".gx-projection")).to_have_count(0)
        self.check_layout("45-side-photo")

    @skipUnless(segmentation.MODEL.is_file(), "Install local segmentation for upload checks")
    def test_private_plate(self):
        page = self.page
        self.register()
        page.get_by_role("button", name="Upload your car").click()
        self.check_layout("45-guide")
        field = page.locator('input[type="file"]')
        field.set_input_files(ASSETS / "catalog/gr86.webp")
        page.get_by_text("Check the outline before confirming.").wait_for()
        self.click("Confirm cutout")
        self.fill("make","Toyota")
        self.fill("model","GR86")
        self.click("AM")
        self.fill("plate_text","35aa555")
        self.click("Place plate")
        target = page.locator(".gx-map img")
        target.scroll_into_view_if_needed()
        rect = target.bounding_box()
        target.click(position={"x": rect["width"]*.84, "y": rect["height"]*.70})
        page.get_by_label("Placement zoom").press("ArrowRight")
        page.wait_for_timeout(300)
        for i in range(4):
            handle = page.locator(".gx-handle").nth(i)
            handle.scroll_into_view_if_needed()
            box = handle.bounding_box()
            x, y = box["x"]+box["width"]/2, box["y"]+box["height"]/2
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(x,y+(12 if i in (0,3) else -12),steps=4)
            page.mouse.up()
            handle.press("ArrowDown" if i in (0,3) else "ArrowUp")
        page.locator(".gx-handle").first.press("Shift+ArrowLeft")
        self.click("Undo placement")
        page.locator(".gx-handle").first.scroll_into_view_if_needed()
        if os.environ.get("GARAGEX_GARAGE_SCREENSHOTS") == "1":
            page.locator(".gx-placement").screenshot(path=ASSETS.parents[1]/".local"/"garage-45-placement.png")
        self.click("Apply placement")
        page.get_by_label("Image scale").press("ArrowLeft")
        self.click("Save vehicle")
        self.heading("Toyota GR86")
        self.verify_projection()
        url = page.get_by_text("Open original", exact=True).get_attribute("href")
        original = page.request.get(url).body()
        self.check_layout("45-upload")
        if page.evaluate("document.fullscreenEnabled"):
            self.click("Fullscreen")
            page.wait_for_function("!!document.fullscreenElement")
            page.wait_for_timeout(300)
            self.verify_projection()
            self.click("Exit fullscreen")
        page.set_viewport_size({"width":390,"height":844})
        page.reload()
        self.verify_projection()
        self.check_layout("45-upload-phone")
        self.click("Edit vehicle")
        expect(page.get_by_label("Image scale")).to_have_value("0.99")
        self.click("Place plate")
        page.get_by_label("Placement zoom").press("End")
        page.wait_for_timeout(300)
        self.touch_corner()
        self.click("Reset placement")
        self.click("Cancel placement")
        self.click("Cancel")
        self.verify_projection()
        self.assertEqual(page.request.get(url).body(), original)
        page.route("**/cutout/",lambda r:r.abort())
        page.reload()
        page.get_by_text("Couldn’t open this image",exact=False).wait_for()
        self.check_layout("45-unavailable")
        page.unroute("**/cutout/")
        self.click("Retry image")
        self.verify_projection()
        self.click("Edit vehicle")
        field.set_input_files(ASSETS / "catalog/brz.webp")
        page.get_by_text("Check the outline before confirming.").wait_for()
        self.click("Confirm cutout")
        self.click("Save vehicle")
        self.heading("Toyota GR86")
        page.get_by_text("Use a photo with a visible plate mount.",exact=False).wait_for()
        self.assertEqual(page.locator(".gx-projection").count(),0)
        self.assertEqual(self.errors, [])
