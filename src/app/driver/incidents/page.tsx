"use client";

import * as React from "react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { useDriverPwaStore } from "@/stores/driver-pwa-store";
import type { IncidentCategory, IncidentSeverity } from "@/types/fleet";
import { validateUploadFile } from "@/lib/security/sanitize";
import { incidentSchema, validateWithSchema } from "@/lib/validation/schemas";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function DriverIncidentsPage() {
  const drivers = useFleetStore((s) => s.drivers);
  const incidents = useFleetStore((s) => s.incidents);
  const addIncident = useFleetStore((s) => s.addIncident);

  const activeDriverId = useDriverPwaStore((s) => s.activeDriverId);
  const browserOnline = useDriverPwaStore((s) => s.browserOnline);
  const simulatedOffline = useDriverPwaStore((s) => s.simulatedOffline);
  const enqueueMutation = useDriverPwaStore((s) => s.enqueueMutation);

  const driver = drivers.find((d) => d.id === activeDriverId) ?? drivers[0];

  const [category, setCategory] = React.useState<IncidentCategory>("Vehicle Breakdown");
  const [severity, setSeverity] = React.useState<IncidentSeverity>("High");
  const [title, setTitle] = React.useState("");
  const [location, setLocation] = React.useState(driver?.baseCity ?? "Chennai Highway");
  const [description, setDescription] = React.useState("");
  const [attachmentName, setAttachmentName] = React.useState("");

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const check = validateUploadFile(f, {
      allowedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
      allowedExtensions: ["png", "jpg", "jpeg", "webp"],
      maxBytes: 5 * 1024 * 1024,
    });
    if (!check.valid) {
      toast.error(check.error ?? "Invalid attachment");
      e.target.value = "";
      return;
    }
    setAttachmentName(f.name);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateWithSchema(incidentSchema, {
      title,
      category,
      severity,
      status: "Open",
      location,
      description,
    });
    if (!check.ok) {
      toast.error(check.error);
      return;
    }
    const online = browserOnline && !simulatedOffline;
    enqueueMutation(
      "incident_report",
      `Incident: ${check.data.title}`,
      { ...check.data, attachmentName },
      `inc_${check.data.title}_${Date.now()}`
    );
    addIncident({
      ...check.data,
      vehicleId: driver?.assignedVehicleId ?? null,
      driverId: driver?.id ?? null,
      shipmentId: null,
      routeId: null,
      assignedTo: "Raghav Venkat",
      description: attachmentName
        ? `${check.data.description} (Photo attached: ${attachmentName})`
        : check.data.description,
    });
    setTitle("");
    setDescription("");
    setAttachmentName("");
    toast.success(
      online
        ? "Incident transmitted to Control Tower"
        : "Offline: Incident queued locally for sync"
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-heading text-[20px] font-semibold text-[#17191C]">
        Report Incident
      </h1>

      <Card>
        <CardHeader>
          <CardTitle>Log roadside or delivery issue</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Type</Label>
                <Select value={category} onValueChange={(v) => setCategory(v as IncidentCategory)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="Vehicle Breakdown">Vehicle Breakdown</SelectItem>
                      <SelectItem value="Accident">Accident</SelectItem>
                      <SelectItem value="Delivery Failure">Delivery Issue</SelectItem>
                      <SelectItem value="Route Disruption">Route Obstruction</SelectItem>
                      <SelectItem value="Driver Complaint">Safety / Other</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Severity</Label>
                <Select value={severity} onValueChange={(v) => setSeverity(v as IncidentSeverity)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="Low">Low</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                      <SelectItem value="Critical">Critical</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="drv-inc-title">Summary</Label>
              <Input id="drv-inc-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Tyre pressure warning on rear axle" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="drv-inc-loc">Current location</Label>
              <Input id="drv-inc-loc" value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="drv-inc-desc">Description</Label>
              <Textarea id="drv-inc-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe issue and assistance needed..." />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="drv-inc-img">Optional photo evidence (PNG/JPG/WEBP, max 5 MB)</Label>
              <Input id="drv-inc-img" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} className="h-9 pt-1.5 text-[12px]" />
            </div>
            <Button type="submit" size="lg" className="w-full">Submit Incident Report</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Fleet Incidents</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {incidents.slice(0, 4).map((inc) => (
            <div key={inc.id} className="rounded-md bg-[#F8F9FB] px-3 py-2 text-[12px] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-heading font-medium text-[#17191C] truncate">{inc.title}</p>
                <p className="text-[#737982]">{inc.location}</p>
              </div>
              <StatusBadge status={inc.severity} />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
