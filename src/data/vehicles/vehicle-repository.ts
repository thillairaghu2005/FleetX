import type { Vehicle } from "@/types/fleet";

export function getVehiclesByOrganization(
  vehiclesByOrg: Record<string, Vehicle[]>,
  organizationId: string,
  includeArchived = false
): Vehicle[] {
  const list = vehiclesByOrg[organizationId] ?? [];
  if (includeArchived) return list;
  return list.filter((v) => !v.archivedAt);
}

export function findVehicleInOrganization(
  vehiclesByOrg: Record<string, Vehicle[]>,
  organizationId: string,
  vehicleId: string
): Vehicle | undefined {
  const list = vehiclesByOrg[organizationId] ?? [];
  return list.find((v) => v.id === vehicleId);
}
