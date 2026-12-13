import React from 'react';
import { FamilyPlanningClient, FamilyPlanningVisit, Patient, ClinicSettings } from '../types';
import { PrintHeader } from './ClinicLogo';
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
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-3xl w-full p-6 space-y-5 shadow-2xl border border-slate-200 dark:border-slate-700 my-8 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Top Control Bar */}
        <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-700 pb-3.5 no-print">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 flex items-center justify-center font-bold">
              <HeartHandshake className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Family Planning Client Health Passport Card
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Reg #{client.clientNumber || client.id} • {client.patientName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Client Card</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* PRINT CONTAINER BODY */}
        {/* ========================================================================= */}
        <div id="fp-client-print-sheet" className="print-container bg-white text-black p-6 sm:p-8 rounded-2xl border-2 border-slate-300 shadow-sm font-sans space-y-5 text-left">
          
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
                    <th className="p-2">Nurse / Officer</th>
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
                      <td className="p-2 text-[10px] text-slate-600">{v.recordedBy || 'FP Nurse'}</td>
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
              <p className="mt-1 font-bold text-black">Family Planning Nurse In-Charge</p>
              <p className="text-[11px] text-slate-600">Reproductive Health Department</p>
            </div>
            <div className="text-right">
              <div className="border border-dashed border-slate-400 h-16 w-32 ml-auto rounded flex items-center justify-center text-[9px] text-slate-400 uppercase font-mono">
                FP Clinic Official Stamp
              </div>
              <p className="mt-1 text-[10px] text-slate-500 font-mono">Verified: {dateStr}</p>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print FP Passport Card</span>
          </button>
        </div>

      </div>
    </div>
  );
}
