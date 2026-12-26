import type { LatLng } from "@/types/fleet";

export interface CityHub {
  name: string;
  state: string;
  code: string;
  lat: number;
  lng: number;
}

export const CITY_HUBS: CityHub[] = [
  { name: "Chennai", state: "TN", code: "MAA", lat: 13.0827, lng: 80.2707 },
  { name: "Bengaluru", state: "KA", code: "BLR", lat: 12.9716, lng: 77.5946 },
  { name: "Hyderabad", state: "TS", code: "HYD", lat: 17.385, lng: 78.4867 },
  { name: "Coimbatore", state: "TN", code: "CJB", lat: 11.0168, lng: 76.9558 },
  { name: "Hosur", state: "TN", code: "HSR", lat: 12.7409, lng: 77.8253 },
  { name: "Vellore", state: "TN", code: "VLR", lat: 12.9165, lng: 79.1325 },
  { name: "Salem", state: "TN", code: "SLM", lat: 11.6643, lng: 78.146 },
  { name: "Madurai", state: "TN", code: "IXM", lat: 9.9252, lng: 78.1198 },
  { name: "Tiruchirappalli", state: "TN", code: "TRZ", lat: 10.7905, lng: 78.7047 },
  { name: "Kochi", state: "KL", code: "COK", lat: 9.9312, lng: 76.2673 },
  { name: "Thiruvananthapuram", state: "KL", code: "TRV", lat: 8.5241, lng: 76.9366 },
  { name: "Mysuru", state: "KA", code: "MYQ", lat: 12.2958, lng: 76.6394 },
  { name: "Mangaluru", state: "KA", code: "IXE", lat: 12.9141, lng: 74.856 },
  { name: "Hubballi", state: "KA", code: "HBX", lat: 15.3647, lng: 75.124 },
  { name: "Vijayawada", state: "AP", code: "VGA", lat: 16.5062, lng: 80.648 },
  { name: "Visakhapatnam", state: "AP", code: "VTZ", lat: 17.6868, lng: 83.2185 },
  { name: "Tirupati", state: "AP", code: "TIR", lat: 13.6288, lng: 79.4192 },
  { name: "Nellore", state: "AP", code: "NLR", lat: 14.4426, lng: 79.9865 },
  { name: "Mumbai", state: "MH", code: "BOM", lat: 19.076, lng: 72.8777 },
  { name: "Pune", state: "MH", code: "PNQ", lat: 18.5204, lng: 73.8567 },
  { name: "Nashik", state: "MH", code: "ISK", lat: 19.9975, lng: 73.7898 },
  { name: "Nagpur", state: "MH", code: "NAG", lat: 21.1458, lng: 79.0882 },
  { name: "Ahmedabad", state: "GJ", code: "AMD", lat: 23.0225, lng: 72.5714 },
  { name: "Surat", state: "GJ", code: "STV", lat: 21.1702, lng: 72.8311 },
  { name: "Puducherry", state: "PY", code: "PNY", lat: 11.9416, lng: 79.8083 },
  { name: "Erode", state: "TN", code: "ERD", lat: 11.341, lng: 77.7172 },
  { name: "Kurnool", state: "AP", code: "KJB", lat: 15.8281, lng: 78.0373 },
  { name: "Warangal", state: "TS", code: "WGC", lat: 17.9689, lng: 79.5941 },
];

export const CITY_MAP: Record<string, CityHub> = Object.fromEntries(
  CITY_HUBS.map((c) => [c.name, c])
);

// Deterministic Mulberry32 PRNG so every render/reload uses identical demo data
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function bearingDeg(a: LatLng, b: LatLng): number {
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// Interpolate a smooth curved highway-like polyline between control points
export function buildCorridorWaypoints(
  controls: LatLng[],
  stepsPerSegment = 8,
  curveBias = 0.08
): LatLng[] {
  const out: LatLng[] = [];
  for (let i = 0; i < controls.length - 1; i++) {
    const p0 = controls[i];
    const p1 = controls[i + 1];
    const dx = p1.lng - p0.lng;
    const dy = p1.lat - p0.lat;
    const perpLat = -dx * curveBias * (i % 2 === 0 ? 1 : -1);
    const perpLng = dy * curveBias * (i % 2 === 0 ? 1 : -1);
    for (let s = 0; s < stepsPerSegment; s++) {
      const t = s / stepsPerSegment;
      const arch = Math.sin(t * Math.PI);
      out.push({
        lat: Number((p0.lat + dy * t + perpLat * arch).toFixed(5)),
        lng: Number((p0.lng + dx * t + perpLng * arch).toFixed(5)),
      });
    }
  }
  out.push(controls[controls.length - 1]);
  return out;
}

// Sample position and heading along polyline at progress t in [0, 1]
export function sampleAlongWaypoints(
  waypoints: LatLng[],
  progress: number
): { coordinates: LatLng; heading: number } {
  if (waypoints.length === 0) {
    return { coordinates: { lat: 13.0827, lng: 80.2707 }, heading: 0 };
  }
  if (waypoints.length === 1) {
    return { coordinates: waypoints[0], heading: 0 };
  }
  const clamped = Math.max(0, Math.min(1, progress));
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const d = haversineKm(waypoints[i], waypoints[i + 1]);
    segLengths.push(d);
    total += d;
  }
  if (total === 0) return { coordinates: waypoints[0], heading: 0 };
  const target = clamped * total;
  let acc = 0;
  for (let i = 0; i < segLengths.length; i++) {
    const nextAcc = acc + segLengths[i];
    if (target <= nextAcc || i === segLengths.length - 1) {
      const localT = segLengths[i] === 0 ? 0 : (target - acc) / segLengths[i];
      const a = waypoints[i];
      const b = waypoints[i + 1];
      return {
        coordinates: {
          lat: Number((a.lat + (b.lat - a.lat) * localT).toFixed(5)),
          lng: Number((a.lng + (b.lng - a.lng) * localT).toFixed(5)),
        },
        heading: Math.round(bearingDeg(a, b)),
      };
    }
    acc = nextAcc;
  }
  return { coordinates: waypoints[waypoints.length - 1], heading: 0 };
}

export function polylineLengthKm(waypoints: LatLng[]): number {
  let sum = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    sum += haversineKm(waypoints[i], waypoints[i + 1]);
  }
  return Math.round(sum * 1.12); // slight road-winding multiplier
}

// Reference timestamp for deterministic demo data (Asia/Kolkata: 26 Dec 2026 16:30 IST)
export const DEMO_NOW_ISO = "2026-12-26T11:00:00.000Z";
export const DEMO_NOW_MS = Date.parse(DEMO_NOW_ISO);

export function daysAgoIso(days: number, hourOffset = 0): string {
  return new Date(
    DEMO_NOW_MS - days * 86400000 + hourOffset * 3600000
  ).toISOString();
}
