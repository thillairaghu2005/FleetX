# FleetX — Pure-Blood Project Agent Instructions

## Architecture & Stack
- **Language & Toolchain:** Pure Blood (`v0.0.30`, `workspace.blood` + 5 workspace packages)
- **Workspace Packages:**
  - `pkg/fleetx/core` (`fleetx.core`): Pure domain models, Indian geo math, `en-IN` INR formatting, validation & security (plate/phone/GSTIN/CSV formula sanitization), RBAC, referential integrity audit.
  - `pkg/fleetx/data` (`fleetx.data`): Deterministic Indian logistics seed engine (100 vehicles, 75 drivers, 500 shipments, 50 routes, 80 maintenance records, 240 fuel transactions, plus operational modules), multi-tenant store, event bus, JSON snapshot serialization.
  - `pkg/fleetx/intel` (`fleetx.intel`): KPI computation, predictive vehicle health, driver behaviour scoring, shipment delay risk, intelligent route optimizer, financial intelligence, What-If scenario simulator, FleetX Copilot query engine, 1,000-vehicle stress fixture.
  - `pkg/fleetx/web` (`fleetx.web`): Pure-Blood `http.App` HTTP server + server-rendered HTML (`html` package) + SVG corridor maps & financial charts + JSON/CSV API endpoints + Driver Companion PWA (`/driver/*`).
  - `apps/fleetx` (`fleetx`): `@derive(cli.Command)` CLI & server entrypoint (`serve`, `status`, `audit`, `query`, `export`, `stress`).

## Non-Negotiable Design Rules
1. Light-first enterprise palette: `#FFFFFF` surface, `#F8F9FB` canvas, `#17191C` primary text, `#646E7D` secondary text, `#8F98A6` muted text, `#E6EAF0` borders, `#172B4D` deep navy brand primary.
2. Status colors restrained and semantic only (`#1D5C43` success, `#85520A` warning, `#8F2424` error, `#172B4D` info).
3. **Zero emojis**, **zero blinking/pulsing/animated status dots**, **zero unnecessary noise**.
4. Respect `prefers-reduced-motion`.
5. Never fake real GPS connectivity — always label Live Fleet tracking as **Simulated Demo Tracking**.

## Demo Data Counts (Exact, Interconnected)
- Vehicles: **100** (46 In Transit, 14 Idle, 22 Available, 12 Maintenance, 6 Offline)
- Drivers: **75**
- Shipments: **500**
- Routes: **50**
- Maintenance records: **80**
- Fuel transactions: **240**
- Multi-tenant demo workspaces: `ORG-DEMO` (100/500), `ORG-CHN-EXP` (25/80), `ORG-SOUTH-CRG` (40/120).

## Verification Commands
- Type & borrow check: `blood check`
- Lint check: `blood lint`
- VM test suite (works without Clang): `blood test --engine vm --skip-tag native`
- Full native test & binary build (requires Clang 16+): `blood test` and `blood build fleetx.main -o fleetx`
