import { useEffect, useState } from 'react';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  message: string;
  durationMs: number;
}

type Listener = (toasts: ToastItem[]) => void;

let currentToasts: ToastItem[] = [];
const listeners = new Set<Listener>();

function emit() {
  const snapshot = [...currentToasts];
  listeners.forEach((fn) => fn(snapshot));
}

export function dismissToast(id: string) {
  currentToasts = currentToasts.filter((t) => t.id !== id);
  emit();
}

export function pushToast(variant: ToastVariant, message: string, durationMs?: number) {
  const cleanMsg = String(message || '').trim();
  if (!cleanMsg) return '';

  // Avoid stacking duplicate active messages within short bursts
  const duplicate = currentToasts.find((t) => t.message === cleanMsg && t.variant === variant);
  if (duplicate) return duplicate.id;

  const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const timeout = durationMs ?? (variant === 'error' || variant === 'warning' ? 6500 : 4200);

  currentToasts = [...currentToasts.slice(-4), { id, variant, message: cleanMsg, durationMs: timeout }];
  emit();

  if (timeout > 0 && typeof window !== 'undefined') {
    window.setTimeout(() => dismissToast(id), timeout);
  }
  return id;
}

export const toast = {
  success: (message: string, durationMs?: number) => pushToast('success', message, durationMs),
  error: (message: string, durationMs?: number) => pushToast('error', message, durationMs),
  warning: (message: string, durationMs?: number) => pushToast('warning', message, durationMs),
  info: (message: string, durationMs?: number) => pushToast('info', message, durationMs),
  dismiss: dismissToast,
};

export function useToasts(): ToastItem[] {
  const [items, setItems] = useState<ToastItem[]>(currentToasts);

  useEffect(() => {
    listeners.add(setItems);
    return () => {
      listeners.delete(setItems);
    };
  }, []);

  return items;
}
