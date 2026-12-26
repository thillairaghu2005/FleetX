import * as React from "react";
import { cn } from "@/lib/utils";
import { TextReveal } from "@/components/motion/text-reveal";

export function PageHeader({
  title,
  description,
  actions,
  meta,
  className,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6",
        className
      )}
    >
      <div className="min-w-0">
        {meta && (
          <div className="mb-1 text-[12px] text-[#737982]">{meta}</div>
        )}
        <TextReveal
          text={title}
          as="h1"
          className="font-heading text-[22px] font-semibold tracking-[-0.02em] text-[#17191C] leading-tight"
        />
        {description && (
          <p className="mt-1 text-[13px] text-[#737982] max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}
