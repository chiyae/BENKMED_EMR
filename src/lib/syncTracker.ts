import { useEffect, useState } from 'react';
import { apiFetch } from './api';
import { toast } from './toast';

export interface SyncFailure {
  key: string;
  url: string;
  method: string;
  body?: string;
  label: string;
  error: string;
  failedAt: string;
}

type SyncListener = (failures: SyncFailure[]) => void;

const SYNC_QUEUE_STORAGE_KEY = 'opd_pending_sync_queue';

function loadPersistedFailures(): SyncFailure[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(SYNC_QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistFailures(failures: SyncFailure[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    if (failures.length === 0) {
      window.localStorage.removeItem(SYNC_QUEUE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SYNC_QUEUE_STORAGE_KEY, JSON.stringify(failures));
    }
  } catch {
    // Ignore storage quota errors
  }
}

let pendingFailures: SyncFailure[] = loadPersistedFailures();
const listeners = new Set<SyncListener>();

function emit() {
  persistFailures(pendingFailures);
  const snapshot = [...pendingFailures];
  listeners.forEach((fn) => fn(snapshot));
}

function buildKey(url: string, method: string, body?: string): string {
  if (body) {
    try {
      const parsed = JSON.parse(body);
      if (parsed?.id) return `${method}:${url}:${parsed.id}`;
    } catch {}
  }
  return `${method}:${url}`;
}

export function clearAllSyncFailures() {
  pendingFailures = [];
  emit();
}

export async function trackedSync(url: string, init: RequestInit = {}, label = 'save record'): Promise<Response | null> {
  const method = (init.method || 'POST').toUpperCase();
  const body = typeof init.body === 'string' ? init.body : undefined;
  const key = buildKey(url, method, body);

  try {
    const res = await apiFetch(url, init);
    if (!res.ok) {
      let errMsg = `Server returned ${res.status}`;
      try {
        const data = await res.clone().json();
        if (data?.error) errMsg = String(data.error);
      } catch {}

      pendingFailures = [
        ...pendingFailures.filter((f) => f.key !== key),
        { key, url, method, body, label, error: errMsg, failedAt: new Date().toISOString() },
      ];
      emit();

      // Surface non-401 errors immediately (401 is handled by session expiry logout)
      if (res.status !== 401) {
        toast.error(`Could not ${label}: ${errMsg}`);
      }
      return res;
    }

    if (pendingFailures.some((f) => f.key === key)) {
      pendingFailures = pendingFailures.filter((f) => f.key !== key);
      emit();
    }
    return res;
  } catch (err: any) {
    const errMsg = err?.message || 'Network connection unavailable';
    pendingFailures = [
      ...pendingFailures.filter((f) => f.key !== key),
      { key, url, method, body, label, error: errMsg, failedAt: new Date().toISOString() },
    ];
    emit();
    toast.error(`Offline / sync failed (${label}). Changes queued for retry.`);
    return null;
  }
}

export async function retryAllSyncFailures(): Promise<{ succeeded: number; remaining: number }> {
  const queue = [...pendingFailures];
  if (queue.length === 0) return { succeeded: 0, remaining: 0 };

  let succeeded = 0;
  for (const item of queue) {
    const res = await trackedSync(
      item.url,
      { method: item.method, ...(item.body ? { body: item.body } : {}) },
      item.label
    );
    if (res && res.ok) {
      succeeded += 1;
    }
  }

  const remaining = pendingFailures.length;
  if (remaining === 0 && succeeded > 0) {
    toast.success(`Synced ${succeeded} pending change${succeeded > 1 ? 's' : ''} to PostgreSQL.`);
  } else if (remaining > 0) {
    toast.warning(`${succeeded} synced, ${remaining} still failing. Check connection or permissions.`);
  }
  return { succeeded, remaining };
}

export function useSyncFailures(): SyncFailure[] {
  const [items, setItems] = useState<SyncFailure[]>(pendingFailures);

  useEffect(() => {
    listeners.add(setItems);
    return () => {
      listeners.delete(setItems);
    };
  }, []);

  return items;
}
