"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useFleetStore } from "@/stores/fleet-store";
import { formatDate, formatDuration, formatKm, formatPct } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const RouteMap = dynamic(
  () => import("@/components/maps/route-map").then((m) => m.RouteMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[380px] w-full rounded-md bg-[#F1F4F8] flex items-center justify-center text-[13px] text-[#737982]">
        Loading route map...
      </div>
    ),
  }
);

export default function RouteDetailPage() {
  const params = useParams<{ id: string }>();
  const routes = useFleetStore((s) => s.routes);
  const vehicles = useFleetStore((s) => s.vehicles);
  const shipments = useFleetStore((s) => s.shipments);

  const route = routes.find((r) => r.id === params.id);

  if (!route) {
    return (
      <div className="flex flex-col items-start gap-4">
        <PageHeader title="Route not found" description="No route corridor matches this ID." />
        <Button variant="outline" asChild>
          <Link href="/routes">
            <ArrowLeft className="size-3.5" strokeWidth={1.75} />
            Back to routes
          </Link>
        </Button>
      </div>
    );
  }

  const assignedVehicles = vehicles.filter((v) => v.currentRouteId === route.id);
  const routeShipments = shipments.filter((s) => s.routeId === route.id);

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/routes">
            <ArrowLeft className="size-3.5" strokeWidth={1.75} />
            Routes
          </Link>
        </Button>
      </div>

      <PageHeader
        meta={
          <div className="flex items-center gap-2">
            <span>{route.id} · {route.code}</span>
            <StatusBadge status={route.status} />
          </div>
        }
        title={route.name}
        description="Simulated corridor geometry, intermediate checkpoints, assigned fleet units, and associated shipment volume."
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Planned Distance" value={formatKm(route.totalDistanceKm)} subtext={`Actual avg ${formatKm(route.actualDistanceKm)}`} />
        <MetricTile label="Estimated Duration" value={formatDuration(route.estimatedDurationMin)} subtext="Static corridor estimate" />
        <MetricTile label="On-Time Performance" value={formatPct(route.onTimeRatePct)} />
        <MetricTile label="Linked Shipments" value={routeShipments.length} subtext={`${assignedVehicles.length} vehicles assigned`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Corridor map</CardTitle>
              <CardDescription>Origin, intermediate stops, and destination path</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <RouteMap route={route} height={380} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Corridor checkpoints</CardTitle>
              <CardDescription>Planned stops along {route.code}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="rounded-md bg-[#F8F9FB] px-3 py-2.5 flex justify-between items-center text-[13px]">
              <div>
                <p className="font-heading font-medium text-[#17191C]">{route.origin}</p>
                <p className="text-[11.5px] text-[#737982]">Origin Hub</p>
              </div>
              <span className="text-[12px] text-[#737982] tabular-nums">0 km</span>
            </div>
            {route.stops.map((st) => (
              <div key={st.name} className="rounded-md bg-[#F8F9FB] px-3 py-2.5 flex justify-between items-center text-[13px]">
                <div>
                  <p className="font-heading font-medium text-[#17191C]">{st.name}</p>
                  <p className="text-[11.5px] text-[#737982]">Intermediate Stop · +{formatDuration(st.etaOffsetMinutes)}</p>
                </div>
                <span className="text-[12px] text-[#737982] tabular-nums">{st.distanceFromStartKm} km</span>
              </div>
            ))}
            <div className="rounded-md bg-[#EEF2F7] px-3 py-2.5 flex justify-between items-center text-[13px]">
              <div>
                <p className="font-heading font-medium text-[#172B4D]">{route.destination}</p>
                <p className="text-[11.5px] text-[#58606B]">Destination Terminal</p>
              </div>
              <span className="text-[12px] font-medium text-[#172B4D] tabular-nums">
                {formatKm(route.totalDistanceKm)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Assigned vehicles ({assignedVehicles.length})</CardTitle>
              <CardDescription>Units operating on this corridor</CardDescription>
            </div>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] border-collapse">
              <thead>
                <tr className="bg-[#F8F9FB] border-y border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                  <th className="py-2 px-5 font-medium">Vehicle</th>
                  <th className="py-2 px-4 font-medium">Location</th>
                  <th className="py-2 px-5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {assignedVehicles.map((v) => (
                  <tr key={v.id} className="border-b border-[#F0F2F5] last:border-b-0">
                    <td className="py-2.5 px-5">
                      <Link href={`/vehicles/${v.id}`} className="font-heading font-medium text-[#172B4D] hover:underline">
                        {v.registrationNumber}
                      </Link>
                    </td>
                    <td className="py-2.5 px-4 text-[#58606B]">{v.currentLocationName}</td>
                    <td className="py-2.5 px-5"><StatusBadge status={v.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Associated shipments ({routeShipments.length})</CardTitle>
              <CardDescription>Recent orders routed through {route.code}</CardDescription>
            </div>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] border-collapse">
              <thead>
                <tr className="bg-[#F8F9FB] border-y border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                  <th className="py-2 px-5 font-medium">Shipment</th>
                  <th className="py-2 px-4 font-medium">Customer</th>
                  <th className="py-2 px-4 font-medium">Expected</th>
                  <th className="py-2 px-5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {routeShipments.slice(0, 10).map((s) => (
                  <tr key={s.id} className="border-b border-[#F0F2F5] last:border-b-0">
                    <td className="py-2.5 px-5">
                      <Link href={`/shipments/${s.id}`} className="font-heading font-medium text-[#172B4D] hover:underline">
                        {s.id}
                      </Link>
                    </td>
                    <td className="py-2.5 px-4 truncate max-w-[160px]">{s.customerName}</td>
                    <td className="py-2.5 px-4 text-[#737982] tabular-nums">{formatDate(s.expectedDeliveryDate)}</td>
                    <td className="py-2.5 px-5"><StatusBadge status={s.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
