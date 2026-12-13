import * as React from "react";
import { cn } from "@/lib/utils";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, error, disabled, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        disabled={disabled}
        className={cn(
          "flex h-8 w-full rounded-lg border bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-body font-medium text-slate-800 dark:text-slate-100",
          "border-slate-200 dark:border-slate-700",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8D4BD5] focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 focus-visible:border-transparent",
          "disabled:cursor-not-allowed disabled:opacity-50 transition-colors cursor-pointer",
          error && "border-rose-500 dark:border-rose-500 focus-visible:ring-rose-500",
          className
        )}
        {...props}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = "Select";
