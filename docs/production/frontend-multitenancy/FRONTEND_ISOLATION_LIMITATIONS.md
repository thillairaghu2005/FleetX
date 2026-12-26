# Frontend Isolation & Browser Persistence Limitations

> **Explicit Notice:** This implementation provides simulated frontend organization isolation and browser-based data persistence. It does not provide real backend security, server-side authentication, shared cloud storage, or production multi-tenancy.

## What Is Functional vs. Simulated

| Capability | FleetX 3.0 Status | Important Boundary |
|---|---|---|
| Multiple organizations & switching | Functional (client-side) | Simulated in browser memory and `localStorage` |
| Organization-scoped vehicles & shipments | Functional (client-side) | Frontend array partitioning per `organizationId` |
| Vehicle & shipment CRUD + archiving | Functional (browser persisted) | Persists per browser profile on a single device |
| Role & member switching | Functional (demo simulation) | Controls UI previews only; bypassable via browser DevTools |
| Live vehicle simulation | Simulated telemetry | Client-side route interpolation along corridor coordinates |

## Known Limitations

1. **No Security Boundary:** Any browser user can inspect or modify `localStorage` (`fleetx-multitenant-v3`) directly; frontend role checks do not authenticate users or authorize tenants.
2. **No Cross-Device Sync or Multi-User Collaboration:** Edits saved in one browser profile are invisible on other browsers or devices.
3. **Storage Quota:** `localStorage` typically caps around 5 MB per origin; storing huge CSV imports (thousands of records across dozens of orgs) could hit quota limits (`lastSaveError` captures quota failures safely).
4. **Shared Secondary Modules:** Supporting modules (`drivers`, `routes`, `maintenance`, `fuel`, `warehouses`, `incidents`, `vendors`, `complianceDocs`) retain the shared base demo dataset and are not individually partitioned/persisted across custom organizations in FleetX 3.0.
5. **Production Requirements:** Moving to real multi-tenancy requires a backend API, JWT/OAuth identity provider, server-side tenant authorization (`organizationId` enforced per query), and PostgreSQL / cloud storage.
