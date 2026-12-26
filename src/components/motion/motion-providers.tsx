"use client";

import * as React from "react";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  XCircle,
} from "lucide-react";

export function MotionProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster
        position="bottom-right"
        closeButton
        duration={4000}
        icons={{
          success: <CheckCircle2 className="size-4 text-[#1D5C43]" strokeWidth={1.75} />,
          error: <XCircle className="size-4 text-[#8F2424]" strokeWidth={1.75} />,
          warning: <AlertTriangle className="size-4 text-[#85520A]" strokeWidth={1.75} />,
          info: <Info className="size-4 text-[#172B4D]" strokeWidth={1.75} />,
        }}
        toastOptions={{
          style: {
            background: "#FFFFFF",
            border: "1px solid #E9EBEF",
            color: "#17191C",
            fontFamily: "var(--font-inter-tight), sans-serif",
            fontSize: "13px",
            boxShadow: "0 6px 20px rgba(23, 25, 28, 0.08)",
            borderRadius: "8px",
          },
        }}
      />
    </MotionConfig>
  );
}
