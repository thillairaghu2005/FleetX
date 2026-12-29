"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { FX_EASE_ENTER } from "./motion-tokens";

export function AnimatedDropdownPanel({
  open,
  align = "right",
  className,
  children,
}: {
  open: boolean;
  align?: "left" | "right";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -5, scale: 0.97 }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            transition: { duration: 0.25, ease: FX_EASE_ENTER },
          }}
          exit={{
            opacity: 0,
            y: -4,
            scale: 0.99,
            transition: { duration: 0.15, ease: FX_EASE_ENTER },
          }}
          style={{ transformOrigin: align === "right" ? "top right" : "top left" }}
          className={cn(
            "absolute mt-1.5 rounded-md border border-[#E9EBEF] bg-white shadow-[0_10px_28px_-10px_rgba(23,25,28,0.18)] z-40",
            align === "right" ? "right-0" : "left-0",
            className
          )}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
