# GarageX project status

**2026-12-28 · Wave 5.6 · Realistic 3D vehicle quality**

The user set a launch target of **January 22, 2027**. Waves 1 through 5.5 are merged into `dev`. Wave 5.6 has a documented baseline. No model changes have been made in this handoff. Read [AGENTS.md](AGENTS.md) and [NEXT_TASKS.md](NEXT_TASKS.md) before continuing.

## Verified Git baseline

| Item | Evidence on 2026-12-28 |
| --- | --- |
| Repository | [artushbagratunyan/GarageX](https://github.com/artushbagratunyan/GarageX) |
| Integration base | Local `dev`, `origin/dev` and GitHub `dev` matched [`6c9f4b74e9a748ba527f7e88288e638c81dbd9dd`](https://github.com/artushbagratunyan/GarageX/commit/6c9f4b74e9a748ba527f7e88288e638c81dbd9dd) |
| Latest merge | [PR #4](https://github.com/artushbagratunyan/GarageX/pull/4) on 2026-12-27 joined `0ac8acb` and `8963c05`. [GarageX checks](https://github.com/artushbagratunyan/GarageX/actions/runs/52147110321) succeeded on the merge commit. |
| Stable branch | Local and GitHub `main` were at `1d10d72`. The full `dev` history had 23 commits, 13 ahead of `main`. |
| Working branch | Created [`feature/wave5-6-model-quality`](https://github.com/artushbagratunyan/GarageX/tree/feature/wave5-6-model-quality) from the clean `dev` tip. The user approved committing and pushing only the three handoff documents. No pull request or merge was authorized. |

PR #1 (`c1fd716`) added the foundation. PR #2 (`2449a58`) added accounts. PR #3 (`0ac8acb`) included My Garage (`a253aa0`), 3D customization and plates. PR #4 included vehicle-specific models (`01c5ce5`), the unified studio and the Strict Mode loading fix (`8963c05`).

The [Wave 5](docs/wave5-progress.md) and [Wave 5.5](docs/wave5-5-progress.md) logs describe earlier checkouts. PR #4 supersedes the pending Git reconciliation in the latter. The numbered groups in [Armenian market coverage](docs/wave5-armenia-catalog.md) describe a sourcing backlog. Its “5.6” heading refers to Russian and American vehicles. The current development phase follows the user's exterior-quality brief.

## Resume on another computer

1. Check `git status --short --branch`, `git branch -avv` and `git rev-parse HEAD`. Protect any local work first, especially on the home computer. Untracked files belong to the working directory and can follow a branch switch.
2. Check what GitHub has with `git ls-remote --heads origin dev main feature/wave5-6-model-quality`. Local branches, uncommitted documents and ignored files do not travel with a clone. Do not copy the entire home workspace.
3. Fetch with `git fetch origin`. If only the remote feature branch exists, use `git switch --track origin/feature/wave5-6-model-quality`. If a local branch already exists, compare its history with the remote before resuming. Preserve divergent work. Avoid resetting or recreating an existing branch.
4. Compare `git log --oneline --left-right origin/dev...HEAD` with this baseline. Read the current handoff from the selected branch. Use [README.md](README.md) for machine setup only when needed and authorized.

## User direction and home-only work

- Use the BMW M4 and Audi R8 as visual references. [DESIGN.md](DESIGN.md) names the M4 as the approved benchmark. The R8 remains flagged unfinished. Preserve that distinction during comparisons.
- **Home computer only, reported by the user** — a premium Mercedes W211 was restored separately. Its files, provenance, license, modifications, compatibility and appearance have not been verified here. The repository still serves a GarageX prototype by default. No restoration is integrated in this revision.
- Improve the W124 and E39 exteriors and evaluate the W140 S600 as a new candidate. Use free, appropriately licensed assets. Preserve Armenian plates and paint customization. Interior View is deferred and Wave 6 is outside this phase.

## Repository inventory

The [catalog importer](backend/vehicles/management/commands/import_catalog.py) defines four US combinations, reads 30 rows from [variants.csv](backend/vehicles/variants.csv) and processes 26 [Armenian market records](backend/vehicles/armenia.json). One enriches the existing Camry XV70. This yields **59 unique variant codes across 21 brands** from source files. An installation can have other records and admin overrides. No database was queried.

| Default coverage | Variant codes | Active GLBs |
| --- | ---: | ---: |
| [Artist models](backend/vehicles/studio_assets.json), including two unfinished | 19 | 17 |
| [GarageX prototypes](backend/vehicles/studies.json) | 22 | 22 |
| Photo only | 18 | 0 |
| Total | 59 | 39 |

Three FK8 variants share one exterior. The 39 active binaries total 71,354,664 bytes. A 40th tracked GLB is the W124 input shell. There are 39 distinct model renders and 55 public thumbnails. The [full inventory](docs/wave5-vehicle-assets.md) details other vehicles.

### Priority vehicles at the verified revision

Vehicle links open the checked-in stock renders. Paths below are relative to [frontend/public/models](frontend/public/models). Versions are the first ten hexadecimal characters of each active GLB's SHA-256.

| Vehicle and stable code | Active file and version | Evidence and limits |
| --- | --- | --- |
| [2021 BMW M4 Competition G82](frontend/public/studio/renders/bmw-m4-g82-2021-competition.webp) · `bmw-m4-g82-2021-competition` | `bmw-m4-g82/competition.glb` · `3b34dbb739` | Benchmark. Separate M Performance graphics. Saved paint uses the explicit ID `bmw-m4-g82-competition`. |
| [2016 Audi R8 4S](frontend/public/studio/renders/audi-r8-4s-2016.webp) · `audi-r8-4s-2016` | `audi-r8-4s/studio.glb` · `d1cb9f7156` | Licensed, unfinished. Missing mirrors and simplified cockpit per [credits](frontend/public/models/audi-r8-4s/CREDITS.txt). |
| [2005 Mercedes E320 W211](frontend/public/studio/renders/mercedes-e-class-w211-2005-e320.webp) · `mercedes-e-class-w211-2005-e320` | `studies/mercedes-e-class-w211-2005-e320.glb` · `04e352a07d` | Prototype with simplified twin lamps and angular body panels. |
| [1994 Mercedes E320 W124](frontend/public/studio/renders/mercedes-e-class-w124-1994-e320.webp) · `mercedes-e-class-w124-1994-e320` | `e-class-w124/detailed.glb` · `9e552a5ecd` | Unfinished OverLord derivative. [Detail tool](frontend/tools/detail-w124.mjs) uses `studio.glb` · `622d6921d7`. Review wheel openings, doors and trim. |
| [2002 BMW 530i E39](frontend/public/studio/renders/bmw-5-e39-2002-530i.webp) · `bmw-5-e39-2002-530i` | `studies/bmw-5-e39-2002-530i.glb` · `a58ee0c08d` | Prototype with simplified grille, lamps, panel transitions and wheels. |
| Mercedes S-Class W140 S600 | No code, model or preview | The market backlog lists the W140 family as planned. The specific S600 is a user proposal. |

## How the studio works

- **Stack.** [Next.js 16, React 19, TypeScript, Three.js, React Three Fiber and Drei](frontend/package.json) power the frontend. [Django 5.2 and REST Framework](backend/requirements.txt) use PostgreSQL. `accounts` handles sessions, `vehicles` the shared catalog, `garage` owner data and photos, and `customization` saved paint. `maintenance` is a scaffold. See [architecture](docs/ARCHITECTURE.md), [API](docs/API.md) and [garage operations](docs/GARAGE.md).
- **Selection.** [registry.py](backend/vehicles/registry.py) combines both manifests by exact code and rejects duplicates. A non-null `asset_config` takes precedence. Invalid or disabled configurations return no model. [serializers.py](backend/vehicles/serializers.py) pairs authorized models with compatible [render records](backend/vehicles/renders.json) or credited images. [Catalog cards](frontend/app/garage/catalog-cards.tsx) group matching exteriors while preserving variant IDs.
- **Rendering.** In [the studio](frontend/app/garage/studio), `vehicle-presentation.tsx` owns drafts, mode switching and fallback. `car-3d-viewer.tsx` loads the selected local GLB with GLTFLoader and Meshopt, defers loading across React effect replay and aborts on cleanup. `model.ts` normalizes bounds, grounds wheels and clones paint slots. `scene.tsx` manages the camera, lighting, orbit, plates and in-memory still. `floor.ts` adds reflections on supported displays.
- **Personalization.** [Plate editing](frontend/app/garage/studio/plate-editor.tsx) and `plate.ts` share the Armenian design with front and rear mounts and 2D overlays. The [garage serializer](backend/garage/serializers.py) validates plate updates and returns compatible paint. [SaveCustomization](backend/customization/views.py) checks ownership, asset ID and capabilities. A ready scene freezes the current camera, draft paint and confirmed plates privately. The fallback uses original artwork.
- **Credits and previews.** All 17 artist manifests record CC BY 4.0 with model-specific `CREDITS.txt` and [public credits](frontend/public/catalog/credits.txt). [Photo references](backend/vehicles/references.json) have separate terms. Prototype dimension sources do not license artwork. [Preview synchronization](frontend/tools/sync-previews.mjs) ties GLB bytes, rendering inputs, WebPs, thumbnails and projected front mounts to revisions. See [asset sourcing and provenance limits](docs/vehicle-assets.md), including the M4's unavailable original listing.

## Verification record

**2026-12-28 · Documentation recovery.** Inventoried 397 tracked files and reviewed the project guidance, code, asset records and five priority renders. Read-only checks verified GLB headers, versions, 1,582 declared mesh/material bindings, both plate mount declarations per active GLB, artist credit records and all 41 mapped preview fingerprints. Confirmed fallback and thumbnail files for the other 18 variants. No application code, assets or databases changed. No live rendering, database access, application tests or independent upstream rights review took place.

**Historical evidence.** The [Wave 5.5 log](docs/wave5-5-progress.md) reports 46 Django and 49 frontend tests passing, plus targeted Chrome and Firefox loader checks in development and production. [Visual QA](docs/vehicle-visual-qa.md) records 123 paired views across 41 mapped variants on an earlier build. Recheck after changes. Real-device performance, release approvals and deployed behavior remain open.
