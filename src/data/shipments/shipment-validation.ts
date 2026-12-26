import type { Shipment, Vehicle } from "@/types/fleet";
import {
  isValidShipmentTransition,
  SHIPMENT_TRANSITIONS,
  shipmentSchema,
  validateWithSchema,
} from "@/lib/validation/schemas";

export { isValidShipmentTransition, SHIPMENT_TRANSITIONS };

export function isTrackingUniqueInOrg(
  orgShipments: Shipment[],
  trackingNumber: string,
  excludeShipmentId?: string
): boolean {
  const normalized = trackingNumber.trim().toUpperCase();
  return !orgShipments.some(
    (s) =>
      s.trackingNumber.trim().toUpperCase() === normalized &&
      s.id !== excludeShipmentId
  );
}

export function validateVehicleAssignmentForOrg(params: {
  organizationId: string;
  vehicleId: string | null;
  weightKg: number;
  orgVehicles: Vehicle[];
}): { ok: true; vehicle: Vehicle | null } | { ok: false; error: string } {
  const { organizationId, vehicleId, weightKg, orgVehicles } = params;
  if (!vehicleId) return { ok: true, vehicle: null };

  const vehicle = orgVehicles.find((v) => v.id === vehicleId);
  if (!vehicle) {
    return {
      ok: false,
      error: `Vehicle ${vehicleId} does not belong to active organization ${organizationId}`,
    };
  }
  if (vehicle.archivedAt) {
    return {
      ok: false,
      error: `Archived vehicle ${vehicle.registrationNumber} cannot be assigned`,
    };
  }
  if (vehicle.status === "Maintenance" || vehicle.status === "Offline") {
    return {
      ok: false,
      error: `Vehicle ${vehicle.registrationNumber} is currently ${vehicle.status} and unavailable`,
    };
  }
  if (weightKg > vehicle.capacityKg) {
    return {
      ok: false,
      error: `Cargo weight (${weightKg} kg) exceeds ${vehicle.registrationNumber} capacity (${vehicle.capacityKg} kg)`,
    };
  }
  return { ok: true, vehicle };
}

export function validateShipmentForOrg(params: {
  organizationId: string;
  candidate: unknown;
  orgShipments: Shipment[];
  orgVehicles: Vehicle[];
  excludeShipmentId?: string;
}) {
  const { organizationId, candidate, orgShipments, orgVehicles, excludeShipmentId } = params;
  const parsed = validateWithSchema(shipmentSchema, candidate);
  if (!parsed.ok) return parsed;

  const vehicleCheck = validateVehicleAssignmentForOrg({
    organizationId,
    vehicleId: parsed.data.assignedVehicleId,
    weightKg: parsed.data.weightKg,
    orgVehicles,
  });
  if (!vehicleCheck.ok) return vehicleCheck;

  return parsed;
}
