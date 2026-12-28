# Wave 5.6 next tasks

**Updated 2026-12-28 · Target launch January 22, 2027**

[Project status](PROJECT_STATUS.md) identifies the verified revision, catalog codes and stock renders. [AGENTS.md](AGENTS.md) defines the working rules. This is a proposed sequence for improving exterior realism. Interior View is postponed. Wave 6 remains out of scope.

## Handoff

- [x] Verify the `dev` merge, create `feature/wave5-6-model-quality` locally, inspect the catalog and studio, and prepare the three root documents.
- [x] Obtain user approval to commit and push only `AGENTS.md`, `PROJECT_STATUS.md` and `NEXT_TASKS.md` on the feature branch.
- [ ] On the next computer, follow the [cross-device procedure](PROJECT_STATUS.md#resume-on-another-computer). Verify the checked-out commit against the remote feature branch before continuing.
- [ ] **First proposed quality task** — compare candidates against the existing renders using the M4 for overall detail and the R8 for surface reflections and contrast. Keep the R8's missing mirrors and simplified cockpit on record. Prepare a shortlist with evidence and unresolved issues before changing assets.

## Vehicle priorities

| Vehicle | Next action | Decision needed before integration |
| --- | --- | --- |
| **Mercedes W211** | The premium restoration is on the home computer per the user. When the user makes it available, inspect only the intended export and its source, author, license, checksum and change record. Compare against the tracked 2005 E320 sedan prototype. | Confirm the exact body and year, redistribution rights, material separation and plate fit. Keep the current prototype intact while evidence is missing. |
| **Mercedes W124** | Seek a more realistic 1994 E320 sedan. Compare wheel openings, wheel seating, doors, glazing and trim against the current `detailed.glb`. Preserve the credited input shell and its [derivative history](frontend/public/models/e-class-w124/CREDITS.txt). | Demonstrate a visible improvement from several angles. Keep the unfinished label pending review. |
| **Mercedes W140 S600** | Establish the exact market, year, model designation, wheelbase, body, engine and transmission from documented sources. Check for a matching free exterior. | Confirm the variant before assigning a new stable code. Plan the catalog entry, source citation, preview, credits and coverage tests together. Never borrow another S-Class model. |
| **BMW E39** | Compare a matching 2002 530i sedan with the prototype. Prioritize the grille, lamp housings, hood and fender transitions, wheel design and stance. | Choose a documented replacement or an original modeling pass if sourcing falls short. Retain the prototype label until reviewed. |

**If the W211 export is unavailable, start with W124 and E39 sourcing.** [Prior screening](docs/vehicle-visual-qa.md#sourcing-decisions) lists W124 and E39 leads that were never acquired or cleared. Recheck any lead from the original source. A listing, a free download or a dimensional reference alone is insufficient.

## Before changing a model

1. Record the exact source URL, creator, title, acquisition date, license and link, permitted uses, required notices, revisions, modifications and source/export SHA-256. Check third-party branding and texture provenance separately. Exclude paid, noncommercial-only, extracted or unclear assets. Follow [the asset guide](docs/vehicle-assets.md).
2. Inspect the exported geometry, normals, UVs, scale, orientation, wheels, lens materials and body paint slots. Compare size and load cost with the current file. Validate the self-contained GLB and check it on a phone before sign-off.
3. For a compatible replacement, preserve the variant code and the `asset_id` used by saved paint. Plan incompatible changes explicitly. Register each code once across `studio_assets.json` and `studies.json`. A prototype moving to the artist registry must leave the study registry. [The prototype builder](frontend/tools/build-prototypes.mjs) skips registered artist codes and rewrites the studies batch.
4. Calibrate `plateFront` and `plateRear` independently. Update versions, per-model and [catalog credits](frontend/public/catalog/credits.txt), stock renders, projected front plate coordinates, thumbnails and [inventory](docs/wave5-vehicle-assets.md) together. Refresh previews only when authorized. Review all generated changes.
5. For the W140, review the [importer](backend/vehicles/management/commands/import_catalog.py) before choosing a data source. A new code in `armenia.json` without a photo reference currently requires an entry in `renders.json` at import time. Check counts and status assertions in [vehicle tests](backend/vehicles/tests.py), [garage tests](backend/garage/tests.py) and [browser batches](backend/vehicles/browser.py). Replacing an existing prototype can change classification without increasing the number of variants.

## Acceptance checks for authorized implementation

- [ ] Compare front, rear, both sides and three-quarter views on desktop and mobile under the same lighting. Check the stationary camera, roughly 73% desktop framing, tire contact, reflections and unclipped silhouette. Document remaining defects separately from automated results.
- [ ] Exercise custom HEX, glossy, metallic and matte paint, cancel, save and reload. Check that glass, badges, lights and wheels retain their materials. Verify M4 solid and M Performance modes.
- [ ] Use a synthetic Armenian plate with leading zeroes. Check draft, confirm, cancel and removal at both ends and in 2D. Verify zoom, camera, paint and confirmed plates survive the 3D → 2D → 3D switch. Keep private frames out of shared images.
- [ ] Run frontend lint, typecheck, tests, read-only preview verification and an authorized build. Include [geometry and clearance tests](frontend/tests/catalog-models.mjs). Follow the [README verification steps](README.md#verification) for isolated Django and browser checks when database use is in scope. Cover catalog batches, fallback, Strict Mode replay, interrupted loads and retry.
- [ ] Record the revision, verification limits and visual decision in [PROJECT_STATUS.md](PROJECT_STATUS.md). Update this queue after each completed task. Leave unresolved candidates clearly labeled and report the next dependency.
