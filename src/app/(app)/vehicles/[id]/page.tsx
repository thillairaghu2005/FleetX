"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Archive, MapPin, RotateCcw, User } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import {
  formatDate,
  formatINR,
  formatKm,
  formatLitres,
  formatNumber,
} from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function VehicleDetailPage() {
  const params = useParams<{ id: string }>();
  const activeOrganizationId = useFleetStore((s) => s.activeOrganizationId);
  const selectedOrg = useFleetStore((s) => s.selectedOrg);
  const vehiclesByOrg = useFleetStore((s) => s.vehiclesByOrg);
  const shipments = useFleetStore((s) => s.shipments);
  const drivers = useFleetStore((s) => s.drivers);
  const routes = useFleetStore((s) => s.routes);
  const fuel = useFleetStore((s) => s.fuel);
  const maintenance = useFleetStore((s) => s.maintenance);
  const archiveVehicle = useFleetStore((s) => s.archiveVehicle);
  const restoreVehicle = useFleetStore((s) => s.restoreVehicle);

  const orgVehicles = vehiclesByOrg[activeOrganizationId] ?? [];
  const vehicle = orgVehicles.find((v) => v.id === params.id);

  if (!vehicle) {
    return (
      <div className="flex flex-col items-start gap-4">
        <PageHeader
          title="Vehicle not found"
          description={`This vehicle ID does not exist in ${selectedOrg}.`}
        />
        <Button variant="outline" asChild>
          <Link href="/vehicles">
            <ArrowLeft className="size-3.5" strokeWidth={1.75} />
            Back to vehicles
          </Link>
        </Button>
      </div>
    );
  }

  const driver = drivers.find((d) => d.id === vehicle.assignedDriverId);
  const route = routes.find((r) => r.id === vehicle.currentRouteId);
  const vehicleShipments = shipments.filter((s) => s.assignedVehicleId === vehicle.id);
  const vehicleFuel = fuel.filter((f) => f.vehicleId === vehicle.id);
  const vehicleMaintenance = maintenance.filter((m) => m.vehicleId === vehicle.id);

  const totalFuelSpend = vehicleFuel.reduce((sum, f) => sum + f.totalCostInr, 0);
  const totalMaintSpend = vehicleMaintenance.reduce((sum, m) => sum + m.costInr, 0);

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/vehicles">
            <ArrowLeft className="size-3.5" strokeWidth={1.75} />
            Vehicles
          </Link>
        </Button>
      </div>

      <PageHeader
        meta={
          <div className="flex items-center gap-2">
            <span>{vehicle.id}</span>
            <StatusBadge status={vehicle.status} />
          </div>
        }
        title={vehicle.registrationNumber}
        description={`${vehicle.manufacturer} ${vehicle.model} · ${vehicle.type} · ${vehicle.year} model`}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (vehicle.archivedAt) {
                  restoreVehicle(vehicle.id);
                  toast.success(`Restored ${vehicle.registrationNumber}`);
                } else {
                  archiveVehicle(vehicle.id);
                  toast.success(`Archived ${vehicle.registrationNumber}`);
                }
              }}
            >
              {vehicle.archivedAt ? (
                <>
                  <RotateCcw className="size-3.5" strokeWidth={1.75} />
                  Restore vehicle
                </>
              ) : (
                <>
                  <Archive className="size-3.5" strokeWidth={1.75} />
                  Archive vehicle
                </>
              )}
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/live-fleet">
                <MapPin className="size-3.5" strokeWidth={1.75} />
                View on Live Fleet
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Fuel Level" value={`${Math.round(vehicle.fuelLevelPct)}%`} subtext={vehicle.fuelType} />
        <MetricTile label="Odometer" value={formatKm(vehicle.mileageKm)} subtext={`${vehicle.avgEfficiencyKmPerL} km/L avg`} />
        <MetricTile label="Fuel Spend" value={formatINR(totalFuelSpend)} subtext={`${vehicleFuel.length} transactions`} />
        <MetricTile label="Maintenance Cost" value={formatINR(totalMaintSpend)} subtext={`${vehicleMaintenance.length} work orders`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Vehicle specifications</CardTitle>
              <CardDescription>Hardware profile and current corridor assignment</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6 text-[13px]">
            <div>
              <p className="text-[11.5px] text-[#737982]">Vehicle ID</p>
              <p className="font-heading font-medium text-[#17191C] mt-0.5">{vehicle.id}</p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#737982]">Registration</p>
              <p className="font-heading font-medium text-[#17191C] mt-0.5">{vehicle.registrationNumber}</p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#737982]">Category</p>
              <p className="font-medium text-[#17191C] mt-0.5">{vehicle.type}</p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#737982]">Load Capacity</p>
              <p className="font-medium text-[#17191C] mt-0.5 tabular-nums">{formatNumber(vehicle.capacityKg)} kg</p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#737982]">Current Speed</p>
              <p className="font-medium text-[#17191C] mt-0.5 tabular-nums">{vehicle.speedKmh} km/h</p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#737982]">Current Location</p>
              <p className="font-medium text-[#17191C] mt-0.5">{vehicle.currentLocationName}</p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#737982]">Last Service</p>
              <p className="font-medium text-[#17191C] mt-0.5 tabular-nums">{formatDate(vehicle.lastServiceDate)}</p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#737982]">Next Service Due</p>
              <p className="font-medium text-[#17191C] mt-0.5 tabular-nums">{formatDate(vehicle.nextServiceDate)}</p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#737982]">Assigned Corridor</p>
              <p className="font-medium text-[#172B4D] mt-0.5">
                {route ? (
                  <Link href={`/routes/${route.id}`} className="hover:underline">
                    {route.code} ({route.origin}–{route.destination})
                  </Link>
                ) : (
                  "Unassigned"
                )}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Assigned driver</CardTitle>
              <CardDescription>Primary operator on record</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {driver ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-full bg-[#172B4D] font-heading text-[13px] font-medium text-white">
                    {driver.initials}
                  </div>
                  <div>
                    <Link
                      href={`/drivers/${driver.id}`}
                      className="font-heading text-[14px] font-semibold text-[#17191C] hover:underline"
                    >
                      {driver.name}
                    </Link>
                    <p className="text-[12px] text-[#737982]">{driver.driverType} · {driver.baseCity}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 rounded-md bg-[#F8F9FB] p-3 text-[12px]">
                  <div>
                    <p className="text-[#737982]">Rating</p>
                    <p className="font-heading font-semibold text-[#17191C] tabular-nums mt-0.5">
                      {driver.rating.toFixed(2)} / 5.0
                    </p>
                  </div>
                  <div>
                    <p className="text-[#737982]">Trips</p>
                    <p className="font-heading font-semibold text-[#17191C] tabular-nums mt-0.5">
                      {driver.totalTrips}
                    </p>
                  </div>
                </div>
                <p className="text-[12.5px] text-[#58606B]">{driver.phone}</p>
                <Button variant="outline" size="sm" asChild className="w-fit">
                  <Link href={`/drivers/${driver.id}`}>View driver profile</Link>
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-start gap-2 text-[13px] text-[#737982]">
                <User className="size-5 text-[#9AA0A8]" strokeWidth={1.75} />
                <p>No driver currently assigned to this vehicle.</p>
                <Button variant="outline" size="sm" asChild className="mt-1">
                  <Link href="/drivers">Assign from Drivers</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="trips">
        <TabsList>
          <TabsTrigger value="trips">Trip & Shipment History ({vehicleShipments.length})</TabsTrigger>
          <TabsTrigger value="fuel">Fuel History ({vehicleFuel.length})</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance History ({vehicleMaintenance.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="trips">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                    <th className="py-2.5 px-5 font-medium">Shipment ID</th>
                    <th className="py-2.5 px-4 font-medium">Route</th>
                    <th className="py-2.5 px-4 font-medium">Customer</th>
                    <th className="py-2.5 px-4 font-medium">Expected</th>
                    <th className="py-2.5 px-5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {vehicleShipments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-[#737982]">
                        No shipments logged for this vehicle.
                      </td>
                    </tr>
                  ) : (
                    vehicleShipments.map((s) => (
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
        </TabsContent>

        <TabsContent value="fuel">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                    <th className="py-2.5 px-5 font-medium">Transaction</th>
                    <th className="py-2.5 px-4 font-medium">Station</th>
                    <th className="py-2.5 px-4 font-medium">Quantity</th>
                    <th className="py-2.5 px-4 font-medium">Cost</th>
                    <th className="py-2.5 px-5 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {vehicleFuel.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-[#737982]">
                        No fuel records logged for this vehicle.
                      </td>
                    </tr>
                  ) : (
                    vehicleFuel.map((f) => (
                      <tr key={f.id} className="border-b border-[#F0F2F5] last:border-b-0">
                        <td className="py-2.5 px-5 font-heading font-medium">{f.id}</td>
                        <td className="py-2.5 px-4 text-[#58606B]">{f.station}</td>
                        <td className="py-2.5 px-4 tabular-nums">{formatLitres(f.quantityLitres)}</td>
                        <td className="py-2.5 px-4 tabular-nums font-medium">{formatINR(f.totalCostInr)}</td>
                        <td className="py-2.5 px-5 text-[#737982] tabular-nums">{formatDate(f.transactionDate)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                    <th className="py-2.5 px-5 font-medium">Work Order</th>
                    <th className="py-2.5 px-4 font-medium">Type</th>
                    <th className="py-2.5 px-4 font-medium">Provider</th>
                    <th className="py-2.5 px-4 font-medium">Cost</th>
                    <th className="py-2.5 px-5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {vehicleMaintenance.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-[#737982]">
                        No maintenance records logged for this vehicle.
                      </td>
                    </tr>
                  ) : (
                    vehicleMaintenance.map((m) => (
                      <tr key={m.id} className="border-b border-[#F0F2F5] last:border-b-0">
                        <td className="py-2.5 px-5 font-heading font-medium">{m.id}</td>
                        <td className="py-2.5 px-4">{m.type}</td>
                        <td className="py-2.5 px-4 text-[#58606B]">{m.serviceProvider}</td>
                        <td className="py-2.5 px-4 tabular-nums">{formatINR(m.costInr)}</td>
                        <td className="py-2.5 px-5"><StatusBadge status={m.status} /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
