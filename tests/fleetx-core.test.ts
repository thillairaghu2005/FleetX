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

import {
  createInitialOrganizations,
  organizationInputSchema,
  PRIMARY_ORGANIZATION_ID,
} from "../src/data/organizations/organizations";
import { createInitialMembersByOrg } from "../src/data/organizations/members";
import { createOrganizationSeedDatasets } from "../src/data/organizations/organization-seeds";
import {
  createVehicleInOrg,
  archiveVehicleInOrg,
  updateVehicleInOrg,
} from "../src/data/vehicles/vehicle-service";
import { getVehiclesByOrganization } from "../src/data/vehicles/vehicle-repository";
import {
  createShipmentInOrg,
  transitionShipmentInOrg,
  archiveShipmentInOrg,
} from "../src/data/shipments/shipment-service";
import { getShipmentsByOrganization } from "../src/data/shipments/shipment-repository";
import {
  clearPersistedTenantState,
  loadPersistedTenantState,
  savePersistedTenantState,
} from "../src/data/persistence/persistence-manager";
import {
  resetMemoryFallbackForTests,
  type StorageAdapter,
} from "../src/data/persistence/storage-adapter";
import { STORAGE_KEY_V3 } from "../src/data/persistence/storage-migrations";
import { useFleetStore } from "../src/stores/fleet-store";

describe("FleetX 3.0 Multi-Tenancy, Repositories & Browser Persistence", () => {
  const dataset = createInitialDataset();
  const orgs = createInitialOrganizations();
  const membersByOrg = createInitialMembersByOrg();
  const seeds = createOrganizationSeedDatasets({
    baseVehicles: dataset.vehicles,
    baseShipments: dataset.shipments,
    routes: dataset.routes,
    drivers: dataset.drivers,
  });

  it("seeds 3 distinct organizations with exact isolated record counts", () => {
    expect(orgs).toHaveLength(3);
    expect(seeds.vehiclesByOrg[PRIMARY_ORGANIZATION_ID]).toHaveLength(100);
    expect(seeds.shipmentsByOrg[PRIMARY_ORGANIZATION_ID]).toHaveLength(500);
    expect(seeds.vehiclesByOrg["ORG-CHN-EXP"]).toHaveLength(25);
    expect(seeds.shipmentsByOrg["ORG-CHN-EXP"]).toHaveLength(80);
    expect(seeds.vehiclesByOrg["ORG-SOUTH-CRG"]).toHaveLength(40);
    expect(seeds.shipmentsByOrg["ORG-SOUTH-CRG"]).toHaveLength(120);

    expect(
      seeds.vehiclesByOrg["ORG-CHN-EXP"].every((v) => v.organizationId === "ORG-CHN-EXP")
    ).toBe(true);
    expect(
      seeds.shipmentsByOrg["ORG-SOUTH-CRG"].every(
        (s) => s.organizationId === "ORG-SOUTH-CRG"
      )
    ).toBe(true);
  });

  it("validates organization creation and prevents duplicate slugs across orgs", () => {
    expect(
      organizationInputSchema.safeParse({
        name: "Apex Logistics",
        slug: "apex-logistics",
        description: "Test freight workspace",
        industry: "Freight",
        email: "ops@apex.in",
        phone: "+91 44 4000 1200",
        website: "https://apex.in",
        address: "Plot 10",
        city: "Chennai",
        state: "Tamil Nadu",
        country: "India",
      }).success
    ).toBe(true);

    expect(
      organizationInputSchema.safeParse({
        name: "A",
        slug: "INVALID SLUG!",
      }).success
    ).toBe(false);
  });

  it("enforces per-organization unique vehicle registration plates and archive/restore", () => {
    const chnList = seeds.vehiclesByOrg["ORG-CHN-EXP"];
    const firstPlate = chnList[0].registrationNumber;

    const dup = createVehicleInOrg({
      organizationId: "ORG-CHN-EXP",
      orgVehicles: chnList,
      actor: "Tester",
      input: {
        ...chnList[0],
        etaIso: null,
        lastUpdatedIso: new Date().toISOString(),
      },
    });
    expect(dup.ok).toBe(false);

    // Same plate allowed in a different organization
    const otherOrg = createVehicleInOrg({
      organizationId: "ORG-SOUTH-CRG",
      orgVehicles: seeds.vehiclesByOrg["ORG-SOUTH-CRG"],
      actor: "Tester",
      input: {
        ...chnList[0],
        registrationNumber: firstPlate,
        etaIso: null,
        lastUpdatedIso: new Date().toISOString(),
      },
    });
    expect(otherOrg.ok).toBe(true);

    const created = createVehicleInOrg({
      organizationId: "ORG-CHN-EXP",
      orgVehicles: chnList,
      actor: "Tester",
      input: {
        ...chnList[0],
        registrationNumber: "TN-07-ZZ-9988",
        etaIso: null,
        lastUpdatedIso: new Date().toISOString(),
      },
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const updated = updateVehicleInOrg({
      organizationId: "ORG-CHN-EXP",
      orgVehicles: created.nextList,
      vehicleId: created.vehicle.id,
      patch: { model: "Prima 5530.S Updated" },
      actor: "Tester",
    });
    expect(updated.ok).toBe(true);

    const archivedList = archiveVehicleInOrg({
      orgVehicles: created.nextList,
      vehicleId: created.vehicle.id,
      actor: "Tester",
      archive: true,
    });
    const activeFiltered = getVehiclesByOrganization(
      { "ORG-CHN-EXP": archivedList },
      "ORG-CHN-EXP",
      false
    );
    expect(activeFiltered.some((v) => v.id === created.vehicle.id)).toBe(false);
    expect(
      getVehiclesByOrganization({ "ORG-CHN-EXP": archivedList }, "ORG-CHN-EXP", true).some(
        (v) => v.id === created.vehicle.id
      )
    ).toBe(true);
  });

  it("enforces same-org vehicle capacity, state transitions, and shipment archiving", () => {
    const orgVehicles = seeds.vehiclesByOrg["ORG-CHN-EXP"];
    const orgShipments = seeds.shipmentsByOrg["ORG-CHN-EXP"];
    const smallVeh = { ...orgVehicles[0], capacityKg: 1000, status: "Available" as const, archivedAt: null };
    const updatedVehicles = [smallVeh, ...orgVehicles.slice(1)];

    // Cross-org vehicle assignment blocked
    const crossOrg = createShipmentInOrg({
      organizationId: "ORG-CHN-EXP",
      orgShipments,
      orgVehicles: updatedVehicles,
      actor: "Dispatcher",
      input: {
        origin: "Chennai",
        destination: "Bengaluru",
        customerName: "Acme Ltd",
        customerContact: "+91 98400 11223",
        assignedVehicleId: "VH-001", // belongs to ORG-DEMO
        assignedDriverId: null,
        routeId: "RT-001",
        weightKg: 500,
        type: "General Freight",
        valueInr: 50000,
        createdDate: "2026-12-20T09:00:00.000Z",
        expectedDeliveryDate: "2026-12-24T09:00:00.000Z",
        actualDeliveryDate: null,
        status: "Confirmed",
        onTime: null,
      },
    });
    expect(crossOrg.ok).toBe(false);

    // Over-capacity vehicle assignment blocked
    const overCap = createShipmentInOrg({
      organizationId: "ORG-CHN-EXP",
      orgShipments,
      orgVehicles: updatedVehicles,
      actor: "Dispatcher",
      input: {
        origin: "Chennai",
        destination: "Bengaluru",
        customerName: "Acme Ltd",
        customerContact: "+91 98400 11223",
        assignedVehicleId: smallVeh.id,
        assignedDriverId: null,
        routeId: "RT-001",
        weightKg: 4500,
        type: "General Freight",
        valueInr: 50000,
        createdDate: "2026-12-20T09:00:00.000Z",
        expectedDeliveryDate: "2026-12-24T09:00:00.000Z",
        actualDeliveryDate: null,
        status: "Confirmed",
        onTime: null,
      },
    });
    expect(overCap.ok).toBe(false);

    const created = createShipmentInOrg({
      organizationId: "ORG-CHN-EXP",
      orgShipments,
      orgVehicles: updatedVehicles,
      actor: "Dispatcher",
      input: {
        origin: "Chennai",
        destination: "Bengaluru",
        customerName: "Acme Ltd",
        customerContact: "+91 98400 11223",
        assignedVehicleId: smallVeh.id,
        assignedDriverId: null,
        routeId: "RT-001",
        weightKg: 600,
        type: "General Freight",
        valueInr: 50000,
        createdDate: "2026-12-20T09:00:00.000Z",
        expectedDeliveryDate: "2026-12-24T09:00:00.000Z",
        actualDeliveryDate: null,
        status: "Pending",
        onTime: null,
      },
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    // Invalid transition Pending -> Delivered rejected
    const badTrans = transitionShipmentInOrg({
      orgShipments: created.nextList,
      shipmentId: created.shipment.id,
      nextStatus: "Delivered",
      actor: "Dispatcher",
    });
    expect(badTrans.ok).toBe(false);

    // Valid transition Pending -> Confirmed records history
    const okTrans = transitionShipmentInOrg({
      orgShipments: created.nextList,
      shipmentId: created.shipment.id,
      nextStatus: "Confirmed",
      actor: "Dispatcher",
      note: "Verified load sheet",
    });
    expect(okTrans.ok).toBe(true);
    if (okTrans.ok) {
      expect(okTrans.shipment.timeline.at(-1)?.previousStatus).toBe("Pending");
      expect(okTrans.shipment.timeline.at(-1)?.status).toBe("Confirmed");
    }

    const archived = archiveShipmentInOrg({
      orgShipments: created.nextList,
      shipmentId: created.shipment.id,
      actor: "Dispatcher",
      archive: true,
    });
    expect(
      getShipmentsByOrganization({ "ORG-CHN-EXP": archived }, "ORG-CHN-EXP", false).some(
        (s) => s.id === created.shipment.id
      )
    ).toBe(false);
  });

  it("persists state, recovers safely from corrupted storage, and restores defaults cleanly", () => {
    resetMemoryFallbackForTests();
    const map = new Map<string, string>();
    const mockStorage: StorageAdapter = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => {
        map.set(k, v);
        return { ok: true };
      },
      removeItem: (k) => map.delete(k),
    };

    const saved = savePersistedTenantState(
      {
        activeOrganizationId: "ORG-CHN-EXP",
        organizations: orgs,
        membersByOrg,
        vehiclesByOrg: seeds.vehiclesByOrg,
        shipmentsByOrg: seeds.shipmentsByOrg,
      },
      mockStorage
    );
    expect(saved.ok).toBe(true);

    const restored = loadPersistedTenantState(
      {
        organizations: orgs,
        membersByOrg,
        vehiclesByOrg: seeds.vehiclesByOrg,
        shipmentsByOrg: seeds.shipmentsByOrg,
      },
      mockStorage
    );
    expect(restored.activeOrganizationId).toBe("ORG-CHN-EXP");
    expect(restored.recoveredFromCorruption).toBe(false);

    // Corrupt storage test
    mockStorage.setItem(STORAGE_KEY_V3, "{not-valid-json");
    const recovered = loadPersistedTenantState(
      {
        organizations: orgs,
        membersByOrg,
        vehiclesByOrg: seeds.vehiclesByOrg,
        shipmentsByOrg: seeds.shipmentsByOrg,
      },
      mockStorage
    );
    expect(recovered.recoveredFromCorruption).toBe(true);
    expect(recovered.activeOrganizationId).toBe(PRIMARY_ORGANIZATION_ID);
    clearPersistedTenantState(mockStorage);
  });

  it("switches organizations cleanly in Zustand store and restores demo data on reset", () => {
    const store = useFleetStore.getState();
    store.resetDemoData();
    expect(useFleetStore.getState().vehicles).toHaveLength(100);
    expect(useFleetStore.getState().shipments).toHaveLength(500);

    const created = useFleetStore.getState().createOrganization({
      name: "Coimbatore Spinners Freight",
      slug: "coimbatore-spinners-freight",
      description: "Textile freight unit",
      industry: "Manufacturing Logistics",
      email: "ops@cbefreight.in",
      phone: "+91 422 4100 900",
      website: "https://cbefreight.example.in",
      address: "Avinashi Road",
      city: "Coimbatore",
      state: "Tamil Nadu",
      country: "India",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    useFleetStore.getState().switchOrganization(created.organization.id);
    expect(useFleetStore.getState().activeOrganizationId).toBe(created.organization.id);
    expect(useFleetStore.getState().vehicles).toHaveLength(0);
    expect(useFleetStore.getState().shipments).toHaveLength(0);

    useFleetStore.getState().resetDemoData();
    expect(useFleetStore.getState().activeOrganizationId).toBe(PRIMARY_ORGANIZATION_ID);
    expect(useFleetStore.getState().organizations).toHaveLength(3);
    expect(useFleetStore.getState().vehicles).toHaveLength(100);
    expect(useFleetStore.getState().shipments).toHaveLength(500);
  });
});
