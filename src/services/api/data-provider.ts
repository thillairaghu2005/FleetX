import { isDemoMode } from "@/lib/env";
import { useFleetStore } from "@/stores/fleet-store";
import { computeFinancialIntelligence } from "@/data/intelligence";
import { fleetApiClient, type PaginatedResponse } from "./api-client";
import type { FleetDataProvider, PageQuery } from "./services";
import type {
  Driver,
  FleetRoute,
  Shipment,
  Vehicle,
} from "@/types/fleet";

function paginateLocal<T>(items: T[], q?: PageQuery): PaginatedResponse<T> {
  const page = Math.max(1, q?.page ?? 1);
  const pageSize = Math.max(1, q?.pageSize ?? 25);
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total: items.length,
    page,
    pageSize,
  };
}

export const demoDataProvider: FleetDataProvider = {
  mode: "demo",
  vehicles: {
    async list(q) {
      return paginateLocal(useFleetStore.getState().vehicles, q);
    },
    async getById(id) {
      return useFleetStore.getState().vehicles.find((v) => v.id === id) ?? null;
    },
    async create(payload) {
      return useFleetStore.getState().addVehicle(payload);
    },
    async update(id, patch) {
      useFleetStore.getState().updateVehicle(id, patch);
      return useFleetStore.getState().vehicles.find((v) => v.id === id)!;
    },
    async remove(id) {
      useFleetStore.getState().deleteVehicle(id);
    },
  },
  drivers: {
    async list(q) {
      return paginateLocal(useFleetStore.getState().drivers, q);
    },
    async getById(id) {
      return useFleetStore.getState().drivers.find((d) => d.id === id) ?? null;
    },
    async create(payload) {
      return useFleetStore.getState().addDriver(payload);
    },
    async update(id, patch) {
      useFleetStore.getState().updateDriver(id, patch);
      return useFleetStore.getState().drivers.find((d) => d.id === id)!;
    },
    async remove(id) {
      useFleetStore.getState().deleteDriver(id);
    },
  },
  shipments: {
    async list(q) {
      return paginateLocal(useFleetStore.getState().shipments, q);
    },
    async getById(id) {
      return useFleetStore.getState().shipments.find((s) => s.id === id) ?? null;
    },
    async create(payload) {
      return useFleetStore.getState().addShipment(payload);
    },
    async update(id, patch) {
      useFleetStore.getState().updateShipment(id, patch);
      return useFleetStore.getState().shipments.find((s) => s.id === id)!;
    },
  },
  routes: {
    async list(q) {
      return paginateLocal(useFleetStore.getState().routes, q);
    },
    async getById(id) {
      return useFleetStore.getState().routes.find((r) => r.id === id) ?? null;
    },
    async create(payload) {
      return useFleetStore.getState().addRoute(payload);
    },
    async update(id, patch) {
      useFleetStore.getState().updateRoute(id, patch);
      return useFleetStore.getState().routes.find((r) => r.id === id)!;
    },
  },
  dispatches: {
    async list() {
      return useFleetStore.getState().dispatches;
    },
    async create(input) {
      return useFleetStore.getState().createDispatch(input);
    },
    async approve(id, approved) {
      useFleetStore.getState().approveDispatch(id, approved);
    },
  },
  fuel: {
    async list() {
      return useFleetStore.getState().fuel;
    },
    async create(payload) {
      return useFleetStore.getState().addFuel(payload);
    },
  },
  maintenance: {
    async list() {
      return useFleetStore.getState().maintenance;
    },
    async create(payload) {
      return useFleetStore.getState().addMaintenance(payload);
    },
    async update(id, patch) {
      useFleetStore.getState().updateMaintenance(id, patch);
      return useFleetStore.getState().maintenance.find((m) => m.id === id)!;
    },
  },
  financials: {
    async getSummary() {
      const s = useFleetStore.getState();
      const fin = computeFinancialIntelligence(
        s.vehicles,
        s.shipments,
        s.fuel,
        s.maintenance,
        s.fastagTransactions
      );
      return {
        totalRevenueInr: fin.totalRevenueInr,
        totalOperatingExpenseInr: fin.totalOperatingExpenseInr,
        marginPct: fin.marginPct,
      };
    },
  },
  incidents: {
    async list() {
      return useFleetStore.getState().incidents;
    },
    async create(payload) {
      return useFleetStore.getState().addIncident(payload);
    },
  },
  compliance: {
    async list() {
      return useFleetStore.getState().complianceDocs;
    },
    async verify(id) {
      useFleetStore.getState().verifyComplianceDoc(id);
    },
  },
  pods: {
    async list() {
      return useFleetStore.getState().proofsOfDelivery;
    },
    async capture(payload) {
      return useFleetStore.getState().capturePod(payload);
    },
  },
  warehouses: {
    async list() {
      return useFleetStore.getState().warehouses;
    },
  },
  notifications: {
    async list() {
      return useFleetStore.getState().notifications;
    },
    async acknowledge(id) {
      useFleetStore.getState().acknowledgeNotification(id);
    },
  },
  organization: {
    async getSettings() {
      return useFleetStore.getState().settings;
    },
    async updateSettings(patch) {
      useFleetStore.getState().updateSettings(patch);
      return useFleetStore.getState().settings;
    },
  },
  users: {
    async getCurrentUser() {
      return { id: "USR-001", name: "Raghav Venkat", role: useFleetStore.getState().userRole };
    },
  },
};

// Production API provider contract wired to FleetApiClient
export const apiDataProvider: FleetDataProvider = {
  ...demoDataProvider,
  mode: "api",
  vehicles: {
    list: (q) => fleetApiClient.request<PaginatedResponse<Vehicle>>(`/api/v1/vehicles?page=${q?.page ?? 1}&pageSize=${q?.pageSize ?? 25}`),
    getById: (id) => fleetApiClient.request<Vehicle | null>(`/api/v1/vehicles/${id}`),
    create: (payload) => fleetApiClient.request<Vehicle>("/api/v1/vehicles", { method: "POST", body: payload }),
    update: (id, patch) => fleetApiClient.request<Vehicle>(`/api/v1/vehicles/${id}`, { method: "PATCH", body: patch }),
    remove: (id) => fleetApiClient.request<void>(`/api/v1/vehicles/${id}`, { method: "DELETE" }),
  },
  drivers: {
    list: (q) => fleetApiClient.request<PaginatedResponse<Driver>>(`/api/v1/drivers?page=${q?.page ?? 1}`),
    getById: (id) => fleetApiClient.request<Driver | null>(`/api/v1/drivers/${id}`),
    create: (payload) => fleetApiClient.request<Driver>("/api/v1/drivers", { method: "POST", body: payload }),
    update: (id, patch) => fleetApiClient.request<Driver>(`/api/v1/drivers/${id}`, { method: "PATCH", body: patch }),
    remove: (id) => fleetApiClient.request<void>(`/api/v1/drivers/${id}`, { method: "DELETE" }),
  },
  shipments: {
    list: (q) => fleetApiClient.request<PaginatedResponse<Shipment>>(`/api/v1/shipments?page=${q?.page ?? 1}`),
    getById: (id) => fleetApiClient.request<Shipment | null>(`/api/v1/shipments/${id}`),
    create: (payload) => fleetApiClient.request<Shipment>("/api/v1/shipments", { method: "POST", body: payload }),
    update: (id, patch) => fleetApiClient.request<Shipment>(`/api/v1/shipments/${id}`, { method: "PATCH", body: patch }),
  },
  routes: {
    list: (q) => fleetApiClient.request<PaginatedResponse<FleetRoute>>(`/api/v1/routes?page=${q?.page ?? 1}`),
    getById: (id) => fleetApiClient.request<FleetRoute | null>(`/api/v1/routes/${id}`),
    create: (payload) => fleetApiClient.request<FleetRoute>("/api/v1/routes", { method: "POST", body: payload }),
    update: (id, patch) => fleetApiClient.request<FleetRoute>(`/api/v1/routes/${id}`, { method: "PATCH", body: patch }),
  },
};

export function getDataProvider(): FleetDataProvider {
  return isDemoMode() ? demoDataProvider : apiDataProvider;
}
