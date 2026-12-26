import type {
  Driver,
  FleetRoute,
  FuelType,
  Vehicle,
  VehicleStatus,
  VehicleType,
} from "@/types/fleet";
import { createRng, daysAgoIso, DEMO_NOW_MS, sampleAlongWaypoints } from "./geo";

const VEHICLE_CATALOG: Array<{
  type: VehicleType;
  manufacturer: string;
  model: string;
  capacityKg: number;
  fuelOptions: FuelType[];
  effRange: [number, number];
}> = [
  { type: "Heavy", manufacturer: "Tata Motors", model: "Prima 5530.S", capacityKg: 35000, fuelOptions: ["Diesel"], effRange: [3.2, 4.4] },
  { type: "Heavy", manufacturer: "BharatBenz", model: "4828TT", capacityKg: 32000, fuelOptions: ["Diesel"], effRange: [3.4, 4.6] },
  { type: "Truck", manufacturer: "Ashok Leyland", model: "Boss 1415", capacityKg: 14000, fuelOptions: ["Diesel", "CNG"], effRange: [5.5, 7.2] },
  { type: "Truck", manufacturer: "Eicher", model: "Pro 3015", capacityKg: 15000, fuelOptions: ["Diesel"], effRange: [5.8, 7.4] },
  { type: "Truck", manufacturer: "Tata Motors", model: "LPT 1618", capacityKg: 16200, fuelOptions: ["Diesel", "CNG"], effRange: [5.2, 6.8] },
  { type: "Light Commercial", manufacturer: "Mahindra", model: "Bolero Pik-Up", capacityKg: 1700, fuelOptions: ["Diesel", "CNG"], effRange: [12.5, 16.0] },
  { type: "Light Commercial", manufacturer: "Ashok Leyland", model: "Dost Strong", capacityKg: 1500, fuelOptions: ["Diesel"], effRange: [13.0, 16.5] },
  { type: "Van", manufacturer: "Force Motors", model: "Traveller Delivery", capacityKg: 2400, fuelOptions: ["Diesel", "Petrol"], effRange: [10.5, 13.8] },
  { type: "Van", manufacturer: "Maruti Suzuki", model: "Super Carry", capacityKg: 740, fuelOptions: ["Petrol", "CNG"], effRange: [16.0, 21.0] },
  { type: "Delivery", manufacturer: "Tata Motors", model: "Ace EV", capacityKg: 600, fuelOptions: ["Electric"], effRange: [18.0, 23.0] },
  { type: "Delivery", manufacturer: "Mahindra", model: "Zor Grand EV", capacityKg: 550, fuelOptions: ["Electric"], effRange: [19.0, 24.5] },
  { type: "Delivery", manufacturer: "Tata Motors", model: "Intra V30", capacityKg: 1300, fuelOptions: ["Diesel", "Petrol"], effRange: [13.2, 16.4] },
];

const STATE_RTO = [
  "TN-01", "TN-09", "TN-22", "TN-38", "KA-01", "KA-03", "KA-51",
  "TS-09", "TS-07", "AP-16", "MH-04", "MH-12", "KL-07", "GJ-01",
];

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";

export function generateVehicles(
  routes: FleetRoute[],
  drivers: Driver[]
): Vehicle[] {
  const rng = createRng(3019);

  // Exact status counts summing to 100
  const statuses: VehicleStatus[] = [
    ...Array<VehicleStatus>(46).fill("In Transit"),
    ...Array<VehicleStatus>(14).fill("Idle"),
    ...Array<VehicleStatus>(22).fill("Available"),
    ...Array<VehicleStatus>(12).fill("Maintenance"),
    ...Array<VehicleStatus>(6).fill("Offline"),
  ];

  return Array.from({ length: 100 }, (_, i) => {
    const id = `VH-${String(i + 1).padStart(3, "0")}`;
    const catalog = VEHICLE_CATALOG[i % VEHICLE_CATALOG.length];
    const fuelType =
      catalog.fuelOptions[i % catalog.fuelOptions.length];
    const status = statuses[i];

    const rto = STATE_RTO[i % STATE_RTO.length];
    const l1 = LETTERS[(i * 3) % LETTERS.length];
    const l2 = LETTERS[(i * 7 + 5) % LETTERS.length];
    const num = String(1040 + ((i * 89) % 8900));
    const registrationNumber = `${rto}-${l1}${l2}-${num}`;

    const route = routes[i % routes.length];
    const driver = i < drivers.length ? drivers[i] : null;
    if (driver) {
      driver.assignedVehicleId = id;
    }

    const isMoving = status === "In Transit";
    const progress = isMoving
      ? Number((0.08 + rng() * 0.78).toFixed(3))
      : status === "Idle"
      ? Number((0.15 + rng() * 0.6).toFixed(3))
      : 0;

    const sampled = sampleAlongWaypoints(route.waypoints, progress);
    const speedKmh = isMoving ? 38 + Math.round(rng() * 38) : 0;
    const fuelLevelPct =
      status === "Maintenance"
        ? 20 + Math.round(rng() * 45)
        : 24 + Math.round(rng() * 72);

    const remainingKm = (1 - progress) * route.totalDistanceKm;
    const etaMinutes = isMoving
      ? Math.max(18, Math.round((remainingKm / Math.max(32, speedKmh)) * 60))
      : null;

    const year = 2019 + (i % 8);
    const mileageKm = 18500 + Math.round((2026 - year) * 28000 + rng() * 24000);
    const avgEfficiencyKmPerL = Number(
      (
        catalog.effRange[0] +
        rng() * (catalog.effRange[1] - catalog.effRange[0])
      ).toFixed(1)
    );

    const currentLocationName = isMoving
      ? route.stops.length > 0 && progress > 0.35 && progress < 0.72
        ? `Near ${route.stops[0].name}`
        : `En route to ${route.destination}`
      : status === "Maintenance"
      ? `${route.origin} Service Bay`
      : route.origin;

    const lastServiceDaysAgo = 18 + Math.floor(rng() * 145);
    const nextServiceDaysAhead =
      status === "Maintenance" ? -Math.floor(rng() * 5) : 12 + Math.floor(rng() * 90);

    // Register relationship on route
    if (status === "In Transit" || status === "Idle" || status === "Available") {
      route.assignedVehicleIds.push(id);
      if (driver && !route.assignedDriverIds.includes(driver.id)) {
        route.assignedDriverIds.push(driver.id);
      }
    }

    return {
      id,
      registrationNumber,
      type: catalog.type,
      manufacturer: catalog.manufacturer,
      model: catalog.model,
      year,
      fuelType,
      capacityKg: catalog.capacityKg,
      assignedDriverId: driver ? driver.id : null,
      currentRouteId: route.id,
      currentShipmentId: null,
      currentLocationName,
      coordinates: sampled.coordinates,
      heading: sampled.heading,
      speedKmh,
      routeProgress: progress,
      status,
      fuelLevelPct,
      mileageKm,
      avgEfficiencyKmPerL,
      lastServiceDate: daysAgoIso(lastServiceDaysAgo),
      nextServiceDate: new Date(
        DEMO_NOW_MS + nextServiceDaysAhead * 86400000
      ).toISOString(),
      etaIso: etaMinutes
        ? new Date(DEMO_NOW_MS + etaMinutes * 60000).toISOString()
        : null,
      lastUpdatedIso: daysAgoIso(0, -Math.round(rng() * 0.4 * 10) / 10),
    };
  });
}
