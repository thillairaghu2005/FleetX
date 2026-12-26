"use client";

import { useFleetStore } from "./fleet-store";

export function useOrganizationStore() {
  const organizations = useFleetStore((s) => s.organizations);
  const activeOrganizationId = useFleetStore((s) => s.activeOrganizationId);
  const membersByOrg = useFleetStore((s) => s.membersByOrg);
  const switchOrganization = useFleetStore((s) => s.switchOrganization);
  const createOrganization = useFleetStore((s) => s.createOrganization);
  const updateOrganization = useFleetStore((s) => s.updateOrganization);
  const archiveOrganization = useFleetStore((s) => s.archiveOrganization);
  const restoreOrganization = useFleetStore((s) => s.restoreOrganization);
  const initializeSampleDataForOrg = useFleetStore((s) => s.initializeSampleDataForOrg);
  const addOrganizationMember = useFleetStore((s) => s.addOrganizationMember);
  const updateOrganizationMember = useFleetStore((s) => s.updateOrganizationMember);
  const removeOrganizationMember = useFleetStore((s) => s.removeOrganizationMember);
  const persistenceStatus = useFleetStore((s) => s.persistenceStatus);

  const activeOrganization =
    organizations.find((o) => o.id === activeOrganizationId) ?? organizations[0];

  return {
    organizations,
    activeOrganizationId,
    activeOrganization,
    membersByOrg,
    persistenceStatus,
    switchOrganization,
    createOrganization,
    updateOrganization,
    archiveOrganization,
    restoreOrganization,
    initializeSampleDataForOrg,
    addOrganizationMember,
    updateOrganizationMember,
    removeOrganizationMember,
  };
}
