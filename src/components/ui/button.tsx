import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "default"
    | "primary"
    | "secondary"
    | "outline"
    | "ghost"
    | "destructive"
    | "success";
  size?: "default" | "sm" | "lg" | "icon" | "icon-sm";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "default",
      type = "button",
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const variants = {
      default:
        "bg-[#8D4BD5] text-white hover:bg-[#7b3bc0] shadow-xs active:bg-[#6F2DBD]",
      primary:
        "bg-[#8D4BD5] text-white hover:bg-[#7b3bc0] shadow-xs active:bg-[#6F2DBD]",
      secondary:
        "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700",
      outline:
        "border border-slate-200 dark:border-slate-700 bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800",
      ghost:
        "bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800",
      destructive:
        "bg-rose-600 text-white hover:bg-rose-700 shadow-xs active:bg-rose-800",
      success:
        "bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs active:bg-emerald-800"
    };

    const sizes = {
      default: "h-8 px-3.5 text-xs rounded-xl font-bold gap-1.5",
      sm: "h-7 px-2.5 text-[11px] rounded-lg font-semibold gap-1",
      lg: "h-10 px-4 text-sm rounded-xl font-bold gap-2",
      icon: "h-8 w-8 rounded-xl p-0 justify-center",
      "icon-sm": "h-7 w-7 rounded-lg p-0 justify-center"
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        className={cn(
          "inline-flex items-center justify-center font-body transition-all duration-150 cursor-pointer select-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8D4BD5] focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900",
          "disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
