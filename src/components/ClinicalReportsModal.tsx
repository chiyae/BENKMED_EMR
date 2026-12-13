import React from 'react';
import ClinicalReportsView, { ClinicalReportsViewProps } from './ClinicalReportsView';
import { X } from 'lucide-react';

export interface ClinicalReportsModalProps extends ClinicalReportsViewProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ClinicalReportsModal({
  isOpen,
  onClose,
  ...props
}: ClinicalReportsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white dark:bg-slate-800">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-6xl w-full p-4 sm:p-6 space-y-5 shadow-2xl border border-indigo-200 dark:border-indigo-900 animate-in fade-in zoom-in-95 duration-150 my-4 max-h-[92vh] flex flex-col print:border-none print:shadow-none print:max-w-full print:max-h-none print:my-0">
        <div className="flex justify-end print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer dark:text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 pr-1">
          <ClinicalReportsView {...props} onBack={onClose} />
        </div>
      </div>
    </div>
  );
}

export { default as ClinicalReportsView } from './ClinicalReportsView';
