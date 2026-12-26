import type {
  Driver,
  FleetRoute,
  Shipment,
  ShipmentStatus,
  ShipmentTimelineEvent,
  ShipmentType,
  Vehicle,
} from "@/types/fleet";
import { createRng, daysAgoIso } from "./geo";

const CUSTOMERS = [
  "TVS Supply Chain Solutions",
  "Apollo Tyres Distribution",
  "Sundaram Fasteners Ltd",
  "Britannia Regional Depot",
  "Ashok Leyland Parts Hub",
  "Biocon Cold Logistics",
  "Titan Precision Components",
  "Reliance Retail South",
  "L&T Construction Materials",
  "Godrej Consumer Products",
  "Bosch Mobility India",
  "ITC Foods Fulfillment",
  "Dr. Reddy's Pharma Hub",
  "Crompton Greaves Electricals",
  "Kirloskar Industrial Supplies",
  "Dabur South Warehouse",
  "Hindustan Unilever Depot",
  "Mahindra Spares Network",
  "Asian Paints Logistics",
  "Saint-Gobain Glass India",
];

const SHIPMENT_TYPES: ShipmentType[] = [
  "General Freight",
  "Cold Chain",
  "Express Parcel",
  "Industrial Parts",
  "FMCG Retail",
  "Pharmaceuticals",
  "Electronics",
];

export function generateShipments(
  routes: FleetRoute[],
  vehicles: Vehicle[],
  drivers: Driver[]
): Shipment[] {
  const rng = createRng(4051);
  const transitVehicles = vehicles.filter((v) => v.status === "In Transit");

  // Realistic status distribution across 500 shipments
  const pickStatus = (i: number): ShipmentStatus => {
    if (i < 46) return "In Transit"; // 1 active shipment per In Transit vehicle
    if (i < 316) return "Delivered";
    if (i < 362) return "Out for Delivery";
    if (i < 394) return "Picked Up";
    if (i < 428) return "Confirmed";
    if (i < 454) return "Pending";
    if (i < 486) return "Delayed";
    return "Cancelled";
  };

  return Array.from({ length: 500 }, (_, i) => {
    const id = `SHP-${1001 + i}`;
    const trackingNumber = `FX${String(2026001001 + i)}`;
    const status = pickStatus(i);

    let vehicle: Vehicle | null = null;
    let route: FleetRoute;

    if (i < 46 && transitVehicles[i]) {
      vehicle = transitVehicles[i];
      route =
        routes.find((r) => r.id === vehicle!.currentRouteId) ??
        routes[i % routes.length];
      vehicle.currentShipmentId = id;
    } else {
      route = routes[(i * 3) % routes.length];
      if (status !== "Pending" && status !== "Cancelled") {
        vehicle = vehicles[(i * 7) % vehicles.length];
      }
    }

    const driver =
      vehicle?.assignedDriverId
        ? drivers.find((d) => d.id === vehicle!.assignedDriverId) ?? null
        : status !== "Pending" && status !== "Cancelled"
        ? drivers[i % drivers.length]
        : null;

    route.shipmentCount += 1;

    const customerName = CUSTOMERS[(i * 5 + Math.floor(rng() * 4)) % CUSTOMERS.length];
    const contactDigits = String(9000000000 + Math.floor(rng() * 900000000));
    const customerContact = `+91 ${contactDigits.slice(0, 5)} ${contactDigits.slice(5)}`;
    const type = SHIPMENT_TYPES[i % SHIPMENT_TYPES.length];
    const weightKg = 250 + Math.round(rng() * 11500);
    const valueInr = Math.round(weightKg * (85 + rng() * 140));

    const createdDaysAgo =
      status === "Delivered"
        ? 4 + Math.floor(rng() * 82)
        : status === "Cancelled"
        ? 10 + Math.floor(rng() * 65)
        : Math.floor(rng() * 6) + 1;

    const transitDays = Math.max(1, Math.round(route.estimatedDurationMin / 420));
    const expectedDaysAgo = createdDaysAgo - transitDays;
    const isLate = status === "Delayed" || (status === "Delivered" && rng() < 0.11);

    const actualDeliveryDate =
      status === "Delivered"
        ? daysAgoIso(expectedDaysAgo - (isLate ? 1 + Math.floor(rng() * 2) : 0), -2)
        : null;

    const createdDate = daysAgoIso(createdDaysAgo, -8);
    const expectedDeliveryDate = daysAgoIso(expectedDaysAgo, 6);

    const timeline: ShipmentTimelineEvent[] = [
      {
        id: `${id}-EV1`,
        status: "Pending",
        location: `${route.origin} Dispatch Hub`,
        timestampIso: createdDate,
        note: "Shipment order created and queued for dispatch.",
      },
    ];

    if (status !== "Pending") {
      timeline.push({
        id: `${id}-EV2`,
        status: "Confirmed",
        location: `${route.origin} Dispatch Hub`,
        timestampIso: daysAgoIso(createdDaysAgo, -5),
        note: "Vehicle allocation confirmed and manifest verified.",
      });
    }
    if (
      ["Picked Up", "In Transit", "Out for Delivery", "Delivered", "Delayed"].includes(
        status
      )
    ) {
      timeline.push({
        id: `${id}-EV3`,
        status: "Picked Up",
        location: `${route.origin} Loading Bay`,
        timestampIso: daysAgoIso(createdDaysAgo, -1),
        note: `Cargo loaded${vehicle ? ` onto ${vehicle.registrationNumber}` : ""}.`,
      });
    }
    if (["In Transit", "Out for Delivery", "Delivered", "Delayed"].includes(status)) {
      const midStop = route.stops[0]?.name ?? route.origin;
      timeline.push({
        id: `${id}-EV4`,
        status: "In Transit",
        location: midStop,
        timestampIso: daysAgoIso(Math.max(0, createdDaysAgo - 0.6), 2),
        note: `Cleared checkpoint along ${route.code} corridor.`,
      });
    }
    if (status === "Delayed") {
      timeline.push({
        id: `${id}-EV5`,
        status: "Delayed",
        location: route.stops[0]?.name ?? `Approach to ${route.destination}`,
        timestampIso: daysAgoIso(0, -3),
        note: "Delay logged due to corridor congestion and dock wait time.",
      });
    }
    if (["Out for Delivery", "Delivered"].includes(status)) {
      timeline.push({
        id: `${id}-EV5`,
        status: "Out for Delivery",
        location: `${route.destination} Terminal`,
        timestampIso: daysAgoIso(Math.max(0, expectedDaysAgo + 0.15), -4),
        note: "Dispatched for final consignee handover.",
      });
    }
    if (status === "Delivered" && actualDeliveryDate) {
      timeline.push({
        id: `${id}-EV6`,
        status: "Delivered",
        location: `${route.destination} Consignee Dock`,
        timestampIso: actualDeliveryDate,
        note: isLate
          ? "Delivered past scheduled window; POD signed."
          : "Delivered on schedule; digital POD captured.",
      });
    }
    if (status === "Cancelled") {
      timeline.push({
        id: `${id}-EV3`,
        status: "Cancelled",
        location: `${route.origin} Dispatch Hub`,
        timestampIso: daysAgoIso(Math.max(0, createdDaysAgo - 1), 1),
        note: "Order cancelled by consignee prior to pickup.",
      });
    }

    return {
      id,
      trackingNumber,
      origin: route.origin,
      destination: route.destination,
      customerName,
      customerContact,
      assignedVehicleId: vehicle?.id ?? null,
      assignedDriverId: driver?.id ?? null,
      routeId: route.id,
      weightKg,
      type,
      valueInr,
      createdDate,
      expectedDeliveryDate,
      actualDeliveryDate,
      status,
      onTime: status === "Delivered" ? !isLate : status === "Delayed" ? false : null,
      timeline,
    };
  });
}
