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
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-3 print:p-0 print:bg-white">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-6xl w-full p-4 sm:p-5 space-y-4 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] flex flex-col overflow-hidden print:border-none print:shadow-none print:max-w-full print:max-h-none print:overflow-visible print:p-0">
        <div className="flex justify-end shrink-0 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white rounded-[10px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto min-h-0 flex-1 pr-1 print:overflow-visible">
          <ClinicalReportsView {...props} onBack={onClose} />
        </div>
      </div>
    </div>
  );
}

export { default as ClinicalReportsView } from './ClinicalReportsView';
