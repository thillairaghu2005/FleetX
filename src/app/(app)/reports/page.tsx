"use client";

import * as React from "react";
import { Download, Eye, FileText } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { exportToCsv } from "@/lib/csv";
import { formatDate, formatINR, formatKm, formatLitres, formatPct } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { computeFinancialIntelligence } from "@/data/intelligence";
import {
  AnimatedIcon,
  FavoriteButton,
  ShimmerText,
  SkeletonReveal,
  SkeletonTableRows,
  SuccessCheck,
  TextStateSwap,
} from "@/components/motion";

type ReportId =
  | "fleet-performance"
  | "vehicle-utilization"
  | "driver-performance"
  | "shipment-performance"
  | "fuel-consumption"
  | "maintenance-costs"
  | "route-efficiency"
  | "financial-pnl"
  | "compliance-expiry";

const REPORT_DEFS: Array<{
  id: ReportId;
  title: string;
  description: string;
}> = [
  { id: "fleet-performance", title: "Fleet Performance", description: "High-level asset counts, active ratios, efficiency, and status summary." },
  { id: "vehicle-utilization", title: "Vehicle Utilization", description: "Per-vehicle odometer, fuel level, status, and service readiness." },
  { id: "driver-performance", title: "Driver Performance", description: "Driver trip volume, completed vs failed deliveries, and ratings." },
  { id: "shipment-performance", title: "Shipment Performance", description: "Order volume, declared values, corridors, and delivery statuses." },
  { id: "fuel-consumption", title: "Fuel Consumption", description: "Refill transactions, litres dispensed, station pricing, and totals." },
  { id: "maintenance-costs", title: "Maintenance Costs", description: "Work order spend by vehicle, workshop, priority, and status." },
  { id: "route-efficiency", title: "Route Efficiency", description: "Planned vs actual distances, durations, and corridor on-time rates." },
  { id: "financial-pnl", title: "Financial P&L (INR)", description: "Vehicle-level freight revenue, expenses, net margins, and cost per km." },
  { id: "compliance-expiry", title: "Compliance & Permits", description: "Statutory document verification and expiry schedule." },
];

export default function ReportsPage() {
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useFleetStore((s) => s.drivers);
  const shipments = useFleetStore((s) => s.shipments);
  const routes = useFleetStore((s) => s.routes);
  const fuel = useFleetStore((s) => s.fuel);
  const maintenance = useFleetStore((s) => s.maintenance);
  const fastag = useFleetStore((s) => s.fastagTransactions);
  const complianceDocs = useFleetStore((s) => s.complianceDocs);
  const selectedOrg = useFleetStore((s) => s.selectedOrg);

  const [selectedId, setSelectedId] = React.useState<ReportId>("fleet-performance");
  const [dateWindow, setDateWindow] = React.useState("30");
  const [lastExportedId, setLastExportedId] = React.useState<ReportId | null>(null);

  const reportRows = React.useMemo<Record<string, unknown>[]>(() => {
    switch (selectedId) {
      case "fleet-performance":
        return [
          { Metric: "Total Vehicles", Value: vehicles.length },
          { Metric: "In Transit", Value: vehicles.filter((v) => v.status === "In Transit").length },
          { Metric: "Available", Value: vehicles.filter((v) => v.status === "Available").length },
          { Metric: "Maintenance", Value: vehicles.filter((v) => v.status === "Maintenance").length },
          { Metric: "Total Drivers", Value: drivers.length },
          { Metric: "Total Shipments", Value: shipments.length },
          { Metric: "Total Fuel Spend", Value: formatINR(fuel.reduce((s, f) => s + f.totalCostInr, 0)) },
          { Metric: "Total Maintenance Spend", Value: formatINR(maintenance.reduce((s, m) => s + m.costInr, 0)) },
        ];
      case "vehicle-utilization":
        return vehicles.map((v) => ({
          Vehicle: v.registrationNumber,
          Type: v.type,
          Status: v.status,
          Odometer: formatKm(v.mileageKm),
          Fuel: `${Math.round(v.fuelLevelPct)}%`,
          Efficiency: `${v.avgEfficiencyKmPerL} km/L`,
        }));
      case "driver-performance":
        return drivers.map((d) => ({
          Driver: d.name,
          Category: d.driverType,
          City: d.baseCity,
          Trips: d.totalTrips,
          Completed: d.completedDeliveries,
          Rating: d.rating.toFixed(2),
          Status: d.status,
        }));
      case "shipment-performance":
        return shipments.map((s) => ({
          ID: s.id,
          Corridor: `${s.origin} to ${s.destination}`,
          Customer: s.customerName,
          Value: formatINR(s.valueInr),
          Expected: formatDate(s.expectedDeliveryDate),
          Status: s.status,
        }));
      case "fuel-consumption":
        return fuel.map((f) => ({
          Transaction: f.id,
          Vehicle: f.registrationNumber,
          FuelType: f.fuelType,
          Quantity: formatLitres(f.quantityLitres),
          TotalCost: formatINR(f.totalCostInr),
          Date: formatDate(f.transactionDate),
        }));
      case "maintenance-costs":
        return maintenance.map((m) => ({
          Order: m.id,
          Vehicle: m.vehicleId,
          Type: m.type,
          Priority: m.priority,
          Cost: formatINR(m.costInr),
          Status: m.status,
        }));
      case "route-efficiency":
        return routes.map((r) => ({
          Code: r.code,
          Corridor: r.name,
          Distance: formatKm(r.totalDistanceKm),
          Shipments: r.shipmentCount,
          OnTime: formatPct(r.onTimeRatePct),
          Status: r.status,
        }));
      case "financial-pnl": {
        const fin = computeFinancialIntelligence(vehicles, shipments, fuel, maintenance, fastag);
        return fin.vehicleProfitability.map((v) => ({
          Vehicle: v.registrationNumber,
          Model: v.model,
          Revenue: formatINR(v.revenueInr),
          Cost: formatINR(v.costInr),
          Profit: formatINR(v.profitInr),
          Margin: formatPct(v.marginPct),
        }));
      }
      case "compliance-expiry":
        return complianceDocs.map((d) => ({
          Entity: d.entityLabel,
          Document: d.docType,
          Number: d.documentNumber,
          Expiry: formatDate(d.expiryDate),
          Status: d.verificationStatus,
        }));
    }
  }, [selectedId, vehicles, drivers, shipments, routes, fuel, maintenance, fastag, complianceDocs]);

  const activeReport = REPORT_DEFS.find((r) => r.id === selectedId)!;
  const previewColumns = reportRows.length > 0 ? Object.keys(reportRows[0]) : [];

  const handleDownload = (id: ReportId = selectedId) => {
    setSelectedId(id);
    const orgSlug = selectedOrg.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    exportToCsv(`fleetx-${orgSlug}-${id}-${dateWindow}d`, reportRows);
    setLastExportedId(id);
    window.setTimeout(() => setLastExportedId((prev) => (prev === id ? null : prev)), 2200);
    toast.success(`Downloaded ${REPORT_DEFS.find((r) => r.id === id)?.title} report for ${selectedOrg}`);
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        title="Reports"
        description="Generate, preview, and export operational CSV reports directly from the centralized FleetX dataset."
        actions={
          <>
            <Select value={dateWindow} onValueChange={setDateWindow}>
              <SelectTrigger className="h-8 w-[145px] text-[12.5px]">
                <SelectValue />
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
            <Button size="sm" onClick={() => handleDownload(selectedId)}>
              <AnimatedIcon iconKey={lastExportedId === selectedId ? "done" : "dl"}>
                {lastExportedId === selectedId ? (
                  <SuccessCheck size={14} color="#FFFFFF" />
                ) : (
                  <Download className="size-3.5" strokeWidth={1.75} />
                )}
              </AnimatedIcon>
              <TextStateSwap
                value={lastExportedId === selectedId ? "Exported CSV" : "Export selected CSV"}
              />
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Report Catalog */}
        <div className="lg:col-span-4 flex flex-col gap-2">
          {REPORT_DEFS.map((rep) => {
            const active = rep.id === selectedId;
            return (
              <div
                key={rep.id}
                onClick={() => setSelectedId(rep.id)}
                className={`rounded-lg border p-3.5 transition-colors cursor-pointer ${
                  active
                    ? "border-[#172B4D] bg-[#EEF2F7]"
                    : "border-[#E9EBEF] bg-white hover:bg-[#F8F9FB]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText
                      className={`size-4 shrink-0 ${active ? "text-[#172B4D]" : "text-[#737982]"}`}
                      strokeWidth={1.75}
                    />
                    <span className="font-heading text-[13.5px] font-medium text-[#17191C] truncate">
                      {rep.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <FavoriteButton
                      itemKey={`report:${rep.id}`}
                      label={`Bookmark ${rep.title}`}
                    />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Preview ${rep.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(rep.id);
                      }}
                    >
                      <Eye className="size-3.5" strokeWidth={1.75} />
                    </Button>
                  </div>
                </div>
                {lastExportedId === rep.id && (
                  <p className="mt-1 text-[11px]">
                    <ShimmerText>Freshly generated CSV export</ShimmerText>
                  </p>
                )}
                <p className="mt-1 text-[12px] text-[#737982]">{rep.description}</p>
              </div>
            );
          })}
        </div>

        {/* Live Report Preview */}
        <Card className="lg:col-span-8 overflow-hidden flex flex-col">
          <CardHeader>
            <div>
              <CardTitle>{activeReport.title} — Preview</CardTitle>
              <CardDescription>
                Showing first {Math.min(18, reportRows.length)} of {reportRows.length} rows
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => handleDownload(selectedId)}>
              <Download className="size-3.5" strokeWidth={1.75} />
              Download CSV
            </Button>
          </CardHeader>
          <SkeletonReveal loadingDurationMs={220} skeleton={<SkeletonTableRows rows={6} />}>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-[12.5px] border-collapse">
              <thead>
                <tr className="bg-[#F8F9FB] border-y border-[#E9EBEF] text-[#737982] font-heading">
                  {previewColumns.map((col) => (
                    <th key={col} className="py-2.5 px-4 font-medium whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reportRows.slice(0, 18).map((row, idx) => (
                  <tr key={idx} className="border-b border-[#F0F2F5] last:border-b-0 hover:bg-[#F8F9FB]">
                    {previewColumns.map((col) => (
                      <td key={col} className="py-2 px-4 text-[#17191C] whitespace-nowrap">
                        {String(row[col] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </SkeletonReveal>
          <CardContent className="py-3 bg-[#F8F9FB] border-t border-[#E9EBEF] text-[11.5px] text-[#737982]">
            Full dataset export includes all {reportRows.length} rows in UTF-8 CSV format.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
