# Architecture

## Wave 1 runtime

The Next.js App Router renders the landing page. The gallery and four descriptive previews use local assets. The browser calls the Django API directly using the public API base URL. Django loads settings through django-environ. PostgreSQL is the only database backend.

| Package | Responsibility |
| --- | --- |
| `config` | Settings, routes, health endpoint, schema and contract tests |
| `accounts` | Existing user model, registration, database sessions, profile APIs, password changes and email recovery |
| `vehicles` | Shared read-only model-year variants and catalog importer. Manufacturer-sourced service specifications are planned. |
| `garage` | Owner-scoped vehicles, private photos and plates, odometer, active selection and local segmentation |
| `customization` | Saved paint and finish per garage vehicle. Future parts and comparison features can extend this boundary. |
| `maintenance` | Future service history, reminders and expenses |

REST Framework requires authentication by default. The health check and public account entry points explicitly allow anonymous requests. Garage queries enforce ownership. Plates are private and editable, with US state codes retained for future state-specific designs. A future AI Mechanic must ground its answers in verified sources and indicate uncertainty.

## Wave 2 account flow

Next.js renders the public landing page, account forms and an empty profile shell. The browser checks `/api/auth/me/` before displaying profile data and rechecks on focus, page restoration and once a minute while visible. Django enforces access for every private request and selects the user from the authenticated session. The browser stores the session ID in an HttpOnly cookie. PostgreSQL stores the session and the existing `accounts.User` records.

The database enforces uniqueness on the lowercase, trimmed email address. Empty addresses map to SQL NULL for the index so legacy users can still sign in by username. The migration checks for existing conflicts before adding the index. Registration also validates both identifiers and handles concurrent unique violations.

Recovery uses Django's password reset token generator and a small in-process delivery pool. A database row lock serializes token verification and password updates. A successful reset changes the password hash, invalidating earlier links and sessions. An authenticated password change refreshes only the current session.

## Wave 3 garage

Next.js serves an empty shell until the session check succeeds. Django selects personal records by the authenticated user. A per-account row lock serializes vehicle mutations and a conditional unique constraint permits at most one active vehicle per account. Vehicle and photo changes commit together. A protected foreign key keeps shared variant data independent of each user's personal choices. Uploaded cars have manual identity fields. Plates are private text fields on the garage record. Formatting and visual designs remain future work.

PostgreSQL stores normalized PNGs alongside owner IDs, avoiding a second public media server and orphaned files on transaction rollback. The browser requests previews with credentials and edits candidate masks locally. The API builds the final transparent PNG from private source pixels. The original and confirmed cutout remain available for later Studio work. See [garage operations](GARAGE.md).

## Wave 4 studio

Each catalog row represents one brand, model, generation, production year and equipment combination. Selection runs locally on the small catalog and the API also exposes filtered rows and options. A validated admin manifest or an exact code selects a reviewed entry through `vehicles.registry`. Both the read API and the write authorization check use this registry. The garage view loads the renderer on demand. Changes to body materials are local to that instance until the user saves. A one-to-one customization records the asset ID, color and finish separately from the vehicle's recorded color. See [3D vehicles](wave-4-3d-vehicles.md) for extension points and [asset onboarding](vehicle-assets.md) for the license and import workflow.

## Planned domain model and branch policy

Next.js, TypeScript, Tailwind CSS; Django REST Framework; PostgreSQL.

Entities: User, VehicleVariant (market/year/engine), GarageVehicle (owner, variant, color, odometer), LicensePlate (country, region, text), TechnicalSpecification (variant, value, unit, source), Customization, ServiceRecord, Expense.

Use licensed 2D images and angle-specific overlays. Manual odometer entries replace mandatory drive tracking. Verify technical specifications against manufacturer sources. AM/RU/US plates require jurisdiction-specific validation; US designs vary by state.

Branches: main stable, dev integration, feature/* development.
