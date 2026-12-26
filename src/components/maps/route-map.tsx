"use client";

import * as React from "react";
import L from "leaflet";
import type { FleetRoute } from "@/types/fleet";

export function RouteMap({
  route,
  height = 360,
}: {
  route: FleetRoute;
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

    if (route.waypoints.length >= 2) {
      const latlngs: L.LatLngExpression[] = route.waypoints.map((w) => [
        w.lat,
        w.lng,
      ]);
      const poly = L.polyline(latlngs, {
        color: "#172B4D",
        weight: 3.5,
        opacity: 0.85,
      }).addTo(map);

      L.circleMarker(latlngs[0], {
        radius: 6,
        color: "#172B4D",
        weight: 2,
        fillColor: "#FFFFFF",
        fillOpacity: 1,
      })
        .bindTooltip(`Origin: ${route.origin}`, { permanent: false })
        .addTo(map);

      route.stops.forEach((stop) => {
        L.circleMarker([stop.coordinates.lat, stop.coordinates.lng], {
          radius: 4.5,
          color: "#64748B",
          weight: 2,
          fillColor: "#FFFFFF",
          fillOpacity: 1,
        })
          .bindTooltip(`Stop: ${stop.name} (${stop.distanceFromStartKm} km)`)
          .addTo(map);
      });

      L.circleMarker(latlngs[latlngs.length - 1], {
        radius: 6,
        color: "#172B4D",
        weight: 2,
        fillColor: "#172B4D",
        fillOpacity: 1,
      })
        .bindTooltip(`Destination: ${route.destination}`, { permanent: false })
        .addTo(map);

      map.fitBounds(poly.getBounds(), { padding: [36, 36] });
    }

    const t = setTimeout(() => map.invalidateSize(), 120);
    return () => {
      clearTimeout(t);
      map.remove();
    };
  }, [route]);

  return (
    <div
      ref={ref}
      style={{ height }}
      className="w-full rounded-md border border-[#E9EBEF] overflow-hidden"
    />
  );
}
