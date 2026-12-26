"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { type ColumnDef } from "@tanstack/react-table";
import { Archive, Eye, Pencil, Plus, RotateCcw, Truck } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { useVehicleStore } from "@/stores/vehicle-store";
import { useActiveOrganization } from "@/hooks/use-active-organization";
import { hasUiPermission } from "@/lib/auth/permissions";
import type { FuelType, Vehicle, VehicleStatus, VehicleType } from "@/types/fleet";
import { exportToCsv } from "@/lib/csv";
import { formatDate, formatKm } from "@/lib/format";
import { validateUploadFile } from "@/lib/security/sanitize";
import { vehicleSchema } from "@/lib/validation/schemas";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { DataTable, SortableHeader } from "@/components/tables/data-table";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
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
import {
  ErrorShake,
  FavoriteButton,
  triggerConfettiBurst,
} from "@/components/motion";

const VEHICLE_TYPES: VehicleType[] = [
  "Truck",
  "Light Commercial",
  "Van",
  "Delivery",
  "Heavy",
];
const FUEL_TYPES: FuelType[] = ["Diesel", "Petrol", "CNG", "Electric"];
const STATUSES: VehicleStatus[] = [
  "In Transit",
  "Idle",
  "Available",
  "Maintenance",
  "Offline",
];

interface VehicleFormState {
  registrationNumber: string;
  type: VehicleType;
  manufacturer: string;
  model: string;
  year: string;
  fuelType: FuelType;
  capacityKg: string;
  status: VehicleStatus;
  currentLocationName: string;
  fuelLevelPct: string;
  mileageKm: string;
  avgEfficiencyKmPerL: string;
  assignedDriverId: string;
}

const EMPTY_FORM: VehicleFormState = {
  registrationNumber: "",
  type: "Truck",
  manufacturer: "Tata Motors",
  model: "LPT 1618",
  year: "2025",
  fuelType: "Diesel",
  capacityKg: "15000",
  status: "Available",
  currentLocationName: "Chennai Hub",
  fuelLevelPct: "85",
  mileageKm: "24000",
  avgEfficiencyKmPerL: "6.4",
  assignedDriverId: "none",
};

export default function VehiclesPage() {
  const router = useRouter();
  const drivers = useFleetStore((s) => s.drivers);
  const userRole = useFleetStore((s) => s.userRole);
  const initializeSampleDataForOrg = useFleetStore((s) => s.initializeSampleDataForOrg);
  const { activeOrganization, activeOrganizationId } = useActiveOrganization();
  const {
    allOrgVehicles,
    vehicles: activeVehicles,
    createVehicleResult,
    updateVehicleResult,
    archiveVehicle,
    restoreVehicle,
    bulkUpdateVehicleStatus,
    bulkArchiveVehicles,
    importVehiclesBatch,
  } = useVehicleStore();

  const canCreate = hasUiPermission(userRole, "vehicles:create");
  const canEdit = hasUiPermission(userRole, "vehicles:edit");
  const canArchive = hasUiPermission(userRole, "vehicles:archive");

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [fuelFilter, setFuelFilter] = React.useState("all");
  const [archiveView, setArchiveView] = React.useState<"active" | "archived" | "all">("active");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Vehicle | null>(null);
  const [form, setForm] = React.useState<VehicleFormState>(EMPTY_FORM);
  const [formError, setFormError] = React.useState("");
  const [archiveTarget, setArchiveTarget] = React.useState<Vehicle | null>(null);

  const driverMap = React.useMemo(
    () => new Map(drivers.map((d) => [d.id, d.name])),
    [drivers]
  );

  const scopedBase = React.useMemo(() => {
    if (archiveView === "active") return activeVehicles;
    if (archiveView === "archived") return allOrgVehicles.filter((v) => Boolean(v.archivedAt));
    return allOrgVehicles;
  }, [archiveView, activeVehicles, allOrgVehicles]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedBase.filter((v) => {
      if (statusFilter !== "all" && v.status !== statusFilter) return false;
      if (typeFilter !== "all" && v.type !== typeFilter) return false;
      if (fuelFilter !== "all" && v.fuelType !== fuelFilter) return false;
      if (!q) return true;
      const driverName = v.assignedDriverId
        ? driverMap.get(v.assignedDriverId)?.toLowerCase() ?? ""
        : "";
      return (
        v.id.toLowerCase().includes(q) ||
        v.registrationNumber.toLowerCase().includes(q) ||
        v.manufacturer.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.currentLocationName.toLowerCase().includes(q) ||
        driverName.includes(q)
      );
    });
  }, [scopedBase, search, statusFilter, typeFilter, fuelFilter, driverMap]);

  const counts = React.useMemo(
    () => ({
      total: activeVehicles.length,
      inTransit: activeVehicles.filter((v) => v.status === "In Transit").length,
      available: activeVehicles.filter((v) => v.status === "Available").length,
      maintenance: activeVehicles.filter((v) => v.status === "Maintenance").length,
      avgFuel: Math.round(
        activeVehicles.reduce((s, v) => s + v.fuelLevelPct, 0) /
          Math.max(1, activeVehicles.length)
      ),
    }),
    [activeVehicles]
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      currentLocationName: `${activeOrganization?.city ?? "Chennai"} Hub`,
    });
    setFormError("");
    setDialogOpen(true);
  };

  const openEdit = (v: Vehicle) => {
    setEditing(v);
    setForm({
      registrationNumber: v.registrationNumber,
      type: v.type,
      manufacturer: v.manufacturer,
      model: v.model,
      year: String(v.year),
      fuelType: v.fuelType,
      capacityKg: String(v.capacityKg),
      status: v.status,
      currentLocationName: v.currentLocationName,
      fuelLevelPct: String(Math.round(v.fuelLevelPct)),
      mileageKm: String(v.mileageKm),
      avgEfficiencyKmPerL: String(v.avgEfficiencyKmPerL),
      assignedDriverId: v.assignedDriverId ?? "none",
    });
    setFormError("");
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = {
      registrationNumber: form.registrationNumber.trim().toUpperCase(),
      type: form.type,
      manufacturer: form.manufacturer.trim(),
      model: form.model.trim(),
      year: Number(form.year) || 2024,
      fuelType: form.fuelType,
      capacityKg: Number(form.capacityKg) || 1000,
      status: form.status,
      currentLocationName: form.currentLocationName.trim() || "Chennai Hub",
      fuelLevelPct: Number(form.fuelLevelPct) || 0,
      mileageKm: Number(form.mileageKm) || 0,
      avgEfficiencyKmPerL: Number(form.avgEfficiencyKmPerL) || 6,
      assignedDriverId:
        form.assignedDriverId === "none" ? null : form.assignedDriverId,
      currentRouteId: editing?.currentRouteId ?? "RT-001",
      currentShipmentId: editing?.currentShipmentId ?? null,
      coordinates: editing?.coordinates ?? { lat: 13.0827, lng: 80.2707 },
      heading: editing?.heading ?? 0,
      speedKmh: form.status === "In Transit" ? 52 : 0,
      routeProgress: editing?.routeProgress ?? 0,
      lastServiceDate: editing?.lastServiceDate ?? new Date().toISOString(),
      nextServiceDate:
        editing?.nextServiceDate ?? new Date(Date.now() + 90 * 86400000).toISOString(),
    };

    if (editing) {
      const res = updateVehicleResult(editing.id, candidate);
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      toast.success(`Updated ${res.vehicle.registrationNumber} · saved to browser storage`);
    } else {
      const res = createVehicleResult({
        ...candidate,
        etaIso: null,
        lastUpdatedIso: new Date().toISOString(),
      });
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      toast.success(`Added ${res.vehicle.registrationNumber} · saved to browser storage`);
      triggerConfettiBurst();
    }
    setDialogOpen(false);
  };

  const handleExport = () => {
    const slug = activeOrganization?.slug ?? "org";
    exportToCsv(
      `fleetx-vehicles-${slug}`,
      filtered.map((v) => ({
        id: v.id,
        organizationId: v.organizationId ?? activeOrganizationId,
        registrationNumber: v.registrationNumber,
        type: v.type,
        manufacturer: v.manufacturer,
        model: v.model,
        year: v.year,
        fuelType: v.fuelType,
        capacityKg: v.capacityKg,
        driver: v.assignedDriverId ? driverMap.get(v.assignedDriverId) ?? "" : "Unassigned",
        location: v.currentLocationName,
        status: v.status,
        fuelLevelPct: Math.round(v.fuelLevelPct),
        mileageKm: v.mileageKm,
        lastServiceDate: formatDate(v.lastServiceDate),
        nextServiceDate: formatDate(v.nextServiceDate),
        archivedAt: v.archivedAt ? formatDate(v.archivedAt) : "",
      }))
    );
    toast.success(`Exported ${filtered.length} vehicles for ${activeOrganization?.name}`);
  };

  const handleImportCsv = async (file: File) => {
    const fileCheck = validateUploadFile(file, {
      allowedMimeTypes: ["text/csv", "application/vnd.ms-excel", "text/plain"],
      allowedExtensions: ["csv"],
      maxBytes: 2 * 1024 * 1024,
    });
    if (!fileCheck.valid) {
      toast.error(fileCheck.error ?? "Invalid CSV upload");
      return;
    }
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      toast.error("CSV needs a header row and at least one vehicle row.");
      return;
    }
    const existingPlates = new Set(
      allOrgVehicles.map((v) => v.registrationNumber.toUpperCase())
    );
    const validItems: Array<Omit<Vehicle, "id">> = [];
    let skipped = 0;

    lines.slice(1, 501).forEach((line, idx) => {
      const cols = line.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
      const reg = (cols[0] || `TN-01-IM-${1000 + idx}`).toUpperCase();
      if (existingPlates.has(reg)) {
        skipped++;
        return;
      }
      const candidate = {
        registrationNumber: reg,
        type: (VEHICLE_TYPES.includes(cols[1] as VehicleType) ? cols[1] : "Truck") as VehicleType,
        manufacturer: cols[2] || "Tata Motors",
        model: cols[3] || "LPT 1618",
        year: Number(cols[4]) || 2025,
        fuelType: (FUEL_TYPES.includes(cols[5] as FuelType) ? cols[5] : "Diesel") as FuelType,
        capacityKg: Number(cols[6]) || 14000,
        assignedDriverId: null,
        currentRouteId: "RT-001",
        currentShipmentId: null,
        currentLocationName: cols[7] || `${activeOrganization?.city ?? "Chennai"} Hub`,
        coordinates: { lat: 13.0827, lng: 80.2707 },
        heading: 0,
        speedKmh: 0,
        routeProgress: 0,
        status: "Available" as VehicleStatus,
        fuelLevelPct: 90,
        mileageKm: Number(cols[8]) || 12000,
        avgEfficiencyKmPerL: 6.4,
        lastServiceDate: new Date().toISOString(),
        nextServiceDate: new Date(Date.now() + 90 * 86400000).toISOString(),
      };
      if (vehicleSchema.safeParse(candidate).success) {
        existingPlates.add(reg);
        validItems.push({
          ...candidate,
          etaIso: null,
          lastUpdatedIso: new Date().toISOString(),
        });
      } else {
        skipped++;
      }
    });

    if (validItems.length === 0) {
      toast.error("No valid rows found in CSV import.");
      return;
    }
    const added = importVehiclesBatch(validItems);
    toast.success(
      `Imported ${added} vehicles into ${activeOrganization?.name}${
        skipped > 0 ? ` (${skipped} invalid/duplicate rows skipped)` : ""
      }`
    );
  };

  const columns = React.useMemo<ColumnDef<Vehicle, unknown>[]>(
    () => [
      {
        accessorKey: "id",
        header: ({ column }) => (
          <SortableHeader
            label="Vehicle"
            onClick={column.getToggleSortingHandler()}
          />
        ),
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-heading font-medium text-[#172B4D]">
              {row.original.registrationNumber}
            </span>
            <span className="text-[11.5px] text-[#737982]">{row.original.id}</span>
          </div>
        ),
      },
      {
        accessorKey: "model",
        header: "Make & Model",
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="text-[#17191C]">
              {row.original.manufacturer} {row.original.model}
            </span>
            <span className="text-[11.5px] text-[#737982]">
              {row.original.type} · {row.original.year}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "fuelType",
        header: "Fuel",
        cell: ({ row }) => <span className="text-[#58606B]">{row.original.fuelType}</span>,
      },
      {
        accessorKey: "assignedDriverId",
        header: "Driver",
        cell: ({ row }) => {
          const name = row.original.assignedDriverId
            ? driverMap.get(row.original.assignedDriverId)
            : null;
          return (
            <span className={name ? "text-[#17191C]" : "text-[#9AA0A8]"}>
              {name ?? "Unassigned"}
            </span>
          );
        },
      },
      {
        accessorKey: "currentLocationName",
        header: "Location",
        cell: ({ row }) => (
          <span className="text-[#58606B]">{row.original.currentLocationName}</span>
        ),
      },
      {
        accessorKey: "fuelLevelPct",
        header: ({ column }) => (
          <SortableHeader
            label="Fuel Level"
            onClick={column.getToggleSortingHandler()}
          />
        ),
        cell: ({ row }) => {
          const pct = Math.round(row.original.fuelLevelPct);
          return (
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-14 rounded-full bg-[#ECEFF3] overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: pct < 30 ? "#8F2424" : "#172B4D",
                  }}
                />
              </div>
              <span className="text-[12px] tabular-nums text-[#58606B]">{pct}%</span>
            </div>
          );
        },
      },
      {
        accessorKey: "mileageKm",
        header: ({ column }) => (
          <SortableHeader
            label="Odometer"
            onClick={column.getToggleSortingHandler()}
          />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums text-[#58606B]">
            {formatKm(row.original.mileageKm)}
          </span>
        ),
      },
      {
        accessorKey: "nextServiceDate",
        header: "Next Service",
        cell: ({ row }) => (
          <span className="tabular-nums text-[#737982]">
            {formatDate(row.original.nextServiceDate)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <StatusBadge status={row.original.status} />
            {row.original.archivedAt && <Badge tone="muted">Archived</Badge>}
          </div>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div
            className="flex items-center justify-end gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <FavoriteButton
              itemKey={`vehicle:${row.original.id}`}
              label={`Bookmark ${row.original.registrationNumber}`}
              onToggle={(bookmarked) =>
                toast.info(
                  bookmarked
                    ? `Pinned ${row.original.registrationNumber}`
                    : `Unpinned ${row.original.registrationNumber}`
                )
              }
            />
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="View vehicle"
              onClick={() => router.push(`/vehicles/${row.original.id}`)}
            >
              <Eye className="size-3.5" strokeWidth={1.75} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={!canEdit}
              aria-label="Edit vehicle"
              onClick={() => openEdit(row.original)}
            >
              <Pencil className="size-3.5" strokeWidth={1.75} />
            </Button>
            {row.original.archivedAt ? (
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={!canArchive}
                aria-label="Restore vehicle"
                onClick={() => {
                  restoreVehicle(row.original.id);
                  toast.success(`Restored ${row.original.registrationNumber}`);
                }}
              >
                <RotateCcw className="size-3.5 text-[#172B4D]" strokeWidth={1.75} />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={!canArchive}
                aria-label="Archive vehicle"
                onClick={() => setArchiveTarget(row.original)}
              >
                <Archive className="size-3.5 text-[#8F2424]" strokeWidth={1.75} />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [driverMap, router, canEdit, canArchive, restoreVehicle]
  );

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        meta={
          <div className="flex items-center gap-2 flex-wrap">
            <Badge tone="navy">{activeOrganization?.name}</Badge>
            <Badge tone="neutral">Browser Persistent Inventory</Badge>
          </div>
        }
        title="Vehicles"
        description={`Manage fleet inventory, technical specifications, driver assignments, and service schedules scoped to ${activeOrganization?.name}.`}
        actions={
          <Button size="sm" disabled={!canCreate} onClick={openCreate}>
            <Plus className="size-3.5" strokeWidth={1.75} />
            Add vehicle
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <MetricTile label="Total Fleet" value={counts.total} />
        <MetricTile label="In Transit" value={counts.inTransit} />
        <MetricTile label="Available" value={counts.available} />
        <MetricTile label="In Maintenance" value={counts.maintenance} />
        <MetricTile label="Avg Fuel Level" value={`${counts.avgFuel}%`} />
      </div>

      {allOrgVehicles.length === 0 ? (
        <div className="flex flex-col gap-3">
          <EmptyState
            icon={Truck}
            title={`No vehicles in ${activeOrganization?.name}`}
            description="This organization workspace starts empty. Add your first vehicle or initialize sample demo vehicles."
            actionLabel={canCreate ? "Add vehicle" : undefined}
            onAction={canCreate ? openCreate : undefined}
          />
          {canCreate && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const res = initializeSampleDataForOrg(activeOrganizationId);
                  if (res.ok) {
                    toast.success(
                      `Loaded ${res.vehiclesAdded} sample vehicles and ${res.shipmentsAdded} shipments`
                    );
                  } else {
                    toast.error(res.error);
                  }
                }}
              >
                Load sample fleet dataset
              </Button>
            </div>
          )}
        </div>
      ) : (
        <DataTable
          data={filtered}
          columns={columns}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search plate, model, driver..."
          onExport={handleExport}
          onImportCsv={canCreate ? handleImportCsv : undefined}
          enableRowSelection={canEdit || canArchive}
          getRowId={(v) => v.id}
          bulkActions={(selected, clear) => (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={!canEdit}
                onClick={() => {
                  bulkUpdateVehicleStatus(
                    selected.map((v) => v.id),
                    "Available"
                  );
                  clear();
                  toast.success(`Marked ${selected.length} vehicles Available`);
                }}
              >
                Set Available
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!canEdit}
                onClick={() => {
                  bulkUpdateVehicleStatus(
                    selected.map((v) => v.id),
                    "Maintenance"
                  );
                  clear();
                  toast.info(`Moved ${selected.length} vehicles to Maintenance`);
                }}
              >
                Send to Maintenance
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!canArchive}
                onClick={() => {
                  bulkArchiveVehicles(selected.map((v) => v.id));
                  clear();
                  toast.success(`Archived ${selected.length} vehicles`);
                }}
              >
                Archive Selected
              </Button>
            </>
          )}
          savedFilterModule="vehicles"
          currentFilterState={{ status: statusFilter, type: typeFilter, fuel: fuelFilter }}
          onApplySavedFilter={(s, f) => {
            setSearch(s);
            if (f.status) setStatusFilter(f.status);
            if (f.type) setTypeFilter(f.type);
            if (f.fuel) setFuelFilter(f.fuel);
          }}
          onRowClick={(v) => router.push(`/vehicles/${v.id}`)}
          filters={
            <>
              <Select
                value={archiveView}
                onValueChange={(v) => setArchiveView(v as "active" | "archived" | "all")}
              >
                <SelectTrigger aria-label="Filter active or archived vehicles" className="h-8 w-[125px] text-[12.5px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                    <SelectItem value="all">All records</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger aria-label="Filter by vehicle status" className="h-8 w-[135px] text-[12.5px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All statuses</SelectItem>
                    {STATUSES.map((st) => (
                      <SelectItem key={st} value={st}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger aria-label="Filter by vehicle type" className="h-8 w-[145px] text-[12.5px]">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All types</SelectItem>
                    {VEHICLE_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Select value={fuelFilter} onValueChange={setFuelFilter}>
                <SelectTrigger aria-label="Filter by fuel type" className="h-8 w-[125px] text-[12.5px]">
                  <SelectValue placeholder="Fuel" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All fuel</SelectItem>
                    {FUEL_TYPES.map((f) => (
                      <SelectItem key={f} value={f}>
                        {f}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </>
          }
        />
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit vehicle" : "Add vehicle"}</DialogTitle>
            <DialogDescription>
              {editing
                ? `Update operational details for ${editing.id} (${activeOrganization?.name}).`
                : `Register a new vehicle inside ${activeOrganization?.name}.`}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {formError && (
              <ErrorShake triggerKey={formError} className="sm:col-span-2">
                <p
                  role="alert"
                  className="rounded-md bg-[#FBF2F2] border border-[#EDD5D5] px-3 py-2 text-[12.5px] text-[#8F2424]"
                >
                  {formError}
                </p>
              </ErrorShake>
            )}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-reg">Registration number</Label>
              <Input
                id="v-reg"
                value={form.registrationNumber}
                onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
                placeholder="TN-01-AB-1234"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Vehicle type</Label>
              <Select
                value={form.type}
                onValueChange={(v) => setForm({ ...form, type: v as VehicleType })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {VEHICLE_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-make">Manufacturer</Label>
              <Input
                id="v-make"
                value={form.manufacturer}
                onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-model">Model</Label>
              <Input
                id="v-model"
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-year">Year</Label>
              <Input
                id="v-year"
                type="number"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Fuel type</Label>
              <Select
                value={form.fuelType}
                onValueChange={(v) => setForm({ ...form, fuelType: v as FuelType })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {FUEL_TYPES.map((f) => (
                      <SelectItem key={f} value={f}>
                        {f}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-cap">Capacity (kg)</Label>
              <Input
                id="v-cap"
                type="number"
                value={form.capacityKg}
                onChange={(e) => setForm({ ...form, capacityKg: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v as VehicleStatus })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-loc">Current location</Label>
              <Input
                id="v-loc"
                value={form.currentLocationName}
                onChange={(e) => setForm({ ...form, currentLocationName: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Assigned driver</Label>
              <Select
                value={form.assignedDriverId}
                onValueChange={(v) => setForm({ ...form, assignedDriverId: v })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {drivers.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name} ({d.id})
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-fuel">Fuel level (%)</Label>
              <Input
                id="v-fuel"
                type="number"
                min={0}
                max={100}
                value={form.fuelLevelPct}
                onChange={(e) => setForm({ ...form, fuelLevelPct: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-odo">Odometer (km)</Label>
              <Input
                id="v-odo"
                type="number"
                value={form.mileageKm}
                onChange={(e) => setForm({ ...form, mileageKm: e.target.value })}
              />
            </div>
            <DialogFooter className="sm:col-span-2 mt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? "Save changes" : "Add vehicle"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(o) => !o && setArchiveTarget(null)}
        title={`Archive ${archiveTarget?.registrationNumber ?? "vehicle"}?`}
        description="Archived vehicles are hidden from active dispatches and Live Fleet, preserved in browser storage, and can be restored from the Archived filter."
        confirmLabel="Archive vehicle"
        destructive
        onConfirm={() => {
          if (archiveTarget) {
            archiveVehicle(archiveTarget.id);
            toast.success(`Archived ${archiveTarget.registrationNumber}`);
          }
        }}
      />
    </div>
  );
}
