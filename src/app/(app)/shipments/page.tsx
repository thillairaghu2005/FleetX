"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { type ColumnDef } from "@tanstack/react-table";
import { Archive, Eye, Package, Pencil, Plus, RotateCcw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { useShipmentStore } from "@/stores/shipment-store";
import { useVehicleStore } from "@/stores/vehicle-store";
import { useActiveOrganization } from "@/hooks/use-active-organization";
import { hasUiPermission } from "@/lib/auth/permissions";
import type { Shipment, ShipmentPriority, ShipmentStatus, ShipmentType } from "@/types/fleet";
import { exportToCsv } from "@/lib/csv";
import { formatDate, formatINR, formatNumber } from "@/lib/format";
import { validateUploadFile } from "@/lib/security/sanitize";
import { SHIPMENT_TRANSITIONS } from "@/lib/validation/schemas";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { DataTable, SortableHeader } from "@/components/tables/data-table";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
} from "@/components/motion";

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

const PRIORITIES: ShipmentPriority[] = ["Standard", "Express", "Priority"];

export default function ShipmentsPage() {
  const router = useRouter();
  const routes = useFleetStore((s) => s.routes);
  const drivers = useFleetStore((s) => s.drivers);
  const userRole = useFleetStore((s) => s.userRole);
  const initializeSampleDataForOrg = useFleetStore((s) => s.initializeSampleDataForOrg);
  const { activeOrganization, activeOrganizationId } = useActiveOrganization();
  const { vehicles: orgVehicles } = useVehicleStore();
  const {
    allOrgShipments,
    shipments: activeShipments,
    createShipmentResult,
    updateShipmentResult,
    transitionShipmentResult,
    archiveShipment,
    restoreShipment,
    cancelShipment,
    bulkUpdateShipmentStatus,
    bulkArchiveShipments,
    importShipmentsBatch,
  } = useShipmentStore();

  const canCreate = hasUiPermission(userRole, "shipments:create");
  const canEdit = hasUiPermission(userRole, "shipments:edit");
  const canArchive = hasUiPermission(userRole, "shipments:archive");
  const canCancel = hasUiPermission(userRole, "shipments:cancel");

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [priorityFilter, setPriorityFilter] = React.useState("all");
  const [destinationFilter, setDestinationFilter] = React.useState("all");
  const [routeFilter, setRouteFilter] = React.useState("all");
  const [archiveView, setArchiveView] = React.useState<"active" | "archived" | "all">("active");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Shipment | null>(null);
  const [cancelTarget, setCancelTarget] = React.useState<Shipment | null>(null);
  const [archiveTarget, setArchiveTarget] = React.useState<Shipment | null>(null);

  const [customerName, setCustomerName] = React.useState("");
  const [customerContact, setCustomerContact] = React.useState("+91 98401 44512");
  const [routeId, setRouteId] = React.useState(routes[0]?.id ?? "RT-001");
  const [vehicleId, setVehicleId] = React.useState("none");
  const [type, setType] = React.useState<ShipmentType>("General Freight");
  const [priority, setPriority] = React.useState<ShipmentPriority>("Standard");
  const [statusInput, setStatusInput] = React.useState<ShipmentStatus>("Pending");
  const [weightKg, setWeightKg] = React.useState("2400");
  const [valueInr, setValueInr] = React.useState("320000");
  const [expectedDate, setExpectedDate] = React.useState("2026-12-29");
  const [deliveryNotes, setDeliveryNotes] = React.useState("");
  const [formError, setFormError] = React.useState("");

  const routeMap = React.useMemo(
    () => new Map(routes.map((r) => [r.id, r])),
    [routes]
  );
  const vehicleMap = React.useMemo(
    () => new Map(orgVehicles.map((v) => [v.id, v])),
    [orgVehicles]
  );

  const scopedBase = React.useMemo(() => {
    if (archiveView === "active") return activeShipments;
    if (archiveView === "archived") return allOrgShipments.filter((s) => Boolean(s.archivedAt));
    return allOrgShipments;
  }, [archiveView, activeShipments, allOrgShipments]);

  const destinations = React.useMemo(
    () => Array.from(new Set(scopedBase.map((s) => s.destination))).sort(),
    [scopedBase]
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedBase.filter((s) => {
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (priorityFilter !== "all" && (s.priority ?? "Standard") !== priorityFilter) return false;
      if (destinationFilter !== "all" && s.destination !== destinationFilter) return false;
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
  }, [scopedBase, search, statusFilter, priorityFilter, destinationFilter, routeFilter]);

  const counts = React.useMemo(
    () => ({
      total: activeShipments.length,
      inTransit: activeShipments.filter(
        (s) => s.status === "In Transit" || s.status === "Out for Delivery"
      ).length,
      delivered: activeShipments.filter((s) => s.status === "Delivered").length,
      delayed: activeShipments.filter((s) => s.status === "Delayed").length,
    }),
    [activeShipments]
  );

  const openCreate = () => {
    setEditing(null);
    setCustomerName("");
    setCustomerContact("+91 98401 44512");
    setRouteId(routes[0]?.id ?? "RT-001");
    setVehicleId("none");
    setType("General Freight");
    setPriority("Standard");
    setStatusInput("Pending");
    setWeightKg("2400");
    setValueInr("320000");
    setExpectedDate("2026-12-29");
    setDeliveryNotes("");
    setFormError("");
    setDialogOpen(true);
  };

  const openEdit = (s: Shipment) => {
    setEditing(s);
    setCustomerName(s.customerName);
    setCustomerContact(s.customerContact);
    setRouteId(s.routeId);
    setVehicleId(s.assignedVehicleId ?? "none");
    setType(s.type);
    setPriority(s.priority ?? "Standard");
    setStatusInput(s.status);
    setWeightKg(String(s.weightKg));
    setValueInr(String(s.valueInr));
    setExpectedDate(s.expectedDeliveryDate.slice(0, 10));
    setDeliveryNotes(s.deliveryNotes ?? "");
    setFormError("");
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const route = routeMap.get(routeId) ?? routes[0];
    const selectedVehicleId = vehicleId !== "none" ? vehicleId : null;
    const assignedVeh = selectedVehicleId ? vehicleMap.get(selectedVehicleId) ?? null : null;
    const assignedDrv = assignedVeh?.assignedDriverId
      ? drivers.find((d) => d.id === assignedVeh.assignedDriverId) ?? null
      : null;

    if (editing) {
      if (statusInput !== editing.status) {
        const transRes = transitionShipmentResult(
          editing.id,
          statusInput,
          deliveryNotes.trim() || `Updated status via Shipments edit form.`
        );
        if (!transRes.ok) {
          setFormError(transRes.error);
          return;
        }
      }
      const res = updateShipmentResult(editing.id, {
        origin: route.origin,
        destination: route.destination,
        customerName: customerName.trim(),
        customerContact: customerContact.trim(),
        assignedVehicleId: selectedVehicleId,
        assignedDriverId: assignedDrv?.id ?? null,
        routeId: route.id,
        weightKg: Number(weightKg) || 1,
        type,
        priority,
        valueInr: Number(valueInr) || 1000,
        expectedDeliveryDate: new Date(expectedDate).toISOString(),
        deliveryNotes: deliveryNotes.trim(),
      });
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      toast.success(`Updated shipment ${res.shipment.id} · saved to browser storage`);
    } else {
      const res = createShipmentResult({
        origin: route.origin,
        destination: route.destination,
        customerName: customerName.trim(),
        customerContact: customerContact.trim(),
        assignedVehicleId: selectedVehicleId,
        assignedDriverId: assignedDrv?.id ?? null,
        routeId: route.id,
        weightKg: Math.max(1, Number(weightKg) || 1000),
        type,
        priority,
        valueInr: Math.max(1000, Number(valueInr) || 100000),
        createdDate: new Date().toISOString(),
        expectedDeliveryDate: new Date(expectedDate).toISOString(),
        actualDeliveryDate: null,
        status: selectedVehicleId ? "Confirmed" : "Pending",
        onTime: null,
        deliveryNotes: deliveryNotes.trim(),
      });
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      toast.success(`Created shipment ${res.shipment.id} · saved to browser storage`);
    }

    setDialogOpen(false);
    setFormError("");
  };

  const handleExport = () => {
    const slug = activeOrganization?.slug ?? "org";
    exportToCsv(
      `fleetx-shipments-${slug}`,
      filtered.map((s) => ({
        id: s.id,
        organizationId: s.organizationId ?? activeOrganizationId,
        trackingNumber: s.trackingNumber,
        origin: s.origin,
        destination: s.destination,
        customerName: s.customerName,
        vehicle: s.assignedVehicleId
          ? vehicleMap.get(s.assignedVehicleId)?.registrationNumber ?? s.assignedVehicleId
          : "",
        type: s.type,
        priority: s.priority ?? "Standard",
        weightKg: s.weightKg,
        valueInr: s.valueInr,
        expectedDelivery: formatDate(s.expectedDeliveryDate),
        status: s.status,
      }))
    );
    toast.success(`Exported ${filtered.length} shipments for ${activeOrganization?.name}`);
  };

  const handleImportCsv = async (file: File) => {
    const check = validateUploadFile(file, {
      allowedMimeTypes: ["text/csv", "application/vnd.ms-excel", "text/plain"],
      allowedExtensions: ["csv"],
      maxBytes: 2 * 1024 * 1024,
    });
    if (!check.valid) {
      toast.error(check.error ?? "Invalid CSV upload");
      return;
    }
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      toast.error("CSV needs a header row and at least one shipment row.");
      return;
    }
    const items = lines.slice(1, 301).map((line, idx) => {
      const cols = line.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
      const route = routes[idx % routes.length];
      return {
        origin: cols[0] || route.origin,
        destination: cols[1] || route.destination,
        customerName: cols[2] || `Imported Customer ${idx + 1}`,
        customerContact: cols[3] || "+91 98401 44512",
        assignedVehicleId: null,
        assignedDriverId: null,
        routeId: route.id,
        weightKg: Math.max(10, Number(cols[4]) || 1200),
        type: (SHIPMENT_TYPES.includes(cols[5] as ShipmentType)
          ? cols[5]
          : "General Freight") as ShipmentType,
        priority: (PRIORITIES.includes(cols[6] as ShipmentPriority)
          ? cols[6]
          : "Standard") as ShipmentPriority,
        valueInr: Math.max(1000, Number(cols[7]) || 150000),
        createdDate: new Date().toISOString(),
        expectedDeliveryDate: new Date(Date.now() + 3 * 86400000).toISOString(),
        actualDeliveryDate: null,
        status: "Pending" as ShipmentStatus,
        onTime: null,
        deliveryNotes: "Imported via CSV batch",
      };
    });

    const added = importShipmentsBatch(items);
    toast.success(`Imported ${added} shipments into ${activeOrganization?.name}`);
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
            <span className="text-[#17191C] truncate max-w-[190px]">
              {row.original.customerName}
            </span>
            <span className="text-[11.5px] text-[#737982]">
              {row.original.type} · {row.original.priority ?? "Standard"}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "assignedVehicleId",
        header: "Vehicle",
        cell: ({ row }) => {
          const plate = row.original.assignedVehicleId
            ? vehicleMap.get(row.original.assignedVehicleId)?.registrationNumber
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
        meta: { align: "right" },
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
        meta: { align: "right" },
        header: ({ column }) => (
          <SortableHeader label="Declared value" onClick={column.getToggleSortingHandler()} />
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
          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <FavoriteButton
              itemKey={`shipment:${row.original.id}`}
              label={`Bookmark ${row.original.id}`}
              onToggle={(bookmarked) =>
                toast.info(
                  bookmarked
                    ? `Pinned shipment ${row.original.id}`
                    : `Unpinned shipment ${row.original.id}`
                )
              }
            />
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Track shipment"
              onClick={() => router.push(`/shipments/${row.original.id}`)}
            >
              <Eye className="size-3.5" strokeWidth={1.75} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={!canEdit}
              aria-label="Edit shipment"
              onClick={() => openEdit(row.original)}
            >
              <Pencil className="size-3.5" strokeWidth={1.75} />
            </Button>
            {row.original.status !== "Delivered" && row.original.status !== "Cancelled" && (
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={!canCancel}
                aria-label="Cancel shipment"
                onClick={() => setCancelTarget(row.original)}
              >
                <XCircle className="size-3.5 text-[#8F2424]" strokeWidth={1.75} />
              </Button>
            )}
            {row.original.archivedAt ? (
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={!canArchive}
                aria-label="Restore shipment"
                onClick={() => {
                  restoreShipment(row.original.id);
                  toast.success(`Restored shipment ${row.original.id}`);
                }}
              >
                <RotateCcw className="size-3.5 text-[#172B4D]" strokeWidth={1.75} />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={!canArchive}
                aria-label="Archive shipment"
                onClick={() => setArchiveTarget(row.original)}
              >
                <Archive className="size-3.5 text-[#737982]" strokeWidth={1.75} />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [vehicleMap, router, canEdit, canCancel, canArchive, restoreShipment]
  );

  const allowedTransitions = React.useMemo(() => {
    if (!editing) return SHIPMENT_STATUSES;
    const nexts = SHIPMENT_TRANSITIONS[editing.status] ?? [];
    return [editing.status, ...(nexts as ShipmentStatus[])];
  }, [editing]);

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        meta={
          <div className="flex items-center gap-2 flex-wrap">
            <Badge tone="navy">{activeOrganization?.name}</Badge>
            <Badge tone="neutral">Browser Persistent Manifest</Badge>
          </div>
        }
        title="Shipments"
        description={`Track freight orders, vehicle assignments, status transitions, and delivery timelines for ${activeOrganization?.name}.`}
        actions={
          <Button size="sm" disabled={!canCreate} onClick={openCreate}>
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

      {allOrgShipments.length === 0 ? (
        <div className="flex flex-col gap-3">
          <EmptyState
            icon={Package}
            title={`No shipments in ${activeOrganization?.name}`}
            description="Create a shipment order for this organization or load optional sample shipments."
            actionLabel={canCreate ? "Create shipment" : undefined}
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
                Load sample shipments &amp; fleet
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
          searchPlaceholder="Search ID, tracking, customer, city..."
          onExport={handleExport}
          onImportCsv={canCreate ? handleImportCsv : undefined}
          enableRowSelection={canEdit || canArchive}
          getRowId={(s) => s.id}
          bulkActions={(selected, clear) => (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={!canEdit}
                onClick={() => {
                  const updated = bulkUpdateShipmentStatus(
                    selected.map((s) => s.id),
                    "Confirmed"
                  );
                  clear();
                  toast.success(`Transitioned ${updated} eligible shipments to Confirmed`);
                }}
              >
                Confirm Selected
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!canArchive}
                onClick={() => {
                  bulkArchiveShipments(selected.map((s) => s.id));
                  clear();
                  toast.success(`Archived ${selected.length} shipments`);
                }}
              >
                Archive Selected
              </Button>
            </>
          )}
          savedFilterModule="shipments"
          currentFilterState={{
            status: statusFilter,
            priority: priorityFilter,
            destination: destinationFilter,
            route: routeFilter,
          }}
          onApplySavedFilter={(s, f) => {
            setSearch(s);
            if (f.status) setStatusFilter(f.status);
            if (f.priority) setPriorityFilter(f.priority);
            if (f.destination) setDestinationFilter(f.destination);
            if (f.route) setRouteFilter(f.route);
          }}
          pageSize={15}
          onRowClick={(s) => router.push(`/shipments/${s.id}`)}
          filters={
            <>
              <Select
                value={archiveView}
                onValueChange={(v) => setArchiveView(v as "active" | "archived" | "all")}
              >
                <SelectTrigger aria-label="Filter active or archived shipments" className="h-8 w-[125px] text-[12.5px]">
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
                <SelectTrigger aria-label="Filter by shipment status" className="h-8 w-[145px] text-[12.5px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All statuses</SelectItem>
                    {SHIPMENT_STATUSES.map((st) => (
                      <SelectItem key={st} value={st}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger aria-label="Filter by shipment priority" className="h-8 w-[130px] text-[12.5px]">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All priorities</SelectItem>
                    {PRIORITIES.map((pr) => (
                      <SelectItem key={pr} value={pr}>
                        {pr}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Select value={destinationFilter} onValueChange={setDestinationFilter}>
                <SelectTrigger aria-label="Filter by destination city" className="h-8 w-[145px] text-[12.5px]">
                  <SelectValue placeholder="Destination" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All destinations</SelectItem>
                    {destinations.map((city) => (
                      <SelectItem key={city} value={city}>
                        {city}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Select value={routeFilter} onValueChange={setRouteFilter}>
                <SelectTrigger aria-label="Filter by route corridor" className="h-8 w-[170px] text-[12.5px]">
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
      )}

      {/* Create / Edit Shipment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit shipment ${editing.id}` : "Create shipment"}</DialogTitle>
            <DialogDescription>
              {editing
                ? `Update consignment details, capacity-checked vehicle assignment, or validated status for ${activeOrganization?.name}.`
                : `Schedule a new consignment inside ${activeOrganization?.name}.`}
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
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="s-cust">Customer name</Label>
              <Input
                id="s-cust"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. TVS Supply Chain Solutions"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="s-contact">Customer contact</Label>
              <Input
                id="s-contact"
                value={customerContact}
                onChange={(e) => setCustomerContact(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Cargo type</Label>
              <Select value={type} onValueChange={(v) => setType(v as ShipmentType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {SHIPMENT_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Priority</Label>
              <Select
                value={priority}
                onValueChange={(v) => setPriority(v as ShipmentPriority)}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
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
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label>Assign organization vehicle ({orgVehicles.filter((v) => v.status !== "Maintenance" && v.status !== "Offline").length} eligible)</Label>
              <Select value={vehicleId} onValueChange={setVehicleId}>
                <SelectTrigger aria-label="Assign vehicle">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {orgVehicles
                      .filter((v) => v.status !== "Maintenance" && v.status !== "Offline")
                      .map((v) => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.registrationNumber} · {formatNumber(v.capacityKg)} kg cap ({v.status})
                        </SelectItem>
                      ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            {editing && (
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label>Status transition (validated state machine)</Label>
                <Select
                  value={statusInput}
                  onValueChange={(v) => setStatusInput(v as ShipmentStatus)}
                >
                  <SelectTrigger aria-label="Shipment status"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {allowedTransitions.map((st) => (
                        <SelectItem key={st} value={st}>
                          {st}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="s-wt">Weight (kg)</Label>
              <Input
                id="s-wt"
                type="number"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="s-val">Declared value (INR)</Label>
              <Input
                id="s-val"
                type="number"
                value={valueInr}
                onChange={(e) => setValueInr(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="s-exp">Expected delivery date</Label>
              <Input
                id="s-exp"
                type="date"
                value={expectedDate}
                onChange={(e) => setExpectedDate(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="s-notes">Delivery notes / reason</Label>
              <Textarea
                id="s-notes"
                rows={2}
                value={deliveryNotes}
                onChange={(e) => setDeliveryNotes(e.target.value)}
                placeholder="Optional dispatch instructions or status update reason"
              />
            </div>
            <DialogFooter className="sm:col-span-2 mt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {editing ? "Save shipment" : "Create shipment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(o) => !o && setCancelTarget(null)}
        title={`Cancel shipment ${cancelTarget?.id ?? ""}?`}
        description="This marks the shipment as Cancelled and appends a cancellation event to its persistent tracking timeline."
        confirmLabel="Cancel shipment"
        destructive
        onConfirm={() => {
          if (cancelTarget) {
            cancelShipment(cancelTarget.id);
            toast.success(`Shipment ${cancelTarget.id} cancelled`);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(o) => !o && setArchiveTarget(null)}
        title={`Archive shipment ${archiveTarget?.id ?? ""}?`}
        description="Archived shipments stay saved in browser storage and can be viewed or restored via the Archived filter."
        confirmLabel="Archive shipment"
        destructive
        onConfirm={() => {
          if (archiveTarget) {
            archiveShipment(archiveTarget.id);
            toast.success(`Archived shipment ${archiveTarget.id}`);
          }
        }}
      />
    </div>
  );
}
