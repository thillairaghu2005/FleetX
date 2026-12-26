"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { FX_EASE_ENTER } from "./motion-tokens";

export interface AvatarGroupMember {
  id: string;
  name: string;
  role: string;
  initials: string;
}

const AVATAR_TONES = [
  "bg-[#172B4D] text-white",
  "bg-[#334E75] text-white",
  "bg-[#4E6482] text-white",
  "bg-[#64748B] text-white",
  "bg-[#EEF2F7] text-[#172B4D]",
];

export function AvatarGroup({
  members,
  maxVisible = 4,
  size = "sm",
  className,
}: {
  members: AvatarGroupMember[];
  maxVisible?: number;
  size?: "sm" | "md";
  className?: string;
}) {
  const [groupHovered, setGroupHovered] = React.useState(false);
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  const visible = members.slice(0, maxVisible);
  const extraCount = Math.max(0, members.length - maxVisible);
  const sizeClass = size === "md" ? "size-8 text-[11px]" : "size-7 text-[10px]";

  return (
    <div
      className={cn("inline-flex items-center", className)}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setGroupHovered(true);
      }}
      onPointerLeave={() => {
        setGroupHovered(false);
        setHoveredIdx(null);
      }}
    >
      <div className="flex items-center">
        {visible.map((m, idx) => {
          const isHovered = hoveredIdx === idx;
          const overlap = idx === 0 ? 0 : groupHovered ? -3 : -9;
          return (
            <motion.div
              key={m.id}
              className="relative"
              animate={{
                marginLeft: overlap,
                y: isHovered ? -4 : 0,
                scale: isHovered ? 1.08 : 1,
                zIndex: isHovered ? 20 : visible.length - idx,
              }}
              transition={{ duration: 0.22, ease: FX_EASE_ENTER }}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") setHoveredIdx(idx);
              }}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
              tabIndex={0}
              aria-label={`${m.name}, ${m.role}`}
            >
              <span
                className={cn(
                  "flex items-center justify-center rounded-full ring-2 ring-white font-heading font-medium select-none cursor-default",
                  sizeClass,
                  AVATAR_TONES[idx % AVATAR_TONES.length]
                )}
              >
                {m.initials}
              </span>

              <AnimatePresence>
                {isHovered && (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 3, scale: 0.96 }}
                    transition={{ duration: 0.14, ease: FX_EASE_ENTER }}
                    role="tooltip"
                    className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 rounded-md border border-[#E9EBEF] bg-white px-2.5 py-1.5 shadow-[0_6px_18px_-6px_rgba(23,25,28,0.16)] whitespace-nowrap z-30"
                  >
                    <p className="font-heading text-[11.5px] font-semibold text-[#17191C] leading-tight">
                      {m.name}
                    </p>
                    <p className="text-[10.5px] text-[#737982] leading-tight mt-0.5">
                      {m.role}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}

        {extraCount > 0 && (
          <motion.span
            animate={{ marginLeft: groupHovered ? 3 : -8 }}
            transition={{ duration: 0.22, ease: FX_EASE_ENTER }}
            title={`${extraCount} more members`}
            className={cn(
              "relative z-0 flex items-center justify-center rounded-full bg-[#F4F5F7] text-[#58606B] ring-2 ring-white font-heading font-medium tabular-nums select-none",
              sizeClass
            )}
          >
            +{extraCount}
          </motion.span>
        )}
      </div>
    </div>
  );
}
