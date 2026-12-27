"use client";

import * as React from "react";
import Link from "next/link";
import { Download, FileCheck2 } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ClearableInput } from "@/components/motion";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  downloadPodReceipt,
  PodCaptureDialog,
} from "@/components/pod/pod-capture-dialog";

export default function PodPage() {
  const pods = useFleetStore((s) => s.proofsOfDelivery);
  const shipments = useFleetStore((s) => s.shipments);
  const [search, setSearch] = React.useState("");
  const [captureTargetId, setCaptureTargetId] = React.useState<string | null>(null);

  const shipmentMap = React.useMemo(
    () => new Map(shipments.map((s) => [s.id, s])),
    [shipments]
  );

  const readyToDeliver = React.useMemo(
    () =>
      shipments
        .filter((s) => s.status === "Out for Delivery" || s.status === "In Transit")
        .slice(0, 6),
    [shipments]
  );

  const filteredPods = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pods;
    return pods.filter(
      (p) =>
        p.id.toLowerCase().includes(q) ||
        p.shipmentId.toLowerCase().includes(q) ||
        p.receiverName.toLowerCase().includes(q) ||
        p.locationName.toLowerCase().includes(q)
    );
  }, [pods, search]);

  const captureShipment = captureTargetId ? shipmentMap.get(captureTargetId) : null;

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        meta={<Badge tone="navy">Digital Proof of Delivery</Badge>}
        title="Proof of Delivery (POD)"
        description="Capture customer signatures, upload delivery photos, inspect receiver confirmations, and download delivery receipts."
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Captured PODs" value={pods.length} />
        <MetricTile
          label="Operator Captured"
          value={pods.filter((p) => !p.isSimulated).length}
          subtext="Uploaded live in session"
        />
        <MetricTile
          label="Simulated Demo PODs"
          value={pods.filter((p) => p.isSimulated).length}
          subtext="Seeded for completed orders"
        />
        <MetricTile label="Awaiting Handover" value={readyToDeliver.length} subtext="Ready for capture" />
      </div>

      {/* Pending handover capture strip */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Ready for delivery confirmation</CardTitle>
            <CardDescription>Select an active shipment to capture signature and photo POD</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {readyToDeliver.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-2 rounded-md bg-[#F8F9FB] px-3 py-2.5"
            >
              <div className="min-w-0">
                <Link href={`/shipments/${s.id}`} className="font-heading text-[13px] font-medium text-[#172B4D] hover:underline">
                  {s.id} · {s.origin} to {s.destination}
                </Link>
                <p className="text-[11.5px] text-[#737982] truncate">{s.customerName}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => setCaptureTargetId(s.id)}>
                <FileCheck2 className="size-3.5" strokeWidth={1.75} />
                Capture
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* POD Gallery / Registry */}
      <div className="flex flex-col gap-1.5 max-w-sm">
        <Label htmlFor="pod-search">Search delivery receipts</Label>
        <ClearableInput
          id="pod-search"
          value={search}
          onValueChange={setSearch}
          placeholder="POD ID, shipment ID, receiver, or dock..."
          className="h-9 text-[13px]"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredPods.slice(0, 18).map((pod) => {
          const sh = shipmentMap.get(pod.shipmentId);
          return (
            <Card key={pod.id} className="flex flex-col justify-between">
              <CardHeader>
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle>{pod.id}</CardTitle>
                    <Badge tone={pod.isSimulated ? "muted" : "success"}>
                      {pod.isSimulated ? "Simulated" : "Uploaded"}
                    </Badge>
                  </div>
                  <CardDescription>
                    Shipment{" "}
                    <Link href={`/shipments/${pod.shipmentId}`} className="text-[#172B4D] hover:underline">
                      {pod.shipmentId}
                    </Link>
                    {sh ? ` · ${sh.origin} to ${sh.destination}` : ""}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 text-[12.5px]">
                <div className="rounded-md border border-[#E9EBEF] bg-[#F8F9FB] p-2 flex items-center justify-center h-[84px]">
                  <img
                    src={pod.signatureDataUrl}
                    alt={`Signature for ${pod.shipmentId}`}
                    className="max-h-[70px] w-auto"
                  />
                </div>
                {pod.photoDataUrl && (
                  <img
                    src={pod.photoDataUrl}
                    alt={pod.photoLabel}
                    className="h-24 w-full rounded border border-[#E9EBEF] object-cover"
                  />
                )}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-[11px] text-[#9AA0A8]">Receiver</p>
                    <p className="font-medium text-[#17191C] truncate">{pod.receiverName}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#9AA0A8]">Timestamp</p>
                    <p className="text-[#58606B] tabular-nums">{formatDateTime(pod.timestampIso)}</p>
                  </div>
                </div>
                <p className="text-[12px] text-[#58606B]">
                  {pod.locationName} ({pod.coordinates.lat}, {pod.coordinates.lng})
                </p>
                <p className="text-[12px] text-[#737982]">{pod.remarks}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-1"
                  onClick={() => {
                    downloadPodReceipt(pod, sh);
                    toast.success(`Downloaded POD receipt for ${pod.shipmentId}`);
                  }}
                >
                  <Download className="size-3.5" strokeWidth={1.75} />
                  Download delivery receipt
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {captureShipment && (
        <PodCaptureDialog
          open={Boolean(captureShipment)}
          onOpenChange={(o) => !o && setCaptureTargetId(null)}
          shipment={captureShipment}
        />
      )}
    </div>
  );
}
