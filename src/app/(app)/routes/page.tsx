"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { type ColumnDef } from "@tanstack/react-table";
import { Eye, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import type { FleetRoute, RouteStatus } from "@/types/fleet";
import { exportToCsv } from "@/lib/csv";
import { formatDuration, formatKm, formatPct } from "@/lib/format";
import { buildCorridorWaypoints, CITY_HUBS, CITY_MAP } from "@/data/geo";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { DataTable, SortableHeader } from "@/components/tables/data-table";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

const ROUTE_STATUSES: RouteStatus[] = ["Active", "Scheduled", "Delayed", "Completed"];

export default function RoutesPage() {
  const router = useRouter();
  const routes = useFleetStore((s) => s.routes);
  const addRoute = useFleetStore((s) => s.addRoute);
  const deleteRoute = useFleetStore((s) => s.deleteRoute);

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<FleetRoute | null>(null);

  const [origin, setOrigin] = React.useState("Chennai");
  const [destination, setDestination] = React.useState("Bengaluru");
  const [status, setStatus] = React.useState<RouteStatus>("Scheduled");
  const [distanceOverride, setDistanceOverride] = React.useState("345");
  const [formError, setFormError] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return routes.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.origin.toLowerCase().includes(q) ||
        r.destination.toLowerCase().includes(q)
      );
    });
  }, [routes, search, statusFilter]);

  const stats = React.useMemo(
    () => ({
      total: routes.length,
      active: routes.filter((r) => r.status === "Active").length,
      avgOnTime:
        routes.reduce((s, r) => s + r.onTimeRatePct, 0) / Math.max(1, routes.length),
      totalDistance: routes.reduce((s, r) => s + r.totalDistanceKm, 0),
    }),
    [routes]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (origin === destination) {
      setFormError("Origin and destination hubs must be different.");
      return;
    }
    const o = CITY_MAP[origin];
    const d = CITY_MAP[destination];
    const km = Math.max(30, Number(distanceOverride) || 300);
    const created = addRoute({
      name: `${origin} to ${destination}`,
      code: `${o.code}-${d.code}-${routes.length + 1}`,
      origin,
      destination,
      stops: [],
      waypoints: buildCorridorWaypoints(
        [{ lat: o.lat, lng: o.lng }, { lat: d.lat, lng: d.lng }],
        8,
        0.07
      ),
      totalDistanceKm: km,
      actualDistanceKm: km,
      estimatedDurationMin: Math.round((km / 52) * 60),
      assignedVehicleIds: [],
      assignedDriverIds: [],
      shipmentCount: 0,
      onTimeRatePct: 92.5,
      status,
    });
    toast.success(`Created route ${created.code}`);
    setCreateOpen(false);
    setFormError("");
  };

  const handleExport = () => {
    exportToCsv(
      "fleetx-routes",
      filtered.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        origin: r.origin,
        destination: r.destination,
        stops: r.stops.map((s) => s.name).join(" / "),
        totalDistanceKm: r.totalDistanceKm,
        estimatedDurationMin: r.estimatedDurationMin,
        shipmentCount: r.shipmentCount,
        onTimeRatePct: r.onTimeRatePct,
        status: r.status,
      }))
    );
    toast.success(`Exported ${filtered.length} routes to CSV`);
  };

  const columns = React.useMemo<ColumnDef<FleetRoute, unknown>[]>(
    () => [
      {
        accessorKey: "code",
        header: ({ column }) => (
          <SortableHeader label="Route" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-heading font-medium text-[#172B4D]">
              {row.original.name}
            </span>
            <span className="text-[11.5px] text-[#737982]">
              {row.original.id} · {row.original.code}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "stops",
        header: "Intermediate stops",
        cell: ({ row }) => (
          <span className="text-[#58606B]">
            {row.original.stops.length > 0
              ? row.original.stops.map((s) => s.name).join(", ")
              : "Direct corridor"}
          </span>
        ),
      },
      {
        accessorKey: "totalDistanceKm",
        meta: { align: "right" },
        header: ({ column }) => (
          <SortableHeader label="Distance" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums text-[#17191C]">
            {formatKm(row.original.totalDistanceKm)}
          </span>
        ),
      },
      {
        accessorKey: "estimatedDurationMin",
        meta: { align: "right" },
        header: "Est. duration",
        cell: ({ row }) => (
          <span className="tabular-nums text-[#58606B]">
            {formatDuration(row.original.estimatedDurationMin)}
          </span>
        ),
      },
      {
        accessorKey: "shipmentCount",
        meta: { align: "right" },
        header: ({ column }) => (
          <SortableHeader label="Shipments" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums font-medium">{row.original.shipmentCount}</span>
        ),
      },
      {
        accessorKey: "onTimeRatePct",
        meta: { align: "right" },
        header: ({ column }) => (
          <SortableHeader label="On-time" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums text-[#17191C]">
            {formatPct(row.original.onTimeRatePct)}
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
          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Inspect route"
              onClick={() => router.push(`/routes/${row.original.id}`)}
            >
              <Eye className="size-3.5" strokeWidth={1.75} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Delete route"
              onClick={() => setDeleteTarget(row.original)}
            >
              <Trash2 className="size-3.5 text-[#8F2424]" strokeWidth={1.75} />
            </Button>
          </div>
        ),
      },
    ],
    [router]
  );

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        title="Routes"
        description="Plan and review 50 regional logistics corridors linking Chennai, Bengaluru, Hyderabad, Coimbatore, Mumbai, and key hubs."
        actions={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="size-3.5" strokeWidth={1.75} />
            Create route
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Total Routes" value={stats.total} />
        <MetricTile label="Active Corridors" value={stats.active} />
        <MetricTile label="Total Network" value={formatKm(stats.totalDistance)} />
        <MetricTile label="Avg On-Time Rate" value={formatPct(stats.avgOnTime)} />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search route code, origin, destination..."
        onExport={handleExport}
        onRowClick={(r) => router.push(`/routes/${r.id}`)}
        filters={
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-8 w-[140px] text-[12.5px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All statuses</SelectItem>
                {ROUTE_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        }
      />

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create corridor route</DialogTitle>
            <DialogDescription>
              Define an origin-to-destination logistics corridor using static distance estimates (no live traffic API).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="flex flex-col gap-3.5">
            {formError && (
              <p className="rounded-md bg-[#FBF2F2] border border-[#EDD5D5] px-3 py-2 text-[12.5px] text-[#8F2424]">
                {formError}
              </p>
            )}
            <div className="flex flex-col gap-1.5">
              <Label>Origin hub</Label>
              <Select value={origin} onValueChange={setOrigin}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {CITY_HUBS.map((c) => <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Destination hub</Label>
              <Select value={destination} onValueChange={setDestination}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {CITY_HUBS.map((c) => <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="r-km">Distance (km)</Label>
                <Input id="r-km" type="number" value={distanceOverride} onChange={(e) => setDistanceOverride(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as RouteStatus)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {ROUTE_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit">Create route</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete route ${deleteTarget?.code ?? ""}?`}
        description="Removes this route corridor from the local demo dataset."
        confirmLabel="Delete route"
        destructive
        onConfirm={() => {
          if (deleteTarget) {
            deleteRoute(deleteTarget.id);
            toast.success(`Deleted route ${deleteTarget.code}`);
          }
        }}
      />
    </div>
  );
}
