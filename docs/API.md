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

## Proposed endpoints for later waves

- GET /api/vehicles/variants/
- GET /api/vehicles/variants/{id}/specifications/
- GET, POST /api/garage/vehicles/
- GET, PATCH, DELETE /api/garage/vehicles/{id}/
- GET, POST /api/garage/vehicles/{id}/customizations/
- GET, POST /api/garage/vehicles/{id}/services/
- GET, POST /api/garage/vehicles/{id}/expenses/

Authenticated ownership checks on garage resources. Define schemas and errors before implementation.
