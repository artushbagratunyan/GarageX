# Wave 5 recovery log

## 2026-12-23 · Recovery

Working branch `feature/wave5-vehicle-specific-3d-models`, HEAD `0ac8acb`. The initial index and tracked checkout were clean. The local tracking ref contained the interrupted work at `01c5ce5`. Recovered only its 67 backend and frontend changes into the working tree. No index or branch change. Leave the existing untracked VS Code settings and start-backend.ps1 alone. Do not repeat recovery.

Recovered vehicle registry, catalog importer, admin, serializers, image references, studio, catalog controls and tests, plus CC BY 4.0 AMG GT, Aventador, Challenger, Civic FK8, Huracán and Skyline GLBs via Objaverse. Exact creator, source, changes and checksums live in each frontend/public/models/*/CREDITS.txt. BMW M4 predates Wave 5. These files need visual review. See git diff --name-only HEAD 01c5ce5 -- backend frontend for the recovery manifest.

## Catalog and clearance audit

The local PostgreSQL catalog has 34 stable codes. Baseline check, migration dry run, 39 Django tests and 15 JS tests passed. The baseline JS suite printed negative Civic and Huracán rear clearances without asserting them. Updated studio_assets.json and tests/catalog-models.mjs to correct and enforce this. Added 27 image projections in photo-geometry.ts and photo-stage.tsx. Extended registry.py, vehicles/tests.py, types.ts, scene.tsx, model.ts, car-3d-viewer.tsx and customization/browser.py for versioning, lighting, floor, zoom, FOV, rear quarter and default presets.

Objaverse metadata search and candidate GLBs are in ignored .local/w5. Source URLs use https://huggingface.co/datasets/allenai/objaverse/resolve/main/ and path from each .meta file. Only cleared exports belong in public. Next inspect candidates, verify corrected geometry, run the catalog browser matrix, document visual findings and re-run all checks.

## Sourcing and implementation

Screened all 160 Objaverse metadata partitions. Examined candidate renders and material assignments. Rejected mislabeled early Hyundai i30, pre-S550 Mustang, modified wrong wheels/body generation, suspicious game internals, and restricted listings. Working CC BY candidates with exact .meta source IDs are d9210cb, c8cd27c, 86f6095, 7bb418c, 3f6118d and e56f674. Ignored .local/w5/convert.mjs and calibrate.mjs prepare exports. No project dependency additions. Added vehicles/browser.py and CI coverage, plate tests, sourced optional performance field and vehicle information display. Next run migration checks, register cleared exports, inspect real browser renders, verify all suites and write inventory.

## Export

Published six local CC BY GLBs and CREDITS.txt under frontend/public/models/{gt-r-r35,audi-r8-4s,rs6-c8,gr-supra-a90,supra-a80,lc-500}. 13 distinct models, 15 codes, 19 photo-only variants. Registry now has content versions. Corrected tread contacts before compression. Created additive vehicles.0004_vehiclevariant_performance and seeded GR86 output only with Toyota USA evidence. Pending final build, test, browser and migration results.

## 2026-12-24 · Updated Armenian priorities

Supersedes the counts above. The first production build, lint, typecheck and 22 JS tests passed. Migration 0004 applied and imported twice. Initial backend run found an old count assertion, and an interrupted browser matrix needed URL normalization. Re-run both for the expanded set.

Imported 3 additional licensed GLBs with source and author in their CREDITS.txt (W124, W212, M3 E46 coupe). Created editable source profiles and 23 distinct Meshopt prototype exports in frontend/tools and public/models/studies. The uncompressed batch was 119,973,860 bytes, compressed 9,435,568 bytes. Processed 28 original images via local segmentation, keeping all sources. Database input in armenia.json. Next finalize transparent renders and overlays, extend vehicle selection and energy fields, migrate, re-test and inspect browser evidence. Full Armenian expansion remains a separate tracking list.

## Resumed after revised geometry

Detected all 23 stale still versions and regenerated just those previews. Moved the Astra G front mount closer after an edge sample failed. Final camera profile, image overlays, catalog controls and technical fields wired. Migration 0005 alters preview path validation. Applied safely and imported twice. PostgreSQL confirmed 59 rows with 41 mappings. Matrix now compares normalized image paths. Next verify alpha and hashes, run full checks and browser tests, inspect screenshots and record outstanding limitations.

## First live studio inspection

Production build, lint, typecheck, Django checks, migrations, schema validation and 41 Django tests passed. Fixed the missing source in a framing test and confirmed 48 JS passes. In Chrome, the first 15 models reached the paint and phone checks. The W212 timed out clicking 2D immediately after resizing. Changed the test to switch directly on mobile and inspect that view too. Golf IV screenshots showed a size and centering shift between modes. Matched the still projection to the orbit camera and added a regression test. Rebuild and run the entire matrix, then review the remaining captures. Test output lives under `.local/w5` and screenshots under `.local/wave5`.

## 2026-12-26 · Resume

Existing build and 49 JS tests passed. The last browser run stopped after 29 desktop stills and 19 GLBs with no final result. Hash audit passed for all 39 GLBs. Verified alpha extremes for 30 cutouts, 39 renders and 55 thumbnails. The first 25 have two licensed models and 23 original prototypes. Added six-row Chrome tests in backend/vehicles/browser.py. Reuse screenshots only on an unchanged build. Run vehicles.browser.CatalogStudio.test_batch_01 through test_batch_10 with GARAGEX_GARAGE_SCREENSHOTS=1. Only successful batches write .local/wave5/batch-NN.txt. Next inspect each group and run the existing regression suite. No repeated recovery or reimport.

## 2026-12-26 · Catalog and studio controls

PostgreSQL confirmed 59 variants, 21 brands and 41 mappings. Django check, migration check, migration consistency and strict OpenAPI validation passed. A regional search test exposed false matches for Li Xiang. Updated vehicles/views.py, vehicles/tests.py, garage/browser.py and catalog-cards.tsx. All 42 Django tests passed in the dedicated review database. First 18 rows passed Chrome checkpoints 01–03. The prior W212 run reached phone and still views. Contact sheets in .local/wave5 show approximate glass, lights and interiors on the prototypes and unfinished W124. README, CATALOG, GARAGE, the Wave 4 guide and wave5-armenia-catalog.md now reflect current coverage. The market list tracks 281 requests including overlapping families and aliases. Next finish the Chrome groups, validate changes in car-3d-viewer.tsx, studio.css and photo-stage.tsx on the rebuilt frontend, then finish credits and the inventory.

## 2026-12-26 · Pre-Highland Model 3

New licensed 183,756-byte GLB by itsvipergfx via Objaverse, CC BY 4.0. See frontend/public/models/model-3-pre-highland/CREDITS.txt. Kept the prior GLB in models/studies and source profile in frontend/tools, archived its manifest and stills in frontend/tools/retired. The Model 3 code is unchanged. Updated studio_assets.json, studies.json, renders.json, tools, vehicle tests, catalog credits, preview, thumbnail, and README. The generator skips licensed codes. Only Tesla assets were regenerated. Floor, wheels, paint and clearance checks passed on the new model. Active coverage is 17 licensed + 22 original prototypes, with 18 photo-only catalog variants. First 25 have 3 licensed and 22 prototypes. Prius scan 2009331 includes road and fused materials, RS7 bb5bf38 is an older body, Vectra A 4029f96 has unresolved third-party material provenance. Do not retry them without new evidence.

Browser groups 01–04 and 06–08 passed against the prior build. Group 05 had errors on the two Kias during concurrent processing. Check .local/w5/matrix4.txt. Next rebuild, check both Kias and Tesla first and finish the new phone and image comparison pass. Recheck aggregate tests and update the ledger.

## 2026-12-26 · Framing and repeatability

Both Kias and the new Tesla passed Chrome groups 05 and 08 on the next build. Verified Tesla front and rear appearance. The pre-Highland model lacks fine door detailing. The Optima still and orbit differed in width by about 90 px. Found an extra bottom inset in presentation.css and a difference in projection distance. The live camera and offline renderer now share the same nine-unit eye distance and silhouette scale for matched renders. Other manifests retain their configured camera behavior. Updated model.ts, scene.tsx, photo-geometry.ts, photo-stage.tsx, car-3d-viewer.tsx, vehicle-presentation.tsx, studio.css, presentation.css, render-stills.mjs and tests. JS 49/49 passed including 39 GLB projections compared with decoded WebP alpha at four sizes, with a width tolerance of 0.6% of the viewport. Current screenshots are in .local/wave5/verified. Keep .local/wave5 for comparison. The current full26.txt browser run targets the preceding build. Next rebuild for the shared projection, verify screenshots and the full regression suite, update docs/wave5-vehicle-assets.md and inspect the final Git diff.

## 2026-12-26 · Photo inspection

Reviewed 16 distinct temporary photo sources (.local/w5/photo_check.png). A detached spot on the Porsche GT3 RS was the endplate of its missing wing. Restored the wing, window and mirror from the original licensed image using an explicit outline in frontend/tools/catalog-images.mjs. Adjusted the plate quadrilateral in photo-geometry.ts, regenerated only this cutout and its thumbnail, and added source-size and wing checks in backend/vehicles/tests.py. Inspect .local/w5/gt3_recovered.png. The Corvette source remains a high angle, and reflections from the original photos remain visible. Next run the final checks and reshoot the updated Porsche and camera views.

## 2026-12-26 · Final build

All 43 Django tests passed in a dedicated database (.local/w5/unit26.txt). Browser run full26.txt passed 21 of 23 including all 59 catalog entries. Unmapped G80 returned the correct image as an absolute URL. Compare the resolved src in backend/customization/browser.py. The M4 measured 62.8% on that build. Final build includes the camera and Porsche corrections above. Production build, ESLint, TypeScript and 49 JS tests passed (.local/w5/{build,lint,type,test}26.txt). Existing checkpoints preserved in .local/wave5/before-camera. Next inspect the fresh run in .local/w5/final26.txt with GARAGEX_REUSE_CAPTURES=0 and its new WebGL context guard. Review updated screenshots under .local/wave5/verified before promoting status. Coverage and credits unchanged.

## Wave 5 baseline recovered · 26 December

The interrupted process actually finished. Build iVFK9fTMPLvJMoUjLM_G- passed 23/23 Chrome tests (.local/w5/final26.txt). All 59 codes have fresh checkpoints 01–10, 528 captures and reviewed contact sheets in .local/wave5/verified/index.html. The M4 measured 73.1% with and without the panel and 74.0% on mobile. The G80 correctly displayed only its still. Kia and Tesla projections align. The GT3 RS wing is present. All 43 Django and 49 JS tests passed. Updated wave5-vehicle-assets.md and wave5-armenia-catalog.md. These are studio checks. The prototypes and W124 still need bodywork. The Wave 5 image mode leaves saved paint behind. See [Wave 5.5](wave5-5-progress.md) for the next work.

## 27 December · Wave 5.5 local checks

The [Wave 5.5 record](wave5-5-progress.md) supersedes the previous image-mode limitation for a ready renderer. All 41 mapped variants passed default, painted and mobile comparisons in Chrome. Original images remain the fallback when rendering is unavailable. See [visual QA](vehicle-visual-qa.md) for limits and measurements.
