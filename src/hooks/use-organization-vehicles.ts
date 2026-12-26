"use client";

import * as React from "react";
import { useFleetStore } from "@/stores/fleet-store";
import { getVehiclesByOrganization } from "@/data/vehicles/vehicle-repository";

export function useOrganizationVehicles(includeArchived = false) {
  const activeOrganizationId = useFleetStore((s) => s.activeOrganizationId);
  const vehiclesByOrg = useFleetStore((s) => s.vehiclesByOrg);

  return React.useMemo(
    () =>
      getVehiclesByOrganization(
        vehiclesByOrg,
        activeOrganizationId,
        includeArchived
      ),
    [vehiclesByOrg, activeOrganizationId, includeArchived]
  );
}
