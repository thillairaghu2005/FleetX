"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import type {
  IncidentCategory,
  IncidentRecord,
  IncidentSeverity,
  IncidentStatus,
} from "@/types/fleet";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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

const CATEGORIES: IncidentCategory[] = [
  "Vehicle Breakdown",
  "Accident",
  "Delivery Failure",
  "Driver Complaint",
  "Route Disruption",
];
const SEVERITIES: IncidentSeverity[] = ["Low", "Medium", "High", "Critical"];

export default function IncidentsPage() {
  const incidents = useFleetStore((s) => s.incidents);
  const vehicles = useFleetStore((s) => s.vehicles);
  const addIncident = useFleetStore((s) => s.addIncident);
  const updateIncidentStatus = useFleetStore((s) => s.updateIncidentStatus);

  const [statusFilter, setStatusFilter] = React.useState("all");
  const [selected, setSelected] = React.useState<IncidentRecord | null>(incidents[0] ?? null);
  const [createOpen, setCreateOpen] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState<IncidentCategory>("Vehicle Breakdown");
  const [severity, setSeverity] = React.useState<IncidentSeverity>("High");
  const [vehicleId, setVehicleId] = React.useState(vehicles[0]?.id ?? "VH-001");
  const [location, setLocation] = React.useState("Hosur Highway Checkpost");
  const [description, setDescription] = React.useState("");

  const filtered = React.useMemo(
    () =>
      incidents.filter((i) =>
        statusFilter === "all" ? true : i.status === statusFilter
      ),
    [incidents, statusFilter]
  );

  const activeSelected =
    incidents.find((i) => i.id === selected?.id) ?? filtered[0] ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const created = addIncident({
      title: title.trim(),
      category,
      severity,
      status: "Open",
      vehicleId,
      driverId: null,
      shipmentId: null,
      routeId: null,
      location: location.trim() || "Unknown corridor",
      assignedTo: "Raghav Venkat",
      description: description.trim() || "Reported by fleet operations desk.",
    });
    setSelected(created);
    setCreateOpen(false);
    setTitle("");
    setDescription("");
    toast.success(`Logged incident ${created.id}`);
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        title="Incident Management"
        description="Track vehicle breakdowns, accidents, delivery failures, driver complaints, and route disruptions with full investigation history."
        actions={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="size-3.5" strokeWidth={1.75} />
            Report incident
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Total Incidents" value={incidents.length} />
        <MetricTile label="Open" value={incidents.filter((i) => i.status === "Open").length} />
        <MetricTile label="Investigating" value={incidents.filter((i) => i.status === "Investigating").length} />
        <MetricTile label="Resolved" value={incidents.filter((i) => i.status === "Resolved").length} />
      </div>

      <div className="flex items-center gap-2">
        {(["all", "Open", "Investigating", "Mitigated", "Resolved"] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-md border px-3 py-1.5 text-[12px] font-heading cursor-pointer ${
              statusFilter === st
                ? "border-[#172B4D] bg-[#172B4D] text-white"
                : "border-[#E9EBEF] bg-white text-[#58606B] hover:bg-[#F4F5F7]"
            }`}
          >
            {st === "all" ? "All" : st}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 overflow-hidden">
          <div className="divide-y divide-[#F0F2F5]">
            {filtered.map((inc) => (
              <div
                key={inc.id}
                onClick={() => setSelected(inc)}
                className={`flex items-start justify-between gap-3 px-5 py-3.5 cursor-pointer ${
                  activeSelected?.id === inc.id ? "bg-[#EEF2F7]" : "hover:bg-[#F8F9FB]"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-[12px] font-semibold text-[#172B4D]">
                      {inc.id}
                    </span>
                    <StatusBadge status={inc.severity} />
                    <StatusBadge status={inc.status} />
                    <span className="text-[11.5px] text-[#737982]">{inc.category}</span>
                  </div>
                  <p className="mt-1 font-heading text-[13.5px] font-medium text-[#17191C]">
                    {inc.title}
                  </p>
                  <p className="text-[12px] text-[#737982]">
                    {inc.location} · Assigned to {inc.assignedTo}
                  </p>
                </div>
                <span className="text-[11px] text-[#9AA0A8] tabular-nums shrink-0">
                  {formatDateTime(inc.reportedAtIso)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {activeSelected && (
          <Card>
            <CardHeader>
              <div>
                <CardTitle>{activeSelected.id} Investigation</CardTitle>
                <CardDescription>{activeSelected.category}</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 text-[13px]">
              <p className="font-heading font-medium text-[#17191C]">
                {activeSelected.title}
              </p>
              <p className="text-[12.5px] text-[#58606B]">{activeSelected.description}</p>
              <div className="grid grid-cols-2 gap-2 rounded-md bg-[#F8F9FB] p-3 text-[12px]">
                <div>
                  <span className="text-[#9AA0A8]">Vehicle</span>
                  <p className="font-medium text-[#17191C]">{activeSelected.vehicleId ?? "—"}</p>
                </div>
                <div>
                  <span className="text-[#9AA0A8]">Location</span>
                  <p className="font-medium text-[#17191C]">{activeSelected.location}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(["Investigating", "Mitigated", "Resolved"] as IncidentStatus[]).map((next) => (
                  <Button
                    key={next}
                    size="sm"
                    variant={activeSelected.status === next ? "default" : "outline"}
                    onClick={() => {
                      updateIncidentStatus(activeSelected.id, next);
                      toast.success(`${activeSelected.id} updated to ${next}`);
                    }}
                  >
                    {next}
                  </Button>
                ))}
              </div>

              <div>
                <p className="font-heading text-[12px] font-medium text-[#17191C] mb-2">
                  Resolution Audit History
                </p>
                <div className="flex flex-col gap-2">
                  {activeSelected.auditLog.map((entry) => (
                    <div key={entry.id} className="rounded bg-[#F8F9FB] px-3 py-2 text-[11.5px]">
                      <p className="font-medium text-[#17191C]">{entry.action}</p>
                      <p className="text-[#737982] tabular-nums">
                        {entry.actor} · {formatDateTime(entry.timestampIso)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Report operational incident</DialogTitle>
            <DialogDescription>Log a breakdown, disruption, or exception into the audit trail.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="inc-title">Incident summary</Label>
              <Input id="inc-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Rear axle sensor alert near Salem" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Category</Label>
                <Select value={category} onValueChange={(v) => setCategory(v as IncidentCategory)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Severity</Label>
                <Select value={severity} onValueChange={(v) => setSeverity(v as IncidentSeverity)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {SEVERITIES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Vehicle</Label>
                <Select value={vehicleId} onValueChange={setVehicleId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {vehicles.slice(0, 30).map((v) => (
                        <SelectItem key={v.id} value={v.id}>{v.registrationNumber}</SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="inc-loc">Location</Label>
                <Input id="inc-loc" value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="inc-desc">Details</Label>
              <Textarea id="inc-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit">Log incident</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
