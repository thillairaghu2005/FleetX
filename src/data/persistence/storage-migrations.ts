import type {
  DashboardWidgetConfig,
  FleetSettings,
  Organization,
  OrganizationMember,
  SavedFilterPreset,
  Shipment,
  UserRole,
  Vehicle,
} from "@/types/fleet";
import type { StorageAdapter } from "./storage-adapter";

export const CURRENT_STORAGE_VERSION = 3;
export const STORAGE_KEY_V3 = "fleetx-multitenant-v3";
export const LEGACY_STORAGE_KEY_V2 = "fleetx-state-v2";
export const BACKUP_STORAGE_KEY = "fleetx-backup-pre-migration";

export interface RecentViewItem {
  label: string;
  subtitle: string;
  href: string;
  type: string;
}

export interface PersistedTenantSnapshot {
  schemaVersion: number;
  savedAtIso: string;
  activeOrganizationId: string;
  organizations: Organization[];
  membersByOrg: Record<string, OrganizationMember[]>;
  vehiclesByOrg: Record<string, Vehicle[]>;
  shipmentsByOrg: Record<string, Shipment[]>;
  settingsByOrg?: Record<string, Partial<FleetSettings>>;
  uiPrefs?: {
    userRole?: UserRole;
    dashboardWidgets?: DashboardWidgetConfig[];
    savedFilters?: SavedFilterPreset[];
    recentlyViewed?: RecentViewItem[];
    tableDensity?: "comfortable" | "compact";
  };
}

export interface MigrationResult {
  snapshot: Partial<PersistedTenantSnapshot> | null;
  migratedFromV2: boolean;
  recoveredFromCorruption: boolean;
  notice: string | null;
}

export function isValidSnapshotShape(raw: unknown): raw is PersistedTenantSnapshot {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.schemaVersion !== "number") return false;
  if (typeof obj.activeOrganizationId !== "string" || !obj.activeOrganizationId) return false;
  if (!Array.isArray(obj.organizations) || obj.organizations.length === 0) return false;
  if (!obj.membersByOrg || typeof obj.membersByOrg !== "object") return false;
  if (!obj.vehiclesByOrg || typeof obj.vehiclesByOrg !== "object") return false;
  if (!obj.shipmentsByOrg || typeof obj.shipmentsByOrg !== "object") return false;
  return true;
}

export function migrateOrRecoverStorage(
  storage: StorageAdapter,
  primaryOrgId: string
): MigrationResult {
  const rawV3 = storage.getItem(STORAGE_KEY_V3);
  if (rawV3) {
    try {
      const parsed = JSON.parse(rawV3) as unknown;
      if (isValidSnapshotShape(parsed)) {
        if (parsed.schemaVersion < CURRENT_STORAGE_VERSION) {
          storage.setItem(BACKUP_STORAGE_KEY, rawV3);
          return {
            snapshot: { ...parsed, schemaVersion: CURRENT_STORAGE_VERSION },
            migratedFromV2: false,
            recoveredFromCorruption: false,
            notice: `Migrated FleetX storage from v${parsed.schemaVersion} to v${CURRENT_STORAGE_VERSION}.`,
          };
        }
        return {
          snapshot: parsed,
          migratedFromV2: false,
          recoveredFromCorruption: false,
          notice: null,
        };
      }
      // Invalid v3 shape: back up and recover cleanly
      storage.setItem(BACKUP_STORAGE_KEY, rawV3);
      storage.removeItem(STORAGE_KEY_V3);
      return {
        snapshot: null,
        migratedFromV2: false,
        recoveredFromCorruption: true,
        notice: "Corrupted browser storage format detected. Restored clean default demo organizations.",
      };
    } catch {
      storage.setItem(BACKUP_STORAGE_KEY, rawV3);
      storage.removeItem(STORAGE_KEY_V3);
      return {
        snapshot: null,
        migratedFromV2: false,
        recoveredFromCorruption: true,
        notice: "Invalid JSON in browser storage. Recovered safely using default demo datasets.",
      };
    }
  }

  // Check legacy v2 preferences if present
  const rawV2 = storage.getItem(LEGACY_STORAGE_KEY_V2);
  if (rawV2) {
    try {
      const legacy = JSON.parse(rawV2) as {
        settings?: FleetSettings;
        userRole?: UserRole;
        dashboardWidgets?: DashboardWidgetConfig[];
        savedFilters?: SavedFilterPreset[];
        recentlyViewed?: RecentViewItem[];
        tableDensity?: "comfortable" | "compact";
      };
      storage.setItem(BACKUP_STORAGE_KEY, rawV2);
      return {
        snapshot: {
          schemaVersion: CURRENT_STORAGE_VERSION,
          activeOrganizationId: primaryOrgId,
          settingsByOrg: legacy.settings ? { [primaryOrgId]: legacy.settings } : {},
          uiPrefs: {
            userRole: legacy.userRole,
            dashboardWidgets: legacy.dashboardWidgets,
            savedFilters: legacy.savedFilters,
            recentlyViewed: legacy.recentlyViewed,
            tableDensity: legacy.tableDensity,
          },
        },
        migratedFromV2: true,
        recoveredFromCorruption: false,
        notice: "Migrated FleetX v2 preferences to FleetX v3 multi-tenant storage.",
      };
    } catch {
      return {
        snapshot: null,
        migratedFromV2: false,
        recoveredFromCorruption: true,
        notice: "Legacy v2 preferences were unreadable. Initialized fresh v3 workspace.",
      };
    }
  }

  return {
    snapshot: null,
    migratedFromV2: false,
    recoveredFromCorruption: false,
    notice: null,
  };
}
