import { describe, expect, it } from "vitest";
import { createInitialDataset, computeFleetKpis } from "../src/data/index";
import { auditDatasetIntegrity } from "../src/lib/validation/integrity";
import {
  driverSchema,
  isValidShipmentTransition,
  podSchema,
  vehicleSchema,
  vendorSchema,
} from "../src/lib/validation/schemas";
import {
  escapeHtml,
  isSafeHttpUrl,
  sanitizeCsvCell,
} from "../src/lib/security/sanitize";
import { hasUiPermission } from "../src/lib/auth/permissions";
import { RealtimeEventBus } from "../src/services/realtime/event-bus";
import { buildStressFleet } from "../src/data/stress";

describe("FleetX Core Dataset & Integrity", () => {
  const dataset = createInitialDataset();

  it("maintains exact required record counts", () => {
    expect(dataset.vehicles).toHaveLength(100);
    expect(dataset.drivers).toHaveLength(75);
    expect(dataset.shipments).toHaveLength(500);
    expect(dataset.routes).toHaveLength(50);
    expect(dataset.maintenance).toHaveLength(80);
    expect(dataset.fuel).toHaveLength(240);
  });

  it("passes referential integrity audit with zero errors", () => {
    const report = auditDatasetIntegrity(dataset);
    expect(report.healthy).toBe(true);
    expect(report.errorCount).toBe(0);
  });

  it("computes consistent fleet KPIs", () => {
    const kpis = computeFleetKpis(dataset);
    expect(kpis.totalVehicles).toBe(100);
    expect(kpis.inTransitVehicles).toBe(46);
    expect(kpis.totalShipments).toBe(500);
  });

  it("builds isolated 1000-vehicle stress fixture without mutating base store", () => {
    const stress = buildStressFleet(1000, dataset.vehicles, dataset.routes);
    expect(stress).toHaveLength(1000);
    expect(dataset.vehicles).toHaveLength(100);
  });
});

describe("FleetX Validation & Security", () => {
  it("validates vehicle registration plates and rejects invalid formats", () => {
    expect(
      vehicleSchema.safeParse({
        registrationNumber: "TN-01-AB-1234",
        type: "Truck",
        manufacturer: "Tata Motors",
        model: "LPT 1618",
        year: 2025,
        fuelType: "Diesel",
        capacityKg: 14000,
        assignedDriverId: null,
        currentRouteId: "RT-001",
        currentShipmentId: null,
        currentLocationName: "Chennai",
        coordinates: { lat: 13.08, lng: 80.27 },
        heading: 0,
        speedKmh: 0,
        routeProgress: 0,
        status: "Available",
        fuelLevelPct: 80,
        mileageKm: 12000,
        avgEfficiencyKmPerL: 6.2,
        lastServiceDate: "2026-10-01",
        nextServiceDate: "2027-01-01",
      }).success
    ).toBe(true);

    expect(
      vehicleSchema.safeParse({
        registrationNumber: "INVALID",
      }).success
    ).toBe(false);
  });

  it("rejects invalid driver phone, vendor GSTIN, and empty POD", () => {
    expect(driverSchema.safeParse({ name: "A", phone: "123" }).success).toBe(false);
    expect(vendorSchema.safeParse({ name: "X", gstin: "BADGST" }).success).toBe(false);
    expect(podSchema.safeParse({ shipmentId: "SHP-1001", receiverName: "" }).success).toBe(false);
  });

  it("enforces valid shipment transitions", () => {
    expect(isValidShipmentTransition("Pending", "Confirmed")).toBe(true);
    expect(isValidShipmentTransition("Delivered", "Pending")).toBe(false);
    expect(isValidShipmentTransition("Cancelled", "In Transit")).toBe(false);
  });

  it("escapes HTML and prevents CSV formula injection", () => {
    expect(escapeHtml('<script>alert("x")</script>')).not.toContain("<script>");
    expect(sanitizeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("https://fleetx.in")).toBe(true);
  });

  it("enforces centralized RBAC permission lookup", () => {
    expect(hasUiPermission("Admin", "vehicles:delete")).toBe(true);
    expect(hasUiPermission("Driver", "vehicles:delete")).toBe(false);
    expect(hasUiPermission("Driver", "driver_pwa:operate")).toBe(true);
  });
});

describe("FleetX Real-Time Event Bus", () => {
  it("validates event schemas and deduplicates repeated eventIds", () => {
    const bus = new RealtimeEventBus();
    const valid = {
      eventId: "EV-9001",
      eventType: "vehicle.location.updated",
      entityId: "VH-001",
      organizationId: "FX-IN-SOUTH",
      timestamp: new Date().toISOString(),
      schemaVersion: "1.0",
      simulated: true,
      payload: { speedKmh: 55 },
    };
    expect(bus.publish(valid).accepted).toBe(true);
    expect(bus.publish(valid).accepted).toBe(false);
    expect(bus.publish({ bad: true }).accepted).toBe(false);
  });
});
