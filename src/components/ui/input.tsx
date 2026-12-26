import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-md border border-[#E9EBEF] bg-white px-3 py-1.5 text-[13px] text-[#17191C] placeholder:text-[#9AA0A8] transition-colors focus-visible:outline-none focus-visible:border-[#172B4D] focus-visible:ring-2 focus-visible:ring-[#172B4D]/10 disabled:cursor-not-allowed disabled:bg-[#F8F9FB] disabled:opacity-60",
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
