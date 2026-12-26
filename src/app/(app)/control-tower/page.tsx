"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Radio,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { computeFleetKpis } from "@/data";
import {
  computePredictiveHealth,
  computeShipmentRisk,
} from "@/data/intelligence";
import { formatDateTime, formatINR, formatPct } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ControlTowerPage() {
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useFleetStore((s) => s.drivers);
  const shipments = useFleetStore((s) => s.shipments);
  const routes = useFleetStore((s) => s.routes);
  const maintenance = useFleetStore((s) => s.maintenance);
  const fuel = useFleetStore((s) => s.fuel);
  const incidents = useFleetStore((s) => s.incidents);
  const fuelAnomalies = useFleetStore((s) => s.fuelAnomalies);
  const complianceDocs = useFleetStore((s) => s.complianceDocs);
  const approvals = useFleetStore((s) => s.approvals);
  const emergencyVehicleIds = useFleetStore((s) => s.emergencyVehicleIds);
  const updateIncidentStatus = useFleetStore((s) => s.updateIncidentStatus);
  const decideApproval = useFleetStore((s) => s.decideApproval);
  const setCopilotOpen = useFleetStore((s) => s.setCopilotOpen);

  const kpis = React.useMemo(
    () => computeFleetKpis({ vehicles, drivers, shipments, routes, maintenance, fuel }),
    [vehicles, drivers, shipments, routes, maintenance, fuel]
  );

  const healthPreds = React.useMemo(
    () => computePredictiveHealth(vehicles, maintenance),
    [vehicles, maintenance]
  );
  const shipmentRisks = React.useMemo(
    () => computeShipmentRisk(shipments, routes, vehicles),
    [shipments, routes, vehicles]
  );

  const criticalIncidents = React.useMemo(
    () =>
      incidents
        .filter((i) => i.status !== "Resolved")
        .sort((a, b) => {
          const rank = { Critical: 0, High: 1, Medium: 2, Low: 3 };
          return rank[a.severity] - rank[b.severity];
        }),
    [incidents]
  );

  const delayedShipments = React.useMemo(
    () => shipments.filter((s) => s.status === "Delayed").slice(0, 8),
    [shipments]
  );

  const disruptedRoutes = React.useMemo(
    () => routes.filter((r) => r.status === "Delayed"),
    [routes]
  );

  const criticalVehicles = React.useMemo(
    () =>
      healthPreds
        .filter((h) => h.riskLevel === "Critical" || h.riskLevel === "High")
        .sort((a, b) => b.riskScore - a.riskScore)
        .slice(0, 6),
    [healthPreds]
  );

  const pendingApprovals = approvals.filter((a) => a.status === "Pending");
  const expiredDocs = complianceDocs.filter(
    (d) => d.verificationStatus === "Expired" || d.verificationStatus === "Expiring Soon"
  ).length;
  const openAnomalies = fuelAnomalies.filter((f) => f.status === "Flagged").length;

  // Operational Risk Index (0-100 deterministic score)
  const riskScore = Math.min(
    95,
    Math.round(
      criticalIncidents.filter((i) => i.severity === "Critical").length * 10 +
        disruptedRoutes.length * 4 +
        kpis.overdueMaintenanceCount * 1.5 +
        openAnomalies * 4 +
        emergencyVehicleIds.length * 12
    )
  );

  const riskLabel =
    riskScore >= 60 ? "Elevated Risk" : riskScore >= 30 ? "Moderate Watch" : "Nominal";

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <span>Central Command Center</span>
            <Badge tone="navy">Simulated Operations Feed</Badge>
            <Badge tone={riskScore >= 60 ? "danger" : riskScore >= 30 ? "warning" : "success"}>
              Operational Risk: {riskLabel} ({riskScore}/100)
            </Badge>
          </div>
        }
        title="Logistics Control Tower"
        description="Unified command surface monitoring live fleet movement, delayed shipments, predictive vehicle alerts, route disruptions, and priority incidents."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setCopilotOpen(true)}>
              <Sparkles className="size-3.5" strokeWidth={1.75} />
              Ask Copilot
            </Button>
            <Button size="sm" asChild>
              <Link href="/live-fleet">
                <Radio className="size-3.5" strokeWidth={1.75} />
                Open Live Fleet Map
              </Link>
            </Button>
          </>
        }
      />

      {/* Command KPIs */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <MetricTile
          label="Live In Transit"
          value={kpis.inTransitVehicles}
          subtext={`${kpis.availableVehicles} available · ${kpis.idleVehicles} idle`}
        />
        <MetricTile
          label="Delayed Shipments"
          value={kpis.delayedShipments}
          subtext={`${shipmentRisks.filter((r) => r.riskTier === "High").length} high delay risk`}
        />
        <MetricTile
          label="Active Incidents"
          value={criticalIncidents.length}
          subtext={`${criticalIncidents.filter((i) => i.severity === "Critical").length} critical priority`}
        />
        <MetricTile
          label="Route Disruptions"
          value={disruptedRoutes.length}
          subtext={`Out of ${routes.length} corridors`}
        />
        <MetricTile
          label="Driver Readiness"
          value={`${drivers.filter((d) => d.status === "Available" || d.status === "On Duty").length}`}
          subtext={`${drivers.filter((d) => d.status === "In Transit").length} on highway`}
        />
        <MetricTile
          label="Compliance & Fuel Flags"
          value={expiredDocs + openAnomalies}
          subtext={`${expiredDocs} doc alerts · ${openAnomalies} fuel flags`}
        />
      </section>

      {/* Main Grid: Priority Incident Queue + Approvals & Disruptions */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2 overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Priority-based incident queue</CardTitle>
              <CardDescription>
                Ranked by operational severity across breakdowns, route blocks, and delivery exceptions
              </CardDescription>
            </div>
            <Link
              href="/incidents"
              className="inline-flex items-center gap-1 text-[12px] font-heading text-[#172B4D] hover:underline"
            >
              Manage all <ArrowRight className="size-3.5" strokeWidth={1.75} />
            </Link>
          </CardHeader>
          <div className="divide-y divide-[#F0F2F5]">
            {criticalIncidents.slice(0, 6).map((inc) => (
              <div
                key={inc.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#F8F9FB]"
              >
                <div className="min-w-0 flex-1">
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
                  <p className="text-[12px] text-[#737982] mt-0.5">
                    {inc.location} · {inc.vehicleId ?? "No vehicle"} · Reported {formatDateTime(inc.reportedAtIso)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {inc.status === "Open" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        updateIncidentStatus(inc.id, "Investigating", "Picked up from Control Tower");
                        toast.info(`${inc.id} moved to Investigating`);
                      }}
                    >
                      Investigate
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      updateIncidentStatus(inc.id, "Resolved", "Resolved via Control Tower");
                      toast.success(`Resolved ${inc.id}`);
                    }}
                  >
                    <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
                    Resolve
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Operational Risk & Approvals */}
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Operational risk indicators</CardTitle>
                <CardDescription>Cross-module exception signals</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5 text-[12.5px]">
              <Link
                href="/maintenance"
                className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2.5 hover:bg-[#EEF2F7]"
              >
                <span className="text-[#17191C]">Critical / High maintenance risk</span>
                <span className="font-heading font-semibold text-[#8F2424] tabular-nums">
                  {healthPreds.filter((h) => h.riskLevel === "Critical" || h.riskLevel === "High").length} units
                </span>
              </Link>
              <Link
                href="/compliance"
                className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2.5 hover:bg-[#EEF2F7]"
              >
                <span className="text-[#17191C]">Expired or expiring documents</span>
                <span className="font-heading font-semibold text-[#85520A] tabular-nums">
                  {expiredDocs} docs
                </span>
              </Link>
              <Link
                href="/fuel"
                className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2.5 hover:bg-[#EEF2F7]"
              >
                <span className="text-[#17191C]">Flagged fuel anomalies</span>
                <span className="font-heading font-semibold text-[#8F2424] tabular-nums">
                  {openAnomalies} flags
                </span>
              </Link>
              <Link
                href="/dispatch"
                className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2.5 hover:bg-[#EEF2F7]"
              >
                <span className="text-[#17191C]">Unassigned shipments</span>
                <span className="font-heading font-semibold text-[#172B4D] tabular-nums">
                  {shipments.filter((s) => !s.assignedVehicleId && s.status !== "Cancelled").length} orders
                </span>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Pending approvals ({pendingApprovals.length})</CardTitle>
                <CardDescription>Dispatch & high-value maintenance</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5">
              {pendingApprovals.length === 0 ? (
                <p className="text-[12.5px] text-[#737982]">All workflow approvals cleared.</p>
              ) : (
                pendingApprovals.slice(0, 4).map((apr) => (
                  <div
                    key={apr.id}
                    className="rounded-md border border-[#E9EBEF] p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12.5px] font-heading font-medium text-[#17191C]">
                        {apr.title}
                      </p>
                      {apr.amountInr && (
                        <span className="font-heading text-[12px] font-semibold text-[#172B4D] tabular-nums shrink-0">
                          {formatINR(apr.amountInr)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#737982]">By {apr.requestedBy}</span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 px-2 text-[11.5px]"
                          onClick={() => {
                            decideApproval(apr.id, "Rejected");
                            toast.info(`Rejected ${apr.referenceId}`);
                          }}
                        >
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          className="h-7 px-2 text-[11.5px]"
                          onClick={() => {
                            decideApproval(apr.id, "Approved");
                            toast.success(`Approved ${apr.referenceId}`);
                          }}
                        >
                          Approve
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Bottom Grid: Delayed Shipments, Predictive Vehicle Alerts, Route Disruptions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Delayed shipments</CardTitle>
              <CardDescription>Immediate recovery queue</CardDescription>
            </div>
            <Link href="/shipments" className="text-[12px] font-heading text-[#172B4D] hover:underline">
              All shipments
            </Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {delayedShipments.map((s) => (
              <Link
                key={s.id}
                href={`/shipments/${s.id}`}
                className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2 hover:bg-[#EEF2F7]"
              >
                <div className="min-w-0">
                  <p className="font-heading text-[12.5px] font-medium text-[#172B4D]">
                    {s.id} · {s.origin} to {s.destination}
                  </p>
                  <p className="text-[11.5px] text-[#737982] truncate">{s.customerName}</p>
                </div>
                <StatusBadge status="Delayed" />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Critical vehicle health alerts</CardTitle>
              <CardDescription>Simulated predictive risk ranking</CardDescription>
            </div>
            <Link href="/maintenance" className="text-[12px] font-heading text-[#172B4D] hover:underline">
              Health matrix
            </Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {criticalVehicles.map((h) => (
              <Link
                key={h.vehicleId}
                href={`/vehicles/${h.vehicleId}`}
                className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2 hover:bg-[#EEF2F7]"
              >
                <div className="min-w-0">
                  <p className="font-heading text-[12.5px] font-medium text-[#17191C]">
                    {h.registrationNumber} · {h.predictedService}
                  </p>
                  <p className="text-[11.5px] text-[#737982] truncate">
                    Health {h.overallHealth}% · Est. {formatINR(h.estimatedCostInr)}
                  </p>
                </div>
                <StatusBadge status={h.riskLevel} />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Route disruptions</CardTitle>
              <CardDescription>Corridors with active delay status</CardDescription>
            </div>
            <Link href="/route-optimization" className="text-[12px] font-heading text-[#172B4D] hover:underline">
              Optimize
            </Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {disruptedRoutes.map((r) => (
              <Link
                key={r.id}
                href={`/routes/${r.id}`}
                className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2 hover:bg-[#EEF2F7]"
              >
                <div className="min-w-0">
                  <p className="font-heading text-[12.5px] font-medium text-[#17191C] truncate">
                    {r.name}
                  </p>
                  <p className="text-[11.5px] text-[#737982]">
                    {r.code} · SLA {formatPct(r.onTimeRatePct)} · {r.shipmentCount} orders
                  </p>
                </div>
                <AlertTriangle className="size-4 text-[#8F2424] shrink-0" strokeWidth={1.75} />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
