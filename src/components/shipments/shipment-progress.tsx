"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Check, XCircle } from "lucide-react";
import type { ShipmentStatus } from "@/types/fleet";
import { cn } from "@/lib/utils";
import { FX_EASE_ENTER } from "@/components/motion/motion-tokens";

const LIFECYCLE_STEPS: ShipmentStatus[] = [
  "Pending",
  "Confirmed",
  "Picked Up",
  "In Transit",
  "Out for Delivery",
  "Delivered",
];

export function ShipmentProgress({
  status,
  className,
}: {
  status: ShipmentStatus;
  className?: string;
}) {
  const isCancelled = status === "Cancelled";
  const isDelayed = status === "Delayed";
  const effectiveIndex = isDelayed
    ? 3
    : LIFECYCLE_STEPS.indexOf(status);
  const completedIndex = effectiveIndex >= 0 ? effectiveIndex : 0;
  const pct = isCancelled
    ? 0
    : Math.round(((completedIndex + 1) / LIFECYCLE_STEPS.length) * 100);

  return (
    <section
      aria-label={`Shipment progress: ${status}, ${pct} percent`}
      className={cn(
        "rounded-lg border border-[#E6EAF0] bg-white px-5 py-4 shadow-[var(--fx-shadow-xs)]",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <p className="font-heading text-[13px] font-semibold text-[#17191C]">
            Fulfillment progress
          </p>
          <p className="text-[12px] text-[#646E7D] mt-0.5">
            {isCancelled
              ? "Order cancelled before delivery completion."
              : isDelayed
              ? "Shipment flagged delayed along active corridor."
              : status === "Delivered"
              ? "Consignment delivered and completed."
              : `Stage ${completedIndex + 1} of ${LIFECYCLE_STEPS.length}: ${status}`}
          </p>
        </div>
        <span
          className={cn(
            "font-heading text-[13px] font-semibold tabular-nums",
            isCancelled
              ? "text-[#8F2424]"
              : isDelayed
              ? "text-[#85520A]"
              : "text-[#172B4D]"
          )}
        >
          {isCancelled ? (
            <span className="inline-flex items-center gap-1">
              <XCircle className="size-3.5" strokeWidth={1.75} />
              Cancelled
            </span>
          ) : isDelayed ? (
            <span className="inline-flex items-center gap-1">
              <AlertTriangle className="size-3.5" strokeWidth={1.75} />
              Delayed
            </span>
          ) : (
            `${pct}% complete`
          )}
        </span>
      </div>

      <div className="relative">
        {/* Track */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute left-3 right-3 top-3 h-0.5 bg-[#E6EAF0]"
        />
        {!isCancelled && (
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: completedIndex / (LIFECYCLE_STEPS.length - 1) }}
            transition={{ duration: 0.48, ease: FX_EASE_ENTER }}
            style={{ transformOrigin: "left center" }}
            className={cn(
              "hidden sm:block absolute left-3 right-3 top-3 h-0.5",
              isDelayed ? "bg-[#85520A]" : "bg-[#172B4D]"
            )}
          />
        )}

        <ol className="relative grid grid-cols-2 sm:grid-cols-6 gap-y-3 gap-x-2">
          {LIFECYCLE_STEPS.map((step, idx) => {
            const done = !isCancelled && idx < completedIndex;
            const current = !isCancelled && idx === completedIndex;
            return (
              <li key={step} className="flex sm:flex-col items-center sm:items-center gap-2 sm:gap-1.5">
                <span
                  className={cn(
                    "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-heading font-semibold transition-colors",
                    done && "border-[#172B4D] bg-[#172B4D] text-white",
                    current && !isDelayed && "border-[#172B4D] bg-white text-[#172B4D] ring-4 ring-[#EEF2F7]",
                    current && isDelayed && "border-[#85520A] bg-[#FAF5EB] text-[#85520A] ring-4 ring-[#FAF5EB]",
                    !done && !current && "border-[#CBD2DC] bg-white text-[#8F98A6]"
                  )}
                >
                  {done ? (
                    <Check className="size-3.5" strokeWidth={2.2} />
                  ) : (
                    idx + 1
                  )}
                </span>
                <span
                  className={cn(
                    "text-[11.5px] sm:text-center leading-tight",
                    current || done
                      ? "font-heading font-medium text-[#17191C]"
                      : "text-[#8F98A6]"
                  )}
                >
                  {step}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
