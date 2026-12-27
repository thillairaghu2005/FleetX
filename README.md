# FleetX — Fleet & Logistics Management System

FleetX is an enterprise light-first **Intelligent Fleet Operations & Logistics Control Tower** web application and mobile-first **Driver PWA**, built with Next.js App Router, TypeScript, Tailwind CSS v4, Radix UI, TanStack Table, Recharts, Leaflet, Zod, and Zustand.

> **Demo Mode Notice:** By default (`NEXT_PUBLIC_DATA_MODE=demo`), FleetX runs on a centralized deterministic demo dataset (`src/data/`) with browser `localStorage` persistence and **Simulated Demo Tracking**. External API, WebSocket/SSE telemetry, and PostgreSQL integrations are structured as production-ready contracts and require external backend infrastructure to become live.

---

## Core Differentiators

1. **Logistics Control Tower (`/control-tower`)** — Centralized operations hub consolidating live fleet status, delayed shipments, critical vehicle alerts, route disruptions, driver availability, and a prioritized action queue.
2. **FleetX AI Copilot (`/copilot`)** — Natural-language operational intelligence connected directly to FleetX's centralized demo datasets via a local deterministic query engine when no external AI API is configured.
3. **Intelligent Route Optimization (`/route-optimization`)** — Interactive route comparison showing baseline vs. optimized paths on the map along with estimated distance, duration, and fuel savings.
4. **Predictive Maintenance (`/maintenance`)** — Deterministic vehicle health scoring (engine, battery, tyre, and oil health), maintenance risk indicators, predicted service windows, and estimated repair costs.
5. **Fleet Financial Intelligence (`/financials`)** — Operational cost and profitability tracking in INR (`en-IN`), covering cost per kilometre, cost per shipment, fuel and maintenance spend, vehicle margins, and FASTag toll reconciliation.

---

## Application Modules & Routes

### Operations & Dispatch
- `/control-tower` — Logistics Control Tower
- `/dashboard` — Fleet Overview Dashboard (with configurable KPI/operational views)
- `/live-fleet` — Simulated Live Fleet Map, clustering, heatmap, route deviation, geofencing, and historical trip playback
- `/dispatch` — Dispatch Planning Board, bulk allocation, and dispatch approval workflow

### Logistics Execution
- `/shipments` and `/shipments/[id]` — Shipment lifecycle management and detailed tracking timeline
- `/pod` — Digital Proof of Delivery (receiver details, signature capture, photo metadata, and receipt)
- `/routes` and `/routes/[id]` — Corridor planning and route performance analytics
- `/route-optimization` — Interactive route comparison and optimization engine
- `/warehouses` — Warehouse directory, bay utilization, and hub dispatch queues
- `/geofencing` — Virtual zone boundaries, entry/exit logs, and stop duration alerts

### Fleet, Maintenance & Compliance
- `/vehicles` and `/vehicles/[id]` — Fleet inventory, specs, trip/fuel/maintenance history
- `/drivers` and `/drivers/[id]` — Driver profiles, assignments, delivery performance, and behaviour telemetry
- `/fuel` — Fuel transactions, efficiency trends, FASTag expenses, and anomaly detection
- `/maintenance` — Preventive/corrective work orders, service schedules, and predictive health scores
- `/compliance` — Registration, insurance, driving licence, fitness, PUC, and permit expiry tracking
- `/incidents` — Breakdown, accident, route disruption, and resolution tracking
- `/vendors` — Transport vendor directory and SLA performance

### Intelligence, Portal & Administration
- `/financials` — Operating margins, vehicle profitability, and expense breakdown
- `/analytics` — Multi-domain fleet, delivery, driver, fuel, and route analytics
- `/reports` — Report center with date filtering and CSV export
- `/copilot` — FleetX AI Copilot
- `/simulator` — Interactive What-If Scenario Simulator
- `/customer-portal` — Customer shipment tracking, POD view, and complaint submission
- `/notifications` — Centralized alert queue with severity and acknowledgement status
- `/system-health` — Client runtime status, data integrity checks, and integration readiness overview
- `/settings` — Organization profile, fleet/fuel/maintenance config, notification preferences, and Reset Demo Data

### Mobile Driver PWA (`/driver/*`)
- `/driver` (redirects to `/driver/dashboard`)
- `/driver/dashboard` — Driver summary, active shift, today's trips, and alerts
- `/driver/my-vehicle` — Assigned vehicle inspection and health summary
- `/driver/my-trips` — Step-by-step trip workflow transitions
- `/driver/shipments` — Assigned shipment queue
- `/driver/navigation` — Corridor guidance and stop checklist
- `/driver/proof-of-delivery` — Mobile POD capture
- `/driver/incidents` — Field incident reporting
- `/driver/profile` — Driver account and offline sync queue status
- PWA assets: `/manifest.webmanifest`, `public/sw.js`, `/icon.png`, `/apple-icon.png`

---

## Interconnected Demo Dataset (`src/data/`)

All modules consume the same centralized, referentially consistent dataset anchored in an Indian logistics context (Chennai, Bengaluru, Hyderabad, Coimbatore, Mumbai, Pune, Kochi, Madurai, Hosur, Visakhapatnam) with `en-IN` INR currency formatting, kilometres, litres, and `Asia/Kolkata` timezone:

| Dataset | Exact Count |
|---|---:|
| Vehicles | 100 |
| Drivers | 75 |
| Shipments | 500 |
| Routes | 50 |
| Maintenance Records | 80 |
| Fuel Transactions | 240 |

Additional linked operational records: `40` dispatches, `35` PODs, `12` geofence zones, `28` geofence events, `14` incidents, `8` fuel anomalies, `60` FASTag transactions, `8` warehouses, `50` compliance documents, `7` vendors, `5` customer complaints, and `20` historical trips.

---

## Technology Stack

- **Framework:** Next.js `16.5.3` (App Router, `src/` directory), React `19.3.1`, TypeScript `^5`
- **Styling & Fonts:** Tailwind CSS `4.3.3`, `Geist` + `Inter Tight` via `next/font/google`
- **UI & Icons:** Radix UI + shadcn/ui-style primitives (`src/components/ui`), Lucide React `^1.96.0`, Sonner `^2.0.8`
- **Data, Charts & Maps:** TanStack Table `^8.21.3`, Recharts `^3.11.3`, Leaflet `^1.9.4` (OpenStreetMap tiles), Zod `^4.6.7`, Zustand `^5.1.1`
- **Testing & QA:** Vitest `^3.2.4`, Playwright `^1.66.1`, `@axe-core/playwright`

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment (Optional)

Copy `.env.example` to `.env.local` if you want to customize runtime flags:

```bash
cp .env.example .env.local
```

Available variables defined in `.env.example`:

- `NEXT_PUBLIC_APP_ENV` — Application environment identifier
- `NEXT_PUBLIC_DATA_MODE=demo` — Data provider mode (`demo` by default)
- `NEXT_PUBLIC_API_BASE_URL` — Base URL for future backend API integration
- `NEXT_PUBLIC_REALTIME_PROVIDER=mock` — Realtime adapter (`mock` simulation by default)
- `NEXT_PUBLIC_REALTIME_WS_URL` — WebSocket endpoint for future live telemetry
- `NEXT_PUBLIC_REALTIME_SSE_URL` — Server-Sent Events endpoint for future live telemetry
- `NEXT_PUBLIC_ENABLE_PWA=true` — Enables Driver PWA features

### 3. Run Development Server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser (`/` redirects to `/dashboard`).

---

## Verification & Quality Scripts

| Check | Command |
|---|---|
| TypeScript check | `npx tsc --noEmit` |
| ESLint check | `npx eslint src tests --quiet` |
| Unit & integrity tests | `npx vitest run` |
| Production build | `npm run build` |
| Start production server | `npm run start` |
| Regenerate app icons | `node scripts/generate-icons.mjs` |
| Playwright E2E + axe suite | `node scripts/verify-fleetx-2.mjs` |
| Live Fleet 100–1,000 vehicle stress test | `node scripts/stress-test.mjs` |

### Latest Recorded Verification Snapshot

- `npx eslint src tests --quiet`: 0 errors
- `npx vitest run` (`tests/fleetx-core.test.ts`): 10 / 10 tests passed
- `npx tsc --noEmit`: 0 errors
- `npm run build`: all 44 App Router entries compiled
- `node scripts/verify-fleetx-2.mjs`: 34 desktop routes and 8 Driver PWA routes verified with 0 HTTP failures, 0 console errors, 0 desktop/tablet/driver-mobile horizontal overflows, 0 `axe-core` violations, `Geist` + `Inter Tight` fonts observed, favicon/manifest/service worker verified, offline queue verified, and `INVALID-999` dynamic routes handled cleanly
- `node scripts/stress-test.mjs`: stress-tested across `100`, `250`, `500`, `750`, and `1,000` simulated vehicles (`620ms–657ms` initial marker timings, `12.70 MB–19.30 MB`, 0 errors)
- CI pipeline workflow: `.github/workflows/ci.yml`

---

## Architecture & Production Readiness Boundaries

- **Demo Mode vs. Live Backend:** UI role switching is a client-side preview aid and does not enforce server authorization. `apiDataProvider`, `WebSocketRealtimeAdapter`, `SseRealtimeAdapter`, and the PostgreSQL schema specification require a real backend, auth provider, and database connection before production deployment.
- **Security Headers & Validation:** `next.config.ts` sets `poweredByHeader: false` and Content Security Policy rules (`tile.openstreetmap.org` allowed for map tiles). Entity schemas and referential checks use Zod.
- **Design System Constraints:** Strictly light-first palette (`#FFFFFF` / `#F8F9FB` surfaces, `#172B4D` navy primary, `#64748B` slate secondary), `Geist` + `Inter Tight` fonts only, monochrome Lucide icons, zero emojis, and zero blinking/pulsing status dots.

---

## Documentation Index

### Project & Feature Reports (`docs/`)
- [DESIGN.md](DESIGN.md)
- [AGENT_SKILLS.md](docs/AGENT_SKILLS.md)
- [ADVANCED_FEATURES_REPORT.md](docs/ADVANCED_FEATURES_REPORT.md)
- [NEW_MODULE_ARCHITECTURE.md](docs/NEW_MODULE_ARCHITECTURE.md)
- [DEMO_DATA_EXPANSION.md](docs/DEMO_DATA_EXPANSION.md)
- [TESTING_REPORT.md](docs/TESTING_REPORT.md)
- [PROJECT_COMPLETION_REPORT.md](docs/PROJECT_COMPLETION_REPORT.md)

### Production Readiness Suite (`docs/production/`)
- [ROUTE_INVENTORY.md](docs/production/ROUTE_INVENTORY.md)
- [SECURITY_AUDIT.md](docs/production/SECURITY_AUDIT.md)
- [DATA_INTEGRITY_AUDIT.md](docs/production/DATA_INTEGRITY_AUDIT.md)
- [PERFORMANCE_BASELINE.md](docs/production/PERFORMANCE_BASELINE.md)
- [PERFORMANCE_STRESS_TEST.md](docs/production/PERFORMANCE_STRESS_TEST.md)
- [ACCESSIBILITY_AUDIT.md](docs/production/ACCESSIBILITY_AUDIT.md)
- [PLAYWRIGHT_REGRESSION_REPORT.md](docs/production/PLAYWRIGHT_REGRESSION_REPORT.md)
- [DRIVER_PWA_REPORT.md](docs/production/DRIVER_PWA_REPORT.md)
- [REALTIME_ARCHITECTURE.md](docs/production/REALTIME_ARCHITECTURE.md)
- [API_INTEGRATION_GUIDE.md](docs/production/API_INTEGRATION_GUIDE.md)
- [DATABASE_ARCHITECTURE.md](docs/production/DATABASE_ARCHITECTURE.md)
- [DEPLOYMENT_GUIDE.md](docs/production/DEPLOYMENT_GUIDE.md)
- [PRODUCTION_READINESS_REPORT.md](docs/production/PRODUCTION_READINESS_REPORT.md)
