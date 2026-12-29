# Vehicle assets

## Included vehicle

**BMW M4 Competition M Package** by [𝙎𝙍𝙏 𝙋𝙚𝙧𝙛𝙤𝙢𝙖𝙣𝙘𝙚™](https://sketchfab.com/TheRealSRT), [original Sketchfab attribution URL](https://sketchfab.com/3d-models/bmw-m4-competition-m-package-5c0a2dafb1ad408d9fc9eeef9aee531b), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The original listing was unavailable during verification. The GLB embeds the creator, source and license. See also the [redistributor's attribution and integrity record](https://github.com/lukaizj/car-mod-saas/blob/main/public/models/ATTRIBUTION.md) and [independent copy's credits](https://github.com/coopercodes/bmwGLB).

- The [downloaded web derivative](https://github.com/lukaizj/car-mod-saas/blob/main/public/models/bmw-m4.web.glb) by lukaizj had SHA-256 `1a072ff0aee180b1c13d60c0ae47c93e7c151240c532b60101449a651531b3e1`, matching the published value. It uses Meshopt, quantized geometry and WebP textures, with some hidden cabin/engine geometry and textures removed.
- GarageX renamed component nodes, adjusted PBR factors for glass, tires, wheels, body and trim, and generated the still preview from the model. The distributed `frontend/public/models/bmw-m4-g82/competition.glb` is 3,887,088 bytes, 179,033 triangles, 26 meshes and five embedded images. SHA-256 is `3b34dbb7393681f9c1dc999d33a0ac21231fa352fe383c9bd580c81a077ec55c`.
- Retain creator, source, license and modification notices with the model, renders and screenshots. The BMW model is an artist's modified G82 with a wing and a separate M Performance graphics surface. The paint presets illustrate appearance. They carry no factory paint matching or endorsement. The CC license does not establish clearance for third-party branding. Review upstream provenance and brand rights before commercial deployment.
- See the [current Wave 5 inventory](wave5-vehicle-assets.md) for all other local models and credited reference photographs. The generic demo is retired.

## Plate mounts and image coverage

| Variant code | Verified source and available view |
| --- | --- |
| `bmw-m4-g82-2021-competition` | G82 model with front and rear mounts, plus a nose-left still with a front mount |
| `us-2022-gr86-manual` and `us-2022-gr86-automatic` | Shared nose-right GR86 photograph and front grille coordinates |
| `us-2022-brz-manual` and `us-2022-brz-automatic` | Shared nose-right BRZ photograph and front bumper coordinates |
| All other rows of [variants.csv](../backend/vehicles/variants.csv) | [Wave 5 model and photo coverage](wave5-vehicle-assets.md). Image mounts are calibrated on the original image and model anchors are in the per-vehicle manifest. |

The Toyota and Subaru originals retain their camera angles and lettering. The frontend stores their masks, tire contacts and clockwise mount coordinates in `studio/photo-geometry.ts` keyed by the exact public image path. Revise those entries whenever the original pixels change. Use a distinct path for a new source. The saved plate is drawn separately in the owner's browser. See [private photo placement](GARAGE.md#framing-and-plates).

For 3D, configure `attachments.plateFront` and/or `attachments.plateRear` with `node` set to `root`, XYZ `position` in normalized scene units and XYZ `rotation` in radians. The plate faces local +Z. The BMW faces +Z with its wheels on Y=0. The center of each mount sits just ahead of the relevant surface. Inspect from both sides and at full zoom to check depth, alignment and existing markings. Omit unverified mounts.

## BMW appearance

The G82's `FactoryLivery` mesh has 8,633 triangles and a dedicated UV set for `Mesheslivery1Mtl`. It samples embedded texture 4. The body paint materials have no base-color map. The solid option reuses the instance's cloned paint material on the graphics surface, preserving the geometry. Selecting M Performance restores the original material. Neither operation rewrites the GLB, textures or UVs. Badges, lights, wheel and glass materials are separate.

Keep the `m_performance` capability only on the inspected BMW export with its matching `groups.graphics` mapping. Remove it when copying the registry entry to another asset. The studio checks for the declared mesh and material before enabling paint. The published 2D preview remains a fixed render with the source graphics.

## Add a catalog entry

1. Verify the production range, generation, engine, transmission, body type, trim and drivetrain for the specific market. Record a source in [CATALOG.md](CATALOG.md). Leave unknown optional fields blank. Give each distinct combination a permanent unique code and a representative year. Do not reuse a code when the underlying variant changes.
2. Append a row to `backend/vehicles/variants.csv`. Set fuel explicitly. Leave unverified attributes blank. Keep the selector combination unique. Set `image` to a local preview URL or leave it blank. For new photography supply the source URL in admin and attribution in `frontend/public/catalog/credits.txt`. Imports initialize image paths on creation and retain existing asset settings on repeat runs.
3. Run `python manage.py import_catalog` from `backend` and verify the row through `GET /api/vehicles/variants/`. Imports update by code without deleting unrelated rows. Adjust the catalog inventory assertions when intentionally expanding the release.

## Add a 3D vehicle

1. Verify redistribution and modification rights before including a file. Record author, exact download, license, required notices, changes, revision and checksum. Avoid game extractions and uncertain sources.
2. In Blender, use real-world scale, apply transforms, check normals and UVs, and export a static glTF 2.0 binary with +Y up. Point the nose along +Z when possible. Name body panels, glass, tires, badges, brakes, upholstery, lights, spoilers and accessories separately. Keep a paintable surface in its own material slot. Separate wheel corners and name attachment empties if verified geometry is available. Avoid merging components needed for later swaps.
3. Inspect the **exported** node and material names, including loader sanitization and multi-material splits. In a local viewer temporarily highlight only the proposed slots and inspect from all sides. Check glass, brake parts, decals and mirrors before enabling paint. A mismatched configured slot disables the whole paint capability.
4. Remove invisible geometry only after checking reflections and glazing. Reduce textures proportionally to screen coverage, preserve normal maps and color spaces and compare against the original. Use Meshopt geometry compression and embedded PNG, JPEG or WebP. Validate with a glTF validator. Aim for single-digit megabytes and benchmark on phone hardware. Draco and KTX2 need additional decoder setup before use.
5. Place the self-contained GLB and credited preview at `frontend/public/models/<vehicle-key>/`. Use paths beginning with `/models/` in configuration. The loader also understands glTF with local relative resources. Keep all referenced files in the same published tree. No user-supplied model URLs are accepted.
6. Sign in to Django admin → Vehicles → Vehicle variants, select the exact row and fill **Asset config**. Get a JSON template from the backend directory with `python manage.py shell -c "import json; from vehicles.registry import M4; print(json.dumps(M4, indent=2))"`. Set a unique asset ID, local path, uniform scale, XYZ Euler rotation in radians, camera direction, original preview paint, author and license. The engine fits the longest dimension to 4.8 scene units times the scale. The camera direction is relative to the center of the car. Adjust its X/Z ratio for the preferred three-quarter side and Y for elevation. Zoom constraints follow the fitted bounds.
7. Map `groups.paint` from exact mesh names to allowed material names. List other groups independently. Advertise `paint` only when the export has verified paint targets. Use an empty capabilities list for a view-only model. Set the image path on the variant. Save the form. On native installs the form checks both paths under the public directory. In Docker verify files in the frontend deployment separately. A blank manifest uses the built-in mapping if one exists. A manifest takes precedence. Change its ID when a revision invalidates saved paint. Share an asset across variants only when the exterior matches. Clear the example's BMW-specific attachments before calibrating a different model.
8. Republish the static files (rebuild the frontend container for Compose), open the matching catalog car, inspect the 2D fallback, rotate and zoom, test each finish and verify restore, save and reload. Exercise the [test suite](wave-4-3d-vehicles.md) including material isolation and failed loading.

## Wave 5.5 preview refresh

The public render uses the same GLB, paint bindings, eye, target, field of view and light rig as the showroom. The interactive viewer adds real-time floor effects. A personal image is a copy of the live frame and never enters the public workflow. See [visual QA](vehicle-visual-qa.md) for exceptions.

1. Review a new GLB and its credits. Set the initial manifest version to the first ten hexadecimal characters of its SHA-256. The preview command refreshes that version when registered bytes change. A read-only check fails on mismatches. Use the same stable code for a compatible replacement.
2. From the root run `npm.cmd --prefix frontend run previews`. The command also runs before development and production builds. For stale inputs install the browser dependencies in the backend virtual environment and have Chrome available. No database or user session is needed.
3. Changes to the approved bytes, asset rendering metadata, shared model code, renderer, thumbnail tool or Three.js version invalidate the matching records. Missing or changed images, thumbnails and mounts are detected too. All aliases of an exterior use one image. Run `npm.cmd --prefix frontend run previews -- --check` to verify without writing. Refresh before initializing Django so the process reads the new registry. A separate frontend container consumes the prebuilt files.
4. Generation tools are separate from application dependencies. With Node 24, use `npm.cmd --prefix frontend/tools ci` for modeling. The W124 pass runs via `node frontend/tools/detail-w124.mjs` and preserves the licensed studio.glb as input. The 22 study exports are generated by `node frontend/tools/build-prototypes.mjs`. Review generated changes before publication. Never treat prototype dimensions or paint as manufacturer approval.

## Wave 5.6 local exterior revisions

[Evidence and limits](wave5-6-e39-w211.md) cover both replacements. Keep the same
catalog and paint IDs. The importer leaves explicit administrator overrides intact.
No catalog reimport or database migration is required for a default mapping.

The local 530i study has a dedicated generator. These instructions require the unpublished study files. Install the pinned offline tools once with
`npm.cmd --prefix frontend/tools ci` after installing the frontend packages.
For an intentional E39 change run `node frontend/tools/e39/export.mjs` from
the repository root. The script requires the registered study and matching GLB.
It writes that GLB and a single study entry. The generic batch retains the
dedicated E39 and skips registered artist assets. Do not run the batch for
either vehicle. Use `npm.cmd --prefix frontend run previews` with Python,
Playwright and Chrome available, then check again with `-- --check`.
Validate changed registrations, alpha, projected mounts and credits.

The local W211 uses the exact restored exterior export. Keep the source credits,
the modification record and the unfinished flag. Do not substitute a raw source,
a decoded intermediate or an interior experiment. Hold public release until the
upstream body and wheel rights are confirmed.
