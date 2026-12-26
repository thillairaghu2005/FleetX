import type {
  Organization,
  OrganizationMember,
  Shipment,
  Vehicle,
} from "@/types/fleet";
import { browserStorageAdapter, type StorageAdapter } from "./storage-adapter";
import {
  CURRENT_STORAGE_VERSION,
  LEGACY_STORAGE_KEY_V2,
  migrateOrRecoverStorage,
  STORAGE_KEY_V3,
  type PersistedTenantSnapshot,
} from "./storage-migrations";
import { PRIMARY_ORGANIZATION_ID } from "@/data/organizations/organizations";

export interface LoadedTenantState {
  activeOrganizationId: string;
  organizations: Organization[];
  membersByOrg: Record<string, OrganizationMember[]>;
  vehiclesByOrg: Record<string, Vehicle[]>;
  shipmentsByOrg: Record<string, Shipment[]>;
  settingsByOrg: PersistedTenantSnapshot["settingsByOrg"];
  uiPrefs: PersistedTenantSnapshot["uiPrefs"];
  recoveredFromCorruption: boolean;
  notice: string | null;
  lastSavedIso: string | null;
}

export function loadPersistedTenantState(
  defaults: {
    organizations: Organization[];
    membersByOrg: Record<string, OrganizationMember[]>;
    vehiclesByOrg: Record<string, Vehicle[]>;
    shipmentsByOrg: Record<string, Shipment[]>;
  },
  storage: StorageAdapter = browserStorageAdapter
): LoadedTenantState {
  const migration = migrateOrRecoverStorage(storage, PRIMARY_ORGANIZATION_ID);
  const snap = migration.snapshot;

  if (!snap) {
    return {
      activeOrganizationId: PRIMARY_ORGANIZATION_ID,
      organizations: defaults.organizations,
      membersByOrg: defaults.membersByOrg,
      vehiclesByOrg: defaults.vehiclesByOrg,
      shipmentsByOrg: defaults.shipmentsByOrg,
      settingsByOrg: {},
      uiPrefs: {},
      recoveredFromCorruption: migration.recoveredFromCorruption,
      notice: migration.notice,
      lastSavedIso: null,
    };
  }

  const organizations =
    Array.isArray(snap.organizations) && snap.organizations.length > 0
      ? snap.organizations.filter((o) => Boolean(o && o.id && o.name))
      : defaults.organizations;

  const validOrgIds = new Set(organizations.map((o) => o.id));
  const candidateActive = snap.activeOrganizationId ?? PRIMARY_ORGANIZATION_ID;
  const activeOrgObj = organizations.find((o) => o.id === candidateActive);
  const fallbackOrg =
    organizations.find((o) => o.status === "Active") ?? organizations[0];

  const activeOrganizationId =
    activeOrgObj && activeOrgObj.status === "Active"
      ? activeOrgObj.id
      : fallbackOrg?.id ?? PRIMARY_ORGANIZATION_ID;

  const membersByOrg: Record<string, OrganizationMember[]> = {
    ...defaults.membersByOrg,
    ...(snap.membersByOrg ?? {}),
  };
  const vehiclesByOrg: Record<string, Vehicle[]> = {
    ...defaults.vehiclesByOrg,
    ...(snap.vehiclesByOrg ?? {}),
  };
  const shipmentsByOrg: Record<string, Shipment[]> = {
    ...defaults.shipmentsByOrg,
    ...(snap.shipmentsByOrg ?? {}),
  };

  // Ensure every organization key has array entries and valid organizationId tags
  for (const orgId of validOrgIds) {
    const vList = Array.isArray(vehiclesByOrg[orgId]) ? vehiclesByOrg[orgId] : [];
    vehiclesByOrg[orgId] = vList.map((v) => ({
      ...v,
      organizationId: orgId,
      archivedAt: v.archivedAt ?? null,
    }));

    const sList = Array.isArray(shipmentsByOrg[orgId]) ? shipmentsByOrg[orgId] : [];
    shipmentsByOrg[orgId] = sList.map((s) => ({
      ...s,
      organizationId: orgId,
      archivedAt: s.archivedAt ?? null,
    }));

    if (!Array.isArray(membersByOrg[orgId])) {
      membersByOrg[orgId] = [];
    }
  }

  let recoveryNotice = migration.notice;
  if (candidateActive && !validOrgIds.has(candidateActive)) {
    recoveryNotice = `Previously selected organization (${candidateActive}) was unavailable. Restored ${activeOrganizationId}.`;
  }

  return {
    activeOrganizationId,
    organizations,
    membersByOrg,
    vehiclesByOrg,
    shipmentsByOrg,
    settingsByOrg: snap.settingsByOrg ?? {},
    uiPrefs: snap.uiPrefs ?? {},
    recoveredFromCorruption: migration.recoveredFromCorruption,
    notice: recoveryNotice,
    lastSavedIso: snap.savedAtIso ?? null,
  };
}

export function savePersistedTenantState(
  state: Omit<PersistedTenantSnapshot, "schemaVersion" | "savedAtIso">,
  storage: StorageAdapter = browserStorageAdapter
): { ok: true; savedAtIso: string } | { ok: false; error: string } {
  const savedAtIso = new Date().toISOString();
  const payload: PersistedTenantSnapshot = {
    schemaVersion: CURRENT_STORAGE_VERSION,
    savedAtIso,
    ...state,
  };
  const serialized = JSON.stringify(payload);
  const res = storage.setItem(STORAGE_KEY_V3, serialized);
  if (!res.ok) return res;
  return { ok: true, savedAtIso };
}

export function clearPersistedTenantState(
  storage: StorageAdapter = browserStorageAdapter
) {
  storage.removeItem(STORAGE_KEY_V3);
  storage.removeItem(LEGACY_STORAGE_KEY_V2);
}
