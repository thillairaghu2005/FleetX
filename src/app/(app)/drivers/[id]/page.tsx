"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Mail, Phone, Truck } from "lucide-react";
import { useFleetStore } from "@/stores/fleet-store";
import { computeDriverBehaviour } from "@/data/intelligence";
import { formatDate, formatDateTime, formatPct } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function DriverDetailPage() {
  const params = useParams<{ id: string }>();
  const drivers = useFleetStore((s) => s.drivers);
  const vehicles = useFleetStore((s) => s.vehicles);
  const shipments = useFleetStore((s) => s.shipments);

  const driver = drivers.find((d) => d.id === params.id);

  if (!driver) {
    return (
      <div className="flex flex-col items-start gap-4">
        <PageHeader title="Driver not found" description="No driver matches this ID in the current dataset." />
        <Button variant="outline" asChild>
          <Link href="/drivers">
            <ArrowLeft className="size-3.5" strokeWidth={1.75} />
            Back to drivers
          </Link>
        </Button>
      </div>
    );
  }

  const assignedVehicle = vehicles.find((v) => v.id === driver.assignedVehicleId);
  const driverShipments = shipments.filter((s) => s.assignedDriverId === driver.id);
  const behaviour = computeDriverBehaviour([driver])[0];
  const successRate =
    driver.totalTrips > 0
      ? (driver.completedDeliveries / driver.totalTrips) * 100
      : 100;

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/drivers">
            <ArrowLeft className="size-3.5" strokeWidth={1.75} />
            Drivers
          </Link>
        </Button>
      </div>

      <PageHeader
        meta={
          <div className="flex items-center gap-2">
            <span>{driver.id}</span>
            <StatusBadge status={driver.status} />
          </div>
        }
        title={driver.name}
        description={`${driver.driverType} driver based in ${driver.baseCity} · ${driver.experienceYears} years experience`}
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Total Trips" value={driver.totalTrips} />
        <MetricTile label="Completed Deliveries" value={driver.completedDeliveries} subtext={`${driver.failedDeliveries} failed`} />
        <MetricTile label="Success Rate" value={formatPct(successRate)} />
        <MetricTile label="Performance Rating" value={`${driver.rating.toFixed(2)} / 5.0`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Profile & licensing</CardTitle>
              <CardDescription>Verified operator credentials</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 text-[13px]">
            <div>
              <p className="text-[11.5px] text-[#737982]">Phone</p>
              <p className="flex items-center gap-1.5 font-medium text-[#17191C] mt-0.5 tabular-nums">
                <Phone className="size-3.5 text-[#737982]" strokeWidth={1.75} />
                {driver.phone}
              </p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#737982]">Email</p>
              <p className="flex items-center gap-1.5 font-medium text-[#17191C] mt-0.5">
                <Mail className="size-3.5 text-[#737982]" strokeWidth={1.75} />
                {driver.email}
              </p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#737982]">License Number</p>
              <p className="font-heading font-medium text-[#17191C] mt-0.5">{driver.licenseNumber}</p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#737982]">License Expiry</p>
              <p className="font-medium text-[#17191C] mt-0.5 tabular-nums">{formatDate(driver.licenseExpiryDate)}</p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#737982]">Joined FleetX</p>
              <p className="font-medium text-[#17191C] mt-0.5 tabular-nums">{formatDate(driver.joinedDate)}</p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#737982]">Base City</p>
              <p className="font-medium text-[#17191C] mt-0.5">{driver.baseCity}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Assigned vehicle</CardTitle>
              <CardDescription>Current fleet unit pairing</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {assignedVehicle ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2.5">
                  <Truck className="size-5 text-[#172B4D]" strokeWidth={1.75} />
                  <div>
                    <Link
                      href={`/vehicles/${assignedVehicle.id}`}
                      className="font-heading text-[14px] font-semibold text-[#172B4D] hover:underline"
                    >
                      {assignedVehicle.registrationNumber}
                    </Link>
                    <p className="text-[12px] text-[#737982]">
                      {assignedVehicle.manufacturer} {assignedVehicle.model}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2 text-[12px]">
                  <span className="text-[#737982]">Current status</span>
                  <StatusBadge status={assignedVehicle.status} />
                </div>
                <div className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2 text-[12px]">
                  <span className="text-[#737982]">Location</span>
                  <span className="font-medium text-[#17191C]">{assignedVehicle.currentLocationName}</span>
                </div>
              </div>
            ) : (
              <p className="text-[13px] text-[#737982]">No vehicle currently assigned.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Driver Behaviour Analytics (Simulated Telemetry) */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Driver behaviour analytics (Simulated Telemetry)</CardTitle>
            <CardDescription>
              Safety score {behaviour.safetyScore}/100 · Consistency {behaviour.consistencyScore}% · Calculated from harsh braking, acceleration, idling, and speeding events
            </CardDescription>
          </div>
          <Badge tone="navy">Simulated Telemetry</Badge>
        </CardHeader>
        <CardContent className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-md bg-[#F8F9FB] p-3">
              <p className="text-[11px] text-[#737982]">Safety Score</p>
              <p className="font-heading text-[18px] font-semibold text-[#172B4D] tabular-nums">{behaviour.safetyScore}/100</p>
            </div>
            <div className="rounded-md bg-[#F8F9FB] p-3">
              <p className="text-[11px] text-[#737982]">Harsh Braking</p>
              <p className="font-heading text-[18px] font-semibold tabular-nums">{behaviour.harshBrakingCount}</p>
            </div>
            <div className="rounded-md bg-[#F8F9FB] p-3">
              <p className="text-[11px] text-[#737982]">Rapid Accel</p>
              <p className="font-heading text-[18px] font-semibold tabular-nums">{behaviour.rapidAccelCount}</p>
            </div>
            <div className="rounded-md bg-[#F8F9FB] p-3">
              <p className="text-[11px] text-[#737982]">Idling Time</p>
              <p className="font-heading text-[18px] font-semibold tabular-nums">{behaviour.excessiveIdlingMin}m</p>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {behaviour.events.map((ev) => (
              <div key={ev.id} className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-3 py-2 text-[12px]">
                <div>
                  <span className="font-heading font-medium text-[#17191C]">{ev.type}</span>
                  <span className="text-[#737982] ml-2">{ev.location}</span>
                </div>
                <div className="text-right">
                  <span className="font-medium text-[#172B4D] tabular-nums">{ev.valueLabel}</span>
                  <p className="text-[10.5px] text-[#9AA0A8] tabular-nums">{formatDateTime(ev.timestampIso)}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Shipment history ({driverShipments.length})</CardTitle>
            <CardDescription>Orders assigned to this driver</CardDescription>
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] border-collapse">
            <thead>
              <tr className="bg-[#F8F9FB] border-y border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                <th className="py-2.5 px-5 font-medium">Shipment</th>
                <th className="py-2.5 px-4 font-medium">Corridor</th>
                <th className="py-2.5 px-4 font-medium">Customer</th>
                <th className="py-2.5 px-4 font-medium">Expected</th>
                <th className="py-2.5 px-5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {driverShipments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-[#737982]">
                    No shipments found for this driver.
                  </td>
                </tr>
              ) : (
                driverShipments.slice(0, 15).map((s) => (
                  <tr key={s.id} className="border-b border-[#F0F2F5] last:border-b-0">
                    <td className="py-2.5 px-5">
                      <Link href={`/shipments/${s.id}`} className="font-heading font-medium text-[#172B4D] hover:underline">
                        {s.id}
                      </Link>
                    </td>
                    <td className="py-2.5 px-4 text-[#58606B]">{s.origin} to {s.destination}</td>
                    <td className="py-2.5 px-4">{s.customerName}</td>
                    <td className="py-2.5 px-4 text-[#737982] tabular-nums">{formatDate(s.expectedDeliveryDate)}</td>
                    <td className="py-2.5 px-5"><StatusBadge status={s.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
