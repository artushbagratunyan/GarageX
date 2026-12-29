# Wave 5.6 next tasks

**Updated 2026-12-30 · Target launch January 22, 2027**

[Project status](PROJECT_STATUS.md) identifies the verified revision, catalog codes and stock renders. [AGENTS.md](AGENTS.md) defines the working rules. This is a proposed sequence for improving exterior realism. Interior View is postponed. Wave 6 remains out of scope.

## Handoff

- [x] Verify the `dev` merge, create `feature/wave5-6-model-quality` locally, inspect the catalog and studio, and prepare the three root documents.
- [x] Obtain user approval to commit and push only `AGENTS.md`, `PROJECT_STATUS.md` and `NEXT_TASKS.md` on the feature branch.
- [x] Verified the primary repository on `feature/wave5-6-model-quality`, baseline `05cc7836`, against the remote on 2026-12-30. Keep the existing local asset experiments and user files in place. See [progress](docs/wave5-6-e39-w211.md).
- [x] Preserved the original renders, sources and the intermediate E39. Compared the two local candidates with their earlier studies and recorded limitations.

- [x] Restore opt-in orbit beside Views. Verify Play, Pause, manual interruption, presets, reset, fullscreen, vehicle changes and 2D freeze in Chrome.
- [x] Test [TRELLIS.2](docs/wave5-6-trellis.md) without changing the production catalog. Keep the three generated examples out of production.
- [ ] After the free quota resets, request only the remaining W211 using the masked public-domain E320 photo. Check both the provider terms and the actual output before considering any use. Keep all supplier test files local.
- [ ] Reject automatic paint masks that recolor lamps or leave patches. Require independent glass, tire and trim geometry, accurate dimensions and visual approval. W140 needs corroborated year and wheelbase before catalog work.

## Vehicle priorities

| Vehicle | Next action | Decision needed before integration |
| --- | --- | --- |
| **Mercedes W211** | Verify the source rights chain for the body and wheels. Confirm whether the sport body, exhaust and wheels are suitable for a representative 2005 E320. | Keep local and unfinished pending evidence and visual approval. |
| **Mercedes W124** | Review the local 1,976,500-byte eight-hole wheel trial for the 1994 E320 sedan. Compare wheel openings, wheel seating, doors, glazing and trim against the current `detailed.glb`. Preserve the credited input shell and its [derivative history](frontend/public/models/e-class-w124/CREDITS.txt). | Demonstrate a visible improvement from several angles. Keep the unfinished label pending review. |
| **Mercedes W140 S600** | Establish the exact market, year, model designation, wheelbase, body, engine and transmission from documented sources. Check for a matching free exterior. | Confirm the variant before assigning a new stable code. Plan the catalog entry, source citation, preview, credits and coverage tests together. Never borrow another S-Class model. |
| **BMW E39** | Review the dedicated 530i against the matched photos, including door and trunk highlights and lens detail. | Keep the prototype flag pending visual approval and a device test. |

**Next visual review** — Compare the local 530i, W124 trial and restored W211 against matching photographs. Check real phone performance, W211 provenance and exact trim. The user authorized verified redistribution-safe feature changes only. No merge or release is approved.

## Before changing a model

1. Record the exact source URL, creator, title, acquisition date, license and link, permitted uses, required notices, revisions, modifications and source/export SHA-256. Check third-party branding and texture provenance separately. Exclude paid, noncommercial-only, extracted or unclear assets. Follow [the asset guide](docs/vehicle-assets.md).
2. Inspect the exported geometry, normals, UVs, scale, orientation, wheels, lens materials and body paint slots. Compare size and load cost with the current file. Validate the self-contained GLB and check it on a phone before sign-off.
3. For a compatible replacement, preserve the variant code and the `asset_id` used by saved paint. Plan incompatible changes explicitly. Register each code once across `studio_assets.json` and `studies.json`. A prototype moving to the artist registry must leave the study registry. [The prototype builder](frontend/tools/build-prototypes.mjs) skips registered artist codes and rewrites the studies batch.
4. Calibrate `plateFront` and `plateRear` independently. Update versions, per-model and [catalog credits](frontend/public/catalog/credits.txt), stock renders, projected front plate coordinates, thumbnails and [inventory](docs/wave5-vehicle-assets.md) together. Refresh previews only when authorized. Review all generated changes.
5. For the W140, review the [importer](backend/vehicles/management/commands/import_catalog.py) before choosing a data source. A new code in `armenia.json` without a photo reference currently requires an entry in `renders.json` at import time. Check counts and status assertions in [vehicle tests](backend/vehicles/tests.py), [garage tests](backend/garage/tests.py) and [browser batches](backend/vehicles/browser.py). Replacing an existing prototype can change classification without increasing the number of variants.

## Acceptance checks

The primary workspace passed the local test runs described in [project status](PROJECT_STATUS.md). The unchecked items below remain release gates across the complete catalog, including physical phone review. The TRELLIS.2 outputs failed the visual and material gates.

- [ ] Compare front, rear, both sides and three-quarter views on desktop and mobile under the same lighting. Check the stationary camera, roughly 73% desktop framing, tire contact, reflections and unclipped silhouette. Document remaining defects separately from automated results.
- [ ] Exercise custom HEX, glossy, metallic and matte paint, cancel, save and reload. Check that glass, badges, lights and wheels retain their materials. Verify M4 solid and M Performance modes.
- [ ] Use a synthetic Armenian plate with leading zeroes. Check draft, confirm, cancel and removal at both ends and in 2D. Verify zoom, camera, paint and confirmed plates survive the 3D → 2D → 3D switch. Keep private frames out of shared images.
- [x] Run frontend lint, typecheck, tests, read-only preview verification and an authorized build. Include [geometry and clearance tests](frontend/tests/catalog-models.mjs). Follow the [README verification steps](README.md#verification) for isolated Django and browser checks when database use is in scope. Cover catalog batches, fallback, Strict Mode replay, interrupted loads and retry.
- [x] Record the revision, verification limits and visual decision in [PROJECT_STATUS.md](PROJECT_STATUS.md). Update this queue after each completed task. Leave unresolved candidates clearly labeled and report the next dependency.
