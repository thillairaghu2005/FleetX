# FleetX — Pure-Blood Fleet & Logistics Control Tower

FleetX is an enterprise light-first **Intelligent Fleet Operations & Logistics Control Tower** web application, REST/CSV API server, mobile **Driver Companion PWA**, and CLI written **100% in Blood** (`v0.0.30`).

> **Simulated Demo Tracking Notice:** FleetX runs on a deterministic Indian logistics demo dataset (`pkg/fleetx/data`) with **Simulated Demo Tracking** and multi-tenant organization isolation (`ORG-DEMO`, `ORG-CHN-EXP`, `ORG-SOUTH-CRG`).

---

## Workspace Structure

| Package | Path | Role |
|---|---|---|
| `fleetx.core` | `pkg/fleetx/core/` | Pure domain types, geo math, `en-IN` INR/date formatting, plate/phone/GSTIN validators, RBAC, CSV formula sanitization, referential integrity audit |
| `fleetx.data` | `pkg/fleetx/data/` | Deterministic seed engine (100 vehicles, 75 drivers, 500 shipments, 50 routes, 80 maintenance, 240 fuel, incidents, geofences, PODs, FASTag, compliance, vendors), multi-tenant `FleetStore`, real-time event bus, JSON snapshots |
| `fleetx.intel` | `pkg/fleetx/intel/` | Fleet KPIs, predictive maintenance health, driver behaviour telemetry, shipment delay risk, route optimizer, financial intelligence, What-If simulator, FleetX Copilot, 1,000-vehicle stress fixture |
| `fleetx.web` | `pkg/fleetx/web/` | Pure-Blood `http.App` server, `html.Buffer` SSR pages (all 42+ Control Tower & Driver PWA routes), inline SVG corridor maps & financial charts, JSON REST APIs, CSV exports |
| `fleetx` | `apps/fleetx/` | `@derive(cli.Command)` CLI (`serve`, `status`, `audit`, `query`, `export`, `stress`) |

---

## Interconnected Demo Dataset

All modules consume the centralized deterministic dataset anchored in an Indian logistics context (Chennai, Bengaluru, Hyderabad, Coimbatore, Mumbai, Pune, Kochi, Madurai, Hosur, Visakhapatnam) with `en-IN` INR formatting, kilometres, litres, and `Asia/Kolkata` conventions:

| Dataset | Exact Count |
|---|---:|
| Vehicles | 100 |
| Drivers | 75 |
| Shipments | 500 |
| Routes | 50 |
| Maintenance Records | 80 |
| Fuel Transactions | 240 |

---

## Commands

```sh
# Check types, ownership, and effects across all 5 packages
blood check

# Lint all packages
blood lint

# Run tests on the Blood VM (works without Clang)
blood test --engine vm --skip-tag native

# Run all tests including native http.call integration tests (requires Clang 16+)
blood test

# Build and run the FleetX CLI & web server (requires Clang 16+ / MSVC + Windows SDK on Windows)
blood build fleetx.main -o fleetx
./fleetx serve --port 3011
./fleetx status
./fleetx audit
./fleetx query -q "delayed shipments"
./fleetx export -q vehicles -o vehicles.csv
./fleetx stress --count 1000
```
