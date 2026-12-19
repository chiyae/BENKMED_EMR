import React from 'react';
import { Plus, Save, Scissors, ShieldCheck, Stethoscope, TestTube, X } from 'lucide-react';
import { InsuranceProvider } from '../../types';

export type TariffKind = 'consultation' | 'procedure' | 'lab';

interface EditTariffRateModalProps {
  kind: TariffKind;
  isOpen: boolean;
  subtitle: string;
  currencyLabel: string;
  price: string;
  onPriceChange: (value: string) => void;
  tariffs: Record<string, string>;
  onTariffsChange: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  insuranceProviders: InsuranceProvider[];
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

const EDIT_META: Record<TariffKind, {
  title: string;
  priceLabel: string;
  priceHint?: string;
  submitLabel: string;
  emptyHint: string;
  iconBg: string;
  shieldClass: string;
  focusBorderClass: string;
  customClass: string;
  resetClass: string;
  submitClass: string;
}> = {
  consultation: {
    title: 'Edit Consultation Tariffs',
    priceLabel: 'Standard Non-Insured Cash Price',
    priceHint: 'Baseline price applied to cash-paying patients.',
    submitLabel: 'Save Consultation Tariffs',
    emptyHint: 'Leave blank to use provider markup',
    iconBg: 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]',
    shieldClass: 'text-[#7c5cf0] dark:text-[#c4b5fd]',
    focusBorderClass: 'focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/40',
    customClass: 'border-[#7c5cf0] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]',
    resetClass: 'text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline',
    submitClass: 'bg-[#7c5cf0] hover:bg-[#6a48e0]',
  },
  procedure: {
    title: 'Edit Procedure Tariffs',
    priceLabel: 'Standard Cash Price',
    submitLabel: 'Save Procedure Tariffs',
    emptyHint: 'Leave blank to use provider markup',
    iconBg: 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]',
    shieldClass: 'text-[#7c5cf0] dark:text-[#c4b5fd]',
    focusBorderClass: 'focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/40',
    customClass: 'border-[#7c5cf0] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]',
    resetClass: 'text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline',
    submitClass: 'bg-[#7c5cf0] hover:bg-[#6a48e0]',
  },
  lab: {
    title: 'Edit Lab Test Tariffs',
    priceLabel: 'Standard Non-Insured Cash Fee',
    submitLabel: 'Save Lab Tariffs',
    emptyHint: 'Leave blank for auto provider markup',
    iconBg: 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]',
    shieldClass: 'text-[#7c5cf0] dark:text-[#c4b5fd]',
    focusBorderClass: 'focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/40',
    customClass: 'border-[#7c5cf0] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]',
    resetClass: 'text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline',
    submitClass: 'bg-[#7c5cf0] hover:bg-[#6a48e0]',
  },
};

export const EditTariffRateModal: React.FC<EditTariffRateModalProps> = ({
  kind,
  isOpen,
  subtitle,
  currencyLabel,
  price,
  onPriceChange,
  tariffs,
  onTariffsChange,
  insuranceProviders,
  onClose,
  onSubmit,
}) => {
  if (!isOpen) return null;
  const meta = EDIT_META[kind];
  const Icon = kind === 'consultation' ? Stethoscope : kind === 'procedure' ? Scissors : TestTube;

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 animate-fade-in">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-3xl w-full p-4 sm:p-5 space-y-3.5 animate-scale-up max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible flex flex-col">
        <div className="flex items-center justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className={`p-1.5 rounded-[10px] ${meta.iconBg}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-headline font-bold text-sm sm:text-base text-[#1a1d33] dark:text-white">{meta.title}</h3>
              <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-mono">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5 p-3.5 rounded-[12px] bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 space-y-2">
              <label className="block text-[11px] font-mono font-bold text-emerald-900 dark:text-emerald-200">
                {meta.priceLabel} ({currencyLabel}) *
              </label>
              <input
                type="number"
                step="any"
                min="0"
                required
                value={price}
                onChange={(e) => onPriceChange(e.target.value)}
                className="w-full text-sm font-mono tabular-nums font-bold border border-emerald-300 dark:border-emerald-700 rounded-[10px] px-3 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              {meta.priceHint && (
                <p className="text-[11px] text-emerald-800 dark:text-emerald-300 leading-snug">{meta.priceHint}</p>
              )}
            </div>

            <div className="lg:col-span-7 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-mono font-bold text-[#1a1d33] dark:text-[#e8eaf6] flex items-center gap-1.5">
                  <ShieldCheck className={`w-4 h-4 ${meta.shieldClass}`} />
                  Insurance Scheme Agreed Rates
                </h4>
                <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6]">{meta.emptyHint}</span>
              </div>

              <div className="space-y-1.5 max-h-[46vh] overflow-y-auto pr-1">
                {insuranceProviders
                  .filter((p) => p.status === 'active' && p.id !== 'INS-CASH')
                  .map((prov) => {
                    const customVal = tariffs[prov.id];
                    const autoTariff = Math.round((parseFloat(price) || 0) * (1 + prov.defaultMarkupPercent / 100));
                    const isCustom = customVal !== undefined && customVal !== '';

                    return (
                      <div
                        key={prov.id}
                        className="flex items-center justify-between px-2.5 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] leading-tight">{prov.name}</p>
                          <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums">
                            Auto: +{prov.defaultMarkupPercent}% ({currencyLabel} {autoTariff.toLocaleString()})
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            step="any"
                            min="0"
                            placeholder={autoTariff.toString()}
                            value={customVal || ''}
                            onChange={(e) => onTariffsChange((prev) => ({ ...prev, [prov.id]: e.target.value }))}
                            className={`w-28 text-xs font-mono tabular-nums font-bold text-right border rounded-[10px] px-2.5 py-1 ${meta.focusBorderClass} ${
                              isCustom
                                ? meta.customClass
                                : 'border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6]'
                            }`}
                          />
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() => {
                                const copy = { ...tariffs };
                                delete copy[prov.id];
                                onTariffsChange(copy);
                              }}
                              className={`text-[10px] cursor-pointer ${meta.resetClass}`}
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#d9dcee] dark:border-[#2c3262]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#4a5072] dark:text-[#b4bad6] text-xs font-bold hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-1.5 rounded-[10px] text-white text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5 ${meta.submitClass}`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>{meta.submitLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AddClinicalServiceModalProps {
  kind: 'consultation' | 'procedure';
  isOpen: boolean;
  currencyLabel: string;
  name: string;
  onNameChange: (value: string) => void;
  code: string;
  onCodeChange: (value: string) => void;
  price: string;
  onPriceChange: (value: string) => void;
  desc: string;
  onDescChange: (value: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

const ADD_META = {
  consultation: {
    title: 'Add Consultation Service',
    subtitle: 'Define custom consultation or clinical review service with insurance rates.',
    nameLabel: 'Service Name *',
    namePlaceholder: 'e.g. Pediatric Specialist Review',
    codeLabel: 'Service Code',
    codePlaceholder: 'e.g. CONS-PED-01',
    priceLabel: 'Standard Cash Price',
    pricePlaceholder: '1500',
    descLabel: 'Clinical Description',
    descPlaceholder: 'Clinical scope, eligible visit types, and doctor notes...',
    submitLabel: 'Register Service',
    iconBg: 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]',
    focusBorderClass: 'focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/40',
    submitClass: 'bg-[#7c5cf0] hover:bg-[#6a48e0]',
  },
  procedure: {
    title: 'Add Clinical Procedure',
    subtitle: 'Define minor surgical or clinical procedure and insurance rate matrix.',
    nameLabel: 'Procedure Name *',
    namePlaceholder: 'e.g. Ear Syringing / Lavage',
    codeLabel: 'Procedure Code',
    codePlaceholder: 'e.g. PROC-EAR-01',
    priceLabel: 'Standard Cash Rate',
    pricePlaceholder: '1000',
    descLabel: 'Procedure Scope / Description',
    descPlaceholder: 'Equipment required, clinical indications, and notes...',
    submitLabel: 'Register Procedure',
    iconBg: 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]',
    focusBorderClass: 'focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/40',
    submitClass: 'bg-[#7c5cf0] hover:bg-[#6a48e0]',
  },
} as const;

export const AddClinicalServiceModal: React.FC<AddClinicalServiceModalProps> = ({
  kind,
  isOpen,
  currencyLabel,
  name,
  onNameChange,
  code,
  onCodeChange,
  price,
  onPriceChange,
  desc,
  onDescChange,
  onClose,
  onSubmit,
}) => {
  if (!isOpen) return null;
  const meta = ADD_META[kind];

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 animate-fade-in">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-xl w-full p-4 sm:p-5 space-y-3.5 animate-scale-up max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible flex flex-col">
        <div className="flex items-center justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className={`p-1.5 rounded-[10px] ${meta.iconBg}`}>
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-headline font-bold text-sm sm:text-base text-[#1a1d33] dark:text-white">{meta.title}</h3>
              <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">{meta.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-mono font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
                {meta.nameLabel}
              </label>
              <input
                type="text"
                required
                placeholder={meta.namePlaceholder}
                value={name}
                onChange={(e) => onNameChange(e.target.value)}
                className={`w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] ${meta.focusBorderClass}`}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-mono font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
                {meta.codeLabel}
              </label>
              <input
                type="text"
                placeholder={meta.codePlaceholder}
                value={code}
                onChange={(e) => onCodeChange(e.target.value)}
                className={`w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] uppercase ${meta.focusBorderClass}`}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400">
              {meta.priceLabel} ({currencyLabel}) *
            </label>
            <input
              type="number"
              step="any"
              min="0"
              required
              placeholder={meta.pricePlaceholder}
              value={price}
              onChange={(e) => onPriceChange(e.target.value)}
              className="w-full text-xs font-mono tabular-nums font-bold border border-emerald-300 dark:border-emerald-700 rounded-[10px] px-3 py-1.5 bg-emerald-50/40 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-mono font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
              {meta.descLabel}
            </label>
            <textarea
              rows={2}
              placeholder={meta.descPlaceholder}
              value={desc}
              onChange={(e) => onDescChange(e.target.value)}
              className={`w-full text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] ${meta.focusBorderClass}`}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#4a5072] dark:text-[#b4bad6] text-xs font-bold hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-1.5 rounded-[10px] text-white text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5 ${meta.submitClass}`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{meta.submitLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
