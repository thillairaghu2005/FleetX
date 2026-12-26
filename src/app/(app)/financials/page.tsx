"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { computeFinancialIntelligence } from "@/data/intelligence";
import { exportToCsv } from "@/lib/csv";
import { formatINR, formatINRCompact, formatPct } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CHART_COLORS, TOOLTIP_STYLE } from "@/components/charts/chart-theme";

export default function FinancialsPage() {
  const vehicles = useFleetStore((s) => s.vehicles);
  const shipments = useFleetStore((s) => s.shipments);
  const fuel = useFleetStore((s) => s.fuel);
  const maintenance = useFleetStore((s) => s.maintenance);
  const fastag = useFleetStore((s) => s.fastagTransactions);

  const fin = React.useMemo(
    () =>
      computeFinancialIntelligence(vehicles, shipments, fuel, maintenance, fastag),
    [vehicles, shipments, fuel, maintenance, fastag]
  );

  const expenseBreakdown = React.useMemo(
    () => [
      { name: "Fuel", value: fin.totalFuelExpenseInr, color: CHART_COLORS.navy },
      { name: "Driver & Ops", value: Math.round(fin.totalDriverExpenseInr), color: CHART_COLORS.steel },
      { name: "Maintenance", value: fin.totalMaintenanceExpenseInr, color: CHART_COLORS.slate },
      { name: "FASTag & Tolls", value: fin.totalTollExpenseInr, color: CHART_COLORS.slateLight },
    ],
    [fin]
  );

  const handleExport = () => {
    exportToCsv(
      "fleetx-financial-intelligence",
      fin.vehicleProfitability.map((v) => ({
        vehicleId: v.vehicleId,
        registration: v.registrationNumber,
        model: v.model,
        revenueInr: v.revenueInr,
        operatingCostInr: v.costInr,
        netProfitInr: v.profitInr,
        marginPct: v.marginPct,
      }))
    );
    toast.success("Exported vehicle profitability report (CSV)");
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        meta={<Badge tone="navy">INR Financial Intelligence · GST-Ready Ledger</Badge>}
        title="Fleet Financial Intelligence"
        description="Track real operating economics across fuel, maintenance, driver allowances, FASTag tolls, cost per kilometre, and vehicle-level profitability."
        actions={
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="size-3.5" strokeWidth={1.75} />
            Export P&amp;L CSV
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <MetricTile
          label="6M Freight Revenue"
          value={formatINRCompact(fin.totalRevenueInr)}
          subtext={formatINR(fin.totalRevenueInr)}
        />
        <MetricTile
          label="Operating Expenses"
          value={formatINRCompact(fin.totalOperatingExpenseInr)}
          subtext={formatINR(fin.totalOperatingExpenseInr)}
        />
        <MetricTile
          label="Operating Margin"
          value={formatPct(fin.marginPct)}
          subtext={formatINRCompact(fin.netMarginInr)}
        />
        <MetricTile
          label="Cost per Kilometre"
          value={`₹${fin.costPerKmInr.toFixed(2)}`}
          subtext="Blended all-in cost"
        />
        <MetricTile
          label="Cost per Shipment"
          value={formatINR(fin.costPerShipmentInr)}
          subtext="Across 500 shipments"
        />
        <MetricTile
          label="Revenue per Vehicle"
          value={formatINRCompact(fin.revenuePerVehicleInr)}
          subtext="100 fleet assets"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Monthly revenue vs operating expense (₹ thousands)</CardTitle>
              <CardDescription>Jul–Dec 2026 operating margin trajectory</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fin.monthlyMargins} margin={{ top: 8, right: 12, left: -6, bottom: 0 }}>
                <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => `₹${v}k`} tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP_STYLE} formatter={(v) => [`₹${Number(v).toLocaleString("en-IN")}k`]} />
                <Bar dataKey="revenueK" name="Revenue" fill={CHART_COLORS.navy} radius={[4, 4, 0, 0]} maxBarSize={30} isAnimationActive={false} />
                <Bar dataKey="expenseK" name="Expense" fill={CHART_COLORS.slateLight} radius={[4, 4, 0, 0]} maxBarSize={30} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Operating expense structure</CardTitle>
              <CardDescription>6-month cost distribution (INR)</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="h-[165px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseBreakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={70}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {expenseBreakdown.map((e) => (
                      <Cell key={e.name} fill={e.color} />
                    ))}
                  </Pie>
                  <Tooltip {...TOOLTIP_STYLE} formatter={(v) => [formatINR(Number(v))]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-col gap-1.5 text-[12px]">
              {expenseBreakdown.map((e) => (
                <div key={e.name} className="flex items-center justify-between">
                  <span className="text-[#58606B]">{e.name}</span>
                  <span className="font-heading font-medium text-[#17191C] tabular-nums">
                    {formatINR(e.value)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Vehicle Profitability Ledger */}
      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Vehicle profitability breakdown (Top 20 units)</CardTitle>
            <CardDescription>Estimated freight revenue vs fuel, maintenance, and driver allocations</CardDescription>
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] border-collapse">
            <thead>
              <tr className="bg-[#F8F9FB] border-y border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                <th className="py-2.5 px-5 font-medium">Vehicle</th>
                <th className="py-2.5 px-4 font-medium">Model</th>
                <th className="py-2.5 px-4 font-medium">Est. Revenue</th>
                <th className="py-2.5 px-4 font-medium">Est. Cost</th>
                <th className="py-2.5 px-4 font-medium">Net Margin</th>
                <th className="py-2.5 px-5 font-medium">Margin %</th>
              </tr>
            </thead>
            <tbody>
              {fin.vehicleProfitability.map((v) => (
                <tr key={v.vehicleId} className="border-b border-[#F0F2F5] last:border-b-0 hover:bg-[#F8F9FB]">
                  <td className="py-2.5 px-5">
                    <Link href={`/vehicles/${v.vehicleId}`} className="font-heading font-medium text-[#172B4D] hover:underline">
                      {v.registrationNumber}
                    </Link>
                  </td>
                  <td className="py-2.5 px-4 text-[#58606B]">{v.model}</td>
                  <td className="py-2.5 px-4 tabular-nums">{formatINR(v.revenueInr)}</td>
                  <td className="py-2.5 px-4 tabular-nums text-[#58606B]">{formatINR(v.costInr)}</td>
                  <td className={`py-2.5 px-4 font-heading font-medium tabular-nums ${v.profitInr >= 0 ? "text-[#1D5C43]" : "text-[#8F2424]"}`}>
                    {formatINR(v.profitInr)}
                  </td>
                  <td className="py-2.5 px-5 tabular-nums font-medium">{formatPct(v.marginPct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
