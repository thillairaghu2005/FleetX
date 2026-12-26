import type {
  ApprovalRequest,
  AuditLogEntry,
  ComplianceDocument,
  CustomerComplaint,
  DispatchRecord,
  Driver,
  FastagTransaction,
  FleetNotification,
  FleetRoute,
  FleetSettings,
  FuelAnomaly,
  FuelTransaction,
  GeofenceEvent,
  GeofenceZone,
  HistoricalTripRecord,
  IncidentRecord,
  MaintenanceRecord,
  ProofOfDelivery,
  Shipment,
  TrackingEvent,
  Vehicle,
  VendorRecord,
  WarehouseHub,
  WebhookEndpoint,
} from "@/types/fleet";
import {
  generateApprovals,
  generateAuditLogs,
  generateComplaints,
  generateComplianceDocs,
  generateDispatches,
  generateFastagTransactions,
  generateFuelAnomalies,
  generateGeofenceEvents,
  generateGeofenceZones,
  generateHistoricalTrips,
  generateIncidents,
  generateProofsOfDelivery,
  generateVendors,
  generateWarehouses,
  generateWebhooks,
} from "./advanced";
import { generateDrivers } from "./drivers";
import { generateFuelTransactions } from "./fuel";
import { generateMaintenance } from "./maintenance";
import {
  generateNotifications,
  generateTrackingEvents,
} from "./notifications";
import { generateRoutes } from "./routes";
import { generateShipments } from "./shipments";
import { generateVehicles } from "./vehicles";

export interface FleetDataset {
  routes: FleetRoute[];
  drivers: Driver[];
  vehicles: Vehicle[];
  shipments: Shipment[];
  maintenance: MaintenanceRecord[];
  fuel: FuelTransaction[];
  notifications: FleetNotification[];
  trackingEvents: TrackingEvent[];
  dispatches: DispatchRecord[];
  proofsOfDelivery: ProofOfDelivery[];
  geofenceZones: GeofenceZone[];
  geofenceEvents: GeofenceEvent[];
  incidents: IncidentRecord[];
  fuelAnomalies: FuelAnomaly[];
  fastagTransactions: FastagTransaction[];
  warehouses: WarehouseHub[];
  complianceDocs: ComplianceDocument[];
  vendors: VendorRecord[];
  complaints: CustomerComplaint[];
  approvals: ApprovalRequest[];
  auditLogs: AuditLogEntry[];
  webhooks: WebhookEndpoint[];
  historicalTrips: HistoricalTripRecord[];
}

export const DEFAULT_SETTINGS: FleetSettings = {
  organizationName: "FleetX Logistics Pvt. Ltd.",
  organizationCode: "FX-IN-SOUTH",
  contactEmail: "ops@fleetx.in",
  supportPhone: "+91 44 4290 1840",
  headquarters: "Guindy Industrial Estate, Chennai, Tamil Nadu 600032",
  timezone: "Asia/Kolkata",
  currency: "INR",
  distanceUnit: "km",
  fuelUnit: "L",
  dateFormat: "dd MMM yyyy",
  emailAlerts: true,
  delayAlerts: true,
  maintenanceReminders: true,
  fuelAnomalyAlerts: true,
  lowFuelThresholdPct: 25,
  speedLimitKmh: 75,
  idleAlertMinutes: 30,
  defaultDieselPriceInr: 94.3,
  defaultPetrolPriceInr: 102.6,
  defaultCngPriceInr: 85.4,
  defaultEvPricePerKwhInr: 14.2,
  serviceIntervalKm: 20000,
  serviceIntervalDays: 90,
  compactTables: false,
  sidebarDefaultCollapsed: false,
};

export function createInitialDataset(): FleetDataset {
  const routes = generateRoutes();
  const drivers = generateDrivers();
  const vehicles = generateVehicles(routes, drivers);
  const shipments = generateShipments(routes, vehicles, drivers);
  const maintenance = generateMaintenance(vehicles);
  const fuel = generateFuelTransactions(vehicles, drivers);
  const rawNotifications = generateNotifications(shipments, maintenance, vehicles);
  const notifications: FleetNotification[] = rawNotifications.map((n, i) => ({
    ...n,
    severity:
      n.category === "maintenance"
        ? "High"
        : n.category === "shipment"
        ? "Critical"
        : n.category === "fuel"
        ? "Medium"
        : "Low",
    acknowledged: i > 4,
    resolved: i > 6,
  }));
  const trackingEvents = generateTrackingEvents(vehicles, drivers);
  const dispatches = generateDispatches(shipments, vehicles, drivers);
  const proofsOfDelivery = generateProofsOfDelivery(shipments);
  const geofenceZones = generateGeofenceZones();
  const geofenceEvents = generateGeofenceEvents(geofenceZones, vehicles);
  const incidents = generateIncidents(vehicles, drivers, shipments, routes);
  const fuelAnomalies = generateFuelAnomalies(fuel);
  const fastagTransactions = generateFastagTransactions(vehicles, routes);
  const warehouses = generateWarehouses(shipments);
  const complianceDocs = generateComplianceDocs(vehicles, drivers, shipments);
  const vendors = generateVendors();
  const complaints = generateComplaints(shipments);
  const approvals = generateApprovals(dispatches, maintenance);
  const auditLogs = generateAuditLogs();
  const webhooks = generateWebhooks();
  const historicalTrips = generateHistoricalTrips(vehicles, routes);

  return {
    routes,
    drivers,
    vehicles,
    shipments,
    maintenance,
    fuel,
    notifications,
    trackingEvents,
    dispatches,
    proofsOfDelivery,
    geofenceZones,
    geofenceEvents,
    incidents,
    fuelAnomalies,
    fastagTransactions,
    warehouses,
    complianceDocs,
    vendors,
    complaints,
    approvals,
    auditLogs,
    webhooks,
    historicalTrips,
  };
}

export interface FleetKpis {
  totalVehicles: number;
  activeVehicles: number;
  inTransitVehicles: number;
  idleVehicles: number;
  availableVehicles: number;
  maintenanceVehicles: number;
  offlineVehicles: number;
  totalDrivers: number;
  activeDrivers: number;
  totalShipments: number;
  deliveredShipments: number;
  inTransitShipments: number;
  delayedShipments: number;
  onTimeDeliveryRatePct: number;
  avgFuelEfficiencyKmPerL: number;
  fleetUtilizationPct: number;
  totalFuelSpendInr: number;
  totalMaintenanceSpendInr: number;
  overdueMaintenanceCount: number;
}

export function computeFleetKpis(
  data: Pick<
    FleetDataset,
    "vehicles" | "drivers" | "shipments" | "routes" | "maintenance" | "fuel"
  >
): FleetKpis {
  const totalVehicles = data.vehicles.length;
  const inTransitVehicles = data.vehicles.filter((v) => v.status === "In Transit").length;
  const idleVehicles = data.vehicles.filter((v) => v.status === "Idle").length;
  const availableVehicles = data.vehicles.filter((v) => v.status === "Available").length;
  const maintenanceVehicles = data.vehicles.filter((v) => v.status === "Maintenance").length;
  const offlineVehicles = data.vehicles.filter((v) => v.status === "Offline").length;
  const activeVehicles = inTransitVehicles + idleVehicles + availableVehicles;

  const totalDrivers = data.drivers.length;
  const activeDrivers = data.drivers.filter(
    (d) => d.status === "In Transit" || d.status === "On Duty" || d.status === "Available"
  ).length;

  const totalShipments = data.shipments.length;
  const delivered = data.shipments.filter((s) => s.status === "Delivered");
  const onTimeCount = delivered.filter((s) => s.onTime === true).length;
  const onTimeDeliveryRatePct =
    delivered.length > 0 ? (onTimeCount / delivered.length) * 100 : 0;

  const inTransitShipments = data.shipments.filter(
    (s) => s.status === "In Transit" || s.status === "Out for Delivery"
  ).length;
  const delayedShipments = data.shipments.filter((s) => s.status === "Delayed").length;

  const avgFuelEfficiencyKmPerL =
    totalVehicles > 0
      ? data.vehicles.reduce((sum, v) => sum + v.avgEfficiencyKmPerL, 0) /
        totalVehicles
      : 0;

  const fleetUtilizationPct =
    totalVehicles > 0
      ? ((inTransitVehicles + idleVehicles) / Math.max(1, totalVehicles - offlineVehicles)) *
        100
      : 0;

  const totalFuelSpendInr = data.fuel.reduce((sum, f) => sum + f.totalCostInr, 0);
  const totalMaintenanceSpendInr = data.maintenance.reduce(
    (sum, m) => sum + m.costInr,
    0
  );
  const overdueMaintenanceCount = data.maintenance.filter(
    (m) => m.status === "Overdue"
  ).length;

  return {
    totalVehicles,
    activeVehicles,
    inTransitVehicles,
    idleVehicles,
    availableVehicles,
    maintenanceVehicles,
    offlineVehicles,
    totalDrivers,
    activeDrivers,
    totalShipments,
    deliveredShipments: delivered.length,
    inTransitShipments,
    delayedShipments,
    onTimeDeliveryRatePct,
    avgFuelEfficiencyKmPerL,
    fleetUtilizationPct,
    totalFuelSpendInr,
    totalMaintenanceSpendInr,
    overdueMaintenanceCount,
  };
}
