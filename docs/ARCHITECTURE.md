# Architecture

## Wave 1 runtime

The Next.js App Router renders the landing page. The gallery and four descriptive previews use local assets. The browser calls the Django API directly using the public API base URL. Django loads settings through django-environ. PostgreSQL is the only database backend.

| Package | Responsibility |
| --- | --- |
| `config` | Settings, routes, health endpoint, schema and contract tests |
| `accounts` | Minimal Django user model established in the initial migration for future authentication |
| `vehicles` | Future market, variant and manufacturer-sourced specification records |
| `garage` | Future owner-scoped vehicles, photos, private plates and manual odometer readings |
| `customization` | Future 2D paint, wheel, exterior and plate previews |
| `maintenance` | Future service history, reminders and expenses |

Only the health route is exposed. REST Framework requires authentication by default. Future garage queries must also enforce ownership. Plates must start private, support editing and preserve US state-specific designs. A future AI Mechanic must ground its answers in verified sources and indicate uncertainty.

## Planned domain model and branch policy

Next.js, TypeScript, Tailwind CSS; Django REST Framework; PostgreSQL.

Entities: User, VehicleVariant (market/year/engine), GarageVehicle (owner, variant, color, odometer), LicensePlate (country, region, text), TechnicalSpecification (variant, value, unit, source), Customization, ServiceRecord, Expense.

Use licensed 2D images and angle-specific overlays. Manual odometer entries replace mandatory drive tracking. Verify technical specifications against manufacturer sources. AM/RU/US plates require jurisdiction-specific validation; US designs vary by state.

Branches: main stable, dev integration, feature/* development.
