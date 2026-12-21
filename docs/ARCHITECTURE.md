# Architecture

## Wave 1 runtime

The Next.js App Router renders the landing page. The gallery and four descriptive previews use local assets. The browser calls the Django API directly using the public API base URL. Django loads settings through django-environ. PostgreSQL is the only database backend.

| Package | Responsibility |
| --- | --- |
| `config` | Settings, routes, health endpoint, schema and contract tests |
| `accounts` | Existing user model, registration, database sessions, profile APIs, password changes and email recovery |
| `vehicles` | Future market, variant and manufacturer-sourced specification records |
| `garage` | Future owner-scoped vehicles, photos, private plates and manual odometer readings |
| `customization` | Future 2D paint, wheel, exterior and plate previews |
| `maintenance` | Future service history, reminders and expenses |

REST Framework requires authentication by default. The health check and public account entry points explicitly allow anonymous requests. Future garage queries must also enforce ownership. Plates must start private, support editing and preserve US state-specific designs. A future AI Mechanic must ground its answers in verified sources and indicate uncertainty.

## Wave 2 account flow

Next.js renders the public landing page, account forms and an empty profile shell. The browser checks `/api/auth/me/` before displaying profile data and rechecks on focus, page restoration and once a minute while visible. Django enforces access for every private request and selects the user from the authenticated session. The browser stores the session ID in an HttpOnly cookie. PostgreSQL stores the session and the existing `accounts.User` records.

The database enforces uniqueness on the lowercase, trimmed email address. Empty addresses map to SQL NULL for the index so legacy users can still sign in by username. The migration checks for existing conflicts before adding the index. Registration also validates both identifiers and handles concurrent unique violations.

Recovery uses Django's password reset token generator and a small in-process delivery pool. A database row lock serializes token verification and password updates. A successful reset changes the password hash, invalidating earlier links and sessions. An authenticated password change refreshes only the current session.

## Planned domain model and branch policy

Next.js, TypeScript, Tailwind CSS; Django REST Framework; PostgreSQL.

Entities: User, VehicleVariant (market/year/engine), GarageVehicle (owner, variant, color, odometer), LicensePlate (country, region, text), TechnicalSpecification (variant, value, unit, source), Customization, ServiceRecord, Expense.

Use licensed 2D images and angle-specific overlays. Manual odometer entries replace mandatory drive tracking. Verify technical specifications against manufacturer sources. AM/RU/US plates require jurisdiction-specific validation; US designs vary by state.

Branches: main stable, dev integration, feature/* development.
