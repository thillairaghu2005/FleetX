# FleetX — Project Agent Instructions

## Architecture & Stack
- **Framework:** Next.js (App Router, `src/` directory, TypeScript, Tailwind CSS v4)
- **UI Primitives:** Radix UI + shadcn/ui-style accessible components in `src/components/ui`
- **Icons:** Lucide React (monochrome, consistent stroke width `1.75`, never inside decorative colored boxes)
- **Fonts:** ONLY `Geist` (headings, titles, nav, metrics, KPIs) and `Inter Tight` (body, tables, forms, supporting text) via `next/font/google`.
- **Charts:** Recharts (restrained enterprise navy/slate palette)
- **Maps:** Leaflet + OpenStreetMap-compatible CartoDB Positron light tiles (no paid API key required) + Turf.js/geodesic interpolation for smooth simulated movement
- **Tables:** TanStack Table (search, filter, sort, pagination, CSV export)
- **State:** Centralized React Context/Zustand store hydrated from deterministic `src/data/` engine, with lightweight `localStorage` persistence for user mutations and a Reset Demo Data action.

## Non-Negotiable Design Rules
1. Light-first enterprise palette: `#FFFFFF` main/surface, `#F8F9FB` secondary, `#17191C` primary text, `#737982` secondary text, `#9AA0A8` muted text, `#E9EBEF` borders, `#172B4D` deep navy brand primary, `#64748B` slate secondary.
2. Status colors restrained and semantic only (text + subtle tint border/background, never rainbow or loud neon).
3. **Zero emojis**, **zero multicolor icons**, **zero decorative icon boxes**, **zero blinking/pulsing/animated status dots**, **zero decorative dotted patterns**, **zero unnecessary divider lines** or excessive nested cards.
4. Use whitespace, typography, alignment, and subtle surface shifts (`#F8F9FB` vs `#FFFFFF`) for hierarchy.
5. Respect `prefers-reduced-motion`. All icons sit inline with labels.
6. Never fake real GPS connectivity — always label Live Fleet tracking as **Simulated Demo Tracking**.

## Demo Data Counts (Exact, Interconnected)
- Vehicles: **100**
- Drivers: **75**
- Shipments: **500**
- Routes: **50**
- Maintenance records: **80**
- Plus fuel transactions, tracking events, trip history, driver activities, shipment timelines, and operational notifications.
- Indian logistics context (Chennai, Bengaluru, Hyderabad, Coimbatore, Mumbai, Pune, Kochi, Madurai, Hosur, Visakhapatnam, etc.), INR formatting (`en-IN`), kilometres, litres, `Asia/Kolkata` timezone.

## Verification Commands
- Build check: `npm run build`
- Type check: `npx tsc --noEmit`
- E2E/Visual verification: Playwright script testing all routes at desktop (`1440x900`) and mobile (`390x844`) breakpoints.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
