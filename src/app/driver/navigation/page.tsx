"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { MapPin } from "lucide-react";
import { useFleetStore } from "@/stores/fleet-store";
import { useDriverPwaStore } from "@/stores/driver-pwa-store";
import { formatDuration, formatKm } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const RouteMap = dynamic(
  () => import("@/components/maps/route-map").then((m) => m.RouteMap),
  { ssr: false }
);

export default function DriverNavigationPage() {
  const drivers = useFleetStore((s) => s.drivers);
  const vehicles = useFleetStore((s) => s.vehicles);
  const routes = useFleetStore((s) => s.routes);
  const activeDriverId = useDriverPwaStore((s) => s.activeDriverId);

  const driver = drivers.find((d) => d.id === activeDriverId) ?? drivers[0];
  const vehicle = vehicles.find((v) => v.id === driver?.assignedVehicleId) ?? vehicles[0];
  const route = routes.find((r) => r.id === vehicle?.currentRouteId) ?? routes[0];

  const [browserGeo, setBrowserGeo] = React.useState<string>("Using simulated vehicle coordinates");

  const checkLocation = () => {
    if (typeof navigator !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          setBrowserGeo(
            `Browser GPS: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`
          ),
        () => setBrowserGeo("Browser geolocation unavailable; showing simulated corridor coordinates")
      );
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-heading text-[20px] font-semibold text-[#17191C]">Corridor Navigation</h1>
        <Badge tone="navy">Simulated Route View</Badge>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{route.name}</CardTitle>
            <CardDescription>
              {formatKm(route.totalDistanceKm)} · Est. {formatDuration(route.estimatedDurationMin)}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <RouteMap route={route} height={300} />

          <div className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2 text-[12px]">
            <span className="text-[#58606B]">{browserGeo}</span>
            <button
              type="button"
              onClick={checkLocation}
              className="inline-flex items-center gap-1 font-heading font-medium text-[#172B4D] hover:underline cursor-pointer shrink-0 ml-2"
            >
              <MapPin className="size-3.5" strokeWidth={1.75} />
              Check device GPS
            </button>
          </div>

          <p className="text-[11.5px] text-[#737982]">
            Note: Web PWAs cannot run continuous background GPS tracking when the screen is locked or app is closed; foreground geolocation and simulated corridor checkpoints are used here.
          </p>

          <div className="flex flex-col gap-2">
            <div className="rounded bg-[#F8F9FB] px-3 py-2 text-[12.5px] flex justify-between">
              <span className="font-medium">Origin: {route.origin}</span>
              <span className="text-[#737982]">0 km</span>
            </div>
            {route.stops.map((s) => (
              <div key={s.name} className="rounded bg-[#F8F9FB] px-3 py-2 text-[12.5px] flex justify-between">
                <span>Stop: {s.name}</span>
                <span className="text-[#737982] tabular-nums">{s.distanceFromStartKm} km</span>
              </div>
            ))}
            <div className="rounded bg-[#EEF2F7] px-3 py-2 text-[12.5px] flex justify-between">
              <span className="font-heading font-medium text-[#172B4D]">Destination: {route.destination}</span>
              <span className="font-medium text-[#172B4D] tabular-nums">{formatKm(route.totalDistanceKm)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
