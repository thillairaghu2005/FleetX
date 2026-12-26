import type { Shipment } from "@/types/fleet";

export function getShipmentsByOrganization(
  shipmentsByOrg: Record<string, Shipment[]>,
  organizationId: string,
  includeArchived = false
): Shipment[] {
  const list = shipmentsByOrg[organizationId] ?? [];
  if (includeArchived) return list;
  return list.filter((s) => !s.archivedAt);
}

export function findShipmentInOrganization(
  shipmentsByOrg: Record<string, Shipment[]>,
  organizationId: string,
  shipmentId: string
): Shipment | undefined {
  const list = shipmentsByOrg[organizationId] ?? [];
  return list.find((s) => s.id === shipmentId);
}
