"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { type ColumnDef } from "@tanstack/react-table";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import type { Driver, DriverStatus, DriverType } from "@/types/fleet";
import { exportToCsv } from "@/lib/csv";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { DataTable, SortableHeader } from "@/components/tables/data-table";
import { computeDriverBehaviour } from "@/data/intelligence";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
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
import { AvatarGroup } from "@/components/motion";

const DRIVER_STATUSES: DriverStatus[] = [
  "On Duty",
  "In Transit",
  "Available",
  "Off Duty",
  "On Leave",
];
const DRIVER_TYPES: DriverType[] = ["Long Haul", "Regional", "Last Mile", "Dedicated"];

interface DriverFormState {
  name: string;
  phone: string;
  email: string;
  licenseNumber: string;
  licenseExpiryDate: string;
  driverType: DriverType;
  baseCity: string;
  experienceYears: string;
  status: DriverStatus;
  assignedVehicleId: string;
}

const EMPTY_FORM: DriverFormState = {
  name: "",
  phone: "+91 98400 12345",
  email: "",
  licenseNumber: "TN0120210004821",
  licenseExpiryDate: "2030-06-15",
  driverType: "Regional",
  baseCity: "Chennai",
  experienceYears: "5",
  status: "Available",
  assignedVehicleId: "none",
};

export default function DriversPage() {
  const router = useRouter();
  const drivers = useFleetStore((s) => s.drivers);
  const vehicles = useFleetStore((s) => s.vehicles);
  const addDriver = useFleetStore((s) => s.addDriver);
  const updateDriver = useFleetStore((s) => s.updateDriver);
  const deleteDriver = useFleetStore((s) => s.deleteDriver);
  const assignVehicleToDriver = useFleetStore((s) => s.assignVehicleToDriver);

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Driver | null>(null);
  const [form, setForm] = React.useState<DriverFormState>(EMPTY_FORM);
  const [formError, setFormError] = React.useState("");
  const [deleteTarget, setDeleteTarget] = React.useState<Driver | null>(null);

  const vehicleMap = React.useMemo(
    () => new Map(vehicles.map((v) => [v.id, v.registrationNumber])),
    [vehicles]
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return drivers.filter((d) => {
      if (statusFilter !== "all" && d.status !== statusFilter) return false;
      if (typeFilter !== "all" && d.driverType !== typeFilter) return false;
      if (!q) return true;
      return (
        d.id.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.email.toLowerCase().includes(q) ||
        d.baseCity.toLowerCase().includes(q) ||
        d.licenseNumber.toLowerCase().includes(q)
      );
    });
  }, [drivers, search, statusFilter, typeFilter]);

  const behaviourProfiles = React.useMemo(
    () => computeDriverBehaviour(drivers),
    [drivers]
  );

  const counts = React.useMemo(
    () => ({
      total: drivers.length,
      inTransit: drivers.filter((d) => d.status === "In Transit").length,
      available: drivers.filter((d) => d.status === "Available").length,
      avgRating:
        drivers.reduce((s, d) => s + d.rating, 0) / Math.max(1, drivers.length),
    }),
    [drivers]
  );

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setDialogOpen(true);
  };

  const openEdit = (d: Driver) => {
    setEditing(d);
    setForm({
      name: d.name,
      phone: d.phone,
      email: d.email,
      licenseNumber: d.licenseNumber,
      licenseExpiryDate: d.licenseExpiryDate,
      driverType: d.driverType,
      baseCity: d.baseCity,
      experienceYears: String(d.experienceYears),
      status: d.status,
      assignedVehicleId: d.assignedVehicleId ?? "none",
    });
    setFormError("");
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.licenseNumber.trim()) {
      setFormError("Driver name, phone number, and license number are required.");
      return;
    }
    const parts = form.name.trim().split(/\s+/);
    const initials = `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    const vehicleId =
      form.assignedVehicleId === "none" ? null : form.assignedVehicleId;

    if (editing) {
      updateDriver(editing.id, {
        name: form.name.trim(),
        initials,
        phone: form.phone.trim(),
        email: form.email.trim() || `${parts[0].toLowerCase()}@fleetx.in`,
        licenseNumber: form.licenseNumber.trim().toUpperCase(),
        licenseExpiryDate: form.licenseExpiryDate,
        driverType: form.driverType,
        baseCity: form.baseCity.trim() || "Chennai",
        experienceYears: Math.max(0, Number(form.experienceYears) || 1),
        status: form.status,
      });
      assignVehicleToDriver(editing.id, vehicleId);
      toast.success(`Updated driver ${form.name.trim()}`);
    } else {
      const created = addDriver({
        name: form.name.trim(),
        initials,
        phone: form.phone.trim(),
        email: form.email.trim() || `${parts[0].toLowerCase()}@fleetx.in`,
        licenseNumber: form.licenseNumber.trim().toUpperCase(),
        licenseExpiryDate: form.licenseExpiryDate,
        driverType: form.driverType,
        assignedVehicleId: null,
        baseCity: form.baseCity.trim() || "Chennai",
        experienceYears: Math.max(0, Number(form.experienceYears) || 1),
        totalTrips: 0,
        completedDeliveries: 0,
        failedDeliveries: 0,
        rating: 4.5,
        status: form.status,
        joinedDate: new Date().toISOString(),
      });
      if (vehicleId) assignVehicleToDriver(created.id, vehicleId);
      toast.success(`Added driver ${created.name}`);
    }
    setDialogOpen(false);
  };

  const handleExport = () => {
    exportToCsv(
      "fleetx-drivers",
      filtered.map((d) => ({
        id: d.id,
        name: d.name,
        phone: d.phone,
        email: d.email,
        licenseNumber: d.licenseNumber,
        licenseExpiryDate: formatDate(d.licenseExpiryDate),
        driverType: d.driverType,
        assignedVehicle: d.assignedVehicleId
          ? vehicleMap.get(d.assignedVehicleId) ?? ""
          : "Unassigned",
        baseCity: d.baseCity,
        experienceYears: d.experienceYears,
        totalTrips: d.totalTrips,
        completedDeliveries: d.completedDeliveries,
        rating: d.rating,
        status: d.status,
      }))
    );
    toast.success(`Exported ${filtered.length} drivers to CSV`);
  };

  const columns = React.useMemo<ColumnDef<Driver, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: ({ column }) => (
          <SortableHeader label="Driver" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#172B4D] text-[10.5px] font-heading font-medium text-white">
              {row.original.initials}
            </span>
            <div className="flex flex-col">
              <span className="font-heading font-medium text-[#172B4D]">
                {row.original.name}
              </span>
              <span className="text-[11.5px] text-[#737982]">{row.original.id}</span>
            </div>
          </div>
        ),
      },
      {
        accessorKey: "phone",
        header: "Contact",
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="tabular-nums text-[#17191C]">{row.original.phone}</span>
            <span className="text-[11.5px] text-[#737982]">{row.original.baseCity}</span>
          </div>
        ),
      },
      {
        accessorKey: "driverType",
        header: "Category",
        cell: ({ row }) => <span className="text-[#58606B]">{row.original.driverType}</span>,
      },
      {
        accessorKey: "assignedVehicleId",
        header: "Assigned Vehicle",
        cell: ({ row }) => {
          const plate = row.original.assignedVehicleId
            ? vehicleMap.get(row.original.assignedVehicleId)
            : null;
          return (
            <span className={plate ? "font-heading font-medium text-[#17191C]" : "text-[#9AA0A8]"}>
              {plate ?? "Unassigned"}
            </span>
          );
        },
      },
      {
        accessorKey: "licenseExpiryDate",
        header: "License Expiry",
        cell: ({ row }) => (
          <span className="tabular-nums text-[#737982]">
            {formatDate(row.original.licenseExpiryDate)}
          </span>
        ),
      },
      {
        accessorKey: "completedDeliveries",
        meta: { align: "right" },
        header: ({ column }) => (
          <SortableHeader label="Deliveries" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums text-[#17191C]">
            {row.original.completedDeliveries} / {row.original.totalTrips}
          </span>
        ),
      },
      {
        accessorKey: "rating",
        meta: { align: "right" },
        header: ({ column }) => (
          <SortableHeader label="Rating" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <span className="font-heading font-medium tabular-nums text-[#17191C]">
            {row.original.rating.toFixed(2)}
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
              aria-label="View driver"
              onClick={() => router.push(`/drivers/${row.original.id}`)}
            >
              <Eye className="size-3.5" strokeWidth={1.75} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Edit driver"
              onClick={() => openEdit(row.original)}
            >
              <Pencil className="size-3.5" strokeWidth={1.75} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Delete driver"
              onClick={() => setDeleteTarget(row.original)}
            >
              <Trash2 className="size-3.5 text-[#8F2424]" strokeWidth={1.75} />
            </Button>
          </div>
        ),
      },
    ],
    [vehicleMap, router]
  );

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        meta={
          <div className="flex items-center gap-2.5 flex-wrap">
            <span>Active roster preview</span>
            <AvatarGroup
              maxVisible={5}
              members={drivers.slice(0, 12).map((d) => ({
                id: d.id,
                name: d.name,
                role: `${d.driverType} · ${d.status}`,
                initials: d.initials,
              }))}
            />
          </div>
        }
        title="Drivers"
        description="Manage driver rosters, licensing compliance, vehicle assignments, and delivery performance metrics."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-3.5" strokeWidth={1.75} />
            Add driver
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Total Drivers" value={counts.total} />
        <MetricTile label="In Transit" value={counts.inTransit} />
        <MetricTile label="Available" value={counts.available} />
        <MetricTile label="Average Rating" value={`${counts.avgRating.toFixed(2)} / 5.0`} />
      </div>

      <Tabs defaultValue="roster">
        <TabsList>
          <TabsTrigger value="roster">Driver Roster ({drivers.length})</TabsTrigger>
          <TabsTrigger value="behaviour">Behaviour Analytics (Simulated Telemetry)</TabsTrigger>
        </TabsList>

        <TabsContent value="roster">
          <DataTable
            data={filtered}
            columns={columns}
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search driver name, city, license..."
            onExport={handleExport}
            onRowClick={(d) => router.push(`/drivers/${d.id}`)}
            filters={
              <>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-8 w-[135px] text-[12.5px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="all">All statuses</SelectItem>
                      {DRIVER_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="h-8 w-[135px] text-[12.5px]">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="all">All categories</SelectItem>
                      {DRIVER_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </>
            }
          />
        </TabsContent>

        <TabsContent value="behaviour" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E9EBEF] bg-white px-4 py-3 text-[12.5px] text-[#58606B]">
            <span>
              Safety score formula: 100 minus weighted penalties for simulated harsh braking (2.5 pts), rapid acceleration (1.8 pts), idling (1.5 pts/15m), and speeding (5 pts).
            </span>
            <Badge tone="navy">Simulated Telemetry</Badge>
          </div>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                    <th className="py-2.5 px-5 font-medium">Driver</th>
                    <th className="py-2.5 px-3 font-medium">Safety Score</th>
                    <th className="py-2.5 px-3 font-medium">Consistency</th>
                    <th className="py-2.5 px-3 font-medium">Harsh Braking</th>
                    <th className="py-2.5 px-3 font-medium">Rapid Accel</th>
                    <th className="py-2.5 px-3 font-medium">Idling (min)</th>
                    <th className="py-2.5 px-5 font-medium">Speeding</th>
                  </tr>
                </thead>
                <tbody>
                  {behaviourProfiles.slice(0, 25).map((bp) => {
                    const drv = drivers.find((d) => d.id === bp.driverId);
                    if (!drv) return null;
                    return (
                      <tr
                        key={bp.driverId}
                        onClick={() => router.push(`/drivers/${drv.id}`)}
                        className="border-b border-[#F0F2F5] last:border-b-0 hover:bg-[#F8F9FB] cursor-pointer"
                      >
                        <td className="py-2.5 px-5">
                          <span className="font-heading font-medium text-[#172B4D]">{drv.name}</span>
                          <span className="ml-2 text-[11.5px] text-[#737982]">{drv.baseCity}</span>
                        </td>
                        <td className="py-2.5 px-3 font-heading font-semibold tabular-nums">
                          {bp.safetyScore}/100
                        </td>
                        <td className="py-2.5 px-3 tabular-nums">{bp.consistencyScore}%</td>
                        <td className="py-2.5 px-3 tabular-nums">{bp.harshBrakingCount}</td>
                        <td className="py-2.5 px-3 tabular-nums">{bp.rapidAccelCount}</td>
                        <td className="py-2.5 px-3 tabular-nums">{bp.excessiveIdlingMin}m</td>
                        <td className="py-2.5 px-5 tabular-nums">{bp.speedingCount}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit driver" : "Add driver"}</DialogTitle>
            <DialogDescription>
              Maintain driver profile, licensing info, and vehicle pairing.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {formError && (
              <p className="sm:col-span-2 rounded-md bg-[#FBF2F2] border border-[#EDD5D5] px-3 py-2 text-[12.5px] text-[#8F2424]">
                {formError}
              </p>
            )}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="d-name">Full name</Label>
              <Input id="d-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="d-phone">Phone number</Label>
              <Input id="d-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="d-email">Email</Label>
              <Input id="d-email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="d-city">Base city</Label>
              <Input id="d-city" value={form.baseCity} onChange={(e) => setForm({ ...form, baseCity: e.target.value })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="d-lic">License number</Label>
              <Input id="d-lic" value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="d-exp">License expiry</Label>
              <Input id="d-exp" type="date" value={form.licenseExpiryDate} onChange={(e) => setForm({ ...form, licenseExpiryDate: e.target.value })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Driver category</Label>
              <Select value={form.driverType} onValueChange={(v) => setForm({ ...form, driverType: v as DriverType })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {DRIVER_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as DriverStatus })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {DRIVER_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="d-yrs">Experience (years)</Label>
              <Input id="d-yrs" type="number" min={0} value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Assigned vehicle</Label>
              <Select value={form.assignedVehicleId} onValueChange={(v) => setForm({ ...form, assignedVehicleId: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {vehicles.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.registrationNumber} ({v.model})
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="sm:col-span-2 mt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? "Save changes" : "Add driver"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Remove ${deleteTarget?.name ?? "driver"}?`}
        description="This removes the driver record from the local demo dataset."
        confirmLabel="Remove driver"
        destructive
        onConfirm={() => {
          if (deleteTarget) {
            deleteDriver(deleteTarget.id);
            toast.success(`Removed driver ${deleteTarget.name}`);
          }
        }}
      />
    </div>
  );
}
