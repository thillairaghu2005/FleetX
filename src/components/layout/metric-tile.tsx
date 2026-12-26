import { cn } from "@/lib/utils";

export function MetricTile({
  label,
  value,
  subtext,
  className,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-[#E9EBEF] bg-white px-4 py-3.5",
        className
      )}
    >
      <p className="text-[12px] text-[#737982] leading-snug">{label}</p>
      <p className="mt-1.5 font-heading text-[22px] font-semibold tracking-[-0.025em] text-[#17191C] tabular-nums leading-none">
        {value}
      </p>
      {subtext && (
        <p className="mt-1.5 text-[11.5px] text-[#9AA0A8] leading-snug">
          {subtext}
        </p>
      )}
    </div>
  );
}
