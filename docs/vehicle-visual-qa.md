# Wave 5.5 visual review

The [per-vehicle inventory](wave5-vehicle-assets.md) covers all catalog codes. [Market coverage](wave5-armenia-catalog.md) tracks the wider backlog. The M4 G82 is the user-approved visual benchmark. No other vehicle receives implicit approval from a successful test.

## Evidence and method

### 27 December 2026 · Chrome production build

The isolated test build `-_uzgLRCP_-RLN1ZfnocY` used port 3015 with the test API on 8015. All ten catalog groups passed, including the nine that previously exceeded the context limit. Chrome recorded 41 GLB requests, 51 contexts across ten pages and zero catalog network or console errors. The capture run visited all 59 variants. The 18 photo-only entries expose no model toggle.

| Comparison | Pairs | Exact interior on switch | Exact interior on return | Max full-stage pixels changed | Max mean channel error / 255 |
|---|---:|---:|---:|---:|---:|
| Original paint | 41 | 41 | 41 | 0% | 0 |
| Racing Red, metallic | 41 | 41 | 41 | 0.386% | 0.1462 |
| Mobile, painted | 41 | 41 | 41 | 0% | 0 |

The interior excludes two pixel rows each at the top and bottom. The original full-stage checks below still include these rows. The painted view showed edge differences after the save message shifted the stage. No vehicle, plate, floor or lighting change was visible in the comparisons. These results apply after WebGL has rendered the model.

The M4 silhouette measured 804 of 1100 pixels with the paint panel closed and open, 520 of 701 at tablet width and 250 of 338 on mobile. The vehicle stayed inside the stage. Reviewed the ten local contact sheets for all rows. The refreshed paired views and retained auxiliary screenshots are in `.local/w55/current/index.html`. The annotated inventory distinguishes licensed exteriors, unfinished work, original prototypes and photos.

### How to read the results

- The earlier Wave 5 results are under `.local/wave5/verified`. Review 0, 8, 16, 24, 32 and 40 cover all 41 GLB mappings. Images 0 covers the 18 photo-only rows. The matching reference sheet contains only the exteriors with local reference photos.
- Wave 5.5 uses `.local/w55/current` and isolated browser data. Each completed group writes its own list and JSON measurements. Compare the paired default, painted and phone JPEGs. The tests measure lossless screenshots before JPEG export. During the measurement only, the camera toolbar is hidden. The page controls are visible in the other captures.
- Image mode copies the last transparent WebGL frame into a private 2D canvas on the same stage. Orbit interaction and damping stop while frozen. The frame updates on a resize or confirmed plate change. The camera and allocated scene survive the switch. The active vehicle owns the canvas and disposing the component discards it. No browser storage, URL, server upload or public cache contains this personalized frame.
- The WebGL fallback and unpersonalized catalog art use the stock GLB render or a licensed cutout. The offline still has no baked floor, reflections, shadows or personal data. CSS supplies a fallback floor when the renderer is unavailable. No-WebGL mode cannot reproduce arbitrary saved paint or a previous private camera.
- The mesh tests independently compare the actual projected silhouette with WebP alpha across 1100×474, 739×354, 338×210 and 1920×1046. They check width, height, center, tire baseline, non-clipping, four wheel contacts, protected materials and both plate clearances.
- The Chrome checks compare stage pixels for the live and frozen views and the restored camera. A pixel counts as changed at a luminance difference of 12/255. The tolerance is under 2% changed pixels and mean absolute channel error under 2/255. This is a separate measurement from the geometry threshold.

## Privacy and repeatability

- Public catalog cards come from stock renders or credited cutouts. The thumbnail build covers eight registration numbers in the source photos at their calibrated mount coordinates. Recheck the full sheet when changing any photo. For a new readable registration, add its code in `frontend/tools/photo-privacy.mjs` and verify the mount before generating the card. Source photos retain their original pixels. No registration from an owner belongs in these inputs.
- Run `npm.cmd --prefix frontend run previews -- --check` to check the generated previews. Run the browser suites against an isolated database. Keep every personalized QA capture in the ignored `.local` directory. The gallery and screenshots use synthetic registrations.
- In capture mode, each catalog group writes a checkpoint only after every row completes and the context, request and error checks pass. `GARAGEX_REUSE_CAPTURES=1` keeps existing auxiliary angles and photo images. It always remeasures the default, metallic and mobile pairs. Omit that flag after camera, lighting or geometry changes. Run `node frontend/tools/studio-review.mjs --refresh` at the repository root to regenerate the local gallery.
- The wheel test samples the rendered alpha at the projected lowest tire's horizontal position. A low front splitter can extend below that point. Separate assertions cover the full vertical silhouette. Both checks use the same camera projection as the renderer.

## Geometry review

The original 17 artist GLBs were decoded and inspected for meshes, door nodes and animation clips. The Aventador has 100 meshes, no animation clips and no named door assemblies. Its existing open pose is retained. The LC 500 has aftermarket wheels and a lowered stance. The A80 has a modified skirt, wheels and spoiler. No verified stock alternatives were available. The AMG GT has separate paint and wheel bindings. No substitute coupe was assigned. The R8 still needs mirrors and cockpit detail.

The W124 detail pass retains OverLord's shell, glass and wheel geometry. It adds trim fitted against the body, handles, a basic interior and wheel arch detailing. Its cabin, doors and wheel fit still need independent review. The 22 GarageX studies now use separate sets of cross-sections and roof widths, glass openings, interior and wheel details. Simplified fascia geometry, seams and materials still distinguish them from licensed artist models. They remain visible as prototypes for development and existing saved configurations.

## Sourcing decisions

Candidate listing review on 26 December. A listing is evidence for further review only. A download still needs an authorized path, clear provenance, compatible body and trim, inspected geometry, materials and license. No credentials, payments or click-through agreements were used.

- [E39 by Merc_TV](https://sketchfab.com/3d-models/bmw-5-series-e39-mk4-1995-2003-a6a2a783c59b47e1b9d56e08bebcdfc9), [Golf IV by Merc_TV](https://sketchfab.com/3d-models/volkswagen-golf-mk4-1997-2010-04c2531fdc984bada7024d2d666d51cb), [W124 by SuperScriptDEV2](https://sketchfab.com/3d-models/mercedes-w124-4f6f1811e7de4065a52e95a716bbce98), [W210 by gamegenjason](https://sketchfab.com/3d-models/mercedes-benz-e-class-w210-51115e147e6e484fb52c6b847e14ea46), [Kia by dannzjs](https://sketchfab.com/3d-models/kia-optima-k5-6fc788c08348419d92588f2f541c5b50) and [Prius by WolfGames36](https://sketchfab.com/3d-models/toyota-prius-2012-101e2683571946d89f055543150412d7) were absent from the local Objaverse path index. The [Sketchfab download API](https://sketchfab.com/developers/download-api) requires authenticated access. None of these files was acquired or cleared. Check the specific sedan or hatch and model year before considering them.
- [E60](https://sketchfab.com/3d-models/2007-2010-bmw-5series-e60-fb051ba83016478f9c107eb68789fd73) has noncommercial terms and a different year. The [Camry hybrid](https://sketchfab.com/3d-models/2022-toyota-camry-xv70-hybrid-7dfec078039643fe8480bbf24c7cb683) is a later model. The [992 GT3 RS listing](https://willitblender.dev/assets/631920c3-eed7-415e-a7b6-c936a14dd682) explicitly calls for brand permission for commercial use. None were integrated.
- Retain the [prior screening record](wave5-progress.md) including the rejected Prius scan, RS7, Vectra, i30 and Mustang candidates. Preserve the two separate Model 3 generations. The GR86 and BRZ still face right. The high-angle Corvette and source reflections remain visible.
