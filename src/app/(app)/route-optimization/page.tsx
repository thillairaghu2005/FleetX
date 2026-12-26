"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Check, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { optimizeRoutePlan } from "@/data/intelligence";
import { formatDuration, formatINR, formatKm, formatLitres } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { Badge } from "@/components/ui/badge";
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

const RouteCompareMap = dynamic(
  () => import("@/components/maps/route-compare-map").then((m) => m.RouteCompareMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[380px] w-full rounded-md bg-[#F1F4F8] flex items-center justify-center text-[13px] text-[#737982]">
        Loading comparison map...
      </div>
    ),
  }
);

export default function RouteOptimizationPage() {
  const routes = useFleetStore((s) => s.routes);
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useFleetStore((s) => s.drivers);
  const updateRoute = useFleetStore((s) => s.updateRoute);

  const [routeId, setRouteId] = React.useState(routes[0]?.id ?? "RT-001");
  const [cargoWeightKg, setCargoWeightKg] = React.useState("4500");
  const [priority, setPriority] = React.useState<"Standard" | "Express" | "Cost-Saver">("Cost-Saver");

  const activeRoute = routes.find((r) => r.id === routeId) ?? routes[0];
  const result = React.useMemo(
    () =>
      optimizeRoutePlan(
        activeRoute,
        vehicles,
        drivers,
        Math.max(200, Number(cargoWeightKg) || 4000),
        priority
      ),
    [activeRoute, vehicles, drivers, cargoWeightKg, priority]
  );

  const applyOptimization = () => {
    updateRoute(activeRoute.id, {
      actualDistanceKm: result.optimizedDistanceKm,
      estimatedDurationMin: result.optimizedDurationMin,
      waypoints: result.optimizedWaypoints,
      status: "Active",
    });
    toast.success(`Applied optimized plan to ${activeRoute.code}`);
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        meta={<Badge tone="navy">Simulated Route Optimizer — Static Road Estimates</Badge>}
        title="Intelligent Route Optimization"
        description="Compare original corridor paths against optimized bypass geometry factoring cargo weight, vehicle efficiency, stop count, driver availability, and delivery priority."
        actions={
          <Button size="sm" onClick={applyOptimization}>
            <Check className="size-3.5" strokeWidth={1.75} />
            Apply optimized plan
          </Button>
        }
      />

      {/* Parameters Card */}
      <Card>
        <CardContent className="pt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Select corridor route</Label>
            <Select value={routeId} onValueChange={setRouteId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {routes.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.code} — {r.name} ({r.stops.length} stops)
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opt-wt">Cargo payload (kg)</Label>
            <Input
              id="opt-wt"
              type="number"
              min={200}
              max={35000}
              value={cargoWeightKg}
              onChange={(e) => setCargoWeightKg(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Optimization objective</Label>
            <Select
              value={priority}
              onValueChange={(v) => setPriority(v as "Standard" | "Express" | "Cost-Saver")}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="Cost-Saver">Cost-Saver (Minimize Fuel)</SelectItem>
                  <SelectItem value="Standard">Balanced Standard</SelectItem>
                  <SelectItem value="Express">Express (Minimize Time)</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Savings KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile
          label="Distance Saved"
          value={formatKm(result.distanceSavedKm)}
          subtext={`${formatKm(result.originalDistanceKm)} -> ${formatKm(result.optimizedDistanceKm)}`}
        />
        <MetricTile
          label="Estimated Time Saved"
          value={formatDuration(result.timeSavedMin)}
          subtext={`${formatDuration(result.originalDurationMin)} -> ${formatDuration(result.optimizedDurationMin)}`}
        />
        <MetricTile
          label="Fuel Saved"
          value={formatLitres(result.fuelSavedLitres)}
          subtext={`${formatLitres(result.originalFuelLitres)} -> ${formatLitres(result.optimizedFuelLitres)}`}
        />
        <MetricTile
          label="Estimated Cost Savings"
          value={formatINR(result.fuelCostSavedInr)}
          subtext="Per trip at benchmark fuel rate"
        />
      </div>

      {/* Map + Comparison Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Original vs Optimized Corridor</CardTitle>
              <CardDescription>
                Dashed slate: original path ({formatKm(result.originalDistanceKm)}) · Solid navy: optimized recommendation ({formatKm(result.optimizedDistanceKm)})
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <RouteCompareMap
              route={activeRoute}
              optimizedWaypoints={result.optimizedWaypoints}
              height={380}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-1.5">
                <Sparkles className="size-4 text-[#172B4D]" strokeWidth={1.75} />
                Recommendation breakdown
              </CardTitle>
              <CardDescription>Deterministic multi-factor allocation</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 text-[13px]">
            <div className="rounded-md bg-[#F8F9FB] p-3 flex flex-col gap-1">
              <span className="text-[11px] text-[#737982]">Recommended Vehicle</span>
              {result.recommendedVehicle ? (
                <Link
                  href={`/vehicles/${result.recommendedVehicle.id}`}
                  className="font-heading font-semibold text-[#172B4D] hover:underline"
                >
                  {result.recommendedVehicle.registrationNumber} · {result.recommendedVehicle.model}
                </Link>
              ) : (
                <span>—</span>
              )}
              {result.recommendedVehicle && (
                <span className="text-[11.5px] text-[#737982]">
                  {result.recommendedVehicle.avgEfficiencyKmPerL} km/L · {result.recommendedVehicle.capacityKg.toLocaleString("en-IN")} kg capacity
                </span>
              )}
            </div>

            <div className="rounded-md bg-[#F8F9FB] p-3 flex flex-col gap-1">
              <span className="text-[11px] text-[#737982]">Recommended Driver</span>
              {result.recommendedDriver ? (
                <Link
                  href={`/drivers/${result.recommendedDriver.id}`}
                  className="font-heading font-semibold text-[#172B4D] hover:underline"
                >
                  {result.recommendedDriver.name}
                </Link>
              ) : (
                <span>—</span>
              )}
              {result.recommendedDriver && (
                <span className="text-[11.5px] text-[#737982]">
                  Rating {result.recommendedDriver.rating.toFixed(2)} · {result.recommendedDriver.status}
                </span>
              )}
            </div>

            <div>
              <p className="font-heading text-[12px] font-medium text-[#17191C] mb-2">
                Optimization Factors
              </p>
              <ul className="flex flex-col gap-2">
                {result.reasons.map((reason, idx) => (
                  <li key={idx} className="rounded bg-[#F8F9FB] px-3 py-2 text-[12px] text-[#58606B]">
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
