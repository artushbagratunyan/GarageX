# Wave 5.6 · TRELLIS.2 research · 2026-12-30

**Retain all current vehicle assignments.** The free accelerated service produced three loadable inspection models from four photographs. None met the quality bar for an editable exterior. No inference service, dependency, media, generated model, database change or new catalog code belongs in the application as a result of this test.

## Environment and API evidence

The [official code](https://github.com/microsoft/TRELLIS.2) documents Linux and an NVIDIA GPU with at least 24 GB of VRAM. A Windows RTX 3050 with 6 GB and 16 GB system RAM falls outside that configuration. No CUDA stack, model weights or Blender setup was installed. The [4B model card](https://huggingface.co/microsoft/TRELLIS.2-4B) lists the base model. No guaranteed free hosted inference endpoint was established.

The [Microsoft Space](https://huggingface.co/spaces/microsoft/TRELLIS.2) exposed [Gradio API metadata](https://microsoft-trellis-2.hf.space/gradio_api/info) including `/generate_glb`. Revision `f345c5274b7c85fdd3ea3031033ec75ae5dd8284` [declares 240 GPU seconds](https://huggingface.co/spaces/microsoft/TRELLIS.2/blob/f345c5274b7c85fdd3ea3031033ec75ae5dd8284/app.py). The four initial calls accepted files but returned event errors. Retrying the E39 with normal event handling gave an empty error. The detailed queue response rejected a **360 second** request as above the allowed maximum. No official GLB was returned. This trial cannot establish the output quality of the stock model or the exact source of the duration discrepancy.

The [Upsampler community Space](https://huggingface.co/spaces/Upsampler/trellis-2) exposes [`/image_to_glb`](https://upsampler-trellis-2.hf.space/gradio_api/info). Its [implementation](https://huggingface.co/spaces/Upsampler/trellis-2/blob/457cf008156175b6fdd1a8895d674e24b032b7f2/app.py) uses Microsoft's pipeline with Voyager Turbo shape flows at revision `8e7a565b9d7f931e77b329bf21daf916c1763485`. The 512 setting requests 30 GPU seconds. Calls used anonymous access, seed 56, a target of 150,000 faces and 1,024 px textures. The fourth request hit the ZeroGPU run limit. No account, purchase or paid API was used.

[Hugging Face's published tiers](https://huggingface.co/docs/hub/spaces-zerogpu#usage-tiers) list two GPU minutes for anonymous users and five for free accounts with a 24-hour reset. Additional run limits, queue load and app-specific reservations matter. A free account cannot be assumed to support the official endpoint's observed duration. Use the [Gradio interface](https://huggingface.co/docs/hub/spaces-api-endpoints) only as an optional offline authoring tool. Verify quotas again before any further request.

## Public-domain photo inputs

Only the screened vehicle cutouts were submitted. Masks removed backgrounds and covered registration areas. Metadata was stripped. The stock service received centered square RGB tensors on black. The community service received RGBA cutouts. No GarageX customer files, proprietary models or restored W211 imagery left the workspace.

| Reference | Author | Identification limits |
| --- | --- | --- |
| [Facelift BMW E39](https://commons.wikimedia.org/wiki/File:01-04_BMW_E39.jpg) | IFCAR | 5 Series sedan. 530i, exact year and wheel package unconfirmed. |
| [Late W124](https://commons.wikimedia.org/wiki/File:94-95_Mercedes-Benz_E-Class_sedan.jpg) | IFCAR | US E-Class sedan. E320 and exact year unconfirmed. |
| [W140 S600](https://commons.wikimedia.org/wiki/File:Mercedes-Benz_S600_W140.jpg) | TTTNIS | V12 badge visible. Year, market and wheelbase unconfirmed. |
| [W211 E320](https://commons.wikimedia.org/wiki/File:03-06_Mercedes_Benz_E320_sedan.jpg) | IFCAR | Pre-facelift US E320. Exact year unconfirmed. |

## Experimental exports

Times below include upload, queue, processing and download in a single attempt. Bytes are decimal. Each optimized file retains the original triangle count and both WebP image hashes. The third size is for a separately exported eight-group experiment.

| Turbo output | Seconds | Original bytes | Meshopt bytes | Grouped bytes | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| E39 | 37.49 | 4,917,760 | 1,478,560 | 1,573,972 | 147,318 |
| W124 | 44.65 | 4,736,436 | 1,417,320 | 1,501,072 | 141,518 |
| W140 | 28.77 | 4,826,288 | 1,383,644 | 1,486,348 | 149,146 |
| W211 | Quota refusal | — | — | — | — |

- Each raw GLB contains one mesh, one opaque material, one base-color texture and one metallic/roughness texture. No named replaceable parts. The W124 required a quarter turn around Y to face the studio camera.
- All nine containers and their independently decoded forms passed Khronos validation without errors or warnings. A geometry diagnostic found 182, 196 and 122 faces respectively with winding opposite averaged normals in the raw files. Treat these as review flags. There were no zero-area triangles in the raw models.
- GarageX GLTFLoader, MeshoptDecoder, `prepareVehicle` and the existing studio still renderer loaded all nine. Six transparent views per variant covered front, rear, left, right and both three-quarter views. The 18 raw vs optimized pairs had silhouette intersection over union of 0.99993 or better at alpha >20 and mean absolute RGB differences below one 8-bit level inside the silhouette union. This measures compression fidelity only. Three additional renders approximate the viewpoint of each input for visual inspection.
- The local interactive inspector also uses the GarageX model module, lighting constants and Three.js controls. Chrome exercised all three selections, orbit, reset, grouped material activation and color changes. The offline comparison page was checked at 320, 390, 820 and 1440 CSS pixels. A physical phone and the full authenticated application were not used for these unregistered models.
- A spatial heuristic divided each index buffer into body, glass, lamps, trim and four wheel regions. The viewer enabled metallic paint on the experimental body binding. Color spilled into the W124 lamps and left jagged boundaries and patches of original color on every car. Opaque window surfaces contain baked reflections. Wheel regions share contours with surrounding bodywork. These groups cannot drive production paint or wheel swaps.

## Visual assessment

The BMW broadly matches the roofline but merges the grille and headlights. Glazing reproduces tree reflections from the photo. The W124 has a distorted fascia, mismatched mirror detail and blurred alloy cutouts. The W140 retains the squared silhouette but loses the grille, wheel, lens and trim detail needed to distinguish a specific S600. Compared with the original GarageX E39 and the local W124 study, close inspection exposes significantly less editable detail.

Scaling the longest axis to 4.8 studio units produces widths of 1.808, 2.412 and 2.229 respectively. Estimated wheel-region minima differ by up to 0.0124, 0.0521 and 0.0007 studio units. These proxies show proportion and grounding risks, especially on the W124. They do not establish actual vehicle dimensions. W211 has no generated mesh to compare. No view establishes exact trim or rear geometry from one front photograph.

## Rights and integration gate

The [Microsoft repository](https://github.com/microsoft/TRELLIS.2#%EF%B8%8F-license) and [Turbo weight card](https://huggingface.co/voyager-so/TRELLIS.2-Turbo) identify MIT materials. [DINOv3](https://github.com/facebookresearch/dinov3/blob/main/LICENSE.md) has separate terms. The official pipeline references [BRIA RMBG 2.0](https://huggingface.co/briaai/RMBG-2.0), whose free weights have noncommercial restrictions. This trial prepared masks locally. The community implementation references BiRefNet and its own encoder source. Check the exact exporter stack, including [nvdiffrast](https://github.com/NVlabs/nvdiffrast/blob/main/LICENSE.txt) and [nvdiffrec](https://github.com/NVlabs/nvdiffrec/blob/main/LICENSE.txt), before considering commercial deployment. Those NVIDIA source licenses limit use of the covered software by third parties to research and evaluation. That limitation alone does not classify the generated GLBs. Terms on inference software and weights do not settle ownership or redistribution of a generated model.

Keep these outputs private for evaluation. Before any catalog proposal, verify the provider and component terms, vehicle designs and branding, image provenance and output redistribution rights. Require multiple matching reference angles, measured proportions, independent exterior parts, paint isolation, axle and tire contact, both plate mounts, rights evidence and visual approval. Do not attach the research W140 to an existing S-Class record or use an unrelated vehicle as a substitute.
