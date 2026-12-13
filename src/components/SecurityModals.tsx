import React from 'react';
import { AlertTriangle, Clock } from 'lucide-react';

interface IdleTimeoutModalProps {
  secondsRemaining: number;
  onSignOutNow: () => void;
  onStaySignedIn: () => void;
}

export const IdleTimeoutModal: React.FC<IdleTimeoutModalProps> = ({
  secondsRemaining,
  onSignOutNow,
  onStaySignedIn,
}) => (
  <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
    <div className="bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4 font-body">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
          <Clock className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-headline font-bold text-base text-slate-900 dark:text-slate-100">
            Session Timeout Warning
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Auto-logout due to inactivity in{' '}
            <strong className="font-code text-amber-700 dark:text-amber-300">{secondsRemaining}s</strong>
          </p>
        </div>
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        For patient data privacy and clinical security, idle workstations are automatically locked.
      </p>
      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onSignOutNow}
          className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
        >
          Sign Out Now
        </button>
        <button
          type="button"
          onClick={onStaySignedIn}
          className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer"
        >
          Stay Signed In
        </button>
      </div>
    </div>
  </div>
);

interface FactoryResetModalProps {
  adminPassword: string;
  error: string;
  isResetting: boolean;
  onPasswordChange: (val: string) => void;
  onCancel: () => void;
  onConfirm: (e: React.FormEvent) => void;
}

export const FactoryResetModal: React.FC<FactoryResetModalProps> = ({
  adminPassword,
  error,
  isResetting,
  onPasswordChange,
  onCancel,
  onConfirm,
}) => (
  <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
    <div className="bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800 rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 font-body">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-headline font-bold text-base text-slate-900 dark:text-slate-100">
            Confirm Factory Reset
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Permanently clears all patients, consultations, billing &amp; inventory records
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={onConfirm} className="space-y-3">
        <div>
          <label className="block text-xs font-code font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
            Administrator Password *
          </label>
          <input
            type="password"
            required
            autoFocus
            value={adminPassword}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="Enter your admin password to authorize"
            className="w-full text-xs font-code border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-rose-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isResetting}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer disabled:opacity-50"
          >
            {isResetting ? 'Resetting...' : 'Authorize & Reset'}
          </button>
        </div>
      </form>
    </div>
  </div>
);
