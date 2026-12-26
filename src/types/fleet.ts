export type VehicleType =
  | "Truck"
  | "Light Commercial"
  | "Van"
  | "Delivery"
  | "Heavy";

export type FuelType = "Diesel" | "Petrol" | "CNG" | "Electric";

export type VehicleStatus =
  | "In Transit"
  | "Idle"
  | "Available"
  | "Maintenance"
  | "Offline";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Vehicle {
  id: string;
  organizationId?: string;
  vehicleNumber?: string;
  registrationNumber: string;
  type: VehicleType;
  manufacturer: string;
  model: string;
  year: number;
  fuelType: FuelType;
  capacityKg: number;
  capacityUnit?: "kg" | "tons";
  assignedDriverId: string | null;
  currentRouteId: string | null;
  currentShipmentId: string | null;
  currentLocationName: string;
  coordinates: LatLng;
  heading: number;
  speedKmh: number;
  routeProgress: number; // 0..1
  status: VehicleStatus;
  fuelLevelPct: number;
  mileageKm: number;
  avgEfficiencyKmPerL: number;
  lastServiceDate: string;
  nextServiceDate: string;
  etaIso: string | null;
  lastUpdatedIso: string;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
  archivedAt?: string | null;
}

export type DriverStatus =
  | "On Duty"
  | "In Transit"
  | "Available"
  | "Off Duty"
  | "On Leave";

export type DriverType = "Long Haul" | "Regional" | "Last Mile" | "Dedicated";

export interface Driver {
  id: string;
  name: string;
  initials: string;
  phone: string;
  email: string;
  licenseNumber: string;
  licenseExpiryDate: string;
  driverType: DriverType;
  assignedVehicleId: string | null;
  baseCity: string;
  experienceYears: number;
  totalTrips: number;
  completedDeliveries: number;
  failedDeliveries: number;
  rating: number;
  status: DriverStatus;
  joinedDate: string;
}

export type ShipmentStatus =
  | "Pending"
  | "Confirmed"
  | "Picked Up"
  | "In Transit"
  | "Out for Delivery"
  | "Delivered"
  | "Delayed"
  | "Cancelled";

export type ShipmentType =
  | "General Freight"
  | "Cold Chain"
  | "Express Parcel"
  | "Industrial Parts"
  | "FMCG Retail"
  | "Pharmaceuticals"
  | "Electronics";

export type ShipmentPriority = "Standard" | "Express" | "Priority";

export interface ShipmentTimelineEvent {
  id: string;
  previousStatus?: ShipmentStatus;
  status: ShipmentStatus;
  location: string;
  timestampIso: string;
  actor?: string;
  note: string;
}

export interface Shipment {
  id: string;
  organizationId?: string;
  shipmentNumber?: string;
  trackingNumber: string;
  origin: string;
  destination: string;
  customerName: string;
  customerContact: string;
  assignedVehicleId: string | null;
  assignedDriverId: string | null;
  routeId: string;
  weightKg: number;
  type: ShipmentType;
  priority?: ShipmentPriority;
  valueInr: number;
  createdDate: string;
  expectedDeliveryDate: string;
  actualDeliveryDate: string | null;
  status: ShipmentStatus;
  onTime: boolean | null;
  deliveryNotes?: string;
  timeline: ShipmentTimelineEvent[];
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
  archivedAt?: string | null;
}

export type RouteStatus = "Active" | "Scheduled" | "Delayed" | "Completed";

export interface RouteStop {
  name: string;
  coordinates: LatLng;
  distanceFromStartKm: number;
  etaOffsetMinutes: number;
}

export interface FleetRoute {
  id: string;
  name: string;
  code: string;
  origin: string;
  destination: string;
  stops: RouteStop[];
  waypoints: LatLng[];
  totalDistanceKm: number;
  actualDistanceKm: number;
  estimatedDurationMin: number;
  assignedVehicleIds: string[];
  assignedDriverIds: string[];
  shipmentCount: number;
  onTimeRatePct: number;
  status: RouteStatus;
}

export type MaintenanceType =
  | "Preventive Maintenance"
  | "Corrective Maintenance"
  | "Engine Service"
  | "Brake Inspection"
  | "Tyre Replacement"
  | "Oil Change"
  | "Battery Replacement"
  | "General Inspection";

export type MaintenancePriority = "Low" | "Medium" | "High" | "Critical";

export type MaintenanceStatus =
  | "Scheduled"
  | "In Progress"
  | "Completed"
  | "Overdue";

export interface MaintenanceRecord {
  id: string;
  vehicleId: string;
  type: MaintenanceType;
  description: string;
  priority: MaintenancePriority;
  serviceProvider: string;
  scheduledDate: string;
  completionDate: string | null;
  costInr: number;
  status: MaintenanceStatus;
  odometerKm: number;
}

export interface FuelTransaction {
  id: string;
  vehicleId: string;
  registrationNumber: string;
  driverId: string | null;
  driverName: string;
  fuelType: FuelType;
  station: string;
  quantityLitres: number;
  pricePerLitreInr: number;
  totalCostInr: number;
  odometerKm: number;
  transactionDate: string;
}

export type NotificationCategory =
  | "shipment"
  | "maintenance"
  | "vehicle"
  | "fuel"
  | "compliance"
  | "incident"
  | "geofence"
  | "system";

export type NotificationSeverity = "Low" | "Medium" | "High" | "Critical";

export interface FleetNotification {
  id: string;
  category: NotificationCategory;
  severity?: NotificationSeverity;
  title: string;
  description: string;
  timestampIso: string;
  read: boolean;
  acknowledged?: boolean;
  resolved?: boolean;
  href: string;
}

export interface TrackingEvent {
  id: string;
  vehicleId: string;
  registrationNumber: string;
  driverName: string;
  event: string;
  location: string;
  timestampIso: string;
}

export interface FleetSettings {
  organizationName: string;
  organizationCode: string;
  contactEmail: string;
  supportPhone: string;
  headquarters: string;
  timezone: string;
  currency: string;
  distanceUnit: "km" | "mi";
  fuelUnit: "L" | "gal";
  dateFormat: "dd MMM yyyy" | "yyyy-MM-dd" | "dd/MM/yyyy";
  emailAlerts: boolean;
  delayAlerts: boolean;
  maintenanceReminders: boolean;
  fuelAnomalyAlerts: boolean;
  lowFuelThresholdPct: number;
  speedLimitKmh: number;
  idleAlertMinutes: number;
  defaultDieselPriceInr: number;
  defaultPetrolPriceInr: number;
  defaultCngPriceInr: number;
  defaultEvPricePerKwhInr: number;
  serviceIntervalKm: number;
  serviceIntervalDays: number;
  compactTables: boolean;
  sidebarDefaultCollapsed: boolean;
  activeBranch?: string;
}

// ============================================================
// Advanced Enterprise & Control Tower Types
// ============================================================

export type EnterpriseRole =
  | "Super Administrator"
  | "Organization Administrator"
  | "Fleet Manager"
  | "Dispatcher"
  | "Driver"
  | "Maintenance Manager"
  | "Finance Manager"
  | "Customer"
  | "Read-only Auditor";

export type UserRole =
  | "Admin"
  | EnterpriseRole;

export type OrganizationStatus = "Active" | "Archived";

export interface Organization {
  id: string;
  name: string;
  slug: string;
  description: string;
  industry: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  city: string;
  state: string;
  country: string;
  logo: string;
  status: OrganizationStatus;
  createdAt: string;
  updatedAt: string;
  driverCountHint?: number;
}

export type MembershipStatus = "Active" | "Inactive";

export interface OrganizationMember {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  role: EnterpriseRole;
  membershipStatus: MembershipStatus;
  joinedAt: string;
}

export type DispatchStatus =
  | "Pending Approval"
  | "Approved"
  | "Dispatched"
  | "Rejected";

export interface DispatchRecord {
  id: string;
  shipmentId: string;
  vehicleId: string;
  driverId: string;
  routeId: string;
  status: DispatchStatus;
  assignedBy: string;
  approvedBy: string | null;
  createdAtIso: string;
  dispatchedAtIso: string | null;
  notes: string;
}

export interface ProofOfDelivery {
  id: string;
  shipmentId: string;
  receiverName: string;
  receiverPhone: string;
  signatureDataUrl: string;
  photoDataUrl: string | null;
  photoLabel: string;
  timestampIso: string;
  coordinates: LatLng;
  locationName: string;
  remarks: string;
  isSimulated: boolean;
}

export type GeofenceZoneType =
  | "Warehouse"
  | "Delivery Hub"
  | "Restricted Zone"
  | "Toll Plaza";

export interface GeofenceZone {
  id: string;
  name: string;
  zoneType: GeofenceZoneType;
  city: string;
  center: LatLng;
  radiusKm: number;
  active: boolean;
  alertOnEntry: boolean;
  alertOnExit: boolean;
}

export type GeofenceEventType =
  | "Entered"
  | "Exited"
  | "Route Deviation"
  | "Extended Stop";

export interface GeofenceEvent {
  id: string;
  zoneId: string;
  zoneName: string;
  vehicleId: string;
  registrationNumber: string;
  eventType: GeofenceEventType;
  dwellMinutes: number;
  timestampIso: string;
}

export type IncidentCategory =
  | "Vehicle Breakdown"
  | "Accident"
  | "Delivery Failure"
  | "Driver Complaint"
  | "Route Disruption";

export type IncidentSeverity = "Low" | "Medium" | "High" | "Critical";

export type IncidentStatus = "Open" | "Investigating" | "Mitigated" | "Resolved";

export interface IncidentAuditEntry {
  id: string;
  timestampIso: string;
  actor: string;
  action: string;
}

export interface IncidentRecord {
  id: string;
  title: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  status: IncidentStatus;
  vehicleId: string | null;
  driverId: string | null;
  shipmentId: string | null;
  routeId: string | null;
  location: string;
  assignedTo: string;
  description: string;
  reportedAtIso: string;
  resolvedAtIso: string | null;
  auditLog: IncidentAuditEntry[];
}

export interface VehicleHealthPrediction {
  vehicleId: string;
  registrationNumber: string;
  model: string;
  engineHealth: number;
  batteryHealth: number;
  tyreHealth: number;
  oilHealth: number;
  overallHealth: number;
  riskScore: number; // 0..100 (higher = higher risk)
  riskLevel: "Low" | "Moderate" | "High" | "Critical";
  predictedService: MaintenanceType;
  estimatedCostInr: number;
  dueInDays: number;
  factors: string[];
}

export interface DriverTelemetryEvent {
  id: string;
  type: "Harsh Braking" | "Rapid Acceleration" | "Excessive Idling" | "Speeding";
  location: string;
  valueLabel: string;
  timestampIso: string;
}

export interface DriverBehaviourProfile {
  driverId: string;
  harshBrakingCount: number;
  rapidAccelCount: number;
  excessiveIdlingMin: number;
  speedingCount: number;
  consistencyScore: number;
  safetyScore: number;
  events: DriverTelemetryEvent[];
}

export type FuelAnomalyStatus =
  | "Flagged"
  | "Under Review"
  | "Cleared"
  | "Confirmed Theft";

export interface FuelAnomaly {
  id: string;
  transactionId: string;
  vehicleId: string;
  registrationNumber: string;
  driverName: string;
  anomalyType:
    | "Excessive Refill Volume"
    | "Odometer Mismatch"
    | "Off-Corridor Station"
    | "Cost Spike";
  expectedLitres: number;
  recordedLitres: number;
  variancePct: number;
  explanation: string;
  status: FuelAnomalyStatus;
  detectedAtIso: string;
}

export interface FastagTransaction {
  id: string;
  vehicleId: string;
  registrationNumber: string;
  routeId: string;
  plazaName: string;
  amountInr: number;
  timestampIso: string;
  reconciled: boolean;
}

export interface WarehouseHub {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  coordinates: LatLng;
  capacityUnits: number;
  occupiedUnits: number;
  receivingQueue: number;
  dispatchQueue: number;
  avgWaitMin: number;
  activeShipments: number;
  status: "Operational" | "Near Capacity" | "Maintenance";
}

export type ComplianceDocType =
  | "Vehicle Registration (RC)"
  | "Comprehensive Insurance"
  | "Fitness Certificate"
  | "PUC Certificate"
  | "National Permit"
  | "State Permit"
  | "Driving Licence"
  | "E-Way Bill";

export type ComplianceVerificationStatus =
  | "Verified"
  | "Expiring Soon"
  | "Expired"
  | "Pending Review";

export interface ComplianceDocument {
  id: string;
  entityType: "Vehicle" | "Driver" | "Shipment";
  entityId: string;
  entityLabel: string;
  docType: ComplianceDocType;
  documentNumber: string;
  issuedDate: string;
  expiryDate: string;
  verificationStatus: ComplianceVerificationStatus;
  daysRemaining: number;
}

export interface VendorRecord {
  id: string;
  name: string;
  category:
    | "Transport Partner"
    | "Service Workshop"
    | "Fuel & Toll"
    | "Cold Chain Partner";
  city: string;
  gstin: string;
  contactPerson: string;
  phone: string;
  slaScore: number;
  monthlySpendInr: number;
  activeContracts: number;
  status: "Active" | "On Hold" | "Under Review";
}

export interface CustomerComplaint {
  id: string;
  shipmentId: string;
  customerName: string;
  issueType: "Delivery Delay" | "Damaged Cargo" | "Missing POD" | "Billing Query";
  description: string;
  status: "Open" | "Under Review" | "Resolved";
  createdAtIso: string;
}

export interface AuditLogEntry {
  id: string;
  timestampIso: string;
  actor: string;
  role: UserRole;
  module: string;
  action: string;
  target: string;
}

export interface ApprovalRequest {
  id: string;
  kind: "Dispatch" | "Maintenance" | "Fuel Expense" | "Vendor Payout";
  referenceId: string;
  title: string;
  amountInr: number | null;
  requestedBy: string;
  requestedAtIso: string;
  status: "Pending" | "Approved" | "Rejected";
}

export interface WebhookEndpoint {
  id: string;
  name: string;
  url: string;
  events: string[];
  active: boolean;
  lastDeliveryIso: string;
  successRatePct: number;
}

export interface SavedFilterPreset {
  id: string;
  module: string;
  name: string;
  search: string;
  filters: Record<string, string>;
}

export interface DashboardWidgetConfig {
  id: string;
  label: string;
  visible: boolean;
  span: 1 | 2;
}

export interface HistoricalTripWaypoint {
  progress: number;
  coordinates: LatLng;
  speedKmh: number;
  timestampIso: string;
  note?: string;
}

export interface HistoricalTripRecord {
  id: string;
  vehicleId: string;
  routeId: string;
  dateStr: string;
  startLocation: string;
  endLocation: string;
  distanceKm: number;
  durationMin: number;
  stopsCount: number;
  deviationsCount: number;
  points: HistoricalTripWaypoint[];
}
