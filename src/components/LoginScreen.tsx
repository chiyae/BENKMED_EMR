import React, { useState, useEffect } from 'react';
import { StaffUser, ClinicSettings } from '../types';
import { ClinicLogo } from './ClinicLogo';
import { apiFetch, setAuthToken } from '../lib/api';
import {
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  LogIn,
  ShieldAlert,
  ShieldPlus,
  ShieldCheck,
  Package,
  CreditCard,
  TrendingUp,
  Save,
  Check,
  Clock
} from 'lucide-react';

interface LoginScreenProps {
  staffUsers: StaffUser[];
  clinicSettings: ClinicSettings;
  onLogin: (user: StaffUser, meta?: { idleTimeoutMs?: number }) => void;
  onUpdateStaffPassword?: (userId: string, newPassword: string, fullUser?: StaffUser) => void;
  logoutNotice?: string;
}

const REMEMBERED_USERNAME_KEY = 'opd_remembered_username';

export const LoginScreen: React.FC<LoginScreenProps> = ({
  clinicSettings,
  onLogin,
  onUpdateStaffPassword,
  logoutNotice
}) => {
  const [usernameInput, setUsernameInput] = useState<string>(() => {
    try {
      return localStorage.getItem(REMEMBERED_USERNAME_KEY) || '';
    } catch {
      return '';
    }
  });
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBERED_USERNAME_KEY));
    } catch {
      return false;
    }
  });
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [lockoutSeconds, setLockoutSeconds] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Live countdown when login is rate-limited
  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = setInterval(() => {
      setLockoutSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutSeconds]);

  // Forced One-Time Password Change State (Only for initial setup of default account)
  const [pendingPasswordChangeUser, setPendingPasswordChangeUser] = useState<StaffUser | null>(null);
  const [pendingIdleTimeoutMs, setPendingIdleTimeoutMs] = useState<number | undefined>(undefined);
  const [currentPassInput, setCurrentPassInput] = useState<string>('');
  const [newPassInput, setNewPassInput] = useState<string>('');
  const [confirmPassInput, setConfirmPassInput] = useState<string>('');
  const [showNewPass, setShowNewPass] = useState<boolean>(false);
  const [showConfirmPass, setShowConfirmPass] = useState<boolean>(false);
  const [changePassError, setChangePassError] = useState<string>('');
  const [changePassSuccess, setChangePassSuccess] = useState<boolean>(false);

  // Handle Standard Login Form Submission (Strictly server-verified)
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (lockoutSeconds > 0) {
      setErrorMsg(`Too many failed attempts. Wait ${lockoutSeconds}s before trying again.`);
      return;
    }

    const trimmedUsername = usernameInput.trim();
    const trimmedPassword = passwordInput.trim();

    if (!trimmedUsername) {
      setErrorMsg('Please enter your username, email, or staff ID.');
      return;
    }
    if (!trimmedPassword) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ identifier: trimmedUsername, password: trimmedPassword })
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success && data.user && data.token) {
        try {
          if (rememberMe) {
            localStorage.setItem(REMEMBERED_USERNAME_KEY, trimmedUsername);
          } else {
            localStorage.removeItem(REMEMBERED_USERNAME_KEY);
          }
        } catch {}

        setAuthToken(data.token);
        setIsLoading(false);

        if (data.user.mustChangePassword) {
          setPendingPasswordChangeUser(data.user);
          setPendingIdleTimeoutMs(data.idleTimeoutMs);
          setCurrentPassInput(trimmedPassword);
          setNewPassInput('');
          setConfirmPassInput('');
          setChangePassError('');
          return;
        }

        onLogin(data.user, { idleTimeoutMs: data.idleTimeoutMs });
        return;
      }

      setIsLoading(false);
      if (res.status === 429) {
        const retrySec = Number(data.retryAfterSeconds) || 60;
        setLockoutSeconds(retrySec);
        setErrorMsg(data.error || `Too many login attempts. Wait ${retrySec}s before trying again.`);
        return;
      }

      setErrorMsg(data.error || 'Invalid username or password.');
    } catch {
      setIsLoading(false);
      setErrorMsg('Unable to reach the authentication server. Please verify the server is running.');
    }
  };

  // Submit First-Time One-Off Password Change
  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePassError('');

    if (!pendingPasswordChangeUser) return;

    const trimmedNew = newPassInput.trim();
    if (!trimmedNew) {
      setChangePassError('Please enter a new secure password.');
      return;
    }

    if (trimmedNew.length < 8) {
      setChangePassError('New password must be at least 8 characters long.');
      return;
    }

    if (!/[A-Za-z]/.test(trimmedNew) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(trimmedNew)) {
      setChangePassError('Password must include at least one letter and one number or special character.');
      return;
    }

    if (trimmedNew.toLowerCase() === 'kasinja') {
      setChangePassError('The new password cannot be the default "Kasinja". Please choose your own secure password.');
      return;
    }

    if (trimmedNew !== confirmPassInput.trim()) {
      setChangePassError('New password and confirmation password do not match.');
      return;
    }

    try {
      const res = await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          userId: pendingPasswordChangeUser.id,
          currentPassword: currentPassInput,
          newPassword: trimmedNew
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setChangePassError(data.error || 'Failed to update password. Please try again.');
        return;
      }
    } catch {
      setChangePassError('Unable to reach server to save new password.');
      return;
    }

    const { password: _unused, ...safeUpdatedUser } = {
      ...pendingPasswordChangeUser,
      mustChangePassword: false
    };

    if (onUpdateStaffPassword) {
      onUpdateStaffPassword(safeUpdatedUser.id, trimmedNew, safeUpdatedUser);
    }

    setChangePassSuccess(true);

    setTimeout(() => {
      setPendingPasswordChangeUser(null);
      onLogin(safeUpdatedUser, { idleTimeoutMs: pendingIdleTimeoutMs });
    }, 900);
  };

  return (
    <div className="min-h-screen w-full bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] flex flex-col justify-between font-body transition-colors">

      {/* Two-Column Clinic Overview & Staff Sign In */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="w-full max-w-[1120px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">

          {/* Left Column: Clinic Brand, Value Proposition & Department Highlights */}
          <section className="lg:col-span-7 space-y-5" aria-labelledby="login-hero-heading">
            <div className="flex items-center gap-3">
              <ClinicLogo settings={clinicSettings} size="md" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#1a1d33] dark:text-white leading-tight truncate">
                  {clinicSettings.clinicName || 'Mpingu Medical Clinic'}
                </p>
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] truncate">
                  Outpatient Department Information System
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#5b3fd0] dark:text-[#a78bfa]">
                <span className="w-6 h-px bg-[#7c5cf0] dark:bg-[#a78bfa]" aria-hidden="true" />
                <span>Better connected care</span>
              </div>

              <h1
                id="login-hero-heading"
                className="font-headline text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#1a1d33] dark:text-white leading-[1.1] text-balance"
              >
                One clinic.
                <br />
                <span className="text-[#7c5cf0] dark:text-[#a78bfa]">Every department</span>
                <br />
                in sync.
              </h1>

              <p className="text-sm sm:text-[15px] text-[#4a5072] dark:text-[#b4bad6] max-w-xl leading-relaxed">
                Bring patient care and clinic operations together—from reception and consultation to pharmacy, billing, and reporting.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
              <article className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] p-3.5 flex items-start gap-3">
                <div className="w-9 h-9 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center shrink-0">
                  <ShieldPlus className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold text-[#1a1d33] dark:text-white leading-snug">
                    Coordinate care
                  </h2>
                  <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5 leading-relaxed">
                    Registration, triage, consultations, lab requests, ART, and family planning.
                  </p>
                </div>
              </article>

              <article className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] p-3.5 flex items-start gap-3">
                <div className="w-9 h-9 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold text-[#1a1d33] dark:text-white leading-snug">
                    Manage medicines &amp; stock
                  </h2>
                  <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5 leading-relaxed">
                    Dispensing, expiry tracking, procurement, and inventory audits.
                  </p>
                </div>
              </article>

              <article className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] p-3.5 flex items-start gap-3">
                <div className="w-9 h-9 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center shrink-0">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold text-[#1a1d33] dark:text-white leading-snug">
                    Keep operations moving
                  </h2>
                  <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5 leading-relaxed">
                    Billing, insurance claims, payroll, and clinic reports.
                  </p>
                </div>
              </article>

              <article className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] p-3.5 flex items-start gap-3">
                <div className="w-9 h-9 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold text-[#1a1d33] dark:text-white leading-snug">
                    See the full picture
                  </h2>
                  <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5 leading-relaxed">
                    Reliable information to support smoother daily decisions.
                  </p>
                </div>
              </article>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#4a5072] dark:text-[#b4bad6]">
              <ShieldCheck className="w-4 h-4 text-[#5b3fd0] dark:text-[#a78bfa] shrink-0" />
              <span>Designed to support your clinic team, every day</span>
            </div>
          </section>

          {/* Right Column: Staff Sign-In Card */}
          <section className="lg:col-span-5 flex justify-center lg:justify-end" aria-label="Staff sign in">
            <div className="w-full max-w-[420px] bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-sm p-6 sm:p-7 space-y-5">

              <div>
                <h2 className="font-headline text-xl font-bold text-[#1a1d33] dark:text-white tracking-tight">
                  Welcome back
                </h2>
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-1">
                  Sign in to your clinic workspace.
                </p>
              </div>

              {logoutNotice && !errorMsg && (
                <div
                  role="status"
                  className="px-3 py-2 rounded-[10px] bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 text-xs font-medium flex items-center gap-2"
                >
                  <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>{logoutNotice}</span>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="px-3 py-2 rounded-[10px] bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-center gap-2 tabular-nums"
                >
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span>
                    {lockoutSeconds > 0
                      ? `Too many failed attempts. Wait ${lockoutSeconds}s before trying again.`
                      : errorMsg}
                  </span>
                </div>
              )}

              <form onSubmit={handleSignIn} className="space-y-4">
                {/* Username Input */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-username"
                    className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6]"
                  >
                    Username or Staff ID
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#7b84a8]">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      id="login-username"
                      type="text"
                      required
                      autoFocus
                      autoComplete="username"
                      value={usernameInput}
                      onChange={(e) => {
                        setUsernameInput(e.target.value);
                        setErrorMsg('');
                      }}
                      placeholder="Enter your username"
                      className="w-full h-11 text-sm border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] pl-10 pr-3.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white placeholder:text-[#7b84a8] focus:ring-2 focus:ring-[#7c5cf0] focus:border-[#7c5cf0] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#7b84a8]">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={passwordInput}
                      onChange={(e) => {
                        setPasswordInput(e.target.value);
                        setErrorMsg('');
                      }}
                      placeholder="Enter your password"
                      className="w-full h-11 text-sm font-mono border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] pl-10 pr-16 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white placeholder:text-[#7b84a8] focus:ring-2 focus:ring-[#7c5cf0] focus:border-[#7c5cf0] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 px-3.5 flex items-center gap-1 text-xs font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{showPassword ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                </div>

                {/* Remember Me */}
                <div className="pt-0.5">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-[#b9bfdc] dark:border-[#3a4180] accent-[#7c5cf0] w-4 h-4 cursor-pointer"
                    />
                    <span className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
                      Remember username on this station
                    </span>
                  </label>
                </div>

                {/* Sign In Button */}
                <button
                  type="submit"
                  disabled={isLoading || lockoutSeconds > 0}
                  className="w-full h-11 px-4 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isLoading ? 'Signing in...' : 'Sign in'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="pt-4 border-t border-[#d9dcee] dark:border-[#2c3262] text-center space-y-1">
                <p className="text-xs font-semibold text-[#1a1d33] dark:text-white">
                  Clinic staff access
                </p>
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
                  Having trouble signing in? Contact your clinic administrator.
                </p>
              </div>
            </div>
          </section>

        </div>
      </main>

      {/* Compact Footer */}
      <footer className="py-3 px-4 text-center text-xs text-[#4a5072] dark:text-[#b4bad6] border-t border-[#d9dcee] dark:border-[#2c3262] bg-white/80 dark:bg-[#151a33]/80">
        <span className="font-medium text-[#1a1d33] dark:text-white">
          {clinicSettings.clinicName || 'Mpingu Medical Clinic'}
        </span>
        {' · '}Outpatient Department Information System
      </footer>

      {/* MODAL: ONCE-OFF INITIAL SETUP PASSWORD CHANGE */}
      {pendingPasswordChangeUser && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-4 font-body">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-start gap-2.5 border-b border-[#d9dcee] dark:border-[#2c3262] pb-3">
              <div className="p-2 rounded-[10px] bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/70 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-headline font-bold text-base text-[#1a1d33] dark:text-white leading-tight">
                  Change Default Password
                </h3>
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
                  Set a personal password for @{pendingPasswordChangeUser.username || 'admin'}.
                </p>
              </div>
            </div>

            {changePassSuccess ? (
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-[12px] text-center space-y-1.5">
                <div className="w-8 h-8 bg-emerald-600 text-white rounded-[8px] flex items-center justify-center mx-auto">
                  <Check className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-emerald-900 dark:text-emerald-100">
                  Password Updated
                </h4>
                <p className="text-xs text-emerald-800 dark:text-emerald-300">
                  Opening your workstation...
                </p>
              </div>
            ) : (
              <form onSubmit={handleSaveNewPassword} className="space-y-3">
                {changePassError && (
                  <div
                    role="alert"
                    className="px-3 py-2 rounded-[10px] bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-center gap-2"
                  >
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>{changePassError}</span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      required
                      autoFocus
                      value={newPassInput}
                      onChange={(e) => {
                        setNewPassInput(e.target.value);
                        setChangePassError('');
                      }}
                      placeholder="Min 8 chars (letter + number/symbol)"
                      className="w-full h-10 text-xs font-mono border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] pl-3 pr-10 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      aria-label={showNewPass ? 'Hide new password' : 'Show new password'}
                      className="absolute inset-y-0 right-0 px-3 flex items-center text-[#7b84a8] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer"
                    >
                      {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPass ? 'text' : 'password'}
                      required
                      value={confirmPassInput}
                      onChange={(e) => {
                        setConfirmPassInput(e.target.value);
                        setChangePassError('');
                      }}
                      placeholder="Confirm new password"
                      className="w-full h-10 text-xs font-mono border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] pl-3 pr-10 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      aria-label={showConfirmPass ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute inset-y-0 right-0 px-3 flex items-center text-[#7b84a8] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer"
                    >
                      {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-10 px-4 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Password &amp; Continue</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
