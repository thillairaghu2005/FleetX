import type { FleetRoute, Vehicle, VehicleStatus } from "@/types/fleet";
import { createRng, sampleAlongWaypoints } from "./geo";

const STATUSES: VehicleStatus[] = [
  "In Transit",
  "In Transit",
  "In Transit",
  "Available",
  "Idle",
  "Maintenance",
  "Offline",
];

// Generates an isolated stress-test fleet (e.g., 250, 500, 750, 1000) without mutating the 100-vehicle base store
export function buildStressFleet(
  targetCount: number,
  baseVehicles: Vehicle[],
  routes: FleetRoute[]
): Vehicle[] {
  if (targetCount <= baseVehicles.length) return baseVehicles;
  const rng = createRng(9900 + targetCount);
  const extraCount = targetCount - baseVehicles.length;
  const extras: Vehicle[] = Array.from({ length: extraCount }, (_, i) => {
    const idx = baseVehicles.length + i;
    const template = baseVehicles[i % baseVehicles.length];
    const route = routes[idx % routes.length];
    const status = STATUSES[idx % STATUSES.length];
    const progress = Number((0.04 + rng() * 0.9).toFixed(4));
    const sampled = sampleAlongWaypoints(route.waypoints, progress);
    return {
      ...template,
      id: `STRESS-${String(idx + 1).padStart(4, "0")}`,
      registrationNumber: `ST-${String(10 + (idx % 89))}-XX-${1000 + (idx % 9000)}`,
      currentRouteId: route.id,
      status,
      coordinates: sampled.coordinates,
      heading: sampled.heading,
      speedKmh: status === "In Transit" ? 40 + Math.round(rng() * 35) : 0,
      routeProgress: progress,
      currentLocationName: `Corridor ${route.code}`,
    };
  });
  return [...baseVehicles, ...extras];
}

export function advanceStressFleet(
  fleet: Vehicle[],
  routes: FleetRoute[]
): Vehicle[] {
  const routeMap = new Map(routes.map((r) => [r.id, r]));
  return fleet.map((v) => {
    if (v.status !== "In Transit" || !v.currentRouteId) return v;
    const route = routeMap.get(v.currentRouteId);
    if (!route || route.waypoints.length < 2) return v;
    const next = v.routeProgress + 0.014;
    const wrapped = next >= 1 ? next - 1 : next;
    const sampled = sampleAlongWaypoints(route.waypoints, wrapped);
    return {
      ...v,
      coordinates: sampled.coordinates,
      heading: sampled.heading,
      routeProgress: Number(wrapped.toFixed(4)),
    };
  });
}
