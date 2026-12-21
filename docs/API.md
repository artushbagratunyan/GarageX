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

## Proposed endpoints for later waves

- GET /api/vehicles/variants/
- GET /api/vehicles/variants/{id}/specifications/
- GET, POST /api/garage/vehicles/
- GET, PATCH, DELETE /api/garage/vehicles/{id}/
- GET, POST /api/garage/vehicles/{id}/customizations/
- GET, POST /api/garage/vehicles/{id}/services/
- GET, POST /api/garage/vehicles/{id}/expenses/

Authenticated ownership checks on garage resources. Define schemas and errors before implementation.
