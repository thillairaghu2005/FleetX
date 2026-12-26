import type { Shipment, ShipmentStatus, Vehicle } from "@/types/fleet";
import {
  isTrackingUniqueInOrg,
  isValidShipmentTransition,
  validateShipmentForOrg,
  validateVehicleAssignmentForOrg,
} from "./shipment-validation";

export function nextShipmentIdForOrg(
  organizationId: string,
  orgShipments: Shipment[]
): { id: string; trackingNumber: string } {
  let maxSeq = 1000 + orgShipments.length;
  for (const s of orgShipments) {
    const match = s.id.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  const nextSeq = maxSeq + 1;
  const orgNum = Math.abs(
    organizationId.split("").reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 900, 100)
  );
  if (organizationId === "ORG-DEMO") {
    return {
      id: `SHP-${nextSeq}`,
      trackingNumber: `FX${2026000000 + nextSeq}`,
    };
  }
  const cleanPrefix = organizationId
    .replace(/^ORG-/, "")
    .replace(/[^A-Z0-9]/gi, "")
    .slice(0, 6)
    .toUpperCase();
  return {
    id: `${cleanPrefix || "ORG"}-SHP-${nextSeq}`,
    trackingNumber: `FX${2027000000 + orgNum * 10000 + nextSeq}`,
  };
}

export function createShipmentInOrg(params: {
  organizationId: string;
  orgShipments: Shipment[];
  orgVehicles: Vehicle[];
  input: Omit<Shipment, "id" | "trackingNumber" | "timeline"> & { trackingNumber?: string };
  actor: string;
}): { ok: true; shipment: Shipment; nextList: Shipment[] } | { ok: false; error: string } {
  const { organizationId, orgShipments, orgVehicles, input, actor } = params;
  const check = validateShipmentForOrg({
    organizationId,
    candidate: input,
    orgShipments,
    orgVehicles,
  });
  if (!check.ok) return check;

  const generated = nextShipmentIdForOrg(organizationId, orgShipments);
  const trackingNumber = input.trackingNumber?.trim() || generated.trackingNumber;
  if (!isTrackingUniqueInOrg(orgShipments, trackingNumber)) {
    return {
      ok: false,
      error: `Tracking number ${trackingNumber} already exists in this organization`,
    };
  }

  const nowIso = new Date().toISOString();
  const shipment: Shipment = {
    ...input,
    ...check.data,
    id: generated.id,
    organizationId,
    shipmentNumber: generated.id,
    trackingNumber,
    priority: input.priority ?? "Standard",
    deliveryNotes: input.deliveryNotes ?? "",
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: actor,
    updatedBy: actor,
    archivedAt: null,
    timeline: [
      {
        id: `${generated.id}-EV1`,
        status: check.data.status,
        location: `${check.data.origin} Dispatch Hub`,
        timestampIso: nowIso,
        actor,
        note: "Shipment order created.",
      },
    ],
  };

  return {
    ok: true,
    shipment,
    nextList: [shipment, ...orgShipments],
  };
}

export function updateShipmentInOrg(params: {
  organizationId: string;
  orgShipments: Shipment[];
  orgVehicles: Vehicle[];
  shipmentId: string;
  patch: Partial<Shipment>;
  actor: string;
}): { ok: true; shipment: Shipment; nextList: Shipment[] } | { ok: false; error: string } {
  const { organizationId, orgShipments, orgVehicles, shipmentId, patch, actor } = params;
  const existing = orgShipments.find((s) => s.id === shipmentId);
  if (!existing) {
    return { ok: false, error: `Shipment ${shipmentId} not found in active organization` };
  }

  if (patch.status && patch.status !== existing.status) {
    if (!isValidShipmentTransition(existing.status, patch.status)) {
      return {
        ok: false,
        error: `Invalid shipment transition: ${existing.status} -> ${patch.status}`,
      };
    }
  }

  if (patch.assignedVehicleId !== undefined || patch.weightKg !== undefined) {
    const vehCheck = validateVehicleAssignmentForOrg({
      organizationId,
      vehicleId:
        patch.assignedVehicleId !== undefined
          ? patch.assignedVehicleId
          : existing.assignedVehicleId,
      weightKg: patch.weightKg ?? existing.weightKg,
      orgVehicles,
    });
    if (!vehCheck.ok) return vehCheck;
  }

  const nowIso = new Date().toISOString();
  const updated: Shipment = {
    ...existing,
    ...patch,
    id: existing.id,
    organizationId,
    updatedAt: nowIso,
    updatedBy: actor,
  };

  const schemaCheck = validateShipmentForOrg({
    organizationId,
    candidate: updated,
    orgShipments,
    orgVehicles,
    excludeShipmentId: shipmentId,
  });
  if (!schemaCheck.ok) return schemaCheck;

  return {
    ok: true,
    shipment: updated,
    nextList: orgShipments.map((s) => (s.id === shipmentId ? updated : s)),
  };
}

export function transitionShipmentInOrg(params: {
  orgShipments: Shipment[];
  shipmentId: string;
  nextStatus: ShipmentStatus;
  actor: string;
  note?: string;
}): { ok: true; shipment: Shipment; nextList: Shipment[] } | { ok: false; error: string } {
  const { orgShipments, shipmentId, nextStatus, actor, note } = params;
  const existing = orgShipments.find((s) => s.id === shipmentId);
  if (!existing) {
    return { ok: false, error: `Shipment ${shipmentId} not found in active organization` };
  }
  if (!isValidShipmentTransition(existing.status, nextStatus)) {
    return {
      ok: false,
      error: `Invalid status transition: cannot move from ${existing.status} to ${nextStatus}`,
    };
  }
  if (existing.status === nextStatus) {
    return { ok: true, shipment: existing, nextList: orgShipments };
  }

  const nowIso = new Date().toISOString();
  const isDelivered = nextStatus === "Delivered";
  const updated: Shipment = {
    ...existing,
    status: nextStatus,
    actualDeliveryDate: isDelivered ? nowIso : existing.actualDeliveryDate,
    onTime: isDelivered ? true : nextStatus === "Delayed" ? false : existing.onTime,
    updatedAt: nowIso,
    updatedBy: actor,
    timeline: [
      ...existing.timeline,
      {
        id: `${existing.id}-EV${existing.timeline.length + 1}`,
        previousStatus: existing.status,
        status: nextStatus,
        location: isDelivered ? existing.destination : existing.origin,
        timestampIso: nowIso,
        actor,
        note: note?.trim() || `Status updated from ${existing.status} to ${nextStatus}.`,
      },
    ],
  };

  return {
    ok: true,
    shipment: updated,
    nextList: orgShipments.map((s) => (s.id === shipmentId ? updated : s)),
  };
}

export function archiveShipmentInOrg(params: {
  orgShipments: Shipment[];
  shipmentId: string;
  actor: string;
  archive: boolean;
}): Shipment[] {
  const { orgShipments, shipmentId, actor, archive } = params;
  const nowIso = new Date().toISOString();
  return orgShipments.map((s) =>
    s.id === shipmentId
      ? {
          ...s,
          archivedAt: archive ? nowIso : null,
          updatedAt: nowIso,
          updatedBy: actor,
        }
      : s
  );
}
