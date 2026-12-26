# FleetX — Performance Baseline & Optimizations

## 1. Bottlenecks Identified During Audit

1. **`AppShell` Simulation Tick Re-renders:** `AppShell` subscribed directly to `useFleetStore((s) => s.vehicles)`, causing the entire sidebar, breadcrumbs, and top bar to re-render every `1.5s` whenever `tickSimulation()` updated vehicle coordinates.
2. **Unbounded `L.DivIcon` DOM Recreation:** `LiveFleetMap` regenerated SVG `L.DivIcon` HTML strings and DOM nodes on every simulation tick, which would create `1,000+` DOM mutations per tick at stress scale.
3. **Unbounded Vehicle List Rendering:** Rendering `1,000` `<button>` rows inside the `/live-fleet` sidebar list created heavy React reconciliation overhead during high-scale stress tests.

## 2. Implemented Optimizations

1. **Lazy Command-Palette Store Reads (`src/components/layout/app-shell.tsx`):** Removed reactive `vehicles`/`drivers`/`shipments`/`routes` subscriptions from `AppShell`; Command Palette now reads `useFleetStore.getState()` only when `searchOpen` is active.
2. **Quantized Icon Cache + Automatic Canvas Renderer (`src/components/maps/live-fleet-map.tsx`):**
   - Cached `L.DivIcon` objects in `ICON_CACHE` by `(status, 15°-quantized heading, selected, emergency, deviated)` for fleets `<= 220` vehicles.
   - Automatically switched to Leaflet `L.CircleMarker` on a shared `L.Canvas` renderer (`preferCanvas: true`) when displaying `> 220` vehicles, keeping DOM marker nodes at `0` at 250–1,000 scale.
   - Added stable `onSelectRef` callback ref and strict marker cleanup on unmount/mode switch.
3. **DOM List Windowing (`src/app/(app)/live-fleet/page.tsx`):** Capped rendered sidebar picker rows to `150` items while rendering all `1,000` vehicles on the Canvas map.
