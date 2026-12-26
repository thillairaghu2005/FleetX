import type { FleetDataset } from "@/data";
import { DEMO_NOW_ISO } from "@/data/geo";

export type IntegritySeverity = "error" | "warning";

export interface IntegrityFinding {
  code: string;
  severity: IntegritySeverity;
  entity: string;
  recordId: string;
  message: string;
}

export interface IntegrityHealthReport {
  checkedAtIso: string;
  healthy: boolean;
  counts: {
    vehicles: number;
    drivers: number;
    shipments: number;
    routes: number;
    maintenance: number;
    fuel: number;
    dispatches: number;
    proofsOfDelivery: number;
    incidents: number;
    complianceDocs: number;
  };
  errorCount: number;
  warningCount: number;
  findings: IntegrityFinding[];
}

export function auditDatasetIntegrity(dataset: FleetDataset): IntegrityHealthReport {
  const findings: IntegrityFinding[] = [];

  const vehicleIds = new Set<string>();
  const regNumbers = new Set<string>();
  dataset.vehicles.forEach((v) => {
    if (vehicleIds.has(v.id)) {
      findings.push({ code: "DUP_ID", severity: "error", entity: "Vehicle", recordId: v.id, message: "Duplicate vehicle ID" });
    }
    vehicleIds.add(v.id);
    if (regNumbers.has(v.registrationNumber)) {
      findings.push({ code: "DUP_REG", severity: "error", entity: "Vehicle", recordId: v.id, message: `Duplicate plate ${v.registrationNumber}` });
    }
    regNumbers.add(v.registrationNumber);
    if (v.fuelLevelPct < 0 || v.fuelLevelPct > 100 || v.mileageKm < 0) {
      findings.push({ code: "NEG_METRIC", severity: "error", entity: "Vehicle", recordId: v.id, message: "Invalid fuel/odometer range" });
    }
  });

  const driverIds = new Set<string>();
  dataset.drivers.forEach((d) => {
    if (driverIds.has(d.id)) {
      findings.push({ code: "DUP_ID", severity: "error", entity: "Driver", recordId: d.id, message: "Duplicate driver ID" });
    }
    driverIds.add(d.id);
  });

  const routeIds = new Set<string>();
  dataset.routes.forEach((r) => {
    if (routeIds.has(r.id)) {
      findings.push({ code: "DUP_ID", severity: "error", entity: "Route", recordId: r.id, message: "Duplicate route ID" });
    }
    routeIds.add(r.id);
    if (r.totalDistanceKm <= 0) {
      findings.push({ code: "INVALID_DIST", severity: "error", entity: "Route", recordId: r.id, message: "Non-positive route distance" });
    }
  });

  const vehicleMap = new Map(dataset.vehicles.map((v) => [v.id, v]));

  dataset.vehicles.forEach((v) => {
    if (v.assignedDriverId && !driverIds.has(v.assignedDriverId)) {
      findings.push({ code: "FK_DRIVER", severity: "error", entity: "Vehicle", recordId: v.id, message: `Missing driver ${v.assignedDriverId}` });
    }
    if (v.currentRouteId && !routeIds.has(v.currentRouteId)) {
      findings.push({ code: "FK_ROUTE", severity: "error", entity: "Vehicle", recordId: v.id, message: `Missing route ${v.currentRouteId}` });
    }
  });

  const shipmentIds = new Set<string>();
  const trackingNums = new Set<string>();
  dataset.shipments.forEach((s) => {
    if (shipmentIds.has(s.id)) {
      findings.push({ code: "DUP_ID", severity: "error", entity: "Shipment", recordId: s.id, message: "Duplicate shipment ID" });
    }
    shipmentIds.add(s.id);
    if (trackingNums.has(s.trackingNumber)) {
      findings.push({ code: "DUP_TRK", severity: "error", entity: "Shipment", recordId: s.id, message: `Duplicate tracking ${s.trackingNumber}` });
    }
    trackingNums.add(s.trackingNumber);
    if (!routeIds.has(s.routeId)) {
      findings.push({ code: "FK_ROUTE", severity: "error", entity: "Shipment", recordId: s.id, message: `Missing route ${s.routeId}` });
    }
    if (s.assignedVehicleId && !vehicleIds.has(s.assignedVehicleId)) {
      findings.push({ code: "FK_VEHICLE", severity: "error", entity: "Shipment", recordId: s.id, message: `Missing vehicle ${s.assignedVehicleId}` });
    }
    if (s.assignedDriverId && !driverIds.has(s.assignedDriverId)) {
      findings.push({ code: "FK_DRIVER", severity: "error", entity: "Shipment", recordId: s.id, message: `Missing driver ${s.assignedDriverId}` });
    }
    if (s.weightKg <= 0 || s.valueInr <= 0) {
      findings.push({ code: "NEG_QTY", severity: "error", entity: "Shipment", recordId: s.id, message: "Non-positive shipment weight/value" });
    }
    const assignedVeh = s.assignedVehicleId ? vehicleMap.get(s.assignedVehicleId) : undefined;
    if (assignedVeh && s.weightKg > assignedVeh.capacityKg) {
      findings.push({
        code: "CAP_EXCEEDED",
        severity: "warning",
        entity: "Shipment",
        recordId: s.id,
        message: `Payload ${s.weightKg} kg exceeds ${assignedVeh.registrationNumber} capacity (${assignedVeh.capacityKg} kg)`,
      });
    }
  });

  dataset.maintenance.forEach((m) => {
    if (!vehicleIds.has(m.vehicleId)) {
      findings.push({ code: "FK_VEHICLE", severity: "error", entity: "Maintenance", recordId: m.id, message: `Missing vehicle ${m.vehicleId}` });
    }
    if (m.costInr < 0) {
      findings.push({ code: "NEG_COST", severity: "error", entity: "Maintenance", recordId: m.id, message: "Negative maintenance cost" });
    }
  });

  const fuelIds = new Set<string>();
  dataset.fuel.forEach((f) => {
    if (fuelIds.has(f.id)) {
      findings.push({ code: "DUP_TXN", severity: "error", entity: "Fuel", recordId: f.id, message: "Duplicate fuel transaction ID" });
    }
    fuelIds.add(f.id);
    if (!vehicleIds.has(f.vehicleId)) {
      findings.push({ code: "FK_VEHICLE", severity: "error", entity: "Fuel", recordId: f.id, message: `Missing vehicle ${f.vehicleId}` });
    }
    if (f.quantityLitres <= 0 || f.totalCostInr <= 0) {
      findings.push({ code: "NEG_FUEL", severity: "error", entity: "Fuel", recordId: f.id, message: "Non-positive fuel quantity or cost" });
    }
  });

  dataset.dispatches.forEach((d) => {
    if (!shipmentIds.has(d.shipmentId) || !vehicleIds.has(d.vehicleId) || !driverIds.has(d.driverId)) {
      findings.push({ code: "FK_DISPATCH", severity: "error", entity: "Dispatch", recordId: d.id, message: "Invalid dispatch foreign key reference" });
    }
  });

  dataset.proofsOfDelivery.forEach((p) => {
    if (!shipmentIds.has(p.shipmentId)) {
      findings.push({ code: "FK_POD", severity: "error", entity: "POD", recordId: p.id, message: `Missing shipment ${p.shipmentId}` });
    }
  });

  const errorCount = findings.filter((f) => f.severity === "error").length;
  const warningCount = findings.filter((f) => f.severity === "warning").length;

  return {
    checkedAtIso: DEMO_NOW_ISO,
    healthy: errorCount === 0,
    counts: {
      vehicles: dataset.vehicles.length,
      drivers: dataset.drivers.length,
      shipments: dataset.shipments.length,
      routes: dataset.routes.length,
      maintenance: dataset.maintenance.length,
      fuel: dataset.fuel.length,
      dispatches: dataset.dispatches.length,
      proofsOfDelivery: dataset.proofsOfDelivery.length,
      incidents: dataset.incidents.length,
      complianceDocs: dataset.complianceDocs.length,
    },
    errorCount,
    warningCount,
    findings,
  };
}
