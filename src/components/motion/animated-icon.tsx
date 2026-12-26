"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { FX_DUR, FX_EASE_ENTER } from "./motion-tokens";

export function AnimatedIcon({
  iconKey,
  children,
  className,
}: {
  iconKey: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-flex items-center justify-center shrink-0", className)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={iconKey}
          initial={{ opacity: 0, scale: 0.65, rotate: -18 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          exit={{ opacity: 0, scale: 0.65, rotate: 18 }}
          transition={{ duration: FX_DUR.icon, ease: FX_EASE_ENTER }}
          className="inline-flex items-center justify-center"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
