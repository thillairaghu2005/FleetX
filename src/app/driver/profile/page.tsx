"use client";

import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { useDriverPwaStore } from "@/stores/driver-pwa-store";
import { computeDriverBehaviour } from "@/data/intelligence";
import { formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function DriverProfilePage() {
  const drivers = useFleetStore((s) => s.drivers);
  const activeDriverId = useDriverPwaStore((s) => s.activeDriverId);
  const setActiveDriverId = useDriverPwaStore((s) => s.setActiveDriverId);
  const queue = useDriverPwaStore((s) => s.queue);
  const syncQueue = useDriverPwaStore((s) => s.syncQueue);
  const clearSynced = useDriverPwaStore((s) => s.clearSynced);
  const toggleSimulatedOffline = useDriverPwaStore((s) => s.toggleSimulatedOffline);
  const simulatedOffline = useDriverPwaStore((s) => s.simulatedOffline);

  const driver = drivers.find((d) => d.id === activeDriverId) ?? drivers[0];
  const behaviour = computeDriverBehaviour([driver])[0];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-heading text-[20px] font-semibold text-[#17191C]">Driver Profile &amp; PWA Sync</h1>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Switch Active Demo Driver</CardTitle>
            <CardDescription>Preview any of the 75 FleetX drivers in the PWA</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Select value={driver.id} onValueChange={setActiveDriverId}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {drivers.slice(0, 25).map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name} ({d.id} · {d.baseCity})
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{driver.name}</CardTitle>
            <CardDescription>{driver.driverType} · {driver.phone}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 text-[12.5px]">
          <div>
            <p className="text-[#737982]">Licence</p>
            <p className="font-heading font-medium">{driver.licenseNumber}</p>
          </div>
          <div>
            <p className="text-[#737982]">Expiry</p>
            <p className="tabular-nums">{formatDate(driver.licenseExpiryDate)}</p>
          </div>
          <div>
            <p className="text-[#737982]">Safety Score (Sim)</p>
            <p className="font-heading font-semibold text-[#172B4D] tabular-nums">{behaviour.safetyScore}/100</p>
          </div>
          <div>
            <p className="text-[#737982]">Deliveries</p>
            <p className="tabular-nums">{driver.completedDeliveries} / {driver.totalTrips}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Offline Mutation Queue ({queue.length})</CardTitle>
            <CardDescription>Idempotent queue preserving updates when offline</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={toggleSimulatedOffline}>
              {simulatedOffline ? "Go Online" : "Simulate Offline"}
            </Button>
            <Button
              size="sm"
              onClick={async () => {
                const r = await syncQueue();
                toast.success(`Synced ${r.synced} queued operation(s)`);
              }}
            >
              Sync Queue
            </Button>
            <Button size="sm" variant="ghost" onClick={clearSynced}>
              Clear Synced
            </Button>
          </div>
          {queue.length === 0 ? (
            <p className="text-[12.5px] text-[#737982]">No queued or recent mutations.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {queue.slice(0, 8).map((q) => (
                <div key={q.id} className="flex items-center justify-between rounded bg-[#F8F9FB] px-3 py-2 text-[12px]">
                  <span className="truncate">{q.summary}</span>
                  <Badge tone={q.status === "synced" ? "success" : q.status === "failed" ? "danger" : "warning"}>
                    {q.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
