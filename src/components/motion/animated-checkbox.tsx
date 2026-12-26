"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { FX_EASE_ENTER } from "./motion-tokens";

export function AnimatedCheckbox({
  checked,
  indeterminate = false,
  onChange,
  disabled = false,
  ariaLabel,
  id,
  className,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  ariaLabel?: string;
  id?: string;
  className?: string;
}) {
  const active = checked || indeterminate;

  return (
    <label
      className={cn(
        "relative inline-flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors cursor-pointer",
        active
          ? "border-[#172B4D] bg-[#172B4D]"
          : "border-[#CBD2DC] bg-white hover:border-[#9AA4B2]",
        disabled && "opacity-50 cursor-not-allowed",
        "focus-within:ring-2 focus-within:ring-[#172B4D]/25 focus-within:ring-offset-1",
        className
      )}
    >
      <input
        id={id}
        type="checkbox"
        aria-label={ariaLabel}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="sr-only"
      />
      <svg
        width="10"
        height="10"
        viewBox="0 0 12 12"
        fill="none"
        aria-hidden="true"
      >
        {indeterminate ? (
          <motion.path
            d="M2.5 6h7"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.16, ease: FX_EASE_ENTER }}
          />
        ) : (
          <motion.path
            d="M2.2 6.2L4.9 8.9L9.8 3.3"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={{ duration: 0.18, ease: FX_EASE_ENTER }}
          />
        )}
      </svg>
    </label>
  );
}
