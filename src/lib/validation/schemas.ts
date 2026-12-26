import { z } from "zod";

const indianPhoneRegex = /^(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/;
const vehicleRegRegex = /^[A-Z]{2}-\d{2}-[A-Z]{1,2}-\d{3,4}$/;
const gstinRegex = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export const latLngSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const vehicleSchema = z.object({
  id: z.string().min(3).max(24).optional(),
  registrationNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(vehicleRegRegex, "Use format XX-00-XX-0000 (e.g. TN-01-AB-1234)"),
  type: z.enum(["Truck", "Light Commercial", "Van", "Delivery", "Heavy"]),
  manufacturer: z.string().trim().min(2).max(60),
  model: z.string().trim().min(1).max(60),
  year: z.number().int().min(2005).max(2028),
  fuelType: z.enum(["Diesel", "Petrol", "CNG", "Electric"]),
  capacityKg: z.number().min(200).max(60000),
  assignedDriverId: z.string().nullable(),
  currentRouteId: z.string().nullable(),
  currentShipmentId: z.string().nullable(),
  currentLocationName: z.string().trim().min(2).max(120),
  coordinates: latLngSchema,
  heading: z.number().min(0).max(360),
  speedKmh: z.number().min(0).max(140),
  routeProgress: z.number().min(0).max(1),
  status: z.enum(["In Transit", "Idle", "Available", "Maintenance", "Offline"]),
  fuelLevelPct: z.number().min(0).max(100),
  mileageKm: z.number().min(0).max(2000000),
  avgEfficiencyKmPerL: z.number().min(1).max(40),
  lastServiceDate: z.string().min(8),
  nextServiceDate: z.string().min(8),
});

export const driverSchema = z.object({
  id: z.string().min(3).max(24).optional(),
  name: z.string().trim().min(2, "Driver name is required").max(80),
  phone: z.string().trim().regex(indianPhoneRegex, "Enter a valid Indian mobile number"),
  email: z.string().trim().email("Enter a valid email address"),
  licenseNumber: z.string().trim().min(8).max(24),
  licenseExpiryDate: z.string().min(8),
  driverType: z.enum(["Long Haul", "Regional", "Last Mile", "Dedicated"]),
  assignedVehicleId: z.string().nullable(),
  baseCity: z.string().trim().min(2).max(60),
  experienceYears: z.number().min(0).max(55),
  totalTrips: z.number().int().min(0),
  completedDeliveries: z.number().int().min(0),
  failedDeliveries: z.number().int().min(0),
  rating: z.number().min(1).max(5),
  status: z.enum(["On Duty", "In Transit", "Available", "Off Duty", "On Leave"]),
});

export const shipmentSchema = z.object({
  id: z.string().min(3).max(24).optional(),
  origin: z.string().trim().min(2).max(60),
  destination: z.string().trim().min(2).max(60),
  customerName: z.string().trim().min(2, "Customer name is required").max(120),
  customerContact: z.string().trim().min(8).max(24),
  assignedVehicleId: z.string().nullable(),
  assignedDriverId: z.string().nullable(),
  routeId: z.string().min(3),
  weightKg: z.number().positive().max(50000),
  type: z.enum([
    "General Freight",
    "Cold Chain",
    "Express Parcel",
    "Industrial Parts",
    "FMCG Retail",
    "Pharmaceuticals",
    "Electronics",
  ]),
  valueInr: z.number().positive().max(500000000),
  createdDate: z.string().min(8),
  expectedDeliveryDate: z.string().min(8),
  actualDeliveryDate: z.string().nullable(),
  status: z.enum([
    "Pending",
    "Confirmed",
    "Picked Up",
    "In Transit",
    "Out for Delivery",
    "Delivered",
    "Delayed",
    "Cancelled",
  ]),
});

export const routeSchema = z.object({
  name: z.string().trim().min(3).max(120),
  code: z.string().trim().min(3).max(24),
  origin: z.string().trim().min(2),
  destination: z.string().trim().min(2),
  totalDistanceKm: z.number().positive().max(5000),
  actualDistanceKm: z.number().positive().max(5000),
  estimatedDurationMin: z.number().positive().max(10000),
  status: z.enum(["Active", "Scheduled", "Delayed", "Completed"]),
}).refine((r) => r.origin !== r.destination, {
  message: "Origin and destination hubs must differ",
});

export const dispatchSchema = z.object({
  shipmentId: z.string().min(3),
  vehicleId: z.string().min(3),
  driverId: z.string().min(3),
  routeId: z.string().min(3),
  status: z.enum(["Pending Approval", "Approved", "Dispatched", "Rejected"]),
  notes: z.string().max(400),
});

export const maintenanceSchema = z.object({
  vehicleId: z.string().min(3),
  type: z.enum([
    "Preventive Maintenance",
    "Corrective Maintenance",
    "Engine Service",
    "Brake Inspection",
    "Tyre Replacement",
    "Oil Change",
    "Battery Replacement",
    "General Inspection",
  ]),
  description: z.string().trim().min(4).max(500),
  priority: z.enum(["Low", "Medium", "High", "Critical"]),
  serviceProvider: z.string().trim().min(3).max(120),
  scheduledDate: z.string().min(8),
  costInr: z.number().min(0).max(5000000),
  status: z.enum(["Scheduled", "In Progress", "Completed", "Overdue"]),
  odometerKm: z.number().min(0).max(2000000),
});

export const fuelTransactionSchema = z.object({
  vehicleId: z.string().min(3),
  registrationNumber: z.string().min(5),
  fuelType: z.enum(["Diesel", "Petrol", "CNG", "Electric"]),
  station: z.string().trim().min(3).max(120),
  quantityLitres: z.number().positive().max(2000),
  pricePerLitreInr: z.number().positive().max(500),
  totalCostInr: z.number().positive().max(500000),
  odometerKm: z.number().min(0).max(2000000),
  transactionDate: z.string().min(8),
});

export const financialTransactionSchema = z.object({
  id: z.string().min(3),
  vehicleId: z.string().min(3),
  category: z.enum(["Revenue", "Fuel", "Maintenance", "Toll", "Driver Allowance"]),
  amountInr: z.number().min(0).max(50000000),
  dateIso: z.string().min(8),
});

export const incidentSchema = z.object({
  title: z.string().trim().min(4, "Incident summary must be at least 4 characters").max(160),
  category: z.enum([
    "Vehicle Breakdown",
    "Accident",
    "Delivery Failure",
    "Driver Complaint",
    "Route Disruption",
  ]),
  severity: z.enum(["Low", "Medium", "High", "Critical"]),
  status: z.enum(["Open", "Investigating", "Mitigated", "Resolved"]),
  location: z.string().trim().min(2).max(120),
  description: z.string().trim().min(4).max(1000),
});

export const complianceDocSchema = z.object({
  entityType: z.enum(["Vehicle", "Driver", "Shipment"]),
  entityId: z.string().min(3),
  docType: z.enum([
    "Vehicle Registration (RC)",
    "Comprehensive Insurance",
    "Fitness Certificate",
    "PUC Certificate",
    "National Permit",
    "State Permit",
    "Driving Licence",
    "E-Way Bill",
  ]),
  documentNumber: z.string().trim().min(4).max(40),
  expiryDate: z.string().min(8),
});

export const warehouseSchema = z.object({
  code: z.string().trim().min(3).max(24),
  name: z.string().trim().min(3).max(120),
  city: z.string().trim().min(2),
  capacityUnits: z.number().int().positive(),
  occupiedUnits: z.number().int().min(0),
});

export const vendorSchema = z.object({
  name: z.string().trim().min(2, "Vendor name is required").max(120),
  category: z.enum([
    "Transport Partner",
    "Service Workshop",
    "Fuel & Toll",
    "Cold Chain Partner",
  ]),
  city: z.string().trim().min(2).max(60),
  gstin: z.string().trim().toUpperCase().regex(gstinRegex, "Invalid 15-character GSTIN"),
  contactPerson: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(24),
  monthlySpendInr: z.number().min(0).max(50000000),
});

export const customerAccountSchema = z.object({
  id: z.string().min(3),
  name: z.string().trim().min(2).max(120),
  contact: z.string().trim().min(8).max(24),
  gstin: z.string().trim().regex(gstinRegex).optional(),
});

export const podSchema = z.object({
  shipmentId: z.string().min(3),
  receiverName: z.string().trim().min(2, "Receiver name is required").max(100),
  receiverPhone: z.string().trim().min(8).max(24),
  signatureDataUrl: z.string().min(10, "Signature capture is required"),
  locationName: z.string().trim().min(2).max(120),
  remarks: z.string().trim().max(400),
});

export const notificationSchema = z.object({
  id: z.string().min(3),
  category: z.enum([
    "shipment",
    "maintenance",
    "vehicle",
    "fuel",
    "compliance",
    "incident",
    "geofence",
    "system",
  ]),
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(3).max(400),
});

export const userAccountSchema = z.object({
  id: z.string().min(2),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  role: z.enum([
    "Super Administrator",
    "Organization Administrator",
    "Fleet Manager",
    "Dispatcher",
    "Driver",
    "Maintenance Manager",
    "Finance Manager",
    "Customer",
    "Read-only Auditor",
  ]),
});

export const organizationSettingsSchema = z.object({
  organizationName: z.string().trim().min(2).max(120),
  organizationCode: z.string().trim().min(2).max(32),
  contactEmail: z.string().trim().email(),
  supportPhone: z.string().trim().min(8).max(24),
  headquarters: z.string().trim().min(4).max(200),
  lowFuelThresholdPct: z.number().min(5).max(50),
  speedLimitKmh: z.number().min(30).max(120),
  idleAlertMinutes: z.number().min(5).max(240),
  serviceIntervalKm: z.number().min(1000).max(100000),
  serviceIntervalDays: z.number().min(7).max(730),
});

export function validateWithSchema<T>(
  schema: z.ZodType<T>,
  payload: unknown
): { ok: true; data: T } | { ok: false; error: string } {
  const res = schema.safeParse(payload);
  if (res.success) return { ok: true, data: res.data };
  const first = res.error.issues[0];
  return {
    ok: false,
    error: first ? `${first.path.join(".") || "field"}: ${first.message}` : "Validation failed",
  };
}

// Allowed forward/operational shipment state transitions
export const SHIPMENT_TRANSITIONS: Record<string, string[]> = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Picked Up", "Cancelled"],
  "Picked Up": ["In Transit", "Delayed", "Cancelled"],
  "In Transit": ["Out for Delivery", "Delayed", "Delivered"],
  "Out for Delivery": ["Delivered", "Delayed"],
  Delayed: ["In Transit", "Out for Delivery", "Delivered", "Cancelled"],
  Delivered: [],
  Cancelled: [],
};

export function isValidShipmentTransition(from: string, to: string): boolean {
  if (from === to) return true;
  return (SHIPMENT_TRANSITIONS[from] ?? []).includes(to);
}
