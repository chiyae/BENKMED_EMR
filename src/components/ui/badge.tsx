import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | "default"
    | "primary"
    | "secondary"
    | "success"
    | "warning"
    | "destructive"
    | "info"
    | "outline";
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = "default", children, ...props }, ref) => {
    const variants = {
      default:
        "bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border-[#d9dcee] dark:border-[#3a4180]",
      primary:
        "bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border-[#7c5cf0]/30",
      secondary:
        "bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]",
      success:
        "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
      warning:
        "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800",
      destructive:
        "bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800",
      info:
        "bg-[#f0f2fa] dark:bg-[#1b2141] text-[#5b3fd0] dark:text-[#c4b5fd] border-[#d9dcee] dark:border-[#2c3262]",
      outline:
        "bg-transparent text-[#4a5072] dark:text-[#b4bad6] border-[#b9bfdc] dark:border-[#3a4180]"
    };

    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded-[6px] border shrink-0 transition-colors",
          variants[variant],
          className
        )}
        {...props}
      >
        {children}
      </span>
    );
  }
);
Badge.displayName = "Badge";
