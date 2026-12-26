"use client";

import * as React from "react";
import { RefreshCw } from "lucide-react";
import { useFleetStore } from "@/stores/fleet-store";
import { useDriverPwaStore } from "@/stores/driver-pwa-store";
import { getClientEnv, isDemoMode } from "@/lib/env";
import { auditDatasetIntegrity } from "@/lib/validation/integrity";
import { AUTHORIZATION_BOUNDARY_NOTE } from "@/lib/auth/permissions";
import { fleetRealtimeClient } from "@/services/realtime/realtime-client";
import type { RealtimeEvent } from "@/services/realtime/event-types";
import { formatDateTime } from "@/lib/format";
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

export default function SystemHealthPage() {
  const state = useFleetStore();
  const driverQueue = useDriverPwaStore((s) => s.queue);
  const env = getClientEnv();
  const demoMode = isDemoMode();

  const [rtStatus, setRtStatus] = React.useState(() => fleetRealtimeClient.getStatus());
  const [recentEvents, setRecentEvents] = React.useState<RealtimeEvent[]>([]);
  const [refreshTick, setRefreshTick] = React.useState(0);

  React.useEffect(() => {
    fleetRealtimeClient.start();
    const unsub = fleetRealtimeClient.bus.subscribe("*", () => {
      setRecentEvents(fleetRealtimeClient.bus.getRecentEvents().slice(0, 8));
      setRtStatus(fleetRealtimeClient.getStatus());
    });
    const raf = requestAnimationFrame(() => {
      setRtStatus(fleetRealtimeClient.getStatus());
      setRecentEvents(fleetRealtimeClient.bus.getRecentEvents().slice(0, 8));
    });
    return () => {
      cancelAnimationFrame(raf);
      unsub();
      fleetRealtimeClient.stop();
    };
  }, []);

  const integrity = React.useMemo(
    () =>
      auditDatasetIntegrity({
        routes: state.routes,
        drivers: state.drivers,
        vehicles: state.vehicles,
        shipments: state.shipments,
        maintenance: state.maintenance,
        fuel: state.fuel,
        notifications: state.notifications,
        trackingEvents: state.trackingEvents,
        dispatches: state.dispatches,
        proofsOfDelivery: state.proofsOfDelivery,
        geofenceZones: state.geofenceZones,
        geofenceEvents: state.geofenceEvents,
        incidents: state.incidents,
        fuelAnomalies: state.fuelAnomalies,
        fastagTransactions: state.fastagTransactions,
        warehouses: state.warehouses,
        complianceDocs: state.complianceDocs,
        vendors: state.vendors,
        complaints: state.complaints,
        approvals: state.approvals,
        auditLogs: state.auditLogs,
        webhooks: state.webhooks,
        historicalTrips: state.historicalTrips,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [refreshTick, state.vehicles.length, state.shipments.length, state.maintenance.length]
  );

  const pendingSync = driverQueue.filter((q) => q.status === "queued" || q.status === "failed").length;

  return (
    <div className="flex flex-col gap-5 max-w-[1440px]">
      <PageHeader
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={demoMode ? "navy" : "success"}>
              {demoMode ? "Demo Mode (Local Store)" : "Live API Provider"}
            </Badge>
            <Badge tone="neutral">
              Realtime: {rtStatus.provider} ({rtStatus.state})
            </Badge>
          </div>
        }
        title="System Health & Integration Readiness"
        description="Inspect referential data integrity, validated environment configuration, real-time event stream status, and Driver PWA sync state."
        actions={
          <Button size="sm" variant="outline" onClick={() => setRefreshTick((n) => n + 1)}>
            <RefreshCw className="size-3.5" strokeWidth={1.75} />
            Re-run integrity audit
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile
          label="Data Integrity"
          value={integrity.healthy ? "Healthy" : "Attention"}
          subtext={`${integrity.errorCount} errors · ${integrity.warningCount} warnings`}
        />
        <MetricTile
          label="Base Fleet Dataset"
          value={`${integrity.counts.vehicles} / ${integrity.counts.shipments}`}
          subtext={`${integrity.counts.drivers} drivers · ${integrity.counts.routes} routes`}
        />
        <MetricTile
          label="Realtime Transport"
          value={rtStatus.isSimulated ? "Simulated" : rtStatus.state}
          subtext={rtStatus.provider}
        />
        <MetricTile
          label="Driver Offline Queue"
          value={`${pendingSync} pending`}
          subtext={`${driverQueue.length} total mutations`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Environment &amp; Provider Boundary</CardTitle>
              <CardDescription>Validated runtime configuration from src/lib/env.ts</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5 text-[12.5px]">
            <div className="flex justify-between rounded bg-[#F8F9FB] px-3 py-2">
              <span className="text-[#737982]">App Environment</span>
              <span className="font-heading font-medium">{env.NEXT_PUBLIC_APP_ENV}</span>
            </div>
            <div className="flex justify-between rounded bg-[#F8F9FB] px-3 py-2">
              <span className="text-[#737982]">Data Provider</span>
              <span className="font-heading font-medium">{demoMode ? "Demo Store (no live DB)" : env.NEXT_PUBLIC_API_BASE_URL}</span>
            </div>
            <div className="flex justify-between rounded bg-[#F8F9FB] px-3 py-2">
              <span className="text-[#737982]">Event Provider</span>
              <span className="font-heading font-medium">{env.NEXT_PUBLIC_REALTIME_PROVIDER}</span>
            </div>
            <div className="rounded border border-[#E9EBEF] bg-white px-3 py-2.5 text-[12px] text-[#58606B]">
              <strong>Security Boundary:</strong> {AUTHORIZATION_BOUNDARY_NOTE}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Referential Integrity Findings ({integrity.findings.length})</CardTitle>
              <CardDescription>Last checked: {formatDateTime(integrity.checkedAtIso)}</CardDescription>
            </div>
          </CardHeader>
          <CardContent tabIndex={0} aria-label="Integrity findings list" className="max-h-[240px] overflow-y-auto flex flex-col gap-2 text-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#172B4D]/25">
            {integrity.findings.length === 0 ? (
              <p className="rounded bg-[#F0F7F4] border border-[#D4E8DF] px-3 py-2.5 text-[#1D5C43]">
                All primary keys, foreign keys, and numeric constraints passed without errors or warnings.
              </p>
            ) : (
              integrity.findings.slice(0, 12).map((f, i) => (
                <div key={i} className="flex items-center justify-between rounded bg-[#F8F9FB] px-3 py-2">
                  <div>
                    <span className="font-heading font-medium text-[#17191C]">{f.entity} {f.recordId}</span>
                    <p className="text-[#58606B]">{f.message}</p>
                  </div>
                  <StatusBadge status={f.severity === "error" ? "Delayed" : "Idle"} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Validated Real-Time Event Log (Simulated Stream)</CardTitle>
            <CardDescription>Schema-validated &amp; deduplicated events passing through RealtimeEventBus</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-[12px]">
          {recentEvents.length === 0 ? (
            <p className="text-[#737982]">Waiting for next simulated event tick (emits every 3 seconds when simulation is running)...</p>
          ) : (
            recentEvents.map((ev) => (
              <div key={ev.eventId} className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#F8F9FB] px-3 py-2">
                <div>
                  <span className="font-heading font-medium text-[#172B4D]">{ev.eventType}</span>
                  <span className="ml-2 text-[#58606B]">{ev.entityId}</span>
                </div>
                <span className="text-[#737982] tabular-nums">{formatDateTime(ev.timestamp)}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
