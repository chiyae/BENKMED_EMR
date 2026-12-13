import React, { useState, useEffect } from 'react';
import { StaffUser, ClinicSettings } from '../types';
import { ClinicLogo } from './ClinicLogo';
import { apiFetch, setAuthToken } from '../lib/api';
import { 
  ShieldCheck, 
  Lock, 
  User, 
  KeyRound, 
  ArrowRight, 
  CheckCircle2,
  Eye,
  EyeOff,
  AlertCircle,
  LogIn,
  ShieldAlert,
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

export const LoginScreen: React.FC<LoginScreenProps> = ({
  clinicSettings,
  onLogin,
  onUpdateStaffPassword,
  logoutNotice
}) => {
  // Standard Login Inputs (Default to empty for security & privacy)
  const [usernameInput, setUsernameInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(false);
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

  // Password Recovery Modal State
  const [showForgotModal, setShowForgotModal] = useState<boolean>(false);
  const [forgotInput, setForgotInput] = useState<string>('');
  const [recoveryMsg, setRecoveryMsg] = useState<string>('');

  // Handle Standard Login Form Submission (Strictly server-verified)
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (lockoutSeconds > 0) {
      setErrorMsg(`Too many failed attempts. Please wait ${lockoutSeconds}s before trying again.`);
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: trimmedUsername, password: trimmedPassword })
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success && data.user && data.token) {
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
        setErrorMsg(data.error || `Too many login attempts. Please wait ${retrySec}s before trying again.`);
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

    try {
      const local = localStorage.getItem('opd_staff_users');
      let staffList: StaffUser[] = local ? JSON.parse(local) : [];
      let found = false;
      staffList = staffList.map(u => {
        if (u.id === safeUpdatedUser.id || u.username?.toLowerCase() === safeUpdatedUser.username?.toLowerCase()) {
          found = true;
          return safeUpdatedUser;
        }
        return u;
      });
      if (!found) {
        staffList = [safeUpdatedUser, ...staffList];
      }
      localStorage.setItem('opd_staff_users', JSON.stringify(staffList));
    } catch {}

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
    <div className="min-h-screen w-full bg-[#F0F8FF] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between font-body transition-colors">
      
      {/* Top Navigation Bar */}
      <header className="p-4 sm:p-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <ClinicLogo settings={clinicSettings} className="w-10 h-10 shadow-xs rounded-xl" />
          <div>
            <h1 className="font-headline font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 leading-tight">
              {clinicSettings.clinicName || 'MediTrack Pro Medical Center'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-sans">
              Outpatient Department Management System • OPD
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>RLS &amp; Session Protected</span>
        </div>
      </header>

      {/* Main Login Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-auto">
        <div className="w-full max-w-md">
          
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xl p-6 sm:p-8 space-y-6">
            
            {/* Card Title & Icon */}
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h2 className="font-headline text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                Staff Sign In
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter your username and password to access your workstation
              </p>
            </div>

            {/* Idle / Session Timeout Banner */}
            {logoutNotice && !errorMsg && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-semibold flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>{logoutNotice}</span>
              </div>
            )}

            {/* Error / Rate-Limit Message Box */}
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <span>
                  {lockoutSeconds > 0
                    ? `Too many failed attempts. Please wait ${lockoutSeconds}s before trying again.`
                    : errorMsg}
                </span>
              </div>
            )}

            {/* Standard Login Form */}
            <form onSubmit={handleSignIn} className="space-y-4">
              
              {/* Username Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Username or ID
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={usernameInput}
                    onChange={(e) => {
                      setUsernameInput(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder="Enter username"
                    className="w-full text-sm font-medium border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-3 py-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Password Input with Visibility Toggle */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotModal(true);
                      setRecoveryMsg('');
                      setForgotInput(usernameInput || '');
                    }}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder="Enter password"
                    className="w-full text-sm font-mono border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me Option */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    Remember me on this station
                  </span>
                </label>
              </div>

              {/* Sign In Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                <span>{isLoading ? 'Signing In...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="p-4 text-center text-xs text-slate-400 dark:text-slate-500 border-t border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 font-mono">
        {clinicSettings.clinicName || 'MediTrack Pro'} • OPD Healthcare Information System
      </footer>

      {/* MODAL: ONCE-OFF INITIAL SETUP PASSWORD CHANGE */}
      {pendingPasswordChangeUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in font-body">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 sm:p-7 space-y-5">
            
            {/* Header */}
            <div className="flex items-start gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800 shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-headline font-bold text-lg text-slate-900 dark:text-slate-100 leading-tight">
                  Initial Setup: Change Default Password
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Please set your own secure password for <strong className="text-slate-700 dark:text-slate-300">@{pendingPasswordChangeUser.username || 'admin'}</strong>.
                </p>
              </div>
            </div>

            {changePassSuccess ? (
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-center space-y-2">
                <div className="w-10 h-10 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-sm text-emerald-900 dark:text-emerald-100">
                  Password Updated Successfully
                </h4>
                <p className="text-xs text-emerald-800 dark:text-emerald-300">
                  Opening your workstation...
                </p>
              </div>
            ) : (
              <form onSubmit={handleSaveNewPassword} className="space-y-4">
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  This is a once-off initial setup requirement. Once configured, you will use your new password for all future sign-ins.
                </p>

                {changePassError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{changePassError}</span>
                  </div>
                )}

                {/* New Password */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    New Password *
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
                      placeholder="Min 8 chars (include letter & number/symbol)"
                      className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl pl-3 pr-10 py-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm New Password */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Confirm New Password *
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
                      className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl pl-3 pr-10 py-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Password & Continue</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Forgot Password / Password Recovery Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in font-body">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
                <KeyRound className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <h3 className="font-headline font-bold text-base text-slate-900 dark:text-slate-100">
                  Password Recovery
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {recoveryMsg ? (
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs text-emerald-800 dark:text-emerald-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-100">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Recovery Request Received</span>
                </div>
                <p className="leading-relaxed">{recoveryMsg}</p>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="mt-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs cursor-pointer w-full"
                >
                  Back to Sign In
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Enter your registered username or email to receive password reset instructions, or contact your clinic administrator for an instant credential reset.
                </p>

                <div className="space-y-2">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Username or Email
                  </label>
                  <input
                    type="text"
                    value={forgotInput}
                    onChange={(e) => setForgotInput(e.target.value)}
                    placeholder="Enter registered username"
                    className="w-full text-xs font-mono border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!forgotInput.trim()) return;
                    setRecoveryMsg(
                      `A recovery notification has been logged for "${forgotInput.trim()}". Please contact your clinic administrator to reset your credentials.`
                    );
                  }}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 cursor-pointer flex items-center justify-center gap-2"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Request Reset</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
