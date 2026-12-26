"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function LearnMoreLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={cn("fx-learn-more text-[12px] font-medium whitespace-nowrap", className)}>
      <span>{children}</span>
      <ArrowRight className="fx-learn-arrow size-3.5 shrink-0" strokeWidth={1.75} />
    </Link>
  );
}
