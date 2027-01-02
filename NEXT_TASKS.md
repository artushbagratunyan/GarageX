# Wave 5.6 next tasks

**Updated 2027-01-02 · Target launch January 22, 2027**

[Project status](PROJECT_STATUS.md) identifies the verified revision, catalog codes and stock renders. [AGENTS.md](AGENTS.md) defines the working rules. This is a proposed sequence for improving exterior realism. Interior View is postponed. Wave 6 remains out of scope.

## January 2 handoff

- [x] Verify the remote baseline `53a10c9520fa93bf6e7fb1c49de4ae1fbacb7a56` on `feature/wave5-6-model-quality` and preserve existing work.
- [x] Check the E39 (`a5823c0190`) and W124 (`b0d0bc8634`) versions, the four derived WebPs and the original shared W211 mapping in a separate checkout.
- [x] Confirm the 520 × 112 AM ratio, RS6 clearance, unchanged RU and US artwork and saved plate placements. Review the [verification results](docs/wave5-6-quality-progress.md).
- [x] Record owner visual approval of the refinements following the 106-pair comparison.
- [ ] Review the pull request and required GitHub checks against `dev`. Keep merge and deployment subject to separate approval.
- [ ] Repeat on physical phones before release. The restored W211 requires documented component rights and exact trim verification before any publication.

## Handoff

- [x] Verify the `dev` merge, create `feature/wave5-6-model-quality` locally, inspect the catalog and studio, and prepare the three root documents.
- [x] Obtain user approval to commit and push only `AGENTS.md`, `PROJECT_STATUS.md` and `NEXT_TASKS.md` on the feature branch.
- [x] Verified the primary repository on `feature/wave5-6-model-quality`, baseline `05cc7836`, against the remote on 2026-12-30. Keep the existing local asset experiments and user files in place. See [progress](docs/wave5-6-e39-w211.md).
- [x] Preserved the original renders, sources and the intermediate E39. Compared the two local candidates with their earlier studies and recorded limitations.

- [x] Restore opt-in orbit beside Views. Verify Play, Pause, manual interruption, presets, reset, fullscreen, vehicle changes and 2D freeze in Chrome.
- [x] Test [TRELLIS.2](docs/wave5-6-trellis.md) without changing the production catalog. Keep the three generated examples out of production.
- [x] Permanently close TRELLIS.2 and Turbo, including the W211 retry. Preserve private research only.
- [x] Use independent, vehicle-specific surfaces for local studies. Register the original long-wheelbase 1997 US S 600 as a prototype.

## January 1 handoff

- [x] Retire the 1997 S600 on `feature/wave5-6-model-quality` from `c597260`. Static catalog and syntax checks passed. The follow-up to `f2f10ae` uses the API error envelope in the saved-record regression test.
- [x] On 2027-01-01, verify all three [CI jobs](https://github.com/artushbagratunyan/GarageX/actions/runs/53074301881) and fast-forward the primary Windows checkout on `feature/wave5-6-model-quality` to `53a10c9520fa93bf6e7fb1c49de4ae1fbacb7a56`. Back up local changes and PostgreSQL, preserve the restored W211 and confirm 59 selectable variants, 41 interactive, 18 photo-only and 21 makes. Verify the retired ID is rejected for new selections and saved entries remain readable. See [local checks](PROJECT_STATUS.md#2027-01-01--primary-windows-checkout).
- [x] Check preview freshness, 55 frontend tests, 48 Django tests and the live Chrome catalog. Confirm W140, V140 and S600 searches return zero. Verify camera controls, My Garage, 3D/2D switching and paint persistence on the four remaining review cars with isolated test data. Open the existing private gallery.
- [x] Repeat four consecutive mouse saves with normal motion in Chrome on isolated data. All four succeeded in the original order. The earlier timeout did not recur. Watch for delays during device review.
- [ ] Review E39, W124, local W211 and AMG GT separately on desktop and a physical phone. Ignore the historical S600 in the private comparison. Production rebuild and physical-device checks were skipped during synchronization. Keep W211 private pending component rights and E320 trim verification.

- [x] Resume on `feature/wave5-6-model-quality` at `0f8c6b3b8793dcf16ba445ff6d73cc332d3fded2`. Preserve previous work, replace intersecting roof geometry, and refine W124, S600 and AMG GT assets. Refresh both public images per car. See [evidence and remaining issues](docs/wave5-6-quality-progress.md).
- [x] Verify all five local vehicles in the primary production build and compare the E39 roof at three elevated angles. Primary checks passed on January 1. See the linked verification record.
- [x] Trace the W211 source listing, author identities, retained components and eight alternatives. Keep the unchanged local restoration separate from the shared study.
- [ ] Obtain the underlying component grants or find a comparable licensed W211. Confirm the exact trim separately. Preserve both author names and all modification notices.
- [ ] Gather the owner's visual decisions and physical-device results before any release decision. Do not merge or begin Wave 6.

## 31 December handoff

- [x] Check local and remote `feature/wave5-6-model-quality` at `90eb5b67aa54630f43319727eb3512d487a20b36`. Recover prior studies without changing any registration.
- [x] Classify all 60 codes in the [quality audit](docs/wave5-6-quality-audit.md) and separate visual approval from rights clearance.
- [x] Reproduce the old camera sampling race and require the current canvas to produce its own view matrix. See [verification](docs/wave5-6-quality-progress.md).
- [x] Verify the primary feature checkout and all 323 backup entries. Integrate the E39, W124, W140 and C190 with matching transparent stills, thumbnails and revision hashes. Preserve the private W211 separately.
- [x] Compare each vehicle through the catalog and My Garage in Chrome, including same-camera history where available, mobile viewport, switch consistency, plates, paint, fullscreen and reloads.
- [ ] Review the repaired E39 roof, W124 pillars and C190 lighting under real phone conditions. Check physical phones, verify trim and resolve commercial brand-use questions before release.
- [ ] Keep the 20 historical replacement cases in the audit open. Assess each exterior separately.

## Vehicle priorities

| Vehicle | Next action | Decision needed before integration |
| --- | --- | --- |
| **Mercedes W211** | Verify the source rights chain for the body and wheels. Confirm whether the sport body, exhaust and wheels are suitable for a representative 2005 E320. | Keep local and unfinished pending evidence and visual approval. |
| **Mercedes W124** | Compare the v8 wheel and optics work against both the registered E320 and the earlier private wheel trial. Inspect handles, A-pillars and bumper corners. Preserve the credited input shell and its [derivative history](frontend/public/models/e-class-w124/CREDITS.txt). | Demonstrate a visible improvement from several angles. Keep the unfinished label pending review. |
| **BMW E39** | Review the dedicated 530i against the matched photos, including door and trunk highlights and lens detail. | Keep the prototype flag pending visual approval and a device test. |

**Next visual review** — Open the private gallery from the primary workspace and compare the three remaining candidates with the real photographs and both approved cars. Give separate decisions per vehicle. Check physical phone performance, W211 provenance and exact trim. Only the feature branch is authorized for publication. No merge or release is approved.

## Before changing a model

1. Record the exact source URL, creator, title, acquisition date, license and link, permitted uses, required notices, revisions, modifications and source/export SHA-256. Check third-party branding and texture provenance separately. Exclude paid, noncommercial-only, extracted or unclear assets. Follow [the asset guide](docs/vehicle-assets.md).
2. Inspect the exported geometry, normals, UVs, scale, orientation, wheels, lens materials and body paint slots. Compare size and load cost with the current file. Validate the self-contained GLB and check it on a phone before sign-off.
3. For a compatible replacement, preserve the variant code and the `asset_id` used by saved paint. Plan incompatible changes explicitly. Register each code once across `studio_assets.json` and `studies.json`. A prototype moving to the artist registry must leave the study registry. [The prototype builder](frontend/tools/build-prototypes.mjs) skips registered artist codes and rewrites the studies batch.
4. Calibrate `plateFront` and `plateRear` independently. Update versions, per-model and [catalog credits](frontend/public/catalog/credits.txt), stock renders, projected front plate coordinates, thumbnails and [inventory](docs/wave5-vehicle-assets.md) together. Refresh previews only when authorized. Review all generated changes.
5. For additions, include a render record or reference photo for the [importer](backend/vehicles/management/commands/import_catalog.py) and exercise selection, counts, paint and [browser batches](backend/vehicles/browser.py). Preserve the original priority order.

## Acceptance checks

The primary workspace passed the local test runs described in [project status](PROJECT_STATUS.md). The unchecked items below remain release gates across the complete catalog, including physical phone review. The TRELLIS.2 outputs failed the visual and material gates.

- [ ] Compare front, rear, both sides and three-quarter views on desktop and mobile under the same lighting. Check the stationary camera, roughly 73% desktop framing, tire contact, reflections and unclipped silhouette. Document remaining defects separately from automated results.
- [ ] Exercise custom HEX, glossy, metallic and matte paint, cancel, save and reload. Check that glass, badges, lights and wheels retain their materials. Verify M4 solid and M Performance modes.
- [ ] Use a synthetic Armenian plate with leading zeroes. Check draft, confirm, cancel and removal at both ends and in 2D. Verify zoom, camera, paint and confirmed plates survive the 3D → 2D → 3D switch. Keep private frames out of shared images.
- [x] Run frontend lint, typecheck, tests, read-only preview verification and an authorized build. Include [geometry and clearance tests](frontend/tests/catalog-models.mjs). Follow the [README verification steps](README.md#verification) for isolated Django and browser checks when database use is in scope. Cover catalog batches, fallback, Strict Mode replay, interrupted loads and retry.
- [x] Record the revision, verification limits and visual decision in [PROJECT_STATUS.md](PROJECT_STATUS.md). Update this queue after each completed task. Leave unresolved candidates clearly labeled and report the next dependency.
