"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { FX_DUR, FX_EASE_ENTER } from "./motion-tokens";

export function TextReveal({
  text,
  className,
  as: Tag = "h1",
}: {
  text: string;
  className?: string;
  as?: "h1" | "h2" | "h3" | "p";
}) {
  return (
    <span className="inline-block overflow-hidden align-bottom">
      <motion.span
        initial={{ y: "36%", opacity: 0.15 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: FX_DUR.reveal, ease: FX_EASE_ENTER }}
        className="inline-block"
      >
        <Tag className={cn(className)}>{text}</Tag>
      </motion.span>
    </span>
  );
}
