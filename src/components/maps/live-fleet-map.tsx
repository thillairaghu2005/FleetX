"use client";

import * as React from "react";
import L from "leaflet";
import type {
  FleetRoute,
  GeofenceZone,
  HistoricalTripRecord,
  Vehicle,
} from "@/types/fleet";

const STATUS_COLOR: Record<Vehicle["status"], string> = {
  "In Transit": "#172B4D",
  Idle: "#64748B",
  Available: "#2F6F55",
  Maintenance: "#A16207",
  Offline: "#9AA0A8",
};

// Bounded icon cache keyed by quantized heading (15-deg buckets) + state flags
const ICON_CACHE = new Map<string, L.DivIcon>();

function getCachedVehicleIcon(
  vehicle: Vehicle,
  selected: boolean,
  emergency: boolean,
  deviated: boolean
): L.DivIcon {
  const headingBucket = Math.round(vehicle.heading / 15) * 15;
  const key = `${vehicle.status}_${headingBucket}_${selected ? 1 : 0}_${emergency ? 1 : 0}_${deviated ? 1 : 0}`;
  const hit = ICON_CACHE.get(key);
  if (hit) return hit;

  const color = emergency
    ? "#991B1B"
    : deviated
    ? "#A16207"
    : STATUS_COLOR[vehicle.status];
  const size = selected ? 30 : 22;
  const ring = selected
    ? `<circle cx="16" cy="16" r="14" fill="${color}" fill-opacity="0.18" stroke="${color}" stroke-width="1.6"/>`
    : emergency
    ? `<circle cx="16" cy="16" r="13" fill="#991B1B" fill-opacity="0.15" stroke="#991B1B" stroke-width="1.4"/>`
    : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">${ring}<g transform="rotate(${headingBucket} 16 16)"><path d="M16 6L23 23L16 19.5L9 23L16 6Z" fill="${color}" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round"/></g></svg>`;

  const icon = L.divIcon({
    html: svg,
    className: "fleetx-vehicle-marker",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
  ICON_CACHE.set(key, icon);
  return icon;
}

export function LiveFleetMap({
  vehicles,
  routes,
  geofences = [],
  showGeofences = false,
  showHeatmap = false,
  clusterMode = false,
  emergencyVehicleIds = [],
  deviatedVehicleIds = [],
  selectedVehicleId,
  onSelectVehicle,
  playbackTrip = null,
  playbackStepIndex = 0,
}: {
  vehicles: Vehicle[];
  routes: FleetRoute[];
  geofences?: GeofenceZone[];
  showGeofences?: boolean;
  showHeatmap?: boolean;
  clusterMode?: boolean;
  emergencyVehicleIds?: string[];
  deviatedVehicleIds?: string[];
  selectedVehicleId: string | null;
  onSelectVehicle: (id: string) => void;
  playbackTrip?: HistoricalTripRecord | null;
  playbackStepIndex?: number;
}) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<L.Map | null>(null);
  const canvasRendererRef = React.useRef<L.Canvas | null>(null);
  const markersRef = React.useRef<Map<string, L.Marker | L.CircleMarker>>(new Map());
  const markerKindRef = React.useRef<Map<string, string>>(new Map());
  const routeLayerRef = React.useRef<L.LayerGroup | null>(null);
  const overlayLayerRef = React.useRef<L.LayerGroup | null>(null);
  const playbackLayerRef = React.useRef<L.LayerGroup | null>(null);
  const onSelectRef = React.useRef(onSelectVehicle);
  React.useEffect(() => {
    onSelectRef.current = onSelectVehicle;
  }, [onSelectVehicle]);

  React.useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const canvasRenderer = L.canvas({ padding: 0.4 });
    canvasRendererRef.current = canvasRenderer;

    const map = L.map(containerRef.current, {
      center: [14.2, 78.2],
      zoom: 6,
      zoomControl: true,
      preferCanvas: true,
      renderer: canvasRenderer,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
      className: "fleetx-osm-tiles",
    }).addTo(map);

    routeLayerRef.current = L.layerGroup().addTo(map);
    overlayLayerRef.current = L.layerGroup().addTo(map);
    playbackLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = setTimeout(() => map.invalidateSize(), 150);

    return () => {
      clearTimeout(timer);
      for (const m of markersRef.current.values()) m.remove();
      markersRef.current.clear();
      markerKindRef.current.clear();
      map.remove();
      mapRef.current = null;
      canvasRendererRef.current = null;
      routeLayerRef.current = null;
      overlayLayerRef.current = null;
      playbackLayerRef.current = null;
    };
  }, []);

  // High-performance marker reconciliation:
  // - <= 220 vehicles: cached SVG DivIcon chevrons
  // - > 220 vehicles: zero-DOM L.CircleMarker on shared L.Canvas renderer
  React.useEffect(() => {
    const map = mapRef.current;
    const renderer = canvasRendererRef.current;
    if (!map || !renderer) return;

    if (playbackTrip || clusterMode) {
      for (const m of markersRef.current.values()) m.remove();
      markersRef.current.clear();
      markerKindRef.current.clear();
      return;
    }

    const useCanvasMode = vehicles.length > 220;
    const visibleIds = new Set(vehicles.map((v) => v.id));

    for (const [id, marker] of markersRef.current.entries()) {
      const expectedMode = useCanvasMode ? "canvas" : "dom";
      if (!visibleIds.has(id) || markerKindRef.current.get(id) !== expectedMode) {
        marker.remove();
        markersRef.current.delete(id);
        markerKindRef.current.delete(id);
      }
    }

    const emergSet = new Set(emergencyVehicleIds);
    const devSet = new Set(deviatedVehicleIds);

    for (const v of vehicles) {
      const isSelected = v.id === selectedVehicleId;
      const isEmerg = emergSet.has(v.id);
      const isDev = devSet.has(v.id);
      const latLng: L.LatLngExpression = [v.coordinates.lat, v.coordinates.lng];
      const existing = markersRef.current.get(v.id);

      if (useCanvasMode) {
        const fillColor = isEmerg
          ? "#991B1B"
          : isDev
          ? "#A16207"
          : STATUS_COLOR[v.status];
        if (existing && existing instanceof L.CircleMarker) {
          existing.setLatLng(latLng);
          existing.setStyle({
            radius: isSelected ? 7 : 4.5,
            fillColor,
            color: isSelected ? "#172B4D" : "#FFFFFF",
            weight: isSelected ? 2 : 1,
          });
        } else {
          const cm = L.circleMarker(latLng, {
            renderer,
            radius: isSelected ? 7 : 4.5,
            fillColor,
            fillOpacity: 0.9,
            color: isSelected ? "#172B4D" : "#FFFFFF",
            weight: isSelected ? 2 : 1,
          })
            .addTo(map)
            .on("click", () => onSelectRef.current(v.id));
          cm.bindTooltip(`${v.registrationNumber} · ${v.status} (${v.speedKmh} km/h)`);
          markersRef.current.set(v.id, cm);
          markerKindRef.current.set(v.id, "canvas");
        }
      } else {
        const icon = getCachedVehicleIcon(v, isSelected, isEmerg, isDev);
        if (existing && existing instanceof L.Marker) {
          existing.setLatLng(latLng);
          if (existing.getIcon() !== icon) {
            existing.setIcon(icon);
          }
          existing.setZIndexOffset(isSelected || isEmerg ? 1000 : v.status === "In Transit" ? 200 : 0);
        } else {
          const marker = L.marker(latLng, {
            icon,
            zIndexOffset: isSelected || isEmerg ? 1000 : v.status === "In Transit" ? 200 : 0,
          })
            .addTo(map)
            .on("click", () => onSelectRef.current(v.id));
          marker.bindTooltip(
            `<div style="font-family:var(--font-geist),sans-serif;font-size:11.5px;line-height:1.3;"><strong>${v.registrationNumber}</strong>${isEmerg ? " [EMERGENCY]" : ""}<br/><span style="color:#58606B">${v.status} · ${v.speedKmh} km/h</span></div>`,
            { direction: "top", offset: [0, -10] }
          );
          markersRef.current.set(v.id, marker);
          markerKindRef.current.set(v.id, "dom");
        }
      }
    }
  }, [
    vehicles,
    selectedVehicleId,
    emergencyVehicleIds,
    deviatedVehicleIds,
    playbackTrip,
    clusterMode,
  ]);

  // Overlays: Geofences, Canvas Heatmap, Grid Clustering
  React.useEffect(() => {
    const layer = overlayLayerRef.current;
    const renderer = canvasRendererRef.current;
    if (!layer || !renderer) return;
    layer.clearLayers();

    if (showGeofences) {
      geofences
        .filter((z) => z.active)
        .forEach((z) => {
          const color = z.zoneType === "Restricted Zone" ? "#991B1B" : "#172B4D";
          L.circle([z.center.lat, z.center.lng], {
            renderer,
            radius: z.radiusKm * 1000,
            color,
            weight: 1.5,
            fillColor: color,
            fillOpacity: 0.08,
          })
            .bindTooltip(`${z.name} (${z.zoneType} · ${z.radiusKm} km)`)
            .addTo(layer);
        });
    }

    if (showHeatmap) {
      vehicles.forEach((v) => {
        L.circleMarker([v.coordinates.lat, v.coordinates.lng], {
          renderer,
          radius: 16,
          stroke: false,
          fillColor: "#172B4D",
          fillOpacity: 0.12,
        }).addTo(layer);
      });
    }

    if (clusterMode && !playbackTrip) {
      const grid = new Map<string, { latSum: number; lngSum: number; items: Vehicle[] }>();
      vehicles.forEach((v) => {
        const key = `${Math.round(v.coordinates.lat * 0.8)}_${Math.round(v.coordinates.lng * 0.8)}`;
        const cell = grid.get(key) ?? { latSum: 0, lngSum: 0, items: [] };
        cell.latSum += v.coordinates.lat;
        cell.lngSum += v.coordinates.lng;
        cell.items.push(v);
        grid.set(key, cell);
      });
      for (const cell of grid.values()) {
        const count = cell.items.length;
        const lat = cell.latSum / count;
        const lng = cell.lngSum / count;
        if (count === 1) {
          const v = cell.items[0];
          L.marker([lat, lng], {
            icon: getCachedVehicleIcon(v, v.id === selectedVehicleId, false, false),
          })
            .on("click", () => onSelectRef.current(v.id))
            .addTo(layer);
        } else {
          const icon = L.divIcon({
            html: `<div style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9999px;background:#172B4D;color:#fff;font-family:var(--font-geist),sans-serif;font-size:12px;font-weight:600;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.18);">${count}</div>`,
            className: "fleetx-vehicle-marker",
            iconSize: [34, 34],
            iconAnchor: [17, 17],
          });
          L.marker([lat, lng], { icon })
            .bindTooltip(`${count} vehicles in cluster — click to focus`)
            .on("click", () => {
              mapRef.current?.setView([lat, lng], 8, { animate: true });
              onSelectRef.current(cell.items[0].id);
            })
            .addTo(layer);
        }
      }
    }
  }, [
    showGeofences,
    geofences,
    showHeatmap,
    clusterMode,
    vehicles,
    playbackTrip,
    selectedVehicleId,
  ]);

  // Selected Vehicle Route Highlight (live mode)
  React.useEffect(() => {
    const layer = routeLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();
    if (playbackTrip || !selectedVehicleId) return;

    const selected = vehicles.find((v) => v.id === selectedVehicleId);
    if (!selected || !selected.currentRouteId) return;
    const route = routes.find((r) => r.id === selected.currentRouteId);
    if (!route || route.waypoints.length < 2) return;

    const coords: L.LatLngExpression[] = route.waypoints.map((w) => [w.lat, w.lng]);
    L.polyline(coords, {
      color: "#172B4D",
      weight: 3,
      opacity: 0.75,
      dashArray: "6 5",
    }).addTo(layer);

    L.circleMarker(coords[0], {
      radius: 5,
      color: "#172B4D",
      weight: 2,
      fillColor: "#FFFFFF",
      fillOpacity: 1,
    })
      .bindTooltip(`Origin: ${route.origin}`)
      .addTo(layer);

    L.circleMarker(coords[coords.length - 1], {
      radius: 5,
      color: "#172B4D",
      weight: 2,
      fillColor: "#172B4D",
      fillOpacity: 1,
    })
      .bindTooltip(`Destination: ${route.destination}`)
      .addTo(layer);
  }, [selectedVehicleId, routes, vehicles, playbackTrip]);

  // Historical Playback Path & Active Step Marker
  React.useEffect(() => {
    const layer = playbackLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();
    if (!playbackTrip || playbackTrip.points.length < 2) return;

    const fullCoords: L.LatLngExpression[] = playbackTrip.points.map((p) => [
      p.coordinates.lat,
      p.coordinates.lng,
    ]);
    L.polyline(fullCoords, {
      color: "#CBD5E1",
      weight: 3.5,
      dashArray: "5 5",
    }).addTo(layer);

    const idx = Math.max(0, Math.min(playbackTrip.points.length - 1, playbackStepIndex));
    const traversed = fullCoords.slice(0, idx + 1);
    if (traversed.length >= 2) {
      L.polyline(traversed, {
        color: "#172B4D",
        weight: 4,
      }).addTo(layer);
    }

    playbackTrip.points.forEach((pt) => {
      if (pt.note) {
        L.circleMarker([pt.coordinates.lat, pt.coordinates.lng], {
          radius: 4.5,
          color: "#172B4D",
          weight: 1.5,
          fillColor: "#FFFFFF",
          fillOpacity: 1,
        })
          .bindTooltip(pt.note)
          .addTo(layer);
      }
    });

    const cur = playbackTrip.points[idx];
    L.circleMarker([cur.coordinates.lat, cur.coordinates.lng], {
      radius: 8,
      color: "#FFFFFF",
      weight: 2,
      fillColor: "#172B4D",
      fillOpacity: 1,
    })
      .bindTooltip(`Playback: ${cur.speedKmh} km/h (${Math.round(cur.progress * 100)}%)`)
      .addTo(layer);

    map.panTo([cur.coordinates.lat, cur.coordinates.lng], { animate: true });
  }, [playbackTrip, playbackStepIndex]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full min-h-[420px]"
      aria-label="Interactive simulated fleet tracking map"
    />
  );
}
