"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useFleetStore } from "@/stores/fleet-store";
import { formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { StatusBadge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CHART_COLORS, TOOLTIP_STYLE } from "@/components/charts/chart-theme";

export default function WarehousesPage() {
  const warehouses = useFleetStore((s) => s.warehouses);

  const totals = React.useMemo(() => {
    const cap = warehouses.reduce((s, w) => s + w.capacityUnits, 0);
    const occ = warehouses.reduce((s, w) => s + w.occupiedUnits, 0);
    const recv = warehouses.reduce((s, w) => s + w.receivingQueue, 0);
    const disp = warehouses.reduce((s, w) => s + w.dispatchQueue, 0);
    const wait = Math.round(
      warehouses.reduce((s, w) => s + w.avgWaitMin, 0) / Math.max(1, warehouses.length)
    );
    return { cap, occ, utilPct: Math.round((occ / Math.max(1, cap)) * 100), recv, disp, wait };
  }, [warehouses]);

  const chartData = React.useMemo(
    () =>
      warehouses.map((w) => ({
        city: w.city,
        utilizedPct: Math.round((w.occupiedUnits / w.capacityUnits) * 100),
        activeShipments: w.activeShipments,
      })),
    [warehouses]
  );

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        title="Warehouse & Hub Management"
        description="Monitor regional distribution centers, dock receiving and dispatch queues, vehicle wait times, and pallet capacity utilization."
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Logistics Hubs" value={warehouses.length} subtext="Pan-India network" />
        <MetricTile label="Capacity Utilization" value={`${totals.utilPct}%`} subtext={`${formatNumber(totals.occ)} / ${formatNumber(totals.cap)} pallets`} />
        <MetricTile label="Dock Queues" value={totals.recv + totals.disp} subtext={`${totals.recv} receiving · ${totals.disp} dispatch`} />
        <MetricTile label="Avg Vehicle Wait" value={`${totals.wait} min`} subtext="Turnaround benchmark" />
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Hub capacity utilization (%)</CardTitle>
            <CardDescription>Occupied pallet capacity across regional fulfillment centers</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
              <XAxis dataKey="city" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis unit="%" domain={[0, 100]} tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip {...TOOLTIP_STYLE} />
              <Bar dataKey="utilizedPct" name="Capacity %" fill={CHART_COLORS.navy} radius={[4, 4, 0, 0]} maxBarSize={38} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {warehouses.map((w) => {
          const pct = Math.round((w.occupiedUnits / w.capacityUnits) * 100);
          return (
            <Card key={w.id}>
              <CardHeader>
                <div>
                  <CardTitle>{w.name}</CardTitle>
                  <CardDescription>{w.code} · {w.city}, {w.state}</CardDescription>
                </div>
                <StatusBadge status={w.status === "Near Capacity" ? "Delayed" : "Available"} />
              </CardHeader>
              <CardContent className="flex flex-col gap-3 text-[12.5px]">
                <div>
                  <div className="flex justify-between text-[11.5px] text-[#737982] mb-1">
                    <span>Capacity ({formatNumber(w.occupiedUnits)} / {formatNumber(w.capacityUnits)})</span>
                    <span className="font-heading font-medium text-[#17191C] tabular-nums">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#ECEFF3] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: pct > 85 ? "#A16207" : "#172B4D",
                      }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-md bg-[#F8F9FB] p-2.5 text-[11.5px]">
                  <div>
                    <span className="text-[#9AA0A8]">Receiving Queue</span>
                    <p className="font-heading font-semibold text-[#17191C] tabular-nums">{w.receivingQueue} bays</p>
                  </div>
                  <div>
                    <span className="text-[#9AA0A8]">Dispatch Queue</span>
                    <p className="font-heading font-semibold text-[#17191C] tabular-nums">{w.dispatchQueue} bays</p>
                  </div>
                  <div>
                    <span className="text-[#9AA0A8]">Avg Wait Time</span>
                    <p className="font-medium text-[#17191C] tabular-nums">{w.avgWaitMin} min</p>
                  </div>
                  <div>
                    <span className="text-[#9AA0A8]">Active Shipments</span>
                    <p className="font-medium text-[#17191C] tabular-nums">{w.activeShipments}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
