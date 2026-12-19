import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { dismissToast, ToastVariant, useToasts } from '../lib/toast';

const VARIANT_STYLES: Record<ToastVariant, { container: string; icon: React.ReactNode }> = {
  success: {
    container:
      'bg-emerald-50/95 dark:bg-emerald-950/95 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100',
    icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />,
  },
  error: {
    container:
      'bg-rose-50/95 dark:bg-rose-950/95 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-100',
    icon: <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />,
  },
  warning: {
    container:
      'bg-amber-50/95 dark:bg-amber-950/95 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-100',
    icon: <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />,
  },
  info: {
    container:
      'bg-white/95 dark:bg-[#151a33]/95 border-[#d9dcee] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6]',
    icon: <Info className="w-4 h-4 text-[#7c5cf0] dark:text-[#c4b5fd] shrink-0 mt-0.5" />,
  },
};

export function ToastViewport() {
  const toasts = useToasts();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 w-full max-w-sm pointer-events-none px-4 sm:px-0 print:hidden"
    >
      {toasts.map((item) => {
        const style = VARIANT_STYLES[item.variant];
        return (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-3 rounded-[12px] border shadow-lg backdrop-blur-xs text-xs font-medium leading-relaxed ${style.container}`}
          >
            {style.icon}
            <p className="flex-1 break-words">{item.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              className="p-0.5 rounded-md opacity-70 hover:opacity-100 transition-opacity cursor-pointer shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
