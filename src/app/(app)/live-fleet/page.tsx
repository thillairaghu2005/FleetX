"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  AlertOctagon,
  History,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Search,
  TrafficCone,
} from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { advanceStressFleet, buildStressFleet } from "@/data/stress";
import type { VehicleStatus } from "@/types/fleet";
import { formatDateTime, formatDuration, formatKm } from "@/lib/format";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const LiveFleetMap = dynamic(
  () => import("@/components/maps/live-fleet-map").then((m) => m.LiveFleetMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[460px] w-full items-center justify-center bg-[#F1F4F8] text-[13px] text-[#737982]">
        Loading interactive fleet map...
      </div>
    ),
  }
);

const STATUS_FILTERS: Array<"All" | VehicleStatus> = [
  "All",
  "In Transit",
  "Idle",
  "Available",
  "Maintenance",
  "Offline",
];

export default function LiveFleetPage() {
  const vehicles = useFleetStore((s) => s.vehicles);
  const routes = useFleetStore((s) => s.routes);
  const drivers = useFleetStore((s) => s.drivers);
  const selectedOrg = useFleetStore((s) => s.selectedOrg);
  const geofenceZones = useFleetStore((s) => s.geofenceZones);
  const historicalTrips = useFleetStore((s) => s.historicalTrips);
  const simulationRunning = useFleetStore((s) => s.simulationRunning);
  const simulationSpeed = useFleetStore((s) => s.simulationSpeed);
  const simulatedTrafficActive = useFleetStore((s) => s.simulatedTrafficActive);
  const emergencyVehicleIds = useFleetStore((s) => s.emergencyVehicleIds);

  const startSimulation = useFleetStore((s) => s.startSimulation);
  const pauseSimulation = useFleetStore((s) => s.pauseSimulation);
  const setSimulationSpeed = useFleetStore((s) => s.setSimulationSpeed);
  const resetSimulation = useFleetStore((s) => s.resetSimulation);
  const tickSimulation = useFleetStore((s) => s.tickSimulation);
  const toggleSimulatedTraffic = useFleetStore((s) => s.toggleSimulatedTraffic);
  const toggleEmergencyVehicle = useFleetStore((s) => s.toggleEmergencyVehicle);

  const [mode, setMode] = React.useState<"live" | "playback">("live");
  const [stressScale, setStressScale] = React.useState<100 | 250 | 500 | 750 | 1000>(100);
  const [stressFleet, setStressFleet] = React.useState<typeof vehicles | null>(null);
  const [statusFilter, setStatusFilter] = React.useState<"All" | VehicleStatus>("All");
  const [search, setSearch] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>("VH-001");
  const [compareIds, setCompareIds] = React.useState<string[]>(["VH-001", "VH-002"]);

  // Map layers
  const [showGeofences, setShowGeofences] = React.useState(false);
  const [showHeatmap, setShowHeatmap] = React.useState(false);
  const [clusterMode, setClusterMode] = React.useState(false);

  // Historical Playback state
  const [selectedTripId, setSelectedTripId] = React.useState(historicalTrips[0]?.id ?? "HTR-101");
  const [playbackStep, setPlaybackStep] = React.useState(0);
  const [playbackPlaying, setPlaybackPlaying] = React.useState(false);

  const handleStressScaleChange = (val: string) => {
    const nextScale = Number(val) as 100 | 250 | 500 | 750 | 1000;
    setStressScale(nextScale);
    if (nextScale === 100) {
      setStressFleet(null);
    } else {
      setStressFleet(buildStressFleet(nextScale, vehicles, routes));
    }
  };

  // Live simulation interval
  React.useEffect(() => {
    if (!simulationRunning || mode !== "live") return;
    const interval = setInterval(() => {
      if (stressScale === 100) {
        tickSimulation();
      } else {
        setStressFleet((prev) =>
          prev ? advanceStressFleet(prev, routes) : prev
        );
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [simulationRunning, tickSimulation, mode, stressScale, routes]);

  const activeVehicles = stressFleet ?? vehicles;

  // Historical playback interval
  const activeTrip = React.useMemo(
    () => historicalTrips.find((t) => t.id === selectedTripId) ?? historicalTrips[0],
    [historicalTrips, selectedTripId]
  );

  React.useEffect(() => {
    if (!playbackPlaying || mode !== "playback" || !activeTrip) return;
    const timer = setInterval(() => {
      setPlaybackStep((prev) =>
        prev >= activeTrip.points.length - 1 ? 0 : prev + 1
      );
    }, 900);
    return () => clearInterval(timer);
  }, [playbackPlaying, mode, activeTrip]);

  const driverMap = React.useMemo(
    () => new Map(drivers.map((d) => [d.id, d])),
    [drivers]
  );
  const routeMap = React.useMemo(
    () => new Map(routes.map((r) => [r.id, r])),
    [routes]
  );

  const deviatedVehicleIds = React.useMemo(
    () => vehicles.filter((_, idx) => idx % 17 === 4).map((v) => v.id),
    [vehicles]
  );

  const filteredVehicles = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeVehicles.filter((v) => {
      if (statusFilter !== "All" && v.status !== statusFilter) return false;
      if (!q) return true;
      const driverName = v.assignedDriverId
        ? driverMap.get(v.assignedDriverId)?.name.toLowerCase() ?? ""
        : "";
      return (
        v.id.toLowerCase().includes(q) ||
        v.registrationNumber.toLowerCase().includes(q) ||
        v.currentLocationName.toLowerCase().includes(q) ||
        driverName.includes(q)
      );
    });
  }, [activeVehicles, statusFilter, search, driverMap]);

  const selectedVehicle = React.useMemo(
    () => activeVehicles.find((v) => v.id === selectedId) ?? filteredVehicles[0] ?? null,
    [activeVehicles, selectedId, filteredVehicles]
  );

  const selectedDriver = selectedVehicle?.assignedDriverId
    ? driverMap.get(selectedVehicle.assignedDriverId) ?? null
    : null;
  const selectedRoute = selectedVehicle?.currentRouteId
    ? routeMap.get(selectedVehicle.currentRouteId) ?? null
    : null;

  const stats = React.useMemo(
    () => ({
      total: activeVehicles.length,
      inTransit: activeVehicles.filter((v) => v.status === "In Transit").length,
      idle: activeVehicles.filter((v) => v.status === "Idle").length,
      available: activeVehicles.filter((v) => v.status === "Available").length,
      maintenance: activeVehicles.filter((v) => v.status === "Maintenance").length,
      offline: activeVehicles.filter((v) => v.status === "Offline").length,
    }),
    [activeVehicles]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
        ? [...prev.slice(1), id]
        : [...prev, id]
    );
  };

  return (
    <div className="flex flex-col gap-4 max-w-[1600px]">
      {/* Header & Mode Switch */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-[22px] font-semibold tracking-[-0.02em] text-[#17191C]">
              Live Fleet Tracking
            </h1>
            <Badge tone="neutral">{selectedOrg}</Badge>
            <Badge tone="navy">Simulated Demo Tracking</Badge>
            {simulatedTrafficActive && (
              <Badge tone="warning">Simulated Traffic Disruption Active</Badge>
            )}
          </div>
          <p className="mt-1 text-[13px] text-[#737982]">
            Frontend route-interpolation simulation, geofence overlays, deviation alerts, and historical journey playback across 100 demo vehicles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Live vs Historical Playback toggle */}
          <div className="inline-flex rounded-md border border-[#E9EBEF] bg-white p-0.5 text-[12px] font-heading">
            <button
              type="button"
              onClick={() => setMode("live")}
              className={`rounded px-2.5 py-1 cursor-pointer ${
                mode === "live"
                  ? "bg-[#172B4D] text-white font-medium"
                  : "text-[#58606B] hover:text-[#17191C]"
              }`}
            >
              Live Simulation
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("playback");
                setPlaybackStep(0);
              }}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 cursor-pointer ${
                mode === "playback"
                  ? "bg-[#172B4D] text-white font-medium"
                  : "text-[#58606B] hover:text-[#17191C]"
              }`}
            >
              <History className="size-3.5" strokeWidth={1.75} />
              Historical Playback
            </button>
          </div>

          {mode === "live" && (
            <>
              <div className="inline-flex items-center rounded-md border border-[#E9EBEF] bg-white p-0.5 text-[12px] font-heading">
                {([1, 2, 4] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSimulationSpeed(sp)}
                    className={`rounded px-2.5 py-1 transition-colors cursor-pointer ${
                      simulationSpeed === sp
                        ? "bg-[#EEF2F7] text-[#172B4D] font-medium"
                        : "text-[#737982] hover:text-[#17191C]"
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>

              {simulationRunning ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    pauseSimulation();
                    toast.info("Simulation paused");
                  }}
                >
                  <Pause className="size-3.5" strokeWidth={1.75} />
                  Pause simulation
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => {
                    startSimulation();
                    toast.success("Simulation started");
                  }}
                >
                  <Play className="size-3.5" strokeWidth={1.75} />
                  Start simulation
                </Button>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  resetSimulation();
                  toast.success("Vehicle positions reset");
                }}
              >
                <RotateCcw className="size-3.5" strokeWidth={1.75} />
                Reset
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Status Chips & Map Layer Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((st) => {
            const count =
              st === "All"
                ? stats.total
                : st === "In Transit"
                ? stats.inTransit
                : st === "Idle"
                ? stats.idle
                : st === "Available"
                ? stats.available
                : st === "Maintenance"
                ? stats.maintenance
                : stats.offline;
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-[12px] font-heading transition-colors cursor-pointer ${
                  active
                    ? "border-[#172B4D] bg-[#172B4D] text-white"
                    : "border-[#E9EBEF] bg-white text-[#58606B] hover:bg-[#F4F5F7]"
                }`}
              >
                <span>{st}</span>
                <span className={`tabular-nums text-[11px] ${active ? "text-[#CBD5E1]" : "text-[#9AA0A8]"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Map Layer Controls & Isolated Stress Scale */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Select
            value={String(stressScale)}
            onValueChange={handleStressScaleChange}
          >
            <SelectTrigger aria-label="Simulation vehicle scale" className="h-8 w-[145px] text-[12px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="100">100 Vehicles (Base)</SelectItem>
                <SelectItem value="250">250 Stress Fleet</SelectItem>
                <SelectItem value="500">500 Stress Fleet</SelectItem>
                <SelectItem value="750">750 Stress Fleet</SelectItem>
                <SelectItem value="1000">1,000 Stress Fleet</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          <Button
            variant={showGeofences ? "default" : "outline"}
            size="sm"
            onClick={() => setShowGeofences((v) => !v)}
          >
            <Layers className="size-3.5" strokeWidth={1.75} />
            Geofences
          </Button>
          <Button
            variant={clusterMode ? "default" : "outline"}
            size="sm"
            onClick={() => setClusterMode((v) => !v)}
          >
            Clusters
          </Button>
          <Button
            variant={showHeatmap ? "default" : "outline"}
            size="sm"
            onClick={() => setShowHeatmap((v) => !v)}
          >
            Density Heatmap
          </Button>
          <Button
            variant={simulatedTrafficActive ? "destructive" : "outline"}
            size="sm"
            onClick={() => {
              toggleSimulatedTraffic();
              toast.info(
                !simulatedTrafficActive
                  ? "Simulated corridor congestion enabled (speeds reduced)"
                  : "Simulated congestion cleared"
              );
            }}
          >
            <TrafficCone className="size-3.5" strokeWidth={1.75} />
            Traffic Sim
          </Button>
        </div>
      </div>

      {/* Historical Playback Controls Bar */}
      {mode === "playback" && activeTrip && (
        <div className="rounded-lg border border-[#E9EBEF] bg-white p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Select
                value={activeTrip.id}
                onValueChange={(val) => {
                  setSelectedTripId(val);
                  setPlaybackStep(0);
                  setPlaybackPlaying(false);
                }}
              >
                <SelectTrigger className="w-[290px] h-8 text-[12.5px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {historicalTrips.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.vehicleId} · {t.startLocation} to {t.endLocation} ({t.dateStr})
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <div className="text-[12px] text-[#58606B] flex flex-wrap items-center gap-3">
                <span>Distance: {formatKm(activeTrip.distanceKm)}</span>
                <span>Duration: {formatDuration(activeTrip.durationMin)}</span>
                <span>Stops: {activeTrip.stopsCount}</span>
                <span>Deviations: {activeTrip.deviationsCount}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => setPlaybackPlaying((p) => !p)}
              >
                {playbackPlaying ? (
                  <>
                    <Pause className="size-3.5" strokeWidth={1.75} />
                    Pause replay
                  </>
                ) : (
                  <>
                    <Play className="size-3.5" strokeWidth={1.75} />
                    Play journey
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setPlaybackPlaying(false);
                  setPlaybackStep(0);
                }}
              >
                Restart
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11.5px] font-heading text-[#737982] w-24 shrink-0 tabular-nums">
              Step {playbackStep + 1} / {activeTrip.points.length}
            </span>
            <input
              type="range"
              aria-label="Historical playback timeline slider"
              min={0}
              max={activeTrip.points.length - 1}
              value={playbackStep}
              onChange={(e) => setPlaybackStep(Number(e.target.value))}
              className="flex-1 accent-[#172B4D] cursor-pointer"
            />
            <span className="text-[12px] font-heading font-medium text-[#17191C] tabular-nums shrink-0">
              {activeTrip.points[playbackStep]?.speedKmh ?? 0} km/h
            </span>
          </div>
          {activeTrip.points[playbackStep]?.note && (
            <p className="text-[12px] text-[#172B4D] bg-[#EEF2F7] rounded px-3 py-1.5">
              Milestone: {activeTrip.points[playbackStep].note}
            </p>
          )}
        </div>
      )}

      {/* Main Map + Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 rounded-lg border border-[#E9EBEF] bg-white overflow-hidden flex flex-col min-h-[480px] lg:h-[630px]">
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[#E9EBEF] bg-white text-[12px] text-[#58606B]">
            <span className="font-heading font-medium text-[#17191C]">
              {mode === "playback"
                ? `Historical Playback — ${activeTrip?.vehicleId}`
                : `Corridor Map — ${filteredVehicles.length} vehicles displayed`}
            </span>
            <span className="hidden sm:inline text-[#737982]">
              {deviatedVehicleIds.length} route deviations · {emergencyVehicleIds.length} emergency flags
            </span>
          </div>
          <div className="flex-1 min-h-[420px]">
            <LiveFleetMap
              vehicles={filteredVehicles}
              routes={routes}
              geofences={geofenceZones}
              showGeofences={showGeofences}
              showHeatmap={showHeatmap}
              clusterMode={clusterMode}
              emergencyVehicleIds={emergencyVehicleIds}
              deviatedVehicleIds={deviatedVehicleIds}
              selectedVehicleId={selectedVehicle?.id ?? null}
              onSelectVehicle={(id) => setSelectedId(id)}
              playbackTrip={mode === "playback" ? activeTrip : null}
              playbackStepIndex={playbackStep}
            />
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="lg:col-span-4 flex flex-col gap-4 lg:h-[630px]">
          {selectedVehicle && (
            <div className="rounded-lg border border-[#E9EBEF] bg-white p-4 shrink-0">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-[16px] font-semibold text-[#17191C]">
                      {selectedVehicle.registrationNumber}
                    </h2>
                    <StatusBadge status={selectedVehicle.status} />
                    {emergencyVehicleIds.includes(selectedVehicle.id) && (
                      <Badge tone="danger">Emergency</Badge>
                    )}
                    {deviatedVehicleIds.includes(selectedVehicle.id) && (
                      <Badge tone="warning">Route Deviation</Badge>
                    )}
                  </div>
                  <p className="text-[12px] text-[#737982] mt-0.5">
                    {selectedVehicle.id} · {selectedVehicle.manufacturer} {selectedVehicle.model}
                  </p>
                </div>
                <Link
                  href={`/vehicles/${selectedVehicle.id}`}
                  className="text-[12px] font-heading text-[#172B4D] hover:underline shrink-0"
                >
                  Details
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12.5px]">
                <div>
                  <p className="text-[11px] text-[#9AA0A8]">Driver</p>
                  <p className="font-medium text-[#17191C] truncate">
                    {selectedDriver?.name ?? "Unassigned"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#9AA0A8]">Speed</p>
                  <p className="font-heading font-semibold text-[#17191C] tabular-nums">
                    {selectedVehicle.speedKmh} km/h
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#9AA0A8]">Location</p>
                  <p className="text-[#17191C] truncate">{selectedVehicle.currentLocationName}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#9AA0A8]">Fuel Level</p>
                  <p className="font-medium text-[#17191C] tabular-nums">
                    {Math.round(selectedVehicle.fuelLevelPct)}% ({selectedVehicle.fuelType})
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#9AA0A8]">Route</p>
                  <p className="text-[#17191C] truncate">
                    {selectedRoute ? `${selectedRoute.origin} to ${selectedRoute.destination}` : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#9AA0A8]">Estimated Arrival</p>
                  <p className="text-[#58606B] tabular-nums">
                    {selectedVehicle.etaIso ? formatDateTime(selectedVehicle.etaIso) : "—"}
                  </p>
                </div>
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between text-[11.5px] text-[#737982] mb-1">
                  <span>Route progress</span>
                  <span className="tabular-nums font-medium text-[#17191C]">
                    {Math.round(selectedVehicle.routeProgress * 100)}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#ECEFF3] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#172B4D] transition-[width] duration-500"
                    style={{ width: `${Math.round(selectedVehicle.routeProgress * 100)}%` }}
                  />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant={emergencyVehicleIds.includes(selectedVehicle.id) ? "destructive" : "outline"}
                  onClick={() => {
                    toggleEmergencyVehicle(selectedVehicle.id);
                    toast.warning(
                      emergencyVehicleIds.includes(selectedVehicle.id)
                        ? `Emergency cleared for ${selectedVehicle.registrationNumber}`
                        : `Emergency mode flagged for ${selectedVehicle.registrationNumber}`
                    );
                  }}
                >
                  <AlertOctagon className="size-3.5" strokeWidth={1.75} />
                  {emergencyVehicleIds.includes(selectedVehicle.id) ? "Clear Emergency" : "Flag Emergency"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toggleCompare(selectedVehicle.id)}
                >
                  {compareIds.includes(selectedVehicle.id) ? "In Compare" : "+ Compare"}
                </Button>
              </div>
            </div>
          )}

          {/* Vehicle Picker */}
          <div className="flex-1 min-h-[220px] rounded-lg border border-[#E9EBEF] bg-white flex flex-col overflow-hidden">
            <div className="p-3 border-b border-[#E9EBEF]">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-[#9AA0A8]"
                  strokeWidth={1.75}
                />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by plate, driver, location..."
                  className="h-8 pl-8 text-[12.5px]"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {filteredVehicles.slice(0, 150).map((v) => {
                const active = selectedVehicle?.id === v.id;
                const drv = v.assignedDriverId ? driverMap.get(v.assignedDriverId) : null;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedId(v.id)}
                    className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left border-b border-[#F0F2F5] last:border-b-0 transition-colors cursor-pointer ${
                      active ? "bg-[#EEF2F7]" : "hover:bg-[#F8F9FB]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-heading text-[12.5px] font-medium text-[#17191C] truncate">
                        {v.registrationNumber}
                      </p>
                      <p className="text-[11px] text-[#737982] truncate">
                        {drv?.name ?? "Unassigned"} · {v.currentLocationName}
                      </p>
                    </div>
                    <div className="flex flex-col items-end shrink-0">
                      <span className="font-heading text-[11.5px] font-medium text-[#17191C] tabular-nums">
                        {v.speedKmh} km/h
                      </span>
                      <span className="text-[10.5px] text-[#737982]">{v.status}</span>
                    </div>
                  </button>
                );
              })}
              {filteredVehicles.length > 150 && (
                <p className="px-3.5 py-2.5 text-center text-[11.5px] text-[#737982] bg-[#F8F9FB]">
                  Showing first 150 of {filteredVehicles.length} vehicles in list (all {filteredVehicles.length} rendered on map).
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Vehicle Comparison Strip */}
      {compareIds.length > 0 && (
        <div className="rounded-lg border border-[#E9EBEF] bg-white p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-heading text-[13.5px] font-semibold text-[#17191C]">
              Multi-Vehicle Live Comparison ({compareIds.length}/3)
            </h3>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-[12px] text-[#737982] hover:text-[#17191C] cursor-pointer"
            >
              Clear comparison
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {compareIds.map((cid) => {
              const v = vehicles.find((item) => item.id === cid);
              if (!v) return null;
              return (
                <div
                  key={v.id}
                  onClick={() => setSelectedId(v.id)}
                  className="rounded-md bg-[#F8F9FB] px-3.5 py-2.5 text-[12px] cursor-pointer hover:bg-[#EEF2F7]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-heading font-semibold text-[#172B4D]">
                      {v.registrationNumber}
                    </span>
                    <StatusBadge status={v.status} />
                  </div>
                  <p className="mt-1 text-[#58606B] truncate">{v.currentLocationName}</p>
                  <div className="mt-1.5 flex items-center justify-between text-[#737982] tabular-nums">
                    <span>{v.speedKmh} km/h</span>
                    <span>Fuel {Math.round(v.fuelLevelPct)}%</span>
                    <span>{Math.round(v.routeProgress * 100)}% progress</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
