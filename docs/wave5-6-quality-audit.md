# Wave 5.6 vehicle quality audit

**1 January 2027 · `feature/wave5-6-model-quality` · working files based on `0f8c6b3b8793dcf16ba445ff6d73cc332d3fded2`**

The original audit covered 59 variants across 39 GLBs and 16 photos. One new model, the 1997 long-wheelbase Mercedes-Benz S 600, brings the primary review set to **60 variants, 40 GLBs and 16 photos**. The 530i, E320 W124 and AMG GT revisions reuse existing variant codes. The 20 earlier replacement cases remain open. See the [asset ledger](wave5-vehicle-assets.md) for file paths, credits, available modes and local differences, and [project status](../PROJECT_STATUS.md) for verification and publication status.

| Present condition | Variants | Distinct presentations |
| --- | ---: | ---: |
| A · Realistic local references | 2 | 2 |
| B · Acceptable with minor improvements | 11 | 9 |
| Further review needed before grading A or B | 9 | 9 |
| C · Replacement geometry required | 20 | 20 |
| D · Photo only | 18 | 16 |
| Total | 60 | 56 |

The separate review group preserves the earlier eight major-refinement cases and adds the first S 600. A revised candidate can warrant further work without requiring wholesale replacement. E and F describe overlapping future needs and release risks. Neither adds catalog entries.

Grades reflect visual review of the 55 original unplated studio images and stock photos, candidate comparisons, decoded geometry and material checks. A single image cannot verify hidden sides, factory equipment or exact trim. Keep prototype and unfinished labels until review. Scores refer to the primary local workspace. The restored W211 in A is restricted. The original shared W211 study has no benchmark grade.

## A. High-quality realistic references

| Vehicle | Variant codes | GLB bytes | Triangles | Finding or next check |
| --- | --- | ---: | ---: | --- |
| 2021 BMW M4 Competition Coupe · G82 | `bmw-m4-g82-2021-competition` | 3,887,088 | 179,033 | Preserve kidneys, lamp layering, continuous hood highlights and split graphics. |
| 2005 Mercedes-Benz E-Class E320 Sedan · W211 | `mercedes-e-class-w211-2005-e320` | 10,370,536 | 715,419 | Preserve smooth panels, twin lamps, grille chrome and stock wheels. Local-only rights hold. |

### Benchmark measurements from the 59-variant baseline

| Registered local reference | BMW M4 Competition | Mercedes-Benz W211 |
| --- | ---: | ---: |
| SHA-256 prefix | `3b34dbb739` | `61c69960f7` |
| Meshes / materials | 26 / 18 | 38 / 35 |
| Geometry buffers in bytes | 7,918,386 | 18,908,124 |
| Embedded images | Five 512 × 512 WebPs | None |
| Paintable meshes | 3 plus separate graphics | 1 |
| Window alpha | 0.73 | 0.68 to 0.82 |
| Lamp cover alpha | 0.492 | 0.19 to 0.23 |
| 3D / 2D width at 1100 × 474 | 804.68 / 803.58 px | 797.26 / 796.49 px |
| 3D / 2D width at 338 × 210 | 250.80 / 250.80 px | 250.80 / 250.80 px |

The M4 shows well-separated grille slats, wheel spokes and brake details, sharp panel edges against continuous reflections, and readable inner lamp geometry. The W211 achieves a comparable visual hierarchy with modelled brightwork, individual lamps and separate window tuning. Preserve transparent covers over visible optics, narrow chrome highlights, tire contact, and uninterrupted body reflections at showroom distance. Match the real vehicle silhouette before increasing tessellation. The W211 costs about 2.4 times the M4's measured geometry storage. These buffer totals exclude textures, renderer allocations, JS objects and GPU overhead.

Across the baseline, all 39 file hashes matched the recorded ten-digit version prefixes and all registered node and material pairs resolved. Total GLB size was 83,179,724 bytes. The local Three.js pass applied red paint in three finishes and checked 2,275 protected mesh materials for changes. The largest tire contact error was 0.107 mm in normalized showroom coordinates. Maximum projected width difference between the 3D silhouette and the stock WebP alpha bounds was 2.22 px or less across the two tested sizes. Image decode was stubbed only in the Node geometry pass. The separate stock-image review used the actual rendered files.

## B. Acceptable models requiring minor improvements

The FK8 shares one body across three catalog codes. Counts below sum stored mesh primitives once. The 40 local GLBs total 8,741,657 stored triangles. In the prepared scene, instancing raises the Aventador to 323,209 triangles, Challenger to 289,767 and Civic FK8 to 266,591.

| Vehicle | Variant codes | GLB bytes | Triangles | Finding or next check |
| --- | --- | ---: | ---: | --- |
| 2015 Lamborghini Huracán LP 610-4 Coupe | `lamborghini-huracan-2015-lp610-4` | 1,913,888 | 316,684 | Keep the wedge and side intake. Check headlight depth and dark wheel-well contrast. |
| 2016 Dodge Challenger SRT Hellcat Coupe · III (2014 facelift) | `dodge-challenger-iii-hellcat-2016` | 1,575,256 | 241,662 | Preserve the shoulder and hood. Review lamp recesses and dark-on-dark tires. |
| 2018–19 Honda Civic Type R Hatchback · FK8 | `honda-civic-fk8-2018-320`<br>`honda-civic-fk8-2018-306`<br>`honda-civic-fk8-2019-320` | 1,183,492 | 265,642 | Keep the Type R aero. Check lamp accents and front fog color across these shared exteriors. |
| 2008 Nissan GT-R Coupe · R35 | `nissan-gt-r-r35-2008` | 10,318,024 | 401,203 | Keep sculpted front fenders. Review flat grille patches, dark wheels and texture memory. |
| 2016 Audi R8 quattro Coupe · 4S | `audi-r8-4s-2016` | 3,068,836 | 278,312 | Preserve side blades. Retain unfinished label pending close inspection of the opaque-looking glass and nose. |
| 2020 Audi RS6 Avant Wagon · C8 | `audi-rs6-c8-2020` | 5,004,428 | 496,339 | Preserve the wagon profile. Check lower intakes and brake detail. |
| 2019 Toyota GR Supra Coupe · A90 | `toyota-gr-supra-a90-2019` | 2,850,076 | 341,645 | Preserve the double-bubble roof and side surfacing. Check the dark lamp inserts. |
| 2014 Mercedes-Benz E-Class E350 Sedan · W212 | `mercedes-e-class-w212-2014-e350` | 7,441,084 | 293,722 | Keep the cabin and chrome. Review the opaque-looking lamps and bumper trim. |
| 2003 BMW M3 Coupe · E46 | `bmw-m3-e46-2003` | 3,918,808 | 431,750 | Keep side vents and hood. Review near-white rims and headlamp texture. |

## Further review needed

| Vehicle | Variant codes | GLB bytes | Triangles | Finding or next check |
| --- | --- | ---: | ---: | --- |
| 2016 Mercedes-Benz AMG GT Coupe · C190 | `mercedes-amg-gt-c190-2016` | 1,543,652 | 175,529 | Projector emission and bright brake reflections reduced without changing the binary mesh. Review intake depth, tire detail and remaining chrome reflections. |
| 2000 Nissan Skyline GT-R Coupe · R34 | `nissan-skyline-gt-r-r34-2000` | 1,029,296 | 62,468 | Improve wheel curvature, lamp recesses and the hard transitions around the hood. |
| 2012 Lamborghini Aventador LP 700-4 Coupe | `lamborghini-aventador-2012-lp700-4` | 1,876,052 | 298,902 | Raised doors interrupt the normal exterior comparison. Check a closed configuration and side glass. |
| 1995 Toyota Supra Coupe · A80 (Mk IV) | `toyota-supra-a80-1995` | 4,832,884 | 435,654 | Revisit wheel offset, thick bezels and broad white glare on the bumper. |
| 2018 Lexus LC 500 Coupe · URZ100 | `lexus-lc-500-2018` | 3,543,928 | 253,741 | Check the wide fenders, projecting lip and aftermarket-style wheels against the stock variant. |
| 1994 Mercedes-Benz E-Class E320 Sedan · W124 | `mercedes-e-class-w124-1994-e320` | 2,444,952 | 231,156 | Revised pillars, side glass, weatherstrips, shoulder, bumper returns, optics and eight-hole wheel machining. The arches and tires still have visible facets. Keep the unfinished label. |
| 2021 Tesla Model 3 Standard Range Plus Sedan · Pre-Highland | `tesla-model-3-2021` | 183,756 | 26,942 | Round the faceted arches, improve windshield transitions and deepen the light assemblies. |
| 2002 BMW 5 Series 530i Sedan · E39 | `bmw-5-e39-2002-530i` | 3,138,816 | 545,466 | The cut roof opening now carries a curved glass pane. Review panel reflections, cabin detail and lamp transitions. Keep the prototype label. |
| 1997 Mercedes-Benz S-Class S 600 Sedan · W140 · V140 long wheelbase | `mercedes-s-class-w140-1997-s600` | 2,373,212 | 430,156 | Improved bumper radius, body crown, cladding, lamp depth, six-hole alloys, visible dashboard and seats. Review the estimated contour transitions, script and cabin proportions on a phone. |

### Revisions since the baseline

| Vehicle | Previous local bytes / triangles | Review SHA-256 prefix | Review bytes / triangles |
| --- | ---: | --- | ---: |
| 2016 Mercedes-Benz AMG GT Coupe · C190 | 1,365,396 / 175,529 | `5a4ac06060` | 1,543,652 / 175,529 |
| 1994 Mercedes-Benz E-Class E320 Sedan · W124 | 2,632,280 / 73,984 | `b1bae0606d` | 2,444,952 / 231,156 |
| 2002 BMW 5 Series 530i Sedan · E39 | 2,832,316 / 498,460 | `587ccda2ea` | 3,138,816 / 545,466 |
| 1997 Mercedes-Benz S-Class S 600 Sedan · W140 · V140 long wheelbase | New model | `1a4b67bacf` | 2,373,212 / 430,156 |

The S 600 first entered the feature catalog on 31 December as a new vehicle. Compare its stance, glasshouse, wheelbase and brightwork with a [1997 S 600 photo set](https://bringatrailer.com/listing/1997-mercedes-benz-s600-5/) and the [US manual](https://manualzz.com/doc/65247668/mercedes-s-600-1997-owner-s-manual). The first draft `0c3d45f7e8` was refined into the optical revision `49b6b7ec65`. The first catalog model was d74345257d. January’s revision changes both the shell and the cabin.

## C. Poor models requiring replacement geometry

These are the same 20 variants marked D in the original audit. Keep the current prototypes identified as such until each body has a credible vehicle-specific replacement. A shared sedan or SUV with different badges would leave the listed defects unresolved.

| Vehicle | Variant codes | GLB bytes | Triangles | Finding or next check |
| --- | --- | ---: | ---: | --- |
| 2000 Mercedes-Benz E-Class E320 Sedan · W210 | `mercedes-e-class-w210-2000-e320` | 681,856 | 119,140 | Replace slab nose and circular inserts with the W210 twin-oval front and matching fenders. |
| 2004 Mercedes-Benz C-Class C200 Kompressor Sedan · W203 | `mercedes-c-class-w203-2004-c200` | 690,672 | 118,708 | Redraw the W203 hood, linked headlights and shorter trunk. |
| 2003 BMW 3 Series 330i Sedan · E46 | `bmw-3-e46-2003-330i` | 700,136 | 119,740 | Reconstruct the sedan nose and window kick-up separately from the M3 coupe. |
| 2005 BMW 5 Series 530i Sedan · E60 | `bmw-5-e60-2005-530i` | 691,112 | 118,396 | Rebuild upswept lenses, arcing body crease and trunk profile. |
| 2012 BMW 5 Series 528i Sedan · F10 | `bmw-5-f10-2012-528i` | 706,484 | 120,316 | Rebuild wide kidneys, shoulder line and headlamp-to-fender transition. |
| 2008 BMW X5 3.0si SUV · E70 | `bmw-x5-e70-2008` | 721,968 | 126,868 | Rebuild SUV hood, roof rails, glazing and wheel openings. |
| 2015 Hyundai Sonata 2.4 GDi Sedan · LF | `hyundai-sonata-lf-2015` | 656,956 | 111,676 | Rebuild LF grille, swept lights and side-window taper. |
| 2017 Hyundai Elantra 2.0 Sedan · AD | `hyundai-elantra-ad-2017` | 642,528 | 109,804 | Redraw AD front corners and compact cabin proportions. |
| 2016 Kia Optima GT Sedan · JF | `kia-optima-jf-2016` | 641,680 | 111,100 | Sculpt Optima grille, rocker and C-pillar trim. |
| 2021 Kia K5 1.6T Sedan · DL3 | `kia-k5-dl3-2021` | 647,224 | 111,436 | Rebuild the fastback roof, grille and jagged light signature. |
| 2013 Toyota Camry 2.5 Sedan · XV50 | `toyota-camry-xv50-2013` | 630,056 | 110,668 | Replace the shared nose with a distinct XV50 fascia and fender crease. |
| 2018 Toyota Camry Sedan · XV70 | `toyota-camry-xv70-2018` | 653,172 | 110,740 | Rebuild broad lower intake, swept lights and roofline. |
| 2011 Toyota Prius Hybrid Liftback · XW30 | `toyota-prius-xw30-2011` | 663,376 | 117,364 | Correct wedge, split rear screen and angular lamp housings. |
| 2010 Lexus RX 350 SUV · AL10 | `lexus-rx-350-2010` | 687,504 | 119,668 | Rebuild RX shoulders, quarter glass and hood crown. |
| 2000 Opel Astra 1.6 Hatchback · G | `opel-astra-g-2000` | 665,156 | 117,940 | Reconstruct hatchback C-pillar, Opel grille and lamp shape. |
| 2000 Opel Vectra 1.8i Sedan · B | `opel-vectra-b-2000` | 644,828 | 112,732 | Rebuild Vectra hood ridge, sweeping mirrors and lamp junctions. |
| 2001 Volkswagen Golf 1.6 Hatchback · IV | `volkswagen-golf-iv-2001` | 680,420 | 121,924 | Rebuild Mk4 pillars, round lamp internals and lower bumper. |
| 2025 Deepal S07 79.97 kWh SUV | `deepal-s07-2025` | 652,428 | 114,724 | Rebuild split lamp housings and crossover profile. |
| 2023 Li Auto L7 Pro SUV | `li-auto-l7-pro-2023` | 643,700 | 115,444 | Give the light bar, SUV side glass and front bumper physical depth. |
| 2023 Hongqi E-QM5 560 km Plus Sedan | `hongqi-e-qm5-2023` | 651,044 | 111,844 | Reconstruct slatted grille surround, split lamps and roof arc. |

## D. Photo-only vehicles

All 18 codes have deliberate fallbacks. The two BRZ and two GR86 transmissions share one photo per vehicle. No broken mandatory GLB was identified in the baseline.

| Vehicle | Variant codes | GLB bytes | Triangles | Finding or next check |
| --- | --- | ---: | ---: | --- |
| 2022 Subaru BRZ Coupe · both gearboxes | `us-2022-brz-automatic`<br>`us-2022-brz-manual` | — | — | Retain original right-facing image and both transmissions. |
| 2022 Toyota GR86 Coupe · both gearboxes | `us-2022-gr86-automatic`<br>`us-2022-gr86-manual` | — | — | Retain original right-facing image and both transmissions. |
| 2021 BMW M3 Competition Sedan · G80 | `bmw-m3-g80-2021-competition` | — | — | Check for a G80 Competition sedan with the tall vertical grille. |
| 2018 BMW M5 Sedan · F90 | `bmw-m5-f90-2018` | — | — | Require the F90 sedan and factory bumper. |
| 2016 Mercedes-Benz AMG C 63 Sedan · W205 | `mercedes-amg-c63-w205-2016` | — | — | Require the W205 sedan rather than a coupe. |
| 2018 Mercedes-Benz AMG E 63 4MATIC+ Sedan · W213 | `mercedes-amg-e63-w213-2018` | — | — | Require the W213 sedan with matching fascia. |
| 2020 Audi RS7 Sportback Liftback · C8 | `audi-rs7-c8-2020` | — | — | Require the C8 Sportback rather than the RS6 body. |
| 2023 Porsche 911 GT3 RS Coupe · 992 | `porsche-911-992-gt3-rs-2023` | — | — | Require GT3 RS aero and rear wing. |
| 2021 Porsche 911 Turbo S Coupe · 992 | `porsche-911-992-turbo-s-2021` | — | — | Require Turbo S body and active spoiler. |
| 2016 Ford Mustang GT Fastback · VI | `ford-mustang-vi-gt-2016` | — | — | Require the 2016 GT fascia and fastback. |
| 2020 Chevrolet Corvette Stingray Targa · C8 | `chevrolet-corvette-c8-2020-stingray` | — | — | Acquire a lower-angle photo if available. Check Stingray trim. |
| 2021 Volkswagen Golf GTI Hatchback · VIII | `volkswagen-golf-viii-2021-gti` | — | — | Preserve Mk8 GTI details and wheel identity. |
| 2018 Hyundai i30 N Performance Hatchback · III | `hyundai-i30-iii-2018-n` | — | — | Require the N hatchback and its lower trim. |
| 2018 Kia Stinger GT Liftback · CK | `kia-stinger-2018-gt` | — | — | Match the early GT liftback. |
| 2024 Tesla Model 3 Sedan · Highland | `tesla-model-3-highland-2024` | — | — | Require Highland lighting and body revisions. |
| 2023 Honda Civic Type R Liftback · FL5 | `honda-civic-fl5-2023-329` | — | — | Require the FL5 hatchback rather than reusing FK8. |

## E. Future AI generation candidates

The 18 photo-only codes in D need 16 unique exteriors. The 20 variants in C need new geometry. Those **38 codes covering 36 exteriors** are candidates for future generation if an accurate, licensed model cannot be obtained. No model requires AI as its only source. Keep usable photos and clearly labeled studies until the alternative passes trim, rights, paint, plate and full-orbit review.

Future evaluation must accept arbitrary vehicles outside these lists, including user-supplied photographs. Require permission to process each photo, protect personal plates and keep uploads and derived private models out of the public catalog. No generation pipeline was added in this wave.

## F. Licensing and attribution review

- Retain the [M4 attribution](../frontend/public/models/bmw-m4-g82/CREDITS.txt), including the original author, web adaptation and GarageX edits. The historical listing alone cannot establish current upstream availability.
- The restored W211 remains private. Preserve Merc_TV and szymonpasterczyk734 and the CC BY 4.0 change record. Verify the origins and redistribution terms of the underlying body and wheels before any publication.
- The revised AMG GT derives from [Yan Carvalho's credited model](../frontend/public/models/amg-gt-c190/CREDITS.txt). The [public asset metadata](https://api.sketchfab.com/v3/models/661dcab94455463784651a3ebc63cfb9) confirmed the author, download availability and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) on 31 December. This license permits commercial redistribution and adaptation with attribution, a license reference and change notices. Retain the Objaverse source chain. Separate brand rights and exact trim still need review. Check exact trim against [Thesupermat's 2015 reference](https://commons.wikimedia.org/wiki/File:Festival_automobile_international_2015_-_Mercedes_AMG_GT_-_003.jpg), CC BY-SA 4.0. The reference image is separate from the model.
- Preserve [OverLord's W124 attribution](../frontend/public/models/e-class-w124/CREDITS.txt) and change notes with all derivatives. The [source metadata](https://api.sketchfab.com/v3/models/4b468dbe4b6d4ca994bc7066b90781e2) covers the licensed exterior. Check exact trim and separate brand rights before release.
- The E39 and new S 600 are GarageX studies. See the [feature branch provenance review](wave5-6-quality-progress.md#publication-boundary). Keep commercial use of marks on the release checklist. The [third-party W140 listing](https://api.sketchfab.com/v3/models/5aa79c5c1b674f359e71921ef3999f64) provided no redistributable model. It supplied no geometry.
- The screened GR86 model had noncommercial terms. The screened BRZ conversion had unresolved provenance and year. Both stay excluded. The separate [BRZ and GR86 photos](CATALOG.md#image-credits) retain their CC BY-SA 3.0 notices. Preserve each remaining photo's CC BY-SA 4.0 credits and adaptation notices in the [ledger](wave5-vehicle-assets.md).
- Review [asset onboarding](vehicle-assets.md) and [visual checks](vehicle-visual-qa.md) before approving a release. Check the actual source terms for each model and derived image. Mask any source-photo registrations before sharing comparisons.
