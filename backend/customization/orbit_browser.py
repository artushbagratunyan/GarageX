"""Opt-in camera regression on the real WebGL viewer and disposable browser DB."""

import math
import os
from urllib.parse import urlsplit

from playwright.sync_api import expect

from garage.browser import GarageBrowserBase


# Observe the camera Three actually sends to WebGL. Skip reflection and shadow
# passes. A stationary image alone cannot distinguish one revolution from none.
OBSERVE_CAMERA = """
(() => {
  const gl = WebGL2RenderingContext.prototype;
  const uniforms = new WeakSet();
  const targets = new WeakMap();
  const find = gl.getUniformLocation;
  const bind = gl.bindFramebuffer;
  const set = gl.uniformMatrix4fv;
  window.views = [];
  window.renderedCanvases = new WeakSet();
  gl.getUniformLocation = function(program, name) {
    const location = find.apply(this, arguments);
    if (location && name === "viewMatrix") uniforms.add(location);
    return location;
  };
  gl.bindFramebuffer = function(target, buffer) {
    if (target !== this.READ_FRAMEBUFFER) targets.set(this, buffer);
    return bind.apply(this, arguments);
  };
  gl.uniformMatrix4fv = function(location, transpose, value) {
    if (uniforms.has(location) && !targets.get(this) && this.canvas.closest?.(".studio-canvas")) {
      renderedCanvases.add(this.canvas);
      const yaw = Math.atan2(value[2], value[10]);
      const last = window.views.at(-1);
      const delta = last ? yaw - last.yaw : 0;
      const turn = (last?.turn ?? 0) + Math.atan2(Math.sin(delta), Math.cos(delta));
      if (!last || last.yaw !== yaw || last.depth !== value[14]) {
        window.views.push({yaw, turn, depth:value[14], time:performance.now()});
      }
    }
    return set.apply(this, arguments);
  };
})();
"""


class OrbitBrowser(GarageBrowserBase):
    play = "Play auto rotation"
    pause = "Pause auto rotation"

    def moving(self):
        self.page.wait_for_function(
            "start => Math.abs(views.at(-1).turn - start) > .04",
            arg=self.page.evaluate("views.at(-1).turn"), timeout=10000,
        )

    def wait_for_camera(self):
        # The canvas can be visible before the first WebGL render. Until then
        # the most recent matrix may still belong to the previous vehicle.
        self.page.wait_for_function(
            "() => renderedCanvases.has(document.querySelector('.studio-canvas canvas'))",
            timeout=15000,
        )

    def paused(self):
        expect(self.page.get_by_role("button", name=self.play, exact=True)).to_be_visible()
        # A click updates controls synchronously, then Three renders on the next frame.
        self.page.evaluate("new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
        before = self.page.evaluate("views.at(-1).turn")
        self.page.wait_for_timeout(500)
        self.assertAlmostEqual(self.page.evaluate("views.at(-1).turn"), before, places=5)
        return before

    def test_camera_orbit(self):
        page = self.page
        page.emulate_media(reduced_motion="no-preference")
        self.register()
        api = self.live_server_url + "/api/"
        headers = {"X-CSRFToken": page.request.get(api + "auth/csrf/").json()["csrfToken"]}
        variants = {v["code"]: v for v in page.request.get(api + "vehicles/variants/").json()}
        codes = [
            "bmw-5-e39-2002-530i",
            "mercedes-e-class-w124-1994-e320",
            "mercedes-s-class-w140-1997-s600",
            "mercedes-amg-gt-c190-2016",
            "mercedes-e-class-w211-2005-e320",
            "bmw-m4-g82-2021-competition",
        ]
        cars = {}
        for code in reversed(codes):
            response = page.request.post(api + "garage/vehicles/", headers=headers, data={
                "variant_id": variants[code]["id"], "nickname": code,
                "plate_country": "AM", "plate_text": "00AA007",
            })
            self.assertEqual(response.status, 201)
            cars[code] = str(response.json()["id"])

        loads = []
        page.on("request", lambda req: loads.append(urlsplit(req.url).path)
                if urlsplit(req.url).path.endswith(".glb") else None)
        page.add_init_script(OBSERVE_CAMERA)
        page.reload()
        canvas = page.locator(".studio-canvas canvas")
        canvas.wait_for()
        self.wait_for_camera()
        tools = page.get_by_role("group", name="Camera controls")
        self.assertEqual(tools.locator("button,select").evaluate_all("els => els.map(e => e.ariaLabel)"),
                         ["Zoom out", "Zoom in", "Reset camera", self.play, "Camera view", "Fullscreen"])
        initial = self.paused()
        default_yaw = page.evaluate("views.at(-1).yaw")
        button = page.get_by_role("button", name=self.play, exact=True)
        expect(button).to_have_attribute("title", self.play)
        button.press("Enter")
        expect(page.get_by_role("button", name=self.pause, exact=True)).to_be_visible()
        self.moving()
        self.click(self.pause)
        paused = self.paused()
        self.assertGreater(abs(initial - paused), .04)
        expect(button).to_have_attribute("aria-pressed", "false")
        self.click(self.play)
        self.moving()
        self.assertGreater(abs(initial - page.evaluate("views.at(-1).turn")), abs(initial - paused))

        # A held pointer must interrupt motion even before it moves.
        canvas.hover()
        page.mouse.down()
        page.wait_for_timeout(120)
        held = page.evaluate("views.at(-1).turn")
        page.wait_for_timeout(400)
        self.assertAlmostEqual(page.evaluate("views.at(-1).turn"), held, places=5)
        box = canvas.bounding_box()
        page.mouse.move(box["x"] + box["width"] * .62, box["y"] + box["height"] * .5, steps=5)
        page.mouse.up()
        page.wait_for_timeout(1000)
        self.moving()
        depth = page.evaluate("views.at(-1).depth")
        self.click("Zoom in")
        page.wait_for_function("d => Math.abs(views.at(-1).depth) < Math.abs(d) * .95", arg=depth)
        self.moving()
        for view in ("front", "rear", "left", "right", "quarter", "backQuarter"):
            page.get_by_label("Camera view").select_option(value=view)
            self.paused()
        self.click(self.play)
        self.moving()
        self.click("Reset camera")
        self.paused()
        self.assertAlmostEqual(page.evaluate("views.at(-1).yaw"), default_yaw, places=4)

        self.click(self.play)
        self.moving()
        for _ in range(4):
            self.click(self.pause)
            self.click(self.play)
        self.moving()
        self.click("Fullscreen")
        page.wait_for_function("!!document.fullscreenElement")
        self.moving()
        self.click("Exit fullscreen")
        page.wait_for_function("!document.fullscreenElement")
        self.click("2D image")
        page.locator(".studio-still[data-ready]").wait_for()
        expect(tools).to_have_count(0)
        frozen = page.evaluate("views.at(-1).yaw")
        self.click("3D prototype")
        self.paused()
        self.assertAlmostEqual(page.evaluate("views.at(-1).yaw"), frozen, places=4)

        active = page.get_by_label("Active vehicle")
        for code in codes[1:]:
            self.click(self.play)
            self.moving()
            active.select_option(cars[code])
            self.heading(code)
            canvas.wait_for()
            self.wait_for_camera()
            self.paused()
            asset = variants[code]["asset"]
            x, _, z = asset["camera"]
            if "cameraPosition" in asset:
                x, _, z = (a - b for a, b in zip(asset["cameraPosition"], asset["cameraTarget"]))
            self.assertAlmostEqual(page.evaluate("views.at(-1).yaw"), math.atan2(x, z), places=4)
            self.click(self.play)
            self.moving()
            self.click(self.pause)
            self.paused()

        # Dispatch a real touch gesture rather than emulating a mouse with touch labels.
        page.set_viewport_size({"width": 390, "height": 844})
        page.emulate_media(reduced_motion="reduce")
        canvas.scroll_into_view_if_needed()
        self.paused()
        self.assertLessEqual(tools.bounding_box()["width"], canvas.bounding_box()["width"])
        self.click(self.play)
        self.moving()
        if os.getenv("GARAGEX_BROWSER") != "firefox":
            session = page.context.new_cdp_session(page)
            session.send("Emulation.setTouchEmulationEnabled", {"enabled": True})
            rect = canvas.bounding_box()
            x, y = rect["x"] + rect["width"] / 2, rect["y"] + rect["height"] / 2
            for kind, offset in (("touchStart", 0), ("touchMove", 40)):
                session.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x + offset, "y": y}]})
            page.wait_for_timeout(150)
            held = page.evaluate("views.at(-1).turn")
            page.wait_for_timeout(400)
            self.assertAlmostEqual(page.evaluate("views.at(-1).turn"), held, places=5)
            session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            session.detach()
            self.moving()
        self.click(self.pause)
        self.paused()
        self.assertEqual(loads, [variants[code]["asset"]["path"] for code in codes])
        self.assertEqual(self.errors, [])
