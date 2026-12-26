"use client";

import { useFleetStore } from "./fleet-store";

export function useShipmentStore() {
  const activeOrganizationId = useFleetStore((s) => s.activeOrganizationId);
  const shipments = useFleetStore((s) => s.shipments);
  const shipmentsByOrg = useFleetStore((s) => s.shipmentsByOrg);
  const createShipmentResult = useFleetStore((s) => s.createShipmentResult);
  const updateShipmentResult = useFleetStore((s) => s.updateShipmentResult);
  const transitionShipmentResult = useFleetStore((s) => s.transitionShipmentResult);
  const archiveShipment = useFleetStore((s) => s.archiveShipment);
  const restoreShipment = useFleetStore((s) => s.restoreShipment);
  const cancelShipment = useFleetStore((s) => s.cancelShipment);
  const bulkUpdateShipmentStatus = useFleetStore((s) => s.bulkUpdateShipmentStatus);
  const bulkArchiveShipments = useFleetStore((s) => s.bulkArchiveShipments);
  const importShipmentsBatch = useFleetStore((s) => s.importShipmentsBatch);

  return {
    activeOrganizationId,
    shipments,
    allOrgShipments: shipmentsByOrg[activeOrganizationId] ?? shipments,
    createShipmentResult,
    updateShipmentResult,
    transitionShipmentResult,
    archiveShipment,
    restoreShipment,
    cancelShipment,
    bulkUpdateShipmentStatus,
    bulkArchiveShipments,
    importShipmentsBatch,
  };
}
