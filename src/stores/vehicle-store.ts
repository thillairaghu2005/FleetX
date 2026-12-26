"use client";

import { useFleetStore } from "./fleet-store";

export function useVehicleStore() {
  const activeOrganizationId = useFleetStore((s) => s.activeOrganizationId);
  const vehicles = useFleetStore((s) => s.vehicles);
  const vehiclesByOrg = useFleetStore((s) => s.vehiclesByOrg);
  const createVehicleResult = useFleetStore((s) => s.createVehicleResult);
  const updateVehicleResult = useFleetStore((s) => s.updateVehicleResult);
  const archiveVehicle = useFleetStore((s) => s.archiveVehicle);
  const restoreVehicle = useFleetStore((s) => s.restoreVehicle);
  const bulkUpdateVehicleStatus = useFleetStore((s) => s.bulkUpdateVehicleStatus);
  const bulkArchiveVehicles = useFleetStore((s) => s.bulkArchiveVehicles);
  const importVehiclesBatch = useFleetStore((s) => s.importVehiclesBatch);

  return {
    activeOrganizationId,
    vehicles,
    allOrgVehicles: vehiclesByOrg[activeOrganizationId] ?? vehicles,
    createVehicleResult,
    updateVehicleResult,
    archiveVehicle,
    restoreVehicle,
    bulkUpdateVehicleStatus,
    bulkArchiveVehicles,
    importVehiclesBatch,
  };
}
