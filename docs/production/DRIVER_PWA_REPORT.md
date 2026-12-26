# FleetX — Mobile Driver PWA Report

## Implemented Capabilities

- **PWA Configuration:** `src/app/manifest.ts` (`/manifest.webmanifest`) + service worker `public/sw.js` precaching driver shell routes and icons (`/icons/icon-192.png`, `/icons/icon-512.png`).
- **Dedicated Mobile Routes (`/driver/*`):**
  - `/driver` -> redirects to `/driver/dashboard`
  - `/driver/dashboard`: Driver shift summary, pending/completed deliveries, active trip status, alerts, and offline sync status
  - `/driver/my-vehicle`: Assigned vehicle specs, fuel, odometer, and simulated health breakdown
  - `/driver/my-trips`: Enforced 9-step trip sequence (`Assigned -> Accepted -> Trip Started -> Arrived at Pickup -> Shipment Picked Up -> In Transit -> Arrived at Destination -> Delivery Confirmation -> Completed`)
  - `/driver/shipments`: Assigned consignments with quick navigation and POD actions
  - `/driver/navigation`: Corridor route map, intermediate stops, foreground device geolocation check, and explicit background GPS limitation note
  - `/driver/proof-of-delivery`: Reuses `PodCaptureDialog` (signature canvas + validated photo upload)
  - `/driver/incidents`: Breakdown/accident/obstruction reporting with Zod validation and validated image upload
  - `/driver/profile`: Active driver switcher, licence/safety score view, and offline queue controls
- **Offline Mutation Queue (`src/stores/driver-pwa-store.ts`):**
  - Tracks `queued`, `syncing`, `synced`, and `failed` states with idempotency keys (`idempotencyKey`) to prevent duplicate submissions and `localStorage` persistence.

## Browser & Device Limitations

- Web PWAs cannot perform continuous background GPS tracking while the browser is closed or screen is locked on iOS/Android; continuous telematics requires native mobile SDKs or vehicle OBD/GPS hardware.
