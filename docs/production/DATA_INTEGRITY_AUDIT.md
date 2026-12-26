# FleetX — Data Validation & Referential Integrity Audit

## 1. Centralized Zod Schemas (`src/lib/validation/schemas.ts`)

Implemented reusable runtime Zod schemas covering all 17 core business entities:
- `vehicleSchema` (Indian RTO plate regex `XX-00-XX-0000`, year bounds, capacity `200–60,000 kg`, fuel `0–100%`)
- `driverSchema` (Indian phone regex, email format, non-negative trip counters, rating `1–5`)
- `shipmentSchema`, `routeSchema` (origin != destination refinement), `dispatchSchema`
- `maintenanceSchema`, `fuelTransactionSchema`, `financialTransactionSchema`
- `incidentSchema`, `complianceDocSchema`, `warehouseSchema`, `vendorSchema` (15-char GSTIN regex)
- `customerAccountSchema`, `podSchema`, `notificationSchema`, `userAccountSchema`, `organizationSettingsSchema`
- Validated forward shipment transition matrix (`SHIPMENT_TRANSITIONS` + `isValidShipmentTransition()`).

## 2. Referential Integrity Audit Utility (`src/lib/validation/integrity.ts`)

`auditDatasetIntegrity(dataset)` verifies:
- Exact base record counts (`100` vehicles, `75` drivers, `500` shipments, `50` routes, `80` maintenance, `240` fuel)
- Uniqueness of primary IDs, registration plates, and tracking numbers
- Foreign-key existence across vehicles, drivers, routes, shipments, dispatches, maintenance, fuel, and PODs
- Capacity rule check (flags warning if shipment weight exceeds assigned vehicle capacity)
- Numeric sanity (positive distances, weights, values, fuel quantities)

Surfaced live in `/system-health` and covered by automated Vitest assertions in `tests/fleetx-core.test.ts`.
