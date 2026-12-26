"use client";

import * as React from "react";
import L from "leaflet";
import type { GeofenceZone } from "@/types/fleet";

export function GeofenceMap({
  zones,
  selectedZoneId,
}: {
  zones: GeofenceZone[];
  selectedZoneId: string | null;
}) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<L.Map | null>(null);
  const layerRef = React.useRef<L.LayerGroup | null>(null);

  React.useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = L.map(ref.current, {
      center: [14.5, 78.0],
      zoom: 5,
      zoomControl: true,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
      className: "fleetx-osm-tiles",
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 120);
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    const layer = layerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();
    zones.forEach((z) => {
      const selected = z.id === selectedZoneId;
      const color = z.zoneType === "Restricted Zone" ? "#991B1B" : "#172B4D";
      L.circle([z.center.lat, z.center.lng], {
        radius: z.radiusKm * 1000,
        color,
        weight: selected ? 2.5 : 1.5,
        fillColor: color,
        fillOpacity: z.active ? (selected ? 0.22 : 0.1) : 0.03,
      })
        .bindTooltip(`${z.name} (${z.zoneType} · ${z.radiusKm} km)`)
        .addTo(layer);
      if (selected) {
        map.setView([z.center.lat, z.center.lng], 9, { animate: true });
      }
    });
  }, [zones, selectedZoneId]);

  return (
    <div
      ref={ref}
      className="h-[360px] w-full rounded-md border border-[#E9EBEF] overflow-hidden"
    />
  );
}
