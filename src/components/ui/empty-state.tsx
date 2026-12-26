import type { LucideIcon } from "lucide-react";
import { Button } from "./button";

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#DCE0E6] bg-[#F8F9FB] px-6 py-12 text-center">
      <Icon className="size-6 text-[#737982] mb-3" strokeWidth={1.5} />
      <p className="font-heading text-[14px] font-medium text-[#17191C]">
        {title}
      </p>
      <p className="mt-1 max-w-sm text-[12.5px] text-[#737982]">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
