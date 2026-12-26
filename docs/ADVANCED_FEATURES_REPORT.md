# FleetX — Advanced Features Report

## Executive Summary

FleetX has been expanded from an 11-module fleet management dashboard into an **Intelligent Fleet Operations & Logistics Control Tower**, preserving 100% of existing routes, design rules (`Geist` + `Inter Tight`, light-first palette, monochrome Lucide icons, zero emojis, zero blinking dots), and exact base dataset counts (`100` vehicles, `75` drivers, `500` shipments, `50` routes, `80` maintenance records, `240` fuel transactions).

---

## Five Flagship Differentiators

1. **Logistics Control Tower (`/control-tower`)**
   - Centralized operational command surface combining live fleet transit counts, delayed shipment recovery queue, predictive critical vehicle alerts, disrupted highway corridors, driver readiness, compliance/fuel risk counters, pending approval actions, and a priority-ranked incident resolution queue.
   - Computes an explainable **Operational Risk Index (`0–100`)** directly from live state.

2. **FleetX AI Copilot (`/copilot` + Global Drawer via `Ctrl + /`)**
   - Connected directly to FleetX's centralized Zustand store via `answerCopilotQuery()` in `src/data/intelligence.ts`.
   - Answers natural-language operational questions about maintenance cost leaders, delayed shipments, top drivers, fuel consumption & anomalies, underutilized vehicles, corridor efficiency, operating margins, and monthly performance — **explicitly labeled Local Dataset Query (no external AI API)**.

3. **Intelligent Route Optimization (`/route-optimization`)**
   - Interactive dual-polyline comparison map (`src/components/maps/route-compare-map.tsx`) showing Original vs Optimized Recommended routes.
   - Considers corridor distance, stop count, cargo weight, vehicle capacity & fuel efficiency, driver availability, and objective (`Cost-Saver`, `Standard`, `Express`), calculating distance, time, fuel, and INR savings with 1-click plan application.

4. **Predictive Maintenance Intelligence (`/maintenance` — Predictive Health Tab)**
   - Deterministic health scoring across **Engine**, **Battery**, **Tyre**, and **Oil** subsystems (`computePredictiveHealth()`).
   - Outputs maintenance risk score, risk tier (`Low`, `Moderate`, `High`, `Critical`), predicted service type, cost estimate in INR, transparent contributing factors, and 1-click work order scheduling.

5. **Fleet Financial Intelligence (`/financials`)**
   - Tracks 6-month freight revenue, operating expenses (fuel, maintenance, driver allowances, FASTag tolls), operating margin, cost per kilometre, cost per shipment, revenue per vehicle, monthly revenue vs expense chart, and vehicle-level profitability in INR (`en-IN`).

---

## Additional Enterprise Modules & Capabilities

- **Digital Proof of Delivery (`/pod` + `/shipments/[id]`)**: Interactive pointer-canvas signature capture, optional delivery photo upload, receiver details, GPS & timestamp stamp, remarks, simulated vs operator-captured distinction, and downloadable HTML delivery receipts.
- **Advanced Live Fleet (`/live-fleet`)**: Historical vehicle trip playback (`HTR-101`..`HTR-120`) with timeline scrubber & milestones, geofence boundary overlays, density heatmap, grid vehicle clustering, route deviation flags, simulated traffic disruption toggle, emergency mode flagging, and multi-vehicle comparison strip.
- **Dispatch Management (`/dispatch`)**: Unassigned shipment queue, vehicle-driver allocation form, 1-click bulk dispatch, supervisor approval queue, and dispatch history.
- **Geofencing & Location Intelligence (`/geofencing`)**: 12 Indian hub/toll/restricted perimeter zones on interactive Leaflet map, active toggles, zone creation, and boundary/dwell/deviation event logs.
- **Incident Management (`/incidents`)**: Breakdowns, accidents, delivery failures, driver complaints, and route disruptions with severity filtering, status transitions, and chronological audit history.
- **Warehouse & Hub Management (`/warehouses`)**: 8 regional Indian hubs with capacity utilization chart, receiving/dispatch bay queues, and average vehicle wait time.
- **Compliance & Document Management (`/compliance`)**: RC, Insurance, Fitness, PUC, Permits, Driving Licences, E-Way Bills, and FASTag toll reconciliation.
- **Customer Portal (`/customer-portal`)**: Tracking ID lookup, delivery timeline, downloadable GST-ready tax invoice, POD receipt access, and customer complaint submission.
- **Vendor Management (`/vendors`)**: Transport, workshop, fuel/toll, and cold-chain partners with GSTIN, SLA scores, and monthly spend.
- **What-If Scenario Simulator (`/simulator`)**: Stress-test vehicle unavailability, fuel price spikes, shipment demand surges, corridor closures, and postponed maintenance alongside a Predictive Delivery Risk radar.
- **Notification & Alert Center (`/notifications`)**: Severity-tagged alerts with Acknowledge and Resolve workflows.
- **Global Enterprise Usability**: `Ctrl + K` Command Palette across all entities & pages, Recently Viewed records, Role-Based UI switcher (`Admin`, `Fleet Manager`, `Dispatcher`, `Driver`, `Customer`), Customizable Dashboard Widgets, Table Column toggles, Density switch, Saved Filter views, Bulk Actions, CSV Import & Export, Approval Workflows, Audit Logs, and Webhook Center (`/settings`).
