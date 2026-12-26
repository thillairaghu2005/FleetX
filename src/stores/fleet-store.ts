"use client";

import { create } from "zustand";
import {
  createInitialDataset,
  DEFAULT_SETTINGS,
  type FleetDataset,
} from "@/data";
import { sampleAlongWaypoints } from "@/data/geo";
import {
  createInitialOrganizations,
  organizationInputSchema,
  PRIMARY_ORGANIZATION_ID,
  slugifyOrganizationName,
  type OrganizationInput,
} from "@/data/organizations/organizations";
import {
  createInitialMembersByOrg,
  memberInputSchema,
  type MemberInput,
} from "@/data/organizations/members";
import {
  createOrganizationSeedDatasets,
  generateScopedOrgShipments,
  generateScopedOrgVehicles,
} from "@/data/organizations/organization-seeds";
import {
  clearPersistedTenantState,
  loadPersistedTenantState,
  savePersistedTenantState,
} from "@/data/persistence/persistence-manager";
import {
  archiveVehicleInOrg,
  createVehicleInOrg,
  updateVehicleInOrg,
} from "@/data/vehicles/vehicle-service";
import { getVehiclesByOrganization } from "@/data/vehicles/vehicle-repository";
import {
  archiveShipmentInOrg,
  createShipmentInOrg,
  transitionShipmentInOrg,
  updateShipmentInOrg,
} from "@/data/shipments/shipment-service";
import { getShipmentsByOrganization } from "@/data/shipments/shipment-repository";
import { validateWithSchema } from "@/lib/validation/schemas";
import type {
  ComplianceDocument,
  CustomerComplaint,
  DashboardWidgetConfig,
  DispatchRecord,
  Driver,
  EnterpriseRole,
  FleetNotification,
  FleetRoute,
  FleetSettings,
  FuelAnomalyStatus,
  FuelTransaction,
  GeofenceZone,
  IncidentRecord,
  IncidentStatus,
  MaintenanceRecord,
  Organization,
  OrganizationMember,
  ProofOfDelivery,
  SavedFilterPreset,
  Shipment,
  ShipmentStatus,
  UserRole,
  Vehicle,
  VehicleStatus,
  VendorRecord,
} from "@/types/fleet";

export const DEFAULT_DASHBOARD_WIDGETS: DashboardWidgetConfig[] = [
  { id: "kpis", label: "Core Fleet KPIs", visible: true, span: 2 },
  { id: "intelligence-strip", label: "Health, Delivery & Efficiency Scorecards", visible: true, span: 2 },
  { id: "shipment-performance", label: "Shipment Performance Over Time", visible: true, span: 2 },
  { id: "status-distribution", label: "Delivery Status Distribution", visible: true, span: 1 },
  { id: "fleet-utilization", label: "Fleet Utilization by Category", visible: true, span: 1 },
  { id: "fuel-trends", label: "Fuel Consumption Trends", visible: true, span: 1 },
  { id: "vehicle-availability", label: "Vehicle Availability", visible: true, span: 1 },
  { id: "route-performance", label: "Delivery Performance by Route", visible: true, span: 1 },
  { id: "operational-tables", label: "Recent Shipments & Attention Vehicles", visible: true, span: 2 },
  { id: "bottom-lists", label: "Maintenance, Drivers & Activities", visible: true, span: 2 },
];

export interface RecentItem {
  label: string;
  subtitle: string;
  href: string;
  type: string;
}

export interface PersistenceStatus {
  schemaVersion: number;
  lastSavedIso: string | null;
  recoveredFromCorruption: boolean;
  notice: string | null;
  lastSaveError: string | null;
}

function buildOrgSettings(
  org: Organization | undefined,
  override?: Partial<FleetSettings>
): FleetSettings {
  if (!org) return { ...DEFAULT_SETTINGS, ...(override ?? {}) };
  return {
    ...DEFAULT_SETTINGS,
    organizationName: org.name,
    organizationCode: org.id,
    contactEmail: org.email,
    supportPhone: org.phone,
    headquarters: `${org.address}, ${org.city}, ${org.state}`,
    ...(override ?? {}),
  };
}

interface FleetStore extends FleetDataset {
  settings: FleetSettings;
  settingsByOrg: Record<string, Partial<FleetSettings>>;
  simulationRunning: boolean;
  simulationSpeed: 1 | 2 | 4;
  simulationTick: number;
  selectedOrg: string;
  activeOrganizationId: string;
  organizations: Organization[];
  membersByOrg: Record<string, OrganizationMember[]>;
  vehiclesByOrg: Record<string, Vehicle[]>;
  shipmentsByOrg: Record<string, Shipment[]>;
  persistenceStatus: PersistenceStatus;
  dateRangeDays: 7 | 30 | 90 | 180;
  hydrated: boolean;

  // Enterprise UI & Governance State
  userRole: UserRole;
  tableDensity: "comfortable" | "compact";
  dashboardWidgets: DashboardWidgetConfig[];
  savedFilters: SavedFilterPreset[];
  recentlyViewed: RecentItem[];
  copilotOpen: boolean;
  simulatedTrafficActive: boolean;
  emergencyVehicleIds: string[];

  // Multi-Tenancy Organization & Member Operations
  switchOrganization: (orgId: string) => { ok: boolean; error?: string };
  setSelectedOrg: (orgNameOrId: string) => void;
  createOrganization: (
    input: OrganizationInput,
    options?: { loadSampleData?: boolean }
  ) => { ok: true; organization: Organization } | { ok: false; error: string };
  updateOrganization: (
    orgId: string,
    patch: OrganizationInput
  ) => { ok: true; organization: Organization } | { ok: false; error: string };
  archiveOrganization: (
    orgId: string
  ) => { ok: true } | { ok: false; error: string };
  restoreOrganization: (orgId: string) => void;
  initializeSampleDataForOrg: (
    orgId: string
  ) => { ok: true; vehiclesAdded: number; shipmentsAdded: number } | { ok: false; error: string };

  addOrganizationMember: (
    orgId: string,
    input: MemberInput
  ) => { ok: true; member: OrganizationMember } | { ok: false; error: string };
  updateOrganizationMember: (
    orgId: string,
    memberId: string,
    patch: Partial<MemberInput>
  ) => { ok: true; member: OrganizationMember } | { ok: false; error: string };
  removeOrganizationMember: (orgId: string, memberId: string) => void;

  // Core UI & Persistence Controls
  setDateRangeDays: (days: 7 | 30 | 90 | 180) => void;
  hydrateFromStorage: () => void;
  clearPersistenceNotice: () => void;
  setUserRole: (role: UserRole) => void;
  setTableDensity: (density: "comfortable" | "compact") => void;
  setCopilotOpen: (open: boolean) => void;
  toggleSimulatedTraffic: () => void;
  toggleEmergencyVehicle: (vehicleId: string) => void;
  recordRecentView: (item: RecentItem) => void;
  addSavedFilter: (preset: Omit<SavedFilterPreset, "id">) => void;
  deleteSavedFilter: (id: string) => void;
  updateDashboardWidgets: (widgets: DashboardWidgetConfig[]) => void;
  resetDashboardWidgets: () => void;
  appendAuditLog: (module: string, action: string, target: string) => void;

  // Simulation controls
  startSimulation: () => void;
  pauseSimulation: () => void;
  toggleSimulation: () => void;
  setSimulationSpeed: (speed: 1 | 2 | 4) => void;
  resetSimulation: () => void;
  tickSimulation: () => void;

  // Vehicle CRUD + Persistence + Archive + Bulk
  createVehicleResult: (
    v: Omit<Vehicle, "id">
  ) => { ok: true; vehicle: Vehicle } | { ok: false; error: string };
  updateVehicleResult: (
    id: string,
    patch: Partial<Vehicle>
  ) => { ok: true; vehicle: Vehicle } | { ok: false; error: string };
  archiveVehicle: (id: string) => void;
  restoreVehicle: (id: string) => void;
  addVehicle: (v: Omit<Vehicle, "id">) => Vehicle;
  updateVehicle: (id: string, patch: Partial<Vehicle>) => void;
  deleteVehicle: (id: string) => void;
  bulkUpdateVehicleStatus: (ids: string[], status: VehicleStatus) => void;
  bulkArchiveVehicles: (ids: string[]) => void;
  importVehiclesBatch: (items: Array<Omit<Vehicle, "id">>) => number;

  // Driver CRUD + Import
  addDriver: (d: Omit<Driver, "id">) => Driver;
  updateDriver: (id: string, patch: Partial<Driver>) => void;
  deleteDriver: (id: string) => void;
  assignVehicleToDriver: (driverId: string, vehicleId: string | null) => void;
  importDriversBatch: (items: Array<Omit<Driver, "id">>) => number;

  // Shipment CRUD + State Machine + Archive + Persistence
  createShipmentResult: (
    s: Omit<Shipment, "id" | "trackingNumber" | "timeline"> & { trackingNumber?: string }
  ) => { ok: true; shipment: Shipment } | { ok: false; error: string };
  updateShipmentResult: (
    id: string,
    patch: Partial<Shipment>
  ) => { ok: true; shipment: Shipment } | { ok: false; error: string };
  transitionShipmentResult: (
    id: string,
    nextStatus: ShipmentStatus,
    note?: string
  ) => { ok: true; shipment: Shipment } | { ok: false; error: string };
  archiveShipment: (id: string) => void;
  restoreShipment: (id: string) => void;
  bulkUpdateShipmentStatus: (ids: string[], nextStatus: ShipmentStatus) => number;
  bulkArchiveShipments: (ids: string[]) => void;
  importShipmentsBatch: (
    items: Array<Omit<Shipment, "id" | "trackingNumber" | "timeline"> & { trackingNumber?: string }>
  ) => number;
  addShipment: (s: Omit<Shipment, "id" | "trackingNumber" | "timeline">) => Shipment;
  updateShipment: (id: string, patch: Partial<Shipment>) => void;
  advanceShipmentStatus: (id: string, nextStatus: ShipmentStatus, note?: string) => void;
  cancelShipment: (id: string) => void;

  // Route CRUD
  addRoute: (r: Omit<FleetRoute, "id">) => FleetRoute;
  updateRoute: (id: string, patch: Partial<FleetRoute>) => void;
  deleteRoute: (id: string) => void;

  // Maintenance CRUD
  addMaintenance: (m: Omit<MaintenanceRecord, "id">) => MaintenanceRecord;
  updateMaintenance: (id: string, patch: Partial<MaintenanceRecord>) => void;
  deleteMaintenance: (id: string) => void;

  // Fuel CRUD + Anomalies
  addFuel: (f: Omit<FuelTransaction, "id">) => FuelTransaction;
  updateFuel: (id: string, patch: Partial<FuelTransaction>) => void;
  deleteFuel: (id: string) => void;
  updateFuelAnomalyStatus: (id: string, status: FuelAnomalyStatus) => void;

  // Dispatch Management
  createDispatch: (input: {
    shipmentId: string;
    vehicleId: string;
    driverId: string;
    notes?: string;
    autoApprove?: boolean;
  }) => DispatchRecord;
  bulkDispatchShipments: (shipmentIds: string[]) => number;
  approveDispatch: (dispatchId: string, approved: boolean) => void;

  // Digital Proof of Delivery
  capturePod: (pod: Omit<ProofOfDelivery, "id">) => ProofOfDelivery;

  // Geofencing
  addGeofenceZone: (zone: Omit<GeofenceZone, "id">) => GeofenceZone;
  toggleGeofenceZone: (id: string) => void;
  deleteGeofenceZone: (id: string) => void;

  // Incidents
  addIncident: (
    inc: Omit<IncidentRecord, "id" | "reportedAtIso" | "resolvedAtIso" | "auditLog">
  ) => IncidentRecord;
  updateIncidentStatus: (id: string, status: IncidentStatus, note?: string) => void;

  // Compliance, Vendors, Portal, Approvals, Webhooks
  verifyComplianceDoc: (id: string) => void;
  addVendor: (v: Omit<VendorRecord, "id">) => VendorRecord;
  submitComplaint: (c: Omit<CustomerComplaint, "id" | "createdAtIso" | "status">) => CustomerComplaint;
  decideApproval: (id: string, decision: "Approved" | "Rejected") => void;
  toggleWebhook: (id: string) => void;

  // Notifications
  markNotificationRead: (id: string) => void;
  acknowledgeNotification: (id: string) => void;
  resolveNotification: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Settings & Reset
  updateSettings: (patch: Partial<FleetSettings>) => void;
  resetDemoData: () => void;
}

const baseDataset = createInitialDataset();
const initialOrgs = createInitialOrganizations();
const initialMembersByOrg = createInitialMembersByOrg();
const initialOrgSeeds = createOrganizationSeedDatasets({
  baseVehicles: baseDataset.vehicles,
  baseShipments: baseDataset.shipments,
  routes: baseDataset.routes,
  drivers: baseDataset.drivers,
});
const primaryOrg = initialOrgs[0];

const DEFAULT_SAVED_FILTERS: SavedFilterPreset[] = [
  {
    id: "FLT-1",
    module: "shipments",
    name: "Delayed Priority Orders",
    search: "",
    filters: { status: "Delayed" },
  },
  {
    id: "FLT-2",
    module: "vehicles",
    name: "Maintenance & Low Fuel",
    search: "",
    filters: { status: "Maintenance" },
  },
];

function persistFromState(state: FleetStore): PersistenceStatus {
  const res = savePersistedTenantState({
    activeOrganizationId: state.activeOrganizationId,
    organizations: state.organizations,
    membersByOrg: state.membersByOrg,
    vehiclesByOrg: state.vehiclesByOrg,
    shipmentsByOrg: state.shipmentsByOrg,
    settingsByOrg: state.settingsByOrg,
    uiPrefs: {
      userRole: state.userRole,
      dashboardWidgets: state.dashboardWidgets,
      savedFilters: state.savedFilters,
      recentlyViewed: state.recentlyViewed,
      tableDensity: state.tableDensity,
    },
  });
  if (res.ok) {
    return {
      ...state.persistenceStatus,
      lastSavedIso: res.savedAtIso,
      lastSaveError: null,
    };
  }
  return {
    ...state.persistenceStatus,
    lastSaveError: res.error,
  };
}

export const useFleetStore = create<FleetStore>((set, get) => ({
  ...baseDataset,
  vehicles: getVehiclesByOrganization(initialOrgSeeds.vehiclesByOrg, PRIMARY_ORGANIZATION_ID),
  shipments: getShipmentsByOrganization(initialOrgSeeds.shipmentsByOrg, PRIMARY_ORGANIZATION_ID),
  settings: buildOrgSettings(primaryOrg),
  settingsByOrg: {},
  simulationRunning: true,
  simulationSpeed: 1,
  simulationTick: 0,
  selectedOrg: primaryOrg.name,
  activeOrganizationId: PRIMARY_ORGANIZATION_ID,
  organizations: initialOrgs,
  membersByOrg: initialMembersByOrg,
  vehiclesByOrg: initialOrgSeeds.vehiclesByOrg,
  shipmentsByOrg: initialOrgSeeds.shipmentsByOrg,
  persistenceStatus: {
    schemaVersion: 3,
    lastSavedIso: null,
    recoveredFromCorruption: false,
    notice: null,
    lastSaveError: null,
  },
  dateRangeDays: 30,
  hydrated: false,

  userRole: "Admin",
  tableDensity: "comfortable",
  dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS,
  savedFilters: DEFAULT_SAVED_FILTERS,
  recentlyViewed: [],
  copilotOpen: false,
  simulatedTrafficActive: false,
  emergencyVehicleIds: [],

  switchOrganization: (orgId) => {
    const state = get();
    const target = state.organizations.find((o) => o.id === orgId);
    if (!target) return { ok: false, error: "Organization not found." };
    if (target.status === "Archived") {
      return { ok: false, error: "Restore archived organization before switching into it." };
    }

    const nextVehicles = getVehiclesByOrganization(state.vehiclesByOrg, orgId);
    const nextShipments = getShipmentsByOrganization(state.shipmentsByOrg, orgId);
    const nextSettings = buildOrgSettings(target, state.settingsByOrg[orgId]);

    set({
      activeOrganizationId: orgId,
      selectedOrg: target.name,
      vehicles: nextVehicles,
      shipments: nextShipments,
      settings: nextSettings,
      recentlyViewed: [],
      emergencyVehicleIds: [],
      simulationTick: 0,
    });

    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Multi-Tenancy", `Switched active organization to ${target.name}`, orgId);
    return { ok: true };
  },

  setSelectedOrg: (orgNameOrId) => {
    const org = get().organizations.find(
      (o) => o.id === orgNameOrId || o.name === orgNameOrId
    );
    if (org) {
      get().switchOrganization(org.id);
    }
  },

  createOrganization: (input, options) => {
    const state = get();
    const normalizedSlug = slugifyOrganizationName(input.slug || input.name);
    const checked = validateWithSchema(organizationInputSchema, {
      ...input,
      slug: normalizedSlug,
    });
    if (!checked.ok) return checked;

    if (state.organizations.some((o) => o.slug === checked.data.slug)) {
      return {
        ok: false,
        error: `Slug "${checked.data.slug}" is already used by another organization.`,
      };
    }

    const prefixBase = checked.data.slug
      .replace(/[^a-z0-9]/gi, "")
      .slice(0, 6)
      .toUpperCase();
    let suffixNum = state.organizations.length + 1;
    let orgId = `ORG-${prefixBase || "TEN"}-${suffixNum}`;
    while (state.organizations.some((o) => o.id === orgId)) {
      suffixNum += 1;
      orgId = `ORG-${prefixBase || "TEN"}-${suffixNum}`;
    }

    const nowIso = new Date().toISOString();
    const org: Organization = {
      id: orgId,
      ...checked.data,
      logo: "/branding/fleetx-mark.svg",
      status: "Active",
      createdAt: nowIso,
      updatedAt: nowIso,
      driverCountHint: options?.loadSampleData ? 8 : 0,
    };

    const seedVehicles = options?.loadSampleData
      ? generateScopedOrgVehicles({
          organizationId: orgId,
          prefixCode: prefixBase || `T${suffixNum}`,
          rtoPrefix: "TN-09",
          count: 8,
          routes: state.routes,
          drivers: state.drivers,
          driverLimit: 8,
        })
      : [];
    const seedShipments = options?.loadSampleData
      ? generateScopedOrgShipments({
          organizationId: orgId,
          prefixCode: prefixBase || `T${suffixNum}`,
          trackingPrefix: 2029000000 + suffixNum * 10000,
          count: 15,
          routes: state.routes,
          vehicles: seedVehicles,
        })
      : [];

    const initialMember: OrganizationMember = {
      id: `MEM-${prefixBase || suffixNum}-01`,
      organizationId: orgId,
      name: "Raghav Venkat",
      email: checked.data.email,
      role: "Organization Administrator",
      membershipStatus: "Active",
      joinedAt: nowIso,
    };

    set((s) => ({
      organizations: [org, ...s.organizations],
      membersByOrg: { ...s.membersByOrg, [orgId]: [initialMember] },
      vehiclesByOrg: { ...s.vehiclesByOrg, [orgId]: seedVehicles },
      shipmentsByOrg: { ...s.shipmentsByOrg, [orgId]: seedShipments },
    }));

    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Organizations", `Created organization ${org.name}`, orgId);
    return { ok: true, organization: org };
  },

  updateOrganization: (orgId, patch) => {
    const state = get();
    const existing = state.organizations.find((o) => o.id === orgId);
    if (!existing) return { ok: false, error: "Organization not found." };

    const normalizedSlug = slugifyOrganizationName(patch.slug || existing.slug);
    const checked = validateWithSchema(organizationInputSchema, {
      ...patch,
      slug: normalizedSlug,
    });
    if (!checked.ok) return checked;

    if (state.organizations.some((o) => o.slug === checked.data.slug && o.id !== orgId)) {
      return {
        ok: false,
        error: `Slug "${checked.data.slug}" is already used by another organization.`,
      };
    }

    const updated: Organization = {
      ...existing,
      ...checked.data,
      updatedAt: new Date().toISOString(),
    };

    set((s) => {
      const nextOrgs = s.organizations.map((o) => (o.id === orgId ? updated : o));
      const isCurrent = s.activeOrganizationId === orgId;
      return {
        organizations: nextOrgs,
        selectedOrg: isCurrent ? updated.name : s.selectedOrg,
        settings: isCurrent
          ? buildOrgSettings(updated, s.settingsByOrg[orgId])
          : s.settings,
      };
    });

    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Organizations", `Updated ${updated.name}`, orgId);
    return { ok: true, organization: updated };
  },

  archiveOrganization: (orgId) => {
    const state = get();
    const activeOrgs = state.organizations.filter((o) => o.status === "Active");
    if (activeOrgs.length <= 1 && activeOrgs[0]?.id === orgId) {
      return {
        ok: false,
        error: "Cannot archive the last active organization.",
      };
    }

    const nowIso = new Date().toISOString();
    const nextOrgs = state.organizations.map((o) =>
      o.id === orgId ? { ...o, status: "Archived" as const, updatedAt: nowIso } : o
    );

    if (state.activeOrganizationId === orgId) {
      const fallback =
        nextOrgs.find((o) => o.id === PRIMARY_ORGANIZATION_ID && o.status === "Active") ??
        nextOrgs.find((o) => o.status === "Active")!;
      set({
        organizations: nextOrgs,
        activeOrganizationId: fallback.id,
        selectedOrg: fallback.name,
        vehicles: getVehiclesByOrganization(state.vehiclesByOrg, fallback.id),
        shipments: getShipmentsByOrganization(state.shipmentsByOrg, fallback.id),
        settings: buildOrgSettings(fallback, state.settingsByOrg[fallback.id]),
        recentlyViewed: [],
      });
    } else {
      set({ organizations: nextOrgs });
    }

    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Organizations", "Archived organization", orgId);
    return { ok: true };
  },

  restoreOrganization: (orgId) => {
    const nowIso = new Date().toISOString();
    set((s) => ({
      organizations: s.organizations.map((o) =>
        o.id === orgId ? { ...o, status: "Active", updatedAt: nowIso } : o
      ),
    }));
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Organizations", "Restored organization", orgId);
  },

  initializeSampleDataForOrg: (orgId) => {
    const state = get();
    const org = state.organizations.find((o) => o.id === orgId);
    if (!org) return { ok: false, error: "Organization not found." };
    const currentVehicles = state.vehiclesByOrg[orgId] ?? [];
    const currentShipments = state.shipmentsByOrg[orgId] ?? [];
    if (currentVehicles.length > 0 || currentShipments.length > 0) {
      return {
        ok: false,
        error: "Sample data loader is intended for empty organizations.",
      };
    }

    const prefix = org.slug.replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase() || "SMP";
    const sampleVehicles = generateScopedOrgVehicles({
      organizationId: orgId,
      prefixCode: prefix,
      rtoPrefix: "TN-09",
      count: 10,
      routes: state.routes,
      drivers: state.drivers,
      driverLimit: 8,
    });
    const sampleShipments = generateScopedOrgShipments({
      organizationId: orgId,
      prefixCode: prefix,
      trackingPrefix: 2029500000 + orgId.length * 1000,
      count: 20,
      routes: state.routes,
      vehicles: sampleVehicles,
    });

    set((s) => {
      const nextVehiclesByOrg = { ...s.vehiclesByOrg, [orgId]: sampleVehicles };
      const nextShipmentsByOrg = { ...s.shipmentsByOrg, [orgId]: sampleShipments };
      const isCurrent = s.activeOrganizationId === orgId;
      return {
        vehiclesByOrg: nextVehiclesByOrg,
        shipmentsByOrg: nextShipmentsByOrg,
        vehicles: isCurrent ? sampleVehicles : s.vehicles,
        shipments: isCurrent ? sampleShipments : s.shipments,
      };
    });

    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Organizations", `Loaded sample fleet into ${org.name}`, orgId);
    return {
      ok: true,
      vehiclesAdded: sampleVehicles.length,
      shipmentsAdded: sampleShipments.length,
    };
  },

  addOrganizationMember: (orgId, input) => {
    const checked = validateWithSchema(memberInputSchema, input);
    if (!checked.ok) return checked;

    const currentMembers = get().membersByOrg[orgId] ?? [];
    if (
      currentMembers.some(
        (m) => m.email.toLowerCase() === checked.data.email.toLowerCase()
      )
    ) {
      return {
        ok: false,
        error: `Member with email ${checked.data.email} already exists in this organization.`,
      };
    }

    const member: OrganizationMember = {
      id: `MEM-${Date.now().toString().slice(-6)}-${currentMembers.length + 1}`,
      organizationId: orgId,
      ...checked.data,
      joinedAt: new Date().toISOString(),
    };

    set((s) => ({
      membersByOrg: {
        ...s.membersByOrg,
        [orgId]: [member, ...(s.membersByOrg[orgId] ?? [])],
      },
    }));

    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Members", `Added ${member.name} (${member.role})`, orgId);
    return { ok: true, member };
  },

  updateOrganizationMember: (orgId, memberId, patch) => {
    const current = get().membersByOrg[orgId] ?? [];
    const target = current.find((m) => m.id === memberId);
    if (!target) return { ok: false, error: "Member not found." };

    const merged: OrganizationMember = { ...target, ...patch };
    const checked = validateWithSchema(memberInputSchema, merged);
    if (!checked.ok) return checked;

    const updated: OrganizationMember = { ...merged, ...checked.data };
    set((s) => ({
      membersByOrg: {
        ...s.membersByOrg,
        [orgId]: (s.membersByOrg[orgId] ?? []).map((m) =>
          m.id === memberId ? updated : m
        ),
      },
    }));

    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Members", `Updated ${updated.name} (${updated.role})`, memberId);
    return { ok: true, member: updated };
  },

  removeOrganizationMember: (orgId, memberId) => {
    set((s) => ({
      membersByOrg: {
        ...s.membersByOrg,
        [orgId]: (s.membersByOrg[orgId] ?? []).filter((m) => m.id !== memberId),
      },
    }));
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Members", "Removed organization member", memberId);
  },

  setDateRangeDays: (days) => set({ dateRangeDays: days }),
  clearPersistenceNotice: () =>
    set((s) => ({
      persistenceStatus: { ...s.persistenceStatus, notice: null },
    })),

  hydrateFromStorage: () => {
    if (typeof window === "undefined" || get().hydrated) return;

    const loaded = loadPersistedTenantState({
      organizations: initialOrgs,
      membersByOrg: initialMembersByOrg,
      vehiclesByOrg: initialOrgSeeds.vehiclesByOrg,
      shipmentsByOrg: initialOrgSeeds.shipmentsByOrg,
    });

    const activeOrg =
      loaded.organizations.find((o) => o.id === loaded.activeOrganizationId) ??
      loaded.organizations[0];

    set((state) => ({
      activeOrganizationId: loaded.activeOrganizationId,
      selectedOrg: activeOrg?.name ?? state.selectedOrg,
      organizations: loaded.organizations,
      membersByOrg: loaded.membersByOrg,
      vehiclesByOrg: loaded.vehiclesByOrg,
      shipmentsByOrg: loaded.shipmentsByOrg,
      settingsByOrg: loaded.settingsByOrg ?? {},
      vehicles: getVehiclesByOrganization(loaded.vehiclesByOrg, loaded.activeOrganizationId),
      shipments: getShipmentsByOrganization(loaded.shipmentsByOrg, loaded.activeOrganizationId),
      settings: buildOrgSettings(
        activeOrg,
        loaded.settingsByOrg?.[loaded.activeOrganizationId]
      ),
      userRole: loaded.uiPrefs?.userRole ?? state.userRole,
      dashboardWidgets: loaded.uiPrefs?.dashboardWidgets ?? state.dashboardWidgets,
      savedFilters: loaded.uiPrefs?.savedFilters ?? state.savedFilters,
      recentlyViewed: loaded.uiPrefs?.recentlyViewed ?? state.recentlyViewed,
      tableDensity: loaded.uiPrefs?.tableDensity ?? state.tableDensity,
      persistenceStatus: {
        schemaVersion: 3,
        lastSavedIso: loaded.lastSavedIso,
        recoveredFromCorruption: loaded.recoveredFromCorruption,
        notice: loaded.notice,
        lastSaveError: null,
      },
      hydrated: true,
    }));
  },

  setUserRole: (role) => {
    set({ userRole: role });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Access Control", `Switched simulated role to ${role}`, role);
  },

  setTableDensity: (density) => {
    set({ tableDensity: density });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
  },

  setCopilotOpen: (open) => set({ copilotOpen: open }),

  toggleSimulatedTraffic: () =>
    set((s) => ({ simulatedTrafficActive: !s.simulatedTrafficActive })),

  toggleEmergencyVehicle: (vehicleId) => {
    const exists = get().emergencyVehicleIds.includes(vehicleId);
    set((s) => ({
      emergencyVehicleIds: exists
        ? s.emergencyVehicleIds.filter((id) => id !== vehicleId)
        : [...s.emergencyVehicleIds, vehicleId],
    }));
    get().appendAuditLog(
      "Live Fleet",
      exists ? "Cleared emergency flag" : "Activated emergency mode",
      vehicleId
    );
  },

  recordRecentView: (item) => {
    const next = [item, ...get().recentlyViewed.filter((r) => r.href !== item.href)].slice(0, 8);
    set({ recentlyViewed: next });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
  },

  addSavedFilter: (preset) => {
    const item: SavedFilterPreset = { ...preset, id: `FLT-${Date.now()}` };
    const next = [item, ...get().savedFilters];
    set({ savedFilters: next });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
  },

  deleteSavedFilter: (id) => {
    const next = get().savedFilters.filter((f) => f.id !== id);
    set({ savedFilters: next });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
  },

  updateDashboardWidgets: (widgets) => {
    set({ dashboardWidgets: widgets });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
  },

  resetDashboardWidgets: () => {
    set({ dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
  },

  appendAuditLog: (module, action, target) =>
    set((s) => ({
      auditLogs: [
        {
          id: `LOG-${Date.now().toString().slice(-5)}`,
          timestampIso: new Date().toISOString(),
          actor: "Raghav Venkat",
          role: s.userRole,
          module,
          action,
          target,
        },
        ...s.auditLogs,
      ].slice(0, 60),
    })),

  startSimulation: () => set({ simulationRunning: true }),
  pauseSimulation: () => set({ simulationRunning: false }),
  toggleSimulation: () => set((s) => ({ simulationRunning: !s.simulationRunning })),
  setSimulationSpeed: (speed) => set({ simulationSpeed: speed }),

  resetSimulation: () => {
    const state = get();
    const freshSeed = createOrganizationSeedDatasets({
      baseVehicles: createInitialDataset().vehicles,
      baseShipments: createInitialDataset().shipments,
      routes: state.routes,
      drivers: state.drivers,
    });
    const orgSeedVehicles = freshSeed.vehiclesByOrg[state.activeOrganizationId] ?? [];

    set((s) => ({
      vehicles: s.vehicles.map((v) => {
        const orig = orgSeedVehicles.find((fv) => fv.id === v.id);
        return orig
          ? {
              ...v,
              coordinates: orig.coordinates,
              heading: orig.heading,
              speedKmh: orig.speedKmh,
              routeProgress: orig.routeProgress,
              fuelLevelPct: orig.fuelLevelPct,
              etaIso: orig.etaIso,
              currentLocationName: orig.currentLocationName,
              lastUpdatedIso: orig.lastUpdatedIso,
            }
          : v;
      }),
      simulationTick: 0,
      simulatedTrafficActive: false,
      emergencyVehicleIds: [],
    }));
  },

  tickSimulation: () => {
    const state = get();
    if (!state.simulationRunning) return;
    const routeMap = new Map(state.routes.map((r) => [r.id, r]));
    const speedFactor = state.simulationSpeed * (state.simulatedTrafficActive ? 0.65 : 1);
    const nowIso = new Date().toISOString();

    const updatedVehicles = state.vehicles.map((v, idx) => {
      if (v.status !== "In Transit" || !v.currentRouteId) return v;
      const route = routeMap.get(v.currentRouteId);
      if (!route || route.waypoints.length < 2) return v;

      const baseStep = Math.max(0.008, Math.min(0.028, 8.5 / Math.max(route.totalDistanceKm, 120)));
      const nextProgressRaw = v.routeProgress + baseStep * speedFactor;
      const wrapped = nextProgressRaw >= 1 ? nextProgressRaw - 1 : nextProgressRaw;
      const sampled = sampleAlongWaypoints(route.waypoints, wrapped);

      const speedJitter = Math.round(Math.sin((state.simulationTick + idx) * 0.45) * 4);
      const rawSpeed = (v.speedKmh || 54) + speedJitter * 0.4;
      const speedKmh = Math.max(
        22,
        Math.min(78, state.simulatedTrafficActive ? rawSpeed * 0.72 : rawSpeed)
      );
      const remainingKm = (1 - wrapped) * route.totalDistanceKm;
      const etaMinutes = Math.max(5, Math.round((remainingKm / Math.max(24, speedKmh)) * 60));

      const currentLocationName =
        route.stops.length > 0 && wrapped > 0.35 && wrapped < 0.72
          ? `Near ${route.stops[0].name}`
          : wrapped > 0.9
          ? `Approaching ${route.destination}`
          : wrapped < 0.1
          ? `Departing ${route.origin}`
          : `En route to ${route.destination}`;

      return {
        ...v,
        coordinates: sampled.coordinates,
        heading: sampled.heading,
        speedKmh: Math.round(speedKmh),
        routeProgress: Number(wrapped.toFixed(4)),
        currentLocationName,
        fuelLevelPct: Math.max(12, Math.round((v.fuelLevelPct - 0.02 * speedFactor) * 10) / 10),
        etaIso: new Date(Date.now() + etaMinutes * 60000).toISOString(),
        lastUpdatedIso: nowIso,
      };
    });

    set({
      vehicles: updatedVehicles,
      simulationTick: state.simulationTick + 1,
    });
  },

  createVehicleResult: (input) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const orgVehicles = state.vehiclesByOrg[orgId] ?? [];
    const res = createVehicleInOrg({
      organizationId: orgId,
      orgVehicles,
      input,
      actor: `Raghav Venkat (${state.userRole})`,
    });
    if (!res.ok) return res;

    set((s) => {
      const nextVehiclesByOrg = { ...s.vehiclesByOrg, [orgId]: res.nextList };
      return {
        vehiclesByOrg: nextVehiclesByOrg,
        vehicles: getVehiclesByOrganization(nextVehiclesByOrg, orgId),
      };
    });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Vehicles", `Registered vehicle ${res.vehicle.registrationNumber}`, res.vehicle.id);
    return { ok: true, vehicle: res.vehicle };
  },

  updateVehicleResult: (id, patch) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const orgVehicles = state.vehiclesByOrg[orgId] ?? [];
    const res = updateVehicleInOrg({
      organizationId: orgId,
      orgVehicles,
      vehicleId: id,
      patch,
      actor: `Raghav Venkat (${state.userRole})`,
    });
    if (!res.ok) return res;

    set((s) => {
      const nextVehiclesByOrg = { ...s.vehiclesByOrg, [orgId]: res.nextList };
      return {
        vehiclesByOrg: nextVehiclesByOrg,
        vehicles: getVehiclesByOrganization(nextVehiclesByOrg, orgId),
      };
    });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Vehicles", "Updated vehicle profile", id);
    return { ok: true, vehicle: res.vehicle };
  },

  archiveVehicle: (id) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const nextList = archiveVehicleInOrg({
      orgVehicles: state.vehiclesByOrg[orgId] ?? [],
      vehicleId: id,
      actor: `Raghav Venkat (${state.userRole})`,
      archive: true,
    });
    set((s) => {
      const nextVehiclesByOrg = { ...s.vehiclesByOrg, [orgId]: nextList };
      return {
        vehiclesByOrg: nextVehiclesByOrg,
        vehicles: getVehiclesByOrganization(nextVehiclesByOrg, orgId),
        drivers: s.drivers.map((d) =>
          d.assignedVehicleId === id ? { ...d, assignedVehicleId: null } : d
        ),
      };
    });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Vehicles", "Archived vehicle", id);
  },

  restoreVehicle: (id) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const nextList = archiveVehicleInOrg({
      orgVehicles: state.vehiclesByOrg[orgId] ?? [],
      vehicleId: id,
      actor: `Raghav Venkat (${state.userRole})`,
      archive: false,
    });
    set((s) => {
      const nextVehiclesByOrg = { ...s.vehiclesByOrg, [orgId]: nextList };
      return {
        vehiclesByOrg: nextVehiclesByOrg,
        vehicles: getVehiclesByOrganization(nextVehiclesByOrg, orgId),
      };
    });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Vehicles", "Restored vehicle from archive", id);
  },

  addVehicle: (input) => {
    const res = get().createVehicleResult(input);
    if (res.ok) return res.vehicle;
    // Fallback preserves legacy return contract cleanly while marking org tag
    const orgId = get().activeOrganizationId;
    const fallback: Vehicle = {
      ...input,
      id: `VH-${Date.now().toString().slice(-4)}`,
      organizationId: orgId,
      archivedAt: null,
    };
    return fallback;
  },

  updateVehicle: (id, patch) => {
    get().updateVehicleResult(id, patch);
  },

  deleteVehicle: (id) => {
    get().archiveVehicle(id);
  },

  bulkUpdateVehicleStatus: (ids, status) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const idSet = new Set(ids);
    const nowIso = new Date().toISOString();
    const nextList = (state.vehiclesByOrg[orgId] ?? []).map((v) =>
      idSet.has(v.id) ? { ...v, status, updatedAt: nowIso, lastUpdatedIso: nowIso } : v
    );
    set((s) => {
      const nextVehiclesByOrg = { ...s.vehiclesByOrg, [orgId]: nextList };
      return {
        vehiclesByOrg: nextVehiclesByOrg,
        vehicles: getVehiclesByOrganization(nextVehiclesByOrg, orgId),
      };
    });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Vehicles", `Bulk updated ${ids.length} vehicles to ${status}`, `${ids.length} units`);
  },

  bulkArchiveVehicles: (ids) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const idSet = new Set(ids);
    const nowIso = new Date().toISOString();
    const nextList = (state.vehiclesByOrg[orgId] ?? []).map((v) =>
      idSet.has(v.id) ? { ...v, archivedAt: nowIso, status: "Offline" as VehicleStatus, updatedAt: nowIso } : v
    );
    set((s) => {
      const nextVehiclesByOrg = { ...s.vehiclesByOrg, [orgId]: nextList };
      return {
        vehiclesByOrg: nextVehiclesByOrg,
        vehicles: getVehiclesByOrganization(nextVehiclesByOrg, orgId),
      };
    });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Vehicles", `Archived ${ids.length} vehicles`, `${ids.length} units`);
  },

  importVehiclesBatch: (items) => {
    let added = 0;
    for (const item of items) {
      const res = get().createVehicleResult(item);
      if (res.ok) added++;
    }
    return added;
  },

  addDriver: (input) => {
    const nextNum = get().drivers.length + 1;
    const id = `DRV-${String(nextNum).padStart(3, "0")}`;
    const driver: Driver = { ...input, id };
    set((s) => ({ drivers: [driver, ...s.drivers] }));
    get().appendAuditLog("Drivers", `Added driver ${driver.name}`, id);
    return driver;
  },

  updateDriver: (id, patch) => {
    set((s) => ({
      drivers: s.drivers.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
    get().appendAuditLog("Drivers", "Updated driver record", id);
  },

  deleteDriver: (id) => {
    set((s) => ({
      drivers: s.drivers.filter((d) => d.id !== id),
      vehicles: s.vehicles.map((v) =>
        v.assignedDriverId === id ? { ...v, assignedDriverId: null } : v
      ),
    }));
    get().appendAuditLog("Drivers", "Removed driver", id);
  },

  assignVehicleToDriver: (driverId, vehicleId) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const nextList = (state.vehiclesByOrg[orgId] ?? []).map((v) => {
      if (vehicleId && v.id === vehicleId) return { ...v, assignedDriverId: driverId };
      if (v.assignedDriverId === driverId && v.id !== vehicleId) {
        return { ...v, assignedDriverId: null };
      }
      return v;
    });
    set((s) => {
      const nextVehiclesByOrg = { ...s.vehiclesByOrg, [orgId]: nextList };
      return {
        drivers: s.drivers.map((d) => {
          if (d.id === driverId) return { ...d, assignedVehicleId: vehicleId };
          if (vehicleId && d.assignedVehicleId === vehicleId) {
            return { ...d, assignedVehicleId: null };
          }
          return d;
        }),
        vehiclesByOrg: nextVehiclesByOrg,
        vehicles: getVehiclesByOrganization(nextVehiclesByOrg, orgId),
      };
    });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
  },

  importDriversBatch: (items) => {
    const existingCount = get().drivers.length;
    const created: Driver[] = items.map((item, idx) => ({
      ...item,
      id: `DRV-${String(existingCount + idx + 1).padStart(3, "0")}`,
    }));
    set((s) => ({ drivers: [...created, ...s.drivers] }));
    get().appendAuditLog("Drivers", `CSV imported ${created.length} drivers`, "Bulk Import");
    return created.length;
  },

  createShipmentResult: (input) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const res = createShipmentInOrg({
      organizationId: orgId,
      orgShipments: state.shipmentsByOrg[orgId] ?? [],
      orgVehicles: state.vehiclesByOrg[orgId] ?? [],
      input,
      actor: `Raghav Venkat (${state.userRole})`,
    });
    if (!res.ok) return res;

    set((s) => {
      const nextShipmentsByOrg = { ...s.shipmentsByOrg, [orgId]: res.nextList };
      return {
        shipmentsByOrg: nextShipmentsByOrg,
        shipments: getShipmentsByOrganization(nextShipmentsByOrg, orgId),
        routes: s.routes.map((r) =>
          r.id === input.routeId ? { ...r, shipmentCount: r.shipmentCount + 1 } : r
        ),
      };
    });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Shipments", `Created shipment ${res.shipment.id}`, res.shipment.id);
    return { ok: true, shipment: res.shipment };
  },

  updateShipmentResult: (id, patch) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const res = updateShipmentInOrg({
      organizationId: orgId,
      orgShipments: state.shipmentsByOrg[orgId] ?? [],
      orgVehicles: state.vehiclesByOrg[orgId] ?? [],
      shipmentId: id,
      patch,
      actor: `Raghav Venkat (${state.userRole})`,
    });
    if (!res.ok) return res;

    set((s) => {
      const nextShipmentsByOrg = { ...s.shipmentsByOrg, [orgId]: res.nextList };
      return {
        shipmentsByOrg: nextShipmentsByOrg,
        shipments: getShipmentsByOrganization(nextShipmentsByOrg, orgId),
      };
    });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Shipments", "Updated shipment details", id);
    return { ok: true, shipment: res.shipment };
  },

  transitionShipmentResult: (id, nextStatus, note) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const res = transitionShipmentInOrg({
      orgShipments: state.shipmentsByOrg[orgId] ?? [],
      shipmentId: id,
      nextStatus,
      actor: `Raghav Venkat (${state.userRole})`,
      note,
    });
    if (!res.ok) return res;

    set((s) => {
      const nextShipmentsByOrg = { ...s.shipmentsByOrg, [orgId]: res.nextList };
      return {
        shipmentsByOrg: nextShipmentsByOrg,
        shipments: getShipmentsByOrganization(nextShipmentsByOrg, orgId),
      };
    });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Shipments", `Transitioned shipment to ${nextStatus}`, id);
    return { ok: true, shipment: res.shipment };
  },

  archiveShipment: (id) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const nextList = archiveShipmentInOrg({
      orgShipments: state.shipmentsByOrg[orgId] ?? [],
      shipmentId: id,
      actor: `Raghav Venkat (${state.userRole})`,
      archive: true,
    });
    set((s) => {
      const nextShipmentsByOrg = { ...s.shipmentsByOrg, [orgId]: nextList };
      return {
        shipmentsByOrg: nextShipmentsByOrg,
        shipments: getShipmentsByOrganization(nextShipmentsByOrg, orgId),
      };
    });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Shipments", "Archived shipment", id);
  },

  restoreShipment: (id) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const nextList = archiveShipmentInOrg({
      orgShipments: state.shipmentsByOrg[orgId] ?? [],
      shipmentId: id,
      actor: `Raghav Venkat (${state.userRole})`,
      archive: false,
    });
    set((s) => {
      const nextShipmentsByOrg = { ...s.shipmentsByOrg, [orgId]: nextList };
      return {
        shipmentsByOrg: nextShipmentsByOrg,
        shipments: getShipmentsByOrganization(nextShipmentsByOrg, orgId),
      };
    });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Shipments", "Restored shipment from archive", id);
  },

  bulkUpdateShipmentStatus: (ids, nextStatus) => {
    let changed = 0;
    for (const id of ids) {
      const res = get().transitionShipmentResult(id, nextStatus, "Bulk status update");
      if (res.ok) changed++;
    }
    return changed;
  },

  bulkArchiveShipments: (ids) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const idSet = new Set(ids);
    const nowIso = new Date().toISOString();
    const nextList = (state.shipmentsByOrg[orgId] ?? []).map((sh) =>
      idSet.has(sh.id) ? { ...sh, archivedAt: nowIso, updatedAt: nowIso } : sh
    );
    set((s) => {
      const nextShipmentsByOrg = { ...s.shipmentsByOrg, [orgId]: nextList };
      return {
        shipmentsByOrg: nextShipmentsByOrg,
        shipments: getShipmentsByOrganization(nextShipmentsByOrg, orgId),
      };
    });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Shipments", `Archived ${ids.length} shipments`, `${ids.length} orders`);
  },

  importShipmentsBatch: (items) => {
    let added = 0;
    for (const item of items) {
      const res = get().createShipmentResult(item);
      if (res.ok) added++;
    }
    return added;
  },

  addShipment: (input) => {
    const res = get().createShipmentResult(input);
    if (res.ok) return res.shipment;
    const orgId = get().activeOrganizationId;
    return {
      ...input,
      id: `SHP-${Date.now().toString().slice(-4)}`,
      organizationId: orgId,
      trackingNumber: `FX${Date.now()}`,
      timeline: [],
      archivedAt: null,
    };
  },

  updateShipment: (id, patch) => {
    get().updateShipmentResult(id, patch);
  },

  advanceShipmentStatus: (id, nextStatus, note) => {
    get().transitionShipmentResult(id, nextStatus, note);
  },

  cancelShipment: (id) => {
    get().transitionShipmentResult(id, "Cancelled", "Shipment cancelled by operator.");
  },

  addRoute: (input) => {
    const id = `RT-${String(get().routes.length + 1).padStart(3, "0")}`;
    const route: FleetRoute = { ...input, id };
    set((s) => ({ routes: [route, ...s.routes] }));
    get().appendAuditLog("Routes", `Created corridor ${route.code}`, id);
    return route;
  },

  updateRoute: (id, patch) =>
    set((s) => ({
      routes: s.routes.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    })),

  deleteRoute: (id) =>
    set((s) => ({ routes: s.routes.filter((r) => r.id !== id) })),

  addMaintenance: (input) => {
    const id = `MNT-${String(get().maintenance.length + 1).padStart(3, "0")}`;
    const rec: MaintenanceRecord = { ...input, id };
    set((s) => ({ maintenance: [rec, ...s.maintenance] }));
    get().appendAuditLog("Maintenance", `Scheduled ${rec.type}`, id);
    return rec;
  },

  updateMaintenance: (id, patch) =>
    set((s) => ({
      maintenance: s.maintenance.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    })),

  deleteMaintenance: (id) =>
    set((s) => ({ maintenance: s.maintenance.filter((m) => m.id !== id) })),

  addFuel: (input) => {
    const id = `FUL-${1001 + get().fuel.length}`;
    const rec: FuelTransaction = { ...input, id };
    set((s) => ({ fuel: [rec, ...s.fuel] }));
    get().appendAuditLog("Fuel", `Logged ${rec.quantityLitres}L refill`, id);
    return rec;
  },

  updateFuel: (id, patch) =>
    set((s) => ({
      fuel: s.fuel.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    })),

  deleteFuel: (id) => set((s) => ({ fuel: s.fuel.filter((f) => f.id !== id) })),

  updateFuelAnomalyStatus: (id, status) => {
    set((s) => ({
      fuelAnomalies: s.fuelAnomalies.map((a) => (a.id === id ? { ...a, status } : a)),
    }));
    get().appendAuditLog("Fuel Security", `Marked fuel anomaly ${status}`, id);
  },

  createDispatch: ({ shipmentId, vehicleId, driverId, notes, autoApprove = false }) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const sh = state.shipments.find((s) => s.id === shipmentId);
    const id = `DSP-${201 + state.dispatches.length}`;
    const nowIso = new Date().toISOString();
    const record: DispatchRecord = {
      id,
      shipmentId,
      vehicleId,
      driverId,
      routeId: sh?.routeId ?? "RT-001",
      status: autoApprove ? "Dispatched" : "Pending Approval",
      assignedBy: "Raghav Venkat",
      approvedBy: autoApprove ? "Raghav Venkat" : null,
      createdAtIso: nowIso,
      dispatchedAtIso: autoApprove ? nowIso : null,
      notes: notes || "Assigned via FleetX Dispatch Board.",
    };
    const nextOrgShipments = (state.shipmentsByOrg[orgId] ?? []).map((item) =>
      item.id === shipmentId
        ? {
            ...item,
            assignedVehicleId: vehicleId,
            assignedDriverId: driverId,
            status: (autoApprove ? "Picked Up" : "Confirmed") as ShipmentStatus,
            updatedAt: nowIso,
          }
        : item
    );
    set((s) => {
      const nextShipmentsByOrg = { ...s.shipmentsByOrg, [orgId]: nextOrgShipments };
      return {
        dispatches: [record, ...s.dispatches],
        shipmentsByOrg: nextShipmentsByOrg,
        shipments: getShipmentsByOrganization(nextShipmentsByOrg, orgId),
      };
    });
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Dispatch", `Created dispatch ${id} (${record.status})`, shipmentId);
    return record;
  },

  bulkDispatchShipments: (shipmentIds) => {
    const state = get();
    const availVeh = state.vehicles.filter(
      (v) => v.status === "Available" || v.status === "Idle"
    );
    const availDrv = state.drivers.filter(
      (d) => d.status === "Available" || d.status === "On Duty"
    );
    let count = 0;
    shipmentIds.forEach((shId, idx) => {
      const veh = availVeh[idx % Math.max(1, availVeh.length)];
      const drv = availDrv[idx % Math.max(1, availDrv.length)];
      if (veh && drv) {
        get().createDispatch({
          shipmentId: shId,
          vehicleId: veh.id,
          driverId: drv.id,
          notes: "Bulk dispatch execution",
          autoApprove: true,
        });
        count++;
      }
    });
    return count;
  },

  approveDispatch: (dispatchId, approved) => {
    const nowIso = new Date().toISOString();
    set((s) => ({
      dispatches: s.dispatches.map((d) =>
        d.id === dispatchId
          ? {
              ...d,
              status: approved ? "Dispatched" : "Rejected",
              approvedBy: "Raghav Venkat",
              dispatchedAtIso: approved ? nowIso : null,
            }
          : d
      ),
    }));
    get().appendAuditLog("Dispatch", approved ? "Approved dispatch" : "Rejected dispatch", dispatchId);
  },

  capturePod: (input) => {
    const id = `POD-${501 + get().proofsOfDelivery.length}`;
    const pod: ProofOfDelivery = { ...input, id };
    set((s) => ({
      proofsOfDelivery: [pod, ...s.proofsOfDelivery.filter((p) => p.shipmentId !== input.shipmentId)],
    }));
    get().transitionShipmentResult(
      input.shipmentId,
      "Delivered",
      `Digital POD captured (${input.receiverName}).`
    );
    get().appendAuditLog("Proof of Delivery", `Captured digital POD ${id}`, input.shipmentId);
    return pod;
  },

  addGeofenceZone: (zone) => {
    const id = `GEO-${String(get().geofenceZones.length + 1).padStart(2, "0")}`;
    const rec: GeofenceZone = { ...zone, id };
    set((s) => ({ geofenceZones: [rec, ...s.geofenceZones] }));
    get().appendAuditLog("Geofencing", `Created geofence ${rec.name}`, id);
    return rec;
  },

  toggleGeofenceZone: (id) =>
    set((s) => ({
      geofenceZones: s.geofenceZones.map((z) => (z.id === id ? { ...z, active: !z.active } : z)),
    })),

  deleteGeofenceZone: (id) =>
    set((s) => ({
      geofenceZones: s.geofenceZones.filter((z) => z.id !== id),
    })),

  addIncident: (input) => {
    const id = `INC-${301 + get().incidents.length}`;
    const nowIso = new Date().toISOString();
    const rec: IncidentRecord = {
      ...input,
      id,
      reportedAtIso: nowIso,
      resolvedAtIso: null,
      auditLog: [
        {
          id: `AUD-${Date.now()}`,
          timestampIso: nowIso,
          actor: "Raghav Venkat",
          action: `Incident created (${input.severity}).`,
        },
      ],
    };
    set((s) => ({ incidents: [rec, ...s.incidents] }));
    get().appendAuditLog("Incidents", `Reported incident ${rec.title}`, id);
    return rec;
  },

  updateIncidentStatus: (id, status, note) => {
    const nowIso = new Date().toISOString();
    set((s) => ({
      incidents: s.incidents.map((inc) =>
        inc.id === id
          ? {
              ...inc,
              status,
              resolvedAtIso: status === "Resolved" ? nowIso : inc.resolvedAtIso,
              auditLog: [
                ...inc.auditLog,
                {
                  id: `AUD-${Date.now()}`,
                  timestampIso: nowIso,
                  actor: "Raghav Venkat",
                  action: note ? `${status}: ${note}` : `Status changed to ${status}.`,
                },
              ],
            }
          : inc
      ),
    }));
    get().appendAuditLog("Incidents", `Updated incident to ${status}`, id);
  },

  verifyComplianceDoc: (id) => {
    set((s) => ({
      complianceDocs: s.complianceDocs.map((doc: ComplianceDocument) =>
        doc.id === id ? { ...doc, verificationStatus: "Verified" } : doc
      ),
    }));
    get().appendAuditLog("Compliance", "Verified compliance document", id);
  },

  addVendor: (input) => {
    const id = `VND-${String(get().vendors.length + 1).padStart(2, "0")}`;
    const rec: VendorRecord = { ...input, id };
    set((s) => ({ vendors: [rec, ...s.vendors] }));
    get().appendAuditLog("Vendors", `Added vendor ${rec.name}`, id);
    return rec;
  },

  submitComplaint: (input) => {
    const id = `CMP-${101 + get().complaints.length}`;
    const rec: CustomerComplaint = {
      ...input,
      id,
      status: "Open",
      createdAtIso: new Date().toISOString(),
    };
    set((s) => ({ complaints: [rec, ...s.complaints] }));
    get().appendAuditLog("Customer Portal", `Complaint submitted for ${input.shipmentId}`, id);
    return rec;
  },

  decideApproval: (id, decision) => {
    const target = get().approvals.find((a) => a.id === id);
    set((s) => ({
      approvals: s.approvals.map((a) => (a.id === id ? { ...a, status: decision } : a)),
    }));
    if (target && target.kind === "Dispatch") {
      get().approveDispatch(target.referenceId, decision === "Approved");
    }
    get().appendAuditLog("Approvals", `${decision} request ${id}`, target?.referenceId ?? id);
  },

  toggleWebhook: (id) => {
    set((s) => ({
      webhooks: s.webhooks.map((w) => (w.id === id ? { ...w, active: !w.active } : w)),
    }));
    get().appendAuditLog("Webhooks", "Toggled webhook status", id);
  },

  markNotificationRead: (id) =>
    set((s) => ({
      notifications: s.notifications.map((n: FleetNotification) =>
        n.id === id ? { ...n, read: true } : n
      ),
    })),

  acknowledgeNotification: (id) =>
    set((s) => ({
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, read: true, acknowledged: true } : n
      ),
    })),

  resolveNotification: (id) =>
    set((s) => ({
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, read: true, acknowledged: true, resolved: true } : n
      ),
    })),

  markAllNotificationsRead: () =>
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    })),

  updateSettings: (patch) => {
    const state = get();
    const orgId = state.activeOrganizationId;
    const activeOrg = state.organizations.find((o) => o.id === orgId);
    const nextOverride = { ...(state.settingsByOrg[orgId] ?? {}), ...patch };
    const nextSettings = buildOrgSettings(activeOrg, nextOverride);
    set((s) => ({
      settings: nextSettings,
      settingsByOrg: { ...s.settingsByOrg, [orgId]: nextOverride },
    }));
    const pStatus = persistFromState(get());
    set({ persistenceStatus: pStatus });
    get().appendAuditLog("Settings", "Saved organization preferences", orgId);
  },

  resetDemoData: () => {
    const fresh = createInitialDataset();
    const freshOrgs = createInitialOrganizations();
    const freshMembers = createInitialMembersByOrg();
    const freshSeeds = createOrganizationSeedDatasets({
      baseVehicles: fresh.vehicles,
      baseShipments: fresh.shipments,
      routes: fresh.routes,
      drivers: fresh.drivers,
    });
    const demoOrg = freshOrgs[0];
    clearPersistedTenantState();

    set({
      ...fresh,
      organizations: freshOrgs,
      membersByOrg: freshMembers,
      vehiclesByOrg: freshSeeds.vehiclesByOrg,
      shipmentsByOrg: freshSeeds.shipmentsByOrg,
      settingsByOrg: {},
      activeOrganizationId: PRIMARY_ORGANIZATION_ID,
      selectedOrg: demoOrg.name,
      vehicles: getVehiclesByOrganization(freshSeeds.vehiclesByOrg, PRIMARY_ORGANIZATION_ID),
      shipments: getShipmentsByOrganization(freshSeeds.shipmentsByOrg, PRIMARY_ORGANIZATION_ID),
      settings: buildOrgSettings(demoOrg),
      userRole: "Admin",
      tableDensity: "comfortable",
      dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS,
      savedFilters: DEFAULT_SAVED_FILTERS,
      recentlyViewed: [],
      simulationRunning: true,
      simulationSpeed: 1,
      simulationTick: 0,
      simulatedTrafficActive: false,
      emergencyVehicleIds: [],
      persistenceStatus: {
        schemaVersion: 3,
        lastSavedIso: null,
        recoveredFromCorruption: false,
        notice: null,
        lastSaveError: null,
      },
    });
  },
}));
