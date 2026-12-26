# FleetX — Demo Data Expansion

## Preserved Base Dataset (Exact Counts)

All original dataset counts and deterministic PRNG seeds remain strictly preserved in `src/data/`:

- **Vehicles:** `100` (`VH-001` .. `VH-100`)
- **Drivers:** `75` (`DRV-001` .. `DRV-075`)
- **Shipments:** `500` (`SHP-1001` .. `SHP-1500`)
- **Routes:** `50` (`RT-001` .. `RT-050`)
- **Maintenance Records:** `80` (`MNT-001` .. `MNT-080`)
- **Fuel Transactions:** `240` (`FUL-1001` .. `FUL-1240`)

---

## Interconnected Expansion Datasets (`src/data/advanced.ts`)

| Dataset | Count | Foreign-Key Relationships |
|---|---:|---|
| `dispatches` | 40 | Links `shipmentId`, `vehicleId`, `driverId`, `routeId` |
| `proofsOfDelivery` | 35 | Links `shipmentId` (`Delivered` orders), coordinates from `CITY_MAP` |
| `geofenceZones` | 12 | Anchored to Indian hubs (`CITY_MAP`) with radius in km |
| `geofenceEvents` | 28 | Links `zoneId` and `vehicleId` |
| `incidents` | 14 | Links `vehicleId`, `driverId`, `shipmentId`, `routeId` + chronological `auditLog` |
| `fuelAnomalies` | 8 | Links `transactionId` and `vehicleId` from `fuel` |
| `fastagTransactions` | 60 | Links `vehicleId` and `routeId` across Indian NH toll plazas |
| `warehouses` | 8 | Real-time `activeShipments` derived from `shipments` per city |
| `complianceDocs` | 50 | Links 28 Vehicles (RC/Insurance/Fitness/PUC/Permit), 14 Drivers (DL), 8 Shipments (E-Way Bill) |
| `vendors` | 7 | Partner GSTINs, SLA scores, and monthly INR spend |
| `complaints` | 5 | Linked to `Delayed` shipments |
| `approvals` | Up to 8 | Derived from `Pending Approval` dispatches and high-cost maintenance |
| `auditLogs` | 5+ | Grows dynamically on every store mutation |
| `webhooks` | 3 | Integration-ready endpoints with success metrics |
| `historicalTrips` | 20 | Links `vehicleId` and `routeId` with 16-step waypoint telemetry |

---

## Computed Intelligence Datasets (`src/data/intelligence.ts`)

- **Predictive Vehicle Health (`100` profiles):** Deterministic subsystem scores (`engineHealth`, `batteryHealth`, `tyreHealth`, `oilHealth`) derived from vehicle odometer, model year, overdue maintenance flags, and fuel efficiency.
- **Driver Behaviour Analytics (`75` profiles):** Deterministic simulated safety and consistency scores derived from harsh braking, rapid acceleration, idling minutes, and speeding event counts.
- **Predictive Delivery Risk (up to `80` active shipments):** Delay probability computed from corridor SLA, route disruption status, vehicle fuel level, assignment readiness, and payload class.
- **Fleet Financial Intelligence:** 6-month P&L, cost per km, cost per shipment, revenue per vehicle, and per-vehicle operating margins in INR.
