"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { FX_EASE_ENTER } from "./motion-tokens";

export function TiltCard({
  children,
  className,
  maxTilt = 4,
  onClick,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  maxTilt?: number;
}) {
  const prefersReduced = useReducedMotion();
  const [tilt, setTilt] = React.useState({ rx: 0, ry: 0, active: false });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(1, rect.width);
    const y = (e.clientY - rect.top) / Math.max(1, rect.height);
    const ry = (x - 0.5) * 2 * maxTilt;
    const rx = -(y - 0.5) * 2 * maxTilt;
    setTilt({ rx, ry, active: true });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, active: false });
  };

  return (
    <div
      className="relative"
      style={{ perspective: "900px" }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={onClick}
      {...props}
    >
      <motion.div
        animate={{
          rotateX: prefersReduced ? 0 : tilt.rx,
          rotateY: prefersReduced ? 0 : tilt.ry,
          y: !prefersReduced && tilt.active ? -1.5 : 0,
        }}
        transition={{
          duration: tilt.active ? 0.14 : 0.34,
          ease: FX_EASE_ENTER,
        }}
        style={{ transformStyle: "preserve-3d" }}
        className={cn(
          "h-full transition-[box-shadow,border-color] duration-200",
          tilt.active && "shadow-[0_10px_24px_-12px_rgba(23,43,77,0.16)]",
          className
        )}
      >
        {children}
      </motion.div>
    </div>
  );
}
