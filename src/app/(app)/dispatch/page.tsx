"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Send, X } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { formatDateTime, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AnimatedCheckbox } from "@/components/motion";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function DispatchPage() {
  const shipments = useFleetStore((s) => s.shipments);
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useFleetStore((s) => s.drivers);
  const dispatches = useFleetStore((s) => s.dispatches);
  const createDispatch = useFleetStore((s) => s.createDispatch);
  const bulkDispatchShipments = useFleetStore((s) => s.bulkDispatchShipments);
  const approveDispatch = useFleetStore((s) => s.approveDispatch);

  const unassignedShipments = React.useMemo(
    () =>
      shipments.filter(
        (s) =>
          (s.status === "Pending" || !s.assignedVehicleId) &&
          s.status !== "Cancelled" &&
          s.status !== "Delivered"
      ),
    [shipments]
  );

  const availableVehicles = React.useMemo(
    () => vehicles.filter((v) => v.status === "Available" || v.status === "Idle"),
    [vehicles]
  );
  const availableDrivers = React.useMemo(
    () => drivers.filter((d) => d.status === "Available" || d.status === "On Duty"),
    [drivers]
  );

  const [selectedQueueIds, setSelectedQueueIds] = React.useState<string[]>([]);
  const [shipmentId, setShipmentId] = React.useState(unassignedShipments[0]?.id ?? shipments[0]?.id ?? "");
  const [vehicleId, setVehicleId] = React.useState(availableVehicles[0]?.id ?? vehicles[0]?.id ?? "");
  const [driverId, setDriverId] = React.useState(availableDrivers[0]?.id ?? drivers[0]?.id ?? "");
  const [requireApproval, setRequireApproval] = React.useState(true);

  const vehicleMap = React.useMemo(
    () => new Map(vehicles.map((v) => [v.id, v.registrationNumber])),
    [vehicles]
  );
  const driverMap = React.useMemo(
    () => new Map(drivers.map((d) => [d.id, d.name])),
    [drivers]
  );

  const handleAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipmentId || !vehicleId || !driverId) return;
    const rec = createDispatch({
      shipmentId,
      vehicleId,
      driverId,
      autoApprove: !requireApproval,
    });
    toast.success(`Dispatch ${rec.id} created (${rec.status})`);
  };

  const handleBulkDispatch = () => {
    if (selectedQueueIds.length === 0) return;
    const count = bulkDispatchShipments(selectedQueueIds);
    toast.success(`Bulk dispatched ${count} shipments`);
    setSelectedQueueIds([]);
  };

  const pendingApprovals = dispatches.filter((d) => d.status === "Pending Approval");

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        title="Dispatch Management"
        description="Allocate vehicles and drivers to unassigned shipments, run bulk dispatch, and manage supervisor approvals."
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Unassigned Queue" value={unassignedShipments.length} />
        <MetricTile label="Available Vehicles" value={availableVehicles.length} />
        <MetricTile label="Available Drivers" value={availableDrivers.length} />
        <MetricTile label="Pending Approvals" value={pendingApprovals.length} />
      </div>

      {/* Allocation Board */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Allocate shipment to vehicle &amp; driver</CardTitle>
            <CardDescription>Create a dispatch order with optional supervisor approval workflow</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAssign} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <div className="flex flex-col gap-1.5">
              <Label>Shipment</Label>
              <Select value={shipmentId} onValueChange={setShipmentId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {(unassignedShipments.length > 0 ? unassignedShipments : shipments)
                      .slice(0, 30)
                      .map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.id} · {s.origin} to {s.destination}
                        </SelectItem>
                      ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Vehicle</Label>
              <Select value={vehicleId} onValueChange={setVehicleId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {availableVehicles.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.registrationNumber} ({v.type})
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Driver</Label>
              <Select value={driverId} onValueChange={setDriverId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {availableDrivers.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name} ({d.baseCity})
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-2 text-[12px] text-[#58606B] cursor-pointer whitespace-nowrap">
                <AnimatedCheckbox
                  checked={requireApproval}
                  onChange={(e) => setRequireApproval(e.target.checked)}
                />
                Require approval
              </label>
              <Button type="submit" size="sm" className="ml-auto">
                <Send className="size-3.5" strokeWidth={1.75} />
                Assign
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Tabs defaultValue="queue">
        <TabsList>
          <TabsTrigger value="queue">Unassigned Queue ({unassignedShipments.length})</TabsTrigger>
          <TabsTrigger value="approvals">Dispatch Approvals ({pendingApprovals.length})</TabsTrigger>
          <TabsTrigger value="history">Dispatch History ({dispatches.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="queue">
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Unassigned shipments</CardTitle>
                <CardDescription>Select orders for 1-click bulk dispatch pairing</CardDescription>
              </div>
              {selectedQueueIds.length > 0 && (
                <Button size="sm" onClick={handleBulkDispatch}>
                  Bulk dispatch ({selectedQueueIds.length})
                </Button>
              )}
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-y border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                    <th className="py-2.5 px-4 w-10">
                      <AnimatedCheckbox
                        ariaLabel="Select visible queue"
                        checked={
                          unassignedShipments.slice(0, 15).length > 0 &&
                          unassignedShipments
                            .slice(0, 15)
                            .every((s) => selectedQueueIds.includes(s.id))
                        }
                        indeterminate={
                          selectedQueueIds.length > 0 &&
                          !unassignedShipments
                            .slice(0, 15)
                            .every((s) => selectedQueueIds.includes(s.id))
                        }
                        onChange={(e) =>
                          setSelectedQueueIds(
                            e.target.checked
                              ? unassignedShipments.slice(0, 15).map((s) => s.id)
                              : []
                          )
                        }
                      />
                    </th>
                    <th className="py-2.5 px-4 font-medium">Shipment</th>
                    <th className="py-2.5 px-4 font-medium">Corridor</th>
                    <th className="py-2.5 px-4 font-medium">Customer</th>
                    <th className="py-2.5 px-4 font-medium">Weight</th>
                    <th className="py-2.5 px-5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {unassignedShipments.slice(0, 15).map((s) => (
                    <tr key={s.id} className="border-b border-[#F0F2F5] last:border-b-0 hover:bg-[#F8F9FB]">
                      <td className="py-2.5 px-4">
                        <AnimatedCheckbox
                          ariaLabel={`Select shipment ${s.id}`}
                          checked={selectedQueueIds.includes(s.id)}
                          onChange={(e) =>
                            setSelectedQueueIds((prev) =>
                              e.target.checked
                                ? [...prev, s.id]
                                : prev.filter((id) => id !== s.id)
                            )
                          }
                        />
                      </td>
                      <td className="py-2.5 px-4">
                        <Link href={`/shipments/${s.id}`} className="font-heading font-medium text-[#172B4D] hover:underline">
                          {s.id}
                        </Link>
                      </td>
                      <td className="py-2.5 px-4">{s.origin} to {s.destination}</td>
                      <td className="py-2.5 px-4 text-[#58606B]">{s.customerName}</td>
                      <td className="py-2.5 px-4 tabular-nums">{formatNumber(s.weightKg)} kg</td>
                      <td className="py-2.5 px-5"><StatusBadge status={s.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="approvals">
          <Card className="overflow-hidden">
            <div className="divide-y divide-[#F0F2F5]">
              {pendingApprovals.length === 0 ? (
                <p className="p-8 text-center text-[13px] text-[#737982]">
                  No dispatches awaiting approval.
                </p>
              ) : (
                pendingApprovals.map((d) => (
                  <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                    <div>
                      <p className="font-heading text-[13.5px] font-medium text-[#17191C]">
                        {d.id} · Shipment {d.shipmentId}
                      </p>
                      <p className="text-[12px] text-[#737982]">
                        Vehicle {vehicleMap.get(d.vehicleId) ?? d.vehicleId} · Driver {driverMap.get(d.driverId) ?? d.driverId} · Assigned by {d.assignedBy}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          approveDispatch(d.id, false);
                          toast.info(`Rejected ${d.id}`);
                        }}
                      >
                        <X className="size-3.5" strokeWidth={1.75} />
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          approveDispatch(d.id, true);
                          toast.success(`Approved & dispatched ${d.id}`);
                        }}
                      >
                        <Check className="size-3.5" strokeWidth={1.75} />
                        Approve
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-[#E9EBEF] text-[#737982] font-heading text-[11.5px]">
                    <th className="py-2.5 px-5 font-medium">Dispatch</th>
                    <th className="py-2.5 px-4 font-medium">Shipment</th>
                    <th className="py-2.5 px-4 font-medium">Vehicle</th>
                    <th className="py-2.5 px-4 font-medium">Driver</th>
                    <th className="py-2.5 px-4 font-medium">Created</th>
                    <th className="py-2.5 px-5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dispatches.map((d) => (
                    <tr key={d.id} className="border-b border-[#F0F2F5] last:border-b-0">
                      <td className="py-2.5 px-5 font-heading font-medium text-[#17191C]">{d.id}</td>
                      <td className="py-2.5 px-4">
                        <Link href={`/shipments/${d.shipmentId}`} className="text-[#172B4D] hover:underline font-medium">
                          {d.shipmentId}
                        </Link>
                      </td>
                      <td className="py-2.5 px-4">{vehicleMap.get(d.vehicleId) ?? d.vehicleId}</td>
                      <td className="py-2.5 px-4 text-[#58606B]">{driverMap.get(d.driverId) ?? d.driverId}</td>
                      <td className="py-2.5 px-4 text-[#737982] tabular-nums">{formatDateTime(d.createdAtIso)}</td>
                      <td className="py-2.5 px-5"><StatusBadge status={d.status} /></td>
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
