"use client";

import * as React from "react";
import { RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { ENTERPRISE_ROLES } from "@/lib/auth/permissions";
import type { FleetSettings, UserRole } from "@/types/fleet";
import { formatDateTime, formatINR } from "@/lib/format";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  AnimatedIcon,
  SuccessCheck,
  TextStateSwap,
  triggerConfettiBurst,
} from "@/components/motion";

export default function SettingsPage() {
  const settings = useFleetStore((s) => s.settings);
  const userRole = useFleetStore((s) => s.userRole);
  const setUserRole = useFleetStore((s) => s.setUserRole);
  const approvals = useFleetStore((s) => s.approvals);
  const auditLogs = useFleetStore((s) => s.auditLogs);
  const webhooks = useFleetStore((s) => s.webhooks);
  const decideApproval = useFleetStore((s) => s.decideApproval);
  const toggleWebhook = useFleetStore((s) => s.toggleWebhook);
  const updateSettings = useFleetStore((s) => s.updateSettings);
  const resetDemoData = useFleetStore((s) => s.resetDemoData);

  const [draftOverride, setDraftOverride] = React.useState<Partial<FleetSettings>>({});
  const [resetOpen, setResetOpen] = React.useState(false);
  const [savedState, setSavedState] = React.useState(false);

  const draft: FleetSettings = React.useMemo(
    () => ({ ...settings, ...draftOverride }),
    [settings, draftOverride]
  );

  const setDraft = (next: FleetSettings) => {
    setDraftOverride(next);
  };

  const handleSave = () => {
    updateSettings(draft);
    setDraftOverride({});
    setSavedState(true);
    triggerConfettiBurst();
    toast.success("FleetX preferences saved locally");
    window.setTimeout(() => setSavedState(false), 1800);
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1100px]">
      <PageHeader
        title="Settings"
        description="Configure organization profile, alert thresholds, fuel pricing defaults, maintenance intervals, and display preferences."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setResetOpen(true)}>
              <RotateCcw className="size-3.5" strokeWidth={1.75} />
              Reset demo data
            </Button>
            <Button size="sm" onClick={handleSave}>
              <AnimatedIcon iconKey={savedState ? "saved" : "save"}>
                {savedState ? (
                  <SuccessCheck size={14} color="#FFFFFF" />
                ) : (
                  <Save className="size-3.5" strokeWidth={1.75} />
                )}
              </AnimatedIcon>
              <TextStateSwap value={savedState ? "Saved" : "Save changes"} />
            </Button>
          </>
        }
      />

      <Tabs defaultValue="organization">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="organization">Organization</TabsTrigger>
          <TabsTrigger value="general">General & Units</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="fleet">Fleet & Fuel</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="governance">RBAC &amp; Audit</TabsTrigger>
          <TabsTrigger value="integrations">API &amp; Webhooks</TabsTrigger>
        </TabsList>

        <TabsContent value="organization">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Organization Profile</CardTitle>
                <CardDescription>Primary entity details shown in reports and dashboard headers</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="org-name">Organization name</Label>
                <Input id="org-name" value={draft.organizationName} onChange={(e) => setDraft({ ...draft, organizationName: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="org-code">Division code</Label>
                <Input id="org-code" value={draft.organizationCode} onChange={(e) => setDraft({ ...draft, organizationCode: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="org-email">Operations email</Label>
                <Input id="org-email" value={draft.contactEmail} onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="org-phone">Support phone</Label>
                <Input id="org-phone" value={draft.supportPhone} onChange={(e) => setDraft({ ...draft, supportPhone: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="org-hq">Headquarters address</Label>
                <Input id="org-hq" value={draft.headquarters} onChange={(e) => setDraft({ ...draft, headquarters: e.target.value })} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="general">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>General Settings & Localization</CardTitle>
                <CardDescription>Default units, timezone, and formatting conventions</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label>Timezone</Label>
                <Select value={draft.timezone} onValueChange={(v) => setDraft({ ...draft, timezone: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="Asia/Kolkata">Asia/Kolkata (IST)</SelectItem>
                      <SelectItem value="UTC">UTC</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Currency</Label>
                <Select value={draft.currency} onValueChange={(v) => setDraft({ ...draft, currency: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="INR">INR (₹)</SelectItem>
                      <SelectItem value="USD">USD ($)</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Distance unit</Label>
                <Select value={draft.distanceUnit} onValueChange={(v) => setDraft({ ...draft, distanceUnit: v as "km" | "mi" })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="km">Kilometres (km)</SelectItem>
                      <SelectItem value="mi">Miles (mi)</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Fuel unit</Label>
                <Select value={draft.fuelUnit} onValueChange={(v) => setDraft({ ...draft, fuelUnit: v as "L" | "gal" })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="L">Litres (L)</SelectItem>
                      <SelectItem value="gal">Gallons (gal)</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>Choose which operational exceptions surface in your feed</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {[
                { key: "emailAlerts" as const, title: "Daily email digest", desc: "Receive morning dispatch and KPI summaries." },
                { key: "delayAlerts" as const, title: "Delayed shipment alerts", desc: "Notify immediately when an active shipment passes ETA." },
                { key: "maintenanceReminders" as const, title: "Maintenance reminders", desc: "Warn ahead of scheduled or overdue service windows." },
                { key: "fuelAnomalyAlerts" as const, title: "Fuel efficiency anomalies", desc: "Flag vehicles dropping below expected km/L benchmarks." },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4 rounded-md bg-[#F8F9FB] px-4 py-3">
                  <div>
                    <p className="font-heading text-[13px] font-medium text-[#17191C]">{item.title}</p>
                    <p className="text-[12px] text-[#737982]">{item.desc}</p>
                  </div>
                  <Switch
                    checked={draft[item.key]}
                    onCheckedChange={(checked) => setDraft({ ...draft, [item.key]: checked })}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fleet">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Fleet & Fuel Configuration</CardTitle>
                <CardDescription>Operational thresholds and benchmark fuel prices (INR)</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="set-lowfuel">Low fuel threshold (%)</Label>
                <Input id="set-lowfuel" type="number" value={draft.lowFuelThresholdPct} onChange={(e) => setDraft({ ...draft, lowFuelThresholdPct: Number(e.target.value) })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="set-speed">Speed limit alert (km/h)</Label>
                <Input id="set-speed" type="number" value={draft.speedLimitKmh} onChange={(e) => setDraft({ ...draft, speedLimitKmh: Number(e.target.value) })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="set-idle">Idle threshold (minutes)</Label>
                <Input id="set-idle" type="number" value={draft.idleAlertMinutes} onChange={(e) => setDraft({ ...draft, idleAlertMinutes: Number(e.target.value) })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="set-diesel">Diesel default (INR/L)</Label>
                <Input id="set-diesel" type="number" step="0.1" value={draft.defaultDieselPriceInr} onChange={(e) => setDraft({ ...draft, defaultDieselPriceInr: Number(e.target.value) })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="set-petrol">Petrol default (INR/L)</Label>
                <Input id="set-petrol" type="number" step="0.1" value={draft.defaultPetrolPriceInr} onChange={(e) => setDraft({ ...draft, defaultPetrolPriceInr: Number(e.target.value) })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="set-cng">CNG default (INR/kg)</Label>
                <Input id="set-cng" type="number" step="0.1" value={draft.defaultCngPriceInr} onChange={(e) => setDraft({ ...draft, defaultCngPriceInr: Number(e.target.value) })} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Maintenance Configuration</CardTitle>
                <CardDescription>Default preventive servicing cadence across active vehicles</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="set-svckm">Service interval (km)</Label>
                <Input id="set-svckm" type="number" value={draft.serviceIntervalKm} onChange={(e) => setDraft({ ...draft, serviceIntervalKm: Number(e.target.value) })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="set-svcdays">Service interval (days)</Label>
                <Input id="set-svcdays" type="number" value={draft.serviceIntervalDays} onChange={(e) => setDraft({ ...draft, serviceIntervalDays: Number(e.target.value) })} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Appearance & Design System</CardTitle>
                <CardDescription>FleetX enforces a light-first enterprise visual language with Geist and Inter Tight typography.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-4 rounded-md bg-[#F8F9FB] px-4 py-3">
                <div>
                  <p className="font-heading text-[13px] font-medium text-[#17191C]">Theme mode</p>
                  <p className="text-[12px] text-[#737982]">Locked to Light Enterprise palette (#FFFFFF / #F8F9FB / #172B4D).</p>
                </div>
                <span className="text-[12px] font-heading font-medium text-[#172B4D]">Light Enterprise</span>
              </div>
              <div className="flex items-center justify-between gap-4 rounded-md bg-[#F8F9FB] px-4 py-3">
                <div>
                  <p className="font-heading text-[13px] font-medium text-[#17191C]">Compact table rows</p>
                  <p className="text-[12px] text-[#737982]">Reduce vertical padding in operational data grids.</p>
                </div>
                <Switch
                  checked={draft.compactTables}
                  onCheckedChange={(checked) => setDraft({ ...draft, compactTables: checked })}
                />
              </div>
              <div className="flex items-center justify-between gap-4 rounded-md bg-[#F8F9FB] px-4 py-3">
                <div>
                  <p className="font-heading text-[13px] font-medium text-[#17191C]">Typography pair</p>
                  <p className="text-[12px] text-[#737982]">Geist for headings &amp; metrics; Inter Tight for body &amp; tables.</p>
                </div>
                <span className="text-[12px] text-[#58606B]">Geist / Inter Tight</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="governance" className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle>Role-Based Access Control (Simulated Role)</CardTitle>
                  <Badge tone="neutral">Demo Access</Badge>
                </div>
                <CardDescription>
                  Preview simulated frontend permissions across all 9 enterprise roles. Frontend role switching does not enforce real backend security.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {(["Admin", ...ENTERPRISE_ROLES] as UserRole[]).map((role) => (
                <Button
                  key={role}
                  type="button"
                  size="sm"
                  variant={userRole === role ? "default" : "outline"}
                  onClick={() => {
                    setUserRole(role);
                    toast.success(`Switched active role to ${role}`);
                  }}
                >
                  {role}
                </Button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Approval Workflows ({approvals.length})</CardTitle>
                <CardDescription>Approve or reject pending dispatch and maintenance spend items</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {approvals.map((apr) => (
                <div key={apr.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#F8F9FB] px-3.5 py-2.5 text-[12.5px]">
                  <div>
                    <p className="font-heading font-medium text-[#17191C]">{apr.title}</p>
                    <p className="text-[11.5px] text-[#737982]">
                      {apr.kind} · {apr.requestedBy} {apr.amountInr ? `· ${formatINR(apr.amountInr)}` : ""}
                    </p>
                  </div>
                  {apr.status === "Pending" ? (
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => decideApproval(apr.id, "Rejected")}>Reject</Button>
                      <Button size="sm" onClick={() => decideApproval(apr.id, "Approved")}>Approve</Button>
                    </div>
                  ) : (
                    <StatusBadge status={apr.status === "Approved" ? "Completed" : "Cancelled"} />
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>System Audit Log ({auditLogs.length})</CardTitle>
                <CardDescription>Live chronological log of operator mutations in this session</CardDescription>
              </div>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12.5px] border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-y border-[#E9EBEF] text-[#737982] font-heading">
                    <th className="py-2 px-4 font-medium">Timestamp</th>
                    <th className="py-2 px-4 font-medium">Actor / Role</th>
                    <th className="py-2 px-4 font-medium">Module</th>
                    <th className="py-2 px-4 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.slice(0, 15).map((l) => (
                    <tr key={l.id} className="border-b border-[#F0F2F5] last:border-b-0">
                      <td className="py-2 px-4 text-[#737982] tabular-nums">{formatDateTime(l.timestampIso)}</td>
                      <td className="py-2 px-4 font-medium">{l.actor} ({l.role})</td>
                      <td className="py-2 px-4 text-[#58606B]">{l.module}</td>
                      <td className="py-2 px-4">{l.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="integrations" className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Webhook Center &amp; External API Integrations</CardTitle>
                <CardDescription>Integration-ready event endpoints (simulated delivery status until live backend connected)</CardDescription>
              </div>
              <Badge tone="navy">Integration Ready</Badge>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {webhooks.map((w) => (
                <div key={w.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E9EBEF] p-3.5">
                  <div className="min-w-0">
                    <p className="font-heading text-[13.5px] font-medium text-[#17191C]">{w.name}</p>
                    <p className="text-[12px] text-[#737982] truncate">{w.url}</p>
                    <p className="text-[11px] text-[#9AA0A8] mt-0.5 tabular-nums">
                      Events: {w.events.join(", ")} · Success {w.successRatePct}%
                    </p>
                  </div>
                  <Switch
                    checked={w.active}
                    onCheckedChange={() => {
                      toggleWebhook(w.id);
                      toast.info(`${w.name} ${w.active ? "paused" : "enabled"}`);
                    }}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset all demo data and settings?"
        description="Restores FleetX Demo Logistics (100 vehicles, 75 drivers, 500 shipments, 50 routes, 80 maintenance records), Chennai Express Logistics (25 vehicles, 80 shipments), Southern Cargo Solutions (40 vehicles, 120 shipments), and default settings."
        confirmLabel="Reset Demo Data"
        destructive
        onConfirm={() => {
          resetDemoData();
          toast.success("FleetX demo dataset restored");
        }}
      />
    </div>
  );
}
