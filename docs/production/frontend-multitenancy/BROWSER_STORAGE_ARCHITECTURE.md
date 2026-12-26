# Browser Storage Architecture

> **Scope Statement:** This implementation provides simulated frontend organization isolation and browser-based data persistence. It does not provide real backend security, server-side authentication, shared cloud storage, or production multi-tenancy.

## Storage Strategy

FleetX 3.0 uses a centralized, versioned `localStorage` persistence manager (`src/data/persistence/`) rather than IndexedDB because the multi-tenant JSON payload (organizations, members, vehicles, shipments, and UI preferences) fits comfortably within synchronous `localStorage` limits (~400–550 KB across seeded orgs) and enables instant zero-flicker Zustand hydration without duplicating persistence engines.

## Storage Keys & Schema

- **Active key:** `fleetx-multitenant-v3` (`STORAGE_KEY_V3`)
- **Schema version:** `3` (`CURRENT_STORAGE_VERSION`)
- **Legacy key:** `fleetx-state-v2` (`LEGACY_STORAGE_KEY_V2`)
- **Pre-migration backup:** `fleetx-backup-pre-migration` (`BACKUP_STORAGE_KEY`)

### Stored Payload (`PersistedTenantSnapshot`)
- `schemaVersion`: number (`3`)
- `savedAtIso`: ISO-8601 timestamp
- `activeOrganizationId`: currently selected organization ID
- `organizations`: `Organization[]`
- `membersByOrg`: `Record<string, OrganizationMember[]>`
- `vehiclesByOrg`: `Record<string, Vehicle[]>`
- `shipmentsByOrg`: `Record<string, Shipment[]>`
- `settingsByOrg`: per-organization settings overrides
- `uiPrefs`: role, widgets, saved filters, recently viewed, table density

## Lifecycle, Migration & Recovery

1. **Idempotent Seeding & Restoration:** `hydrateFromStorage()` runs once per mount in `AppShell`, calling `loadPersistedTenantState`. When `fleetx-multitenant-v3` is absent, defaults load cleanly without overwriting future mutations on reload.
2. **v2-to-v3 Migration:** When `fleetx-state-v2` exists without `v3`, existing settings and UI preferences are backed up to `BACKUP_STORAGE_KEY` and carried into `ORG-DEMO` seamlessly.
3. **Corrupted Storage Recovery:** Invalid JSON or malformed object shapes trigger automatic backup to `BACKUP_STORAGE_KEY`, clear the corrupted `v3` entry, restore all default seeded organizations with `ORG-DEMO` active, and surface a non-blocking recovery toast notice.
4. **High-Frequency Simulation Exemption:** `tickSimulation()` updates coordinates in memory every 1.5s without serializing storage on every tick, avoiding serialization overhead.
5. **Reset Demo Data:** `resetDemoData()` clears persisted storage (`STORAGE_KEY_V3` and `LEGACY_STORAGE_KEY_V2`) and restores all predefined demo organizations (`100` / `25` / `40` vehicles; `500` / `80` / `120` shipments) only when explicitly confirmed by the user.
