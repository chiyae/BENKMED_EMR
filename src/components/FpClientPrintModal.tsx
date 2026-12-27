import React from 'react';
import { FamilyPlanningClient, FamilyPlanningVisit, Patient, ClinicSettings } from '../types';
import { PrintHeader } from './ClinicLogo';
import { displayStaffName } from '../utils/displayStaffName';
import { 
  Printer, 
  X, 
  HeartHandshake, 
  Calendar, 
  User, 
  Activity, 
  CheckCircle,
  FileText,
  Baby
} from 'lucide-react';

interface FpClientPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: FamilyPlanningClient | null;
  visits?: FamilyPlanningVisit[];
  clinicSettings?: ClinicSettings;
  currency?: string;
}

export default function FpClientPrintModal({
  isOpen,
  onClose,
  client,
  visits = [],
  clinicSettings,
  currency = 'MWK'
}: FpClientPrintModalProps) {
  if (!isOpen || !client) return null;

  const clientVisits = visits.filter(v => v.fpClientId === client.id || v.patientId === client.patientId);
  const dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 print:p-0 print:bg-white">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-3xl w-full shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 print:max-h-none print:overflow-visible print:border-none print:shadow-none print:bg-white">
        
        {/* Top Control Bar */}
        <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-3.5 shrink-0 no-print">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center font-bold">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1a1d33] dark:text-white">
                Family Planning Client Health Passport Card
              </h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums">
                Reg #{client.clientNumber || client.id} • {client.patientName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-semibold rounded-[10px] shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Client Card</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white rounded-[10px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* PRINT CONTAINER BODY */}
        {/* ========================================================================= */}
        <div className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-5 bg-[#f4f5fb] dark:bg-[#0b0e1f] print:p-0 print:bg-white print:overflow-visible">
        <div id="fp-client-print-sheet" className="print-container bg-white text-black p-6 sm:p-8 rounded-2xl border-2 border-slate-300 shadow-sm font-sans space-y-5 text-left print:border-none print:shadow-none">
          
          <PrintHeader
            settings={clinicSettings}
            documentTitle="FAMILY PLANNING & REPRODUCTIVE HEALTH CLIENT CARD"
            docNumber={`FP-${client.clientNumber || client.id}`}
            docDate={dateStr}
          />

          {/* Client Details Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-300 text-xs font-mono">
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">Client Full Name</span>
              <strong className="text-black text-sm block truncate">{client.patientName}</strong>
            </div>
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">FP Reg # / Age</span>
              <span className="text-black font-bold block">{client.clientNumber || client.id} ({client.age}Y)</span>
            </div>
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">Current Method</span>
              <strong className="text-teal-900 block font-bold">{client.currentMethod}</strong>
            </div>
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">Next Resupply / Visit</span>
              <strong className="text-teal-900 block font-black">{client.nextVisitDate}</strong>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 px-3.5 py-2 bg-teal-50 rounded-xl border border-teal-200 text-xs font-mono">
            <div>Parity: <strong>P{client.parityCount ?? 0} (LMP: {client.lmpDate || 'Regular'})</strong></div>
            <div>Client Type: <strong>{client.clientCategory || 'New'}</strong></div>
            <div>Batch/Lot #: <strong>{client.lotNumber || 'Standard'}</strong></div>
            <div>HIV Status: <strong>{client.hivStatus || 'Neg'}</strong></div>
          </div>

          {/* Visit History Table */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b-2 border-black pb-1 font-mono">
              Contraceptive Administration & Resupply Log
            </h4>

            {clientVisits.length === 0 ? (
              <div className="p-4 text-center text-slate-500 text-xs font-mono border border-dashed border-slate-300 rounded-lg">
                No past visit records logged yet.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b-2 border-black text-[10px] font-mono text-slate-800 font-bold uppercase">
                    <th className="p-2">Visit Date</th>
                    <th className="p-2">Method Administered</th>
                    <th className="p-2">Quantity / Units</th>
                    <th className="p-2">BP / Weight</th>
                    <th className="p-2">Lot / Batch</th>
                    <th className="p-2">Next Appointment</th>
                    <th className="p-2">Recorded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300 text-xs font-mono">
                  {clientVisits.map((v, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-2">{v.visitDate?.slice(0, 10)}</td>
                      <td className="p-2 font-bold font-sans">{v.methodGiven}</td>
                      <td className="p-2">{v.quantityDispensed || 1} {v.unit || 'dose'}</td>
                      <td className="p-2">{v.bpSystolic ? `${v.bpSystolic}/${v.bpDiastolic}` : '-'} • {v.weightKg ? `${v.weightKg}kg` : '-'}</td>
                      <td className="p-2">{v.lotNumber || '-'}</td>
                      <td className="p-2 font-bold text-teal-900">{v.nextVisitDate}</td>
                      <td className="p-2 text-[10px] text-slate-600">{displayStaffName(v.recordedBy)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Guidance */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-300 text-xs space-y-1">
            <strong className="block text-[10px] uppercase font-mono text-slate-700">Client Care & Follow-Up Advice</strong>
            <p className="text-[11px] text-slate-700">
              • Keep this health passport safe and bring it along to each visit.<br />
              • If experiencing irregular bleeding, headaches, or questions, return to the clinic at any time.<br />
              • Dual protection with condoms is recommended to prevent sexually transmitted infections (STIs/HIV).
            </p>
          </div>

          {/* Signatures */}
          <div className="pt-8 border-t-2 border-slate-900 grid grid-cols-2 gap-8 text-xs font-sans">
            <div>
              <p className="border-b border-slate-400 pb-10"></p>
              <p className="mt-1 font-bold text-black">Signature</p>
              <p className="text-[11px] text-slate-600">Date</p>
            </div>
            <div className="text-right">
              <div className="border border-dashed border-slate-400 h-16 w-32 ml-auto rounded flex items-center justify-center text-[9px] text-slate-400 uppercase font-mono">
                FP Clinic Official Stamp
              </div>
              <p className="mt-1 text-[10px] text-slate-500 font-mono">Verified: {dateStr}</p>
            </div>
          </div>

        </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2.5 px-5 py-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-t border-[#d9dcee] dark:border-[#2c3262] shrink-0 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-semibold hover:bg-white dark:hover:bg-[#1b2141] cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-semibold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print FP Passport Card</span>
          </button>
        </div>

      </div>
    </div>
  );
}
