import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-[8px] border border-black/[0.10] bg-white px-3 py-1 text-sm text-[#171717] transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#737373] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/[0.10] dark:bg-[#232325] dark:text-[#ededed] dark:placeholder:text-[#85858b] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]",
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
