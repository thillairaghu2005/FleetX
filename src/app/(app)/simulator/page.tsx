"use client";

import * as React from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { useFleetStore } from "@/stores/fleet-store";
import { computeFleetKpis } from "@/data";
import {
  computeFinancialIntelligence,
  computeShipmentRisk,
} from "@/data/intelligence";
import { formatINRCompact, formatPct } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function SimulatorPage() {
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useFleetStore((s) => s.drivers);
  const shipments = useFleetStore((s) => s.shipments);
  const routes = useFleetStore((s) => s.routes);
  const maintenance = useFleetStore((s) => s.maintenance);
  const fuel = useFleetStore((s) => s.fuel);
  const fastag = useFleetStore((s) => s.fastagTransactions);

  const [unavailableCount, setUnavailableCount] = React.useState(0);
  const [fuelSpikePct, setFuelSpikePct] = React.useState(0);
  const [demandSurgePct, setDemandSurgePct] = React.useState(0);
  const [majorRouteClosed, setMajorRouteClosed] = React.useState(false);
  const [postponeMaintenance, setPostponeMaintenance] = React.useState(false);

  const baseKpis = React.useMemo(
    () => computeFleetKpis({ vehicles, drivers, shipments, routes, maintenance, fuel }),
    [vehicles, drivers, shipments, routes, maintenance, fuel]
  );

  const baseFin = React.useMemo(
    () => computeFinancialIntelligence(vehicles, shipments, fuel, maintenance, fastag),
    [vehicles, shipments, fuel, maintenance, fastag]
  );

  const shipmentRisks = React.useMemo(
    () =>
      computeShipmentRisk(shipments, routes, vehicles)
        .sort((a, b) => b.delayProbabilityPct - a.delayProbabilityPct)
        .slice(0, 12),
    [shipments, routes, vehicles]
  );

  const projection = React.useMemo(() => {
    const effectiveActive = Math.max(10, baseKpis.activeVehicles - unavailableCount);
    const capacityDeltaPct = ((effectiveActive - baseKpis.activeVehicles) / Math.max(1, baseKpis.activeVehicles)) * 100;

    const extraFuelCost = baseFin.totalFuelExpenseInr * (fuelSpikePct / 100) * (1 + demandSurgePct / 100);
    const demandCost = baseFin.totalOperatingExpenseInr * (demandSurgePct / 100) * 0.72;
    const detourCost = majorRouteClosed ? baseFin.totalFuelExpenseInr * 0.08 : 0;
    const breakdownPenalty = postponeMaintenance ? baseFin.totalMaintenanceExpenseInr * 0.25 : 0;

    const projectedCost = Math.round(
      baseFin.totalOperatingExpenseInr + extraFuelCost + demandCost + detourCost + breakdownPenalty
    );
    const projectedRevenue = Math.round(
      baseFin.totalRevenueInr * (1 + (demandSurgePct / 100) * 0.85) * (effectiveActive / Math.max(1, baseKpis.activeVehicles))
    );
    const projectedMarginPct =
      projectedRevenue > 0 ? ((projectedRevenue - projectedCost) / projectedRevenue) * 100 : 0;

    const onTimeImpact =
      unavailableCount * 0.45 +
      demandSurgePct * 0.18 +
      (majorRouteClosed ? 4.8 : 0) +
      (postponeMaintenance ? 3.2 : 0);
    const projectedOnTimePct = Math.max(52, Math.min(99, baseKpis.onTimeDeliveryRatePct - onTimeImpact));

    return {
      effectiveActive,
      capacityDeltaPct,
      projectedCost,
      projectedRevenue,
      projectedMarginPct,
      projectedOnTimePct,
      costDeltaPct: ((projectedCost - baseFin.totalOperatingExpenseInr) / Math.max(1, baseFin.totalOperatingExpenseInr)) * 100,
    };
  }, [
    baseKpis,
    baseFin,
    unavailableCount,
    fuelSpikePct,
    demandSurgePct,
    majorRouteClosed,
    postponeMaintenance,
  ]);

  const resetAll = () => {
    setUnavailableCount(0);
    setFuelSpikePct(0);
    setDemandSurgePct(0);
    setMajorRouteClosed(false);
    setPostponeMaintenance(false);
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        meta={<Badge tone="navy">Simulated Predictive &amp; Scenario Engine</Badge>}
        title="What-If Scenario Simulator & Delivery Risk"
        description="Model operational disruptions, fuel price volatility, demand surges, and maintenance deferrals against FleetX's live baseline."
        actions={
          <Button variant="outline" size="sm" onClick={resetAll}>
            <RotateCcw className="size-3.5" strokeWidth={1.75} />
            Reset scenario
          </Button>
        }
      />

      {/* Interactive Scenario Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div>
              <CardTitle>Scenario assumptions</CardTitle>
              <CardDescription>Adjust operational stress levers</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-[12.5px]">
                <Label>Vehicles unavailable</Label>
                <span className="font-heading font-semibold tabular-nums">{unavailableCount} units</span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                value={unavailableCount}
                onChange={(e) => setUnavailableCount(Number(e.target.value))}
                className="accent-[#172B4D] cursor-pointer"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-[12.5px]">
                <Label>Fuel price change</Label>
                <span className="font-heading font-semibold tabular-nums">+{fuelSpikePct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={35}
                value={fuelSpikePct}
                onChange={(e) => setFuelSpikePct(Number(e.target.value))}
                className="accent-[#172B4D] cursor-pointer"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-[12.5px]">
                <Label>Shipment demand surge</Label>
                <span className="font-heading font-semibold tabular-nums">+{demandSurgePct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                step={5}
                value={demandSurgePct}
                onChange={(e) => setDemandSurgePct(Number(e.target.value))}
                className="accent-[#172B4D] cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2.5">
              <span className="text-[12.5px] text-[#17191C]">Major corridor closed (NH-48)</span>
              <Switch checked={majorRouteClosed} onCheckedChange={setMajorRouteClosed} />
            </div>

            <div className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2.5">
              <span className="text-[12.5px] text-[#17191C]">Postpone scheduled maintenance</span>
              <Switch checked={postponeMaintenance} onCheckedChange={setPostponeMaintenance} />
            </div>
          </CardContent>
        </Card>

        {/* Projected Outcomes */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricTile
              label="Projected Fleet Capacity"
              value={`${projection.effectiveActive} units`}
              subtext={`${projection.capacityDeltaPct.toFixed(1)}% vs baseline (${baseKpis.activeVehicles})`}
            />
            <MetricTile
              label="Projected Operating Cost"
              value={formatINRCompact(projection.projectedCost)}
              subtext={`+${projection.costDeltaPct.toFixed(1)}% vs baseline`}
            />
            <MetricTile
              label="Projected Margin"
              value={formatPct(projection.projectedMarginPct)}
              subtext={`Baseline ${formatPct(baseFin.marginPct)}`}
            />
            <MetricTile
              label="Projected On-Time SLA"
              value={formatPct(projection.projectedOnTimePct)}
              subtext={`Baseline ${formatPct(baseKpis.onTimeDeliveryRatePct)}`}
            />
          </div>

          {/* Predictive Delivery Intelligence Risk Table */}
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Predictive delivery risk radar (Simulated)</CardTitle>
                <CardDescription>Active shipments most likely to miss expected delivery windows</CardDescription>
              </div>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12.5px] border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-y border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                    <th className="py-2 px-5 font-medium">Shipment</th>
                    <th className="py-2 px-4 font-medium">Delay Prob.</th>
                    <th className="py-2 px-4 font-medium">Risk Tier</th>
                    <th className="py-2 px-4 font-medium">Projected Window</th>
                    <th className="py-2 px-5 font-medium">Primary Factor</th>
                  </tr>
                </thead>
                <tbody>
                  {shipmentRisks.map((r) => (
                    <tr key={r.shipmentId} className="border-b border-[#F0F2F5] last:border-b-0">
                      <td className="py-2 px-5">
                        <Link href={`/shipments/${r.shipmentId}`} className="font-heading font-medium text-[#172B4D] hover:underline">
                          {r.shipmentId}
                        </Link>
                      </td>
                      <td className="py-2 px-4 font-heading font-semibold tabular-nums">{r.delayProbabilityPct}%</td>
                      <td className="py-2 px-4">
                        <StatusBadge status={r.riskTier === "High" ? "Delayed" : r.riskTier === "Elevated" ? "Idle" : "Available"} />
                      </td>
                      <td className="py-2 px-4 text-[#58606B] tabular-nums">{r.predictedWindow}</td>
                      <td className="py-2 px-5 text-[#737982] truncate max-w-[230px]">{r.riskFactors[0]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
