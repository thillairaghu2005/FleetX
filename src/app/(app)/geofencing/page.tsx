"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import type { GeofenceZoneType } from "@/types/fleet";
import { CITY_HUBS, CITY_MAP } from "@/data/geo";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const GeofenceMap = dynamic(
  () => import("@/components/maps/geofence-map").then((m) => m.GeofenceMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[360px] w-full rounded-md bg-[#F1F4F8] flex items-center justify-center text-[13px] text-[#737982]">
        Loading geofence map...
      </div>
    ),
  }
);

const ZONE_TYPES: GeofenceZoneType[] = [
  "Warehouse",
  "Delivery Hub",
  "Restricted Zone",
  "Toll Plaza",
];

export default function GeofencingPage() {
  const zones = useFleetStore((s) => s.geofenceZones);
  const events = useFleetStore((s) => s.geofenceEvents);
  const addGeofenceZone = useFleetStore((s) => s.addGeofenceZone);
  const toggleGeofenceZone = useFleetStore((s) => s.toggleGeofenceZone);
  const deleteGeofenceZone = useFleetStore((s) => s.deleteGeofenceZone);

  const [selectedId, setSelectedId] = React.useState<string | null>(zones[0]?.id ?? null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [zoneType, setZoneType] = React.useState<GeofenceZoneType>("Warehouse");
  const [city, setCity] = React.useState("Chennai");
  const [radiusKm, setRadiusKm] = React.useState("10");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const c = CITY_MAP[city] ?? CITY_MAP["Chennai"];
    const z = addGeofenceZone({
      name: name.trim(),
      zoneType,
      city,
      center: { lat: c.lat, lng: c.lng },
      radiusKm: Math.max(2, Number(radiusKm) || 10),
      active: true,
      alertOnEntry: true,
      alertOnExit: true,
    });
    setSelectedId(z.id);
    setCreateOpen(false);
    setName("");
    toast.success(`Created geofence ${z.name}`);
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        meta={<Badge tone="navy">Simulated Boundary &amp; Dwell Telemetry</Badge>}
        title="Geofencing & Location Intelligence"
        description="Define virtual boundaries around warehouses, delivery hubs, toll corridors, and restricted zones with entry/exit and deviation monitoring."
        actions={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="size-3.5" strokeWidth={1.75} />
            Create geofence
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Configured Zones" value={zones.length} subtext={`${zones.filter((z) => z.active).length} active`} />
        <MetricTile label="Boundary Events" value={events.length} />
        <MetricTile
          label="Route Deviations"
          value={events.filter((e) => e.eventType === "Route Deviation").length}
        />
        <MetricTile
          label="Extended Stops"
          value={events.filter((e) => e.eventType === "Extended Stop").length}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Geofence perimeter map</CardTitle>
              <CardDescription>Click any zone on the right to focus its radius boundary</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <GeofenceMap zones={zones} selectedZoneId={selectedId} />
          </CardContent>
        </Card>

        <Card className="overflow-hidden flex flex-col">
          <CardHeader>
            <div>
              <CardTitle>Active zones ({zones.length})</CardTitle>
              <CardDescription>Toggle monitoring or remove boundary</CardDescription>
            </div>
          </CardHeader>
          <div className="flex-1 max-h-[360px] overflow-y-auto divide-y divide-[#F0F2F5]">
            {zones.map((z) => (
              <div
                key={z.id}
                onClick={() => setSelectedId(z.id)}
                className={`flex items-center justify-between gap-2 px-4 py-2.5 cursor-pointer ${
                  selectedId === z.id ? "bg-[#EEF2F7]" : "hover:bg-[#F8F9FB]"
                }`}
              >
                <div className="min-w-0">
                  <p className="font-heading text-[12.5px] font-medium text-[#17191C] truncate">
                    {z.name}
                  </p>
                  <p className="text-[11px] text-[#737982]">
                    {z.zoneType} · {z.city} · {z.radiusKm} km radius
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <Switch
                    checked={z.active}
                    onCheckedChange={() => toggleGeofenceZone(z.id)}
                  />
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete geofence"
                    onClick={() => {
                      deleteGeofenceZone(z.id);
                      toast.success(`Removed ${z.name}`);
                    }}
                  >
                    <Trash2 className="size-3.5 text-[#8F2424]" strokeWidth={1.75} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Geofence Event History */}
      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Geofence &amp; stop duration event log</CardTitle>
            <CardDescription>Simulated warehouse arrivals, exits, extended stops, and route deviations</CardDescription>
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] border-collapse">
            <thead>
              <tr className="bg-[#F8F9FB] border-y border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                <th className="py-2.5 px-5 font-medium">Event ID</th>
                <th className="py-2.5 px-4 font-medium">Vehicle</th>
                <th className="py-2.5 px-4 font-medium">Zone</th>
                <th className="py-2.5 px-4 font-medium">Event Type</th>
                <th className="py-2.5 px-4 font-medium">Dwell</th>
                <th className="py-2.5 px-5 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => (
                <tr key={ev.id} className="border-b border-[#F0F2F5] last:border-b-0">
                  <td className="py-2.5 px-5 font-heading font-medium">{ev.id}</td>
                  <td className="py-2.5 px-4 font-heading text-[#172B4D]">{ev.registrationNumber}</td>
                  <td className="py-2.5 px-4">{ev.zoneName}</td>
                  <td className="py-2.5 px-4">
                    <StatusBadge
                      status={
                        ev.eventType === "Route Deviation"
                          ? "Delayed"
                          : ev.eventType === "Extended Stop"
                          ? "Idle"
                          : "Available"
                      }
                    />{" "}
                    <span className="ml-1 text-[12px] text-[#58606B]">{ev.eventType}</span>
                  </td>
                  <td className="py-2.5 px-4 tabular-nums">{ev.dwellMinutes} min</td>
                  <td className="py-2.5 px-5 text-[#737982] tabular-nums">{formatDateTime(ev.timestampIso)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create geofence zone</DialogTitle>
            <DialogDescription>Add a circular monitoring perimeter around an Indian logistics hub.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="g-name">Zone name</Label>
              <Input id="g-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Hosur Cold Storage Perimeter" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Zone type</Label>
                <Select value={zoneType} onValueChange={(v) => setZoneType(v as GeofenceZoneType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {ZONE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>City hub</Label>
                <Select value={city} onValueChange={setCity}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {CITY_HUBS.map((c) => <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>)}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="g-rad">Radius (km)</Label>
              <Input id="g-rad" type="number" min={2} max={50} value={radiusKm} onChange={(e) => setRadiusKm(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit">Create zone</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
