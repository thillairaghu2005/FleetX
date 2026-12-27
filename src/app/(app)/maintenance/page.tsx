"use client";

import * as React from "react";
import { type ColumnDef } from "@tanstack/react-table";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import type {
  MaintenancePriority,
  MaintenanceRecord,
  MaintenanceStatus,
  MaintenanceType,
} from "@/types/fleet";
import { exportToCsv } from "@/lib/csv";
import { formatDate, formatINR } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { DataTable, SortableHeader } from "@/components/tables/data-table";
import { computePredictiveHealth } from "@/data/intelligence";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CHART_COLORS, TOOLTIP_STYLE } from "@/components/charts/chart-theme";

const MAINT_TYPES: MaintenanceType[] = [
  "Preventive Maintenance",
  "Corrective Maintenance",
  "Engine Service",
  "Brake Inspection",
  "Tyre Replacement",
  "Oil Change",
  "Battery Replacement",
  "General Inspection",
];
const MAINT_STATUSES: MaintenanceStatus[] = [
  "Scheduled",
  "In Progress",
  "Completed",
  "Overdue",
];
const PRIORITIES: MaintenancePriority[] = ["Low", "Medium", "High", "Critical"];

export default function MaintenancePage() {
  const maintenance = useFleetStore((s) => s.maintenance);
  const vehicles = useFleetStore((s) => s.vehicles);
  const addMaintenance = useFleetStore((s) => s.addMaintenance);
  const updateMaintenance = useFleetStore((s) => s.updateMaintenance);
  const deleteMaintenance = useFleetStore((s) => s.deleteMaintenance);

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<MaintenanceRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<MaintenanceRecord | null>(null);

  const [vehicleId, setVehicleId] = React.useState("VH-001");
  const [type, setType] = React.useState<MaintenanceType>("Preventive Maintenance");
  const [priority, setPriority] = React.useState<MaintenancePriority>("Medium");
  const [status, setStatus] = React.useState<MaintenanceStatus>("Scheduled");
  const [provider, setProvider] = React.useState("FleetX Central Workshop — Chennai");
  const [scheduledDate, setScheduledDate] = React.useState("2026-12-30");
  const [costInr, setCostInr] = React.useState("12500");
  const [description, setDescription] = React.useState("");

  const vehicleMap = React.useMemo(
    () => new Map(vehicles.map((v) => [v.id, v])),
    [vehicles]
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return maintenance.filter((m) => {
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (typeFilter !== "all" && m.type !== typeFilter) return false;
      if (!q) return true;
      const plate = vehicleMap.get(m.vehicleId)?.registrationNumber.toLowerCase() ?? "";
      return (
        m.id.toLowerCase().includes(q) ||
        m.vehicleId.toLowerCase().includes(q) ||
        plate.includes(q) ||
        m.type.toLowerCase().includes(q) ||
        m.serviceProvider.toLowerCase().includes(q)
      );
    });
  }, [maintenance, search, statusFilter, typeFilter, vehicleMap]);

  const predictions = React.useMemo(
    () =>
      computePredictiveHealth(vehicles, maintenance).sort(
        (a, b) => b.riskScore - a.riskScore
      ),
    [vehicles, maintenance]
  );

  const stats = React.useMemo(
    () => ({
      total: maintenance.length,
      upcoming: maintenance.filter((m) => m.status === "Scheduled").length,
      overdue: maintenance.filter((m) => m.status === "Overdue").length,
      inProgress: maintenance.filter((m) => m.status === "In Progress").length,
      totalSpend: maintenance.reduce((s, m) => s + m.costInr, 0),
    }),
    [maintenance]
  );

  const costByType = React.useMemo(() => {
    const map = new Map<string, number>();
    maintenance.forEach((m) => {
      const key = m.type.replace(" Maintenance", "").replace(" Replacement", "");
      map.set(key, (map.get(key) ?? 0) + m.costInr);
    });
    return Array.from(map.entries())
      .map(([name, cost]) => ({ name, cost: Math.round(cost / 1000) }))
      .sort((a, b) => b.cost - a.cost);
  }, [maintenance]);

  const openCreate = () => {
    setEditing(null);
    setVehicleId(vehicles[0]?.id ?? "VH-001");
    setType("Preventive Maintenance");
    setPriority("Medium");
    setStatus("Scheduled");
    setProvider("FleetX Central Workshop — Chennai");
    setScheduledDate("2026-12-30");
    setCostInr("12500");
    setDescription("");
    setDialogOpen(true);
  };

  const openEdit = (m: MaintenanceRecord) => {
    setEditing(m);
    setVehicleId(m.vehicleId);
    setType(m.type);
    setPriority(m.priority);
    setStatus(m.status);
    setProvider(m.serviceProvider);
    setScheduledDate(m.scheduledDate.slice(0, 10));
    setCostInr(String(m.costInr));
    setDescription(m.description);
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const vehicle = vehicleMap.get(vehicleId);
    const payload = {
      vehicleId,
      type,
      priority,
      status,
      serviceProvider: provider.trim() || "FleetX Central Workshop",
      scheduledDate: new Date(scheduledDate).toISOString(),
      completionDate: status === "Completed" ? new Date().toISOString() : null,
      costInr: Math.max(0, Number(costInr) || 0),
      description: description.trim() || `${type} scheduled for ${vehicleId}.`,
      odometerKm: vehicle?.mileageKm ?? 45000,
    };
    if (editing) {
      updateMaintenance(editing.id, payload);
      toast.success(`Updated work order ${editing.id}`);
    } else {
      const created = addMaintenance(payload);
      toast.success(`Scheduled maintenance ${created.id}`);
    }
    setDialogOpen(false);
  };

  const handleExport = () => {
    exportToCsv(
      "fleetx-maintenance",
      filtered.map((m) => ({
        id: m.id,
        vehicleId: m.vehicleId,
        plate: vehicleMap.get(m.vehicleId)?.registrationNumber ?? "",
        type: m.type,
        priority: m.priority,
        provider: m.serviceProvider,
        scheduledDate: formatDate(m.scheduledDate),
        costInr: m.costInr,
        status: m.status,
      }))
    );
    toast.success(`Exported ${filtered.length} maintenance records to CSV`);
  };

  const columns = React.useMemo<ColumnDef<MaintenanceRecord, unknown>[]>(
    () => [
      {
        accessorKey: "id",
        header: "Work order",
        cell: ({ row }) => (
          <span className="font-heading font-medium text-[#172B4D]">{row.original.id}</span>
        ),
      },
      {
        accessorKey: "vehicleId",
        header: "Vehicle",
        cell: ({ row }) => {
          const v = vehicleMap.get(row.original.vehicleId);
          return (
            <div className="flex flex-col">
              <span className="font-heading font-medium text-[#17191C]">
                {v?.registrationNumber ?? row.original.vehicleId}
              </span>
              <span className="text-[11.5px] text-[#737982]">{row.original.vehicleId}</span>
            </div>
          );
        },
      },
      {
        accessorKey: "type",
        header: "Service type",
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="text-[#17191C]">{row.original.type}</span>
            <span className="text-[11.5px] text-[#737982] truncate max-w-[210px]">
              {row.original.serviceProvider}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "priority",
        header: "Priority",
        cell: ({ row }) => <StatusBadge status={row.original.priority} />,
      },
      {
        accessorKey: "scheduledDate",
        header: ({ column }) => (
          <SortableHeader label="Scheduled" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums text-[#58606B]">
            {formatDate(row.original.scheduledDate)}
          </span>
        ),
      },
      {
        accessorKey: "costInr",
        meta: { align: "right" },
        header: ({ column }) => (
          <SortableHeader label="Cost" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <span className="font-heading font-medium tabular-nums">
            {formatINR(row.original.costInr)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Edit maintenance"
              onClick={() => openEdit(row.original)}
            >
              <Pencil className="size-3.5" strokeWidth={1.75} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Delete maintenance"
              onClick={() => setDeleteTarget(row.original)}
            >
              <Trash2 className="size-3.5 text-[#8F2424]" strokeWidth={1.75} />
            </Button>
          </div>
        ),
      },
    ],
    [vehicleMap]
  );

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        title="Maintenance"
        description="Schedule preventive inspections, resolve overdue service orders, and monitor fleet repair expenditure."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-3.5" strokeWidth={1.75} />
            Schedule maintenance
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <MetricTile label="Total Work Orders" value={stats.total} />
        <MetricTile label="Upcoming" value={stats.upcoming} />
        <MetricTile label="In Progress" value={stats.inProgress} />
        <MetricTile label="Overdue" value={stats.overdue} />
        <MetricTile label="Total Spend" value={formatINR(stats.totalSpend)} />
      </div>

      <Tabs defaultValue="work-orders">
        <TabsList>
          <TabsTrigger value="work-orders">Work Orders ({maintenance.length})</TabsTrigger>
          <TabsTrigger value="predictive">Predictive Health Intelligence ({predictions.filter((p) => p.riskLevel === "Critical" || p.riskLevel === "High").length} high risk)</TabsTrigger>
        </TabsList>

        <TabsContent value="work-orders" className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Maintenance expenditure by category</CardTitle>
                <CardDescription>Total spend in thousands of INR across {maintenance.length} work orders</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={costByType} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                  <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => `₹${v}k`} tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip {...TOOLTIP_STYLE} formatter={(v) => [`₹${v}k`, "Expenditure"]} />
                  <Bar dataKey="cost" fill={CHART_COLORS.navy} radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <DataTable
            data={filtered}
            columns={columns}
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search work order, plate, provider..."
            onExport={handleExport}
            filters={
              <>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-8 w-[140px] text-[12.5px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="all">All statuses</SelectItem>
                      {MAINT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="h-8 w-[185px] text-[12.5px]">
                    <SelectValue placeholder="Service type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="all">All types</SelectItem>
                      {MAINT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </>
            }
          />
        </TabsContent>

        <TabsContent value="predictive" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E9EBEF] bg-white px-4 py-3 text-[12.5px] text-[#58606B]">
            <span>
              Explainable subsystem scoring derived from odometer mileage, model year, overdue history, and fuel efficiency.
            </span>
            <Badge tone="navy">Simulated Predictive Model</Badge>
          </div>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                    <th className="py-2.5 px-5 font-medium">Vehicle</th>
                    <th className="py-2.5 px-3 font-medium">Engine</th>
                    <th className="py-2.5 px-3 font-medium">Battery</th>
                    <th className="py-2.5 px-3 font-medium">Tyre</th>
                    <th className="py-2.5 px-3 font-medium">Oil</th>
                    <th className="py-2.5 px-3 font-medium">Risk</th>
                    <th className="py-2.5 px-4 font-medium">Predicted Requirement</th>
                    <th className="py-2.5 px-4 font-medium">Est. Cost</th>
                    <th className="py-2.5 px-5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {predictions.slice(0, 25).map((p) => (
                    <tr key={p.vehicleId} className="border-b border-[#F0F2F5] last:border-b-0 hover:bg-[#F8F9FB]">
                      <td className="py-2.5 px-5">
                        <div className="font-heading font-medium text-[#172B4D]">{p.registrationNumber}</div>
                        <div className="text-[11px] text-[#737982]">{p.model}</div>
                      </td>
                      <td className="py-2.5 px-3 tabular-nums">{p.engineHealth}%</td>
                      <td className="py-2.5 px-3 tabular-nums">{p.batteryHealth}%</td>
                      <td className="py-2.5 px-3 tabular-nums">{p.tyreHealth}%</td>
                      <td className="py-2.5 px-3 tabular-nums">{p.oilHealth}%</td>
                      <td className="py-2.5 px-3">
                        <StatusBadge status={p.riskLevel} />
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-[#17191C]">{p.predictedService}</div>
                        <div className="text-[11px] text-[#737982] truncate max-w-[230px]">{p.factors[0]}</div>
                      </td>
                      <td className="py-2.5 px-4 tabular-nums font-medium">{formatINR(p.estimatedCostInr)}</td>
                      <td className="py-2.5 px-5 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            addMaintenance({
                              vehicleId: p.vehicleId,
                              type: p.predictedService,
                              description: `Predicted maintenance scheduled (${p.factors[0]})`,
                              priority: p.riskLevel === "Critical" ? "Critical" : "High",
                              serviceProvider: "FleetX Central Workshop — Chennai",
                              scheduledDate: new Date(Date.now() + p.dueInDays * 86400000).toISOString(),
                              completionDate: null,
                              costInr: p.estimatedCostInr,
                              status: "Scheduled",
                              odometerKm: vehicleMap.get(p.vehicleId)?.mileageKm ?? 50000,
                            });
                            toast.success(`Scheduled ${p.predictedService} for ${p.registrationNumber}`);
                          }}
                        >
                          Schedule
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit maintenance record" : "Schedule maintenance"}</DialogTitle>
            <DialogDescription>Assign a workshop, priority, and target date for fleet servicing.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label>Vehicle</Label>
              <Select value={vehicleId} onValueChange={setVehicleId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {vehicles.slice(0, 40).map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.registrationNumber} ({v.id})
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Service type</Label>
              <Select value={type} onValueChange={(v) => setType(v as MaintenanceType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {MAINT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as MaintenancePriority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as MaintenanceStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {MAINT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="m-prov">Service provider</Label>
              <Input id="m-prov" value={provider} onChange={(e) => setProvider(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="m-date">Scheduled date</Label>
              <Input id="m-date" type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="m-cost">Estimated cost (INR)</Label>
              <Input id="m-cost" type="number" value={costInr} onChange={(e) => setCostInr(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="m-desc">Description</Label>
              <Textarea id="m-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe inspection scope or defect symptoms..." />
            </div>
            <DialogFooter className="sm:col-span-2 mt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit">{editing ? "Save changes" : "Schedule service"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.id ?? "record"}?`}
        description="Removes this work order from the local maintenance history."
        confirmLabel="Delete record"
        destructive
        onConfirm={() => {
          if (deleteTarget) {
            deleteMaintenance(deleteTarget.id);
            toast.success(`Deleted ${deleteTarget.id}`);
          }
        }}
      />
    </div>
  );
}
