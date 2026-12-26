# Persistent Vehicle Management

> **Scope Statement:** This implementation provides simulated frontend organization isolation and browser-based data persistence. It does not provide real backend security, server-side authentication, shared cloud storage, or production multi-tenancy.

## Repository, Validation & Service Layer

- `src/data/vehicles/vehicle-repository.ts` — `getVehiclesByOrganization` (supports active-only or include-archived lookup) and `findVehicleInOrganization`.
- `src/data/vehicles/vehicle-validation.ts` — Uses `vehicleSchema` (Zod) plus per-organization registration number uniqueness (`isRegistrationUniqueInOrg`). The same plate number is permitted across two separate organizations while blocked within the same organization.
- `src/data/vehicles/vehicle-service.ts` — `createVehicleInOrg`, `updateVehicleInOrg`, `archiveVehicleInOrg`, and `nextVehicleIdForOrg`.

## Data Model Additions (`Vehicle`)

Preserves all existing fields and adds multi-tenancy/audit properties:
- `organizationId`
- `vehicleNumber`
- `capacityUnit` (`"kg"` | `"tons"`)
- `createdAt`, `updatedAt`, `createdBy`, `updatedBy`
- `archivedAt` (`string | null`)

## Supported UI Workflows (`/vehicles`, `/vehicles/[id]`)

- **Organization Isolation:** Displays and mutates only `vehiclesByOrg[activeOrganizationId]`. Visiting `/vehicles/[id]` for another organization's vehicle displays a tenant-scoped not-found view.
- **CRUD & Archive:** Add vehicle, edit vehicle, archive with confirmation, and restore archived vehicles via the `Active / Archived / All records` filter.
- **Search, Filters & Bulk Actions:** Text search (ID, plate, make, model, location, driver), status/type/fuel filters, sortable columns, pagination, bulk status changes, bulk archive, CSV import, and org-tagged CSV export (`fleetx-vehicles-<org-slug>`).
- **Empty State:** Newly created empty organizations display an empty state prompting to add a vehicle or load optional sample fleet data.
- **Persistence:** Every mutation commits through `savePersistedTenantState` before confirming via toast.
