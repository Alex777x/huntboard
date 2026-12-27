import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-[6px] border px-2 py-0.5 text-xs font-normal transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-[#0f766e]/25 bg-[#0f766e]/10 text-[#0f766e] dark:border-[#2dd4bf]/25 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf]",
        accent:
          "border-[#0f766e]/25 bg-[#0f766e]/10 text-[#0f766e] dark:border-[#2dd4bf]/25 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf]",
        secondary:
          "border-black/[0.08] bg-[#f4f4f5] text-[#525252] dark:border-white/[0.08] dark:bg-[#232325] dark:text-[#a1a1a6]",
        outline:
          "border-black/[0.10] text-[#525252] dark:border-white/[0.10] dark:text-[#a1a1a6]",
        success:
          "border-[#16a34a]/25 bg-[#16a34a]/10 text-[#15803d] dark:border-[#4cc38a]/25 dark:bg-[#4cc38a]/10 dark:text-[#4cc38a]",
        warning:
          "border-[#b45309]/25 bg-[#b45309]/10 text-[#b45309] dark:border-[#e5a00d]/25 dark:bg-[#e5a00d]/10 dark:text-[#e5a00d]",
        destructive:
          "border-[#dc2626]/25 bg-[#dc2626]/10 text-[#dc2626] dark:border-[#e5484d]/25 dark:bg-[#e5484d]/10 dark:text-[#e5484d]",
        purple:
          "border-black/[0.08] bg-[#f4f4f5] text-[#525252] dark:border-white/[0.08] dark:bg-[#232325] dark:text-[#a1a1a6]",
        blue:
          "border-[#0f766e]/25 bg-[#0f766e]/10 text-[#0f766e] dark:border-[#2dd4bf]/25 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
