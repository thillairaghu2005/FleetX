"use client";

import * as React from "react";
import Link from "next/link";
import { Check, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { useFleetStore } from "@/stores/fleet-store";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { MetricTile } from "@/components/layout/metric-tile";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function NotificationsPage() {
  const notifications = useFleetStore((s) => s.notifications);
  const acknowledgeNotification = useFleetStore((s) => s.acknowledgeNotification);
  const resolveNotification = useFleetStore((s) => s.resolveNotification);
  const markAllNotificationsRead = useFleetStore((s) => s.markAllNotificationsRead);

  const [categoryFilter, setCategoryFilter] = React.useState("all");

  const filtered = React.useMemo(
    () =>
      notifications.filter((n) =>
        categoryFilter === "all" ? true : n.category === categoryFilter
      ),
    [notifications, categoryFilter]
  );

  return (
    <div className="flex flex-col gap-5 max-w-[1280px]">
      <PageHeader
        title="Notification & Alert Center"
        description="Centralized operational alerts across shipment delays, vehicle breakdowns, fuel thresholds, overdue maintenance, and compliance."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              markAllNotificationsRead();
              toast.success("All alerts marked as read");
            }}
          >
            <CheckCheck className="size-3.5" strokeWidth={1.75} />
            Mark all read
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Total Alerts" value={notifications.length} />
        <MetricTile label="Unread" value={notifications.filter((n) => !n.read).length} />
        <MetricTile label="Acknowledged" value={notifications.filter((n) => n.acknowledged).length} />
        <MetricTile label="Resolved" value={notifications.filter((n) => n.resolved).length} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(["all", "shipment", "maintenance", "fuel", "vehicle", "system"] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-md border px-3 py-1.5 text-[12px] font-heading capitalize cursor-pointer ${
              categoryFilter === cat
                ? "border-[#172B4D] bg-[#172B4D] text-white"
                : "border-[#E9EBEF] bg-white text-[#58606B] hover:bg-[#F4F5F7]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <Card className="overflow-hidden divide-y divide-[#F0F2F5]">
        {filtered.map((n) => (
          <div
            key={n.id}
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 ${
              !n.read ? "bg-[#F4F7FB]" : "bg-white"
            }`}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={n.severity ?? "Medium"} />
                <span className="text-[11.5px] capitalize text-[#646E7D] font-heading">
                  {n.category}
                </span>
                <span className="text-[11px] text-[#9AA0A8] tabular-nums">
                  {formatDateTime(n.timestampIso)}
                </span>
              </div>
              <Link
                href={n.href}
                className="mt-1 block font-heading text-[13.5px] font-medium text-[#172B4D] hover:underline"
              >
                {n.title}
              </Link>
              <p className="text-[12.5px] text-[#58606B]">{n.description}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!n.acknowledged && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    acknowledgeNotification(n.id);
                    toast.info("Alert acknowledged");
                  }}
                >
                  Acknowledge
                </Button>
              )}
              {!n.resolved ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    resolveNotification(n.id);
                    toast.success("Alert resolved");
                  }}
                >
                  <Check className="size-3.5" strokeWidth={1.75} />
                  Resolve
                </Button>
              ) : (
                <StatusBadge status="Completed" />
              )}
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
