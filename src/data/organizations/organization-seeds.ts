import type {
  Driver,
  FleetRoute,
  FuelType,
  Shipment,
  ShipmentPriority,
  ShipmentStatus,
  ShipmentType,
  Vehicle,
  VehicleStatus,
  VehicleType,
} from "@/types/fleet";
import { createRng, daysAgoIso, DEMO_NOW_ISO, sampleAlongWaypoints } from "@/data/geo";
import { PRIMARY_ORGANIZATION_ID } from "./organizations";

const SAMPLE_CATALOG: Array<{
  type: VehicleType;
  manufacturer: string;
  model: string;
  capacityKg: number;
  fuelType: FuelType;
  eff: number;
}> = [
  { type: "Truck", manufacturer: "Tata Motors", model: "LPT 1618", capacityKg: 16200, fuelType: "Diesel", eff: 6.1 },
  { type: "Heavy", manufacturer: "BharatBenz", model: "4828TT", capacityKg: 32000, fuelType: "Diesel", eff: 4.1 },
  { type: "Light Commercial", manufacturer: "Mahindra", model: "Bolero Pik-Up", capacityKg: 1700, fuelType: "CNG", eff: 14.2 },
  { type: "Van", manufacturer: "Force Motors", model: "Traveller Delivery", capacityKg: 2400, fuelType: "Diesel", eff: 11.8 },
  { type: "Delivery", manufacturer: "Tata Motors", model: "Ace EV", capacityKg: 600, fuelType: "Electric", eff: 20.5 },
  { type: "Truck", manufacturer: "Ashok Leyland", model: "Boss 1415", capacityKg: 14000, fuelType: "Diesel", eff: 6.4 },
];

const SAMPLE_CUSTOMERS = [
  "Sundaram Auto Components",
  "Madras Port Logistics Ltd",
  "Deccan Cold Chain Depot",
  "Karnataka Precision Works",
  "TVS Industrial Hub",
  "Biocon Pharma Distribution",
  "Apex Consumer Supply",
  "Coromandel Retail Freight",
];

const SHIPMENT_TYPES: ShipmentType[] = [
  "General Freight",
  "Cold Chain",
  "Express Parcel",
  "Industrial Parts",
  "FMCG Retail",
  "Pharmaceuticals",
];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 99991 + 101;
}

export function tagPrimaryOrgVehicles(vehicles: Vehicle[]): Vehicle[] {
  return vehicles.map((v) => ({
    ...v,
    organizationId: PRIMARY_ORGANIZATION_ID,
    vehicleNumber: v.vehicleNumber ?? v.id,
    capacityUnit: v.capacityUnit ?? "kg",
    createdAt: v.createdAt ?? v.lastServiceDate,
    updatedAt: v.updatedAt ?? v.lastUpdatedIso,
    createdBy: v.createdBy ?? "System Seed",
    updatedBy: v.updatedBy ?? "System Seed",
    archivedAt: v.archivedAt ?? null,
  }));
}

export function tagPrimaryOrgShipments(shipments: Shipment[]): Shipment[] {
  return shipments.map((s, idx) => ({
    ...s,
    organizationId: PRIMARY_ORGANIZATION_ID,
    shipmentNumber: s.shipmentNumber ?? s.id,
    priority:
      s.priority ??
      (s.status === "Delayed" || idx % 7 === 0
        ? "Priority"
        : idx % 3 === 0
        ? "Express"
        : "Standard"),
    deliveryNotes: s.deliveryNotes ?? s.timeline[s.timeline.length - 1]?.note ?? "",
    createdAt: s.createdAt ?? s.createdDate,
    updatedAt: s.updatedAt ?? s.timeline[s.timeline.length - 1]?.timestampIso ?? s.createdDate,
    createdBy: s.createdBy ?? "System Seed",
    updatedBy: s.updatedBy ?? "System Seed",
    archivedAt: s.archivedAt ?? null,
  }));
}

export function generateScopedOrgVehicles(params: {
  organizationId: string;
  prefixCode: string;
  rtoPrefix: string;
  count: number;
  routes: FleetRoute[];
  drivers: Driver[];
  driverLimit: number;
}): Vehicle[] {
  const { organizationId, prefixCode, rtoPrefix, count, routes, drivers, driverLimit } = params;
  const rng = createRng(hashSeed(organizationId + "-veh"));
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const statusCycle: VehicleStatus[] = [
    "In Transit",
    "In Transit",
    "Available",
    "Idle",
    "Available",
    "Maintenance",
    "In Transit",
    "Offline",
  ];

  return Array.from({ length: count }, (_, idx) => {
    const numStr = String(idx + 1).padStart(3, "0");
    const id = `${prefixCode}-VH-${numStr}`;
    const cat = SAMPLE_CATALOG[idx % SAMPLE_CATALOG.length];
    const status = statusCycle[idx % statusCycle.length];
    const route = routes[(idx * 3 + count) % Math.max(1, routes.length)];
    const driver = idx < driverLimit && drivers.length > 0 ? drivers[idx % drivers.length] : null;
    const progress = status === "In Transit" ? Number((0.12 + (idx % 7) * 0.11).toFixed(2)) : 0;
    const sampled =
      route && route.waypoints.length >= 2
        ? sampleAlongWaypoints(route.waypoints, progress)
        : { coordinates: { lat: 13.0827, lng: 80.2707 }, heading: 0 };

    const l1 = letters[(idx * 5 + prefixCode.charCodeAt(0)) % letters.length];
    const l2 = letters[(idx * 9 + 3) % letters.length];
    const plateNum = String(2100 + ((idx * 73 + hashSeed(organizationId)) % 7700));
    const registrationNumber = `${rtoPrefix}-${l1}${l2}-${plateNum}`;

    return {
      id,
      organizationId,
      vehicleNumber: `${prefixCode}-${numStr}`,
      registrationNumber,
      type: cat.type,
      manufacturer: cat.manufacturer,
      model: cat.model,
      year: 2022 + (idx % 5),
      fuelType: cat.fuelType,
      capacityKg: cat.capacityKg,
      capacityUnit: "kg",
      assignedDriverId: driver?.id ?? null,
      currentRouteId: route?.id ?? null,
      currentShipmentId: null,
      currentLocationName: route
        ? status === "In Transit"
          ? `En route to ${route.destination}`
          : `${route.origin} Yard`
        : "Chennai Logistics Hub",
      coordinates: sampled.coordinates,
      heading: sampled.heading,
      speedKmh: status === "In Transit" ? Math.round(44 + rng() * 24) : 0,
      routeProgress: progress,
      status,
      fuelLevelPct: Math.round(32 + rng() * 64),
      mileageKm: Math.round(14500 + rng() * 88000),
      avgEfficiencyKmPerL: cat.eff,
      lastServiceDate: daysAgoIso(12 + (idx % 45)),
      nextServiceDate: daysAgoIso(-(25 + (idx % 60))),
      etaIso: status === "In Transit" ? daysAgoIso(-1) : null,
      lastUpdatedIso: DEMO_NOW_ISO,
      createdAt: daysAgoIso(60 + idx),
      updatedAt: DEMO_NOW_ISO,
      createdBy: "Org Seed Engine",
      updatedBy: "Org Seed Engine",
      archivedAt: null,
    };
  });
}

export function generateScopedOrgShipments(params: {
  organizationId: string;
  prefixCode: string;
  trackingPrefix: number;
  count: number;
  routes: FleetRoute[];
  vehicles: Vehicle[];
}): Shipment[] {
  const { organizationId, prefixCode, trackingPrefix, count, routes, vehicles } = params;
  const rng = createRng(hashSeed(organizationId + "-shp"));
  const statuses: ShipmentStatus[] = [
    "Delivered",
    "Delivered",
    "In Transit",
    "Out for Delivery",
    "Picked Up",
    "Confirmed",
    "Pending",
    "Delayed",
  ];
  const priorities: ShipmentPriority[] = ["Standard", "Express", "Priority"];
  const usableVehicles = vehicles.filter((v) => v.status !== "Maintenance" && !v.archivedAt);

  return Array.from({ length: count }, (_, idx) => {
    const seq = 1001 + idx;
    const id = `${prefixCode}-SHP-${seq}`;
    const route = routes[(idx * 2 + 1) % Math.max(1, routes.length)];
    const status = statuses[idx % statuses.length];
    const priority = priorities[idx % priorities.length];
    const veh =
      usableVehicles.length > 0 && status !== "Pending"
        ? usableVehicles[idx % usableVehicles.length]
        : null;
    const createdDate = daysAgoIso(1 + (idx % 40));
    const expectedDeliveryDate = daysAgoIso((idx % 12) - 5);
    const actualDeliveryDate = status === "Delivered" ? daysAgoIso(idx % 6) : null;
    const origin = route?.origin ?? "Chennai";
    const destination = route?.destination ?? "Bengaluru";

    return {
      id,
      organizationId,
      shipmentNumber: id,
      trackingNumber: `FX${trackingPrefix + seq}`,
      origin,
      destination,
      customerName: SAMPLE_CUSTOMERS[idx % SAMPLE_CUSTOMERS.length],
      customerContact: `+91 98${String(40100000 + ((idx * 3571) % 59000000)).padStart(8, "0")}`,
      assignedVehicleId: veh?.id ?? null,
      assignedDriverId: veh?.assignedDriverId ?? null,
      routeId: route?.id ?? "RT-001",
      weightKg: Math.min(veh ? veh.capacityKg : 4500, Math.round(450 + rng() * 3800)),
      type: SHIPMENT_TYPES[idx % SHIPMENT_TYPES.length],
      priority,
      valueInr: Math.round(85000 + rng() * 480000),
      createdDate,
      expectedDeliveryDate,
      actualDeliveryDate,
      status,
      onTime: status === "Delivered" ? idx % 5 !== 0 : status === "Delayed" ? false : null,
      deliveryNotes: `${priority} corridor consignment via ${route?.code ?? "FX-COR"}.`,
      timeline: [
        {
          id: `${id}-EV1`,
          status: "Pending",
          location: `${origin} Hub`,
          timestampIso: createdDate,
          actor: "Dispatch System",
          note: "Consignment registered in organization manifest.",
        },
        ...(status !== "Pending"
          ? [
              {
                id: `${id}-EV2`,
                previousStatus: "Pending" as ShipmentStatus,
                status,
                location: status === "Delivered" ? `${destination} Hub` : `${origin} Corridor`,
                timestampIso: actualDeliveryDate ?? DEMO_NOW_ISO,
                actor: "Operations Desk",
                note: `Status updated to ${status}.`,
              },
            ]
          : []),
      ],
      createdAt: createdDate,
      updatedAt: DEMO_NOW_ISO,
      createdBy: "Org Seed Engine",
      updatedBy: "Org Seed Engine",
      archivedAt: null,
    };
  });
}

export function createOrganizationSeedDatasets(params: {
  baseVehicles: Vehicle[];
  baseShipments: Shipment[];
  routes: FleetRoute[];
  drivers: Driver[];
}): {
  vehiclesByOrg: Record<string, Vehicle[]>;
  shipmentsByOrg: Record<string, Shipment[]>;
} {
  const { baseVehicles, baseShipments, routes, drivers } = params;

  const chnVehicles = generateScopedOrgVehicles({
    organizationId: "ORG-CHN-EXP",
    prefixCode: "CHN",
    rtoPrefix: "TN-07",
    count: 25,
    routes,
    drivers,
    driverLimit: 18,
  });
  const chnShipments = generateScopedOrgShipments({
    organizationId: "ORG-CHN-EXP",
    prefixCode: "CHN",
    trackingPrefix: 2027100000,
    count: 80,
    routes,
    vehicles: chnVehicles,
  });

  const sthVehicles = generateScopedOrgVehicles({
    organizationId: "ORG-SOUTH-CRG",
    prefixCode: "STH",
    rtoPrefix: "KA-05",
    count: 40,
    routes,
    drivers,
    driverLimit: 30,
  });
  const sthShipments = generateScopedOrgShipments({
    organizationId: "ORG-SOUTH-CRG",
    prefixCode: "STH",
    trackingPrefix: 2028200000,
    count: 120,
    routes,
    vehicles: sthVehicles,
  });

  return {
    vehiclesByOrg: {
      [PRIMARY_ORGANIZATION_ID]: tagPrimaryOrgVehicles(baseVehicles),
      "ORG-CHN-EXP": chnVehicles,
      "ORG-SOUTH-CRG": sthVehicles,
    },
    shipmentsByOrg: {
      [PRIMARY_ORGANIZATION_ID]: tagPrimaryOrgShipments(baseShipments),
      "ORG-CHN-EXP": chnShipments,
      "ORG-SOUTH-CRG": sthShipments,
    },
  };
}
