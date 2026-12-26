import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeTone =
  | "neutral"
  | "navy"
  | "success"
  | "warning"
  | "danger"
  | "muted";

const toneStyles: Record<BadgeTone, string> = {
  neutral: "bg-[#F4F5F7] text-[#3A4049] border-[#E5E8EC]",
  navy: "bg-[#EEF2F7] text-[#172B4D] border-[#D7E0EC]",
  success: "bg-[#F0F7F4] text-[#1D5C43] border-[#D4E8DF]",
  warning: "bg-[#FAF5EB] text-[#85520A] border-[#EDE0C6]",
  danger: "bg-[#FBF2F2] text-[#8F2424] border-[#EDD5D5]",
  muted: "bg-[#F8F9FB] text-[#737982] border-[#E9EBEF]",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({
  className,
  tone = "neutral",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded border px-2 py-0.5 text-[11.5px] font-medium leading-4 tracking-[0.005em]",
        toneStyles[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

const STATUS_TONE_MAP: Record<string, BadgeTone> = {
  // Vehicle / Driver / Route
  "In Transit": "navy",
  "On Duty": "navy",
  Active: "navy",
  Available: "success",
  Completed: "success",
  Delivered: "success",
  Idle: "warning",
  "Out for Delivery": "navy",
  "Picked Up": "navy",
  Confirmed: "neutral",
  Pending: "muted",
  Scheduled: "neutral",
  Maintenance: "warning",
  "In Progress": "warning",
  Delayed: "danger",
  Overdue: "danger",
  Cancelled: "muted",
  Offline: "muted",
  "Off Duty": "muted",
  "On Leave": "muted",
  // Priorities
  Low: "muted",
  Medium: "neutral",
  High: "warning",
  Critical: "danger",
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const tone = STATUS_TONE_MAP[status] ?? "neutral";
  return (
    <Badge tone={tone} className={className}>
      {status}
    </Badge>
  );
}
