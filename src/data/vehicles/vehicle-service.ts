import type { Vehicle } from "@/types/fleet";
import { validateVehicleForOrg } from "./vehicle-validation";

export function nextVehicleIdForOrg(
  organizationId: string,
  orgVehicles: Vehicle[]
): string {
  let maxNum = orgVehicles.length;
  for (const v of orgVehicles) {
    const match = v.id.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  const suffix = String(maxNum + 1).padStart(3, "0");
  if (organizationId === "ORG-DEMO") return `VH-${suffix}`;
  const cleanPrefix = organizationId
    .replace(/^ORG-/, "")
    .replace(/[^A-Z0-9]/gi, "")
    .slice(0, 6)
    .toUpperCase();
  return `${cleanPrefix || "ORG"}-VH-${suffix}`;
}

export function createVehicleInOrg(params: {
  organizationId: string;
  orgVehicles: Vehicle[];
  input: Omit<Vehicle, "id">;
  actor: string;
}): { ok: true; vehicle: Vehicle; nextList: Vehicle[] } | { ok: false; error: string } {
  const { organizationId, orgVehicles, input, actor } = params;
  const check = validateVehicleForOrg(input, orgVehicles);
  if (!check.ok) return check;

  const nowIso = new Date().toISOString();
  const id = nextVehicleIdForOrg(organizationId, orgVehicles);
  const vehicle: Vehicle = {
    ...input,
    ...check.data,
    id,
    organizationId,
    vehicleNumber: input.vehicleNumber ?? id,
    capacityUnit: input.capacityUnit ?? "kg",
    etaIso: input.etaIso ?? null,
    lastUpdatedIso: nowIso,
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: actor,
    updatedBy: actor,
    archivedAt: null,
  };

  return {
    ok: true,
    vehicle,
    nextList: [vehicle, ...orgVehicles],
  };
}

export function updateVehicleInOrg(params: {
  organizationId: string;
  orgVehicles: Vehicle[];
  vehicleId: string;
  patch: Partial<Vehicle>;
  actor: string;
}): { ok: true; vehicle: Vehicle; nextList: Vehicle[] } | { ok: false; error: string } {
  const { organizationId, orgVehicles, vehicleId, patch, actor } = params;
  const existing = orgVehicles.find((v) => v.id === vehicleId);
  if (!existing) {
    return { ok: false, error: `Vehicle ${vehicleId} not found in active organization` };
  }

  const merged: Vehicle = {
    ...existing,
    ...patch,
    id: existing.id,
    organizationId,
    updatedAt: new Date().toISOString(),
    lastUpdatedIso: new Date().toISOString(),
    updatedBy: actor,
  };

  const check = validateVehicleForOrg(merged, orgVehicles, vehicleId);
  if (!check.ok) return check;

  const updated: Vehicle = { ...merged, ...check.data };
  return {
    ok: true,
    vehicle: updated,
    nextList: orgVehicles.map((v) => (v.id === vehicleId ? updated : v)),
  };
}

export function archiveVehicleInOrg(params: {
  orgVehicles: Vehicle[];
  vehicleId: string;
  actor: string;
  archive: boolean;
}): Vehicle[] {
  const { orgVehicles, vehicleId, actor, archive } = params;
  const nowIso = new Date().toISOString();
  return orgVehicles.map((v) =>
    v.id === vehicleId
      ? {
          ...v,
          archivedAt: archive ? nowIso : null,
          assignedDriverId: archive ? null : v.assignedDriverId,
          status: archive ? "Offline" : v.status === "Offline" ? "Available" : v.status,
          updatedAt: nowIso,
          updatedBy: actor,
        }
      : v
  );
}
