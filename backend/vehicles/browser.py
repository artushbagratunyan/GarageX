"""Explicit production build checks, running against Django's isolated live test database."""
import json
import os
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import expect

from garage.browser import GarageBrowserBase
from vehicles.registry import ASSETS


CATALOG_SIZE = 60
BATCH_SIZE = 6


class CatalogStudio(GarageBrowserBase):
    def check_batch(self, start):
        self.register()
        page = self.page
        api = self.live_server_url + "/api/"
        headers = {"X-CSRFToken": page.request.get(api + "auth/csrf/").json()["csrfToken"]}
        requests, failures, console = [], [], []

        def asset_path(request):
            return urlsplit(request.url).path

        page.on("console", lambda msg: console.append(msg.text[:180]) if msg.type == "error" else None)
        page.on("request", lambda req: requests.append(asset_path(req))
                if asset_path(req).endswith((".glb", ".gltf")) else None)
        page.on("response", lambda res: failures.append(asset_path(res.request)) if res.status >= 400 else None)
        page.on("requestfailed", lambda req: failures.append(asset_path(req))
                if asset_path(req).startswith(("/models/", "/catalog/", "/studio/")) else None)
        page.get_by_role("button", name="Choose from catalog").click()
        page.locator(".catalog-card").first.wait_for()
        self.assertEqual(requests, [])
        cars = {}
        rows = page.request.get(api + "vehicles/variants/").json()
        self.assertEqual(len(rows), CATALOG_SIZE)
        rows = sorted(rows, key=lambda row: row["code"])[start:start+BATCH_SIZE]
        for variant in rows:
            response = page.request.post(api + "garage/vehicles/", headers=headers, data={
                "variant_id": variant["id"], "nickname": variant["code"], "plate_country": "AM", "plate_text": "35AA555",
            })
            self.assertEqual(response.status, 201, variant["code"])
            cars[variant["code"]] = response.json()
        # Observe only the production viewer. The support probe is allowed once
        # per page. Switching vehicles must release the previous canvas.
        page.add_init_script("""
          const originalContext = HTMLCanvasElement.prototype.getContext;
          const seenCanvases = new WeakSet();
          window.garageContexts = 0;
          HTMLCanvasElement.prototype.getContext = function(kind, ...args) {
            const result = originalContext.call(this, kind, ...args);
            if (kind === "webgl2" && result && !seenCanvases.has(this)) {
              seenCanvases.add(this);
              window.garageContexts++;
            }
            return result;
          };
        """)
        page.reload()
        current = page.get_by_label("Active vehicle")
        current.wait_for()
        tested = set()
        capture = os.environ.get("GARAGEX_GARAGE_SCREENSHOTS") == "1"
        folder = Path(__file__).resolve().parents[2] / ".local" / "w55" / "current"
        comparisons = {}
        completed = set()
        if capture:
            folder.mkdir(parents=True, exist_ok=True)
        still = page.locator(".studio-still[data-ready]")
        live = page.locator(".studio-canvas canvas")

        def compare_modes(label, stage):
            # Remove the tool overlay only from this measurement. Preserve the
            # actual stage CSS, floor, lighting, pixel density and camera.
            def pixels():
                raw = stage.screenshot(style=".studio-tools { visibility: hidden !important }")
                return Image.open(BytesIO(raw)).convert("RGB")

            live.wait_for()
            # A resize can leave one desktop frame at the phone resolution.
            # Wait for two matching live frames without comparing to the still.
            before = pixels()
            for _ in range(8):
                frame = pixels()
                if ImageChops.difference(before, frame).getbbox() is None:
                    break
                before = frame
            else:
                self.fail(f"{code} {label}: live view did not settle")
            self.click("2D image")
            still.wait_for()
            expect(live).to_be_hidden()
            expect(page.locator(".studio-tools")).to_have_count(0)
            after = pixels()
            self.assertEqual(before.size, after.size, code)
            delta = ImageChops.difference(before, after)
            error = sum(ImageStat.Stat(delta).mean) / 3
            changed = sum(delta.convert("L").histogram()[12:]) / (after.width * after.height)
            if capture and (changed >= .02 or error >= 2):
                before.save(folder / f"{code}-{label}-failed-live.png")
                after.save(folder / f"{code}-{label}-failed-still.png")
            self.assertLess(changed, .02, (code, label, error, changed))
            self.assertLess(error, 2, (code, label, error))
            # A fractional stage can include a row of page pixels on either
            # side. Keep the full-stage limits above, and also report exact
            # equality inside the border in both directions.
            def same_interior(diff):
                return diff.crop((0, 2, diff.width, diff.height - 2)).getbbox() is None

            if capture:
                before.save(folder / f"{code}-{label}-live.jpg", quality=92)
                after.save(folder / f"{code}-{label}-still.jpg", quality=92)
            self.click("3D prototype" if asset.get("prototype") else "3D view")
            live.wait_for()
            restored = ImageChops.difference(before, pixels())
            self.assertLess(sum(ImageStat.Stat(restored).mean) / 3, 2)
            comparisons[code + "-" + label] = {
                "mae": round(error, 4), "changed": round(changed, 5),
                "same_interior": same_interior(delta), "same_restored": same_interior(restored),
            }

        def snapshot(name, stage):
            page.wait_for_function("document.documentElement.scrollWidth === innerWidth")
            if capture:
                target = folder / f"{code}-{name}.jpg"
                if os.environ.get("GARAGEX_REUSE_CAPTURES") == "1" and target.is_file():
                    return
                page.wait_for_timeout(220)
                stage.screenshot(path=target, quality=91, timeout=90000)

        # The last car added is active. Work backwards to visit it exactly once.
        for code, car in reversed(cars.items()):
            with self.subTest(code=code):
                page.set_viewport_size({"width": 1440, "height": 960})
                if current.input_value() != str(car["id"]):
                    current.select_option(str(car["id"]))
                self.heading(code)
                variant = car["variant"]
                asset = ASSETS.get(code)
                self.assertEqual(variant["asset"], asset)
                if asset:
                    canvas = page.locator(".studio-canvas canvas")
                    canvas.wait_for()
                    self.assertEqual(requests[-1], asset["path"])
                    if asset["path"] not in tested or capture:
                        tested.add(asset["path"])
                        stage = page.locator(".studio-stage")
                        page.wait_for_timeout(1000)
                        snapshot("showroom", stage)
                        compare_modes("default", stage)
                        for view in ("front", "rear", "left", "right", "quarter", "backQuarter", "default"):
                            page.get_by_label("Camera view").select_option(view)
                            snapshot(view, stage)
                        self.click("Customize")
                        self.click("Racing Red")
                        self.click("Metallic")
                        snapshot("paint", page.locator(".studio-layout"))
                        self.click("Save customization")
                        page.get_by_text("Paint saved.").wait_for()
                        compare_modes("painted", stage)
                        page.set_viewport_size({"width": 390, "height": 844})
                        snapshot("phone", page.locator(".studio"))
                        compare_modes("mobile", stage)
                        saved = page.request.get(api + f"garage/vehicles/{car['id']}/").json()
                        self.assertEqual(saved["customization"]["color"].upper(), "#C1121F")
                        self.assertEqual(saved["customization"]["finish"], "metallic")
                        self.assertEqual(saved["plate_text"], "35AA555")
                    completed.add(code)
                    continue
                page.get_by_text("3D is unavailable", exact=False).wait_for()
                expect(page.get_by_role("button", name="3D view")).to_have_count(0)
                expect(page.locator(".studio-canvas, .studio-tools")).to_have_count(0)
                image = page.locator(".gx-object img")
                image.wait_for()
                self.assertEqual(urlsplit(image.get_attribute("src")).path, variant["studio_preview"]["image"])
                page.locator(".gx-projection").wait_for()
                snapshot("photo", page.locator(".gx-stage"))
                page.set_viewport_size({"width": 390, "height": 844})
                snapshot("mobile-photo", page.locator(".gx-stage"))
                completed.add(code)
        contexts = page.evaluate("window.garageContexts")
        if capture:
            print(f"Group {start // BATCH_SIZE + 1:02d} · {len(requests)} GLB loads · {contexts} contexts · "
                  f"{len(comparisons)} pairs · {len(failures)} network errors · {len(console)} console errors", flush=True)
        self.assertCountEqual(requests, [c["variant"]["asset"]["path"] for c in cars.values() if c["variant"]["asset"]])
        self.assertLessEqual(contexts, len(requests) + 1)
        self.assertEqual(failures, [])
        self.assertEqual(console, [])
        self.assertEqual(self.errors, [])
        self.assertSetEqual(completed, set(cars))
        if capture:
            checkpoint = folder / f"batch-{start // BATCH_SIZE + 1:02d}.txt"
            checkpoint.with_suffix(".json").write_text(json.dumps(comparisons, indent=2), encoding="utf-8")
            checkpoint.write_text("\n".join(sorted(cars)) + "\n", encoding="utf-8")


# A fresh Chrome process per small group bounds GPU use. Each test can be
# resumed by name after an interruption without skipping assertions in CI.
def make_batch(start):
    def test_batch(self):
        self.check_batch(start)
    return test_batch


for offset in range(0, CATALOG_SIZE, BATCH_SIZE):
    setattr(CatalogStudio, f"test_batch_{offset // BATCH_SIZE + 1:02d}", make_batch(offset))
