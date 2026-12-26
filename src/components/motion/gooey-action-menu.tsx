"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { FileText, Package, Plus, Truck, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { FX_EASE_ENTER, FX_SPRING_TACTILE } from "./motion-tokens";

interface QuickActionItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const DEFAULT_ACTIONS: QuickActionItem[] = [
  { label: "Add Shipment", href: "/shipments?new=1", icon: Package },
  { label: "Add Vehicle", href: "/vehicles?new=1", icon: Truck },
  { label: "Assign Driver", href: "/drivers", icon: Users },
  { label: "Create Report", href: "/reports", icon: FileText },
];

export function GooeyActionMenu({
  actions = DEFAULT_ACTIONS,
  className,
}: {
  actions?: QuickActionItem[];
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2 print:hidden",
        className
      )}
    >
      {/* Subtle gooey SVG filter definition for organic reveal */}
      <svg width="0" height="0" className="sr-only" aria-hidden="true">
        <defs>
          <filter id="fx-gooey-fab">
            <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="goo"
            />
            <feBlend in="SourceGraphic" in2="goo" />
          </filter>
        </defs>
      </svg>

      <AnimatePresence>
        {open && (
          <div
            role="menu"
            aria-label="Quick fleet actions"
            className="flex flex-col items-end gap-2 mb-1"
          >
            {actions.map((action, idx) => {
              const Icon = action.icon;
              return (
                <motion.button
                  key={action.label}
                  role="menuitem"
                  type="button"
                  initial={{ opacity: 0, y: 12, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{
                    opacity: 0,
                    y: 6,
                    scale: 0.94,
                    transition: { duration: 0.12, ease: FX_EASE_ENTER },
                  }}
                  transition={{
                    duration: 0.2,
                    delay: (actions.length - 1 - idx) * 0.035,
                    ease: FX_EASE_ENTER,
                  }}
                  onClick={() => {
                    setOpen(false);
                    router.push(action.href);
                  }}
                  className="fx-btn-press flex items-center gap-2 rounded-full border border-[#E9EBEF] bg-white px-3.5 py-2 text-[12.5px] font-heading font-medium text-[#17191C] shadow-[0_6px_18px_-6px_rgba(23,43,77,0.18)] hover:bg-[#F8F9FB] hover:border-[#D3D8E0] cursor-pointer whitespace-nowrap"
                >
                  <Icon className="size-3.5 text-[#172B4D]" strokeWidth={1.75} />
                  <span>{action.label}</span>
                </motion.button>
              );
            })}
          </div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        aria-label={open ? "Close quick actions menu" : "Open quick actions menu"}
        aria-expanded={open}
        aria-haspopup="menu"
        whileTap={{ scale: 0.94 }}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex size-11 items-center justify-center rounded-full bg-[#172B4D] text-white shadow-[0_8px_22px_-6px_rgba(23,43,77,0.42)] hover:bg-[#10203A] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#172B4D]/35 focus-visible:ring-offset-2"
        )}
      >
        <motion.span
          animate={{ rotate: open ? 45 : 0 }}
          transition={FX_SPRING_TACTILE}
          className="inline-flex items-center justify-center"
        >
          <Plus className="size-5" strokeWidth={1.9} />
        </motion.span>
      </motion.button>
    </div>
  );
}
