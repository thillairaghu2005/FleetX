"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input, type InputProps } from "@/components/ui/input";
import { FX_EASE_ENTER } from "./motion-tokens";

interface ClearableInputProps extends Omit<InputProps, "onChange"> {
  value: string;
  onValueChange: (value: string) => void;
  clearLabel?: string;
}

export const ClearableInput = React.forwardRef<HTMLInputElement, ClearableInputProps>(
  ({ value, onValueChange, clearLabel = "Clear search", className, ...props }, ref) => {
    const innerRef = React.useRef<HTMLInputElement | null>(null);
    const [dissolving, setDissolving] = React.useState(false);

    React.useImperativeHandle(ref, () => innerRef.current as HTMLInputElement);

    const handleClear = () => {
      if (!value) return;
      setDissolving(true);
      onValueChange("");
      window.setTimeout(() => {
        setDissolving(false);
        innerRef.current?.focus();
      }, 140);
    };

    return (
      <div className="relative w-full">
        <Input
          ref={innerRef}
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          className={cn(
            "pr-8 transition-[opacity,filter] duration-150",
            dissolving && "opacity-45 blur-[1px]",
            className
          )}
          {...props}
        />
        <AnimatePresence>
          {value.length > 0 && (
            <motion.button
              type="button"
              aria-label={clearLabel}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.7 }}
              transition={{ duration: 0.14, ease: FX_EASE_ENTER }}
              onClick={handleClear}
              className="absolute right-2 top-1/2 -translate-y-1/2 flex size-4 items-center justify-center rounded-full bg-[#ECEFF3] text-[#58606B] hover:bg-[#DCE1E9] hover:text-[#17191C] transition-colors cursor-pointer"
            >
              <X className="size-2.5" strokeWidth={2.2} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    );
  }
);
ClearableInput.displayName = "ClearableInput";
