import * as React from "react";
import { AlertCircle, CheckCircle, AlertTriangle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ClinicalAlertProps
  extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "info" | "success" | "warning" | "danger" | "emergency";
  title?: string;
  onDismiss?: () => void;
  action?: React.ReactNode;
}

export const ClinicalAlert = React.forwardRef<
  HTMLDivElement,
  ClinicalAlertProps
>(
  (
    {
      className,
      variant = "info",
      title,
      children,
      onDismiss,
      action,
      ...props
    },
    ref
  ) => {
    const isCritical = variant === "danger" || variant === "emergency";

    const variantStyles = {
      info: {
        container:
          "bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-100",
        icon: Info,
        iconClass: "text-blue-600 dark:text-blue-400"
      },
      success: {
        container:
          "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100",
        icon: CheckCircle,
        iconClass: "text-emerald-600 dark:text-emerald-400"
      },
      warning: {
        container:
          "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100",
        icon: AlertTriangle,
        iconClass: "text-amber-600 dark:text-amber-400"
      },
      danger: {
        container:
          "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-100",
        icon: AlertCircle,
        iconClass: "text-rose-600 dark:text-rose-400"
      },
      emergency: {
        container:
          "bg-rose-100 dark:bg-rose-950/80 border-rose-300 dark:border-rose-700 text-rose-950 dark:text-rose-50 ring-2 ring-rose-500/30 animate-pulse",
        icon: AlertCircle,
        iconClass: "text-rose-600 dark:text-rose-400"
      }
    };

    const currentVariant = variantStyles[variant];
    const Icon = currentVariant.icon;

    return (
      <div
        ref={ref}
        role={isCritical ? "alert" : "status"}
        aria-live={isCritical ? "assertive" : "polite"}
        className={cn(
          "p-3 rounded-xl border flex items-start gap-2.5 text-xs shadow-xs transition-all",
          currentVariant.container,
          className
        )}
        {...props}
      >
        <Icon className={cn("w-4 h-4 shrink-0 mt-0.5", currentVariant.iconClass)} />
        <div className="flex-1 min-w-0">
          {title && <h5 className="font-bold text-xs mb-0.5">{title}</h5>}
          <div className="text-[11px] leading-relaxed opacity-90">{children}</div>
          {action && <div className="mt-2">{action}</div>}
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 text-current transition-colors cursor-pointer shrink-0"
            aria-label="Dismiss alert"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  }
);
ClinicalAlert.displayName = "ClinicalAlert";
