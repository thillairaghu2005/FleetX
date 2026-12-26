"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function ErrorShake({
  triggerKey,
  children,
  className,
}: {
  triggerKey: string | number;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      key={triggerKey ? `shake-${triggerKey}` : "idle"}
      className={cn(Boolean(triggerKey) && "fx-shake", className)}
    >
      {children}
    </div>
  );
}
