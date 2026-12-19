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
  <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
    <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] shadow-2xl max-w-sm w-full p-5 space-y-3 font-body max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-[10px] bg-amber-50 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
          <Clock className="w-4 h-4" />
        </div>
        <div>
          <h3 className="font-headline font-bold text-[15px] text-[#1a1d33] dark:text-white">
            Session Timeout Warning
          </h3>
          <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
            Auto-logout due to inactivity in{' '}
            <strong className="font-code text-amber-700 dark:text-amber-300 tabular-nums">{secondsRemaining}s</strong>
          </p>
        </div>
      </div>
      <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] leading-relaxed">
        For patient data privacy and clinical security, idle workstations are automatically locked.
      </p>
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262]">
        <button
          type="button"
          onClick={onSignOutNow}
          className="px-3.5 py-2 text-xs font-semibold rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#4a5072] dark:text-[#b4bad6] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
        >
          Sign Out Now
        </button>
        <button
          type="button"
          onClick={onStaySignedIn}
          className="px-4 py-2 text-xs font-bold rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e0] text-white cursor-pointer"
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
  <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
    <div className="bg-white dark:bg-[#151a33] border border-rose-200 dark:border-rose-800/80 rounded-[14px] shadow-2xl max-w-md w-full p-5 space-y-3 font-body max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-[10px] bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
          <AlertTriangle className="w-4 h-4" />
        </div>
        <div>
          <h3 className="font-headline font-bold text-[15px] text-[#1a1d33] dark:text-white">
            Confirm Factory Reset
          </h3>
          <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
            Permanently clears all patients, consultations, billing &amp; inventory records
          </p>
        </div>
      </div>

      {error && (
        <div className="p-2.5 rounded-[10px] bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={onConfirm} className="space-y-3">
        <div>
          <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
            Administrator Password *
          </label>
          <input
            type="password"
            required
            autoFocus
            value={adminPassword}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="Enter your admin password to authorize"
            className="w-full text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:ring-2 focus:ring-rose-500/40 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262]">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 text-xs font-semibold rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#4a5072] dark:text-[#b4bad6] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isResetting}
            className="px-4 py-2 text-xs font-bold rounded-[10px] bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
          >
            {isResetting ? 'Resetting...' : 'Authorize & Reset'}
          </button>
        </div>
      </form>
    </div>
  </div>
);
