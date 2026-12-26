import type {
  ApprovalRequest,
  AuditLogEntry,
  ComplianceDocType,
  ComplianceDocument,
  CustomerComplaint,
  DispatchRecord,
  Driver,
  FastagTransaction,
  FleetRoute,
  FuelAnomaly,
  FuelTransaction,
  GeofenceEvent,
  GeofenceZone,
  HistoricalTripRecord,
  IncidentCategory,
  IncidentRecord,
  MaintenanceRecord,
  ProofOfDelivery,
  Shipment,
  Vehicle,
  VendorRecord,
  WarehouseHub,
  WebhookEndpoint,
} from "@/types/fleet";
import {
  CITY_MAP,
  createRng,
  daysAgoIso,
  DEMO_NOW_MS,
  sampleAlongWaypoints,
} from "./geo";

export function generateDispatches(
  shipments: Shipment[],
  vehicles: Vehicle[],
  drivers: Driver[]
): DispatchRecord[] {
  const rng = createRng(7001);
  const pool = shipments.filter((s) => s.assignedVehicleId && s.assignedDriverId);
  return pool.slice(0, 40).map((s, i) => {
    const status =
      i < 6
        ? "Pending Approval"
        : i < 12
        ? "Approved"
        : i < 37
        ? "Dispatched"
        : "Rejected";
    return {
      id: `DSP-${String(201 + i)}`,
      shipmentId: s.id,
      vehicleId: s.assignedVehicleId ?? vehicles[i % vehicles.length].id,
      driverId: s.assignedDriverId ?? drivers[i % drivers.length].id,
      routeId: s.routeId,
      status,
      assignedBy: i % 2 === 0 ? "Raghav Venkat" : "Ananya Rao",
      approvedBy: status === "Dispatched" || status === "Approved" ? "Raghav Venkat" : null,
      createdAtIso: daysAgoIso(Math.floor(rng() * 5), -3),
      dispatchedAtIso: status === "Dispatched" ? daysAgoIso(Math.floor(rng() * 4), -1) : null,
      notes:
        status === "Pending Approval"
          ? "Awaiting supervisor release prior to bay loading."
          : status === "Rejected"
          ? "Reassigned due to payload mismatch."
          : "Manifest verified and dispatched on schedule.",
    };
  });
}

const SAMPLE_SIGNATURE_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="80" viewBox="0 0 240 80"><rect width="240" height="80" fill="#ffffff"/><path d="M18 54 C 34 20, 46 66, 62 34 C 76 14, 88 58, 108 40 C 122 28, 134 52, 152 38 C 166 28, 184 52, 212 42" fill="none" stroke="#172B4D" stroke-width="2.4" stroke-linecap="round"/></svg>`
  );

export function generateProofsOfDelivery(shipments: Shipment[]): ProofOfDelivery[] {
  const delivered = shipments.filter((s) => s.status === "Delivered").slice(0, 35);
  return delivered.map((s, i) => {
    const destCity = CITY_MAP[s.destination] ?? CITY_MAP["Chennai"];
    return {
      id: `POD-${String(501 + i)}`,
      shipmentId: s.id,
      receiverName: `${s.customerName.split(" ")[0]} Receiving Dock`,
      receiverPhone: s.customerContact,
      signatureDataUrl: SAMPLE_SIGNATURE_SVG,
      photoDataUrl: null,
      photoLabel: `Bay-${1 + (i % 8)} Seal & Pallet Verification`,
      timestampIso: s.actualDeliveryDate ?? s.expectedDeliveryDate,
      coordinates: {
        lat: Number((destCity.lat + (i % 5) * 0.004).toFixed(5)),
        lng: Number((destCity.lng + (i % 5) * 0.004).toFixed(5)),
      },
      locationName: `${s.destination} Terminal Dock`,
      remarks: s.onTime
        ? "Cargo intact, seal matched manifest, signed digitally."
        : "Delivered with delay note; cargo verified intact.",
      isSimulated: true,
    };
  });
}

export function generateGeofenceZones(): GeofenceZone[] {
  const defs: Array<{
    name: string;
    zoneType: GeofenceZone["zoneType"];
    city: string;
    radiusKm: number;
  }> = [
    { name: "Chennai Guindy Freight Hub", zoneType: "Warehouse", city: "Chennai", radiusKm: 12 },
    { name: "Sriperumbudur Industrial Park", zoneType: "Delivery Hub", city: "Chennai", radiusKm: 10 },
    { name: "Bengaluru Nelamangala Terminal", zoneType: "Warehouse", city: "Bengaluru", radiusKm: 14 },
    { name: "Hosur Auto Cluster Zone", zoneType: "Delivery Hub", city: "Hosur", radiusKm: 9 },
    { name: "Hyderabad Shamshabad Logistics Park", zoneType: "Warehouse", city: "Hyderabad", radiusKm: 15 },
    { name: "Coimbatore Neelambur Depot", zoneType: "Delivery Hub", city: "Coimbatore", radiusKm: 10 },
    { name: "Krishnagiri Toll Corridor", zoneType: "Toll Plaza", city: "Hosur", radiusKm: 5 },
    { name: "Chennai Central Restricted Core", zoneType: "Restricted Zone", city: "Chennai", radiusKm: 6 },
    { name: "Mumbai Bhiwandi Distribution Hub", zoneType: "Warehouse", city: "Mumbai", radiusKm: 16 },
    { name: "Pune Chakan Freight Zone", zoneType: "Delivery Hub", city: "Pune", radiusKm: 11 },
    { name: "Kochi Vallarpadam Port Zone", zoneType: "Warehouse", city: "Kochi", radiusKm: 10 },
    { name: "Vijayawada Autonagar Hub", zoneType: "Delivery Hub", city: "Vijayawada", radiusKm: 9 },
  ];
  return defs.map((d, i) => {
    const c = CITY_MAP[d.city] ?? CITY_MAP["Chennai"];
    return {
      id: `GEO-${String(i + 1).padStart(2, "0")}`,
      name: d.name,
      zoneType: d.zoneType,
      city: d.city,
      center: {
        lat: Number((c.lat + (i % 2 === 0 ? 0.02 : -0.02)).toFixed(4)),
        lng: Number((c.lng + (i % 3 === 0 ? 0.02 : -0.015)).toFixed(4)),
      },
      radiusKm: d.radiusKm,
      active: true,
      alertOnEntry: true,
      alertOnExit: d.zoneType !== "Toll Plaza",
    };
  });
}

export function generateGeofenceEvents(
  zones: GeofenceZone[],
  vehicles: Vehicle[]
): GeofenceEvent[] {
  const rng = createRng(7119);
  const types: GeofenceEvent["eventType"][] = [
    "Entered",
    "Exited",
    "Route Deviation",
    "Extended Stop",
  ];
  return Array.from({ length: 28 }, (_, i) => {
    const z = zones[i % zones.length];
    const v = vehicles[(i * 3) % vehicles.length];
    const eventType = types[i % types.length];
    return {
      id: `GEV-${String(101 + i)}`,
      zoneId: z.id,
      zoneName: z.name,
      vehicleId: v.id,
      registrationNumber: v.registrationNumber,
      eventType,
      dwellMinutes: eventType === "Extended Stop" ? 38 + Math.round(rng() * 55) : 6 + Math.round(rng() * 18),
      timestampIso: daysAgoIso(Math.floor(i / 6), -(i % 8) * 1.3),
    };
  });
}

export function generateIncidents(
  vehicles: Vehicle[],
  drivers: Driver[],
  shipments: Shipment[],
  routes: FleetRoute[]
): IncidentRecord[] {
  const specs: Array<{
    title: string;
    category: IncidentCategory;
    severity: IncidentRecord["severity"];
    status: IncidentRecord["status"];
    desc: string;
  }> = [
    { title: "Coolant pressure drop near Krishnagiri", category: "Vehicle Breakdown", severity: "Critical", status: "Open", desc: "Temperature spike reported during uphill climb on NH-48; roadside unit dispatched." },
    { title: "Congestion & lane closure at Sriperumbudur toll", category: "Route Disruption", severity: "High", status: "Investigating", desc: "Multi-lane repair causing 45-minute queue delay for outbound Chennai corridor." },
    { title: "Cold-chain dock delay at Consignee Bay 4", category: "Delivery Failure", severity: "High", status: "Open", desc: "Receiving bay slot missed due to upstream queue; rescheduling unloading window." },
    { title: "Rear tyre sidewall puncture near Salem", category: "Vehicle Breakdown", severity: "Medium", status: "Mitigated", desc: "Driver safely pulled onto shoulder; spare wheel swap in progress." },
    { title: "Minor bumper scrape in Bengaluru yard", category: "Accident", severity: "Medium", status: "Investigating", desc: "Low-speed reversing contact; zero injuries, inspection photos logged." },
    { title: "Rest-period scheduling dispute on night haul", category: "Driver Complaint", severity: "Low", status: "Open", desc: "Driver requested shift rotation adjustment after double-leg NH-44 run." },
    { title: "Heavy rain diversion near Pune Ghat", category: "Route Disruption", severity: "High", status: "Open", desc: "Advisory detour added 28 km to Mumbai–Pune freight schedule." },
    { title: "Consignee gate closed after cut-off hour", category: "Delivery Failure", severity: "Medium", status: "Resolved", desc: "Next-morning redelivery completed and POD captured." },
    { title: "Alternator voltage warning on highway", category: "Vehicle Breakdown", severity: "High", status: "Investigating", desc: "Voltage dropped to 22.8V; diverted to Hosur workshop bay." },
    { title: "Manifest seal discrepancy flagged at checkpost", category: "Delivery Failure", severity: "Critical", status: "Open", desc: "Secondary seal verification requested before onward dispatch." },
    { title: "Bypass construction bottleneck near Vijayawada", category: "Route Disruption", severity: "Medium", status: "Mitigated", desc: "Alternate outer ring road assigned for heavy axles." },
    { title: "Battery thermal warning on EV van", category: "Vehicle Breakdown", severity: "Medium", status: "Resolved", desc: "Fast-charger cooldown completed; unit back in normal range." },
    { title: "Toll tag balance hold at Nellore plaza", category: "Driver Complaint", severity: "Low", status: "Resolved", desc: "FASTag wallet auto-recharged and receipt reconciled." },
    { title: "Side-mirror collision in tight market lane", category: "Accident", severity: "Low", status: "Resolved", desc: "Replacement housing fitted at Coimbatore depot." },
  ];

  return specs.map((sp, i) => {
    const v = vehicles[(i * 4) % vehicles.length];
    const d = v.assignedDriverId
      ? drivers.find((dr) => dr.id === v.assignedDriverId) ?? drivers[i]
      : drivers[i];
    const sh = shipments[(i * 9) % shipments.length];
    const rt = routes[i % routes.length];
    const reportedAt = daysAgoIso(i < 7 ? 0 : Math.floor(i / 2), -(i % 6) * 2.1);
    return {
      id: `INC-${String(301 + i)}`,
      title: sp.title,
      category: sp.category,
      severity: sp.severity,
      status: sp.status,
      vehicleId: v.id,
      driverId: d.id,
      shipmentId: sh.id,
      routeId: rt.id,
      location: v.currentLocationName,
      assignedTo: i % 2 === 0 ? "Raghav Venkat" : "Karthik Ops Lead",
      description: sp.desc,
      reportedAtIso: reportedAt,
      resolvedAtIso: sp.status === "Resolved" ? daysAgoIso(0, -1) : null,
      auditLog: [
        {
          id: `AUD-${i}-1`,
          timestampIso: reportedAt,
          actor: "Control Tower Rule",
          action: `Incident logged with ${sp.severity} severity.`,
        },
        ...(sp.status !== "Open"
          ? [
              {
                id: `AUD-${i}-2`,
                timestampIso: daysAgoIso(0, -0.5),
                actor: "Raghav Venkat",
                action: `Status transitioned to ${sp.status}.`,
              },
            ]
          : []),
      ],
    };
  });
}

export function generateFuelAnomalies(fuel: FuelTransaction[]): FuelAnomaly[] {
  const specs: Array<{
    type: FuelAnomaly["anomalyType"];
    mult: number;
    status: FuelAnomaly["status"];
    note: string;
  }> = [
    { type: "Excessive Refill Volume", mult: 1.48, status: "Flagged", note: "Dispensed quantity exceeded remaining tank capacity estimate by 48%." },
    { type: "Odometer Mismatch", mult: 1.32, status: "Under Review", note: "Recorded odometer delta since previous refill implies 1.9 km/L vs 6.2 km/L baseline." },
    { type: "Off-Corridor Station", mult: 1.24, status: "Flagged", note: "Refill logged 38 km off assigned NH-48 corridor without detour approval." },
    { type: "Cost Spike", mult: 1.29, status: "Under Review", note: "Unit billing rate 18% above regional contract benchmark." },
    { type: "Excessive Refill Volume", mult: 1.41, status: "Confirmed Theft", note: "Audit confirmed split-canister draw during night halt." },
    { type: "Odometer Mismatch", mult: 1.19, status: "Cleared", note: "Verified odometer cluster replacement reset; variance explained." },
    { type: "Cost Spike", mult: 1.22, status: "Flagged", note: "Back-to-back refill transactions within 4 hours on same route." },
    { type: "Off-Corridor Station", mult: 1.26, status: "Cleared", note: "Authorized monsoon bypass diversion verified." },
  ];

  return specs.map((sp, i) => {
    const txn = fuel[(i * 7) % fuel.length];
    const expected = Math.round(txn.quantityLitres / sp.mult);
    const variancePct = Math.round(((txn.quantityLitres - expected) / Math.max(1, expected)) * 100);
    return {
      id: `FAN-${String(101 + i)}`,
      transactionId: txn.id,
      vehicleId: txn.vehicleId,
      registrationNumber: txn.registrationNumber,
      driverName: txn.driverName,
      anomalyType: sp.type,
      expectedLitres: expected,
      recordedLitres: txn.quantityLitres,
      variancePct,
      explanation: sp.note,
      status: sp.status,
      detectedAtIso: txn.transactionDate,
    };
  });
}

const TOLL_PLAZAS = [
  "Sriperumbudur Toll Plaza (NH-48)",
  "Pallikonda Toll Plaza",
  "Krishnagiri Toll Plaza",
  "Attibele Elevated Toll",
  "Chengalpattu Paranur Toll",
  "Nelamangala Express Toll",
  "Shamshabad ORR Plaza",
  "Khalapur Expressway Toll",
];

export function generateFastagTransactions(
  vehicles: Vehicle[],
  routes: FleetRoute[]
): FastagTransaction[] {
  const rng = createRng(7331);
  return Array.from({ length: 60 }, (_, i) => {
    const v = vehicles[i % vehicles.length];
    const r = routes[i % routes.length];
    const amountInr =
      v.type === "Heavy"
        ? 480 + Math.round(rng() * 440)
        : v.type === "Truck"
        ? 290 + Math.round(rng() * 260)
        : 110 + Math.round(rng() * 140);
    return {
      id: `FST-${String(4001 + i)}`,
      vehicleId: v.id,
      registrationNumber: v.registrationNumber,
      routeId: r.id,
      plazaName: TOLL_PLAZAS[i % TOLL_PLAZAS.length],
      amountInr,
      timestampIso: daysAgoIso(Math.floor(i / 4), -(i % 10)),
      reconciled: i % 9 !== 0,
    };
  });
}

export function generateWarehouses(shipments: Shipment[]): WarehouseHub[] {
  const specs = [
    { code: "WH-MAA-01", name: "Chennai Guindy Central Hub", city: "Chennai", state: "TN", cap: 1200, occ: 940 },
    { code: "WH-BLR-01", name: "Bengaluru Nelamangala Hub", city: "Bengaluru", state: "KA", cap: 1400, occ: 1260 },
    { code: "WH-HYD-01", name: "Hyderabad Shamshabad DC", city: "Hyderabad", state: "TS", cap: 1000, occ: 720 },
    { code: "WH-CJB-01", name: "Coimbatore Neelambur Depot", city: "Coimbatore", state: "TN", cap: 750, occ: 510 },
    { code: "WH-BOM-01", name: "Mumbai Bhiwandi Mega Hub", city: "Mumbai", state: "MH", cap: 1800, occ: 1580 },
    { code: "WH-PNQ-01", name: "Pune Chakan Logistics Hub", city: "Pune", state: "MH", cap: 900, occ: 640 },
    { code: "WH-COK-01", name: "Kochi Port Freight Terminal", city: "Kochi", state: "KL", cap: 650, occ: 410 },
    { code: "WH-VGA-01", name: "Vijayawada Autonagar Cross-Dock", city: "Vijayawada", state: "AP", cap: 600, occ: 430 },
  ];

  return specs.map((w, i) => {
    const city = CITY_MAP[w.city] ?? CITY_MAP["Chennai"];
    const activeShipments = shipments.filter(
      (s) => (s.origin === w.city || s.destination === w.city) && s.status !== "Delivered" && s.status !== "Cancelled"
    ).length;
    const util = w.occ / w.cap;
    return {
      id: `HUB-${String(i + 1).padStart(2, "0")}`,
      code: w.code,
      name: w.name,
      city: w.city,
      state: w.state,
      coordinates: { lat: city.lat, lng: city.lng },
      capacityUnits: w.cap,
      occupiedUnits: w.occ,
      receivingQueue: 3 + (i % 6),
      dispatchQueue: 4 + ((i * 2) % 8),
      avgWaitMin: 18 + (i % 5) * 7,
      activeShipments,
      status: util > 0.88 ? "Near Capacity" : "Operational",
    };
  });
}

export function generateComplianceDocs(
  vehicles: Vehicle[],
  drivers: Driver[],
  shipments: Shipment[]
): ComplianceDocument[] {
  const docs: ComplianceDocument[] = [];
  const vehicleDocTypes: ComplianceDocType[] = [
    "Vehicle Registration (RC)",
    "Comprehensive Insurance",
    "Fitness Certificate",
    "PUC Certificate",
    "National Permit",
  ];

  vehicles.slice(0, 28).forEach((v, idx) => {
    const docType = vehicleDocTypes[idx % vehicleDocTypes.length];
    const daysRemaining =
      idx % 11 === 0 ? -8 : idx % 5 === 0 ? 14 : 95 + idx * 9;
    const expiryDate = new Date(DEMO_NOW_MS + daysRemaining * 86400000)
      .toISOString()
      .slice(0, 10);
    const issuedDate = new Date(DEMO_NOW_MS - 300 * 86400000)
      .toISOString()
      .slice(0, 10);
    docs.push({
      id: `DOC-V-${String(idx + 1).padStart(3, "0")}`,
      entityType: "Vehicle",
      entityId: v.id,
      entityLabel: v.registrationNumber,
      docType,
      documentNumber: `${docType.slice(0, 2).toUpperCase()}-${v.registrationNumber.replace(/-/g, "")}`,
      issuedDate,
      expiryDate,
      verificationStatus:
        daysRemaining < 0
          ? "Expired"
          : daysRemaining <= 30
          ? "Expiring Soon"
          : idx % 9 === 0
          ? "Pending Review"
          : "Verified",
      daysRemaining,
    });
  });

  drivers.slice(0, 14).forEach((d, idx) => {
    const daysRemaining = idx === 3 ? 18 : 240 + idx * 25;
    docs.push({
      id: `DOC-D-${String(idx + 1).padStart(3, "0")}`,
      entityType: "Driver",
      entityId: d.id,
      entityLabel: d.name,
      docType: "Driving Licence",
      documentNumber: d.licenseNumber,
      issuedDate: "2020-04-12",
      expiryDate: d.licenseExpiryDate,
      verificationStatus: daysRemaining <= 30 ? "Expiring Soon" : "Verified",
      daysRemaining,
    });
  });

  shipments.slice(0, 8).forEach((s, idx) => {
    docs.push({
      id: `DOC-S-${String(idx + 1).padStart(3, "0")}`,
      entityType: "Shipment",
      entityId: s.id,
      entityLabel: `${s.id} (${s.origin}–${s.destination})`,
      docType: "E-Way Bill",
      documentNumber: `EWB-${3310004800 + idx * 71}`,
      issuedDate: s.createdDate.slice(0, 10),
      expiryDate: s.expectedDeliveryDate.slice(0, 10),
      verificationStatus: "Verified",
      daysRemaining: 4 + idx,
    });
  });

  return docs;
}

export function generateVendors(): VendorRecord[] {
  return [
    { id: "VND-01", name: "TVS Commercial Service Network", category: "Service Workshop", city: "Bengaluru", gstin: "29AABCT1240D1Z8", contactPerson: "Subash Rao", phone: "+91 80 4120 8821", slaScore: 96, monthlySpendInr: 485000, activeContracts: 3, status: "Active" },
    { id: "VND-02", name: "Sri Sai Heavy Fleet Care", category: "Service Workshop", city: "Hyderabad", gstin: "36AAACS8810F1Z2", contactPerson: "Mahesh Reddy", phone: "+91 40 2781 4410", slaScore: 92, monthlySpendInr: 312000, activeContracts: 2, status: "Active" },
    { id: "VND-03", name: "Southern Highway Express Partners", category: "Transport Partner", city: "Chennai", gstin: "33AABCS4412K1Z5", contactPerson: "Senthil Kumar", phone: "+91 44 2650 9120", slaScore: 94, monthlySpendInr: 920000, activeContracts: 4, status: "Active" },
    { id: "VND-04", name: "IOCL Fleet Card & Toll Solutions", category: "Fuel & Toll", city: "Chennai", gstin: "33AAACI1681G1Z9", contactPerson: "Deepa Nair", phone: "+91 44 2815 3390", slaScore: 98, monthlySpendInr: 1840000, activeContracts: 2, status: "Active" },
    { id: "VND-05", name: "SnowLine Cold Chain Logistics", category: "Cold Chain Partner", city: "Coimbatore", gstin: "33AABCS9012M1Z1", contactPerson: "Vikram Menon", phone: "+91 422 248 7710", slaScore: 89, monthlySpendInr: 410000, activeContracts: 2, status: "Under Review" },
    { id: "VND-06", name: "Western Corridor Freight Lines", category: "Transport Partner", city: "Pune", gstin: "27AAACW7120E1Z4", contactPerson: "Prakash Kulkarni", phone: "+91 20 2612 9088", slaScore: 91, monthlySpendInr: 685000, activeContracts: 3, status: "Active" },
    { id: "VND-07", name: "Apex Auto Diagnostics Hosur", category: "Service Workshop", city: "Hosur", gstin: "33AAACA5104P1Z7", contactPerson: "Arjun Shetty", phone: "+91 4344 241 660", slaScore: 86, monthlySpendInr: 195000, activeContracts: 1, status: "On Hold" },
  ];
}

export function generateComplaints(shipments: Shipment[]): CustomerComplaint[] {
  const delayed = shipments.filter((s) => s.status === "Delayed").slice(0, 5);
  return delayed.map((s, i) => ({
    id: `CMP-${String(101 + i)}`,
    shipmentId: s.id,
    customerName: s.customerName,
    issueType: i % 2 === 0 ? "Delivery Delay" : "Missing POD",
    description: `Consignee requested revised ETA window for ${s.origin} to ${s.destination} shipment.`,
    status: i < 2 ? "Open" : i < 4 ? "Under Review" : "Resolved",
    createdAtIso: daysAgoIso(i, -2),
  }));
}

export function generateApprovals(
  dispatches: DispatchRecord[],
  maintenance: MaintenanceRecord[]
): ApprovalRequest[] {
  const list: ApprovalRequest[] = [];
  dispatches
    .filter((d) => d.status === "Pending Approval")
    .slice(0, 4)
    .forEach((d, i) => {
      list.push({
        id: `APR-D-${i + 1}`,
        kind: "Dispatch",
        referenceId: d.id,
        title: `Dispatch approval for ${d.shipmentId} (${d.vehicleId})`,
        amountInr: null,
        requestedBy: d.assignedBy,
        requestedAtIso: d.createdAtIso,
        status: "Pending",
      });
    });

  maintenance
    .filter((m) => m.costInr > 22000 && m.status !== "Completed")
    .slice(0, 4)
    .forEach((m, i) => {
      list.push({
        id: `APR-M-${i + 1}`,
        kind: "Maintenance",
        referenceId: m.id,
        title: `${m.type} on ${m.vehicleId}`,
        amountInr: m.costInr,
        requestedBy: "Workshop Desk",
        requestedAtIso: m.scheduledDate,
        status: "Pending",
      });
    });

  return list;
}

export function generateAuditLogs(): AuditLogEntry[] {
  return [
    { id: "LOG-101", timestampIso: daysAgoIso(0, -0.5), actor: "Raghav Venkat", role: "Admin", module: "Control Tower", action: "Acknowledged critical incident INC-301", target: "INC-301" },
    { id: "LOG-102", timestampIso: daysAgoIso(0, -1.2), actor: "Ananya Rao", role: "Dispatcher", module: "Dispatch", action: "Created bulk dispatch batch for South Corridor", target: "DSP-201" },
    { id: "LOG-103", timestampIso: daysAgoIso(0, -2.8), actor: "Raghav Venkat", role: "Admin", module: "Maintenance", action: "Approved brake overhaul estimate", target: "MNT-004" },
    { id: "LOG-104", timestampIso: daysAgoIso(0, -4.1), actor: "Karthik Ops Lead", role: "Fleet Manager", module: "Fuel", action: "Flagged anomalous refill variance (+48%)", target: "FAN-101" },
    { id: "LOG-105", timestampIso: daysAgoIso(1, -2.0), actor: "Raghav Venkat", role: "Admin", module: "Settings", action: "Updated corridor speed alert threshold to 75 km/h", target: "Speed Policy" },
  ];
}

export function generateWebhooks(): WebhookEndpoint[] {
  return [
    { id: "WHK-01", name: "ERP Order Sync (SAP / Oracle)", url: "https://erp.example.internal/webhooks/fleetx-orders", events: ["shipment.delivered", "shipment.delayed"], active: true, lastDeliveryIso: daysAgoIso(0, -0.3), successRatePct: 99.4 },
    { id: "WHK-02", name: "E-Way Bill Compliance Listener", url: "https://compliance.example.internal/eway-hooks", events: ["dispatch.dispatched", "pod.captured"], active: true, lastDeliveryIso: daysAgoIso(0, -1.8), successRatePct: 98.1 },
    { id: "WHK-03", name: "Customer SMS Gateway Relay", url: "https://notify.example.internal/sms-dispatch", events: ["shipment.out_for_delivery"], active: false, lastDeliveryIso: daysAgoIso(2, -4), successRatePct: 95.0 },
  ];
}

export function generateHistoricalTrips(
  vehicles: Vehicle[],
  routes: FleetRoute[]
): HistoricalTripRecord[] {
  const routeMap = new Map(routes.map((r) => [r.id, r]));
  return vehicles.slice(0, 20).map((v, idx) => {
    const route = (v.currentRouteId && routeMap.get(v.currentRouteId)) || routes[idx % routes.length];
    const points = Array.from({ length: 16 }, (_, step) => {
      const progress = step / 15;
      const sampled = sampleAlongWaypoints(route.waypoints, progress);
      const isStop = step === 6 || step === 11;
      return {
        progress,
        coordinates: sampled.coordinates,
        speedKmh: step === 0 || step === 15 ? 0 : isStop ? 0 : 42 + ((idx + step * 5) % 28),
        timestampIso: daysAgoIso(1 + (idx % 4), -8 + step * 0.45),
        note:
          step === 0
            ? `Departed ${route.origin} Hub`
            : step === 15
            ? `Arrived at ${route.destination} Dock`
            : isStop
            ? `Scheduled checkpoint / rest halt`
            : undefined,
      };
    });
    return {
      id: `HTR-${String(101 + idx)}`,
      vehicleId: v.id,
      routeId: route.id,
      dateStr: daysAgoIso(1 + (idx % 4)).slice(0, 10),
      startLocation: route.origin,
      endLocation: route.destination,
      distanceKm: route.totalDistanceKm,
      durationMin: route.estimatedDurationMin,
      stopsCount: 2,
      deviationsCount: idx % 5 === 0 ? 1 : 0,
      points,
    };
  });
}
