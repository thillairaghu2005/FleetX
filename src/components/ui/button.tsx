import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "fx-btn-press inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-[13px] font-medium font-heading transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#172B4D]/25 disabled:pointer-events-none disabled:opacity-50 cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[#172B4D] text-white hover:bg-[#10203A]",
        secondary:
          "bg-[#F8F9FB] text-[#17191C] border border-[#E9EBEF] hover:bg-[#EEF1F5]",
        outline:
          "border border-[#E9EBEF] bg-white text-[#17191C] hover:bg-[#F8F9FB]",
        ghost:
          "text-[#737982] hover:bg-[#F2F4F7] hover:text-[#17191C]",
        destructive:
          "bg-[#991B1B] text-white hover:bg-[#7F1D1D]",
        "destructive-outline":
          "border border-[#E9EBEF] bg-white text-[#991B1B] hover:bg-[#FEF2F2]",
      },
      size: {
        default: "h-9 px-3.5",
        sm: "h-8 px-3 text-[12px]",
        lg: "h-10 px-5 text-[14px]",
        icon: "size-9",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
