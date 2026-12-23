# Wave 4 interactive vehicles

Open **My Garage → Add a car → Choose from catalog → BMW → M4**. Save the 2021 G82 Competition to open **3D view** automatically. **2D image** shows the model still. Earlier catalog photographs and private cutouts remain accessible in the garage. For other catalog variants the interface identifies missing 3D coverage. Select **3D demo** to explore an original concept coupe. The model is generated locally by `demo.ts`, has a persistent demonstration label and does not save paint or receive plates.

## Viewer and paint

- Drag to orbit, scroll or pinch to zoom, or use the toolbar for zoom, reset, automatic rotation and fullscreen where available. Focus the scene for Left/Right, +/− and Home. Auto rotation starts off. Reduced-motion preferences disable camera damping.
- Choose **Customize** to preview twelve presets, a native color picker or a six-digit HEX value in glossy, metallic or matte. Restore original paint returns to the asset's initial preview. Save persists it. Cancel, leaving 3D or switching vehicles discards an unsaved draft. A failed save keeps the editor and draft available.
- The displayed paint is independent of the owner's recorded color and the 2D image. A saved compatible paint opens in 3D on the next visit. The original model render and swatches are illustrative.
- On the G82, choose **Solid color** or **M Performance livery** in the paint panel. Save customization persists appearance along with the finish and color. New configurations and Restore original paint use solid Alpine White as the starting point. Migration `customization.0002_paint_appearance` preserves the original graphics for existing G82 saves.
- The controls open below the stage, keeping the same camera and available width. The default camera fits the projected outline to roughly 74% of studio width, subject to vertical clearance. The plate print uses the same canvas design as the editor. It filters the printed colors before linear conversion and bypasses the glossy body lighting. The mounting frame stays lit and depth-tested.

## Architecture

`frontend/app/garage/studio/vehicle-presentation.tsx` selects the image or lazy viewer, keeps the editing draft local to a single garage vehicle and handles loading failures. `car-3d-viewer.tsx` owns the viewer lifecycle. `scene.tsx` frames the model with a perspective camera, uses OrbitControls for mouse and touch, and provides the local studio lighting. `floor.ts` supplies a small planar reflection pass on capable wide canvases. `model.ts` normalizes bounds and creates isolated material bindings. `copy.ts` holds English studio strings and color labels. GarageX has no localization runtime yet.

The renderer fetches only the selected asset, with no external HDRI or decoder CDN. Native HTTP caching is safe because each viewer parses its own scene. Paint changes touch only cloned PBR slots and preserve the other material properties and textures. There is no model reload per swatch. Rendering runs on demand except during auto rotation and pauses in hidden documents. Pixel ratio is capped. Compact stages use lower-resolution contact shadows and skip planar reflections. Listeners, controls, decoded textures, render targets, geometry and materials are released when ownership ends.

`vehicles.registry` resolves a validated manifest on a variant or the built-in entry for its exact stable code. Missing entries never enable vehicle-specific model loads or paint writes. The same mapping governs the [paint API](API.md). `VehicleCustomization` extends an owned garage record through a one-to-one relation. Each save is serialized with the existing account row lock, checks ownership, CSRF, current model identity and the paint capability, and validates the full input before writing. A variant change hides incompatible saved paint. Returning to the same asset recovers it until a different compatible save replaces it. Deleting a vehicle cascades to its customization.

## Upgrading on Windows

Keep the existing database and root environment file. From the repository root, with PostgreSQL stopped, run the following. Skip the start command for an already running database.

```powershell
npm.cmd --prefix frontend ci
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
backend\.venv\Scripts\python.exe scripts\windows_postgres.py start
backend\.venv\Scripts\python.exe backend\manage.py migrate
backend\.venv\Scripts\python.exe backend\manage.py import_catalog
backend\.venv\Scripts\python.exe backend\manage.py runserver 127.0.0.1:8000
```

Run `npm.cmd --prefix frontend run dev -- --hostname 127.0.0.1` in a second terminal. For initial setup or Compose see the [README](../README.md). The migrations introduce optional catalog identity fields, an optional asset manifest and a customization table. The preview GLB ships with the frontend. No 3D installer is necessary. The separate [Wave 3 photo model](GARAGE.md) is used only by the background removal workflow.

## Verification

Stop both application servers and keep PostgreSQL running. From the root run the following in PowerShell.

```powershell
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run typecheck
npm.cmd --prefix frontend test
npm.cmd --prefix frontend run build
Push-Location backend
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
.\.venv\Scripts\python.exe manage.py migrate --check
.\.venv\Scripts\python.exe manage.py spectacular --validate --fail-on-warn
.\.venv\Scripts\python.exe manage.py test
Pop-Location
npm.cmd --prefix frontend run start -- --hostname 127.0.0.1
```

From another terminal with Chrome installed and port 8000 free, run the following. Use a WebGL 2 capable browser. The live server uses a separate PostgreSQL test database. Do not run the backend unit tests concurrently.

```powershell
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements-browser.txt
backend\.venv\Scripts\python.exe backend\manage.py test accounts.browser garage.browser garage.studio_browser customization.browser customization.plate_browser
```

Set `$env:GARAGEX_GARAGE_SCREENSHOTS = "1"` to capture the garage test fixtures under ignored `.local`. The suite exercises the browser's actual model rendering with screenshot comparisons, failure responses and isolated test accounts. The appearance test measures the opaque pixels of the vehicle at desktop, tablet and phone sizes. It enables drawing-buffer readback only in that browser test. Device emulation does not measure physical phone performance.

When port 8000 is busy, set `$env:NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:8015/api"` before the test build and `$env:GARAGEX_TEST_PORT = "8015"` in the browser test terminal. When port 3000 is also busy, pass `-p 3015` to Next start and set `$env:GARAGEX_FRONTEND_PORT = "3015"` in the browser test terminal. Restore the normal API setting and rebuild before regular use.

## Extension points

- Additional visual components can bind verified node names and material groups to per-asset capabilities in the [registry](vehicle-assets.md). Use attachment records with a node and local translation/rotation for calibrated mounts. Grouped wheel geometry on this model does not support independent replacement. Split and verify it before adding fitment, suspension or brake controls.
- Future wheels, bumpers, skirts, hoods, wings, carbon panels, exhausts, wraps, tint and decals can use separate component bindings. Associate installed parts with the garage vehicle and compatible catalog codes. Keep original, saved and draft states distinct for comparison. Extend the existing customization record or add linked rows as requirements become concrete.
- Future technical data should use the exact variant, market and verified engine code with evidence and revision history. Scope tuning compatibility, required supporting parts, costs, expected gains, benefits and reliability limits to those records. No fitment rules, performance calculations, technical recommendations or pricing are provided in this wave.
