import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch, clearAuthToken } from '../lib/api';
import { StaffUser } from '../types';

interface UseIdleAutoLogoutOptions {
  currentUser: StaffUser | null;
  idleTimeoutMs: number;
  onLogout: (reason?: string, serverReason?: 'manual_logout' | 'idle_timeout') => void;
  onRemoteLogout: () => void;
}

export function useIdleAutoLogout({
  currentUser,
  idleTimeoutMs,
  onLogout,
  onRemoteLogout,
}: UseIdleAutoLogoutOptions) {
  const [idleWarningSeconds, setIdleWarningSeconds] = useState<number | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  const markActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
    try {
      localStorage.setItem('opd_last_activity', String(lastActivityRef.current));
    } catch {}
    setIdleWarningSeconds(null);
  }, []);

  const handleStaySignedIn = useCallback(async () => {
    markActivity();
    try {
      await apiFetch('/api/auth/ping', { method: 'POST' });
    } catch {}
  }, [markActivity]);

  useEffect(() => {
    if (!currentUser) {
      setIdleWarningSeconds(null);
      return;
    }

    lastActivityRef.current = Date.now();
    try {
      localStorage.setItem('opd_last_activity', String(lastActivityRef.current));
    } catch {}

    let lastRecordedWrite = Date.now();
    const recordActivity = () => {
      const now = Date.now();
      lastActivityRef.current = now;
      if (now - lastRecordedWrite > 5000) {
        lastRecordedWrite = now;
        try {
          localStorage.setItem('opd_last_activity', String(now));
        } catch {}
      }
      setIdleWarningSeconds((prev) => (prev !== null ? null : prev));
    };

    const activityEvents = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'] as const;
    activityEvents.forEach((evt) => window.addEventListener(evt, recordActivity, { passive: true }));

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === 'opd_last_activity' && e.newValue) {
        const ts = parseInt(e.newValue, 10);
        if (!isNaN(ts) && ts > lastActivityRef.current) {
          lastActivityRef.current = ts;
          setIdleWarningSeconds(null);
        }
      } else if (e.key === 'opd_force_logout') {
        clearAuthToken();
        localStorage.removeItem('opd_current_user');
        setIdleWarningSeconds(null);
        onRemoteLogout();
      }
    };
    window.addEventListener('storage', handleStorageSync);

    const interval = setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      const remainingMs = idleTimeoutMs - elapsed;
      if (remainingMs <= 0) {
        const mins = Math.max(1, Math.round(idleTimeoutMs / 60000));
        onLogout(`You were automatically signed out after ${mins} minutes of inactivity.`, 'idle_timeout');
      } else if (remainingMs <= 60_000) {
        setIdleWarningSeconds(Math.ceil(remainingMs / 1000));
      } else {
        setIdleWarningSeconds(null);
      }
    }, 1000);

    return () => {
      activityEvents.forEach((evt) => window.removeEventListener(evt, recordActivity));
      window.removeEventListener('storage', handleStorageSync);
      clearInterval(interval);
    };
  }, [currentUser, idleTimeoutMs, onLogout, onRemoteLogout]);

  return { idleWarningSeconds, setIdleWarningSeconds, markActivity, handleStaySignedIn };
}
