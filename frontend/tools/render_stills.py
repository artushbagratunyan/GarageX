"""Offline generation of transparent vehicle previews. Requires the project's Chrome test environment."""
import base64
import json
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

TOOLS = Path(__file__).resolve().parent
WEB = TOOLS.parent
THREE = WEB / "node_modules/three"
VEHICLES = WEB.parent / "backend/vehicles"
FOLDER = WEB / "public/studio/renders"
FOLDER.mkdir(parents=True, exist_ok=True)
module = subprocess.check_output([
    "node", "-e", "process.stdout.write(require('node:module').stripTypeScriptTypes("
    "require('node:fs').readFileSync('app/garage/studio/model.ts','utf8')))"
], cwd=WEB)
entries = []
for name in ("studies", "studio_assets"):
    entries.extend(json.loads((VEHICLES / f"{name}.json").read_text(encoding="utf8")))
paths = {entry["path"]: entry for entry in entries}


def serve(route):
    path = route.request.url.removeprefix("http://garagex.test")
    if path == "/":
        return route.fulfill(content_type="text/html", body=(
            '<script type="importmap">{"imports":{"three":"/build/three.module.js",'
            '"three/addons/":"/examples/jsm/"}}</script>'))
    if path == "/model.js":
        return route.fulfill(body=module, content_type="text/javascript")
    if path in paths:
        return route.fulfill(path=WEB / "public" / path[1:])
    target = (THREE / path.lstrip("/")).resolve()
    if path == "/render.js":
        target = TOOLS / "render-stills.mjs"
    elif not target.is_relative_to(THREE.resolve()) or target.suffix != ".js":
        return route.abort()
    route.fulfill(path=target, content_type="text/javascript")


if __name__ == "__main__":
    output = VEHICLES / "renders.json"
    records = json.loads(output.read_text()) if output.exists() else {}
    with sync_playwright() as runner:
        browser = runner.chromium.launch(channel="chrome", headless=True)
        page = browser.new_page()
        page.route("**/*", serve)
        page.goto("http://garagex.test/")
        page.evaluate("async()=>{window.render=(await import('/render.js')).render}")
        for asset in entries:
            code = asset["codes"][0]
            if sys.argv[1:] and code not in sys.argv[1:]:
                continue
            result = page.evaluate("a=>window.render(a)", asset)
            image = FOLDER / f"{code}.webp"
            image.write_bytes(base64.b64decode(result["image"]))
            for variant in asset["codes"]:
                records[variant] = {"image": "/studio/renders/" + image.name, "mount": result["points"],
                                    "version": asset["version"]}
            output.write_text(json.dumps(records, sort_keys=True, indent=2) + "\n")
            print(code, flush=True)
        browser.close()
