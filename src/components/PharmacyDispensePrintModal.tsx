import React, { useState } from 'react';
import { Prescription, Patient, ClinicSettings } from '../types';
import { PrintHeader } from './ClinicLogo';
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
}

export default function PharmacyDispensePrintModal({
  isOpen,
  onClose,
  prescription,
  patient,
  clinicSettings,
  pharmacistName = 'Registered Pharmacist',
  currency = 'MWK'
}: PharmacyDispensePrintModalProps) {
  const [printFormat, setPrintFormat] = useState<'voucher' | 'labels'>('voucher');

  if (!isOpen || !prescription || !patient) return null;

  const dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-3xl w-full p-6 space-y-5 shadow-2xl border border-slate-200 dark:border-slate-700 my-8 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Top Header Controls (Hidden during print) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-3.5 no-print">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold">
              <Pill className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Pharmacy Medication Dispensation
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Rx #{prescription.id} • Patient: {patient.name} ({patient.id})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print {printFormat === 'voucher' ? 'Dispense Voucher' : 'Drug Stickers'}</span>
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

        {/* Format Selector (Hidden during print) */}
        <div className="flex gap-2 bg-slate-100 dark:bg-slate-900/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold no-print">
          <button
            type="button"
            onClick={() => setPrintFormat('voucher')}
            className={`flex-1 py-1.5 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              printFormat === 'voucher'
                ? 'bg-purple-600 text-white shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Official Dispensation Slip / Patient Copy (A4 / Letter)</span>
          </button>

          <button
            type="button"
            onClick={() => setPrintFormat('labels')}
            className={`flex-1 py-1.5 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              printFormat === 'labels'
                ? 'bg-purple-600 text-white shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Medication Box / Bottle Label Stickers</span>
          </button>
        </div>

        {/* ========================================================================= */}
        {/* PRINT CONTAINER BODY */}
        {/* ========================================================================= */}
        <div id="pharmacy-print-sheet" className="print-container bg-white text-black p-6 sm:p-8 rounded-2xl border-2 border-slate-300 shadow-sm font-sans space-y-5 text-left">
          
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
                  <span className="text-black font-semibold block">{prescription.prescribedBy || 'Doctor'}</span>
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
                  <p className="mt-1 font-bold text-black">{pharmacistName}</p>
                  <p className="text-[11px] text-slate-600">Dispensing Pharmacist / Pharmacy Technician</p>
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

        {/* Modal Footer Controls (Hidden during print) */}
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
            className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print {printFormat === 'voucher' ? 'Slip' : 'Labels'}</span>
          </button>
        </div>

      </div>
    </div>
  );
}
