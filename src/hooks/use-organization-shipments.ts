"use client";

import * as React from "react";
import { useFleetStore } from "@/stores/fleet-store";
import { getShipmentsByOrganization } from "@/data/shipments/shipment-repository";

export function useOrganizationShipments(includeArchived = false) {
  const activeOrganizationId = useFleetStore((s) => s.activeOrganizationId);
  const shipmentsByOrg = useFleetStore((s) => s.shipmentsByOrg);

  return React.useMemo(
    () =>
      getShipmentsByOrganization(
        shipmentsByOrg,
        activeOrganizationId,
        includeArchived
      ),
    [shipmentsByOrg, activeOrganizationId, includeArchived]
  );
}
