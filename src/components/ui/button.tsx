import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[8px] text-sm font-medium transition-[background-color,border-color,color,transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] dark:focus-visible:ring-[#2dd4bf] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fafafa] dark:focus-visible:ring-offset-[#141415] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-[#171717] text-[#fafafa] hover:bg-[#262626] dark:bg-[#ededed] dark:text-[#141415] dark:hover:bg-white dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]",
        accent:
          "bg-[#0f766e] text-white hover:bg-[#115e59] dark:bg-[#2dd4bf] dark:text-[#042f2e] dark:hover:bg-[#5eead4]",
        glow:
          "bg-[#0f766e] text-white hover:bg-[#115e59] dark:bg-[#2dd4bf] dark:text-[#042f2e] dark:hover:bg-[#5eead4]",
        secondary:
          "bg-[#f4f4f5] text-[#171717] border border-black/[0.08] hover:bg-[#e4e4e7] dark:bg-[#232325] dark:text-[#ededed] dark:border-white/[0.08] dark:hover:bg-[#2c2c2f]",
        outline:
          "border border-black/[0.10] bg-transparent text-[#171717] hover:bg-[#f4f4f5] dark:border-white/[0.10] dark:text-[#ededed] dark:hover:bg-[#232325]",
        ghost:
          "text-[#525252] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#a1a1a6] dark:hover:bg-[#232325] dark:hover:text-[#ededed]",
        destructive:
          "bg-[#dc2626] text-white hover:bg-[#b91c1c] dark:bg-[#e5484d] dark:text-white dark:hover:bg-[#dc2626]",
        link: "text-[#0f766e] dark:text-[#2dd4bf] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 px-3 text-xs",
        lg: "h-11 px-5 text-sm font-medium",
        icon: "h-9 w-9 p-0",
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
