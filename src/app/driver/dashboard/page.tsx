"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardCheck, Navigation, Truck } from "lucide-react";
import { useFleetStore } from "@/stores/fleet-store";
import { useDriverPwaStore } from "@/stores/driver-pwa-store";
import { formatDateTime, formatKm } from "@/lib/format";
import { MetricTile } from "@/components/layout/metric-tile";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function DriverDashboardPage() {
  const drivers = useFleetStore((s) => s.drivers);
  const vehicles = useFleetStore((s) => s.vehicles);
  const shipments = useFleetStore((s) => s.shipments);
  const routes = useFleetStore((s) => s.routes);
  const notifications = useFleetStore((s) => s.notifications);

  const activeDriverId = useDriverPwaStore((s) => s.activeDriverId);
  const currentStep = useDriverPwaStore((s) => s.currentStep);
  const queue = useDriverPwaStore((s) => s.queue);

  const driver = drivers.find((d) => d.id === activeDriverId) ?? drivers[0];
  const vehicle = vehicles.find((v) => v.id === driver?.assignedVehicleId) ?? vehicles[0];
  const route = routes.find((r) => r.id === vehicle?.currentRouteId) ?? routes[0];
  const myShipments = shipments.filter((s) => s.assignedDriverId === driver?.id);
  const pendingDeliveries = myShipments.filter(
    (s) => s.status !== "Delivered" && s.status !== "Cancelled"
  );
  const completedToday = myShipments.filter((s) => s.status === "Delivered");

  return (
    <div className="flex flex-col gap-4">
      {/* Driver Hero Summary */}
      <Card>
        <CardContent className="pt-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#172B4D] font-heading text-[14px] font-semibold text-white">
              {driver?.initials}
            </div>
            <div className="min-w-0">
              <h1 className="font-heading text-[17px] font-semibold text-[#17191C] truncate">
                {driver?.name}
              </h1>
              <p className="text-[12px] text-[#737982] truncate">
                {driver?.id} · Shift: 06:00–18:00 IST · {driver?.baseCity}
              </p>
            </div>
          </div>
          <StatusBadge status={driver?.status ?? "On Duty"} />
        </CardContent>
      </Card>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3">
        <MetricTile label="Pending Deliveries" value={pendingDeliveries.length} subtext="Active assignments" />
        <MetricTile label="Completed" value={driver?.completedDeliveries ?? completedToday.length} subtext={`Rating ${driver?.rating.toFixed(2)}/5`} />
      </div>

      {/* Active Trip Card */}
      <Card>
        <CardHeader>
          <div>
            <div className="flex items-center gap-2">
              <CardTitle>Active Trip</CardTitle>
              <Badge tone="navy">{currentStep}</Badge>
            </div>
            <CardDescription>
              {route ? `${route.origin} to ${route.destination} (${formatKm(route.totalDistanceKm)})` : "Corridor assigned"}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2.5 text-[12.5px]">
            <span className="flex items-center gap-2 text-[#17191C] font-medium">
              <Truck className="size-4 text-[#172B4D]" strokeWidth={1.75} />
              {vehicle?.registrationNumber}
            </span>
            <span className="text-[#737982]">{Math.round(vehicle?.fuelLevelPct ?? 70)}% fuel</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" asChild className="w-full">
              <Link href="/driver/my-trips">
                Update Trip <ArrowRight className="size-3.5" strokeWidth={1.75} />
              </Link>
            </Button>
            <Button size="sm" variant="outline" asChild className="w-full">
              <Link href="/driver/navigation">
                <Navigation className="size-3.5" strokeWidth={1.75} />
                Navigation
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Upcoming Tasks */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Assigned shipments ({myShipments.length})</CardTitle>
            <CardDescription>Tap to capture Proof of Delivery</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {(pendingDeliveries.length > 0 ? pendingDeliveries : myShipments).slice(0, 4).map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2.5 text-[12.5px]">
              <div className="min-w-0">
                <p className="font-heading font-medium text-[#172B4D]">{s.id} · {s.origin} to {s.destination}</p>
                <p className="text-[11.5px] text-[#737982] truncate">{s.customerName}</p>
              </div>
              <Button size="sm" variant="outline" asChild className="h-8 px-2.5 shrink-0">
                <Link href="/driver/proof-of-delivery">
                  <ClipboardCheck className="size-3.5" strokeWidth={1.75} />
                  POD
                </Link>
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Alerts & Offline Sync Queue */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Alerts &amp; Offline Sync</CardTitle>
            <CardDescription>
              {queue.filter((q) => q.status === "queued").length} queued offline · {notifications.slice(0, 2).length} active alerts
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-[12px]">
          {notifications.slice(0, 2).map((n) => (
            <div key={n.id} className="rounded-md bg-[#F8F9FB] px-3 py-2">
              <p className="font-heading font-medium text-[#17191C]">{n.title}</p>
              <p className="text-[#737982]">{formatDateTime(n.timestampIso)}</p>
            </div>
          ))}
          {queue.slice(0, 3).map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-md border border-[#E9EBEF] px-3 py-2">
              <span className="truncate text-[#17191C]">{item.summary}</span>
              <Badge tone={item.status === "synced" ? "success" : item.status === "failed" ? "danger" : "warning"}>
                <CheckCircle2 className="size-3 mr-1" strokeWidth={1.75} />
                {item.status}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
