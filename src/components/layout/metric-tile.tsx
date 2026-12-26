import { cn } from "@/lib/utils";
import { AnimatedMetric } from "@/components/motion/animated-metric";
import { TiltCard } from "@/components/motion/tilt-card";

export function MetricTile({
  label,
  value,
  subtext,
  className,
  disableTilt = false,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  className?: string;
  disableTilt?: boolean;
}) {
  const card = (
    <div
      className={cn(
        "h-full rounded-lg border border-[#E9EBEF] bg-white px-4 py-3.5 transition-colors hover:border-[#D7DDE6]",
        className
      )}
    >
      <p className="text-[12px] text-[#737982] leading-snug">{label}</p>
      <p className="mt-1.5 font-heading text-[22px] font-semibold tracking-[-0.025em] text-[#17191C] tabular-nums leading-none">
        <AnimatedMetric value={value} />
      </p>
      {subtext && (
        <p className="mt-1.5 text-[11.5px] text-[#9AA0A8] leading-snug">
          {subtext}
        </p>
      )}
    </div>
  );

  if (disableTilt) return card;
  return <TiltCard maxTilt={3.5}>{card}</TiltCard>;
}
