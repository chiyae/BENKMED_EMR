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
        "bg-[#7c5cf0] text-white hover:bg-[#6a48e0] shadow-xs active:bg-[#5b3fd0]",
      primary:
        "bg-[#7c5cf0] text-white hover:bg-[#6a48e0] shadow-xs active:bg-[#5b3fd0]",
      secondary:
        "bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#ede9fe] dark:hover:bg-[#1b2141] border border-[#b9bfdc] dark:border-[#3a4180]",
      outline:
        "border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141]",
      ghost:
        "bg-transparent text-[#4a5072] dark:text-[#b4bad6] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141]",
      destructive:
        "bg-rose-600 text-white hover:bg-rose-700 shadow-xs active:bg-rose-800",
      success:
        "bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs active:bg-emerald-800"
    };

    const sizes = {
      default: "h-8 px-3.5 text-xs rounded-[10px] font-bold gap-1.5",
      sm: "h-7 px-2.5 text-[11px] rounded-[8px] font-semibold gap-1",
      lg: "h-10 px-4 text-sm rounded-[10px] font-bold gap-2",
      icon: "h-8 w-8 rounded-[10px] p-0 justify-center",
      "icon-sm": "h-7 w-7 rounded-[8px] p-0 justify-center"
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        className={cn(
          "inline-flex items-center justify-center font-body transition-all duration-150 cursor-pointer select-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c5cf0] focus-visible:ring-offset-1 dark:focus-visible:ring-offset-[#0b0e1f]",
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
