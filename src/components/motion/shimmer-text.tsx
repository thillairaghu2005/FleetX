"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function ShimmerText({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("fx-text-shimmer font-heading font-medium", className)}>
      {children}
    </span>
  );
}
