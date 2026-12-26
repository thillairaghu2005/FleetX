"use client";

import { useFleetStore } from "@/stores/fleet-store";
import { useDriverPwaStore } from "@/stores/driver-pwa-store";
import { computePredictiveHealth } from "@/data/intelligence";
import { formatDate, formatKm } from "@/lib/format";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function DriverVehiclePage() {
  const drivers = useFleetStore((s) => s.drivers);
  const vehicles = useFleetStore((s) => s.vehicles);
  const maintenance = useFleetStore((s) => s.maintenance);
  const activeDriverId = useDriverPwaStore((s) => s.activeDriverId);

  const driver = drivers.find((d) => d.id === activeDriverId) ?? drivers[0];
  const vehicle = vehicles.find((v) => v.id === driver?.assignedVehicleId) ?? vehicles[0];
  const health = computePredictiveHealth([vehicle], maintenance)[0];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-heading text-[20px] font-semibold text-[#17191C]">My Vehicle</h1>

      <Card>
        <CardHeader>
          <div>
            <div className="flex items-center gap-2">
              <CardTitle>{vehicle.registrationNumber}</CardTitle>
              <StatusBadge status={vehicle.status} />
            </div>
            <CardDescription>{vehicle.manufacturer} {vehicle.model} · {vehicle.type}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 text-[12.5px]">
          <div className="rounded-md bg-[#F8F9FB] p-3">
            <p className="text-[#737982]">Fuel Level</p>
            <p className="font-heading text-[17px] font-semibold text-[#17191C] tabular-nums">{Math.round(vehicle.fuelLevelPct)}%</p>
          </div>
          <div className="rounded-md bg-[#F8F9FB] p-3">
            <p className="text-[#737982]">Odometer</p>
            <p className="font-heading text-[17px] font-semibold text-[#17191C] tabular-nums">{formatKm(vehicle.mileageKm)}</p>
          </div>
          <div className="rounded-md bg-[#F8F9FB] p-3">
            <p className="text-[#737982]">Capacity</p>
            <p className="font-medium text-[#17191C] tabular-nums">{vehicle.capacityKg.toLocaleString("en-IN")} kg</p>
          </div>
          <div className="rounded-md bg-[#F8F9FB] p-3">
            <p className="text-[#737982]">Next Service</p>
            <p className="font-medium text-[#17191C] tabular-nums">{formatDate(vehicle.nextServiceDate)}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Vehicle Health Check (Simulated)</CardTitle>
            <CardDescription>Overall score {health.overallHealth}/100 · Risk {health.riskLevel}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2.5 text-[12.5px]">
          <div className="rounded bg-[#F8F9FB] px-3 py-2 flex justify-between">
            <span>Engine</span><strong className="tabular-nums">{health.engineHealth}%</strong>
          </div>
          <div className="rounded bg-[#F8F9FB] px-3 py-2 flex justify-between">
            <span>Battery</span><strong className="tabular-nums">{health.batteryHealth}%</strong>
          </div>
          <div className="rounded bg-[#F8F9FB] px-3 py-2 flex justify-between">
            <span>Tyres</span><strong className="tabular-nums">{health.tyreHealth}%</strong>
          </div>
          <div className="rounded bg-[#F8F9FB] px-3 py-2 flex justify-between">
            <span>Oil</span><strong className="tabular-nums">{health.oilHealth}%</strong>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
