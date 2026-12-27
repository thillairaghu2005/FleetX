import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-md border border-[#E6EAF0] bg-white px-3 py-1.5 text-[13px] font-normal text-[#17191C] placeholder:text-[#8F98A6] transition-colors hover:border-[#CBD2DC] focus-visible:outline-none focus-visible:border-[#172B4D] focus-visible:ring-2 focus-visible:ring-[#172B4D]/15 disabled:cursor-not-allowed disabled:bg-[#F4F6F9] disabled:opacity-60",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
