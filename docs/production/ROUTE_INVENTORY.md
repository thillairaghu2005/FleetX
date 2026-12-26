# FleetX — Authoritative Route Inventory & Discrepancy Resolution

## 1. Resolving the Build Table vs. Playwright Route Count Discrepancy

In FleetX 1.0:
- `next build` printed **`Generating static pages ... (31/31)`** and listed **`33` total lines** in the route table (`/` + `/_not-found` + `/icon.png` + `/apple-icon.png` + `25` static `(app)` routes + `4` dynamic `[id]` `(app)` routes). Note `/favicon.ico` is served statically.
- Playwright (`scripts/verify-fleetx.mjs`) previously tested **`29` routes**: `25` static `(app)` pages + `4` single dynamic ID instances (`/vehicles/VH-001`, `/drivers/DRV-001`, `/shipments/SHP-1001`, `/routes/RT-001`).
- **Untested routes in 1.0:**
  1. `/` (`src/app/page.tsx` redirect to `/dashboard`)
  2. `/_not-found` (`404` error handling)
  3. Multiple valid dynamic parameter instances (e.g., `VH-050`, `DRV-040`, `SHP-1460`, `RT-025`)
  4. Invalid dynamic parameter instances (`INVALID-999` across all 4 `[id]` routes)

---

## 2. Complete FleetX 2.0 App Router Inventory

| # | Route Pattern | Type | Module |
|---|---|---|---|
| 1 | `/` | Static Redirect | Entry redirect -> `/dashboard` |
| 2 | `/_not-found` | Static System | Custom 404 page (`src/app/not-found.tsx`) |
| 3 | `/manifest.webmanifest` | Metadata | Driver PWA Web App Manifest |
| 4 | `/control-tower` | Static App | Logistics Control Tower |
| 5 | `/dashboard` | Static App | Fleet Overview Dashboard |
| 6 | `/live-fleet` | Static App | Live Fleet & Historical Playback Map |
| 7 | `/dispatch` | Static App | Dispatch Management |
| 8 | `/shipments` | Static App | Shipment Management (500 records) |
| 9 | `/shipments/[id]` | Dynamic App | Shipment Tracking & POD |
| 10 | `/pod` | Static App | Digital Proof of Delivery |
| 11 | `/routes` | Static App | Route Planning (50 corridors) |
| 12 | `/routes/[id]` | Dynamic App | Route Corridor Detail & Map |
| 13 | `/route-optimization` | Static App | Intelligent Route Optimizer |
| 14 | `/vehicles` | Static App | Vehicle Management (100 records) |
| 15 | `/vehicles/[id]` | Dynamic App | Vehicle Detail & Specs |
| 16 | `/drivers` | Static App | Driver Management & Behaviour (75 records) |
| 17 | `/drivers/[id]` | Dynamic App | Driver Profile & Telemetry |
| 18 | `/fuel` | Static App | Fuel & Anomaly Detection (240 txns) |
| 19 | `/maintenance` | Static App | Maintenance & Predictive Health (80 records) |
| 20 | `/warehouses` | Static App | Warehouse & Hub Management |
| 21 | `/incidents` | Static App | Incident Management |
| 22 | `/geofencing` | Static App | Geofencing & Location Intelligence |
| 23 | `/compliance` | Static App | Compliance & FASTag Ledger |
| 24 | `/financials` | Static App | Fleet Financial Intelligence |
| 25 | `/customer-portal` | Static App | Self-Service Customer Portal |
| 26 | `/vendors` | Static App | Vendor Management |
| 27 | `/copilot` | Static App | FleetX AI Copilot |
| 28 | `/simulator` | Static App | What-If Scenario Simulator |
| 29 | `/notifications` | Static App | Notification & Alert Center |
| 30 | `/analytics` | Static App | Operational Analytics |
| 31 | `/reports` | Static App | Report Center |
| 32 | `/system-health` | Static App | System Health & Integration Readiness |
| 33 | `/settings` | Static App | Settings, RBAC & Webhooks |
| 34–42 | `/driver` + 8 subroutes | Static PWA | Mobile Driver Companion PWA (`/driver/dashboard`, `my-vehicle`, `my-trips`, `shipments`, `navigation`, `proof-of-delivery`, `incidents`, `profile`) |
