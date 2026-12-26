"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { type ColumnDef } from "@tanstack/react-table";
import { Eye, Plus, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import type { Shipment, ShipmentStatus, ShipmentType } from "@/types/fleet";
import { exportToCsv } from "@/lib/csv";
import { formatDate, formatINR, formatNumber } from "@/lib/format";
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

const SHIPMENT_STATUSES: ShipmentStatus[] = [
  "Pending",
  "Confirmed",
  "Picked Up",
  "In Transit",
  "Out for Delivery",
  "Delivered",
  "Delayed",
  "Cancelled",
];

const SHIPMENT_TYPES: ShipmentType[] = [
  "General Freight",
  "Cold Chain",
  "Express Parcel",
  "Industrial Parts",
  "FMCG Retail",
  "Pharmaceuticals",
  "Electronics",
];

export default function ShipmentsPage() {
  const router = useRouter();
  const shipments = useFleetStore((s) => s.shipments);
  const routes = useFleetStore((s) => s.routes);
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useFleetStore((s) => s.drivers);
  const addShipment = useFleetStore((s) => s.addShipment);
  const cancelShipment = useFleetStore((s) => s.cancelShipment);

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [routeFilter, setRouteFilter] = React.useState("all");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [cancelTarget, setCancelTarget] = React.useState<Shipment | null>(null);

  const [customerName, setCustomerName] = React.useState("");
  const [customerContact, setCustomerContact] = React.useState("+91 98401 44512");
  const [routeId, setRouteId] = React.useState("RT-001");
  const [vehicleId, setVehicleId] = React.useState("none");
  const [type, setType] = React.useState<ShipmentType>("General Freight");
  const [weightKg, setWeightKg] = React.useState("2400");
  const [valueInr, setValueInr] = React.useState("320000");
  const [expectedDate, setExpectedDate] = React.useState("2026-12-29");
  const [formError, setFormError] = React.useState("");

  const routeMap = React.useMemo(
    () => new Map(routes.map((r) => [r.id, r])),
    [routes]
  );
  const vehicleMap = React.useMemo(
    () => new Map(vehicles.map((v) => [v.id, v.registrationNumber])),
    [vehicles]
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return shipments.filter((s) => {
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (routeFilter !== "all" && s.routeId !== routeFilter) return false;
      if (!q) return true;
      return (
        s.id.toLowerCase().includes(q) ||
        s.trackingNumber.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.origin.toLowerCase().includes(q) ||
        s.destination.toLowerCase().includes(q)
      );
    });
  }, [shipments, search, statusFilter, routeFilter]);

  const counts = React.useMemo(
    () => ({
      total: shipments.length,
      inTransit: shipments.filter((s) => s.status === "In Transit" || s.status === "Out for Delivery").length,
      delivered: shipments.filter((s) => s.status === "Delivered").length,
      delayed: shipments.filter((s) => s.status === "Delayed").length,
    }),
    [shipments]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setFormError("Customer name is required.");
      return;
    }
    const route = routeMap.get(routeId) ?? routes[0];
    const vehicle =
      vehicleId !== "none" ? vehicles.find((v) => v.id === vehicleId) ?? null : null;
    const driver = vehicle?.assignedDriverId
      ? drivers.find((d) => d.id === vehicle.assignedDriverId) ?? null
      : null;

    const created = addShipment({
      origin: route.origin,
      destination: route.destination,
      customerName: customerName.trim(),
      customerContact: customerContact.trim(),
      assignedVehicleId: vehicle?.id ?? null,
      assignedDriverId: driver?.id ?? null,
      routeId: route.id,
      weightKg: Math.max(10, Number(weightKg) || 1000),
      type,
      valueInr: Math.max(1000, Number(valueInr) || 100000),
      createdDate: new Date().toISOString(),
      expectedDeliveryDate: new Date(expectedDate).toISOString(),
      actualDeliveryDate: null,
      status: vehicle ? "Confirmed" : "Pending",
      onTime: null,
    });
    toast.success(`Created shipment ${created.id}`);
    setCreateOpen(false);
    setCustomerName("");
    setFormError("");
  };

  const handleExport = () => {
    exportToCsv(
      "fleetx-shipments",
      filtered.map((s) => ({
        id: s.id,
        trackingNumber: s.trackingNumber,
        origin: s.origin,
        destination: s.destination,
        customerName: s.customerName,
        vehicle: s.assignedVehicleId ? vehicleMap.get(s.assignedVehicleId) ?? "" : "",
        type: s.type,
        weightKg: s.weightKg,
        valueInr: s.valueInr,
        expectedDelivery: formatDate(s.expectedDeliveryDate),
        status: s.status,
      }))
    );
    toast.success(`Exported ${filtered.length} shipments to CSV`);
  };

  const columns = React.useMemo<ColumnDef<Shipment, unknown>[]>(
    () => [
      {
        accessorKey: "id",
        header: ({ column }) => (
          <SortableHeader label="Shipment" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-heading font-medium text-[#172B4D]">
              {row.original.id}
            </span>
            <span className="text-[11.5px] text-[#737982] tabular-nums">
              {row.original.trackingNumber}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "origin",
        header: "Corridor",
        cell: ({ row }) => (
          <span className="text-[#17191C]">
            {row.original.origin} to {row.original.destination}
          </span>
        ),
      },
      {
        accessorKey: "customerName",
        header: "Customer",
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="text-[#17191C] truncate max-w-[190px]">{row.original.customerName}</span>
            <span className="text-[11.5px] text-[#737982]">{row.original.type}</span>
          </div>
        ),
      },
      {
        accessorKey: "assignedVehicleId",
        header: "Vehicle",
        cell: ({ row }) => {
          const plate = row.original.assignedVehicleId
            ? vehicleMap.get(row.original.assignedVehicleId)
            : null;
          return (
            <span className={plate ? "font-heading text-[12.5px] text-[#17191C]" : "text-[#9AA0A8]"}>
              {plate ?? "Unassigned"}
            </span>
          );
        },
      },
      {
        accessorKey: "weightKg",
        header: ({ column }) => (
          <SortableHeader label="Weight" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums text-[#58606B]">
            {formatNumber(row.original.weightKg)} kg
          </span>
        ),
      },
      {
        accessorKey: "valueInr",
        header: ({ column }) => (
          <SortableHeader label="Declared Value" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums text-[#58606B]">
            {formatINR(row.original.valueInr)}
          </span>
        ),
      },
      {
        accessorKey: "expectedDeliveryDate",
        header: ({ column }) => (
          <SortableHeader label="Expected" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums text-[#737982]">
            {formatDate(row.original.expectedDeliveryDate)}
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
              aria-label="Track shipment"
              onClick={() => router.push(`/shipments/${row.original.id}`)}
            >
              <Eye className="size-3.5" strokeWidth={1.75} />
            </Button>
            {row.original.status !== "Delivered" && row.original.status !== "Cancelled" && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Cancel shipment"
                onClick={() => setCancelTarget(row.original)}
              >
                <XCircle className="size-3.5 text-[#8F2424]" strokeWidth={1.75} />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [vehicleMap, router]
  );

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        title="Shipments"
        description="Track freight orders, dispatch assignments, delivery timelines, and status exceptions across all corridors."
        actions={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="size-3.5" strokeWidth={1.75} />
            Create shipment
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Total Shipments" value={counts.total} />
        <MetricTile label="In Transit / OFD" value={counts.inTransit} />
        <MetricTile label="Delivered" value={counts.delivered} />
        <MetricTile label="Delayed" value={counts.delayed} />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search ID, tracking, customer, city..."
        onExport={handleExport}
        pageSize={15}
        onRowClick={(s) => router.push(`/shipments/${s.id}`)}
        filters={
          <>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger aria-label="Filter by shipment status" className="h-8 w-[150px] text-[12.5px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All statuses</SelectItem>
                  {SHIPMENT_STATUSES.map((st) => (
                    <SelectItem key={st} value={st}>{st}</SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Select value={routeFilter} onValueChange={setRouteFilter}>
              <SelectTrigger aria-label="Filter by route corridor" className="h-8 w-[180px] text-[12.5px]">
                <SelectValue placeholder="Route" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All routes</SelectItem>
                  {routes.slice(0, 25).map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.code} ({r.origin}–{r.destination})
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </>
        }
      />

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Create shipment</DialogTitle>
            <DialogDescription>
              Schedule a new consignment and link it to an active corridor.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {formError && (
              <p className="sm:col-span-2 rounded-md bg-[#FBF2F2] border border-[#EDD5D5] px-3 py-2 text-[12.5px] text-[#8F2424]">
                {formError}
              </p>
            )}
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="s-cust">Customer name</Label>
              <Input
                id="s-cust"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. TVS Supply Chain Solutions"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="s-contact">Customer contact</Label>
              <Input id="s-contact" value={customerContact} onChange={(e) => setCustomerContact(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Cargo type</Label>
              <Select value={type} onValueChange={(v) => setType(v as ShipmentType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {SHIPMENT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Route corridor</Label>
              <Select value={routeId} onValueChange={setRouteId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {routes.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name} ({r.code})
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Assign vehicle</Label>
              <Select value={vehicleId} onValueChange={setVehicleId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="none">Assign later</SelectItem>
                    {vehicles
                      .filter((v) => v.status !== "Maintenance")
                      .slice(0, 30)
                      .map((v) => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.registrationNumber} ({v.status})
                        </SelectItem>
                      ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="s-wt">Weight (kg)</Label>
              <Input id="s-wt" type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="s-val">Declared value (INR)</Label>
              <Input id="s-val" type="number" value={valueInr} onChange={(e) => setValueInr(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="s-exp">Expected delivery date</Label>
              <Input id="s-exp" type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} />
            </div>
            <DialogFooter className="sm:col-span-2 mt-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create shipment</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(o) => !o && setCancelTarget(null)}
        title={`Cancel shipment ${cancelTarget?.id ?? ""}?`}
        description="This marks the shipment as Cancelled and appends a cancellation event to its tracking timeline."
        confirmLabel="Cancel shipment"
        destructive
        onConfirm={() => {
          if (cancelTarget) {
            cancelShipment(cancelTarget.id);
            toast.success(`Shipment ${cancelTarget.id} cancelled`);
          }
        }}
      />
    </div>
  );
}
