import type {
  Driver,
  FleetNotification,
  MaintenanceRecord,
  Shipment,
  TrackingEvent,
  Vehicle,
} from "@/types/fleet";
import { daysAgoIso } from "./geo";

export function generateNotifications(
  shipments: Shipment[],
  maintenance: MaintenanceRecord[],
  vehicles: Vehicle[]
): FleetNotification[] {
  const list: FleetNotification[] = [];

  const overdueMaint = maintenance
    .filter((m) => m.status === "Overdue")
    .slice(0, 3);
  overdueMaint.forEach((m, i) => {
    list.push({
      id: `NTF-MNT-${i + 1}`,
      category: "maintenance",
      title: `Overdue service: ${m.type}`,
      description: `${m.vehicleId} requires attention at ${m.serviceProvider}.`,
      timestampIso: daysAgoIso(0, -(i + 1) * 1.4),
      read: i > 1,
      href: "/maintenance",
    });
  });

  const delayedShipments = shipments
    .filter((s) => s.status === "Delayed")
    .slice(0, 3);
  delayedShipments.forEach((s, i) => {
    list.push({
      id: `NTF-SHP-${i + 1}`,
      category: "shipment",
      title: `Shipment ${s.id} delayed`,
      description: `${s.origin} to ${s.destination} for ${s.customerName}.`,
      timestampIso: daysAgoIso(0, -(i + 0.5) * 2.1),
      read: i === 2,
      href: `/shipments/${s.id}`,
    });
  });

  const lowFuel = vehicles.filter((v) => v.fuelLevelPct < 30).slice(0, 2);
  lowFuel.forEach((v, i) => {
    list.push({
      id: `NTF-FUL-${i + 1}`,
      category: "fuel",
      title: `Low fuel warning on ${v.registrationNumber}`,
      description: `Reported at ${v.fuelLevelPct}% near ${v.currentLocationName}.`,
      timestampIso: daysAgoIso(0, -(i + 1) * 3.2),
      read: i === 1,
      href: `/vehicles/${v.id}`,
    });
  });

  list.push({
    id: "NTF-SYS-1",
    category: "system",
    title: "Simulated tracking engine ready",
    description: "Demo movement engine initialized for 46 active transit vehicles.",
    timestampIso: daysAgoIso(0, -0.2),
    read: false,
    href: "/live-fleet",
  });

  return list.sort(
    (a, b) => Date.parse(b.timestampIso) - Date.parse(a.timestampIso)
  );
}

export function generateTrackingEvents(
  vehicles: Vehicle[],
  drivers: Driver[]
): TrackingEvent[] {
  const driverMap = new Map(drivers.map((d) => [d.id, d]));
  const moving = vehicles.filter((v) => v.status === "In Transit").slice(0, 12);
  return moving.map((v, i) => ({
    id: `TRK-${i + 1}`,
    vehicleId: v.id,
    registrationNumber: v.registrationNumber,
    driverName: v.assignedDriverId
      ? driverMap.get(v.assignedDriverId)?.name ?? "Assigned Driver"
      : "Unassigned",
    event:
      i % 3 === 0
        ? `Speed ${v.speedKmh} km/h — cruising on schedule`
        : i % 3 === 1
        ? `Passed corridor waypoint (${Math.round(v.routeProgress * 100)}% complete)`
        : `Telemetry check-in recorded (fuel ${v.fuelLevelPct}%)`,
    location: v.currentLocationName,
    timestampIso: daysAgoIso(0, -i * 0.35),
  }));
}
