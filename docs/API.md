# GarageX API

## Wave 1

`GET /api/health/` is public and returns HTTP 200 with an `application/json` body.

```json
{
  "status": "ok",
  "service": "GarageX API"
}
```

This is a liveness check for the Django process. It does not query PostgreSQL or verify migrations. Check the database separately with `python manage.py migrate --check` in the configured backend environment.

The landing page requests this URL in the browser on load and 30 seconds after each check finishes. A six-second timeout, failed request, unsuccessful response or unexpected payload displays an unavailable state with a retry button. CORS allows only configured frontend origins.

Generate the OpenAPI schema from `backend/` with `python manage.py spectacular --validate --fail-on-warn` using the backend virtual environment.

## Wave 2 authentication

Send JSON using credentialed browser requests. Before every POST or PATCH, call `GET /api/auth/csrf/` with cookies enabled and send the returned `csrfToken` in the `X-CSRFToken` header. This also applies to anonymous registration, login and password recovery. Signing in rotates the CSRF secret.

| Method and path | JSON fields | Success |
| --- | --- | --- |
| `GET /api/auth/csrf/` | None | 200 with a masked `csrfToken` and CSRF cookie |
| `POST /api/auth/register/` | `first_name`, `last_name`, `username`, `email`, `password`, `confirm_password` | 201 with the profile and a session |
| `POST /api/auth/login/` | `identifier` (username or email), `password` | 200 with the profile and a session |
| `POST /api/auth/logout/` | None | 204 after session invalidation |
| `GET /api/auth/me/` | None | 200 with the current profile |
| `PATCH /api/auth/me/` | `first_name` and/or `last_name` | 200 with the saved profile |
| `POST /api/auth/change-password/` | `current_password`, `new_password`, `confirm_password` | 200 with a confirmation and refreshed session |
| `POST /api/auth/forgot-password/` | `email` | 200 with the same message for all valid addresses |
| `POST /api/auth/reset-password/` | `uid`, `token`, `new_password`, `confirm_password` | 200 with a confirmation. Log in again. |

The profile contains only `first_name`, `last_name`, `username`, `email` and `date_joined`. Logout, profile access and password changes require a session. No client-supplied user ID selects a profile. New usernames are case-sensitive and may contain letters, numbers, dots, plus signs, hyphens or underscores. Email lookup and uniqueness are case-insensitive.

The reset email links to `/reset-password#uid=…&token=…` on the configured frontend. The client reads these values into memory and submits them in the request body.

### Errors

The response contains an `errors` object whose keys are input fields or `non_field_errors`. Each value is a list of messages.

```json
{"errors":{"confirm_password":["Passwords do not match."]}}
```

Invalid data or credentials return 400. Missing or expired sessions return 401. A missing or invalid CSRF token or untrusted origin returns 403. Throttled requests return 429 with a `Retry-After` header.

## Wave 3 private garage

Send session cookies on all requests and the Wave 2 CSRF header on all writes. Use JSON unless multipart is indicated. Missing or foreign records return 404. Lists are arrays. A 204 has no body.

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/vehicles/variants/`, `/api/vehicles/variants/{id}/` | 200 with read-only catalog rows or one variant. Each includes seven identity fields, optional local image path and credit URL. |
| GET | `/api/vehicles/options/` | 200 with distinct sorted brand, model, generation, year, engine and body options for the matching variants. |
| GET, POST | `/api/garage/vehicles/` | 200 with your cars or 201 with the newly active car |
| GET, PATCH, DELETE | `/api/garage/vehicles/{id}/` | 200 with one car, 200 after editing supplied fields or 204 on removal. Deleting the active car selects the oldest remaining record. |
| POST | `/api/garage/vehicles/{id}/activate/` | 200 with the new active car |

Both list and options accept optional `make` (brand), `model`, `generation`, `year`, `engine` and `body_type` filters. For example, `/api/vehicles/options/?make=Honda&model=Civic&generation=FK8&year=2018` returns two engine choices. Use `q` for a case-insensitive search across specifications, name and code. All terms must match. Invalid years return 400.

Send either `variant_id` or a confirmed draft `photo_id` with `make` and `model`. For photos, optionally add `year` (four digits), `generation`, `engine`, `fuel` and `transmission`. Unknown details can stay empty. Catalog specifications come from the referenced row. Choose a new variant on a catalog edit, or send a replacement draft on a photo edit. Omit the draft to keep a saved photo. Responses contain `variant` (nested or null), `photo` (UUID or null), `id`, `active`, manual details and personal fields. The server derives ownership and rejects extra vehicle fields.

Optional personal fields include `color`, `nickname`, `odometer_km` (null or 0–2147483647), `plate_country`, `plate_state` and `plate_text` (string, up to 24 characters). Set all three plate strings to empty to clear. New AM numbers require two ASCII digits, two Latin letters and three digits. The API accepts spaces between groups and stores uppercase compact text such as `00AB007`. Unchanged legacy AM strings survive unrelated edits. RU takes text. US requires a state code or DC and text. Leave state empty elsewhere.

The optional private `studio` field stores image framing and the owner's plate area. Omit it on unrelated PATCH requests. Send null to clear the frame and corners. A replacement photo or a different variant clears the old frame automatically. For example, this payload frames a catalog image for variant ID 12.

```json
{"studio":{"source":"catalog-12","scale":1,"x":0,"y":0,"corners":null}}
```

For private cutouts use the confirmed photo UUID as `source`. The scale range is 0.65–1.25. Each position is a fraction of the available movement from center, from −1 to 1. Only private photos accept non-null `corners`. Supply four [x,y] pairs clockwise from top left in the oriented full PNG frame, with each coordinate from 0 to 1. The server checks image identity, ownership, convexity and cutout opacity at each corner and the center. Catalog mounts stay in the frontend. Plate and placement data stay on the private garage record and never enter the public asset URLs.

### Photo protocol

All paths below start with `/api/garage/photos/`. An ID refers to an owner-scoped photo UUID. See [limits and runtime setup](GARAGE.md).

| Method | Relative path | Request and result |
| --- | --- | --- |
| POST | collection | Multipart `image` returns 201 with `{"id":"…"}` for a draft |
| GET | `{id}/original/` | 200 image/png with the oriented, normalized source |
| POST | `{id}/process/` | No fields. Returns 200 with `{"candidates":[{"confidence":0.94,"mask":"data:image/png;base64,…"}]}`. The client starts this immediately after upload. Retry on the same draft. |
| POST | `{id}/confirm/` | Multipart `mask`, a PNG with an alpha channel matching the source dimensions. Returns 200 with the draft ID. |
| GET | `{id}/cutout/` | 200 image/png with transparency after confirmation |
| POST | `{id}/reprocess/` | No fields. Clones a saved original into a new draft, returns 201 with ID. Call process, confirm, then PATCH the vehicle. |
| DELETE | `{id}/` | 204 when discarding an unattached draft |

Each candidate is a full-frame alpha mask for one detection. Pick one, optionally edit its alpha or paint a manual selection from empty, then confirm. Empty results return an empty array. Low-confidence candidates require review. The server combines the submitted alpha with its own source pixels. Confirmation alone does not save the car. Attaching a draft consumes it. An unavailable, unconfirmed or already attached ID fails validation.

Errors use the account envelope, for example `{"errors":{"image":["Choose a file of 12 MiB or less."]}}`. Expect 400 for invalid images, masks or combinations, 401/403 for session or CSRF failures, 404 for expired drafts or absent previews, 415 for unsupported request types, 429 for photo throttling and 503 with an image error when local model loading or inference fails. Manual selection and catalog routes remain available.

## Wave 4 vehicle paint

The variants endpoints and nested garage variant now include `code`, `body_type`, `trim`, `drivetrain` and `asset`. An empty string denotes unknown metadata or a missing image. A null asset means there is no reviewed 3D model for that variant. The registry supplies the asset ID, local GLB or glTF path, camera direction, material groups, original finish, capabilities, credits and optional attachment map. See [vehicle assets](vehicle-assets.md).

Each garage vehicle contains `customization`, either null or the saved paint for the current asset. Read through the existing garage list or detail endpoint. To replace the current paint, send an authenticated JSON PUT to `/api/garage/vehicles/{id}/customizations/` with the Wave 2 CSRF header.

```json
{"asset_id":"bmw-m4-g82-competition","color":"#C1121F","finish":"metallic","appearance":"solid"}
```

Success returns 200 and the same shape with uppercase six-digit HEX. Allowed finishes are `glossy`, `metallic` and `matte`. Use `solid` for plain body paint or `m_performance` for assets advertising that capability. Older clients may omit `appearance`. The API retains the existing choice for the same asset and defaults to solid for a new configuration. Restoring the original paint uses the registry's original values and the same save operation. This does not change the recorded vehicle color. Validation errors use the existing 400 envelope. Invalid fields, stale asset IDs and unsupported vehicles cannot overwrite an existing save. Missing sessions return 401, missing CSRF returns 403 and missing or unowned vehicles return 404.

## Proposed endpoints for later waves

- GET /api/vehicles/variants/{id}/specifications/
- GET, POST /api/garage/vehicles/{id}/services/
- GET, POST /api/garage/vehicles/{id}/expenses/

Authenticated ownership checks on garage resources. Define schemas and errors before implementation.
