"use client";

import * as React from "react";
import { useFleetStore } from "@/stores/fleet-store";

export function useActiveOrganization() {
  const organizations = useFleetStore((s) => s.organizations);
  const activeOrganizationId = useFleetStore((s) => s.activeOrganizationId);
  const membersByOrg = useFleetStore((s) => s.membersByOrg);
  const switchOrganization = useFleetStore((s) => s.switchOrganization);
  const persistenceStatus = useFleetStore((s) => s.persistenceStatus);

  const activeOrganization = React.useMemo(
    () =>
      organizations.find((o) => o.id === activeOrganizationId) ??
      organizations[0],
    [organizations, activeOrganizationId]
  );

  const members = React.useMemo(
    () => membersByOrg[activeOrganizationId] ?? [],
    [membersByOrg, activeOrganizationId]
  );

  return {
    activeOrganizationId,
    activeOrganization,
    organizations,
    members,
    switchOrganization,
    persistenceStatus,
  };
}
