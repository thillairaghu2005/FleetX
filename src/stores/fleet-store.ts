"use client";

import { create } from "zustand";
import {
  createInitialDataset,
  DEFAULT_SETTINGS,
  type FleetDataset,
} from "@/data";
import { sampleAlongWaypoints } from "@/data/geo";
import type {
  ComplianceDocument,
  CustomerComplaint,
  DashboardWidgetConfig,
  DispatchRecord,
  Driver,
  FleetNotification,
  FleetRoute,
  FleetSettings,
  FuelAnomalyStatus,
  FuelTransaction,
  GeofenceZone,
  IncidentRecord,
  IncidentStatus,
  MaintenanceRecord,
  ProofOfDelivery,
  SavedFilterPreset,
  Shipment,
  ShipmentStatus,
  UserRole,
  Vehicle,
  VehicleStatus,
  VendorRecord,
} from "@/types/fleet";

const STORAGE_KEY = "fleetx-state-v2";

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

interface PersistedPrefs {
  settings?: FleetSettings;
  userRole?: UserRole;
  dashboardWidgets?: DashboardWidgetConfig[];
  savedFilters?: SavedFilterPreset[];
  recentlyViewed?: RecentItem[];
  tableDensity?: "comfortable" | "compact";
}

interface FleetStore extends FleetDataset {
  settings: FleetSettings;
  simulationRunning: boolean;
  simulationSpeed: 1 | 2 | 4;
  simulationTick: number;
  selectedOrg: string;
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

  setSelectedOrg: (org: string) => void;
  setDateRangeDays: (days: 7 | 30 | 90 | 180) => void;
  hydrateFromStorage: () => void;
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

  // Vehicle CRUD + Bulk
  addVehicle: (v: Omit<Vehicle, "id">) => Vehicle;
  updateVehicle: (id: string, patch: Partial<Vehicle>) => void;
  deleteVehicle: (id: string) => void;
  bulkUpdateVehicleStatus: (ids: string[], status: VehicleStatus) => void;
  importVehiclesBatch: (items: Array<Omit<Vehicle, "id">>) => number;

  // Driver CRUD + Import
  addDriver: (d: Omit<Driver, "id">) => Driver;
  updateDriver: (id: string, patch: Partial<Driver>) => void;
  deleteDriver: (id: string) => void;
  assignVehicleToDriver: (driverId: string, vehicleId: string | null) => void;
  importDriversBatch: (items: Array<Omit<Driver, "id">>) => number;

  // Shipment CRUD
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

function persistPrefs(patch: PersistedPrefs) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: PersistedPrefs = raw ? JSON.parse(raw) : {};
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...parsed, ...patch }));
  } catch {
    // Ignore storage errors
  }
}

export const useFleetStore = create<FleetStore>((set, get) => ({
  ...baseDataset,
  settings: DEFAULT_SETTINGS,
  simulationRunning: true,
  simulationSpeed: 1,
  simulationTick: 0,
  selectedOrg: "South India Operations",
  dateRangeDays: 30,
  hydrated: false,

  userRole: "Admin",
  tableDensity: "comfortable",
  dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS,
  savedFilters: [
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
  ],
  recentlyViewed: [],
  copilotOpen: false,
  simulatedTrafficActive: false,
  emergencyVehicleIds: [],

  setSelectedOrg: (org) => set({ selectedOrg: org }),
  setDateRangeDays: (days) => set({ dateRangeDays: days }),

  hydrateFromStorage: () => {
    if (typeof window === "undefined" || get().hydrated) return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedPrefs;
        set((state) => ({
          settings: parsed.settings ? { ...DEFAULT_SETTINGS, ...parsed.settings } : state.settings,
          userRole: parsed.userRole ?? state.userRole,
          dashboardWidgets: parsed.dashboardWidgets ?? state.dashboardWidgets,
          savedFilters: parsed.savedFilters ?? state.savedFilters,
          recentlyViewed: parsed.recentlyViewed ?? state.recentlyViewed,
          tableDensity: parsed.tableDensity ?? state.tableDensity,
          hydrated: true,
        }));
        return;
      }
    } catch {
      // Ignore corrupt storage
    }
    set({ hydrated: true });
  },

  setUserRole: (role) => {
    persistPrefs({ userRole: role });
    set({ userRole: role });
    get().appendAuditLog("Access Control", `Switched active view role to ${role}`, role);
  },

  setTableDensity: (density) => {
    persistPrefs({ tableDensity: density });
    set({ tableDensity: density });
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
    persistPrefs({ recentlyViewed: next });
    set({ recentlyViewed: next });
  },

  addSavedFilter: (preset) => {
    const item: SavedFilterPreset = { ...preset, id: `FLT-${Date.now()}` };
    const next = [item, ...get().savedFilters];
    persistPrefs({ savedFilters: next });
    set({ savedFilters: next });
  },

  deleteSavedFilter: (id) => {
    const next = get().savedFilters.filter((f) => f.id !== id);
    persistPrefs({ savedFilters: next });
    set({ savedFilters: next });
  },

  updateDashboardWidgets: (widgets) => {
    persistPrefs({ dashboardWidgets: widgets });
    set({ dashboardWidgets: widgets });
  },

  resetDashboardWidgets: () => {
    persistPrefs({ dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS });
    set({ dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS });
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
    const fresh = createInitialDataset();
    set((state) => ({
      vehicles: state.vehicles.map((v) => {
        const orig = fresh.vehicles.find((fv) => fv.id === v.id);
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

  addVehicle: (input) => {
    const nextNum = get().vehicles.length + 1;
    const id = `VH-${String(nextNum).padStart(3, "0")}`;
    const vehicle: Vehicle = { ...input, id };
    set((s) => ({ vehicles: [vehicle, ...s.vehicles] }));
    get().appendAuditLog("Vehicles", `Registered vehicle ${vehicle.registrationNumber}`, id);
    return vehicle;
  },

  updateVehicle: (id, patch) => {
    set((s) => ({
      vehicles: s.vehicles.map((v) =>
        v.id === id ? { ...v, ...patch, lastUpdatedIso: new Date().toISOString() } : v
      ),
    }));
    get().appendAuditLog("Vehicles", "Updated vehicle profile", id);
  },

  deleteVehicle: (id) => {
    set((s) => ({
      vehicles: s.vehicles.filter((v) => v.id !== id),
      drivers: s.drivers.map((d) =>
        d.assignedVehicleId === id ? { ...d, assignedVehicleId: null } : d
      ),
    }));
    get().appendAuditLog("Vehicles", "Removed vehicle", id);
  },

  bulkUpdateVehicleStatus: (ids, status) => {
    const idSet = new Set(ids);
    set((s) => ({
      vehicles: s.vehicles.map((v) => (idSet.has(v.id) ? { ...v, status } : v)),
    }));
    get().appendAuditLog("Vehicles", `Bulk updated ${ids.length} vehicles to ${status}`, `${ids.length} units`);
  },

  importVehiclesBatch: (items) => {
    const existingCount = get().vehicles.length;
    const created: Vehicle[] = items.map((item, idx) => ({
      ...item,
      id: `VH-${String(existingCount + idx + 1).padStart(3, "0")}`,
    }));
    set((s) => ({ vehicles: [...created, ...s.vehicles] }));
    get().appendAuditLog("Vehicles", `CSV imported ${created.length} vehicles`, "Bulk Import");
    return created.length;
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

  assignVehicleToDriver: (driverId, vehicleId) =>
    set((s) => ({
      drivers: s.drivers.map((d) => {
        if (d.id === driverId) return { ...d, assignedVehicleId: vehicleId };
        if (vehicleId && d.assignedVehicleId === vehicleId)
          return { ...d, assignedVehicleId: null };
        return d;
      }),
      vehicles: s.vehicles.map((v) => {
        if (vehicleId && v.id === vehicleId)
          return { ...v, assignedDriverId: driverId };
        if (v.assignedDriverId === driverId && v.id !== vehicleId)
          return { ...v, assignedDriverId: null };
        return v;
      }),
    })),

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

  addShipment: (input) => {
    const nextIdx = 1001 + get().shipments.length;
    const id = `SHP-${nextIdx}`;
    const trackingNumber = `FX${2026000000 + nextIdx}`;
    const shipment: Shipment = {
      ...input,
      id,
      trackingNumber,
      timeline: [
        {
          id: `${id}-EV1`,
          status: input.status,
          location: `${input.origin} Dispatch Hub`,
          timestampIso: new Date().toISOString(),
          note: "Shipment order created.",
        },
      ],
    };
    set((s) => ({
      shipments: [shipment, ...s.shipments],
      routes: s.routes.map((r) =>
        r.id === input.routeId ? { ...r, shipmentCount: r.shipmentCount + 1 } : r
      ),
    }));
    get().appendAuditLog("Shipments", `Created shipment ${id}`, id);
    return shipment;
  },

  updateShipment: (id, patch) =>
    set((s) => ({
      shipments: s.shipments.map((sh) => (sh.id === id ? { ...sh, ...patch } : sh)),
    })),

  advanceShipmentStatus: (id, nextStatus, note) => {
    set((s) => ({
      shipments: s.shipments.map((sh) => {
        if (sh.id !== id) return sh;
        const nowIso = new Date().toISOString();
        const isDelivered = nextStatus === "Delivered";
        return {
          ...sh,
          status: nextStatus,
          actualDeliveryDate: isDelivered ? nowIso : sh.actualDeliveryDate,
          onTime: isDelivered ? true : nextStatus === "Delayed" ? false : sh.onTime,
          timeline: [
            ...sh.timeline,
            {
              id: `${sh.id}-EV${sh.timeline.length + 1}`,
              status: nextStatus,
              location: isDelivered ? sh.destination : sh.origin,
              timestampIso: nowIso,
              note: note ?? `Status updated to ${nextStatus}.`,
            },
          ],
        };
      }),
    }));
    get().appendAuditLog("Shipments", `Transitioned shipment to ${nextStatus}`, id);
  },

  cancelShipment: (id) => {
    get().advanceShipmentStatus(id, "Cancelled", "Shipment cancelled by operator.");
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
    const sh = get().shipments.find((s) => s.id === shipmentId);
    const id = `DSP-${201 + get().dispatches.length}`;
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
    set((s) => ({
      dispatches: [record, ...s.dispatches],
      shipments: s.shipments.map((item) =>
        item.id === shipmentId
          ? {
              ...item,
              assignedVehicleId: vehicleId,
              assignedDriverId: driverId,
              status: autoApprove ? "Picked Up" : "Confirmed",
            }
          : item
      ),
    }));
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
    get().advanceShipmentStatus(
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
    const next = { ...get().settings, ...patch };
    persistPrefs({ settings: next });
    set({ settings: next });
    get().appendAuditLog("Settings", "Saved system preferences", "Organization Config");
  },

  resetDemoData: () => {
    const fresh = createInitialDataset();
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    set({
      ...fresh,
      settings: DEFAULT_SETTINGS,
      userRole: "Admin",
      tableDensity: "comfortable",
      dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS,
      recentlyViewed: [],
      simulationRunning: true,
      simulationSpeed: 1,
      simulationTick: 0,
      simulatedTrafficActive: false,
      emergencyVehicleIds: [],
    });
  },
}));
