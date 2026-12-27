"use client";

import * as React from "react";
import { type ColumnDef } from "@tanstack/react-table";
import {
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
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import type { FuelAnomalyStatus, FuelTransaction, FuelType } from "@/types/fleet";
import { exportToCsv } from "@/lib/csv";
import { formatDate, formatDateTime, formatINR, formatLitres, formatNumber } from "@/lib/format";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { DataTable, SortableHeader } from "@/components/tables/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CHART_COLORS, TOOLTIP_STYLE } from "@/components/charts/chart-theme";

const FUEL_TYPES: FuelType[] = ["Diesel", "Petrol", "CNG", "Electric"];

export default function FuelPage() {
  const fuel = useFleetStore((s) => s.fuel);
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useFleetStore((s) => s.drivers);
  const fuelAnomalies = useFleetStore((s) => s.fuelAnomalies);
  const fastag = useFleetStore((s) => s.fastagTransactions);
  const addFuel = useFleetStore((s) => s.addFuel);
  const updateFuel = useFleetStore((s) => s.updateFuel);
  const updateFuelAnomalyStatus = useFleetStore((s) => s.updateFuelAnomalyStatus);

  const [search, setSearch] = React.useState("");
  const [fuelFilter, setFuelFilter] = React.useState("all");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<FuelTransaction | null>(null);

  const [vehicleId, setVehicleId] = React.useState("VH-001");
  const [station, setStation] = React.useState("IndianOil Highway Hub — Sriperumbudur");
  const [quantity, setQuantity] = React.useState("120");
  const [pricePerLitre, setPricePerLitre] = React.useState("94.3");
  const [odometerKm, setOdometerKm] = React.useState("84200");
  const [date, setDate] = React.useState("2026-12-26");

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return fuel.filter((f) => {
      if (fuelFilter !== "all" && f.fuelType !== fuelFilter) return false;
      if (!q) return true;
      return (
        f.id.toLowerCase().includes(q) ||
        f.registrationNumber.toLowerCase().includes(q) ||
        f.driverName.toLowerCase().includes(q) ||
        f.station.toLowerCase().includes(q)
      );
    });
  }, [fuel, search, fuelFilter]);

  const metrics = React.useMemo(() => {
    const totalLitres = fuel.reduce((s, f) => s + f.quantityLitres, 0);
    const totalSpend = fuel.reduce((s, f) => s + f.totalCostInr, 0);
    const avgEff =
      vehicles.reduce((s, v) => s + v.avgEfficiencyKmPerL, 0) /
      Math.max(1, vehicles.length);
    const totalKm = vehicles.reduce((s, v) => s + v.mileageKm, 0);
    const costPerKm = totalSpend / Math.max(1, totalKm * 0.08);
    return { totalLitres, totalSpend, avgEff, costPerKm };
  }, [fuel, vehicles]);

  const monthlyData = React.useMemo(() => {
    const map = new Map<string, { month: string; spend: number; litres: number; sortKey: number }>();
    fuel.forEach((f) => {
      const d = new Date(f.transactionDate);
      const sortKey = d.getUTCFullYear() * 100 + d.getUTCMonth();
      const month = d.toLocaleString("en-IN", { month: "short", timeZone: "Asia/Kolkata" });
      const prev = map.get(month) ?? { month, spend: 0, litres: 0, sortKey };
      prev.spend += Math.round(f.totalCostInr);
      prev.litres += Math.round(f.quantityLitres);
      map.set(month, prev);
    });
    return Array.from(map.values()).sort((a, b) => a.sortKey - b.sortKey);
  }, [fuel]);

  const byVehicle = React.useMemo(() => {
    const map = new Map<string, { plate: string; litres: number }>();
    fuel.forEach((f) => {
      const prev = map.get(f.registrationNumber) ?? { plate: f.registrationNumber, litres: 0 };
      prev.litres += Math.round(f.quantityLitres);
      map.set(f.registrationNumber, prev);
    });
    return Array.from(map.values())
      .sort((a, b) => b.litres - a.litres)
      .slice(0, 6);
  }, [fuel]);

  const byFuelType = React.useMemo(() => {
    const map = new Map<string, number>();
    fuel.forEach((f) => map.set(f.fuelType, (map.get(f.fuelType) ?? 0) + f.quantityLitres));
    const palette: Record<string, string> = {
      Diesel: CHART_COLORS.navy,
      Petrol: CHART_COLORS.slate,
      CNG: CHART_COLORS.slateLight,
      Electric: CHART_COLORS.green,
    };
    return Array.from(map.entries()).map(([name, value]) => ({
      name,
      value: Math.round(value),
      color: palette[name] ?? CHART_COLORS.slate,
    }));
  }, [fuel]);

  const openCreate = () => {
    setEditing(null);
    setVehicleId(vehicles[0]?.id ?? "VH-001");
    setStation("IndianOil Highway Hub — Sriperumbudur");
    setQuantity("120");
    setPricePerLitre("94.3");
    setOdometerKm(String(vehicles[0]?.mileageKm ?? 50000));
    setDate("2026-12-26");
    setDialogOpen(true);
  };

  const openEdit = (f: FuelTransaction) => {
    setEditing(f);
    setVehicleId(f.vehicleId);
    setStation(f.station);
    setQuantity(String(f.quantityLitres));
    setPricePerLitre(String(f.pricePerLitreInr));
    setOdometerKm(String(f.odometerKm));
    setDate(f.transactionDate.slice(0, 10));
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const vehicle = vehicles.find((v) => v.id === vehicleId) ?? vehicles[0];
    const driver = vehicle.assignedDriverId
      ? drivers.find((d) => d.id === vehicle.assignedDriverId) ?? null
      : null;
    const qty = Math.max(1, Number(quantity) || 50);
    const price = Math.max(1, Number(pricePerLitre) || 94);
    const payload = {
      vehicleId: vehicle.id,
      registrationNumber: vehicle.registrationNumber,
      driverId: driver?.id ?? null,
      driverName: driver?.name ?? "Unassigned",
      fuelType: vehicle.fuelType,
      station: station.trim() || "Highway Depot",
      quantityLitres: qty,
      pricePerLitreInr: price,
      totalCostInr: Math.round(qty * price),
      odometerKm: Math.max(0, Number(odometerKm) || vehicle.mileageKm),
      transactionDate: new Date(date).toISOString(),
    };
    if (editing) {
      updateFuel(editing.id, payload);
      toast.success(`Updated fuel transaction ${editing.id}`);
    } else {
      const created = addFuel(payload);
      toast.success(`Recorded fuel transaction ${created.id}`);
    }
    setDialogOpen(false);
  };

  const handleExport = () => {
    exportToCsv(
      "fleetx-fuel-transactions",
      filtered.map((f) => ({
        id: f.id,
        vehicle: f.registrationNumber,
        driver: f.driverName,
        fuelType: f.fuelType,
        station: f.station,
        quantityLitres: f.quantityLitres,
        pricePerLitreInr: f.pricePerLitreInr,
        totalCostInr: f.totalCostInr,
        odometerKm: f.odometerKm,
        date: formatDate(f.transactionDate),
      }))
    );
    toast.success(`Exported ${filtered.length} fuel records to CSV`);
  };

  const columns = React.useMemo<ColumnDef<FuelTransaction, unknown>[]>(
    () => [
      {
        accessorKey: "id",
        header: "Transaction",
        cell: ({ row }) => (
          <span className="font-heading font-medium text-[#172B4D]">{row.original.id}</span>
        ),
      },
      {
        accessorKey: "registrationNumber",
        header: "Vehicle",
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-heading font-medium text-[#17191C]">
              {row.original.registrationNumber}
            </span>
            <span className="text-[11.5px] text-[#737982]">{row.original.driverName}</span>
          </div>
        ),
      },
      {
        accessorKey: "fuelType",
        header: "Fuel type",
        cell: ({ row }) => <span className="text-[#58606B]">{row.original.fuelType}</span>,
      },
      {
        accessorKey: "station",
        header: "Station",
        cell: ({ row }) => (
          <span className="text-[#58606B] truncate max-w-[220px] block">{row.original.station}</span>
        ),
      },
      {
        accessorKey: "quantityLitres",
        meta: { align: "right" },
        header: ({ column }) => (
          <SortableHeader label="Quantity" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums">{formatLitres(row.original.quantityLitres)}</span>
        ),
      },
      {
        accessorKey: "pricePerLitreInr",
        meta: { align: "right" },
        header: "Unit price",
        cell: ({ row }) => (
          <span className="tabular-nums text-[#737982]">
            ₹{row.original.pricePerLitreInr.toFixed(2)}
          </span>
        ),
      },
      {
        accessorKey: "totalCostInr",
        meta: { align: "right" },
        header: ({ column }) => (
          <SortableHeader label="Total cost" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <span className="font-heading font-medium tabular-nums">
            {formatINR(row.original.totalCostInr)}
          </span>
        ),
      },
      {
        accessorKey: "transactionDate",
        header: ({ column }) => (
          <SortableHeader label="Date" onClick={column.getToggleSortingHandler()} />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums text-[#737982]">
            {formatDate(row.original.transactionDate)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Edit fuel transaction"
            onClick={() => openEdit(row.original)}
          >
            <Pencil className="size-3.5" strokeWidth={1.75} />
          </Button>
        ),
      },
    ],
    []
  );

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        title="Fuel Management"
        description="Track fuel refills, expenditure, efficiency ratios, and station-level costs across diesel, petrol, CNG, and EV assets."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-3.5" strokeWidth={1.75} />
            Add fuel record
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Total Consumption" value={formatLitres(metrics.totalLitres)} subtext={`${fuel.length} refill logs`} />
        <MetricTile label="Total Expenditure" value={formatINR(metrics.totalSpend)} subtext="Last 6 months" />
        <MetricTile label="Avg Fuel Efficiency" value={`${metrics.avgEff.toFixed(1)} km/L`} />
        <MetricTile label="Est. Cost per km" value={`₹${metrics.costPerKm.toFixed(2)}/km`} />
      </div>

      <Tabs defaultValue="transactions">
        <TabsList>
          <TabsTrigger value="transactions">Fuel Logs &amp; Charts ({fuel.length})</TabsTrigger>
          <TabsTrigger value="anomalies">
            Anomaly &amp; Theft Detection ({fuelAnomalies.filter((a) => a.status === "Flagged").length} flagged)
          </TabsTrigger>
          <TabsTrigger value="fastag">FASTag Tolls ({fastag.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="transactions" className="flex flex-col gap-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Monthly fuel expenditure</CardTitle>
              <CardDescription>Total INR spent across all stations</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP_STYLE} formatter={(v) => [formatINR(Number(v)), "Spend"]} />
                <Bar dataKey="spend" fill={CHART_COLORS.navy} radius={[4, 4, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Fuel type distribution</CardTitle>
              <CardDescription>Volume share by energy type</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="h-[155px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={byFuelType} dataKey="value" nameKey="name" innerRadius={44} outerRadius={68} stroke="none">
                    {byFuelType.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                  </Pie>
                  <Tooltip {...TOOLTIP_STYLE} formatter={(v) => [formatLitres(Number(v)), "Volume"]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[12px]">
              {byFuelType.map((e) => (
                <div key={e.name} className="flex items-center justify-between">
                  <span className="text-[#58606B]">{e.name}</span>
                  <span className="font-heading font-medium tabular-nums">{formatNumber(e.value)} L</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Fuel consumption trend</CardTitle>
              <CardDescription>Total litres recorded per month</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP_STYLE} formatter={(v) => [formatLitres(Number(v)), "Volume"]} />
                <Line type="monotone" dataKey="litres" stroke={CHART_COLORS.steel} strokeWidth={2} dot={{ r: 3, fill: CHART_COLORS.steel }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Top vehicles by consumption</CardTitle>
              <CardDescription>Highest total fuel volume dispensed</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byVehicle} layout="vertical" margin={{ top: 4, right: 16, left: 16, bottom: 0 }}>
                <CartesianGrid stroke={CHART_COLORS.grid} horizontal={false} />
                <XAxis type="number" tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="plate" width={94} tick={{ fill: CHART_COLORS.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP_STYLE} formatter={(v) => [formatLitres(Number(v)), "Volume"]} />
                <Bar dataKey="litres" fill={CHART_COLORS.slate} radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search transaction, plate, driver, station..."
        onExport={handleExport}
        filters={
          <Select value={fuelFilter} onValueChange={setFuelFilter}>
            <SelectTrigger className="h-8 w-[135px] text-[12.5px]">
              <SelectValue placeholder="Fuel type" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All fuel types</SelectItem>
                {FUEL_TYPES.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
              </SelectGroup>
            </SelectContent>
          </Select>
        }
      />
        </TabsContent>

        <TabsContent value="anomalies" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E9EBEF] bg-white px-4 py-3 text-[12.5px] text-[#58606B]">
            <span>
              Simulated fuel anomaly rules flag refills exceeding tank capacity, odometer-efficiency mismatches, off-corridor pumps, and billing spikes.
            </span>
            <Badge tone="navy">Simulated Anomaly Engine</Badge>
          </div>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                    <th className="py-2.5 px-5 font-medium">Anomaly</th>
                    <th className="py-2.5 px-4 font-medium">Vehicle &amp; Driver</th>
                    <th className="py-2.5 px-4 font-medium">Expected vs Recorded</th>
                    <th className="py-2.5 px-4 font-medium">Explanation</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                    <th className="py-2.5 px-5 font-medium text-right">Investigation</th>
                  </tr>
                </thead>
                <tbody>
                  {fuelAnomalies.map((a) => (
                    <tr key={a.id} className="border-b border-[#F0F2F5] last:border-b-0 hover:bg-[#F8F9FB]">
                      <td className="py-2.5 px-5">
                        <div className="font-heading font-medium text-[#172B4D]">{a.id}</div>
                        <div className="text-[11.5px] text-[#737982]">{a.anomalyType}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-heading font-medium">{a.registrationNumber}</div>
                        <div className="text-[11.5px] text-[#737982]">{a.driverName}</div>
                      </td>
                      <td className="py-2.5 px-4 tabular-nums">
                        {a.expectedLitres} L vs {a.recordedLitres} L{" "}
                        <span className="text-[#8F2424] font-medium">(+{a.variancePct}%)</span>
                      </td>
                      <td className="py-2.5 px-4 text-[12px] text-[#58606B] max-w-[240px]">
                        {a.explanation}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge
                          status={
                            a.status === "Cleared"
                              ? "Available"
                              : a.status === "Confirmed Theft" || a.status === "Flagged"
                              ? "Delayed"
                              : "Idle"
                          }
                        />{" "}
                        <span className="ml-1 text-[11.5px]">{a.status}</span>
                      </td>
                      <td className="py-2.5 px-5 text-right">
                        <Select
                          value={a.status}
                          onValueChange={(val) => {
                            updateFuelAnomalyStatus(a.id, val as FuelAnomalyStatus);
                            toast.success(`Updated ${a.id} to ${val}`);
                          }}
                        >
                          <SelectTrigger className="h-8 w-[140px] text-[12px] ml-auto">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="Flagged">Flagged</SelectItem>
                              <SelectItem value="Under Review">Under Review</SelectItem>
                              <SelectItem value="Cleared">Cleared</SelectItem>
                              <SelectItem value="Confirmed Theft">Confirmed Theft</SelectItem>
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="fastag">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                    <th className="py-2.5 px-5 font-medium">FASTag ID</th>
                    <th className="py-2.5 px-4 font-medium">Vehicle</th>
                    <th className="py-2.5 px-4 font-medium">Toll Plaza</th>
                    <th className="py-2.5 px-4 font-medium">Amount</th>
                    <th className="py-2.5 px-4 font-medium">Timestamp</th>
                    <th className="py-2.5 px-5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {fastag.slice(0, 25).map((t) => (
                    <tr key={t.id} className="border-b border-[#F0F2F5] last:border-b-0">
                      <td className="py-2.5 px-5 font-heading font-medium">{t.id}</td>
                      <td className="py-2.5 px-4 font-heading text-[#172B4D]">{t.registrationNumber}</td>
                      <td className="py-2.5 px-4">{t.plazaName}</td>
                      <td className="py-2.5 px-4 tabular-nums font-medium">{formatINR(t.amountInr)}</td>
                      <td className="py-2.5 px-4 text-[#737982] tabular-nums">{formatDateTime(t.timestampIso)}</td>
                      <td className="py-2.5 px-5"><StatusBadge status={t.reconciled ? "Completed" : "Pending"} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit fuel record" : "Add fuel record"}</DialogTitle>
            <DialogDescription>Log refill quantity, unit price, and odometer reading.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label>Vehicle</Label>
              <Select value={vehicleId} onValueChange={setVehicleId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {vehicles.slice(0, 40).map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.registrationNumber} ({v.fuelType})
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="f-station">Fuel station</Label>
              <Input id="f-station" value={station} onChange={(e) => setStation(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="f-qty">Quantity (L / kWh)</Label>
                <Input id="f-qty" type="number" step="0.1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="f-price">Price per unit (INR)</Label>
                <Input id="f-price" type="number" step="0.01" value={pricePerLitre} onChange={(e) => setPricePerLitre(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="f-odo">Odometer (km)</Label>
                <Input id="f-odo" type="number" value={odometerKm} onChange={(e) => setOdometerKm(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="f-date">Date</Label>
                <Input id="f-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit">{editing ? "Save changes" : "Add record"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
