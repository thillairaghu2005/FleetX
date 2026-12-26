"use client";

import dynamic from "next/dynamic";
import { Check, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import {
  DRIVER_TRIP_SEQUENCE,
  useDriverPwaStore,
} from "@/stores/driver-pwa-store";
import { formatDuration, formatKm } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const RouteMap = dynamic(
  () => import("@/components/maps/route-map").then((m) => m.RouteMap),
  { ssr: false }
);

export default function DriverTripsPage() {
  const drivers = useFleetStore((s) => s.drivers);
  const vehicles = useFleetStore((s) => s.vehicles);
  const routes = useFleetStore((s) => s.routes);
  const shipments = useFleetStore((s) => s.shipments);

  const activeDriverId = useDriverPwaStore((s) => s.activeDriverId);
  const currentStep = useDriverPwaStore((s) => s.currentStep);
  const advanceTripStep = useDriverPwaStore((s) => s.advanceTripStep);

  const driver = drivers.find((d) => d.id === activeDriverId) ?? drivers[0];
  const vehicle = vehicles.find((v) => v.id === driver?.assignedVehicleId) ?? vehicles[0];
  const route = routes.find((r) => r.id === vehicle?.currentRouteId) ?? routes[0];
  const activeShipment =
    shipments.find((s) => s.id === vehicle?.currentShipmentId) ??
    shipments.find((s) => s.assignedDriverId === driver?.id);

  const currentIdx = DRIVER_TRIP_SEQUENCE.indexOf(currentStep);
  const nextStep =
    currentIdx >= 0 && currentIdx < DRIVER_TRIP_SEQUENCE.length - 1
      ? DRIVER_TRIP_SEQUENCE[currentIdx + 1]
      : null;

  const handleAdvance = () => {
    const res = advanceTripStep(activeShipment?.id);
    if (!res.ok) return;
    if (res.queued) {
      toast.info(`Offline: "${res.step}" saved to sync queue`);
    } else {
      toast.success(`Trip updated to "${res.step}"`);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-heading text-[20px] font-semibold text-[#17191C]">My Trips</h1>
        <Badge tone="navy">{currentStep}</Badge>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{route.name}</CardTitle>
            <CardDescription>
              {route.code} · {formatKm(route.totalDistanceKm)} · Est. {formatDuration(route.estimatedDurationMin)}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <RouteMap route={route} height={220} />

          {activeShipment && (
            <div className="rounded-md bg-[#F8F9FB] p-3 text-[12.5px]">
              <p className="font-heading font-medium text-[#172B4D]">
                Shipment {activeShipment.id} · {activeShipment.customerName}
              </p>
              <p className="text-[#737982] mt-0.5">
                {activeShipment.type} · {activeShipment.weightKg} kg · Delivery instructions: Verify consignee dock seal before unloading.
              </p>
            </div>
          )}

          {nextStep ? (
            <Button size="lg" className="w-full" onClick={handleAdvance}>
              Mark: {nextStep}
              <ChevronRight className="size-4" strokeWidth={1.75} />
            </Button>
          ) : (
            <div className="rounded-md bg-[#F0F7F4] border border-[#D4E8DF] px-3 py-2.5 text-[13px] text-[#1D5C43] font-medium text-center">
              Trip workflow completed
            </div>
          )}
        </CardContent>
      </Card>

      {/* Validated 9-step sequence */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Trip Workflow Sequence</CardTitle>
            <CardDescription>Valid operational state progression</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-1.5">
          {DRIVER_TRIP_SEQUENCE.map((step, idx) => {
            const done = idx < currentIdx;
            const active = idx === currentIdx;
            return (
              <div
                key={step}
                className={`flex items-center justify-between rounded-md px-3 py-2 text-[12.5px] ${
                  active
                    ? "bg-[#EEF2F7] text-[#172B4D] font-heading font-semibold"
                    : done
                    ? "bg-[#F8F9FB] text-[#58606B]"
                    : "text-[#9AA0A8]"
                }`}
              >
                <span>{idx + 1}. {step}</span>
                {done && <Check className="size-3.5 text-[#1D5C43]" strokeWidth={2} />}
                {active && <span className="text-[11px]">Current</span>}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
