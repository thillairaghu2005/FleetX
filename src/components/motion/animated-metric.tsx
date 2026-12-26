"use client";

import * as React from "react";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";
import { FX_DUR, FX_EASE_ENTER } from "./motion-tokens";

function parseFormattedMetric(value: string | number): {
  prefix: string;
  num: number;
  decimals: number;
  suffix: string;
  useGrouping: boolean;
  isAnimatable: boolean;
} {
  if (typeof value === "number" && Number.isFinite(value)) {
    const decimals = Number.isInteger(value) ? 0 : (value.toString().split(".")[1]?.length ?? 1);
    return {
      prefix: "",
      num: value,
      decimals: Math.min(2, decimals),
      suffix: "",
      useGrouping: true,
      isAnimatable: true,
    };
  }
  const str = String(value).trim();
  const match = str.match(/^([^\d\-+]*)([\-+]?[\d,]+(?:\.\d+)?)(.*)$/);
  if (!match) {
    return { prefix: "", num: 0, decimals: 0, suffix: "", useGrouping: false, isAnimatable: false };
  }
  const [, prefix, rawNum, suffix] = match;
  const numeric = Number(rawNum.replace(/,/g, ""));
  if (!Number.isFinite(numeric)) {
    return { prefix: "", num: 0, decimals: 0, suffix: "", useGrouping: false, isAnimatable: false };
  }
  const decimals = rawNum.includes(".") ? (rawNum.split(".")[1]?.length ?? 0) : 0;
  return {
    prefix,
    num: numeric,
    decimals: Math.min(2, decimals),
    suffix,
    useGrouping: rawNum.includes(",") || Math.abs(numeric) >= 1000,
    isAnimatable: true,
  };
}

function formatMetric(
  n: number,
  prefix: string,
  decimals: number,
  suffix: string,
  useGrouping: boolean
): string {
  const formatted = useGrouping
    ? n.toLocaleString("en-IN", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    : n.toFixed(decimals);
  return `${prefix}${formatted}${suffix}`;
}

export function AnimatedMetric({
  value,
  durationMs = FX_DUR.number * 1000,
}: {
  value: string | number;
  durationMs?: number;
}) {
  const prefersReduced = useReducedMotion();
  const parsed = React.useMemo(() => parseFormattedMetric(value), [value]);
  const spanRef = React.useRef<HTMLSpanElement | null>(null);
  const mv = useMotionValue(0);

  React.useEffect(() => {
    const node = spanRef.current;
    if (!node || !parsed.isAnimatable) return;

    if (prefersReduced) {
      mv.set(parsed.num);
      node.textContent = formatMetric(
        parsed.num,
        parsed.prefix,
        parsed.decimals,
        parsed.suffix,
        parsed.useGrouping
      );
      return;
    }

    const controls = animate(mv, parsed.num, {
      duration: durationMs / 1000,
      ease: FX_EASE_ENTER,
      onUpdate: (latest) => {
        if (spanRef.current) {
          spanRef.current.textContent = formatMetric(
            latest,
            parsed.prefix,
            parsed.decimals,
            parsed.suffix,
            parsed.useGrouping
          );
        }
      },
      onComplete: () => {
        if (spanRef.current) {
          spanRef.current.textContent = formatMetric(
            parsed.num,
            parsed.prefix,
            parsed.decimals,
            parsed.suffix,
            parsed.useGrouping
          );
        }
      },
    });

    return () => controls.stop();
  }, [parsed.num, parsed.prefix, parsed.decimals, parsed.suffix, parsed.useGrouping, parsed.isAnimatable, durationMs, prefersReduced, mv]);

  if (!parsed.isAnimatable) {
    return <span>{String(value)}</span>;
  }

  return (
    <span className="tabular-nums">
      <span className="sr-only">{String(value)}</span>
      <span ref={spanRef} aria-hidden="true">
        {String(value)}
      </span>
    </span>
  );
}
