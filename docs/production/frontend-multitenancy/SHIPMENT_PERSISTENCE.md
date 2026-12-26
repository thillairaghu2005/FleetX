# Persistent Shipment Management

> **Scope Statement:** This implementation provides simulated frontend organization isolation and browser-based data persistence. It does not provide real backend security, server-side authentication, shared cloud storage, or production multi-tenancy.

## Repository, Validation & Service Layer

- `src/data/shipments/shipment-repository.ts` — `getShipmentsByOrganization` and `findShipmentInOrganization`.
- `src/data/shipments/shipment-validation.ts` — Enforces `shipmentSchema`, `isTrackingUniqueInOrg`, `validateVehicleAssignmentForOrg`, and `isValidShipmentTransition` (`SHIPMENT_TRANSITIONS`).
- `src/data/shipments/shipment-service.ts` — `createShipmentInOrg`, `updateShipmentInOrg`, `transitionShipmentInOrg`, `archiveShipmentInOrg`, and `nextShipmentIdForOrg`.

## Enforced Business Rules

1. **Same-Organization Vehicle Assignment:** Only non-archived vehicles belonging to `activeOrganizationId` that are not `Maintenance` or `Offline` can be assigned. Cross-org vehicle IDs are rejected.
2. **Capacity Validation:** `shipment.weightKg <= vehicle.capacityKg` is validated before creation or update; over-capacity assignments return an explicit validation error.
3. **Validated State Machine:** Transitions follow `SHIPMENT_TRANSITIONS` (`Pending -> Confirmed -> Picked Up -> In Transit -> Out for Delivery -> Delivered`, plus `Delayed`/`Cancelled` branches). Invalid backward/terminal transitions (such as `Delivered -> Pending` or `Pending -> Delivered`) are rejected.
4. **Persistent Timeline History:** Every status transition appends `{ id, previousStatus, status, location, timestampIso, actor, note }` to `shipment.timeline`.

## Supported UI Workflows (`/shipments`, `/shipments/[id]`)

- Create, edit, transition status, cancel (with confirmation), archive, and restore shipments.
- Filter by Active/Archived state, status, priority (`Standard`, `Express`, `Priority`), destination city, and corridor route.
- Bulk selection for status confirmation and bulk archiving, CSV import, and organization-scoped CSV export (`fleetx-shipments-<org-slug>`).
- Tenant-isolated detail page (`/shipments/[id]`) displaying `previousStatus -> status`, actor, timestamp, notes, and interactive corridor map.
