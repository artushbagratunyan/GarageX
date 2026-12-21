# Proposed architecture

Next.js, TypeScript, Tailwind CSS; Django REST Framework; PostgreSQL.

Entities: User, VehicleVariant (market/year/engine), GarageVehicle (owner, variant, color, odometer), LicensePlate (country, region, text), TechnicalSpecification (variant, value, unit, source), Customization, ServiceRecord, Expense.

Use licensed 2D images and angle-specific overlays. Manual odometer entries replace mandatory drive tracking. Verify technical specifications against manufacturer sources. AM/RU/US plates require jurisdiction-specific validation; US designs vary by state.

Branches: main stable, dev integration, feature/* development.
