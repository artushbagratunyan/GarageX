# Wave 5.5 progress

## Baseline · 26 December

Branch feature/wave5-vehicle-specific-3d-models. The [previous run](wave5-progress.md) passed 23 browser tests. PostgreSQL and the registry agree on 59 variants, 21 brands and 41 mappings. [Inventory](wave5-vehicle-assets.md) lists 17 licensed exteriors, 22 studies and 18 image-only rows. The user approved the M4. Do not infer approval for the other cars. Prior browser evidence lives in .local/wave5/verified. DESIGN.md records visual constraints. No Emil skills installed. Existing servers use 3000 and 8000. Leave them running and use separate ports for tests.

Next improve catalog ranking, group sibling variants, preserve private frames and detect stale previews. Inspect priority geometry and model sources before promoting any study.

## Catalog and rendering

Re-ranked vehicle prefixes in vehicles/views.py and catalog-cards.tsx. Grouped FK8, GR86 and BRZ gearboxes or engine choices with distinct IDs. Marked the W124 and R8 unfinished in studio_assets.json, registry.py and the catalog. Updated backend browser and unit coverage. Added a private in-memory canvas snapshot and orbit suspension in vehicle-presentation.tsx, car-3d-viewer.tsx, scene.tsx and studio.css. Shared the camera and light rig from model.ts with render-stills.mjs. Added preview fingerprints, regeneration and revision URLs via tools/sync-previews.mjs, package.json and the catalog. Tests pending. Next improve study meshes, run preview generation, check all GLB mounts, test the new image behavior and compare every pair. No new outside models approved yet.

## W124 and source screening

Inspected 17 decoded artist GLBs, their material slots and bounds. The Aventador has no door animation or separately named doors. The lowered LC500 and modified A80 have no stock option in these files. Keep their configurations. Added frontend/tools/detail-w124.mjs, registered 9e552a5ecd and updated both credits. Preserved the original 622d6921d7. New meshes use surface probes against its actual panels. Still unfinished pending visual review. The 22 prior study GLBs, source, manifests and previews are backed up under .local/w55/previous. Next update distinct geometry and verify fresh previews.

## Profile and preview batch

Modified the 22 study sources in frontend/tools/body-stations.mjs and build-prototypes.mjs and regenerated the affected GLBs and studies.json. Each generation now has explicit shoulder and roof widths, pillar positions, crown, setbacks, wheel style, window openings and cabin geometry. Still prototype quality. First exported W124, E39 and W211 images inspected. W124 has visible doors, seals, seats and glazing. The studies still have stylized lamps and angular panels. All 39 distinct WebPs and cards refreshed under the new shared camera, lighting and fingerprint scheme. Output in .local/w55/preview.txt. TypeScript passed. First lint found a ref mutation in scene.tsx. Extracted the canvas copy routine and queued a rerun. New tests in vehicles/browser.py measure default, recolored and phone frames in both directions, with separate captures per batch under .local/w55/current. Added interrupted load and rapid switching in customization/browser.py. Next verify the unit and geometry results, then run the isolated build and Chrome tests. Existing server on 8000 stays untouched.

## First Chrome run · build oJQ7wow-g23Q7cWe1SLHm

Django checks, strict OpenAPI, migration checks and 45 tests passed. ESLint, typecheck, production build, 49 JS tests and preview freshness passed. Added more vertical and attribution checks to rerun after Chrome. Added local gallery tool studio-review.mjs and updated README, vehicle-assets.md, vehicle-visual-qa.md and Wave 4 guide. Browser setup uses 3015 and 8015 with test_gx_w55_review. Existing viewer, navigation, regional search, variant selectors, upload, GLTF, G80 and fallback passed. New interrupted-load test errored and the first three groups failed after saving the paired screenshots. Do not count these as passed. See .local/w55/browser.txt and targeted diagnostic probe.txt. Next diagnose the post-batch assertions, fix them and rerun affected groups.

## Context and cancellation diagnosis

The isolated probe on port 8016 pinpointed a redundant support check on the second vehicle (four contexts for two GLBs). The diagnostic stack in .local/w55/ctx.txt identified two detached probe canvases. Ignore old-canvas loss events during disposal and recheck actual GPU capability only on explicit recovery. Changed car-3d-viewer.tsx and vehicle-presentation.tsx. The interrupted-request test tried to abort a request already canceled by the viewer. Check the browser's requestfailed event instead. The existing browser.txt run still targets oJQ7wow-g23Q7cWe1SLHm. Groups 01–06 captured their views but failed the context limit. Rerun the affected tests on a new build. Sync-previews now updates a registered asset's content version on replacement and has a read-only CI check. Do not promote results until the new run passes.

## Eight groups captured

The old browser build reached 586 raw captures through group 08. No successful group checkpoints yet due to the redundant context check. The context probe fix is in source, pending build. Inspected the M4 painted still, E60 pair and new W124 side and front three-quarter views. W124 visibly improved and still has rough wheel openings. Additional Opel, X5, GR86 and Hyundai listings are unavailable through the authorized local index. No model substitution. Next finish the old run for its remaining captures, rebuild on port 3015 for 8015, rerun with --failfast and check the context metrics.

## 27 December · Resumed build and initial checks

No recovery or branch change. The interrupted production rebuild completed with ID -_uzgLRCP_-RLN1ZfnocY. Its test API is 8015. The previous 24-test run had nine excess probe counts and one duplicate request cancellation. The first run on the rebuilt frontend caught an Astra frame changing during capture (.local/w55/resume27.txt). Wait for two identical live frames before switching and keep the original comparison limits. Group 08, the rapid-switch/interrupted-request case and fallback recovery all passed (.local/w55/focus27.txt). Three GLBs, four WebGL contexts and no console or request errors. Added exact interior and restored-frame comparison metrics plus a completed-code guard in backend/vehicles/browser.py. All groups are rerunning under catalog27.txt with fresh pairs and existing unchanged camera-angle stills. Reviewed the 55 public thumbnails. Some licensed source photos contained visible registration marks. Next neutralize those numbers on public cards, check all comparisons, rerun final tests and rebuild with the normal API.

## Privacy and browser measurements

The first two groups passed the context and comparison checks. All 27 interior pairs matched exactly both ways. Three-dimensional content stayed the same while the painted full-stage snapshots differed at the outer rows. Reviewed .local/w55/thumbs27.jpg and thumbs27-clean.jpg. The new photo-privacy.mjs step in sync-previews.mjs masks eight registrations visible in source photographs using the original plate coordinates. No user input is read. The originals stay unchanged. Saved SHA-256 snapshots of the 124 public studio images for comparison across private tests. Added a same-variant two-owner regression in backend/garage/tests.py to verify private no-store headers and shared catalog isolation. Continue groups 03–10 and validate the new checks.

## 27 December · Halfway through the catalog

Groups 01–05 wrote new checkpoints for 30 rows. All 66 pairs on the first 22 mapped rows have identical lossless interiors in both directions. Maximum full-stage difference so far 0.386% of pixels, concentrated at the stage edge. One context for support detection above the vehicle count per page, no catalog network or console errors. Group 05 includes the LC 500. Its low front splitter projects below the tires. Test the tire baseline at the projected wheel column and keep the separate full-height assertion and all existing tolerances. Frontend tests passed 49/49. Django passed 46/46 including the separate-owner cache regression. Database migrations through vehicles.0005 applied. Strict schema validation passed.

Local HTTP settings raised W004 and W008 under the extra deployment check. Exposed optional HTTPS redirect and HSTS settings in Django, the sample environment and Compose. No local values changed. A synthetic secure testserver passed the strict check and returned HTTP 301, HTTPS 200 and the configured HSTS header. Real proxy, certificate and domain policy verification remain deployment work.

## 27 December · Groups 06 and 07

Both groups wrote checkpoints with 4 + 6 GLB loads and 5 + 7 contexts. All 96 measured interiors remain identical. Frontend lint with zero warnings allowed, type generation, TypeScript, read-only preview validation and Compose configuration passed. Compared all 124 public images to review27-clean.json after the privacy unit tests. No changes. Added a reduced-motion frozen-canvas test in customization/plate_browser.py to cover a confirmed edit on the M4 zoomed rear view. Rerun this alongside the remaining browser tests. No production switch applied.

## 27 December · Groups 08 and 09

Fresh Astra, Vectra, 911, Model 3, Toyota and BRZ automatic runs. Both checkpoints passed their assertions. All nine groups affected by the old capability probe now have 120 passing comparisons, 40 model requests and 49 total contexts on nine pages. No failed assets or console errors. The original Chrome profile was never reused. The final Django suite with the optional deployment settings passed 46/46 in 32.570s. Await group 10 and the remaining non-catalog tests before final review.

## 27 December · Catalog exit and inspection

catalog27.txt returned OK, 10 groups in 1331.004 seconds. 59/59 variants, including 18 with only photography. 123/123 fresh paired views matched inside the stage and after restoring 3D. Total 51 contexts for 41 requests on ten pages. No network or console errors in the catalog. Generated and inspected batch-01.jpg through batch-10.jpg. Gallery index.html links 692 captures including reused auxiliary angles and source-photo views. Regenerated wave5-vehicle-assets.md and wave5-armenia-catalog.md. The 25 Armenian priorities still contain 22 approximate studies, two licensed exteriors and one unfinished licensed W124. Preserve the explicit status labels. M4 framing passed in regression27.txt with desktop 73.1%, 820px tablet 74.2% and 390px phone 74.0%.

## 27 December · Private studio and existing data

The M4 livery and framing test, reduced-motion confirmed plate test, viewer, GLTF manifest, unmapped vehicle, catalog photo, private photo and side-view tests passed. The new M4 check compares the same paused rear canvas during and after an edit. A draft preserved the image, a successful confirmation changed it, restoring the live scene matched the prior zoomed view and the GLB request count held. Reviewed the front/rear screenshots, editor, GR86 catalog projection and uploaded desktop and phone fixtures. Read-only PostgreSQL inspection via the variant serializer confirmed 59 previews for 59 codes across 21 makes with zero admin overrides. The existing local dev servers remain on 3000 and 8000.

## 27 December · Final local verification and handoff

All 24 distinct Chrome tests passed on the isolated production build. Logs in `.local/w55` include `focus27.txt` (rapid switching, interrupted GLB, fallback recovery and an extra group 08 run), `catalog27.txt` (10 groups) and `regression27.txt` (12 other tests). Count group 08 once. The earlier failed runs remain for diagnosis. The suite exercised Chrome on Windows including reduced motion and emulated mobile widths. It did not certify physical devices or other browsers.

| Final check | Result |
|---|---|
| Django unit and integration | PASS 46/46, unit27final.txt |
| Django checks, unapplied migrations, migration drift, strict OpenAPI | PASS |
| Node tests | PASS 49/49, jsfinal27.txt |
| ESLint, TypeScript, preview freshness | PASS, lint27.txt, type27.txt, previews27.txt |
| Isolated browser verification | PASS 24/24 distinct, no skipped tests |
| Normal production build | PASS, production27.txt, ID `VoRCKTM_QZOaIs-vWbcLq` |
| HTTP smoke | PASS for seven HTML routes, the exact Django health response and all 55 public thumbnails |
| Public image integrity | PASS, 124 WebP hashes unchanged after the private tests and normal build |
| Compose configuration | PASS with `docker compose config --quiet`. No container deployment performed |
| Strict deployment check | Local HTTP defaults flag W004 and W008. PASS in a separate simulated HTTPS process. Live deployment remains unverified |

The final build contains the normal API address and no isolated test API address. The regular local API was offline during the initial smoke check. A temporary Django process returned HTTP 200 and the expected health payload. Temporary processes have stopped. No local secrets or existing database records were edited. Node 24 emitted a non-blocking module-type detection warning for the tooling's TypeScript imports.

The inventory covers 59 database variants. Only the BMW M4 G82 is the approved visual reference. W124 and R8 still need modeling work. The 22 studies remain prototypes and 18 rows have only photos. See [vehicle visual QA](vehicle-visual-qa.md) for the measurements and [SECURITY](SECURITY.md) for release checks. For the 22 January target, review the pending upstream difference, run CI and staging against the release revision, verify TLS and private caching at the edge, production email and shared throttling, and test real phones and GPUs. Confirm release scope and asset approvals. No Wave 6 work or Git publication. Full working-tree list including recovered changes in `.local/wave5/worktree.md`.

## 27 December · Strict Mode follow-up

The production run above did not exercise development-only effect replay. Preserve the manual fix in `frontend/app/garage/studio/car-3d-viewer.tsx`. Delaying the start by one task lets React cancel a replayed setup before Three.js registers its URL. Real requests still use the loading manager's abort signal. The original viewer file was unchanged throughout this follow-up.

Added `customization.browser.ModelLoadingBrowser` and a development check in the workflow. The browser records setup, cleanup and setup on the same stage in development. It observes real fetch signals, verifies one GLB per mount, checks for visible detail inside the rendered vehicle, switches modes and returns to every vehicle. It covers M4, W124, W211 and E39 with a confirmed AM plate and saved metallic paint on the M4. The separate interruption test checks the zoomed rear camera over four switches, cancellation of a blocked request and successful retry. See the README for local commands.

The first production Chrome group returned nine passes and a timeout waiting to click 2D after a canvas appeared. A canvas can exist before drawing finishes. The new test checks actual rendered detail before switching. No click was forced and the timeout was unchanged. The updated Chrome test passed alone and again after the glTF case, followed by the interruption test. The reduced-motion registration hydration warning was resolved by using CSS for the form entrance. Next.js now recognizes the existing smooth-scroll preference on route changes.

Local evidence is in `.local/fix55`. The optimized production build is `JHKNIU2z7eRyisUwG4JXR`. No models or previews were regenerated. The earlier catalog-wide results are historical. This follow-up targets loader replay, cancellation, viewer controls, paint, plates, account navigation and the four named models. Physical devices and hosted CI remain unverified.

The final rendered-detail regression passed in Chrome and Firefox in both development and production. The four independent runs checked eight mounts apiece. See devframes.txt, devffframes.txt, prodframes.txt, prodffframes.txt and prodrepeat.txt. Rapid switching and interrupted requests passed in all four combinations. Chrome also passed the M4 confirmed plate checks in both modes, production livery and framing checks, and both account tests. Unit results were 46/46 Django and 49/49 frontend. Lint, type checking, preview freshness, migration consistency, OpenAPI and the optimized build passed. A Three.js clock deprecation notice remains in development.

The fetched Wave 5 tip 01c5ce5 is one commit ahead of the current 0ac8acb. Use the local review plan in `.local/fix55/GIT-PREPARATION.md` only after approval. Keep the original checkout, its local settings and retired prototype archive intact. No Git reconciliation has been performed.
