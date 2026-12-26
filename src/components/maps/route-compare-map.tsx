"use client";

import * as React from "react";
import L from "leaflet";
import type { FleetRoute, LatLng } from "@/types/fleet";

export function RouteCompareMap({
  route,
  optimizedWaypoints,
  height = 380,
}: {
  route: FleetRoute;
  optimizedWaypoints: LatLng[];
  height?: number;
}) {
  const ref = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!ref.current) return;
    const map = L.map(ref.current, {
      center: [
        route.waypoints[0]?.lat ?? 13.0827,
        route.waypoints[0]?.lng ?? 80.2707,
      ],
      zoom: 7,
      zoomControl: true,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
      className: "fleetx-osm-tiles",
    }).addTo(map);

    const origCoords: L.LatLngExpression[] = route.waypoints.map((w) => [w.lat, w.lng]);
    const optCoords: L.LatLngExpression[] = optimizedWaypoints.map((w) => [w.lat, w.lng]);

    if (origCoords.length >= 2) {
      const origLine = L.polyline(origCoords, {
        color: "#94A3B8",
        weight: 3.5,
        dashArray: "6 6",
        opacity: 0.9,
      })
        .bindTooltip("Original Route")
        .addTo(map);

      if (optCoords.length >= 2) {
        L.polyline(optCoords, {
          color: "#172B4D",
          weight: 4,
          opacity: 0.95,
        })
          .bindTooltip("Optimized Recommended Route")
          .addTo(map);
      }

      L.circleMarker(origCoords[0], {
        radius: 6,
        color: "#172B4D",
        weight: 2,
        fillColor: "#FFFFFF",
        fillOpacity: 1,
      })
        .bindTooltip(`Origin: ${route.origin}`)
        .addTo(map);

      L.circleMarker(origCoords[origCoords.length - 1], {
        radius: 6,
        color: "#172B4D",
        weight: 2,
        fillColor: "#172B4D",
        fillOpacity: 1,
      })
        .bindTooltip(`Destination: ${route.destination}`)
        .addTo(map);

      map.fitBounds(origLine.getBounds(), { padding: [36, 36] });
    }

    const t = setTimeout(() => map.invalidateSize(), 120);
    return () => {
      clearTimeout(t);
      map.remove();
    };
  }, [route, optimizedWaypoints]);

  return (
    <div
      ref={ref}
      style={{ height }}
      className="w-full rounded-md border border-[#E9EBEF] overflow-hidden"
    />
  );
}
