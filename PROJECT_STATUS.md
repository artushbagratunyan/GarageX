# GarageX project status

**2027-01-02 · Wave 5.6 · owner-approved exterior and plate refinements**

The owner approved the E39, W124 and Armenian plate results for publication on `feature/wave5-6-model-quality`. The verified starting revision is `53a10c9520fa93bf6e7fb1c49de4ae1fbacb7a56`. The [verification record](docs/wave5-6-quality-progress.md) covers model versions, clearances, preview matching and browser checks. The shared catalog retains the original W211 study. The S600 remains retired.

The release target is January 22, 2027. A physical-phone review, integration approval and release validation remain separate steps.

### Earlier context

The first stable release target is **January 22, 2027**. Continue in the primary GarageX workspace on `feature/wave5-6-model-quality`. At the start of the December 31 integration, local HEAD and the remote feature tip matched `90eb5b67aa54630f43319727eb3512d487a20b36`. Remote `dev` still matched the merge below. [AGENTS.md](AGENTS.md) and [NEXT_TASKS.md](NEXT_TASKS.md) cover the development rules and follow-up.

## Verified Git baseline

| Item | Evidence on 2026-12-28 |
| --- | --- |
| Repository | [artushbagratunyan/GarageX](https://github.com/artushbagratunyan/GarageX) |
| Integration base | Local `dev`, `origin/dev` and GitHub `dev` matched [`6c9f4b74e9a748ba527f7e88288e638c81dbd9dd`](https://github.com/artushbagratunyan/GarageX/commit/6c9f4b74e9a748ba527f7e88288e638c81dbd9dd) |
| Latest merge | [PR #4](https://github.com/artushbagratunyan/GarageX/pull/4) on 2026-12-27 joined `0ac8acb` and `8963c05`. [GarageX checks](https://github.com/artushbagratunyan/GarageX/actions/runs/52147110321) succeeded on the merge commit. |
| Stable branch | Local and GitHub `main` were at `1d10d72`. The full `dev` history had 23 commits, 13 ahead of `main`. |
| Working branch | Created [`feature/wave5-6-model-quality`](https://github.com/artushbagratunyan/GarageX/tree/feature/wave5-6-model-quality) from the clean `dev` tip. The [integration evidence](docs/wave5-6-quality-progress.md) distinguishes changes for this feature branch from the private W211. Check the live remote for the current tip. |

PR #1 (`c1fd716`) added the foundation. PR #2 (`2449a58`) added accounts. PR #3 (`0ac8acb`) included My Garage (`a253aa0`), 3D customization and plates. PR #4 included vehicle-specific models (`01c5ce5`), the unified studio and the Strict Mode loading fix (`8963c05`).

The [Wave 5](docs/wave5-progress.md) and [Wave 5.5](docs/wave5-5-progress.md) logs describe earlier checkouts. PR #4 supersedes the pending Git reconciliation in the latter. The numbered groups in [Armenian market coverage](docs/wave5-armenia-catalog.md) describe a sourcing backlog. Its “5.6” heading refers to Russian and American vehicles. The current development phase follows the user's exterior-quality brief.

## Resume on another computer

1. Check `git status --short --branch`, `git branch -avv` and `git rev-parse HEAD`. Protect any local work first, especially on the home computer. Untracked files belong to the working directory and can follow a branch switch.
2. Check what GitHub has with `git ls-remote --heads origin dev main feature/wave5-6-model-quality`. Local branches, uncommitted documents and ignored files do not travel with a clone. Do not copy the entire home workspace.
3. Fetch with `git fetch origin`. If only the remote feature branch exists, use `git switch --track origin/feature/wave5-6-model-quality`. If a local branch already exists, compare its history with the remote before resuming. Preserve divergent work. Avoid resetting or recreating an existing branch.
4. Compare `git log --oneline --left-right origin/dev...HEAD` with this baseline. Read the current handoff from the selected branch. Use [README.md](README.md) for machine setup only when needed and authorized.

## User direction and home-only work

- Use the BMW M4 and Audi R8 as visual references. [DESIGN.md](DESIGN.md) names the M4 as the approved benchmark. The R8 remains flagged unfinished. Preserve that distinction during comparisons.
- The restored W211 is linked to the existing E320 code in the local feature checkout. Keep the unfinished label. Confirm upstream geometry rights and exact trim before release. See [review notes](docs/wave5-6-e39-w211.md).
- The [exterior checkpoint](docs/wave5-6-e39-w211.md) distinguishes the earlier E39 and W211 local work from the W124 trial. The [TRELLIS.2 study](docs/wave5-6-trellis.md) is independent of all registered assets. Keep its inputs, comparison gallery, model outputs and validation captures private. The generated vehicles failed visual review. Interior View and Wave 6 remain deferred.

## 1 January 2027 · S600 retirement

On `feature/wave5-6-model-quality`, starting from verified `c597260`, removed the W140/V140 from new imports, catalog results, selection and shipped assets. Existing databases may retain the old row for saved vehicles. No migration, reset or user data deletion is needed. The gallery and prior test reports below predate this change.

The first CI run on `f2f10ae` caught an incorrect assertion in the retirement test. The API rejected the retired ID as expected. The corrected assertion checks the existing `errors.variant_id` response. [GitHub Actions](https://github.com/artushbagratunyan/GarageX/actions/runs/53074301881) passed all three jobs on the follow-up revision.

### 2027-01-01 · Primary Windows checkout

Verified `feature/wave5-6-model-quality` against GitHub and fast-forwarded from `c597260` to `53a10c9520fa93bf6e7fb1c49de4ae1fbacb7a56`. Backed up tracked and untracked changes and verified the PostgreSQL dump before updating. Preserved the local W211 mapping, credits, GLB and both previews. The shared branch still supplies the original study. The local restoration remains restricted. No commit, push or integration into `dev` or `main`.

Read-only checks on the primary database found 60 stored variants and 59 selectable variants across 21 makes, including 41 interactive and 18 photo-only entries. Search and options excluded W140. Its direct detail returned 404 and garage selection rejected its ID. Existing garage records serialized successfully. All 14 table fingerprints matched the backup. No import, migration or draft purge ran against the primary database.

The preview check required zero updates. All 55 frontend tests passed, including the E39 sunroof, C190 materials and model clearances. Django checks and migration status passed. Chrome verified all 12 served model, render and thumbnail files for E39, W124, local W211 and AMG GT against their local hashes. The retired model and both previews returned 404.

All 48 Django tests passed in two isolated runs (43 core and five photo tests). Chrome used the running development frontend and a separate Django test server with synthetic data. The catalog showed 59 variants, 41 in 3D and 18 in 2D. W140, V140 and S600 each returned zero. Orbit controls passed. All four cars loaded in My Garage, drew detailed WebGL frames, switched between 3D and 2D, and retained metallic paint after reopening.

An initial script missed the catalog button's longer accessible name. A subsequent fourth save timed out waiting for a stable button. A full repeat passed in reverse order with reduced motion and mouse and keyboard activation. Repeating the original order with normal motion activated all four save buttons by mouse in 416–513 ms each. The earlier timeout remains unexplained. No production rebuild or physical phone review in this pass.

The primary app and both existing private review pages opened in Chrome. The gallery predates retirement and includes historical S600 views. The full exterior review includes the local W211. Visual approval remains open. The supplemental archive excluded 29 online-only files from an old Wave 4.5 Turbopack cache. Those placeholders were left intact.

## Repository inventory

This inventory covers the shared checkout after retirement of the S600. The W211 uses the original GarageX study. Local experiments and unregistered source files do not count toward the totals.

The [catalog importer](backend/vehicles/management/commands/import_catalog.py) defines four US combinations, reads 30 rows from [variants.csv](backend/vehicles/variants.csv) and processes 26 [Armenian market records](backend/vehicles/armenia.json). One enriches the existing Camry XV70. This yields **59 unique variant codes across 21 brands** from source files. An installation can have other records and admin overrides.

| Default coverage | Variant codes | Active GLBs |
| --- | ---: | ---: |
| [Artist models](backend/vehicles/studio_assets.json), including two unfinished | 19 | 17 |
| [GarageX prototypes](backend/vehicles/studies.json) | 22 | 22 |
| Photo only | 18 | 0 |
| Total | 59 | 39 |

Three FK8 variants share one exterior. The 39 active binaries total 74,458,076 bytes. A separate source GLB is the W124 input shell. There are 39 distinct model renders and 55 public thumbnails. The [full inventory](docs/wave5-vehicle-assets.md) details other vehicles.

### Priority vehicles in the shared checkout

Vehicle links open the local stock renders. Paths below are relative to [frontend/public/models](frontend/public/models). Versions are the first ten hexadecimal characters of each active GLB's SHA-256.

| Vehicle and stable code | Active file and version | Evidence and limits |
| --- | --- | --- |
| [2021 BMW M4 Competition G82](frontend/public/studio/renders/bmw-m4-g82-2021-competition.webp) · `bmw-m4-g82-2021-competition` | `bmw-m4-g82/competition.glb` · `3b34dbb739` | Benchmark. Separate M Performance graphics. Saved paint uses the explicit ID `bmw-m4-g82-competition`. |
| [2016 Audi R8 4S](frontend/public/studio/renders/audi-r8-4s-2016.webp) · `audi-r8-4s-2016` | `audi-r8-4s/studio.glb` · `d1cb9f7156` | Licensed, unfinished. Missing mirrors and simplified cockpit per [credits](frontend/public/models/audi-r8-4s/CREDITS.txt). |
| [2005 Mercedes E320 W211](frontend/public/studio/renders/mercedes-e-class-w211-2005-e320.webp) · `mercedes-e-class-w211-2005-e320` | `studies/mercedes-e-class-w211-2005-e320.glb` · `04e352a07d` | Original GarageX prototype. Keep this version until an alternative has verified rights and trim. |
| [1994 Mercedes E320 W124](frontend/public/studio/renders/mercedes-e-class-w124-1994-e320.webp) · `mercedes-e-class-w124-1994-e320` | `e-class-w124/detailed.glb` · `b0d0bc8634` | Unfinished OverLord derivative. [Refinement tool](frontend/tools/refine-w124.mjs) uses `studio.glb` · `622d6921d7`. Review wheel openings, doors and trim. |
| [2002 BMW 530i E39](frontend/public/studio/renders/bmw-5-e39-2002-530i.webp) · `bmw-5-e39-2002-530i` | `studies/bmw-5-e39-2002-530i.glb` - `a5823c0190` | Non-Sport 530i prototype. Review shoulder reflections, rear optics and seams. |
| [2016 Mercedes-AMG GT](frontend/public/studio/renders/mercedes-amg-gt-c190-2016.webp) · `mercedes-amg-gt-c190-2016` | `amg-gt-c190/studio.glb` · `5a4ac06060` | Revised wheels, glass, light covers, normals, brake materials and projector intensity. |

## How the studio works

- **Stack.** [Next.js 16, React 19, TypeScript, Three.js, React Three Fiber and Drei](frontend/package.json) power the frontend. [Django 5.2 and REST Framework](backend/requirements.txt) use PostgreSQL. `accounts` handles sessions, `vehicles` the shared catalog, `garage` owner data and photos, and `customization` saved paint. `maintenance` is a scaffold. See [architecture](docs/ARCHITECTURE.md), [API](docs/API.md) and [garage operations](docs/GARAGE.md).
- **Selection.** [registry.py](backend/vehicles/registry.py) combines both manifests by exact code and rejects duplicates. A non-null `asset_config` takes precedence. Invalid or disabled configurations return no model. [serializers.py](backend/vehicles/serializers.py) pairs authorized models with compatible [render records](backend/vehicles/renders.json) or credited images. [Catalog cards](frontend/app/garage/catalog-cards.tsx) group matching exteriors while preserving variant IDs.
- **Rendering.** In [the studio](frontend/app/garage/studio), `vehicle-presentation.tsx` owns drafts, mode switching and fallback. `car-3d-viewer.tsx` loads the selected local GLB with GLTFLoader and Meshopt, defers loading across React effect replay and aborts on cleanup. `model.ts` normalizes bounds, grounds wheels and clones paint slots. `scene.tsx` manages the camera, lighting, orbit, plates and in-memory still. `floor.ts` adds reflections on supported displays.
- **Personalization.** [Plate editing](frontend/app/garage/studio/plate-editor.tsx) and `plate.ts` share the Armenian design with front and rear mounts and 2D overlays. The [garage serializer](backend/garage/serializers.py) validates plate updates and returns compatible paint. [SaveCustomization](backend/customization/views.py) checks ownership, asset ID and capabilities. A ready scene freezes the current camera, draft paint and confirmed plates privately. The fallback uses original artwork.
- **Credits and previews.** All 18 artist manifests record CC BY 4.0 with model-specific `CREDITS.txt` and [public credits](frontend/public/catalog/credits.txt). [Photo references](backend/vehicles/references.json) have separate terms. Prototype dimension sources do not license artwork. [Preview synchronization](frontend/tools/sync-previews.mjs) ties GLB bytes, rendering inputs, WebPs, thumbnails and projected front mounts to revisions. See [asset sourcing and provenance limits](docs/vehicle-assets.md), including the M4's unavailable original listing.

## January 1 exterior review before retirement

[Earlier verification](docs/wave5-6-quality-progress.md) describes the integrated E39, W124, S600 and C190. Chrome loaded the expected hashes through the catalog and My Garage. The local parent is `0f8c6b3b8793dcf16ba445ff6d73cc332d3fded2`. The W211 source listing does not establish rights to the retained components. Its restoration is excluded from the shared branch. The primary production build, 57 frontend tests, 48 backend tests and five-car Chrome run passed with isolated test data. Review each car before merging. No changes to showroom lighting, walls or camera limits.

The owner discontinued TRELLIS.2 and Turbo following visual review. The independent research is archived locally. No generation, masks, retries, runtime hooks or catalog use. The W211 commercial redistribution evidence remains outstanding.

## Verification record

**2026-12-30 · Wave 5.6** — Restored opt-in auto orbit beside Views. Primary checks passed for the production build, lint, TypeScript, 53 frontend tests, preview consistency, 47 isolated Django tests, schema validation and migrations. Chrome passed both development Strict Mode checks, a complete E39 orbit with interruption and touch checks, and E39 and W211 private plate, camera and saved paint checks. The final production Chrome run passed eight checks, including repeated loads, sign-in lifecycle and garage onboarding. Separate checks passed for missing-asset fallback, interrupted mode switching, plate confirmation and M4 livery. The initial orbit test compared relative travel with absolute yaw. Its corrected assertion passed without relaxing tolerances. Test servers and the disposable database stopped. These are local results. No release or visual approval is implied. The two affected catalog batches passed 33 default, painted and mobile comparisons. The 51 applicable frontend tests also passed with the unchanged shared assets read from Git in memory, and preview freshness passed for both sets. See the two Wave 5.6 notes for the tested configurations, performance limits and unresolved rights.

The isolated generation trial returned three GLBs through a community accelerated service, zero through the official endpoint. All nine test exports loaded through GarageX rendering code. Six views each produced 54 transparent WebPs. Geometry and paint errors block integration. W211 generation exceeded the anonymous run limit. No model, user information or source attribution from the private restoration was used as inference input.


**2026-12-28 · Documentation recovery.** Inventoried 397 tracked files and reviewed the project guidance, code, asset records and five priority renders. Read-only checks verified GLB headers, versions, 1,582 declared mesh/material bindings, both plate mount declarations per active GLB, artist credit records and all 41 mapped preview fingerprints. Confirmed fallback and thumbnail files for the other 18 variants. No application code, assets or databases changed. No live rendering, database access, application tests or independent upstream rights review took place.

**Historical evidence.** The [Wave 5.5 log](docs/wave5-5-progress.md) reports 46 Django and 49 frontend tests passing, plus targeted Chrome and Firefox loader checks in development and production. [Visual QA](docs/vehicle-visual-qa.md) records 123 paired views across 41 mapped variants on an earlier build. Recheck after changes. Real-device performance, release approvals and deployed behavior remain open.
