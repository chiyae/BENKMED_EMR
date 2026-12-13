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
    iconBg: 'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400',
    shieldClass: 'text-purple-600',
    focusBorderClass: 'focus:outline-purple-600',
    customClass: 'border-purple-400 bg-purple-50 dark:bg-purple-950/60 text-purple-900 dark:text-purple-200',
    resetClass: 'text-purple-600 hover:underline',
    submitClass: 'bg-purple-600 hover:bg-purple-700',
  },
  procedure: {
    title: 'Edit Procedure Tariffs',
    priceLabel: 'Standard Cash Price',
    submitLabel: 'Save Procedure Tariffs',
    emptyHint: 'Leave blank to use provider markup',
    iconBg: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400',
    shieldClass: 'text-rose-600',
    focusBorderClass: 'focus:outline-rose-600',
    customClass: 'border-rose-400 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200',
    resetClass: 'text-rose-600 hover:underline',
    submitClass: 'bg-rose-600 hover:bg-rose-700',
  },
  lab: {
    title: 'Edit Lab Test Tariffs',
    priceLabel: 'Standard Non-Insured Cash Fee',
    submitLabel: 'Save Lab Tariffs',
    emptyHint: 'Leave blank for auto provider markup',
    iconBg: 'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400',
    shieldClass: 'text-purple-600',
    focusBorderClass: 'focus:outline-purple-600',
    customClass: 'border-purple-400 bg-purple-50 dark:bg-purple-950/60 text-purple-900 dark:text-purple-200',
    resetClass: 'text-purple-600 hover:underline',
    submitClass: 'bg-purple-600 hover:bg-purple-700',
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
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl max-w-lg w-full p-6 space-y-5 animate-scale-up max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-xl ${meta.iconBg}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-headline font-bold text-base text-foreground">{meta.title}</h3>
              <p className="text-xs text-muted-foreground font-code">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 overflow-y-auto pr-1">
          <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 space-y-2">
            <label className="block text-xs font-code font-bold text-emerald-900 dark:text-emerald-200 uppercase">
              {meta.priceLabel} ({currencyLabel}) *
            </label>
            <input
              type="number"
              step="any"
              min="0"
              required
              value={price}
              onChange={(e) => onPriceChange(e.target.value)}
              className="w-full text-sm font-code font-bold border border-emerald-300 dark:border-emerald-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 text-foreground focus:outline-emerald-600"
            />
            {meta.priceHint && (
              <p className="text-[11px] text-emerald-800 dark:text-emerald-300">{meta.priceHint}</p>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-code font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className={`w-4 h-4 ${meta.shieldClass}`} />
                Insurance Scheme Agreed Rates
              </h4>
              <span className="text-[10px] text-muted-foreground">{meta.emptyHint}</span>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {insuranceProviders
                .filter((p) => p.status === 'active' && p.id !== 'INS-CASH')
                .map((prov) => {
                  const customVal = tariffs[prov.id];
                  const autoTariff = Math.round((parseFloat(price) || 0) * (1 + prov.defaultMarkupPercent / 100));
                  const isCustom = customVal !== undefined && customVal !== '';

                  return (
                    <div
                      key={prov.id}
                      className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      <div>
                        <p className="font-bold text-foreground">{prov.name}</p>
                        <p className="text-[10px] text-muted-foreground font-code">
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
                          className={`w-32 text-xs font-code font-bold text-right border rounded-xl px-2.5 py-1.5 ${meta.focusBorderClass} ${
                            isCustom
                              ? meta.customClass
                              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-foreground'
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

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-2 rounded-xl text-white text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5 ${meta.submitClass}`}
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
    iconBg: 'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400',
    focusBorderClass: 'focus:outline-purple-600',
    submitClass: 'bg-purple-600 hover:bg-purple-700',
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
    iconBg: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400',
    focusBorderClass: 'focus:outline-rose-600',
    submitClass: 'bg-rose-600 hover:bg-rose-700',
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
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl max-w-lg w-full p-6 space-y-5 animate-scale-up max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-xl ${meta.iconBg}`}>
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-headline font-bold text-base text-foreground">{meta.title}</h3>
              <p className="text-xs text-muted-foreground">{meta.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-code font-bold text-slate-700 dark:text-slate-300 uppercase">
                {meta.nameLabel}
              </label>
              <input
                type="text"
                required
                placeholder={meta.namePlaceholder}
                value={name}
                onChange={(e) => onNameChange(e.target.value)}
                className={`w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-foreground ${meta.focusBorderClass}`}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-code font-bold text-slate-700 dark:text-slate-300 uppercase">
                {meta.codeLabel}
              </label>
              <input
                type="text"
                placeholder={meta.codePlaceholder}
                value={code}
                onChange={(e) => onCodeChange(e.target.value)}
                className={`w-full text-xs font-code font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-foreground uppercase ${meta.focusBorderClass}`}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-code font-bold text-emerald-700 dark:text-emerald-400 uppercase">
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
              className="w-full text-xs font-code font-bold border border-emerald-300 dark:border-emerald-700 rounded-xl px-3 py-2 bg-emerald-50/40 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 focus:outline-emerald-600"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-code font-bold text-slate-700 dark:text-slate-300 uppercase">
              {meta.descLabel}
            </label>
            <textarea
              rows={2}
              placeholder={meta.descPlaceholder}
              value={desc}
              onChange={(e) => onDescChange(e.target.value)}
              className={`w-full text-xs border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 bg-slate-50 dark:bg-slate-900 text-foreground ${meta.focusBorderClass}`}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-2 rounded-xl text-white text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5 ${meta.submitClass}`}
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
