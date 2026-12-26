import type { Vehicle } from "@/types/fleet";
import { validateWithSchema, vehicleSchema } from "@/lib/validation/schemas";

export function isRegistrationUniqueInOrg(
  orgVehicles: Vehicle[],
  registrationNumber: string,
  excludeVehicleId?: string
): boolean {
  const normalized = registrationNumber.trim().toUpperCase();
  return !orgVehicles.some(
    (v) =>
      v.registrationNumber.trim().toUpperCase() === normalized &&
      v.id !== excludeVehicleId
  );
}

export function validateVehicleForOrg(
  candidate: unknown,
  orgVehicles: Vehicle[],
  excludeVehicleId?: string
) {
  const parsed = validateWithSchema(vehicleSchema, candidate);
  if (!parsed.ok) return parsed;

  if (!isRegistrationUniqueInOrg(orgVehicles, parsed.data.registrationNumber, excludeVehicleId)) {
    return {
      ok: false as const,
      error: `Registration ${parsed.data.registrationNumber} already exists in this organization`,
    };
  }

  return parsed;
}
