"use client";

import Link from "next/link";
import { useFleetStore } from "@/stores/fleet-store";
import { useDriverPwaStore } from "@/stores/driver-pwa-store";
import { formatDate, formatNumber } from "@/lib/format";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function DriverShipmentsPage() {
  const drivers = useFleetStore((s) => s.drivers);
  const shipments = useFleetStore((s) => s.shipments);
  const activeDriverId = useDriverPwaStore((s) => s.activeDriverId);

  const driver = drivers.find((d) => d.id === activeDriverId) ?? drivers[0];
  const assigned = shipments.filter((s) => s.assignedDriverId === driver?.id);

  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-heading text-[20px] font-semibold text-[#17191C]">
        My Shipments ({assigned.length})
      </h1>
      {assigned.slice(0, 20).map((s) => (
        <Card key={s.id}>
          <CardContent className="pt-4 flex flex-col gap-2 text-[12.5px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading font-semibold text-[#172B4D]">{s.id} · {s.trackingNumber}</span>
              <StatusBadge status={s.status} />
            </div>
            <p className="font-medium text-[#17191C]">{s.origin} to {s.destination}</p>
            <p className="text-[#737982]">{s.customerName} · {formatNumber(s.weightKg)} kg · Due {formatDate(s.expectedDeliveryDate)}</p>
            <div className="flex gap-2 pt-1">
              <Button size="sm" variant="outline" asChild className="flex-1">
                <Link href="/driver/navigation">Navigate</Link>
              </Button>
              <Button size="sm" asChild className="flex-1">
                <Link href="/driver/proof-of-delivery">Capture POD</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
