# Wave 5.6 · Primary application integration

## 2 January 2027 · E39, W124 and Armenian plate approval

The primary checkout and remote `feature/wave5-6-model-quality` matched `53a10c9520fa93bf6e7fb1c49de4ae1fbacb7a56`. The owner approved the visual refinements. A separate checkout isolates the shared version from local experiments. The earlier reports below describe different revisions.

| Variant | Previous bytes / triangles | Approved bytes / triangles | GLB version | WebP revision |
| --- | ---: | ---: | --- | --- |
| BMW 530i E39, 2002 | 3,138,816 / 545,466 | 3,330,492 / 584,018 | `a5823c0190` | `23672cf7f6b7af1c` |
| Mercedes-Benz E320 W124, 1994 | 2,444,952 / 231,156 | 2,910,192 / 269,386 | `b0d0bc8634` | `73db6636b4a79958` |

- E39 remains a non-Sport prototype. The new mirror surfaces, seals, backing and mounting trim remove the sharp diagonal reflection and projecting strip in the inspected views. Across 130 mirror samples the largest adjacent normal change fell from 0.284 to 0.145 radians. Rear glass checks passed on both sides. The roof opening still passed the 169-point test. The glass shows the revised seats and steering wheel. Shoulder and lamp transitions and the simplified cabin remain review items.
- W124 retains the attributed OverLord shell. Wheel openings, liners, alignment, sidewalls, alloys, suspension finish, trim, lamps and visible seating changed. The maximum angular step on the tire outline fell from 6° to 3°. All four suspension parts use a dark neutral material. Close views show a flatter upper edge on the rear arch and simplified pillar, lens and seat details. Keep the unfinished label. The [private export tool](../frontend/tools/refine-w124.mjs) targets the original shell, unlike replaying the earlier detail pass on a derivative.
- Both raw and decoded files passed validation with zero reported warnings, reversed faces or collapsed triangles. Chrome exercised the primary production build with isolated accounts. The two registered models and their matching images also passed HTTP and SHA-256 checks at the usual development address. Only six of 117 active model and image hashes changed. The 81 backup entries verified. In the shared candidate the original W211 study, its registry entry, render and thumbnail match the baseline. C190 is unchanged and W140 remains unavailable.
- The AM editor raster is 1440 × 310. The mounted face measures 0.556 × (0.556 × 112 / 520) before per-vehicle scaling. The image overlay fits that ratio around the center of the saved 3:1 reference plane before perspective division. No corner coordinates, stock anchors or camera settings changed. An extra millimetre in the AM backing cleared the raised RS6 grille. The front upper midpoint changed from −0.123 to +0.777 mm after mount scaling. The regression samples both ends on 39 models. Chrome also verified the RS6 directly. Eight RU and twelve US pixel comparisons against HEAD were identical.
- Passed 59 frontend and 48 Django tests, ESLint, TypeScript, preview freshness, Next.js production build, Django checks, isolated migrations and drift checks, and OpenAPI validation. The primary database was read only during verification. It contains 60 catalog rows with 59 selectable variants across 21 makes, 41 interactive and 18 photo-only. No new import was required.
- Browser coverage included catalog selection, My Garage, draft, cancel, confirmation, reload, private image placement, three finishes, fullscreen, zoom, camera continuity, 2D/3D, orbit, repeat mounts, failed and interrupted loads. Earlier 2 January runs cover the full orbit and image cases. The final plate build repeated the E39 and W124 vehicle flows and RS6 views. Three further Chrome cases passed on that build for M4 plate editing and failed saves, framing and livery, and interrupted snapshot loading. The final gallery hashes matched all 212 captures. Chrome verified 106 before/after pairs, including 46 per vehicle and 14 for plates. The 10 updated AM views preserve the earlier private captures. App mobile testing used a 390 × 844 viewport. Physical phone testing remains outstanding.
- During the E39 orbit on Intel UHD Graphics, Chrome recorded 3,586 frames in 30.47 s with median / p95 intervals of 7.6 / 13.4 ms. This is one desktop session before the final carrier adjustment. Decoded geometry buffers measured 8,093,412 and 4,107,312 bytes respectively, excluding textures and renderer overhead. The two GLBs together grew by 656,916 bytes. No claim of phone performance or photorealistic acceptance follows from these tests.

Keep local captures, personal data, machine settings, retired files and W211 overrides out of Git. Check the pull request results and obtain separate approval before merging or deploying.

## 1 January 2027 · S600 retirement

The owner retired the W140/V140 after the review below. The catalog now has 59 variants, including 41 with 3D and 18 with photos only. The W210 replaces the S600 in orbit coverage. Earlier measurements and model links refer to the pre-removal revision.

## 1 January 2027 · feature/wave5-6-model-quality before retirement

The primary application resumed from local commit `0f8c6b3b8793dcf16ba445ff6d73cc332d3fded2` over the remote starting point `90eb5b67aa54630f43319727eb3512d487a20b36`. The December record below is historical. Keep the [audit](wave5-6-quality-audit.md) labels until the owner reviews the cars. The January 22 release target still requires a separate release decision.

| Catalog car | Previous version | Active file under frontend/public/models | SHA-256 | Bytes | Triangles |
| --- | --- | --- | --- | ---: | ---: |
| 2002 BMW 530i E39 | 99ec8fdfd1 | [studies/bmw-5-e39-2002-530i.glb](../frontend/public/models/studies/bmw-5-e39-2002-530i.glb) | `587ccda2ea07cf40bf8f786eeb5d86cfddd6cadb465ed8afa1f123cea964726d` | 3,138,816 | 545,466 |
| 1994 E 320 W124 | 4068bad6bf | [e-class-w124/detailed.glb](../frontend/public/models/e-class-w124/detailed.glb) | `b1bae0606da774a049fbb5627b45a717ac8e951fffd27616b87b6866cc877597` | 2,444,952 | 231,156 |
| 1997 S 600 V140 | d74345257d | [studies/mercedes-s-class-w140-1997-s600.glb](https://github.com/artushbagratunyan/GarageX/blob/c597260eccf297f5f94fd3b6c7fa14a52e5cce44/frontend/public/models/studies/mercedes-s-class-w140-1997-s600.glb) | `1a4b67bacf6b354209d88f4e2a5f967b97539dac75444124104e3c7d72eba963` | 2,373,212 | 430,156 |
| 2016 AMG GT C190 | 0c7dded778 | [amg-gt-c190/studio.glb](../frontend/public/models/amg-gt-c190/studio.glb) | `5a4ac06060aa1fd40252c2c3c32a5698a170c78e81e7e3d91ed833c7116c031d` | 1,543,652 | 175,529 |

### Visual changes

- The E39 sunroof fan cut through the curved steel beneath it. The preserved roof generator now cuts a real opening, fits a curved grid of glass and recesses the seal. The regression test casts rays through the pane and checks the surrounding steel. The old X was reproducible in Chrome. Three different elevated orbits showed uninterrupted dark glass after the change. Camera limits and lighting stayed fixed. The pane still looks very dark and the cabin is simplified.
- Compared with the [1994 E 320 photograph](https://bringatrailer.com/wp-content/uploads/2020/12/1994_mercedes-benz_e320_161245644384c92L1000045.jpg), the W124 needed more defined painted sashes, quarter windows, seals and alloy recesses. The revised shoulder, bright rails, eight-hole rims, sidewalls, liners, bumper ends and optics retain the [original artist credit](../frontend/public/models/e-class-w124/CREDITS.txt). Facets in the arches and tires remain visible.
- The [1997 S 600 reference](https://bringatrailer.com/listing/1997-mercedes-benz-s600-5/) guided the long-wheelbase V140 study. Changes include curved doors, hood and bumper returns, revised grille, lenses, mirror attachment, wheels, trunk details and a visible cabin with dashboard, console and seats. The side view confirms the earlier solid obstruction is gone. Seat contours, lamps and panel transitions still look modeled. No third-party V140 mesh or photo was included.
- AMG GT retains the same geometry. Reduced excessive projector emission and bright brake and barrel reflections with material changes only. The [credit](../frontend/public/models/amg-gt-c190/CREDITS.txt) covers both images. The binary geometry fingerprint is tested.

### W211 publication decision

The [download listing](https://api.sketchfab.com/v3/models/bd7515d11ec349d68eefabe3ab01928f) names Merc_TV. The embedded author is szymonpasterczyk734. Both refer to the same model UID. An account rename is unconfirmed. The private credit file preserves both, the source, license and changes. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode.en) permits commercial sharing and adaptation of covered material with attribution, a license link and change notices. It grants only rights the licensor can provide.

The [uploader profile](https://api.sketchfab.com/v3/users/@szymonpasterczyk) discusses importing game assets. That alone does not establish this car's origin. The records for 146 retained groups, including the body, cockpit and wheel assemblies, lack an upstream authorship or redistribution trail. Eight alternatives screened included different trims, noncommercial licenses and sources without adequate provenance or comparable detail. Obtain component permissions or independently clear replacements before sharing the restoration or its renders. Sport styling does not identify an exact trim.

The primary checkout keeps its unchanged 10,370,536-byte, 715,419-triangle restoration. Shared checkouts retain the prior [W211 study](../frontend/public/models/studies/mercedes-e-class-w211-2005-e320.glb) at `04e352a07d77316db22cc7f29da44d5bc8d71884d9bb64325f0a68413f4d0274`, its stock images and a single existing E320 catalog entry. No production replacement has been approved.

### Verification

All four changed exports passed both raw and decoded validation with zero errors, warnings, collapsed triangles or reversed faces. The primary development services returned the expected bytes for all five GLBs and ten matching images. The shared inventory uses 40 GLBs totaling 76,174,372 bytes across 42 interactive variants. The local restoration accounts for the difference in the local inventory. No catalog import or user database edit was needed.

The primary production build, TypeScript, lint, preview freshness, 57 frontend tests, Django system checks, migration drift, isolated migrations, OpenAPI validation and 48 backend tests passed. Private Chrome runs use disposable PostgreSQL and synthetic plates. Archived before views replay the earlier GLB and registry in that isolated test. Current views use the application's actual public files. No screenshots, private credentials or local model overrides belong in Git.


Chrome selected all five variants, saved each to My Garage and compared the served GLB digests. Four stock 3D views and their frozen 2D captures matched pixel for pixel. The W124 stock capture differed on 0.0584% of pixels. Its frozen frame and the return to 3D matched exactly. Confirm and cancel, both plate mounts, three finishes, zoom, fullscreen, mode changes, vehicle changes and persistence after reload passed. A 390 × 844 viewport exercised the narrow layout. The Intel UHD Chrome GPU process sampled 158–438 MiB of shared memory across this sequence. These are process snapshots, not per-model allocations or a peak VRAM budget. Verify on physical phones before approval.

## Historical integration

**31 December 2026 · `feature/wave5-6-model-quality` · verified starting revision `90eb5b67aa54630f43319727eb3512d487a20b36`**

The primary checkout used older E39, W124 and C190 files. The S 600 had no entry. Two verified snapshots retained 280 and 43 files before replacement. The four registered GLBs now match the accepted local exports. Only S 600 metadata changed between the candidate and the catalog export. The four public renders and four thumbnails were refreshed with stock paint and no plates. The studio, camera bounds, light rig and floor did not change.

## Registered geometry

Paths start at `frontend/public/models/`. Chrome checked the response bytes against the full SHA-256 on disk in the primary application. The URL uses the first ten digits shown here. Preview revisions also include rendering inputs and the output image hashes.

| Car | Previous primary revision | Active file | Revision | Bytes | Triangles |
| --- | --- | --- | --- | ---: | ---: |
| BMW 530i E39 | `7e44c3bbf3` | [studies/bmw-5-e39-2002-530i.glb](../frontend/public/models/studies/bmw-5-e39-2002-530i.glb) | `99ec8fdfd1` | 3,118,332 | 540,910 |
| Mercedes-Benz E320 W124 | `9e552a5ecd` | [e-class-w124/detailed.glb](../frontend/public/models/e-class-w124/detailed.glb) | `4068bad6bf` | 2,034,520 | 171,924 |
| Mercedes-Benz S600 LWB, W140 family | New | [studies/mercedes-s-class-w140-1997-s600.glb](https://github.com/artushbagratunyan/GarageX/blob/c597260eccf297f5f94fd3b6c7fa14a52e5cce44/frontend/public/models/studies/mercedes-s-class-w140-1997-s600.glb) | `d74345257d` | 1,914,300 | 344,750 |
| Mercedes-AMG GT C190 | `e0c582719b` | [amg-gt-c190/studio.glb](../frontend/public/models/amg-gt-c190/studio.glb) | `0c7dded778` | 1,543,668 | 175,529 |

- **530i**. The revised hood and intake, deeper optics, rear lenses, mirror curvature, door seams, chrome and Style 82 wheels improve identification. The mirror measurement now falls within 1 mm of the 1,981 mm target. Elevated views still show an X-shaped interruption in the glass roof panel, also visible in the previous primary version. Inspect the glass-to-roof clearance before sign-off. Other seams remain conspicuously crisp. Preserve the prototype label.
- **E320 W124**. Eight-hole wheels, cladding, bumper ribs, seals, handles and lens reflectors replace earlier approximations. The front doors and pillars are still simplified. Tread and wheel arches look faceted in close-up. Preserve the unfinished label and OverLord's source shell.
- **S600**. This new original study depicts the 1997 US V140 long-wheelbase sedan. The first 25 priority entries remain unchanged. The [manual](https://manualzz.com/doc/65247668/mercedes-s-600-1997-owner-s-manual) and [reference car](https://bringatrailer.com/listing/1997-mercedes-benz-s600-5/) informed the dimensions and visual review. The target wheelbase is 3,140 mm. The grille, glazing, thick pillars, lower moldings, lenses, alloys and rear panel are distinct. Corners remain angular and the cabin and rear lettering need work. Preserve the prototype label.
- **AMG GT**. The revised exterior retains the artist's body. Wheels and brake hardware are aligned. Lens covers and glazing are separated, with darker cabin materials and corrected plate positions. The lamp centers and brake rotors still read bright.
- **W211**. The private restoration and interior are unchanged at `61c69960f7`. The shared project retains the existing `04e352a07d` study, original registry entry, still and thumbnail. A historical comparison shows this distinction. No W211 geometry was replaced in this integration.

## Verification and recovery

- Independent raw and decoded validation returned no errors or warnings for the four exports. No collapsed or reversed triangles remained after the targeted W124 and C190 corner normal corrections. The data checks cover paintable slots, preserved non-paint materials, four tire contacts, front and rear plate clearances and preview framing.
- 60 catalog codes across 21 makes, 42 with 3D, 40 active GLBs and 18 photo-only variants. The native database had all migrations. After a verified local backup, a guarded insert added only the S600. Before and after aggregates over all pre-existing user, garage, photo, customization and catalog rows matched. No reimport or reset.
- Django checks, test migrations, migration drift and status checks, schema validation with warnings treated as failures and all 48 backend tests passed on a disposable PostgreSQL instance. All 55 frontend tests, TypeScript, ESLint, freshness and production build passed. ESLint initially inspected untracked modeling iterations. Its new exclusion covers only the ignored tools scratch directory.
- A production build of the primary checkout with separate test ports and synthetic accounts exercised catalog selection and vehicle creation for all five cars. Versioned GLB responses, active-car switching, desktop and 390 px layouts, zoom, fullscreen, gloss, metallic and matte, paint cancellation and save, Armenian plate draft, cancel, confirmation, both mounts and reloads passed. The largest mean absolute RGB error across matched 3D and frozen frames was under 0.13 on a 0–255 scale. A thumbnail assertion was corrected to check the resolved absolute browser URL including its revision.
- The orbit test waits for the active canvas to submit a camera matrix. A visible canvas can still have the previous vehicle's last sample. The test checks the configured yaw on each switch. The expanded run covered E39, W124, S600, C190, W211 and M4 with 20 movement and 22 pause checks. A production E39 rotation took 30.84 seconds with 3,426 samples and median / 95th percentile intervals of 8.4 / 12.4 ms. This is a local measurement. Manual orbit, pause, resume, touch, keyboard, reduced motion, private freeze, interrupted loads and upload retry were exercised. A first M4 canvas timed out during parallel development and production QA. An isolated Strict Mode retry passed eight mounts without a threshold change. The timeout cause remains unconfirmed.
- After the final build, batches 01, 06 and 07 passed for all 18 variants including 45 default, painted and mobile pairs. Both the local registry and the shared configuration passed 55 frontend tests and read-only preview checks. On the native ports, Chrome also verified the response hashes of the five GLBs, their unplated renders and their thumbnails. The authenticated tests used synthetic records on separate ports.
- The private review gallery includes stock, front, rear, both sides, three-quarter, close, elevated, mobile and saved views. Only the before frames replay archived GLBs. S600 uses photo comparisons. Never add captures, test data or the private reference set to Git.

## Publication boundary

The two original studies use GarageX-authored geometry and procedural materials. The project review inspected the generators, model metadata and renders. Roundels and stars are modeled details of the depicted vehicles, with no separate logo artwork, manufacturer assets or endorsement claims. The S600 incorporates no third-party W140 listing geometry or generated research model. Feature-branch inclusion records the work for review. Assess design and brand use separately before commercial launch. No manufacturer approval is claimed.

The existing [W124](../frontend/public/models/e-class-w124/CREDITS.txt) and [C190](../frontend/public/models/amg-gt-c190/CREDITS.txt) derivatives retain their creators, source URLs, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) links and notices for the changes and derivative images. The restored W211 and all its derivatives stay local while component provenance and trim remain unresolved. The earlier [research archive](wave5-6-trellis.md) is closed.

The [audit](wave5-6-quality-audit.md) lists the 20 older replacements and the remaining fidelity issues. Review the four vehicles separately on a physical phone and desktop before approving any merge. Interior View and Wave 6 are deferred.
