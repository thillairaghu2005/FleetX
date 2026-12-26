# FleetX — New Module Architecture

## Directory Additions & Responsibilities

```text
src/
├── app/(app)/
│   ├── control-tower/page.tsx       # Centralized operational command center
│   ├── copilot/page.tsx             # Full-page FleetX AI Copilot workspace
│   ├── route-optimization/page.tsx  # Dual-polyline corridor optimizer
│   ├── financials/page.tsx          # INR operating margins & vehicle profitability
│   ├── pod/page.tsx                 # Digital Proof of Delivery gallery & capture
│   ├── dispatch/page.tsx            # Dispatch queue, bulk dispatch & approvals
│   ├── geofencing/page.tsx          # Virtual boundaries & dwell/deviation logs
│   ├── incidents/page.tsx           # Incident triage & audit trail
│   ├── warehouses/page.tsx          # Regional hub capacity & dock queues
│   ├── compliance/page.tsx          # Statutory documents & FASTag ledger
│   ├── customer-portal/page.tsx     # Consignee tracking, GST invoice & tickets
│   ├── vendors/page.tsx             # Partner & workshop SLA registry
│   ├── simulator/page.tsx           # What-if scenario & delivery risk engine
│   └── notifications/page.tsx       # Alert severity, acknowledge & resolve center
├── components/
│   ├── copilot/copilot-drawer.tsx   # Global slide-over + embeddable Copilot UI
│   ├── maps/
│   │   ├── live-fleet-map.tsx       # Extended with playback, geofences, clusters, heatmap
│   │   ├── route-compare-map.tsx    # Original vs optimized corridor Leaflet map
│   │   └── geofence-map.tsx         # Interactive circular perimeter zone map
│   ├── pod/pod-capture-dialog.tsx   # Pointer signature canvas, photo upload & HTML receipt
│   ├── layout/app-shell.tsx         # Command Palette (Ctrl+K), Role switcher, Copilot drawer
│   └── tables/data-table.tsx        # Column toggles, density, bulk select, saved views, CSV import
├── data/
│   ├── advanced.ts                  # Generators for all new enterprise datasets
│   ├── intelligence.ts              # Predictive health, driver safety, route opt, P&L, Copilot
│   └── index.ts                     # Unified FleetDataset assembly
├── stores/fleet-store.ts            # Extended Zustand store with audit logging & localStorage prefs
└── types/fleet.ts                   # Strongly typed contracts for all enterprise modules
```

## Shared Architectural Principles

1. **Single Source of Truth:** Every intelligence calculator (`computePredictiveHealth`, `computeDriverBehaviour`, `computeShipmentRisk`, `optimizeRoutePlan`, `computeFinancialIntelligence`, `answerCopilotQuery`) reads directly from `useFleetStore`. Creating a shipment, resolving an incident, capturing a POD, or scheduling maintenance immediately updates Control Tower, Copilot, Financials, and Reports.
2. **Non-Destructive Extension:** All 11 original modules (`/dashboard`, `/live-fleet`, `/vehicles`, `/drivers`, `/shipments`, `/routes`, `/fuel`, `/maintenance`, `/analytics`, `/reports`, `/settings`) preserve their routes and core functionality while gaining enterprise capabilities via modular tabs and components.
3. **Keyless Mapping Layer:** All Leaflet maps share OpenStreetMap raster tiles (`tile.openstreetmap.org`) styled with `.fleetx-osm-tiles` CSS filtering for a quiet light-enterprise surface.
4. **Honest Simulation & Integration Boundaries:** Every simulated telemetry, prediction, local-query copilot, or integration-ready compliance/webhook view carries explicit labeling so no live external GPS, traffic, payment, or AI API is misrepresented.
