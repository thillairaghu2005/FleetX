# Organization Demo Architecture (Frontend Multi-Tenancy)

> **Scope Statement:** This implementation provides simulated frontend organization isolation and browser-based data persistence. It does not provide real backend security, server-side authentication, shared cloud storage, or production multi-tenancy.

## Overview

FleetX 3.0 introduces tenant-scoped organization workspaces executed strictly inside the Next.js frontend and persisted locally in browser storage (`localStorage`, key `fleetx-multitenant-v3`).

## Core Components & Layers

1. **Types & Schemas (`src/types/fleet.ts`, `src/data/organizations/organizations.ts`, `src/data/organizations/members.ts`)**
   - `Organization` model (`id`, `name`, `slug`, `description`, `industry`, `email`, `phone`, `website`, `address`, `city`, `state`, `country`, `logo`, `status`, `createdAt`, `updatedAt`)
   - `OrganizationMember` model (`id`, `organizationId`, `name`, `email`, `role`, `membershipStatus`, `joinedAt`)
   - Zod schemas: `organizationInputSchema` and `memberInputSchema`
2. **Scoped Repositories & Services**
   - Vehicles: `src/data/vehicles/{vehicle-repository.ts,vehicle-validation.ts,vehicle-service.ts}`
   - Shipments: `src/data/shipments/{shipment-repository.ts,shipment-validation.ts,shipment-service.ts}`
3. **Browser Persistence (`src/data/persistence/`)**
   - `storage-adapter.ts` — Safe `localStorage` wrapper with SSR/test memory fallback
   - `storage-migrations.ts` — Schema versioning (`CURRENT_STORAGE_VERSION = 3`), v2-to-v3 migration, backup snapshot, and JSON corruption recovery
   - `persistence-manager.ts` — Load, save, validate, and clear persisted multi-tenant state
4. **Centralized Store & Hooks**
   - `src/stores/fleet-store.ts` holds `organizations`, `activeOrganizationId`, `membersByOrg`, `vehiclesByOrg`, `shipmentsByOrg`, `settingsByOrg`, and derives active `vehicles`, `shipments`, and `selectedOrg` slices synchronously.
   - Modular store wrappers and hooks: `src/stores/organization-store.ts`, `src/stores/vehicle-store.ts`, `src/stores/shipment-store.ts`, `src/hooks/use-active-organization.ts`, `src/hooks/use-organization-vehicles.ts`, `src/hooks/use-organization-shipments.ts`.

## Organization Switching Flow

When `switchOrganization(orgId)` is called:
1. Validates the organization exists and has `status === "Active"`.
2. Updates `activeOrganizationId`, `selectedOrg`, and organization-merged `settings`.
3. Replaces active `vehicles` and `shipments` arrays via `getVehiclesByOrganization` and `getShipmentsByOrganization` (excluding archived items).
4. Clears ephemeral tenant-specific state (`recentlyViewed`, `emergencyVehicleIds`, `simulationTick`).
5. Persists `activeOrganizationId` to browser storage without full-page reload.

## Affected Modules

Dashboard, Live Fleet, Vehicles (`/vehicles`, `/vehicles/[id]`), Shipments (`/shipments`, `/shipments/[id]`), Control Tower, Analytics, Financials, Reports, Route Optimization, Global Search (`Ctrl+K`), and Settings reflect the active organization's `vehicles`, `shipments`, and organization label. Other secondary modules (`drivers`, `routes`, `maintenance`, `fuel`) retain the shared base demonstration dataset and are not claimed as individually org-partitioned.
