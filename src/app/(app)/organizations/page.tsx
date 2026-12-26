"use client";

import * as React from "react";
import {
  Archive,
  ArrowRightLeft,
  Building2,
  Database,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { hasUiPermission } from "@/lib/auth/permissions";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useFleetStore } from "@/stores/fleet-store";
import type { Organization } from "@/types/fleet";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { OrganizationFormDialog } from "@/components/organizations/organization-form-dialog";
import { OrganizationMembersPanel } from "@/components/organizations/organization-members-panel";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import {
  AvatarGroup,
  ClearableInput,
  TextStateSwap,
  TiltCard,
  triggerConfettiBurst,
} from "@/components/motion";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function OrganizationsPage() {
  const organizations = useFleetStore((s) => s.organizations);
  const activeOrganizationId = useFleetStore((s) => s.activeOrganizationId);
  const membersByOrg = useFleetStore((s) => s.membersByOrg);
  const vehiclesByOrg = useFleetStore((s) => s.vehiclesByOrg);
  const shipmentsByOrg = useFleetStore((s) => s.shipmentsByOrg);
  const persistenceStatus = useFleetStore((s) => s.persistenceStatus);
  const userRole = useFleetStore((s) => s.userRole);

  const switchOrganization = useFleetStore((s) => s.switchOrganization);
  const createOrganization = useFleetStore((s) => s.createOrganization);
  const updateOrganization = useFleetStore((s) => s.updateOrganization);
  const archiveOrganization = useFleetStore((s) => s.archiveOrganization);
  const restoreOrganization = useFleetStore((s) => s.restoreOrganization);
  const initializeSampleDataForOrg = useFleetStore((s) => s.initializeSampleDataForOrg);

  const canCreateOrg = hasUiPermission(userRole, "organizations:create");
  const canEditOrg = hasUiPermission(userRole, "organizations:edit");
  const canArchiveOrg = hasUiPermission(userRole, "organizations:archive");

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"All" | "Active" | "Archived">("Active");
  const [inspectedSelection, setInspectedSelection] = React.useState<{
    forActiveId: string;
    id: string;
  } | null>(null);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingOrg, setEditingOrg] = React.useState<Organization | null>(null);
  const [archiveTarget, setArchiveTarget] = React.useState<Organization | null>(null);

  const inspectedOrgId =
    inspectedSelection?.forActiveId === activeOrganizationId
      ? inspectedSelection.id
      : activeOrganizationId;

  const setInspectedOrgId = (id: string) =>
    setInspectedSelection({ forActiveId: activeOrganizationId, id });

  const filteredOrgs = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return organizations.filter((o) => {
      if (statusFilter !== "All" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        o.slug.toLowerCase().includes(q) ||
        o.industry.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q) ||
        o.state.toLowerCase().includes(q)
      );
    });
  }, [organizations, search, statusFilter]);

  const inspectedOrg =
    organizations.find((o) => o.id === inspectedOrgId) ??
    organizations.find((o) => o.id === activeOrganizationId) ??
    organizations[0];

  const getActiveVehicleCount = (orgId: string) =>
    (vehiclesByOrg[orgId] ?? []).filter((v) => !v.archivedAt).length;

  const getActiveShipmentCount = (orgId: string) =>
    (shipmentsByOrg[orgId] ?? []).filter((s) => !s.archivedAt).length;

  const totalMembersAcrossOrgs = React.useMemo(
    () => Object.values(membersByOrg).reduce((sum, list) => sum + list.length, 0),
    [membersByOrg]
  );

  const activeOrgVehicles = getActiveVehicleCount(activeOrganizationId);
  const activeOrgShipments = getActiveShipmentCount(activeOrganizationId);

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        meta={
          <div className="flex items-center gap-2 flex-wrap">
            <Badge tone="navy">Simulated Frontend Multi-Tenancy</Badge>
            <Badge tone="neutral">
              Browser Persistence v{persistenceStatus.schemaVersion}
            </Badge>
          </div>
        }
        title="Organizations"
        description="Manage simulated tenant workspaces, switch active fleets without reloading, and isolate vehicle and shipment datasets in browser storage."
        actions={
          <Button
            size="sm"
            disabled={!canCreateOrg}
            onClick={() => {
              setEditingOrg(null);
              setFormOpen(true);
            }}
          >
            <Plus className="size-3.5" strokeWidth={1.75} />
            Create organization
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile
          label="Active Organizations"
          value={organizations.filter((o) => o.status === "Active").length}
          subtext={`${organizations.length} total workspaces`}
        />
        <MetricTile
          label="Active Tenant Vehicles"
          value={activeOrgVehicles}
          subtext={organizations.find((o) => o.id === activeOrganizationId)?.name}
        />
        <MetricTile
          label="Active Tenant Shipments"
          value={activeOrgShipments}
          subtext="Isolated to selected org"
        />
        <MetricTile
          label="Simulated Members"
          value={totalMembersAcrossOrgs}
          subtext="Across all organizations"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search
              className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-[#737982]"
              strokeWidth={1.75}
            />
            <ClearableInput
              value={search}
              onValueChange={setSearch}
              placeholder="Search organizations, slug, city, industry..."
              className="h-8 pl-8 text-[12.5px] bg-white"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as "All" | "Active" | "Archived")}
          >
            <SelectTrigger aria-label="Filter organizations by status" className="h-8 w-[145px] text-[12.5px] bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="Active">Active only</SelectItem>
                <SelectItem value="Archived">Archived</SelectItem>
                <SelectItem value="All">All statuses</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        {persistenceStatus.lastSavedIso && (
          <span className="text-[11.5px] text-[#737982] tabular-nums">
            Last saved to browser storage: {formatDateTime(persistenceStatus.lastSavedIso)}
          </span>
        )}
      </div>

      {/* Organization Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredOrgs.map((org) => {
          const isCurrent = org.id === activeOrganizationId;
          const isInspected = org.id === inspectedOrg?.id;
          const vehCount = getActiveVehicleCount(org.id);
          const shpCount = getActiveShipmentCount(org.id);
          const memCount = (membersByOrg[org.id] ?? []).length;

          return (
            <TiltCard key={org.id} maxTilt={3}>
            <Card
              onClick={() => setInspectedOrgId(org.id)}
              className={cn(
                "h-full cursor-pointer transition-colors",
                isInspected ? "border-[#172B4D]" : "hover:border-[#CBD2DC]"
              )}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="truncate text-[15px]">{org.name}</CardTitle>
                      {isCurrent && <Badge tone="navy">Current</Badge>}
                    </div>
                    <CardDescription className="mt-0.5 truncate">
                      {org.industry} · {org.city}, {org.state}
                    </CardDescription>
                  </div>
                  <StatusBadge status={org.status} />
                </div>
              </CardHeader>

              <CardContent className="flex flex-col gap-3">
                <p className="text-[12.5px] text-[#58606B] line-clamp-2 min-h-[36px]">
                  {org.description}
                </p>

                <div className="grid grid-cols-3 gap-2 rounded-md bg-[#F8F9FB] p-2.5 text-center">
                  <div>
                    <p className="font-heading text-[15px] font-semibold text-[#17191C] tabular-nums">
                      {vehCount}
                    </p>
                    <p className="text-[11px] text-[#737982]">Vehicles</p>
                  </div>
                  <div>
                    <p className="font-heading text-[15px] font-semibold text-[#17191C] tabular-nums">
                      {shpCount}
                    </p>
                    <p className="text-[11px] text-[#737982]">Shipments</p>
                  </div>
                  <div>
                    <p className="font-heading text-[15px] font-semibold text-[#17191C] tabular-nums">
                      {memCount}
                    </p>
                    <p className="text-[11px] text-[#737982]">Members</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#737982]">
                  <AvatarGroup
                    maxVisible={4}
                    members={(membersByOrg[org.id] ?? []).map((m) => ({
                      id: m.id,
                      name: m.name,
                      role: m.role,
                      initials: m.name
                        .split(/\s+/)
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase(),
                    }))}
                  />
                  <span className="tabular-nums shrink-0">Created {formatDate(org.createdAt)}</span>
                </div>

                <div
                  className="flex flex-wrap items-center gap-1.5 pt-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  {org.status === "Active" ? (
                    <Button
                      size="sm"
                      variant={isCurrent ? "secondary" : "default"}
                      disabled={isCurrent}
                      onClick={() => {
                        const res = switchOrganization(org.id);
                        if (res.ok) {
                          setInspectedOrgId(org.id);
                          toast.success(`Switched active organization to ${org.name}`);
                        } else if (res.error) {
                          toast.error(res.error);
                        }
                      }}
                    >
                      <ArrowRightLeft className="size-3.5" strokeWidth={1.75} />
                      <TextStateSwap value={isCurrent ? "Active Workspace" : "Switch"} />
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!canArchiveOrg}
                      onClick={() => {
                        restoreOrganization(org.id);
                        toast.success(`Restored ${org.name}`);
                      }}
                    >
                      <RotateCcw className="size-3.5" strokeWidth={1.75} />
                      Restore
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!canEditOrg}
                    aria-label={`Edit ${org.name}`}
                    onClick={() => {
                      setEditingOrg(org);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil className="size-3.5" strokeWidth={1.75} />
                    Edit
                  </Button>

                  {org.status === "Active" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={!canArchiveOrg}
                      aria-label={`Archive ${org.name}`}
                      onClick={() => setArchiveTarget(org)}
                    >
                      <Archive className="size-3.5 text-[#737982]" strokeWidth={1.75} />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
            </TiltCard>
          );
        })}
      </div>

      {/* Selected Organization Details & Members */}
      {inspectedOrg && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="size-4 text-[#172B4D]" strokeWidth={1.75} />
                    {inspectedOrg.name}
                  </CardTitle>
                  <CardDescription className="mt-0.5">
                    ID: {inspectedOrg.id} · {inspectedOrg.industry}
                  </CardDescription>
                </div>
                <StatusBadge status={inspectedOrg.status} />
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-[12.5px]">
              <p className="text-[#58606B]">{inspectedOrg.description}</p>
              <div className="flex flex-col gap-2 rounded-md bg-[#F8F9FB] p-3">
                <div className="flex items-start gap-2 text-[#17191C]">
                  <MapPin className="size-3.5 text-[#737982] mt-0.5 shrink-0" strokeWidth={1.75} />
                  <span>
                    {inspectedOrg.address}, {inspectedOrg.city}, {inspectedOrg.state},{" "}
                    {inspectedOrg.country}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[#17191C]">
                  <Mail className="size-3.5 text-[#737982] shrink-0" strokeWidth={1.75} />
                  <span>{inspectedOrg.email}</span>
                </div>
                <div className="flex items-center gap-2 text-[#17191C]">
                  <Phone className="size-3.5 text-[#737982] shrink-0" strokeWidth={1.75} />
                  <span>{inspectedOrg.phone}</span>
                </div>
                {inspectedOrg.website && (
                  <div className="flex items-center gap-2 text-[#172B4D]">
                    <Globe className="size-3.5 text-[#737982] shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{inspectedOrg.website}</span>
                  </div>
                )}
              </div>

              {getActiveVehicleCount(inspectedOrg.id) === 0 &&
                getActiveShipmentCount(inspectedOrg.id) === 0 && (
                  <div className="rounded-md border border-[#E9EBEF] bg-[#F8F9FB] p-3 flex flex-col gap-2">
                    <p className="font-heading text-[12.5px] font-medium text-[#17191C]">
                      Empty organization workspace
                    </p>
                    <p className="text-[11.5px] text-[#737982]">
                      Load optional deterministic sample vehicles and shipments into this workspace or add records manually.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const res = initializeSampleDataForOrg(inspectedOrg.id);
                        if (res.ok) {
                          toast.success(
                            `Loaded ${res.vehiclesAdded} vehicles and ${res.shipmentsAdded} shipments into ${inspectedOrg.name}`
                          );
                        } else {
                          toast.error(res.error);
                        }
                      }}
                    >
                      <Database className="size-3.5" strokeWidth={1.75} />
                      Load sample dataset
                    </Button>
                  </div>
                )}

              <p className="text-[11px] text-[#737982]">
                Frontend isolation only: tenant separation is simulated in client memory and browser localStorage, not backed by a database or server auth.
              </p>
            </CardContent>
          </Card>

          <div className="lg:col-span-2">
            <OrganizationMembersPanel
              organizationId={inspectedOrg.id}
              organizationName={inspectedOrg.name}
            />
          </div>
        </div>
      )}

      <OrganizationFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingOrg={editingOrg}
        onSubmit={(input, opts) =>
          editingOrg
            ? updateOrganization(editingOrg.id, input)
            : createOrganization(input, opts)
        }
        onSuccess={(org) => {
          setInspectedOrgId(org.id);
          if (!editingOrg) triggerConfettiBurst();
          toast.success(
            editingOrg
              ? `Saved changes to ${org.name}`
              : `Created organization ${org.name}`
          );
        }}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(o) => !o && setArchiveTarget(null)}
        title={`Archive ${archiveTarget?.name ?? "organization"}?`}
        description="Archived organizations remain preserved in browser storage and can be restored anytime. If active, your workspace switches back to another active organization."
        confirmLabel="Archive organization"
        destructive
        onConfirm={() => {
          if (!archiveTarget) return;
          const res = archiveOrganization(archiveTarget.id);
          if (res.ok) {
            toast.success(`Archived ${archiveTarget.name}`);
          } else if (res.error) {
            toast.error(res.error);
          }
        }}
      />
    </div>
  );
}
