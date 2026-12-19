import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", error, disabled, ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        disabled={disabled}
        className={cn(
          "flex h-8 w-full rounded-[10px] border bg-white dark:bg-[#0b0e1f] px-2.5 py-1 text-xs font-body font-medium text-[#1a1d33] dark:text-[#e8eaf6]",
          "border-[#b9bfdc] dark:border-[#3a4180] placeholder:text-[#4a5072]/60 dark:placeholder:text-[#b4bad6]/50 placeholder:font-normal",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c5cf0] focus-visible:ring-offset-1 dark:focus-visible:ring-offset-[#0b0e1f] focus-visible:border-transparent",
          "disabled:cursor-not-allowed disabled:opacity-50 transition-colors",
          error && "border-rose-500 dark:border-rose-500 focus-visible:ring-rose-500",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";
