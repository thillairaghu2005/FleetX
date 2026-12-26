"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { FX_DUR, FX_EASE_ENTER } from "./motion-tokens";

export function SuccessCheck({
  size = 16,
  className,
  color = "#1D5C43",
}: {
  size?: number;
  className?: string;
  color?: string;
}) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, ease: FX_EASE_ENTER }}
    >
      <motion.circle
        cx="12"
        cy="12"
        r="9.5"
        stroke={color}
        strokeWidth="1.75"
        initial={{ pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.34, ease: FX_EASE_ENTER }}
      />
      <motion.path
        d="M8.5 12.2l2.3 2.3 4.8-5.1"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: FX_DUR.success * 0.65, delay: 0.14, ease: FX_EASE_ENTER }}
      />
    </motion.svg>
  );
}
