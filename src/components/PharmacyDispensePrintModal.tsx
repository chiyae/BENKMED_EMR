import React, { useEffect, useState } from 'react';
import { Prescription, Patient, ClinicSettings } from '../types';
import { PrintHeader } from './ClinicLogo';
import { displayStaffName } from '../utils/displayStaffName';
import { 
  Printer, 
  X, 
  Pill, 
  CheckCircle, 
  ShoppingBag, 
  Calendar, 
  User, 
  Tag, 
  Clock 
} from 'lucide-react';

interface PharmacyDispensePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  prescription: Prescription | null;
  patient: Patient | null;
  clinicSettings?: ClinicSettings;
  pharmacistName?: string;
  currency?: string;
  initialFormat?: 'voucher' | 'labels';
}

export default function PharmacyDispensePrintModal({
  isOpen,
  onClose,
  prescription,
  patient,
  clinicSettings,
  pharmacistName = 'Not recorded',
  currency = 'MWK',
  initialFormat = 'voucher'
}: PharmacyDispensePrintModalProps) {
  const [printFormat, setPrintFormat] = useState<'voucher' | 'labels'>(initialFormat);

  useEffect(() => {
    if (isOpen) {
      setPrintFormat(initialFormat);
    }
  }, [isOpen, initialFormat, prescription?.id]);

  if (!isOpen || !prescription || !patient) return null;

  const dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 print:p-0 print:bg-white">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-3xl w-full shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 print:max-h-none print:overflow-visible print:border-none print:shadow-none print:bg-white">
        
        {/* Top Header Controls (Hidden during print) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-3.5 shrink-0 no-print">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center font-bold">
              <Pill className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1a1d33] dark:text-white">
                Pharmacy Medication Dispensation
              </h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums">
                Rx #{prescription.id} • Patient: {patient.name} ({patient.id})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-bold rounded-[10px] shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print {printFormat === 'voucher' ? 'Dispense Voucher' : 'Drug Stickers'}</span>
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

        {/* Format Selector (Hidden during print) */}
        <div className="px-5 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] shrink-0 no-print">
          <div className="flex gap-1.5 bg-white dark:bg-[#151a33] p-1 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPrintFormat('voucher')}
              className={`flex-1 py-1.5 px-3 rounded-[8px] transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                printFormat === 'voucher'
                  ? 'bg-[#7c5cf0] text-white shadow-xs font-bold'
                  : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Official Dispensation Slip / Patient Copy (A4 / Letter)</span>
            </button>

            <button
              type="button"
              onClick={() => setPrintFormat('labels')}
              className={`flex-1 py-1.5 px-3 rounded-[8px] transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                printFormat === 'labels'
                  ? 'bg-[#7c5cf0] text-white shadow-xs font-bold'
                  : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Medication Box / Bottle Label Stickers</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* PRINT CONTAINER BODY */}
        {/* ========================================================================= */}
        <div className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-5 bg-[#f4f5fb] dark:bg-[#0b0e1f] print:p-0 print:bg-white print:overflow-visible">
        <div id="pharmacy-print-sheet" className="print-container bg-white text-black p-6 sm:p-8 rounded-2xl border-2 border-slate-300 shadow-sm font-sans space-y-5 text-left print:border-none print:shadow-none">
          
          {/* FORMAT 1: FULL DISPENSATION VOUCHER */}
          {printFormat === 'voucher' && (
            <div className="space-y-5">
              <PrintHeader
                settings={clinicSettings}
                documentTitle="PHARMACY DISPENSATION SLIP & PATIENT RECEIPT"
                docNumber={`DSP-${prescription.id.replace('RX-', '')}`}
                docDate={dateStr}
              />

              {/* Patient and Prescription Header */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-300 text-xs font-mono">
                <div>
                  <span className="text-slate-500 uppercase text-[9px] block">Patient Name</span>
                  <strong className="text-black text-sm block truncate">{patient.name}</strong>
                </div>
                <div>
                  <span className="text-slate-500 uppercase text-[9px] block">Patient ID / Age</span>
                  <span className="text-black font-bold block">{patient.id} ({patient.age}Y • {patient.gender[0]})</span>
                </div>
                <div>
                  <span className="text-slate-500 uppercase text-[9px] block">Prescribed By</span>
                  <span className="text-black font-semibold block">{displayStaffName(prescription.prescribedBy)}</span>
                </div>
                <div>
                  <span className="text-slate-500 uppercase text-[9px] block">Dispensed By / Time</span>
                  <span className="text-black font-semibold block">{pharmacistName} • {timeStr}</span>
                </div>
              </div>

              {/* Medications Table */}
              <div className="space-y-2">
                <div className="flex justify-between items-center border-b-2 border-black pb-1">
                  <span className="text-xs font-black uppercase font-mono tracking-widest">
                    Dispensed Pharmaceuticals & Instructions
                  </span>
                  <span className="text-[10px] font-mono font-bold text-slate-600">
                    {prescription.medications.length} medication line(s)
                  </span>
                </div>

                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b-2 border-black text-[10px] font-mono text-slate-800 font-bold uppercase">
                      <th className="p-2 w-8">#</th>
                      <th className="p-2">Drug Name & Dosage</th>
                      <th className="p-2">Frequency & Regimen</th>
                      <th className="p-2">Duration</th>
                      <th className="p-2 text-right">Qty Dispensed</th>
                      <th className="p-2">Pharmacy Usage Instructions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300 text-xs">
                    {prescription.medications.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-2 font-mono font-bold text-slate-600">{idx + 1}.</td>
                        <td className="p-2 font-bold text-black">
                          {item.drugName} <span className="text-purple-900 font-mono text-[11px]">({item.dosage})</span>
                        </td>
                        <td className="p-2 font-mono font-semibold">{item.frequency}</td>
                        <td className="p-2 font-mono">{item.duration}</td>
                        <td className="p-2 font-mono font-black text-right text-emerald-900">
                          {item.qtyDispensed || item.qtyPrescribed}
                        </td>
                        <td className="p-2 text-slate-800 italic">
                          {item.instructions || 'Take as instructed on medicine packaging'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Important Patient Safety Notice */}
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-300 text-xs text-amber-950 space-y-1">
                <strong className="block text-[10px] uppercase font-mono text-amber-800 tracking-wider">
                  Important Patient Safety & Medication Storage Instructions
                </strong>
                <p className="text-[11px] leading-snug">
                  • Complete the entire prescribed course of medications even if you feel improved.<br />
                  • Store all medicines in a cool, dry place out of reach of children and direct sunlight.<br />
                  • Contact the clinic or pharmacist immediately if you experience adverse reactions or allergic symptoms.
                </p>
              </div>

              {/* Signatures */}
              <div className="pt-8 border-t-2 border-slate-900 grid grid-cols-2 gap-8 text-xs font-sans">
                <div>
                  <p className="border-b border-slate-400 pb-10"></p>
                  <p className="mt-1 font-bold text-black">{displayStaffName(pharmacistName)}</p>
                  <p className="text-[11px] text-slate-600">Dispensed by</p>
                </div>
                <div>
                  <p className="border-b border-slate-400 pb-10"></p>
                  <p className="mt-1 font-bold text-black">{patient.name} / Representative</p>
                  <p className="text-[11px] text-slate-600">Patient Receipt Confirmation Signature</p>
                </div>
              </div>
            </div>
          )}

          {/* FORMAT 2: MEDICATION BOTTLE & BAG STICKER LABELS */}
          {printFormat === 'labels' && (
            <div className="space-y-4">
              <div className="border-b-2 border-black pb-2 text-center">
                <h2 className="font-bold text-base uppercase">{clinicSettings?.clinicName || 'MediCore OPD Clinic'}</h2>
                <p className="text-xs text-slate-600 font-mono">Pharmacy Unit • Medication Container Labels</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {prescription.medications.map((item, idx) => (
                  <div key={idx} className="p-3.5 border-2 border-black rounded-xl bg-white space-y-1.5 font-mono text-xs text-black">
                    <div className="flex justify-between items-start border-b border-slate-400 pb-1">
                      <strong className="text-[10px] uppercase truncate max-w-[150px]">{clinicSettings?.clinicName || 'Clinic'}</strong>
                      <span className="text-[9px] font-bold">{dateStr}</span>
                    </div>

                    <p className="font-bold text-sm text-black uppercase">{patient.name}</p>
                    <p className="text-[10px] text-slate-700 font-bold">OPD ID: {patient.id} • Rx #{prescription.id}</p>

                    <div className="p-1.5 bg-slate-100 rounded border border-slate-300 my-1">
                      <strong className="text-xs block text-purple-950 font-sans">{item.drugName} {item.dosage}</strong>
                      <span className="text-[11px] font-black text-black block">{item.frequency} x {item.duration}</span>
                      <span className="text-[10px] text-slate-700 block">Total Qty: {item.qtyDispensed || item.qtyPrescribed}</span>
                    </div>

                    <p className="text-[10px] italic text-slate-900 border-t border-slate-300 pt-1">
                      &quot;{item.instructions || 'Take as directed by doctor'}&quot;
                    </p>

                    <div className="text-[8px] text-slate-500 uppercase flex justify-between pt-0.5">
                      <span>Keep away from children</span>
                      <span>Disp: {pharmacistName.slice(0, 15)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
        </div>

        {/* Modal Footer Controls (Hidden during print) */}
        <div className="flex justify-end gap-2.5 px-5 py-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-t border-[#d9dcee] dark:border-[#2c3262] shrink-0 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-bold hover:bg-white dark:hover:bg-[#1b2141] cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print {printFormat === 'voucher' ? 'Slip' : 'Labels'}</span>
          </button>
        </div>

      </div>
    </div>
  );
}
