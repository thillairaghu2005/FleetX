import type { FleetRoute, RouteStatus, RouteStop } from "@/types/fleet";
import {
  buildCorridorWaypoints,
  CITY_MAP,
  createRng,
  polylineLengthKm,
} from "./geo";

const ROUTE_SPECS: Array<{
  origin: string;
  stops: string[];
  destination: string;
  corridor: string;
}> = [
  { origin: "Chennai", stops: ["Vellore", "Hosur"], destination: "Bengaluru", corridor: "NH-48 Express" },
  { origin: "Bengaluru", stops: ["Hosur", "Vellore"], destination: "Chennai", corridor: "NH-48 Return" },
  { origin: "Chennai", stops: ["Nellore", "Vijayawada"], destination: "Hyderabad", corridor: "Coastal-Deccan" },
  { origin: "Hyderabad", stops: ["Kurnool"], destination: "Bengaluru", corridor: "NH-44 South" },
  { origin: "Bengaluru", stops: ["Kurnool"], destination: "Hyderabad", corridor: "NH-44 North" },
  { origin: "Chennai", stops: ["Puducherry", "Tiruchirappalli"], destination: "Madurai", corridor: "Delta Corridor" },
  { origin: "Chennai", stops: ["Vellore", "Salem", "Erode"], destination: "Coimbatore", corridor: "Kongu Trunk" },
  { origin: "Coimbatore", stops: ["Erode", "Salem", "Hosur"], destination: "Bengaluru", corridor: "West-TN Link" },
  { origin: "Coimbatore", stops: [], destination: "Kochi", corridor: "NH-544 Malnad" },
  { origin: "Kochi", stops: [], destination: "Thiruvananthapuram", corridor: "Kerala Coastal" },
  { origin: "Bengaluru", stops: [], destination: "Mysuru", corridor: "Expressway" },
  { origin: "Mysuru", stops: ["Erode"], destination: "Coimbatore", corridor: "Nilgiri Bypass" },
  { origin: "Chennai", stops: ["Nellore"], destination: "Vijayawada", corridor: "NH-16 Freight" },
  { origin: "Vijayawada", stops: [], destination: "Visakhapatnam", corridor: "Vizag Port Line" },
  { origin: "Hyderabad", stops: ["Vijayawada"], destination: "Visakhapatnam", corridor: "NH-65 East" },
  { origin: "Mumbai", stops: [], destination: "Pune", corridor: "Expressway Freight" },
  { origin: "Pune", stops: ["Hubballi"], destination: "Bengaluru", corridor: "NH-48 South" },
  { origin: "Bengaluru", stops: ["Hubballi", "Pune"], destination: "Mumbai", corridor: "NH-48 North" },
  { origin: "Mumbai", stops: ["Surat"], destination: "Ahmedabad", corridor: "West Industrial" },
  { origin: "Pune", stops: [], destination: "Nashik", corridor: "Sahyadri Link" },
  { origin: "Hyderabad", stops: [], destination: "Nagpur", corridor: "NH-44 Central" },
  { origin: "Nagpur", stops: ["Nashik"], destination: "Mumbai", corridor: "Samruddhi Line" },
  { origin: "Hyderabad", stops: [], destination: "Warangal", corridor: "Telangana Loop" },
  { origin: "Chennai", stops: [], destination: "Tirupati", corridor: "Cross-Border Shuttle" },
  { origin: "Tirupati", stops: ["Vellore"], destination: "Bengaluru", corridor: "Temple Belt" },
  { origin: "Madurai", stops: ["Tiruchirappalli"], destination: "Coimbatore", corridor: "South-West Arc" },
  { origin: "Madurai", stops: [], destination: "Thiruvananthapuram", corridor: "Southern Tip" },
  { origin: "Tiruchirappalli", stops: ["Salem"], destination: "Hosur", corridor: "Interior TN" },
  { origin: "Bengaluru", stops: [], destination: "Mangaluru", corridor: "Ghat Freight" },
  { origin: "Mangaluru", stops: [], destination: "Kochi", corridor: "NH-66 Coastal" },
  { origin: "Pune", stops: [], destination: "Hyderabad", corridor: "NH-65 Deccan" },
  { origin: "Ahmedabad", stops: ["Surat"], destination: "Mumbai", corridor: "GJ-MH Return" },
  { origin: "Chennai", stops: [], destination: "Puducherry", corridor: "ECR Shuttle" },
  { origin: "Chennai", stops: [], destination: "Vellore", corridor: "Leather Belt" },
  { origin: "Bengaluru", stops: [], destination: "Hosur", corridor: "Auto Cluster" },
  { origin: "Salem", stops: [], destination: "Erode", corridor: "Textile Loop" },
  { origin: "Coimbatore", stops: [], destination: "Salem", corridor: "NH-544 East" },
  { origin: "Vijayawada", stops: [], destination: "Hyderabad", corridor: "NH-65 West" },
  { origin: "Visakhapatnam", stops: ["Vijayawada", "Nellore"], destination: "Chennai", corridor: "NH-16 South" },
  { origin: "Mumbai", stops: ["Pune"], destination: "Hyderabad", corridor: "BOM-HYD Trunk" },
  { origin: "Nagpur", stops: ["Hyderabad"], destination: "Bengaluru", corridor: "Central Spine" },
  { origin: "Ahmedabad", stops: ["Pune"], destination: "Bengaluru", corridor: "Long Haul West" },
  { origin: "Kochi", stops: ["Coimbatore", "Salem"], destination: "Chennai", corridor: "KL-TN Direct" },
  { origin: "Madurai", stops: ["Tiruchirappalli", "Puducherry"], destination: "Chennai", corridor: "South-North TN" },
  { origin: "Hosur", stops: ["Salem"], destination: "Coimbatore", corridor: "EV Corridor" },
  { origin: "Nellore", stops: [], destination: "Tirupati", corridor: "AP Coastal Spur" },
  { origin: "Hubballi", stops: [], destination: "Mangaluru", corridor: "Malnad Connector" },
  { origin: "Warangal", stops: ["Vijayawada"], destination: "Visakhapatnam", corridor: "East Telangana" },
  { origin: "Surat", stops: ["Nashik"], destination: "Pune", corridor: "Bypass Corridor" },
  { origin: "Thiruvananthapuram", stops: ["Kochi"], destination: "Coimbatore", corridor: "Malabar Return" },
];

export function generateRoutes(): FleetRoute[] {
  const rng = createRng(1004);
  return ROUTE_SPECS.map((spec, i) => {
    const id = `RT-${String(i + 1).padStart(3, "0")}`;
    const originCity = CITY_MAP[spec.origin];
    const destCity = CITY_MAP[spec.destination];
    const stopCities = spec.stops.map((name) => CITY_MAP[name]);
    const controls = [
      { lat: originCity.lat, lng: originCity.lng },
      ...stopCities.map((c) => ({ lat: c.lat, lng: c.lng })),
      { lat: destCity.lat, lng: destCity.lng },
    ];
    const waypoints = buildCorridorWaypoints(controls, 8, 0.06 + rng() * 0.05);
    const totalDistanceKm = Math.max(48, polylineLengthKm(waypoints));
    const avgSpeedKmh = 46 + Math.round(rng() * 14);
    const estimatedDurationMin = Math.round((totalDistanceKm / avgSpeedKmh) * 60);
    const actualDistanceKm = Math.round(
      totalDistanceKm * (0.98 + rng() * 0.07)
    );

    const stopList: RouteStop[] = stopCities.map((c, idx) => {
      const frac = (idx + 1) / (stopCities.length + 1);
      return {
        name: c.name,
        coordinates: { lat: c.lat, lng: c.lng },
        distanceFromStartKm: Math.round(totalDistanceKm * frac),
        etaOffsetMinutes: Math.round(estimatedDurationMin * frac),
      };
    });

    const statusRoll = rng();
    let status: RouteStatus = "Active";
    if (statusRoll > 0.88) status = "Delayed";
    else if (statusRoll > 0.78) status = "Scheduled";
    else if (statusRoll > 0.68) status = "Completed";

    return {
      id,
      name: `${spec.origin} to ${spec.destination}`,
      code: `${originCity.code}-${destCity.code}-${String(i + 1).padStart(2, "0")}`,
      origin: spec.origin,
      destination: spec.destination,
      stops: stopList,
      waypoints,
      totalDistanceKm,
      actualDistanceKm,
      estimatedDurationMin,
      assignedVehicleIds: [],
      assignedDriverIds: [],
      shipmentCount: 0,
      onTimeRatePct: Number((84 + rng() * 15).toFixed(1)),
      status,
    };
  });
}
