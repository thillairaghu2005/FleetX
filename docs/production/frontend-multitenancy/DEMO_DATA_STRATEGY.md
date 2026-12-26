# Demo Data Strategy (Multi-Organization Seeding)

> **Scope Statement:** This implementation provides simulated frontend organization isolation and browser-based data persistence. It does not provide real backend security, server-side authentication, shared cloud storage, or production multi-tenancy.

## Predefined Organizations & Exact Counts

| Organization ID | Name | Location | Industry | Vehicles | Drivers (Hint/Linked) | Shipments |
|---|---|---|---:|---:|---:|---:|
| `ORG-DEMO` | FleetX Demo Logistics | Chennai, Tamil Nadu | Logistics Provider | 100 | 75 | 500 |
| `ORG-CHN-EXP` | Chennai Express Logistics | Chennai, Tamil Nadu | Transportation | 25 | 18 | 80 |
| `ORG-SOUTH-CRG` | Southern Cargo Solutions | Bengaluru, Karnataka | Cargo and Freight | 40 | 30 | 120 |

## Deterministic Generation Rules

- **Primary Organization Preservation (`ORG-DEMO`):** `tagPrimaryOrgVehicles` and `tagPrimaryOrgShipments` annotate the exact original 100 vehicles and 500 shipments from `createInitialDataset()` with `organizationId: "ORG-DEMO"` without changing any counts, IDs (`VH-001..VH-100`, `SHP-1001..SHP-1500`), routes (`50`), drivers (`75`), maintenance (`80`), or fuel transactions (`240`).
- **Isolated Tenant IDs:** Additional organizations receive prefixed deterministic IDs (`CHN-VH-001..025`, `CHN-SHP-1001..1080`, `STH-VH-001..040`, `STH-SHP-1001..1120`) and isolated tracking numbers generated via `createRng(hashSeed(organizationId))` in `src/data/organizations/organization-seeds.ts`.
- **Empty New Organizations:** User-created organizations initialize with `[]` vehicles and `[]` shipments unless `"Load optional sample vehicles and shipments"` is checked or `"Load sample dataset"` is triggered later.
