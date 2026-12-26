"use client";

import * as React from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDown, ArrowRight, ArrowUp, Download, Plus, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { computeFleetKpis } from "@/data";
import { DEMO_NOW_MS } from "@/data/geo";
import { computeFinancialIntelligence, computePredictiveHealth } from "@/data/intelligence";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { exportToCsv } from "@/lib/csv";
import {
  formatDate,
  formatDateTime,
  formatINR,
  formatNumber,
  formatPct,
} from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CHART_COLORS, TOOLTIP_STYLE } from "@/components/charts/chart-theme";
import {
  AnimatedIcon,
  AvatarGroup,
  CardStackItem,
  LearnMoreLink,
  ShimmerText,
  SkeletonMetricGrid,
  SkeletonReveal,
  SuccessCheck,
  TextStateSwap,
} from "@/components/motion";

const MONTH_LABELS = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function DashboardPage() {
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useFleetStore((s) => s.drivers);
  const shipments = useFleetStore((s) => s.shipments);
  const routes = useFleetStore((s) => s.routes);
  const maintenance = useFleetStore((s) => s.maintenance);
  const fuel = useFleetStore((s) => s.fuel);
  const fastag = useFleetStore((s) => s.fastagTransactions);
  const trackingEvents = useFleetStore((s) => s.trackingEvents);
  const selectedOrg = useFleetStore((s) => s.selectedOrg);
  const dateRangeDays = useFleetStore((s) => s.dateRangeDays);
  const setDateRangeDays = useFleetStore((s) => s.setDateRangeDays);
  const dashboardWidgets = useFleetStore((s) => s.dashboardWidgets);
  const updateDashboardWidgets = useFleetStore((s) => s.updateDashboardWidgets);
  const resetDashboardWidgets = useFleetStore((s) => s.resetDashboardWidgets);

  const [customizeOpen, setCustomizeOpen] = React.useState(false);
  const [exportedState, setExportedState] = React.useState(false);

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

  const healthScore = React.useMemo(() => {
    const preds = computePredictiveHealth(vehicles, maintenance);
    return Math.round(preds.reduce((s, p) => s + p.overallHealth, 0) / Math.max(1, preds.length));
  }, [vehicles, maintenance]);

  const routeEfficiencyPct = React.useMemo(
    () => Math.round(routes.reduce((s, r) => s + r.onTimeRatePct, 0) / Math.max(1, routes.length)),
    [routes]
  );

  const avgDeliveryHours = React.useMemo(() => {
    const hrs = routes.reduce((s, r) => s + r.estimatedDurationMin / 60, 0) / Math.max(1, routes.length);
    return hrs.toFixed(1);
  }, [routes]);

  const costPerKm = React.useMemo(
    () => computeFinancialIntelligence(vehicles, shipments, fuel, maintenance, fastag).costPerKmInr,
    [vehicles, shipments, fuel, maintenance, fastag]
  );

  const isVisible = (id: string) =>
    dashboardWidgets.find((w) => w.id === id)?.visible ?? true;

  const moveWidget = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= dashboardWidgets.length) return;
    const copy = [...dashboardWidgets];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    updateDashboardWidgets(copy);
  };

  // 1. Shipment performance over time (grouped by bi-weekly buckets)
  const shipmentSeries = React.useMemo(() => {
    const cutoff = DEMO_NOW_MS - dateRangeDays * 86400000;
    const buckets = new Map<string, { label: string; delivered: number; delayed: number; active: number; order: number }>();
    shipments.forEach((s) => {
      const t = Date.parse(s.createdDate);
      if (dateRangeDays < 180 && t < cutoff) return;
      const d = new Date(t);
      const month = MONTH_LABELS[d.getUTCMonth() - 6] ?? d.toLocaleString("en-IN", { month: "short" });
      const label = dateRangeDays <= 30 ? `${d.getUTCDate()} ${month}` : month;
      const existing = buckets.get(label) ?? {
        label,
        delivered: 0,
        delayed: 0,
        active: 0,
        order: t,
      };
      if (s.status === "Delivered") existing.delivered += 1;
      else if (s.status === "Delayed") existing.delayed += 1;
      else if (s.status !== "Cancelled") existing.active += 1;
      buckets.set(label, existing);
    });
    return Array.from(buckets.values())
      .sort((a, b) => a.order - b.order)
      .slice(-12);
  }, [shipments, dateRangeDays]);

  // 2. Fleet utilization by vehicle category
  const utilizationByType = React.useMemo(() => {
    const map = new Map<string, { type: string; active: number; total: number }>();
    vehicles.forEach((v) => {
      const entry = map.get(v.type) ?? { type: v.type, active: 0, total: 0 };
      entry.total += 1;
      if (v.status === "In Transit" || v.status === "Idle") entry.active += 1;
      map.set(v.type, entry);
    });
    return Array.from(map.values()).map((e) => ({
      type: e.type.replace("Light Commercial", "LCV"),
      utilization: Math.round((e.active / Math.max(1, e.total)) * 100),
      active: e.active,
      total: e.total,
    }));
  }, [vehicles]);

  // 3. Delivery status distribution
  const statusDistribution = React.useMemo(() => {
    const counts = new Map<string, number>();
    shipments.forEach((s) => counts.set(s.status, (counts.get(s.status) ?? 0) + 1));
    const palette: Record<string, string> = {
      Delivered: CHART_COLORS.navy,
      "In Transit": CHART_COLORS.steel,
      "Out for Delivery": CHART_COLORS.slate,
      "Picked Up": CHART_COLORS.slateLight,
      Confirmed: "#B0BCCB",
      Pending: CHART_COLORS.slatePale,
      Delayed: CHART_COLORS.amber,
      Cancelled: "#E2E6EC",
    };
    return Array.from(counts.entries())
      .map(([name, value]) => ({ name, value, color: palette[name] ?? CHART_COLORS.slate }))
      .sort((a, b) => b.value - a.value);
  }, [shipments]);

  // 4. Monthly fuel consumption trend
  const fuelTrend = React.useMemo(() => {
    const buckets = new Map<string, { month: string; litres: number; spend: number; sortKey: number }>();
    fuel.forEach((f) => {
      const d = new Date(f.transactionDate);
      const y = d.getUTCFullYear();
      const m = d.getUTCMonth();
      const sortKey = y * 100 + m;
      const key = String(sortKey);
      const month = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" }).format(d);
      const prev = buckets.get(key) ?? { month, litres: 0, spend: 0, sortKey };
      prev.litres += Math.round(f.quantityLitres);
      prev.spend += Math.round(f.totalCostInr / 1000);
      buckets.set(key, prev);
    });
    return Array.from(buckets.values())
      .sort((a, b) => a.sortKey - b.sortKey)
      .slice(-6);
  }, [fuel]);

  // 5. Vehicle availability breakdown
  const availabilityData = React.useMemo(
    () => [
      { status: "In Transit", count: kpis.inTransitVehicles },
      { status: "Available", count: kpis.availableVehicles },
      { status: "Idle", count: kpis.idleVehicles },
      { status: "Maint.", count: kpis.maintenanceVehicles },
      { status: "Offline", count: kpis.offlineVehicles },
    ],
    [kpis]
  );

  // 6. Delivery performance by top routes
  const topRoutePerf = React.useMemo(
    () =>
      [...routes]
        .sort((a, b) => b.shipmentCount - a.shipmentCount)
        .slice(0, 6)
        .map((r) => ({
          code: r.code,
          name: r.name,
          onTime: r.onTimeRatePct,
          shipments: r.shipmentCount,
        })),
    [routes]
  );

  const recentShipments = React.useMemo(
    () =>
      [...shipments]
        .sort((a, b) => Date.parse(b.createdDate) - Date.parse(a.createdDate))
        .slice(0, 6),
    [shipments]
  );

  const attentionVehicles = React.useMemo(
    () =>
      vehicles
        .filter((v) => v.status === "Maintenance" || v.fuelLevelPct < 30 || v.status === "Offline")
        .slice(0, 5),
    [vehicles]
  );

  const upcomingMaintenance = React.useMemo(
    () =>
      maintenance
        .filter((m) => m.status === "Overdue" || m.status === "Scheduled" || m.status === "In Progress")
        .slice(0, 5),
    [maintenance]
  );

  const topDrivers = React.useMemo(
    () =>
      [...drivers].sort((a, b) => b.rating - a.rating).slice(0, 5),
    [drivers]
  );

  const handleExportSummary = () => {
    exportToCsv(`fleetx-overview-${selectedOrg.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, [
      { metric: "Organization", value: selectedOrg },
      { metric: "Total Vehicles", value: kpis.totalVehicles },
      { metric: "Active Vehicles", value: kpis.activeVehicles },
      { metric: "In Transit Vehicles", value: kpis.inTransitVehicles },
      { metric: "Idle Vehicles", value: kpis.idleVehicles },
      { metric: "Maintenance Vehicles", value: kpis.maintenanceVehicles },
      { metric: "Offline Vehicles", value: kpis.offlineVehicles },
      { metric: "Total Drivers", value: kpis.totalDrivers },
      { metric: "Total Shipments", value: kpis.totalShipments },
      { metric: "On-Time Delivery Rate (%)", value: kpis.onTimeDeliveryRatePct.toFixed(1) },
      { metric: "Average Fuel Efficiency (km/L)", value: kpis.avgFuelEfficiencyKmPerL.toFixed(1) },
      { metric: "Fleet Utilization (%)", value: kpis.fleetUtilizationPct.toFixed(1) },
      { metric: "Total Fuel Spend (INR)", value: kpis.totalFuelSpendInr },
      { metric: "Total Maintenance Spend (INR)", value: kpis.totalMaintenanceSpendInr },
    ]);
    toast.success("Overview report exported as CSV");
    setExportedState(true);
    window.setTimeout(() => setExportedState(false), 1800);
  };

  return (
    <div className="flex flex-col gap-6 max-w-[1440px]">
      <PageHeader
        meta={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <ShimmerText className="text-[12px]">{selectedOrg}</ShimmerText>
            <span className="text-[#CBD1D9]">|</span>
            <span>Saturday, 26 Dec 2026</span>
          </span>
        }
        title="Welcome back, Raghav"
        description="Operational summary across vehicles, drivers, active shipments, fuel expenditure, and maintenance schedules."
        actions={
          <>
            <Select
              value={String(dateRangeDays)}
              onValueChange={(val) => setDateRangeDays(Number(val) as 7 | 30 | 90 | 180)}
            >
              <SelectTrigger aria-label="Select dashboard date range" className="w-[145px] h-8 text-[12.5px]">
                <SelectValue placeholder="Date range" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 90 days</SelectItem>
                  <SelectItem value="180">Last 6 months</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => setCustomizeOpen(true)}>
              <SlidersHorizontal className="size-3.5" strokeWidth={1.75} />
              Customize
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportSummary}>
              <AnimatedIcon iconKey={exportedState ? "done" : "idle"}>
                {exportedState ? (
                  <SuccessCheck size={14} />
                ) : (
                  <Download className="size-3.5" strokeWidth={1.75} />
                )}
              </AnimatedIcon>
              <TextStateSwap value={exportedState ? "Exported" : "Export report"} />
            </Button>
            <Button size="sm" asChild>
              <Link href="/shipments?new=1">
                <Plus className="size-3.5" strokeWidth={1.75} />
                New shipment
              </Link>
            </Button>
          </>
        }
      />

      {/* Illustrative Executive Scorecards */}
      {isVisible("intelligence-strip") && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <MetricTile
            label="Fleet Health Score"
            value={`${healthScore}/100`}
            subtext="Illustrative demo score"
          />
          <MetricTile
            label="Average Delivery Time"
            value={`${avgDeliveryHours} hrs`}
            subtext="Illustrative corridor mean"
          />
          <MetricTile
            label="Route Efficiency"
            value={`${routeEfficiencyPct}%`}
            subtext="Illustrative SLA score"
          />
          <MetricTile
            label="Operating Cost per KM"
            value={`₹${costPerKm.toFixed(2)}`}
            subtext="Illustrative blended metric"
          />
        </section>
      )}

      {/* Primary KPI Grid (10 core metrics in 2 clean rows of 5) */}
      {isVisible("kpis") && (
      <SkeletonReveal
        loadingDurationMs={220}
        skeleton={<SkeletonMetricGrid count={10} />}
      >
      <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
        <MetricTile
          label="Total Vehicles"
          value={formatNumber(kpis.totalVehicles)}
          subtext={`${kpis.activeVehicles} operational`}
        />
        <MetricTile
          label="Active Vehicles"
          value={formatNumber(kpis.activeVehicles)}
          subtext={`${kpis.availableVehicles} ready for dispatch`}
        />
        <MetricTile
          label="Vehicles in Transit"
          value={formatNumber(kpis.inTransitVehicles)}
          subtext="Simulated live corridors"
        />
        <MetricTile
          label="Idle Vehicles"
          value={formatNumber(kpis.idleVehicles)}
          subtext="Stationary at hubs"
        />
        <MetricTile
          label="Maintenance Vehicles"
          value={formatNumber(kpis.maintenanceVehicles)}
          subtext={`${kpis.overdueMaintenanceCount} overdue work orders`}
        />
        <MetricTile
          label="Total Drivers"
          value={formatNumber(kpis.totalDrivers)}
          subtext={`${kpis.activeDrivers} active roster`}
        />
        <MetricTile
          label="Total Shipments"
          value={formatNumber(kpis.totalShipments)}
          subtext={`${kpis.deliveredShipments} delivered`}
        />
        <MetricTile
          label="On-Time Delivery"
          value={formatPct(kpis.onTimeDeliveryRatePct)}
          subtext={`${kpis.delayedShipments} currently delayed`}
        />
        <MetricTile
          label="Avg Fuel Efficiency"
          value={`${kpis.avgFuelEfficiencyKmPerL.toFixed(1)} km/L`}
          subtext="Fleet weighted average"
        />
        <MetricTile
          label="Fleet Utilization"
          value={formatPct(kpis.fleetUtilizationPct)}
          subtext="Active over serviceable"
        />
      </section>
      </SkeletonReveal>
      )}

      {/* Row 1 Charts: Shipment performance + Delivery status distribution */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Shipment performance over time</CardTitle>
              <CardDescription>
                Delivered, active, and delayed orders across selected window
              </CardDescription>
            </div>
            <Link
              href="/shipments"
              className="text-[12px] font-heading text-[#172B4D] hover:underline whitespace-nowrap"
            >
              View shipments
            </Link>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={shipmentSeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip {...TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="delivered"
                  name="Delivered"
                  stroke={CHART_COLORS.navy}
                  fill={CHART_COLORS.navy}
                  fillOpacity={0.08}
                  strokeWidth={2}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="active"
                  name="Active"
                  stroke={CHART_COLORS.slate}
                  fill={CHART_COLORS.slate}
                  fillOpacity={0.05}
                  strokeWidth={1.75}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="delayed"
                  name="Delayed"
                  stroke={CHART_COLORS.amber}
                  fill="none"
                  strokeWidth={1.5}
                  strokeDasharray="4 3"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Delivery status distribution</CardTitle>
              <CardDescription>All 500 shipment records</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={1.5}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {statusDistribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip {...TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11.5px]">
              {statusDistribution.slice(0, 6).map((s) => (
                <div key={s.name} className="flex items-center justify-between gap-2 min-w-0">
                  <span className="truncate text-[#58606B]">{s.name}</span>
                  <span className="font-heading font-medium text-[#17191C] tabular-nums">
                    {s.value}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Row 2 Charts: Fleet Utilization + Fuel Consumption + Vehicle Availability + Route Performance */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Fleet utilization by category</CardTitle>
              <CardDescription>Share of active vehicles per class</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={utilizationByType} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                <XAxis dataKey="type" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis unit="%" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP_STYLE} formatter={(val) => [`${val}%`, "Utilization"]} />
                <Bar dataKey="utilization" fill={CHART_COLORS.navy} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Fuel consumption trends</CardTitle>
              <CardDescription>Monthly litres dispensed (Jul–Dec 2026)</CardDescription>
            </div>
            <Link href="/fuel" className="text-[12px] font-heading text-[#172B4D] hover:underline whitespace-nowrap">
              Fuel log
            </Link>
          </CardHeader>
          <CardContent className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={fuelTrend} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP_STYLE} formatter={(val) => [`${formatNumber(Number(val))} L`, "Volume"]} />
                <Line
                  type="monotone"
                  dataKey="litres"
                  name="Litres"
                  stroke={CHART_COLORS.navy}
                  strokeWidth={2}
                  dot={{ r: 3.5, fill: CHART_COLORS.navy }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Vehicle availability</CardTitle>
              <CardDescription>Current status breakdown across 100 assets</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={availabilityData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                <XAxis dataKey="status" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Vehicles" radius={[4, 4, 0, 0]} maxBarSize={38} isAnimationActive={false}>
                  {availabilityData.map((d) => (
                    <Cell
                      key={d.status}
                      fill={
                        d.status === "In Transit"
                          ? CHART_COLORS.navy
                          : d.status === "Available"
                          ? CHART_COLORS.green
                          : d.status === "Idle"
                          ? CHART_COLORS.slate
                          : d.status === "Maint."
                          ? CHART_COLORS.amber
                          : CHART_COLORS.slatePale
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Delivery performance by route</CardTitle>
              <CardDescription>On-time completion rate on highest-volume corridors</CardDescription>
            </div>
            <Link href="/routes" className="text-[12px] font-heading text-[#172B4D] hover:underline whitespace-nowrap">
              All routes
            </Link>
          </CardHeader>
          <CardContent className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topRoutePerf}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid stroke={CHART_COLORS.grid} horizontal={false} />
                <XAxis type="number" domain={[70, 100]} unit="%" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="code" width={72} tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP_STYLE} formatter={(val) => [`${val}%`, "On-time rate"]} />
                <Bar dataKey="onTime" fill={CHART_COLORS.steel} radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </section>

      {/* Operational Tables Section */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2 overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Recent shipments</CardTitle>
              <CardDescription>Latest orders across active corridors</CardDescription>
            </div>
            <Link
              href="/shipments"
              className="inline-flex items-center gap-1 text-[12px] font-heading text-[#172B4D] hover:underline"
            >
              View all <ArrowRight className="size-3.5" strokeWidth={1.75} />
            </Link>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12.5px] border-collapse">
              <thead>
                <tr className="bg-[#F8F9FB] border-y border-[#E9EBEF] text-[#737982] font-heading">
                  <th className="py-2 px-5 font-medium">Shipment</th>
                  <th className="py-2 px-4 font-medium">Route</th>
                  <th className="py-2 px-4 font-medium">Customer</th>
                  <th className="py-2 px-4 font-medium">Expected</th>
                  <th className="py-2 px-5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentShipments.map((s) => (
                  <tr
                    key={s.id}
                    className="border-b border-[#F0F2F5] last:border-b-0 hover:bg-[#F8F9FB]"
                  >
                    <td className="py-2.5 px-5">
                      <Link
                        href={`/shipments/${s.id}`}
                        className="font-heading font-medium text-[#172B4D] hover:underline"
                      >
                        {s.id}
                      </Link>
                    </td>
                    <td className="py-2.5 px-4 text-[#58606B] whitespace-nowrap">
                      {s.origin} to {s.destination}
                    </td>
                    <td className="py-2.5 px-4 text-[#17191C] truncate max-w-[180px]">
                      {s.customerName}
                    </td>
                    <td className="py-2.5 px-4 text-[#737982] tabular-nums whitespace-nowrap">
                      {formatDate(s.expectedDeliveryDate)}
                    </td>
                    <td className="py-2.5 px-5">
                      <StatusBadge status={s.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Vehicles requiring attention</CardTitle>
              <CardDescription>Maintenance, low fuel, or offline units</CardDescription>
            </div>
            <LearnMoreLink href="/vehicles">Fleet list</LearnMoreLink>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {attentionVehicles.map((v) => (
              <CardStackItem key={v.id}>
                <Link
                  href={`/vehicles/${v.id}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-transparent bg-[#F8F9FB] px-3 py-2.5 hover:bg-[#EEF2F7] hover:border-[#E1E7F0] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-heading text-[12.5px] font-medium text-[#17191C] truncate">
                      {v.registrationNumber}
                    </p>
                    <p className="text-[11.5px] text-[#737982] truncate">
                      {v.model} · Fuel {Math.round(v.fuelLevelPct)}%
                    </p>
                  </div>
                  <StatusBadge status={v.status} />
                </Link>
              </CardStackItem>
            ))}
          </CardContent>
        </Card>
      </section>

      {/* Bottom Row: Upcoming Maintenance, Driver Performance, Recent Fleet Activities */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Upcoming maintenance</CardTitle>
              <CardDescription>Scheduled and overdue work orders</CardDescription>
            </div>
            <LearnMoreLink href="/maintenance">View all</LearnMoreLink>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {upcomingMaintenance.map((m) => (
              <CardStackItem key={m.id}>
                <div className="flex items-start justify-between gap-2 rounded-md border border-transparent bg-[#F8F9FB] px-3 py-2.5 hover:border-[#E1E7F0] transition-colors">
                  <div className="min-w-0">
                    <p className="font-heading text-[12.5px] font-medium text-[#17191C] truncate">
                      {m.type}
                    </p>
                    <p className="text-[11.5px] text-[#737982] truncate">
                      {m.vehicleId} · {formatDate(m.scheduledDate)} · {formatINR(m.costInr)}
                    </p>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
              </CardStackItem>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Top driver performance</CardTitle>
              <CardDescription>Highest rated active drivers</CardDescription>
              <AvatarGroup
                className="mt-2"
                maxVisible={4}
                members={drivers.slice(0, 8).map((d) => ({
                  id: d.id,
                  name: d.name,
                  role: `${d.driverType} · ${d.baseCity}`,
                  initials: d.initials,
                }))}
              />
            </div>
            <LearnMoreLink href="/drivers">Roster</LearnMoreLink>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {topDrivers.map((d) => (
              <Link
                key={d.id}
                href={`/drivers/${d.id}`}
                className="flex items-center justify-between gap-2 rounded-md bg-[#F8F9FB] px-3 py-2.5 hover:bg-[#EEF2F7] transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#172B4D] text-[10.5px] font-heading font-medium text-white">
                    {d.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="font-heading text-[12.5px] font-medium text-[#17191C] truncate">
                      {d.name}
                    </p>
                    <p className="text-[11.5px] text-[#737982]">
                      {d.completedDeliveries} deliveries · {d.baseCity}
                    </p>
                  </div>
                </div>
                <span className="font-heading text-[12.5px] font-semibold text-[#17191C] tabular-nums">
                  {d.rating.toFixed(2)}
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Recent fleet activities</CardTitle>
              <CardDescription>Simulated telemetry check-ins</CardDescription>
            </div>
            <LearnMoreLink href="/live-fleet">Live map</LearnMoreLink>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {trackingEvents.slice(0, 5).map((ev) => (
              <CardStackItem key={ev.id}>
                <div className="flex flex-col gap-0.5 rounded-md border border-transparent bg-[#F8F9FB] px-3 py-2.5 hover:border-[#E1E7F0] transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-[12.5px] font-medium text-[#17191C]">
                      {ev.registrationNumber}
                    </span>
                    <span className="text-[11px] text-[#9AA0A8] tabular-nums">
                      {formatDateTime(ev.timestampIso)}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[#58606B] truncate">{ev.event}</p>
                  <p className="text-[11px] text-[#9AA0A8] truncate">
                    {ev.location} · {ev.driverName}
                  </p>
                </div>
              </CardStackItem>
            ))}
          </CardContent>
        </Card>
      </section>

      <Dialog open={customizeOpen} onOpenChange={setCustomizeOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Customize dashboard widgets</DialogTitle>
            <DialogDescription>
              Toggle visibility or reorder dashboard sections. Preferences are saved locally.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 max-h-80 overflow-y-auto">
            {dashboardWidgets.map((w, idx) => (
              <div
                key={w.id}
                className="flex items-center justify-between gap-2 rounded-md bg-[#F8F9FB] px-3 py-2"
              >
                <span className="text-[12.5px] font-medium text-[#17191C] truncate">
                  {w.label}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Move widget up"
                    onClick={() => moveWidget(idx, -1)}
                    disabled={idx === 0}
                  >
                    <ArrowUp className="size-3.5" strokeWidth={1.75} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Move widget down"
                    onClick={() => moveWidget(idx, 1)}
                    disabled={idx === dashboardWidgets.length - 1}
                  >
                    <ArrowDown className="size-3.5" strokeWidth={1.75} />
                  </Button>
                  <Switch
                    checked={w.visible}
                    onCheckedChange={(checked) =>
                      updateDashboardWidgets(
                        dashboardWidgets.map((item) =>
                          item.id === w.id ? { ...item, visible: checked } : item
                        )
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                resetDashboardWidgets();
                toast.success("Restored default dashboard layout");
              }}
            >
              Reset layout
            </Button>
            <Button size="sm" onClick={() => setCustomizeOpen(false)}>
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
