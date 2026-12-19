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
  const [clinicName, setClinicName] = useState('');
  const [clinicTagline, setClinicTagline] = useState('');
  const [clinicAddress, setClinicAddress] = useState('');
  const [clinicPhone, setClinicPhone] = useState('');
  const [clinicEmail, setClinicEmail] = useState('');
  const [logoPlaceholderType, setLogoPlaceholderType] = useState<'heart' | 'cross' | 'shield' | 'hospital'>('heart');

  // Step 2: System Settings
  const [currency, setCurrency] = useState('MWK');
  const [customCurrency, setCustomCurrency] = useState('');
  const [patientIdPrefix, setPatientIdPrefix] = useState('P');

  // Step 3: Admin User Account
  const [adminName, setAdminName] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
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
      clinicTagline: clinicTagline.trim() || undefined,
      clinicAddress: clinicAddress.trim() || undefined,
      clinicPhone: clinicPhone.trim() || undefined,
      clinicEmail: clinicEmail.trim() || undefined,
      currency: finalCurrency,
      patientIdPrefix: finalPrefix,
      logoPlaceholderType
    };

    const initialAdmin: StaffUser = {
      id: 'STF-001',
      name: adminName.trim() || 'System Administrator',
      username: trimmedUser,
      password: trimmedPass,
      email: adminEmail.trim(),
      phone: adminPhone.trim(),
      role: 'admin',
      department: 'Administration & Management',
      status: 'active',
      joinedDate: new Date().toISOString().slice(0, 10),
      mustChangePassword: false
    };

    onComplete(newSettings, initialAdmin);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e1f]/70 backdrop-blur-md p-3 font-body">
      <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] shadow-2xl w-full max-w-2xl max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible flex flex-col">
        
        {/* Header */}
        <div className="bg-[#151a33] dark:bg-[#0b0e1f] border-b border-[#2c3262] px-5 py-4 text-white text-center relative rounded-t-[14px] shrink-0">
          <div className="flex items-center justify-center gap-3">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-[10px] bg-[#7c5cf0] shadow-xs shrink-0">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div className="text-left">
              <h1 className="text-lg font-bold font-headline tracking-tight text-white leading-tight">
                Welcome to MediTrack Pro
              </h1>
              <p className="text-xs text-[#b4bad6]">
                Configure your clinic profile, billing settings, and administrator account.
              </p>
            </div>
          </div>

          {/* Stepper Tabs */}
          <div className="flex items-center justify-center gap-2 mt-3">
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-[8px] text-xs font-semibold ${step === 1 ? 'bg-[#7c5cf0] text-white shadow-xs' : 'bg-white/10 text-[#b4bad6]'}`}>
              <span>1</span> Profile
            </div>
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-[8px] text-xs font-semibold ${step === 2 ? 'bg-[#7c5cf0] text-white shadow-xs' : 'bg-white/10 text-[#b4bad6]'}`}>
              <span>2</span> Billing &amp; Prefix
            </div>
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-[8px] text-xs font-semibold ${step === 3 ? 'bg-[#7c5cf0] text-white shadow-xs' : 'bg-white/10 text-[#b4bad6]'}`}>
              <span>3</span> Admin Account
            </div>
          </div>
        </div>

        {/* Content Body */}
        <form onSubmit={step === 3 ? handleFinish : (e) => { e.preventDefault(); setStep(prev => (prev + 1) as any); }} className="p-4 sm:p-5 space-y-4">
          
          {step === 1 && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                <h2 className="text-base font-bold font-headline text-[#1a1d33] dark:text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                  Clinic Profile &amp; Identity
                </h2>
                <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                  Health facility name and contact details printed on prescriptions and invoices.
                </p>
              </div>

              <div className="space-y-2.5">
                {onboardingError && (
                  <div className="p-2.5 rounded-[10px] bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold">
                    {onboardingError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                      Clinic / Hospital Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={clinicName}
                      onChange={(e) => setClinicName(e.target.value)}
                      placeholder="e.g. City Health Medical Center"
                      className="w-full px-3 py-1.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                      Tagline / Subtitle
                    </label>
                    <input
                      type="text"
                      value={clinicTagline}
                      onChange={(e) => setClinicTagline(e.target.value)}
                      placeholder="e.g. Outpatient Care & Diagnostic Center"
                      className="w-full px-3 py-1.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={clinicPhone}
                      onChange={(e) => setClinicPhone(e.target.value)}
                      placeholder="+265 999 123 456"
                      className="w-full px-3 py-1.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={clinicEmail}
                      onChange={(e) => setClinicEmail(e.target.value)}
                      placeholder="info@clinic.mw"
                      className="w-full px-3 py-1.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                    Physical Address
                  </label>
                  <input
                    type="text"
                    value={clinicAddress}
                    onChange={(e) => setClinicAddress(e.target.value)}
                    placeholder="e.g. Area 3, Lilongwe, Malawi"
                    className="w-full px-3 py-1.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1.5">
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
                        className={`p-2 rounded-[10px] border flex flex-col items-center gap-1 transition-all text-[11px] cursor-pointer ${
                          logoPlaceholderType === item.type 
                            ? 'border-[#7c5cf0] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] font-semibold shadow-xs' 
                            : 'border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141]'
                        }`}
                      >
                        <item.icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                <h2 className="text-base font-bold font-headline text-[#1a1d33] dark:text-white flex items-center gap-2">
                  <Coins className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                  Currency &amp; Patient ID Numbering
                </h2>
                <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                  Configure the primary currency for pricing, billings, and the prefix for automatic patient IDs.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                    Default Currency *
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] outline-none"
                  >
                    {COMMON_CURRENCIES.map(curr => (
                      <option key={curr.code} value={curr.code}>{curr.label}</option>
                    ))}
                    <option value="OTHER">Custom Currency...</option>
                  </select>
                </div>

                {currency === 'OTHER' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                      Custom Currency Code
                    </label>
                    <input
                      type="text"
                      value={customCurrency}
                      onChange={(e) => setCustomCurrency(e.target.value.toUpperCase())}
                      placeholder="e.g. MWK, EUR, CAD"
                      className="w-full px-3 py-1.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                    Patient ID Prefix *
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      value={patientIdPrefix}
                      onChange={(e) => setPatientIdPrefix(e.target.value.trim().toUpperCase())}
                      placeholder="e.g. P, CLI, OPD"
                      className="w-28 px-3 py-1.5 text-xs font-mono font-bold rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] outline-none"
                    />
                    <span className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
                      New patients will be numbered: <strong className="font-mono text-[#5b3fd0] dark:text-[#c4b5fd]">{patientIdPrefix || 'P'}-1001</strong>, <strong className="font-mono text-[#5b3fd0] dark:text-[#c4b5fd]">{patientIdPrefix || 'P'}-1002</strong>...
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                <h2 className="text-base font-bold font-headline text-[#1a1d33] dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                  Primary Administrator Account
                </h2>
                <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                  Set up your main administrative credentials to manage staff, departments, and financial records.
                </p>
              </div>

              <div className="space-y-2.5">
                {onboardingError && (
                  <div className="p-2.5 rounded-[10px] bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold">
                    {onboardingError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="e.g. Dr. Kondwani Banda"
                    className="w-full px-3 py-1.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                      Username *
                    </label>
                    <input
                      type="text"
                      required
                      value={adminUsername}
                      onChange={(e) => setAdminUsername(e.target.value.replace(/\s+/g, ''))}
                      placeholder="Kasinja"
                      className="w-full px-3 py-1.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                      Password *
                    </label>
                    <input
                      type="password"
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-1.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@clinic.mw"
                      className="w-full px-3 py-1.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value)}
                      placeholder="+265 999 100 200"
                      className="w-full px-3 py-1.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:ring-2 focus:ring-[#7c5cf0] outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-3 border-t border-[#d9dcee] dark:border-[#2c3262]">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(prev => (prev - 1) as any)}
                className="px-4 py-1.5 text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] rounded-[10px] flex items-center gap-1.5 transition-colors cursor-pointer"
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
                className="px-5 py-2 text-xs font-semibold bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] flex items-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                Next Step
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] flex items-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Complete Setup &amp; Launch Clinic
              </button>
            )}
          </div>
        </form>

      </div>
    </div>
  );
};
