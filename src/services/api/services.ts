import type {
  ComplianceDocument,
  DispatchRecord,
  Driver,
  FleetNotification,
  FleetRoute,
  FleetSettings,
  FuelTransaction,
  IncidentRecord,
  MaintenanceRecord,
  ProofOfDelivery,
  Shipment,
  Vehicle,
  WarehouseHub,
} from "@/types/fleet";
import type { PaginatedResponse } from "./api-client";

export interface PageQuery {
  page?: number;
  pageSize?: number;
  search?: string;
}

export interface VehicleServiceContract {
  list(query?: PageQuery): Promise<PaginatedResponse<Vehicle>>;
  getById(id: string): Promise<Vehicle | null>;
  create(payload: Omit<Vehicle, "id">): Promise<Vehicle>;
  update(id: string, patch: Partial<Vehicle>): Promise<Vehicle>;
  remove(id: string): Promise<void>;
}

export interface DriverServiceContract {
  list(query?: PageQuery): Promise<PaginatedResponse<Driver>>;
  getById(id: string): Promise<Driver | null>;
  create(payload: Omit<Driver, "id">): Promise<Driver>;
  update(id: string, patch: Partial<Driver>): Promise<Driver>;
  remove(id: string): Promise<void>;
}

export interface ShipmentServiceContract {
  list(query?: PageQuery): Promise<PaginatedResponse<Shipment>>;
  getById(id: string): Promise<Shipment | null>;
  create(payload: Omit<Shipment, "id" | "trackingNumber" | "timeline">): Promise<Shipment>;
  update(id: string, patch: Partial<Shipment>): Promise<Shipment>;
}

export interface RouteServiceContract {
  list(query?: PageQuery): Promise<PaginatedResponse<FleetRoute>>;
  getById(id: string): Promise<FleetRoute | null>;
  create(payload: Omit<FleetRoute, "id">): Promise<FleetRoute>;
  update(id: string, patch: Partial<FleetRoute>): Promise<FleetRoute>;
}

export interface DispatchServiceContract {
  list(): Promise<DispatchRecord[]>;
  create(input: { shipmentId: string; vehicleId: string; driverId: string; notes?: string }): Promise<DispatchRecord>;
  approve(id: string, approved: boolean): Promise<void>;
}

export interface FuelServiceContract {
  list(): Promise<FuelTransaction[]>;
  create(payload: Omit<FuelTransaction, "id">): Promise<FuelTransaction>;
}

export interface MaintenanceServiceContract {
  list(): Promise<MaintenanceRecord[]>;
  create(payload: Omit<MaintenanceRecord, "id">): Promise<MaintenanceRecord>;
  update(id: string, patch: Partial<MaintenanceRecord>): Promise<MaintenanceRecord>;
}

export interface FinancialServiceContract {
  getSummary(): Promise<{ totalRevenueInr: number; totalOperatingExpenseInr: number; marginPct: number }>;
}

export interface IncidentServiceContract {
  list(): Promise<IncidentRecord[]>;
  create(payload: Omit<IncidentRecord, "id" | "reportedAtIso" | "resolvedAtIso" | "auditLog">): Promise<IncidentRecord>;
}

export interface ComplianceServiceContract {
  list(): Promise<ComplianceDocument[]>;
  verify(id: string): Promise<void>;
}

export interface PodServiceContract {
  list(): Promise<ProofOfDelivery[]>;
  capture(payload: Omit<ProofOfDelivery, "id">): Promise<ProofOfDelivery>;
}

export interface WarehouseServiceContract {
  list(): Promise<WarehouseHub[]>;
}

export interface NotificationServiceContract {
  list(): Promise<FleetNotification[]>;
  acknowledge(id: string): Promise<void>;
}

export interface OrganizationServiceContract {
  getSettings(): Promise<FleetSettings>;
  updateSettings(patch: Partial<FleetSettings>): Promise<FleetSettings>;
}

export interface UserServiceContract {
  getCurrentUser(): Promise<{ id: string; name: string; role: string }>;
}

export interface FleetDataProvider {
  readonly mode: "demo" | "api";
  vehicles: VehicleServiceContract;
  drivers: DriverServiceContract;
  shipments: ShipmentServiceContract;
  routes: RouteServiceContract;
  dispatches: DispatchServiceContract;
  fuel: FuelServiceContract;
  maintenance: MaintenanceServiceContract;
  financials: FinancialServiceContract;
  incidents: IncidentServiceContract;
  compliance: ComplianceServiceContract;
  pods: PodServiceContract;
  warehouses: WarehouseServiceContract;
  notifications: NotificationServiceContract;
  organization: OrganizationServiceContract;
  users: UserServiceContract;
}
