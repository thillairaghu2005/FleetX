"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { ArrowLeft, Archive, Check, Download, FileCheck2, RotateCcw } from "lucide-react";
import {
  downloadPodReceipt,
  PodCaptureDialog,
} from "@/components/pod/pod-capture-dialog";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import type { ShipmentStatus } from "@/types/fleet";
import {
  formatDate,
  formatDateTime,
  formatINR,
  formatKm,
  formatNumber,
} from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FavoriteButton, TextStateSwap, triggerConfettiBurst } from "@/components/motion";
import { ShipmentProgress } from "@/components/shipments/shipment-progress";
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
      <div className="h-[300px] w-full rounded-md bg-[#F1F4F8] flex items-center justify-center text-[12.5px] text-[#737982]">
        Loading corridor map...
      </div>
    ),
  }
);

const NEXT_STATUS_MAP: Partial<Record<ShipmentStatus, ShipmentStatus>> = {
  Pending: "Confirmed",
  Confirmed: "Picked Up",
  "Picked Up": "In Transit",
  "In Transit": "Out for Delivery",
  "Out for Delivery": "Delivered",
  Delayed: "Out for Delivery",
};

export default function ShipmentDetailPage() {
  const params = useParams<{ id: string }>();
  const activeOrganizationId = useFleetStore((s) => s.activeOrganizationId);
  const selectedOrg = useFleetStore((s) => s.selectedOrg);
  const shipmentsByOrg = useFleetStore((s) => s.shipmentsByOrg);
  const vehiclesByOrg = useFleetStore((s) => s.vehiclesByOrg);
  const routes = useFleetStore((s) => s.routes);
  const drivers = useFleetStore((s) => s.drivers);
  const proofsOfDelivery = useFleetStore((s) => s.proofsOfDelivery);
  const transitionShipmentResult = useFleetStore((s) => s.transitionShipmentResult);
  const archiveShipment = useFleetStore((s) => s.archiveShipment);
  const restoreShipment = useFleetStore((s) => s.restoreShipment);
  const [podOpen, setPodOpen] = React.useState(false);

  const orgShipments = shipmentsByOrg[activeOrganizationId] ?? [];
  const orgVehicles = vehiclesByOrg[activeOrganizationId] ?? [];
  const shipment = orgShipments.find((s) => s.id === params.id);

  if (!shipment) {
    return (
      <div className="flex flex-col items-start gap-4">
        <PageHeader
          title="Shipment not found"
          description={`No shipment matches this ID inside ${selectedOrg}.`}
        />
        <Button variant="outline" asChild>
          <Link href="/shipments">
            <ArrowLeft className="size-3.5" strokeWidth={1.75} />
            Back to shipments
          </Link>
        </Button>
      </div>
    );
  }

  const route = routes.find((r) => r.id === shipment.routeId);
  const vehicle = orgVehicles.find((v) => v.id === shipment.assignedVehicleId);
  const driver = drivers.find((d) => d.id === shipment.assignedDriverId);
  const pod = proofsOfDelivery.find((p) => p.shipmentId === shipment.id);
  const nextStatus = NEXT_STATUS_MAP[shipment.status];

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/shipments">
            <ArrowLeft className="size-3.5" strokeWidth={1.75} />
            Shipments
          </Link>
        </Button>
      </div>

      <PageHeader
        meta={
          <div className="flex items-center gap-2">
            <span className="tabular-nums">{shipment.trackingNumber}</span>
            <StatusBadge status={shipment.status} />
          </div>
        }
        title={`${shipment.id} — ${shipment.origin} to ${shipment.destination}`}
        description={`Consignee: ${shipment.customerName} (${shipment.customerContact})`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <FavoriteButton
              itemKey={`shipment:${shipment.id}`}
              label={`Bookmark ${shipment.id}`}
            />
            {pod ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  downloadPodReceipt(pod, shipment);
                  toast.success(`Downloaded POD receipt for ${shipment.id}`);
                }}
              >
                <Download className="size-3.5" strokeWidth={1.75} />
                Download POD
              </Button>
            ) : (
              shipment.status !== "Cancelled" && (
                <Button variant="outline" size="sm" onClick={() => setPodOpen(true)}>
                  <FileCheck2 className="size-3.5" strokeWidth={1.75} />
                  Capture POD
                </Button>
              )
            )}
            {nextStatus && (
              <Button
                size="sm"
                onClick={() => {
                  const res = transitionShipmentResult(shipment.id, nextStatus);
                  if (res.ok) {
                    toast.success(`Shipment moved to ${nextStatus}`);
                    if (nextStatus === "Delivered") triggerConfettiBurst();
                  } else {
                    toast.error(res.error);
                  }
                }}
              >
                <TextStateSwap value={`Advance to ${nextStatus}`} />
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (shipment.archivedAt) {
                  restoreShipment(shipment.id);
                  toast.success(`Restored shipment ${shipment.id}`);
                } else {
                  archiveShipment(shipment.id);
                  toast.success(`Archived shipment ${shipment.id}`);
                }
              }}
            >
              {shipment.archivedAt ? (
                <>
                  <RotateCcw className="size-3.5" strokeWidth={1.75} />
                  Restore
                </>
              ) : (
                <>
                  <Archive className="size-3.5" strokeWidth={1.75} />
                  Archive
                </>
              )}
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Cargo Weight" value={`${formatNumber(shipment.weightKg)} kg`} subtext={shipment.type} />
        <MetricTile label="Declared Value" value={formatINR(shipment.valueInr)} />
        <MetricTile label="Expected Delivery" value={formatDate(shipment.expectedDeliveryDate)} />
        <MetricTile label="Route Distance" value={route ? formatKm(route.totalDistanceKm) : "—"} subtext={route?.code} />
      </div>

      <ShipmentProgress status={shipment.status} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Route Visualization */}
        <Card className="lg:col-span-2 overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Corridor map (Simulated)</CardTitle>
              <CardDescription>
                {route ? `${route.name} · ${route.code}` : "Corridor geometry"}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {route ? (
              <RouteMap route={route} height={300} />
            ) : (
              <p className="text-[13px] text-[#737982]">No route geometry available.</p>
            )}
          </CardContent>
        </Card>

        {/* Assignment details */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Dispatch assignment</CardTitle>
              <CardDescription>Linked vehicle, driver, and timestamps</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 text-[13px]">
            <div className="rounded-md bg-[#F8F9FB] p-3 flex flex-col gap-1">
              <span className="text-[11.5px] text-[#737982]">Assigned Vehicle</span>
              {vehicle ? (
                <Link href={`/vehicles/${vehicle.id}`} className="font-heading font-semibold text-[#172B4D] hover:underline">
                  {vehicle.registrationNumber} ({vehicle.model})
                </Link>
              ) : (
                <span className="text-[#9AA0A8]">Unassigned</span>
              )}
            </div>
            <div className="rounded-md bg-[#F8F9FB] p-3 flex flex-col gap-1">
              <span className="text-[11.5px] text-[#737982]">Assigned Driver</span>
              {driver ? (
                <Link href={`/drivers/${driver.id}`} className="font-heading font-semibold text-[#172B4D] hover:underline">
                  {driver.name} ({driver.phone})
                </Link>
              ) : (
                <span className="text-[#9AA0A8]">Unassigned</span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[11.5px] text-[#737982]">Created</p>
                <p className="font-medium tabular-nums mt-0.5">{formatDate(shipment.createdDate)}</p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#737982]">Actual Delivery</p>
                <p className="font-medium tabular-nums mt-0.5">{formatDate(shipment.actualDeliveryDate)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delivery Timeline */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Delivery timeline</CardTitle>
            <CardDescription>Chronological tracking events for {shipment.id}</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <ol className="relative flex flex-col gap-4 pl-6 before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-px before:bg-[#E9EBEF]">
            {shipment.timeline.map((ev) => (
              <li key={ev.id} className="relative flex flex-col gap-0.5">
                <span className="absolute -left-6 top-0.5 flex size-5 items-center justify-center rounded-full border border-[#D7E0EC] bg-[#EEF2F7] text-[#172B4D]">
                  <Check className="size-3" strokeWidth={2} />
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading text-[13px] font-medium text-[#17191C]">
                    {ev.previousStatus ? `${ev.previousStatus} -> ${ev.status}` : ev.status}
                  </span>
                  <span className="text-[11.5px] text-[#9AA0A8] tabular-nums">
                    {formatDateTime(ev.timestampIso)}
                  </span>
                  {ev.actor && (
                    <span className="text-[11px] text-[#737982]">
                      by {ev.actor}
                    </span>
                  )}
                </div>
                <p className="text-[12.5px] text-[#58606B]">{ev.note}</p>
                <p className="text-[11.5px] text-[#9AA0A8]">{ev.location}</p>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
      <PodCaptureDialog
        open={podOpen}
        onOpenChange={setPodOpen}
        shipment={shipment}
      />
    </div>
  );
}
