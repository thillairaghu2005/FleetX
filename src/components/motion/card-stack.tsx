"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function CardStackItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "group relative transition-[transform,box-shadow,background-color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:shadow-[0_8px_18px_-12px_rgba(23,43,77,0.22)] hover:z-10",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1.5 -bottom-1 h-2 rounded-b-md border border-t-0 border-[#E9EBEF] bg-[#F4F5F7] opacity-0 transition-opacity duration-200 group-hover:opacity-100 -z-10"
      />
      {children}
    </div>
  );
}
