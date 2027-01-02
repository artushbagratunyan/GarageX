# Garage operations

## Setup

Follow [Windows or Compose startup](../README.md) with the existing environment. Run `python manage.py migrate` and `python manage.py import_catalog` from `backend`. The [catalog](CATALOG.md) includes the four starter variants. Repeating the import preserves primary keys, personal records and model assignments. No account migration or database reset is required.

## Choosing and painting a catalog vehicle

Use **Choose from catalog** to search for a model, engine or year. Select a card or narrow the filters in order. Single matches fill in automatically. Save the vehicle, then use **Active vehicle** to switch between your cars. **Edit vehicle** changes the variant or personal details.

The 2021 BMW M4 Competition opens in 3D. Choose **Customize** and save a finish to the selected garage record. Catalog badges separate licensed 3D models, approximate 3D prototypes and 2D cutouts. Vehicles without a matching model stay in 2D. Uploaded cars retain their private cutouts. See the [studio guide](wave-4-3d-vehicles.md) for controls and the [inventory](wave5-vehicle-assets.md) for asset limits.

## Framing and plates

Choose a country in either add flow or in **Edit vehicle**. Type or paste `35aa555` for an AM preview of **35 AA 555**. US plates require a state or DC. Use **Save vehicle** to commit the form. In the studio use **Edit plate** and **Confirm plate** to change only the plate while keeping the camera and paint. Choose **No plate** and confirm to clear it. Cancel discards the draft.

For a new photo, use the guide to capture the front and near side together with the nose pointing left. Include the whole car and a visible bumper. After confirming the cutout, adjust scale and position. **Open original** opens the normalized source. A side photo keeps its original perspective. Upload another angle if the mount is hidden.

1. Choose **Place plate**. Tap the center of the visible mount or choose **Start keyboard placement**.
2. Increase **Placement zoom** and drag the numbered corners clockwise from top left. Focus a corner to use the arrow keys. Hold Shift for smaller steps. Keep the points on the car. GarageX checks the geometry and transparency. The owner identifies the correct mount.
3. Use **Undo placement**, **Reset placement** or **Cancel placement** as needed. Choose **Apply placement**, then **Save vehicle**. Replacing the photo requires a fresh placement. Framing and plate rendering leave the underlying PNGs unchanged.

### Automatic cutouts

The CPU inference adapter uses [unileon-robotics' ONNX export](https://huggingface.co/unileon-robotics/YOLO11-ONNX) of [Ultralytics YOLO11m-seg](https://docs.ultralytics.com/models/yolo11/). The model card identifies AGPL-3.0. Review the [upstream licensing terms](https://www.ultralytics.com/license) before redistribution, hosted or proprietary use. Resolve licensing or replace the model before a deployment that cannot meet the applicable terms. No weights are distributed in this repository or Docker image.

From the repository root on Windows, after installing the backend requirements, run the following once with internet access.

```powershell
backend\.venv\Scripts\python.exe backend\manage.py install_garage_model
```

For Compose-only installation use a one-off writable mount before startup. Compose mounts this directory read-only for the API. The command runs inside the backend image and needs no user images or database connection.

```powershell
docker compose build backend
docker compose run --rm --no-deps --user root -v ./backend/.models:/app/.models:rw backend python manage.py install_garage_model
docker compose up --build
```

The installer verifies the 89,865,388-byte file at revision `0e2a3f195ae62a25bc038ee9665b8e4ac5b98793` against SHA-256 `6ddbf8620ea851da85a1036d1aeaa189cb42028266d215c0cf8c4de72668a617` before replacing `backend/.models/yolo11m-seg.onnx`. A second invocation verifies the existing file. Restart the API after replacing weights. Inference is local with no remote fallback. Missing weights, runtime load errors and inference failures surface as HTTP 503. Reinstall the pinned backend packages, verify the model and restart. The catalog and hand-painted selection remain available.

## Photo pipeline

1. Choose a single-frame JPEG, PNG or WebP of at most 12 MiB, 64–8192 pixels per side and at most 20 million pixels. Django decodes the image, applies EXIF orientation, downsizes to a maximum 1600-pixel edge, flattens input transparency and re-encodes with no source metadata. The original in GarageX is this normalized PNG. Retain the full-resolution source separately.
2. Upload triggers a processing request automatically. The model sees a padded 640 × 480 frame. COCO car detections at confidence 0.23 and above are filtered for overlap and tiny masks. Up to eight instance masks are mapped back to source dimensions and refined against image edges. Confidence measures detection, not edge accuracy.
3. Choose one candidate. Check wheels, mirrors, glass and paint edges, especially for low confidence, overlapping vehicles, similar backgrounds, very thin parts or shadows. Faint color fringes or clipped details can remain. Retry after changing the image if necessary. With no detection, choose **Select manually**, enable **Trace original** and restore the vehicle. Trace is a visual guide and never becomes part of the cutout. Use **Erase**, **Restore**, the size slider and up to six undo steps. The focused canvas also accepts arrow keys, Shift for fine movement and Space to paint.
4. Confirm the alpha mask and save the vehicle. Django uses its stored source colors, clears hidden RGB in transparent regions and saves a lossless RGBA PNG. Manual selection trusts the owner's outline. A mixed transparent/opaque mask is required. The app cannot guarantee semantic correctness of manual edits. Reprocessing starts a new draft. Saving replaces the old photo atomically. Canceling leaves the saved image intact.

## Storage and limits

- Both PNGs are PostgreSQL binary fields. Authenticated no-store views return only the owner's assets. Masks are sent directly in the process response and kept in browser memory while editing. No public upload folder, browser credential storage or external photo service is used.
- Replacing a draft or canceling requests deletion. Vehicle deletion cascades to the private photo. Unattached drafts expire after 24 hours. Upload and reprocessing clean up that owner's expired drafts, and Compose purges expired rows on startup. Schedule `python manage.py purge_garage_drafts` daily in long-lived environments. Access expires independently of the purge schedule.
- The development API limits photo operations to 30 per minute per account and serializes inference per process. Requests are synchronous. Plan worker and database capacity, shared rate limiting, storage quotas and reverse proxy body limits for deployment. A browser timeout or abandoned tab may leave a draft until cleanup.

## Verification

The pre-change baseline on `feature/wave3-my-garage` matched the Wave 2 merge `2449a58` on `dev` and `origin/dev`. The worktree was clean. ESLint, TypeScript, Django system checks, all 19 existing tests and Compose configuration validation passed. The local Docker Linux engine was unavailable.

Use the [API contract](API.md) and README checks. With the model installed, native Django tests exercise the licensed single photo, a two-car composite and the Wave 1 tool scene. The live browser tests use only these local fixtures. Tests requiring model weights skip explicitly when the file is absent. The standalone backend image also lacks frontend test fixtures. Set `GARAGEX_GARAGE_SCREENSHOTS=1` for garage-only captures under ignored `.local`. Never capture credentials, accounts or private user content.

Additional local checks used [The Two Lamborghinis](https://commons.wikimedia.org/wiki/File:The_Two_Lamborghinis_(6004980516).jpg) by Riley ([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)) and [Lonesome Mountain rises behind Floating Island Lake](https://commons.wikimedia.org/wiki/File:Lonesome_Mountain_rises_behind_Floating_Island_Lake_(48290727261).jpg) by Jacob W. Frank, NPS (public domain). Both were resized and converted to WebP for local inference only.

### Manual checks

- Register and skip, then open My Garage from Profile and from signed-in navigation. Check that a signed-out visit redirects to login.
- Choose a make, transmission and model-year reference. Change make and confirm incompatible choices clear. Save mileage zero, edit a plate with leading zeroes and verify that only the owner can see it.
- Add an uploaded car, inspect the alpha boundary, correct it, save and reload. Switch active cars, sign out and back in, then verify the active choice. Cancel a reprocess and check that the previous cutout remains.
- Delete the active car and confirm fallback, then remove the last vehicle. Verify a second account still has its own independent records. Test keyboard controls and narrow screens.
