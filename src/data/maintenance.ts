import type {
  MaintenancePriority,
  MaintenanceRecord,
  MaintenanceStatus,
  MaintenanceType,
  Vehicle,
} from "@/types/fleet";
import { createRng, daysAgoIso, DEMO_NOW_MS } from "./geo";

const MAINTENANCE_TYPES: MaintenanceType[] = [
  "Preventive Maintenance",
  "Corrective Maintenance",
  "Engine Service",
  "Brake Inspection",
  "Tyre Replacement",
  "Oil Change",
  "Battery Replacement",
  "General Inspection",
];

const PROVIDERS = [
  "FleetX Central Workshop — Chennai",
  "TVS Commercial Service — Bengaluru",
  "Sri Sai Heavy Fleet Care — Hyderabad",
  "Kovai Truck Maintenance — Coimbatore",
  "Apex Auto Diagnostics — Hosur",
  "Deccan Diesel Works — Vijayawada",
  "Western Corridor Garage — Pune",
  "Malabar Fleet Solutions — Kochi",
];

const DESCRIPTIONS: Record<MaintenanceType, string[]> = {
  "Preventive Maintenance": ["Scheduled 25,000 km multi-point inspection and filter swap.", "Quarterly fleet compliance check and lubrication."],
  "Corrective Maintenance": ["Coolant hose leak remediation and pressure test.", "Suspension bush replacement on rear axle."],
  "Engine Service": ["Injector cleaning and turbocharger seal calibration.", "ECU diagnostics and timing belt inspection."],
  "Brake Inspection": ["Air-brake line pressure check and pad resurfacing.", "ABS sensor diagnostic and caliper alignment."],
  "Tyre Replacement": ["Replaced rear dual radial tyres and wheel balancing.", "Steer axle tyre rotation and tread depth audit."],
  "Oil Change": ["Synthetic engine oil and cartridge filter replacement.", "Differential and gearbox fluid top-up."],
  "Battery Replacement": ["Replaced 24V heavy-duty AGM battery pack.", "EV traction pack cell balancing and thermal test."],
  "General Inspection": ["Pre-monsoon wiper, lighting, and safety kit audit.", "Annual fitness certification preparation check."],
};

export function generateMaintenance(vehicles: Vehicle[]): MaintenanceRecord[] {
  const rng = createRng(5077);
  const maintVehicles = vehicles.filter((v) => v.status === "Maintenance");

  // Exact 80 records
  return Array.from({ length: 80 }, (_, i) => {
    const id = `MNT-${String(i + 1).padStart(3, "0")}`;
    let status: MaintenanceStatus = "Completed";
    if (i < 12) status = "In Progress";
    else if (i < 22) status = "Overdue";
    else if (i < 42) status = "Scheduled";
    else status = "Completed";

    const vehicle =
      i < maintVehicles.length
        ? maintVehicles[i]
        : vehicles[(i * 3) % vehicles.length];

    const type = MAINTENANCE_TYPES[i % MAINTENANCE_TYPES.length];
    const descPool = DESCRIPTIONS[type];
    const description = descPool[i % descPool.length];
    const provider = PROVIDERS[i % PROVIDERS.length];

    const priority: MaintenancePriority =
      status === "Overdue"
        ? i % 2 === 0
          ? "Critical"
          : "High"
        : status === "In Progress"
        ? i % 3 === 0
          ? "High"
          : "Medium"
        : (["Low", "Medium", "High"][i % 3] as MaintenancePriority);

    const baseCost: Record<MaintenanceType, [number, number]> = {
      "Preventive Maintenance": [6500, 14500],
      "Corrective Maintenance": [12000, 38000],
      "Engine Service": [18000, 52000],
      "Brake Inspection": [4200, 12800],
      "Tyre Replacement": [19000, 48000],
      "Oil Change": [3400, 8600],
      "Battery Replacement": [8500, 26000],
      "General Inspection": [2200, 5800],
    };
    const [minC, maxC] = baseCost[type];
    const costInr = Math.round((minC + rng() * (maxC - minC)) / 100) * 100;

    let scheduledDate: string;
    let completionDate: string | null = null;
    if (status === "Completed") {
      const daysAgo = 8 + Math.floor(rng() * 110);
      scheduledDate = daysAgoIso(daysAgo);
      completionDate = daysAgoIso(Math.max(1, daysAgo - 1));
    } else if (status === "In Progress") {
      scheduledDate = daysAgoIso(1 + Math.floor(rng() * 3));
    } else if (status === "Overdue") {
      scheduledDate = daysAgoIso(3 + Math.floor(rng() * 14));
    } else {
      scheduledDate = new Date(
        DEMO_NOW_MS + (2 + Math.floor(rng() * 45)) * 86400000
      ).toISOString();
    }

    return {
      id,
      vehicleId: vehicle.id,
      type,
      description,
      priority,
      serviceProvider: provider,
      scheduledDate,
      completionDate,
      costInr,
      status,
      odometerKm: Math.max(8000, vehicle.mileageKm - Math.floor(rng() * 9000)),
    };
  });
}
