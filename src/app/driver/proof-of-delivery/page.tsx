"use client";

import * as React from "react";
import { FileCheck2 } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { useDriverPwaStore } from "@/stores/driver-pwa-store";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PodCaptureDialog } from "@/components/pod/pod-capture-dialog";

export default function DriverPodPage() {
  const drivers = useFleetStore((s) => s.drivers);
  const shipments = useFleetStore((s) => s.shipments);
  const proofsOfDelivery = useFleetStore((s) => s.proofsOfDelivery);
  const activeDriverId = useDriverPwaStore((s) => s.activeDriverId);
  const browserOnline = useDriverPwaStore((s) => s.browserOnline);
  const simulatedOffline = useDriverPwaStore((s) => s.simulatedOffline);
  const enqueueMutation = useDriverPwaStore((s) => s.enqueueMutation);

  const [selectedShipmentId, setSelectedShipmentId] = React.useState<string | null>(null);

  const driver = drivers.find((d) => d.id === activeDriverId) ?? drivers[0];
  const assigned = shipments.filter((s) => s.assignedDriverId === driver?.id);
  const activeShipment = assigned.find((s) => s.id === selectedShipmentId) ?? null;

  const isOnline = browserOnline && !simulatedOffline;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-heading text-[20px] font-semibold text-[#17191C]">
          Proof of Delivery
        </h1>
        <Badge tone={isOnline ? "success" : "warning"}>
          {isOnline ? "Direct Sync" : "Offline Queue Active"}
        </Badge>
      </div>

      {assigned.slice(0, 12).map((s) => {
        const hasPod = proofsOfDelivery.some((p) => p.shipmentId === s.id);
        return (
          <Card key={s.id}>
            <CardContent className="pt-4 flex items-center justify-between gap-3 text-[12.5px]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-heading font-semibold text-[#172B4D]">{s.id}</span>
                  <StatusBadge status={s.status} />
                </div>
                <p className="font-medium text-[#17191C] mt-0.5">{s.origin} to {s.destination}</p>
                <p className="text-[#737982] truncate">{s.customerName}</p>
              </div>
              <Button
                size="sm"
                variant={hasPod ? "outline" : "default"}
                onClick={() => {
                  if (!isOnline) {
                    enqueueMutation(
                      "pod_capture",
                      `Offline POD queued for ${s.id}`,
                      { shipmentId: s.id },
                      `pod_${s.id}`
                    );
                    toast.info(`Offline: POD capture queued for ${s.id}`);
                  }
                  setSelectedShipmentId(s.id);
                }}
              >
                <FileCheck2 className="size-3.5" strokeWidth={1.75} />
                {hasPod ? "Re-capture" : "Capture POD"}
              </Button>
            </CardContent>
          </Card>
        );
      })}

      {activeShipment && (
        <PodCaptureDialog
          open={Boolean(activeShipment)}
          onOpenChange={(o) => !o && setSelectedShipmentId(null)}
          shipment={activeShipment}
        />
      )}
    </div>
  );
}
