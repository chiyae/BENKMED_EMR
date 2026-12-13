import React from 'react';
import { ClinicSettings } from '../types';
import { 
  HeartPulse, 
  Plus, 
  Stethoscope, 
  ShieldAlert, 
  Building2,
  Printer
} from 'lucide-react';

interface ClinicLogoProps {
  settings?: ClinicSettings;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showText?: boolean;
  subtextColor?: string;
}

export function ClinicLogo({ 
  settings, 
  size = 'md', 
  className = '', 
  showText = false,
  subtextColor = 'text-slate-400'
}: ClinicLogoProps) {
  const logoUrl = settings?.logoUrl;
  const logoType = settings?.logoPlaceholderType || 'heart';
  const clinicName = settings?.clinicName || 'MediCore OPD Clinic';

  // Size configurations
  const dimensions = {
    xs: { box: 'w-6 h-6 rounded-md', icon: 'w-3.5 h-3.5', text: 'text-xs' },
    sm: { box: 'w-8 h-8 rounded-lg', icon: 'w-4 h-4', text: 'text-xs font-bold' },
    md: { box: 'w-10 h-10 rounded-xl', icon: 'w-5 h-5', text: 'text-sm font-bold' },
    lg: { box: 'w-12 h-12 rounded-2xl', icon: 'w-6 h-6', text: 'text-base font-extrabold' },
    xl: { box: 'w-16 h-16 rounded-2xl', icon: 'w-8 h-8', text: 'text-xl font-black' },
  }[size];

  // Placeholder Icon Selector
  const renderPlaceholderIcon = () => {
    switch (logoType) {
      case 'cross':
        return <Plus className={`${dimensions.icon} text-white stroke-[3]`} />;
      case 'caduceus':
        return <Stethoscope className={`${dimensions.icon} text-white`} />;
      case 'shield':
        return <ShieldAlert className={`${dimensions.icon} text-white`} />;
      case 'hospital':
        return <Building2 className={`${dimensions.icon} text-white`} />;
      case 'heart':
      default:
        return <HeartPulse className={`${dimensions.icon} text-white animate-pulse`} />;
    }
  };

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {logoUrl ? (
        <div className={`${dimensions.box} bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-1 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden`}>
          <img 
            src={logoUrl} 
            alt={`${clinicName} Logo`} 
            className="max-w-full max-h-full object-contain"
            onError={(e) => {
              // Fallback to placeholder if image link breaks
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
        </div>
      ) : (
        <div className={`${dimensions.box} bg-blue-600 text-white flex items-center justify-center font-bold shadow-md shadow-blue-200 shrink-0`}>
          {renderPlaceholderIcon()}
        </div>
      )}

      {showText && (
        <div className="overflow-hidden">
          <span className={`${dimensions.text} text-slate-900 dark:text-slate-100 tracking-tight block truncate`}>
            {clinicName}
          </span>
          {settings?.clinicTagline && (
            <span className={`text-[10px] ${subtextColor} block truncate font-sans`}>
              {settings.clinicTagline}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

interface PrintHeaderProps {
  settings?: ClinicSettings;
  documentTitle?: string;
  docNumber?: string;
  docDate?: string;
  className?: string;
}

export function PrintHeader({
  settings,
  documentTitle = 'OFFICIAL MEDICAL RECORD',
  docNumber,
  docDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
  className = ''
}: PrintHeaderProps) {
  const logoUrl = settings?.logoUrl;
  const logoType = settings?.logoPlaceholderType || 'heart';
  const clinicName = settings?.clinicName || 'MediCore OPD Community Clinic';
  const address = settings?.clinicAddress || 'P.O. Box 30201, Capital City, Lilongwe, Malawi';
  const phone = settings?.clinicPhone || '+265 1 772 000 / +265 999 123 456';
  const email = settings?.clinicEmail || 'info@clinic.mw';
  const tagline = settings?.clinicTagline || 'Outpatient & Emergency Medical Center';

  const renderPlaceholderIcon = () => {
    switch (logoType) {
      case 'cross':
        return <Plus className="w-8 h-8 text-white stroke-[3]" />;
      case 'caduceus':
        return <Stethoscope className="w-8 h-8 text-white" />;
      case 'shield':
        return <ShieldAlert className="w-8 h-8 text-white" />;
      case 'hospital':
        return <Building2 className="w-8 h-8 text-white" />;
      case 'heart':
      default:
        return <HeartPulse className="w-8 h-8 text-white" />;
    }
  };

  return (
    <div className={`border-b-2 border-slate-900 pb-4 mb-5 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        
        {/* Left: Clinic Logo Placeholder & Info */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl border border-slate-300 dark:border-slate-600 p-1 bg-white dark:bg-slate-700 flex items-center justify-center shrink-0 shadow-2xs">
            {logoUrl ? (
              <img 
                src={logoUrl} 
                alt="Clinic Logo" 
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <div className="w-full h-full bg-blue-700 text-white rounded-lg flex flex-col items-center justify-center p-1 text-center">
                {renderPlaceholderIcon()}
                <span className="text-[7px] font-mono font-extrabold uppercase mt-0.5 tracking-tighter">LOGO</span>
              </div>
            )}
          </div>

          <div>
            <h1 className="text-lg font-black text-slate-900 tracking-tight uppercase leading-tight">
              {clinicName}
            </h1>
            <p className="text-[11px] font-bold text-blue-800 font-mono uppercase">
              {tagline}
            </p>
            <p className="text-[10px] text-slate-600 mt-0.5 font-sans leading-snug">
              {address} • Tel: {phone}
            </p>
            <p className="text-[10px] text-slate-500 font-sans">
              Email: {email}
            </p>
          </div>
        </div>

        {/* Right: Document Badge & Reference */}
        <div className="text-left sm:text-right font-mono shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200">
          <div className="inline-block px-3 py-1 bg-blue-900 text-white font-extrabold text-xs rounded-lg uppercase tracking-wider mb-1 shadow-2xs">
            {documentTitle}
          </div>
          {docNumber && (
            <p className="text-xs font-bold text-slate-800">
              Ref No: <span className="font-mono">{docNumber}</span>
            </p>
          )}
          <p className="text-[10px] text-slate-500">
            Date: {docDate}
          </p>
        </div>

      </div>
    </div>
  );
}
