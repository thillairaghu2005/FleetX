import type {
  Driver,
  DriverBehaviourProfile,
  FastagTransaction,
  FleetRoute,
  FuelAnomaly,
  FuelTransaction,
  IncidentRecord,
  MaintenanceRecord,
  MaintenanceType,
  Shipment,
  Vehicle,
  VehicleHealthPrediction,
} from "@/types/fleet";
import { daysAgoIso } from "./geo";

// ============================================================
// 1. Predictive Maintenance Intelligence (Deterministic Explainable)
// ============================================================
export function computePredictiveHealth(
  vehicles: Vehicle[],
  maintenance: MaintenanceRecord[]
): VehicleHealthPrediction[] {
  const maintByVeh = new Map<string, MaintenanceRecord[]>();
  maintenance.forEach((m) => {
    const arr = maintByVeh.get(m.vehicleId) ?? [];
    arr.push(m);
    maintByVeh.set(m.vehicleId, arr);
  });

  return vehicles.map((v, idx) => {
    const recs = maintByVeh.get(v.id) ?? [];
    const hasOverdue = recs.some((r) => r.status === "Overdue");
    const inShop = v.status === "Maintenance";
    const ageYears = Math.max(1, 2026 - v.year);
    const kmFactor = Math.min(35, Math.round(v.mileageKm / 6500));

    const engineHealth = Math.max(
      34,
      Math.min(99, 98 - kmFactor - ageYears * 2 - (hasOverdue ? 14 : 0) - (idx % 7))
    );
    const batteryHealth = Math.max(
      38,
      Math.min(99, 96 - ageYears * 4 - (v.fuelType === "Electric" ? 4 : 0) - (inShop ? 12 : 0) - ((idx * 3) % 9))
    );
    const tyreHealth = Math.max(
      30,
      Math.min(98, 95 - Math.round(kmFactor * 1.15) - ((idx * 5) % 11))
    );
    const oilHealth = Math.max(
      28,
      Math.min(99, 94 - (hasOverdue ? 26 : 0) - ((idx * 7) % 18))
    );

    const overallHealth = Math.round(
      engineHealth * 0.34 + batteryHealth * 0.2 + tyreHealth * 0.24 + oilHealth * 0.22
    );
    const riskScore = Math.max(2, Math.min(98, 100 - overallHealth + (hasOverdue ? 12 : 0)));

    const riskLevel: VehicleHealthPrediction["riskLevel"] =
      riskScore >= 65
        ? "Critical"
        : riskScore >= 46
        ? "High"
        : riskScore >= 26
        ? "Moderate"
        : "Low";

    // Pick lowest health subsystem as predicted service
    const lowest = [
      { score: engineHealth, type: "Engine Service" as MaintenanceType, cost: 28500, reason: `Engine score at ${engineHealth}% with ${v.mileageKm.toLocaleString("en-IN")} km odometer` },
      { score: batteryHealth, type: "Battery Replacement" as MaintenanceType, cost: 14800, reason: `Battery pack health declined to ${batteryHealth}% (${v.year} model)` },
      { score: tyreHealth, type: "Tyre Replacement" as MaintenanceType, cost: 32000, reason: `Tread wear index projected at ${tyreHealth}%` },
      { score: oilHealth, type: "Oil Change" as MaintenanceType, cost: 5400, reason: `Oil degradation score ${oilHealth}%` },
    ].sort((a, b) => a.score - b.score)[0];

    const factors: string[] = [lowest.reason];
    if (hasOverdue) factors.push("Vehicle has an overdue maintenance work order");
    if (v.avgEfficiencyKmPerL < 5 && v.type !== "Heavy") {
      factors.push(`Fuel efficiency below class norm (${v.avgEfficiencyKmPerL} km/L)`);
    }
    if (inShop) factors.push("Currently flagged in Maintenance status");

    return {
      vehicleId: v.id,
      registrationNumber: v.registrationNumber,
      model: `${v.manufacturer} ${v.model}`,
      engineHealth,
      batteryHealth,
      tyreHealth,
      oilHealth,
      overallHealth,
      riskScore,
      riskLevel,
      predictedService: lowest.type,
      estimatedCostInr: lowest.cost + (v.type === "Heavy" ? 8000 : 0),
      dueInDays: riskScore >= 65 ? 3 : riskScore >= 46 ? 9 : riskScore >= 26 ? 24 : 58,
      factors,
    };
  });
}

// ============================================================
// 2. Driver Behaviour Analytics (Simulated Telemetry)
// ============================================================
export function computeDriverBehaviour(
  drivers: Driver[]
): DriverBehaviourProfile[] {
  return drivers.map((d, idx) => {
    const harshBrakingCount = (idx * 3) % 7;
    const rapidAccelCount = (idx * 5) % 9;
    const excessiveIdlingMin = 12 + ((idx * 11) % 68);
    const speedingCount = idx % 8 === 0 ? 3 : idx % 4 === 0 ? 1 : 0;

    // Transparent scoring formula: start at 100, deduct weighted simulated events
    const penalty =
      harshBrakingCount * 2.5 +
      rapidAccelCount * 1.8 +
      Math.round(excessiveIdlingMin / 15) * 1.5 +
      speedingCount * 5;
    const safetyScore = Math.max(58, Math.min(99, Math.round(100 - penalty)));
    const consistencyScore = Math.max(62, Math.min(99, Math.round(d.rating * 19.2 - harshBrakingCount)));

    const events = [
      ...(harshBrakingCount > 0
        ? [
            {
              id: `${d.id}-EV1`,
              type: "Harsh Braking" as const,
              location: `${d.baseCity} Bypass`,
              valueLabel: `${harshBrakingCount} events (-0.45g)`,
              timestampIso: daysAgoIso(0, -(idx % 5) - 1),
            },
          ]
        : []),
      ...(speedingCount > 0
        ? [
            {
              id: `${d.id}-EV2`,
              type: "Speeding" as const,
              location: "NH-48 Corridor",
              valueLabel: `${78 + (idx % 9)} km/h (limit 75 km/h)`,
              timestampIso: daysAgoIso(1, -(idx % 4)),
            },
          ]
        : []),
      {
        id: `${d.id}-EV3`,
        type: "Excessive Idling" as const,
        location: `${d.baseCity} Loading Dock`,
        valueLabel: `${excessiveIdlingMin} min engine idle`,
        timestampIso: daysAgoIso(1, -5),
      },
    ];

    return {
      driverId: d.id,
      harshBrakingCount,
      rapidAccelCount,
      excessiveIdlingMin,
      speedingCount,
      consistencyScore,
      safetyScore,
      events,
    };
  });
}

// ============================================================
// 3. Predictive Delivery Intelligence
// ============================================================
export interface ShipmentDelayPrediction {
  shipmentId: string;
  delayProbabilityPct: number;
  riskTier: "Low" | "Elevated" | "High";
  predictedWindow: string;
  riskFactors: string[];
}

export function computeShipmentRisk(
  shipments: Shipment[],
  routes: FleetRoute[],
  vehicles: Vehicle[]
): ShipmentDelayPrediction[] {
  const routeMap = new Map(routes.map((r) => [r.id, r]));
  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));

  return shipments
    .filter((s) => s.status !== "Delivered" && s.status !== "Cancelled")
    .slice(0, 80)
    .map((s) => {
      const route = routeMap.get(s.routeId);
      const veh = s.assignedVehicleId ? vehicleMap.get(s.assignedVehicleId) : undefined;
      let prob = 12;
      const factors: string[] = [];

      if (s.status === "Delayed") {
        prob += 68;
        factors.push("Shipment already flagged as Delayed");
      }
      if (route && route.status === "Delayed") {
        prob += 22;
        factors.push(`Corridor ${route.code} experiencing disruption`);
      }
      if (route && route.onTimeRatePct < 88) {
        prob += 14;
        factors.push(`Historical corridor SLA ${route.onTimeRatePct}%`);
      }
      if (veh && veh.fuelLevelPct < 30) {
        prob += 12;
        factors.push(`Assigned vehicle fuel low (${Math.round(veh.fuelLevelPct)}%)`);
      }
      if (!veh) {
        prob += 18;
        factors.push("No vehicle allocated yet");
      }
      if (s.weightKg > 9000) {
        prob += 8;
        factors.push("Heavy axle load speed cap");
      }

      const clamped = Math.min(96, prob);
      const riskTier = clamped >= 60 ? "High" : clamped >= 32 ? "Elevated" : "Low";
      if (factors.length === 0) factors.push("Corridor operating within nominal transit parameters");

      const exp = new Date(s.expectedDeliveryDate);
      const bufferHours = clamped >= 60 ? 5 : clamped >= 32 ? 2 : 0;
      const adj = new Date(exp.getTime() + bufferHours * 3600000);
      const predictedWindow = `${exp.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} (${
        bufferHours > 0 ? `+${bufferHours}h projected` : "On schedule"
      }) · est. ${adj.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}`;

      return {
        shipmentId: s.id,
        delayProbabilityPct: clamped,
        riskTier,
        predictedWindow,
        riskFactors: factors,
      };
    });
}

// ============================================================
// 4. Intelligent Route Optimization (Deterministic Comparison)
// ============================================================
export interface RouteOptimizationResult {
  routeId: string;
  originalDistanceKm: number;
  optimizedDistanceKm: number;
  distanceSavedKm: number;
  originalDurationMin: number;
  optimizedDurationMin: number;
  timeSavedMin: number;
  originalFuelLitres: number;
  optimizedFuelLitres: number;
  fuelSavedLitres: number;
  fuelCostSavedInr: number;
  recommendedVehicle: Vehicle | null;
  recommendedDriver: Driver | null;
  optimizedWaypoints: Array<{ lat: number; lng: number }>;
  reasons: string[];
}

export function optimizeRoutePlan(
  route: FleetRoute,
  vehicles: Vehicle[],
  drivers: Driver[],
  cargoWeightKg: number,
  priority: "Standard" | "Express" | "Cost-Saver"
): RouteOptimizationResult {
  const stopPenaltyFactor = route.stops.length > 1 ? 0.11 : 0.07;
  const priorityBoost = priority === "Express" ? 0.03 : priority === "Cost-Saver" ? 0.04 : 0.02;
  const reductionPct = Math.min(0.18, stopPenaltyFactor + priorityBoost);

  const originalDistanceKm = route.actualDistanceKm || route.totalDistanceKm;
  const optimizedDistanceKm = Math.round(originalDistanceKm * (1 - reductionPct));
  const distanceSavedKm = Math.max(4, originalDistanceKm - optimizedDistanceKm);

  const originalDurationMin = route.estimatedDurationMin;
  const timeReduction = priority === "Express" ? reductionPct + 0.05 : reductionPct;
  const optimizedDurationMin = Math.round(originalDurationMin * (1 - timeReduction));
  const timeSavedMin = Math.max(10, originalDurationMin - optimizedDurationMin);

  const candidateVehicles = vehicles
    .filter((v) => v.status !== "Maintenance" && v.status !== "Offline" && v.capacityKg >= cargoWeightKg)
    .sort((a, b) => b.avgEfficiencyKmPerL - a.avgEfficiencyKmPerL);
  const recommendedVehicle = candidateVehicles[0] ?? vehicles[0] ?? null;

  const recommendedDriver =
    (recommendedVehicle?.assignedDriverId &&
      drivers.find((d) => d.id === recommendedVehicle.assignedDriverId)) ||
    drivers.find((d) => d.status === "Available" || d.status === "On Duty") ||
    drivers[0] ||
    null;

  const eff = recommendedVehicle?.avgEfficiencyKmPerL ?? 6.2;
  const originalFuelLitres = Number((originalDistanceKm / Math.max(3, eff * 0.92)).toFixed(1));
  const optimizedFuelLitres = Number((optimizedDistanceKm / eff).toFixed(1));
  const fuelSavedLitres = Number(Math.max(1.5, originalFuelLitres - optimizedFuelLitres).toFixed(1));
  const fuelCostSavedInr = Math.round(fuelSavedLitres * 94.3);

  // Build smoothed direct/bypass optimized geometry
  const wps = route.waypoints;
  const optimizedWaypoints =
    wps.length > 4
      ? wps.map((p, idx) => {
          if (idx === 0 || idx === wps.length - 1) return p;
          const t = idx / (wps.length - 1);
          const start = wps[0];
          const end = wps[wps.length - 1];
          const straightLat = start.lat + (end.lat - start.lat) * t;
          const straightLng = start.lng + (end.lng - start.lng) * t;
          return {
            lat: Number((p.lat * 0.45 + straightLat * 0.55).toFixed(5)),
            lng: Number((p.lng * 0.45 + straightLng * 0.55).toFixed(5)),
          };
        })
      : wps;

  const reasons = [
    `Bypassed ${route.stops.length > 0 ? `${route.stops.length} urban choke-point detour(s)` : "sub-optimal highway loop"} along ${route.code}.`,
    recommendedVehicle
      ? `Paired ${recommendedVehicle.registrationNumber} (${recommendedVehicle.avgEfficiencyKmPerL} km/L, ${recommendedVehicle.capacityKg.toLocaleString("en-IN")} kg cap) for ${cargoWeightKg.toLocaleString("en-IN")} kg load.`
      : "Matched capacity-fit fleet unit.",
    recommendedDriver
      ? `Assigned ${recommendedDriver.name} (${recommendedDriver.rating.toFixed(2)} rating, ${recommendedDriver.status}).`
      : "Assigned available operator.",
  ];

  return {
    routeId: route.id,
    originalDistanceKm,
    optimizedDistanceKm,
    distanceSavedKm,
    originalDurationMin,
    optimizedDurationMin,
    timeSavedMin,
    originalFuelLitres,
    optimizedFuelLitres,
    fuelSavedLitres,
    fuelCostSavedInr,
    recommendedVehicle,
    recommendedDriver,
    optimizedWaypoints,
    reasons,
  };
}

// ============================================================
// 5. Fleet Financial Intelligence
// ============================================================
export interface FinancialSummary {
  totalRevenueInr: number;
  totalFuelExpenseInr: number;
  totalMaintenanceExpenseInr: number;
  totalTollExpenseInr: number;
  totalDriverExpenseInr: number;
  totalOperatingExpenseInr: number;
  netMarginInr: number;
  marginPct: number;
  costPerKmInr: number;
  costPerShipmentInr: number;
  revenuePerVehicleInr: number;
  monthlyMargins: Array<{
    month: string;
    revenueK: number;
    expenseK: number;
    marginK: number;
  }>;
  vehicleProfitability: Array<{
    vehicleId: string;
    registrationNumber: string;
    model: string;
    revenueInr: number;
    costInr: number;
    profitInr: number;
    marginPct: number;
  }>;
}

export function computeFinancialIntelligence(
  vehicles: Vehicle[],
  shipments: Shipment[],
  fuel: FuelTransaction[],
  maintenance: MaintenanceRecord[],
  fastag: FastagTransaction[]
): FinancialSummary {
  const totalFuelExpenseInr = fuel.reduce((s, f) => s + f.totalCostInr, 0);
  const totalMaintenanceExpenseInr = maintenance.reduce((s, m) => s + m.costInr, 0);
  const totalTollExpenseInr = fastag.reduce((s, t) => s + t.amountInr, 0) * 8; // scaled across 6 months
  const totalDriverExpenseInr = vehicles.length * 6 * 24500 * 0.75; // 75 drivers x 6 months allowance/salary share

  const totalOperatingExpenseInr = Math.round(
    totalFuelExpenseInr +
      totalMaintenanceExpenseInr +
      totalTollExpenseInr +
      totalDriverExpenseInr
  );

  // Freight fee ~ 4.2% of declared cargo value + base corridor haul fee
  const totalRevenueInr = Math.round(
    shipments
      .filter((s) => s.status !== "Cancelled")
      .reduce((s, sh) => s + sh.valueInr * 0.048 + sh.weightKg * 3.1, 0)
  );

  const netMarginInr = totalRevenueInr - totalOperatingExpenseInr;
  const marginPct = totalRevenueInr > 0 ? (netMarginInr / totalRevenueInr) * 100 : 0;

  const activeKm6M = vehicles.reduce((s, v) => s + v.mileageKm * 0.16, 0);
  const costPerKmInr = totalOperatingExpenseInr / Math.max(1, activeKm6M);
  const costPerShipmentInr = totalOperatingExpenseInr / Math.max(1, shipments.length);
  const revenuePerVehicleInr = totalRevenueInr / Math.max(1, vehicles.length);

  const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthlyMargins = months.map((m, idx) => {
    const weight = [0.14, 0.15, 0.16, 0.18, 0.18, 0.19][idx];
    const rev = Math.round((totalRevenueInr * weight) / 1000);
    const exp = Math.round((totalOperatingExpenseInr * weight) / 1000);
    return {
      month: m,
      revenueK: rev,
      expenseK: exp,
      marginK: rev - exp,
    };
  });

  const fuelByVeh = new Map<string, number>();
  fuel.forEach((f) =>
    fuelByVeh.set(f.vehicleId, (fuelByVeh.get(f.vehicleId) ?? 0) + f.totalCostInr)
  );
  const maintByVeh = new Map<string, number>();
  maintenance.forEach((m) =>
    maintByVeh.set(m.vehicleId, (maintByVeh.get(m.vehicleId) ?? 0) + m.costInr)
  );
  const revByVeh = new Map<string, number>();
  shipments.forEach((s) => {
    if (s.assignedVehicleId && s.status !== "Cancelled") {
      revByVeh.set(
        s.assignedVehicleId,
        (revByVeh.get(s.assignedVehicleId) ?? 0) + s.valueInr * 0.048 + s.weightKg * 3.1
      );
    }
  });

  const vehicleProfitability = vehicles.slice(0, 20).map((v) => {
    const rev = Math.round(revByVeh.get(v.id) ?? totalRevenueInr / vehicles.length);
    const cost = Math.round(
      (fuelByVeh.get(v.id) ?? 0) + (maintByVeh.get(v.id) ?? 0) + 125000
    );
    const profit = rev - cost;
    return {
      vehicleId: v.id,
      registrationNumber: v.registrationNumber,
      model: `${v.manufacturer} ${v.model}`,
      revenueInr: rev,
      costInr: cost,
      profitInr: profit,
      marginPct: rev > 0 ? Number(((profit / rev) * 100).toFixed(1)) : 0,
    };
  });

  return {
    totalRevenueInr,
    totalFuelExpenseInr,
    totalMaintenanceExpenseInr,
    totalTollExpenseInr,
    totalDriverExpenseInr,
    totalOperatingExpenseInr,
    netMarginInr,
    marginPct,
    costPerKmInr,
    costPerShipmentInr,
    revenuePerVehicleInr,
    monthlyMargins,
    vehicleProfitability,
  };
}

// ============================================================
// 6. FleetX AI Copilot — Deterministic Dataset Query Engine
// ============================================================
export interface CopilotResponse {
  title: string;
  summary: string;
  bullets: string[];
  links: Array<{ label: string; href: string }>;
}

export function answerCopilotQuery(
  rawQuery: string,
  data: {
    vehicles: Vehicle[];
    drivers: Driver[];
    shipments: Shipment[];
    routes: FleetRoute[];
    maintenance: MaintenanceRecord[];
    fuel: FuelTransaction[];
    incidents: IncidentRecord[];
    fuelAnomalies: FuelAnomaly[];
    fastag: FastagTransaction[];
  }
): CopilotResponse {
  const q = rawQuery.toLowerCase();

  if (q.includes("maintenance") || q.includes("repair") || q.includes("health")) {
    const spendMap = new Map<string, number>();
    data.maintenance.forEach((m) =>
      spendMap.set(m.vehicleId, (spendMap.get(m.vehicleId) ?? 0) + m.costInr)
    );
    const top = Array.from(spendMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, cost]) => {
        const v = data.vehicles.find((vh) => vh.id === id);
        return `${v?.registrationNumber ?? id} (${v?.model ?? "Unit"}): ₹${cost.toLocaleString("en-IN")}`;
      });
    const overdue = data.maintenance.filter((m) => m.status === "Overdue").length;
    return {
      title: "Maintenance Cost & Predictive Health Summary",
      summary: `Total maintenance spend across ${data.maintenance.length} work orders is ₹${data.maintenance
        .reduce((s, m) => s + m.costInr, 0)
        .toLocaleString("en-IN")}, with ${overdue} overdue service orders.`,
      bullets: top,
      links: [
        { label: "Open Maintenance & Health", href: "/maintenance" },
        { label: "Open Control Tower", href: "/control-tower" },
      ],
    };
  }

  if (q.includes("delay") || q.includes("late") || q.includes("risk")) {
    const delayed = data.shipments.filter((s) => s.status === "Delayed");
    return {
      title: "Delayed Shipments Analysis",
      summary: `There are currently ${delayed.length} delayed shipments out of ${data.shipments.length} total orders.`,
      bullets: delayed
        .slice(0, 5)
        .map((s) => `${s.id} (${s.origin} to ${s.destination}) — ${s.customerName}`),
      links: [
        { label: "View Delayed Shipments", href: "/shipments" },
        { label: "Open What-If Simulator", href: "/simulator" },
      ],
    };
  }

  if (q.includes("summar") || q.includes("month") || q.includes("overview")) {
    // Let summary queries fall through directly to the executive summary below
  } else if (q.includes("driver") || q.includes("safety") || q.includes("best delivery")) {
    const top = [...data.drivers].sort((a, b) => b.rating - a.rating).slice(0, 5);
    return {
      title: "Top Performing Drivers",
      summary: `Evaluated across ${data.drivers.length} active roster drivers. Average fleet rating is ${(
        data.drivers.reduce((s, d) => s + d.rating, 0) / Math.max(1, data.drivers.length)
      ).toFixed(2)} / 5.0.`,
      bullets: top.map(
        (d) =>
          `${d.name} (${d.baseCity}) — Rating ${d.rating.toFixed(2)}, ${d.completedDeliveries}/${d.totalTrips} completed`
      ),
      links: [{ label: "Open Driver Directory", href: "/drivers" }],
    };
  }

  if (q.includes("fuel") || q.includes("consumption") || q.includes("theft") || q.includes("anomal")) {
    const litresByVeh = new Map<string, number>();
    data.fuel.forEach((f) =>
      litresByVeh.set(
        f.registrationNumber,
        (litresByVeh.get(f.registrationNumber) ?? 0) + f.quantityLitres
      )
    );
    const top = Array.from(litresByVeh.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([plate, l]) => `${plate}: ${Math.round(l).toLocaleString("en-IN")} L consumed`);
    return {
      title: "Fuel Consumption & Anomaly Report",
      summary: `${data.fuel.length} fuel refills logged totaling ₹${data.fuel
        .reduce((s, f) => s + f.totalCostInr, 0)
        .toLocaleString("en-IN")}. ${data.fuelAnomalies.filter((a) => a.status === "Flagged").length} anomalies flagged for review.`,
      bullets: top,
      links: [{ label: "Open Fuel & Anomalies", href: "/fuel" }],
    };
  }

  if (q.includes("underutilized") || q.includes("idle") || q.includes("available")) {
    const idleOrAvail = data.vehicles.filter(
      (v) => v.status === "Idle" || v.status === "Available"
    );
    return {
      title: "Underutilized & Available Vehicles",
      summary: `${idleOrAvail.length} vehicles are currently Idle (${
        data.vehicles.filter((v) => v.status === "Idle").length
      }) or Available (${
        data.vehicles.filter((v) => v.status === "Available").length
      }) and ready for dispatch.`,
      bullets: idleOrAvail
        .slice(0, 5)
        .map((v) => `${v.registrationNumber} (${v.type}) — ${v.status} at ${v.currentLocationName}`),
      links: [
        { label: "Open Dispatch Board", href: "/dispatch" },
        { label: "Open Live Fleet", href: "/live-fleet" },
      ],
    };
  }

  if (q.includes("route") || q.includes("corridor") || q.includes("optimi")) {
    const lowSla = [...data.routes]
      .sort((a, b) => a.onTimeRatePct - b.onTimeRatePct)
      .slice(0, 5);
    return {
      title: "Corridor Efficiency & Optimization Opportunities",
      summary: `Tracked across ${data.routes.length} active Indian highway corridors. Lowest-SLA routes benefit most from stop consolidation.`,
      bullets: lowSla.map(
        (r) =>
          `${r.code} (${r.name}) — ${r.onTimeRatePct}% on-time, ${r.totalDistanceKm} km, ${r.shipmentCount} shipments`
      ),
      links: [{ label: "Open Route Optimizer", href: "/route-optimization" }],
    };
  }

  if (q.includes("financ") || q.includes("margin") || q.includes("cost") || q.includes("profit")) {
    const fin = computeFinancialIntelligence(
      data.vehicles,
      data.shipments,
      data.fuel,
      data.maintenance,
      data.fastag
    );
    return {
      title: "Fleet Financial Intelligence Snapshot",
      summary: `Estimated 6-month operating revenue is ₹${fin.totalRevenueInr.toLocaleString("en-IN")} against ₹${fin.totalOperatingExpenseInr.toLocaleString("en-IN")} expenses (${fin.marginPct.toFixed(1)}% operating margin).`,
      bullets: [
        `Cost per km: ₹${fin.costPerKmInr.toFixed(2)}`,
        `Cost per shipment: ₹${Math.round(fin.costPerShipmentInr).toLocaleString("en-IN")}`,
        `Fuel spend: ₹${fin.totalFuelExpenseInr.toLocaleString("en-IN")}`,
        `Maintenance spend: ₹${fin.totalMaintenanceExpenseInr.toLocaleString("en-IN")}`,
      ],
      links: [{ label: "Open Financial Intelligence", href: "/financials" }],
    };
  }

  // Default executive monthly summary
  const inTransit = data.vehicles.filter((v) => v.status === "In Transit").length;
  const delivered = data.shipments.filter((s) => s.status === "Delivered");
  const onTimePct =
    delivered.length > 0
      ? ((delivered.filter((s) => s.onTime === true).length / delivered.length) * 100).toFixed(1)
      : "0.0";
  const openInc = data.incidents.filter((i) => i.status !== "Resolved").length;

  return {
    title: "FleetX Monthly Operations Summary",
    summary: `Live dataset status across ${data.vehicles.length} vehicles, ${data.drivers.length} drivers, ${data.shipments.length} shipments, and ${data.routes.length} routes.`,
    bullets: [
      `${inTransit} vehicles currently In Transit (Simulated Demo Tracking)`,
      `${onTimePct}% on-time delivery across ${delivered.length} completed shipments`,
      `${openInc} active operational incidents requiring attention`,
      `${data.maintenance.filter((m) => m.status === "Overdue").length} overdue maintenance work orders`,
    ],
    links: [
      { label: "Open Control Tower", href: "/control-tower" },
      { label: "Open Overview", href: "/dashboard" },
    ],
  };
}
