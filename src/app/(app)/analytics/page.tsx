"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { computeFleetKpis } from "@/data";
import { exportToCsv } from "@/lib/csv";
import { formatDuration, formatINR, formatKm, formatNumber, formatPct } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CHART_COLORS, TOOLTIP_STYLE } from "@/components/charts/chart-theme";
import {
  ShimmerText,
  SkeletonMetricGrid,
  SkeletonReveal,
} from "@/components/motion";

export default function AnalyticsPage() {
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useFleetStore((s) => s.drivers);
  const shipments = useFleetStore((s) => s.shipments);
  const routes = useFleetStore((s) => s.routes);
  const maintenance = useFleetStore((s) => s.maintenance);
  const fuel = useFleetStore((s) => s.fuel);

  const kpis = React.useMemo(
    () =>
      computeFleetKpis({
        vehicles,
        drivers,
        shipments,
        routes,
        maintenance,
        fuel,
      }),
    [vehicles, drivers, shipments, routes, maintenance, fuel]
  );

  const fleetByCategory = React.useMemo(() => {
    const map = new Map<string, { category: string; active: number; maint: number; total: number }>();
    vehicles.forEach((v) => {
      const key = v.type.replace("Light Commercial", "LCV");
      const entry = map.get(key) ?? { category: key, active: 0, maint: 0, total: 0 };
      entry.total += 1;
      if (v.status === "In Transit" || v.status === "Idle" || v.status === "Available") entry.active += 1;
      if (v.status === "Maintenance") entry.maint += 1;
      map.set(key, entry);
    });
    return Array.from(map.values()).map((e) => ({
      ...e,
      availabilityPct: Math.round((e.active / Math.max(1, e.total)) * 100),
      downtimePct: Math.round((e.maint / Math.max(1, e.total)) * 100),
    }));
  }, [vehicles]);

  const deliveryByType = React.useMemo(() => {
    const map = new Map<string, { type: string; total: number; delivered: number; delayed: number }>();
    shipments.forEach((s) => {
      const entry = map.get(s.type) ?? { type: s.type.replace("Pharmaceuticals", "Pharma"), total: 0, delivered: 0, delayed: 0 };
      entry.total += 1;
      if (s.status === "Delivered") entry.delivered += 1;
      if (s.status === "Delayed") entry.delayed += 1;
      map.set(s.type, entry);
    });
    return Array.from(map.values());
  }, [shipments]);

  const driverCohorts = React.useMemo(() => {
    const map = new Map<string, { type: string; count: number; avgRating: number; trips: number }>();
    drivers.forEach((d) => {
      const entry = map.get(d.driverType) ?? { type: d.driverType, count: 0, avgRating: 0, trips: 0 };
      entry.count += 1;
      entry.avgRating += d.rating;
      entry.trips += d.completedDeliveries;
      map.set(d.driverType, entry);
    });
    return Array.from(map.values()).map((e) => ({
      type: e.type,
      avgRating: Number((e.avgRating / Math.max(1, e.count)).toFixed(2)),
      avgTrips: Math.round(e.trips / Math.max(1, e.count)),
    }));
  }, [drivers]);

  const routeEfficiency = React.useMemo(
    () =>
      [...routes]
        .sort((a, b) => b.shipmentCount - a.shipmentCount)
        .slice(0, 8)
        .map((r) => ({
          code: r.code,
          distance: r.totalDistanceKm,
          onTime: r.onTimeRatePct,
          durationHr: Number((r.estimatedDurationMin / 60).toFixed(1)),
          shipments: r.shipmentCount,
        })),
    [routes]
  );

  const fuelMonthly = React.useMemo(() => {
    const map = new Map<string, { month: string; costPerLitre: number; totalSpend: number; count: number; sortKey: number }>();
    fuel.forEach((f) => {
      const d = new Date(f.transactionDate);
      const sortKey = d.getUTCFullYear() * 100 + d.getUTCMonth();
      const month = d.toLocaleString("en-IN", { month: "short", timeZone: "Asia/Kolkata" });
      const prev = map.get(month) ?? { month, costPerLitre: 0, totalSpend: 0, count: 0, sortKey };
      prev.costPerLitre += f.pricePerLitreInr;
      prev.totalSpend += f.totalCostInr;
      prev.count += 1;
      map.set(month, prev);
    });
    return Array.from(map.values())
      .sort((a, b) => a.sortKey - b.sortKey)
      .map((e) => ({
        month: e.month,
        spendK: Math.round(e.totalSpend / 1000),
        avgPrice: Number((e.costPerLitre / Math.max(1, e.count)).toFixed(2)),
      }));
  }, [fuel]);

  const handleExport = () => {
    exportToCsv("fleetx-analytics-kpis", [
      { category: "Fleet", metric: "Utilization (%)", value: kpis.fleetUtilizationPct.toFixed(1) },
      { category: "Fleet", metric: "Active Vehicles", value: kpis.activeVehicles },
      { category: "Delivery", metric: "On-Time Rate (%)", value: kpis.onTimeDeliveryRatePct.toFixed(1) },
      { category: "Delivery", metric: "Delayed Shipments", value: kpis.delayedShipments },
      { category: "Fuel", metric: "Avg Efficiency (km/L)", value: kpis.avgFuelEfficiencyKmPerL.toFixed(1) },
      { category: "Fuel", metric: "Total Spend (INR)", value: kpis.totalFuelSpendInr },
      { category: "Maintenance", metric: "Total Spend (INR)", value: kpis.totalMaintenanceSpendInr },
    ]);
    toast.success("Analytics KPI snapshot exported to CSV");
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        meta={<ShimmerText className="text-[12px]">Live Telemetry Derived Insights</ShimmerText>}
        title="Analytics"
        description="Deep operational performance metrics across fleet utilization, delivery reliability, driver cohorts, fuel spend, and route efficiency."
        actions={
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="size-3.5" strokeWidth={1.75} />
            Export KPI snapshot
          </Button>
        }
      />

      <SkeletonReveal loadingDurationMs={220} skeleton={<SkeletonMetricGrid count={5} />}>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <MetricTile label="Fleet Utilization" value={formatPct(kpis.fleetUtilizationPct)} />
        <MetricTile label="On-Time Delivery" value={formatPct(kpis.onTimeDeliveryRatePct)} />
        <MetricTile label="Delayed Rate" value={formatPct((kpis.delayedShipments / Math.max(1, kpis.totalShipments)) * 100)} />
        <MetricTile label="Total Fuel Spend" value={formatINR(kpis.totalFuelSpendInr)} />
        <MetricTile label="Maintenance Spend" value={formatINR(kpis.totalMaintenanceSpendInr)} />
      </div>
      </SkeletonReveal>

      <Tabs defaultValue="fleet">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="fleet">Fleet</TabsTrigger>
          <TabsTrigger value="delivery">Delivery</TabsTrigger>
          <TabsTrigger value="drivers">Drivers</TabsTrigger>
          <TabsTrigger value="fuel">Fuel</TabsTrigger>
          <TabsTrigger value="routes">Routes</TabsTrigger>
        </TabsList>

        <TabsContent value="fleet">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Availability vs downtime by category</CardTitle>
                  <CardDescription>Percentage of vehicles operational vs in workshop</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={fleetByCategory} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                    <XAxis dataKey="category" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis unit="%" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TOOLTIP_STYLE} />
                    <Bar dataKey="availabilityPct" name="Availability %" fill={CHART_COLORS.navy} radius={[4, 4, 0, 0]} maxBarSize={32} />
                    <Bar dataKey="downtimePct" name="Downtime %" fill={CHART_COLORS.amber} radius={[4, 4, 0, 0]} maxBarSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Fleet productivity summary</CardTitle>
                  <CardDescription>Key operational output benchmarks</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {fleetByCategory.map((c) => (
                  <div key={c.category} className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-4 py-3 text-[13px]">
                    <div>
                      <p className="font-heading font-medium text-[#17191C]">{c.category}</p>
                      <p className="text-[11.5px] text-[#737982]">{c.active} of {c.total} serviceable</p>
                    </div>
                    <span className="font-heading font-semibold text-[#172B4D] tabular-nums">
                      {c.availabilityPct}% available
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="delivery">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Shipments by cargo vertical</CardTitle>
                <CardDescription>Delivered vs delayed orders across all 500 shipments</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deliveryByType} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                  <XAxis dataKey="type" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip {...TOOLTIP_STYLE} />
                  <Bar dataKey="total" name="Total" fill={CHART_COLORS.slatePale} radius={[4, 4, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="delivered" name="Delivered" fill={CHART_COLORS.navy} radius={[4, 4, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="delayed" name="Delayed" fill={CHART_COLORS.amber} radius={[4, 4, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="drivers">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Completed deliveries by driver cohort</CardTitle>
                  <CardDescription>Average trips completed per operator category</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={driverCohorts} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                    <XAxis dataKey="type" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TOOLTIP_STYLE} />
                    <Bar dataKey="avgTrips" name="Avg Completed Trips" fill={CHART_COLORS.navy} radius={[4, 4, 0, 0]} maxBarSize={42} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Average performance rating by cohort</CardTitle>
                  <CardDescription>Scale 1.0 – 5.0 across 75 drivers</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {driverCohorts.map((c) => (
                  <div key={c.type} className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-4 py-3">
                    <span className="font-heading text-[13px] font-medium text-[#17191C]">{c.type}</span>
                    <span className="font-heading text-[14px] font-semibold text-[#172B4D] tabular-nums">
                      {c.avgRating.toFixed(2)} / 5.0
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="fuel">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Monthly fuel spend (₹ thousands)</CardTitle>
                  <CardDescription>Aggregate transaction value by month</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={fuelMonthly} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(v) => `₹${v}k`} tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TOOLTIP_STYLE} formatter={(v) => [`₹${v}k`, "Spend"]} />
                    <Bar dataKey="spendK" fill={CHART_COLORS.navy} radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Average unit price trend (₹ / unit)</CardTitle>
                  <CardDescription>Blended refill pricing across logged transactions</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={fuelMonthly} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TOOLTIP_STYLE} formatter={(v) => [`₹${v}`, "Avg Unit Price"]} />
                    <Line type="monotone" dataKey="avgPrice" stroke={CHART_COLORS.steel} strokeWidth={2} dot={{ r: 3, fill: CHART_COLORS.steel }} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="routes">
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Highest-volume route benchmarks</CardTitle>
                <CardDescription>Distance, estimated duration, and on-time completion</CardDescription>
              </div>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-y border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                    <th className="py-2.5 px-5 font-medium">Route Code</th>
                    <th className="py-2.5 px-4 font-medium">Distance</th>
                    <th className="py-2.5 px-4 font-medium">Avg Duration</th>
                    <th className="py-2.5 px-4 font-medium">Shipments</th>
                    <th className="py-2.5 px-5 font-medium">On-Time Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {routeEfficiency.map((r) => (
                    <tr key={r.code} className="border-b border-[#F0F2F5] last:border-b-0">
                      <td className="py-2.5 px-5 font-heading font-medium text-[#172B4D]">{r.code}</td>
                      <td className="py-2.5 px-4 tabular-nums">{formatKm(r.distance)}</td>
                      <td className="py-2.5 px-4 tabular-nums text-[#58606B]">{formatDuration(r.durationHr * 60)}</td>
                      <td className="py-2.5 px-4 tabular-nums">{formatNumber(r.shipments)}</td>
                      <td className="py-2.5 px-5 font-heading font-medium tabular-nums">{formatPct(r.onTime)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
