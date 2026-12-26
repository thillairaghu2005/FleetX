"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { FX_EASE_ENTER } from "./motion-tokens";

export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("fx-organic-shimmer rounded-md", className)}
    />
  );
}

export function SkeletonMetricGrid({ count = 5 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3" aria-busy="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-lg border border-[#E9EBEF] bg-white px-4 py-3.5 flex flex-col gap-2"
        >
          <SkeletonBlock className="h-3 w-24" />
          <SkeletonBlock className="h-6 w-16" />
          <SkeletonBlock className="h-2.5 w-28" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTableRows({ rows = 6 }: { rows?: number }) {
  return (
    <div className="rounded-lg border border-[#E9EBEF] bg-white p-4 flex flex-col gap-3" aria-busy="true">
      <div className="flex items-center justify-between gap-3">
        <SkeletonBlock className="h-8 w-56" />
        <SkeletonBlock className="h-8 w-32" />
      </div>
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="grid grid-cols-5 gap-4 py-2 border-t border-[#F0F2F5]">
          <SkeletonBlock className="h-3.5 w-full" />
          <SkeletonBlock className="h-3.5 w-4/5" />
          <SkeletonBlock className="h-3.5 w-3/4" />
          <SkeletonBlock className="h-3.5 w-2/3" />
          <SkeletonBlock className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonReveal({
  loadingDurationMs = 260,
  skeleton,
  children,
}: {
  loadingDurationMs?: number;
  skeleton: React.ReactNode;
  children: React.ReactNode;
}) {
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), loadingDurationMs);
    return () => window.clearTimeout(timer);
  }, [loadingDurationMs]);

  if (!ready) return <>{skeleton}</>;

  return (
    <motion.div
      initial={{ opacity: 0.25, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: FX_EASE_ENTER }}
    >
      {children}
    </motion.div>
  );
}
