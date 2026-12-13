import React, { useState } from 'react';
import { ClinicSettings, StaffUser } from '../types';
import { 
  Building2, 
  Sparkles, 
  ArrowRight, 
  ArrowLeft, 
  Check, 
  ShieldCheck, 
  Coins, 
  Hash, 
  Phone, 
  Mail, 
  MapPin, 
  HeartPulse, 
  Cross, 
  Shield, 
  Stethoscope 
} from 'lucide-react';

interface ClinicOnboardingWizardProps {
  onComplete: (settings: ClinicSettings, initialAdmin: StaffUser) => void;
}

const COMMON_CURRENCIES = [
  { code: 'MWK', label: 'Malawian Kwacha (MWK)' },
  { code: 'USD', label: 'US Dollar (USD $)' },
  { code: 'ZAR', label: 'South African Rand (ZAR)' },
  { code: 'EUR', label: 'Euro (EUR €)' },
  { code: 'GBP', label: 'British Pound (GBP £)' },
  { code: 'NGN', label: 'Nigerian Naira (NGN ₦)' },
  { code: 'TZS', label: 'Tanzanian Shilling (TZS)' },
  { code: 'UGX', label: 'Ugandan Shilling (UGX)' },
  { code: 'ZWG', label: 'Zimbabwe Gold (ZWG)' },
  { code: 'GHS', label: 'Ghanaian Cedi (GHS ₵)' }
];

export const ClinicOnboardingWizard: React.FC<ClinicOnboardingWizardProps> = ({ onComplete }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Clinic Profile
  const [clinicName, setClinicName] = useState('Lilongwe Community Medical Clinic');
  const [clinicTagline, setClinicTagline] = useState('Outpatient & Primary Healthcare Center');
  const [clinicAddress, setClinicAddress] = useState('Area 3, Lilongwe, Malawi');
  const [clinicPhone, setClinicPhone] = useState('+265 999 100 200');
  const [clinicEmail, setClinicEmail] = useState('admin@clinic.mw');
  const [logoPlaceholderType, setLogoPlaceholderType] = useState<'heart' | 'cross' | 'shield' | 'hospital'>('heart');

  // Step 2: System Settings
  const [currency, setCurrency] = useState('MWK');
  const [customCurrency, setCustomCurrency] = useState('');
  const [patientIdPrefix, setPatientIdPrefix] = useState('P');

  // Step 3: Admin User Account
  const [adminName, setAdminName] = useState('System Administrator');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminEmail, setAdminEmail] = useState('admin@clinic.mw');
  const [adminPhone, setAdminPhone] = useState('+265 999 100 200');
  const [onboardingError, setOnboardingError] = useState('');

  const handleFinish = (e: React.FormEvent) => {
    e.preventDefault();
    setOnboardingError('');

    const trimmedUser = adminUsername.trim();
    const trimmedPass = adminPassword.trim();
    if (!trimmedUser) {
      setOnboardingError('Please enter an administrator username.');
      return;
    }
    if (trimmedPass.length < 8 || !/[A-Za-z]/.test(trimmedPass) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(trimmedPass)) {
      setOnboardingError('Password must be at least 8 characters and include a letter plus a number or special character.');
      return;
    }

    const finalCurrency = currency === 'OTHER' ? (customCurrency.trim() || 'MWK') : currency;
    const finalPrefix = patientIdPrefix.trim().toUpperCase() || 'P';

    const newSettings: ClinicSettings = {
      clinicName: clinicName.trim() || 'Community Medical Clinic',
      clinicTagline: clinicTagline.trim() || 'Outpatient Healthcare Center',
      clinicAddress: clinicAddress.trim() || 'City Center',
      clinicPhone: clinicPhone.trim() || '+265 000 000 000',
      clinicEmail: clinicEmail.trim() || 'info@clinic.mw',
      currency: finalCurrency,
      patientIdPrefix: finalPrefix,
      logoPlaceholderType
    };

    const initialAdmin: StaffUser = {
      id: 'STF-001',
      name: adminName.trim() || 'System Administrator',
      username: trimmedUser,
      password: trimmedPass,
      email: adminEmail.trim() || 'admin@clinic.mw',
      phone: adminPhone.trim() || '+265 999 000 000',
      role: 'admin',
      department: 'Administration & Management',
      status: 'active',
      joinedDate: new Date().toISOString().slice(0, 10),
      mustChangePassword: false
    };

    onComplete(newSettings, initialAdmin);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 overflow-y-auto font-body">
      <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden my-8">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 via-sky-600 to-indigo-600 p-6 text-white text-center relative">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md mb-3 border border-white/30 shadow-inner">
            <Building2 className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold font-headline tracking-tight">
            Welcome to MediTrack Pro
          </h1>
          <p className="text-sm text-blue-100 mt-1 max-w-md mx-auto">
            Set up your clinic to start fresh. All records entered will be saved directly into your Cloud SQL database.
          </p>

          {/* Stepper Dots */}
          <div className="flex items-center justify-center gap-3 mt-5">
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${step === 1 ? 'bg-white text-blue-800 shadow' : 'bg-white/20 text-white'}`}>
              <span>1</span> Profile
            </div>
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${step === 2 ? 'bg-white text-blue-800 shadow' : 'bg-white/20 text-white'}`}>
              <span>2</span> Billing & Prefix
            </div>
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${step === 3 ? 'bg-white text-blue-800 shadow' : 'bg-white/20 text-white'}`}>
              <span>3</span> Admin Account
            </div>
          </div>
        </div>

        {/* Content Body */}
        <form onSubmit={step === 3 ? handleFinish : (e) => { e.preventDefault(); setStep(prev => (prev + 1) as any); }} className="p-6 sm:p-8 space-y-6">
          
          {step === 1 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="text-lg font-bold font-headline text-slate-900 dark:text-white flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-blue-600" />
                  Clinic Profile & Identity
                </h2>
                <p className="text-xs text-slate-500">
                  Enter your health facility name and contact information displayed on prescriptions and invoices.
                </p>
              </div>

              <div className="space-y-3">
                {onboardingError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold">
                    {onboardingError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Clinic / Hospital Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    placeholder="e.g. City Health Medical Center"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tagline / Subtitle
                  </label>
                  <input
                    type="text"
                    value={clinicTagline}
                    onChange={(e) => setClinicTagline(e.target.value)}
                    placeholder="e.g. Outpatient Care & Diagnostic Center"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={clinicPhone}
                      onChange={(e) => setClinicPhone(e.target.value)}
                      placeholder="+265 999 123 456"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={clinicEmail}
                      onChange={(e) => setClinicEmail(e.target.value)}
                      placeholder="info@clinic.mw"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Physical Address
                  </label>
                  <input
                    type="text"
                    value={clinicAddress}
                    onChange={(e) => setClinicAddress(e.target.value)}
                    placeholder="e.g. Area 3, Lilongwe, Malawi"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Clinic Emblem Icon
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { type: 'heart', label: 'Heartbeat', icon: HeartPulse },
                      { type: 'cross', label: 'Medical Cross', icon: Cross },
                      { type: 'shield', label: 'Health Shield', icon: Shield },
                      { type: 'hospital', label: 'Clinical', icon: Stethoscope }
                    ].map(item => (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => setLogoPlaceholderType(item.type as any)}
                        className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all text-xs ${
                          logoPlaceholderType === item.type 
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold shadow-sm' 
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
                        }`}
                      >
                        <item.icon className="w-5 h-5" />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="text-lg font-bold font-headline text-slate-900 dark:text-white flex items-center gap-2">
                  <Coins className="w-5 h-5 text-blue-600" />
                  Currency & Patient ID Numbering
                </h2>
                <p className="text-xs text-slate-500">
                  Configure the primary currency for pricing, billings, and the prefix for automatic patient IDs.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Default Currency *
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    {COMMON_CURRENCIES.map(curr => (
                      <option key={curr.code} value={curr.code}>{curr.label}</option>
                    ))}
                    <option value="OTHER">Custom Currency...</option>
                  </select>
                </div>

                {currency === 'OTHER' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Custom Currency Code
                    </label>
                    <input
                      type="text"
                      value={customCurrency}
                      onChange={(e) => setCustomCurrency(e.target.value.toUpperCase())}
                      placeholder="e.g. MWK, EUR, CAD"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Patient ID Prefix *
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      value={patientIdPrefix}
                      onChange={(e) => setPatientIdPrefix(e.target.value.trim().toUpperCase())}
                      placeholder="e.g. P, CLI, OPD"
                      className="w-28 px-3 py-2 text-sm font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <span className="text-xs text-slate-500">
                      New patients will be numbered: <strong className="font-mono text-blue-600">{patientIdPrefix || 'P'}-1001</strong>, <strong className="font-mono text-blue-600">{patientIdPrefix || 'P'}-1002</strong>...
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="text-lg font-bold font-headline text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-blue-600" />
                  Primary Administrator Account
                </h2>
                <p className="text-xs text-slate-500">
                  Set up your main administrative credentials to manage staff, departments, and financial records.
                </p>
              </div>

              <div className="space-y-3">
                {onboardingError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold">
                    {onboardingError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="e.g. Dr. Kondwani Banda"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Username *
                    </label>
                    <input
                      type="text"
                      required
                      value={adminUsername}
                      onChange={(e) => setAdminUsername(e.target.value.replace(/\s+/g, ''))}
                      placeholder="Kasinja"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Password *
                    </label>
                    <input
                      type="password"
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@clinic.mw"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value)}
                      placeholder="+265 999 100 200"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(prev => (prev - 1) as any)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 shadow-md hover:shadow-lg transition-all"
              >
                Next Step
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                className="px-6 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-2 shadow-lg hover:shadow-xl transition-all"
              >
                <Check className="w-4 h-4" />
                Complete Setup & Launch Clinic
              </button>
            )}
          </div>
        </form>

      </div>
    </div>
  );
};
