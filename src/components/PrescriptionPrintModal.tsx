import React, { useState } from 'react';
import { Patient, PrescriptionItem, ClinicSettings, Vitals, Consultation } from '../types';
import { PrintHeader } from './ClinicLogo';
import { 
  Printer, 
  X, 
  FileText, 
  Pill, 
  Award, 
  Share2, 
  CheckCircle, 
  Calendar, 
  User, 
  Stethoscope, 
  Activity,
  Download
} from 'lucide-react';

export type DoctorPrintDocType = 'prescription' | 'medical_certificate' | 'encounter_summary' | 'referral_letter';

interface PrescriptionPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient: Patient | null;
  clinicSettings?: ClinicSettings;
  prescriptions?: PrescriptionItem[];
  diagnosis?: string;
  symptoms?: string;
  historyOfPresentingComplaint?: string;
  notes?: string;
  doctorName?: string;
  doctorRole?: string;
  vitals?: Vitals | null;
  consultation?: Consultation | null;
  currency?: string;
  defaultDocType?: DoctorPrintDocType;
  initialSickDays?: number;
}

export default function PrescriptionPrintModal({
  isOpen,
  onClose,
  patient,
  clinicSettings,
  prescriptions = [],
  diagnosis = '',
  symptoms = '',
  historyOfPresentingComplaint = '',
  notes = '',
  doctorName = 'Dr. Joseph Mwase',
  doctorRole = 'Medical Doctor / Clinical Officer',
  vitals,
  consultation,
  currency = 'MWK',
  defaultDocType = 'prescription',
  initialSickDays
}: PrescriptionPrintModalProps) {
  const [activeDocType, setActiveDocType] = useState<DoctorPrintDocType>(defaultDocType);

  // Sick certificate state
  const startingDays = initialSickDays && initialSickDays > 0 ? initialSickDays : (consultation?.sickOffDays && consultation.sickOffDays > 0 ? consultation.sickOffDays : 3);
  const [sickDays, setSickDays] = useState<number>(startingDays);
  const [sickStartDate, setSickStartDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [sickEndDate, setSickEndDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + startingDays);
    return d.toISOString().slice(0, 10);
  });
  const [sickReason, setSickReason] = useState<string>('Acute medical illness requiring rest and outpatient therapy.');
  const [fitForLightDuty, setFitForLightDuty] = useState<boolean>(false);

  // Referral note state
  const [referralFacility, setReferralFacility] = useState<string>('Kamuzu Central Hospital / Specialist Clinic');
  const [referralSpecialty, setReferralSpecialty] = useState<string>('Internal Medicine / General Surgery');
  const [referralReason, setReferralReason] = useState<string>('Further specialized clinical workup and definitive management.');

  if (!isOpen || !patient) return null;

  const effectiveDiagnosis = diagnosis || consultation?.diagnosis || 'Clinical Evaluation';
  const effectiveSymptoms = symptoms || consultation?.symptoms || 'N/A';
  const effectiveNotes = notes || consultation?.notes || '';
  const effectiveHistory = historyOfPresentingComplaint || consultation?.historyOfPresentingComplaint || '';
  const dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const handlePrint = () => {
    window.print();
  };

  const handleSickDaysChange = (days: number) => {
    setSickDays(days);
    const start = new Date(sickStartDate);
    const end = new Date(start);
    end.setDate(end.getDate() + days);
    setSickEndDate(end.toISOString().slice(0, 10));
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 print:p-0 print:bg-white">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-3xl w-full shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 print:max-h-none print:overflow-visible print:border-none print:shadow-none print:bg-white">
        
        {/* Top Control Bar (Hidden during Print) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-3.5 shrink-0 no-print">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center font-bold">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1a1d33] dark:text-white">
                Clinical Printing &amp; Documentation
              </h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums">
                Patient: <strong className="text-[#1a1d33] dark:text-white">{patient.name}</strong> ({patient.id})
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
              <span>Print Document</span>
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

        {/* Document Sub-Tab Switcher (Hidden during Print) */}
        <div className="px-5 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] shrink-0 no-print">
          <div className="flex flex-wrap gap-1 bg-white dark:bg-[#151a33] p-1 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveDocType('prescription')}
              className={`flex-1 py-1.5 px-3 rounded-[8px] transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeDocType === 'prescription'
                  ? 'bg-[#7c5cf0] text-white shadow-xs font-bold'
                  : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
              }`}
            >
              <Pill className="w-3.5 h-3.5" />
              <span>Official Prescription (Rx)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveDocType('medical_certificate')}
              className={`flex-1 py-1.5 px-3 rounded-[8px] transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeDocType === 'medical_certificate'
                  ? 'bg-[#7c5cf0] text-white shadow-xs font-bold'
                  : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Sick Leave Certificate</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveDocType('encounter_summary')}
              className={`flex-1 py-1.5 px-3 rounded-[8px] transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeDocType === 'encounter_summary'
                  ? 'bg-[#7c5cf0] text-white shadow-xs font-bold'
                  : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Encounter Summary</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveDocType('referral_letter')}
              className={`flex-1 py-1.5 px-3 rounded-[8px] transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeDocType === 'referral_letter'
                  ? 'bg-[#7c5cf0] text-white shadow-xs font-bold'
                  : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Referral Letter</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-5 space-y-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] print:p-0 print:bg-white print:overflow-visible">
        {/* Customizer panels for certificate and referral (Hidden during Print) */}
        {activeDocType === 'medical_certificate' && (
          <div className="p-3.5 bg-[#ede9fe]/60 dark:bg-[#2a1f5c]/40 rounded-[12px] border border-[#c4b5fd] dark:border-[#4c3a94] text-xs space-y-2.5 no-print">
            <div className="flex items-center justify-between">
              <strong className="text-[#5b3fd0] dark:text-[#c4b5fd]">Sick Leave Parameters:</strong>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 5, 7, 14].map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleSickDaysChange(d)}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      sickDays === d ? 'bg-purple-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200'
                    }`}
                  >
                    {d} Days
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-mono font-bold uppercase text-slate-600 dark:text-slate-300 mb-0.5">Start Date</label>
                <input
                  type="date"
                  value={sickStartDate}
                  onChange={(e) => setSickStartDate(e.target.value)}
                  className="w-full text-xs p-1.5 border border-purple-200 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono font-bold uppercase text-slate-600 dark:text-slate-300 mb-0.5">Resume Duty Date</label>
                <input
                  type="date"
                  value={sickEndDate}
                  onChange={(e) => setSickEndDate(e.target.value)}
                  className="w-full text-xs p-1.5 border border-purple-200 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono font-bold uppercase text-slate-600 dark:text-slate-300 mb-0.5">Recommendation</label>
                <input
                  type="text"
                  value={sickReason}
                  onChange={(e) => setSickReason(e.target.value)}
                  placeholder="Clinical reason..."
                  className="w-full text-xs p-1.5 border border-purple-200 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </div>
        )}

        {activeDocType === 'referral_letter' && (
          <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-800/60 text-xs space-y-3 no-print">
            <strong className="text-blue-900 dark:text-blue-200">Referral Destination:</strong>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-mono font-bold uppercase text-slate-600 dark:text-slate-300 mb-0.5">Referred Facility</label>
                <input
                  type="text"
                  value={referralFacility}
                  onChange={(e) => setReferralFacility(e.target.value)}
                  className="w-full text-xs p-1.5 border border-blue-200 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono font-bold uppercase text-slate-600 dark:text-slate-300 mb-0.5">Specialty / Unit</label>
                <input
                  type="text"
                  value={referralSpecialty}
                  onChange={(e) => setReferralSpecialty(e.target.value)}
                  className="w-full text-xs p-1.5 border border-blue-200 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* PRINT CONTAINER BODY (Strictly formatted for A4 & Letter clinical print) */}
        {/* ========================================================================= */}
        <div id="clinical-print-sheet" className="print-container bg-white text-black p-6 sm:p-8 rounded-2xl border-2 border-slate-300 shadow-sm font-sans space-y-5 text-left print:border-none print:shadow-none">
          
          {/* Header */}
          <PrintHeader
            settings={clinicSettings}
            documentTitle={
              activeDocType === 'prescription' 
                ? 'OFFICIAL MEDICAL PRESCRIPTION' 
                : activeDocType === 'medical_certificate'
                ? 'MEDICAL CERTIFICATE OF UNFITNESS'
                : activeDocType === 'referral_letter'
                ? 'PATIENT CLINICAL REFERRAL NOTE'
                : 'CONSULTATION ENCOUNTER RECORD'
            }
            docNumber={`DOC-${Date.now().toString().slice(-6)}`}
            docDate={dateStr}
          />

          {/* Patient Demographics Matrix */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-300 text-xs font-mono">
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">Patient Name</span>
              <strong className="text-black text-sm block truncate">{patient.name}</strong>
            </div>
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">OPD ID / Record</span>
              <strong className="text-purple-900 text-sm font-black">{patient.id}</strong>
            </div>
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">Age / Gender / DOB</span>
              <span className="text-black font-bold">
                {patient.age}Y • {patient.gender} {patient.dob ? `(${patient.dob})` : ''}
              </span>
            </div>
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">Phone / Address</span>
              <span className="text-black truncate block">{patient.phone || 'N/A'} • {patient.address || 'N/A'}</span>
            </div>
          </div>

          {/* Vitals Summary Strip if available */}
          {vitals && (
            <div className="grid grid-cols-5 gap-2 p-2 bg-slate-100 rounded-lg border border-slate-200 text-[10px] font-mono text-center">
              <div>
                <span className="text-slate-500 block">BP:</span>
                <strong className="text-black">{vitals.bpSystolic}/{vitals.bpDiastolic} mmHg</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Pulse:</span>
                <strong className="text-black">{vitals.heartRate} bpm</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Temp:</span>
                <strong className="text-black">{vitals.temp} °C</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Weight:</span>
                <strong className="text-black">{vitals.weight}kg</strong>
              </div>
              <div>
                <span className="text-slate-500 block">SpO2:</span>
                <strong className="text-black">{vitals.spo2 || 98}%</strong>
              </div>
            </div>
          )}

          {/* Clinical Working Diagnosis */}
          <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-xs">
            <span className="text-[10px] font-mono font-bold text-purple-900 uppercase tracking-wider block">
              Clinical Working Diagnosis & Findings
            </span>
            <p className="font-bold text-sm text-purple-950 mt-0.5">{effectiveDiagnosis}</p>
            {effectiveSymptoms && effectiveSymptoms !== 'N/A' && (
              <p className="text-[11px] text-purple-900 font-sans mt-0.5">
                <strong>Presenting Symptoms:</strong> {effectiveSymptoms}
              </p>
            )}
          </div>

          {/* DOCUMENT SPECIFIC BODY */}
          {/* ========================================================================= */}
          {/* 1. PRESCRIPTION (Rx) */}
          {/* ========================================================================= */}
          {activeDocType === 'prescription' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-black pb-1">
                <span className="text-xs font-black uppercase font-mono tracking-widest flex items-center gap-1.5">
                  <Pill className="w-4 h-4 text-purple-700" />
                  <span>Rx — PRESCRIBED MEDICATIONS & REGIMEN</span>
                </span>
                <span className="text-[10px] font-mono text-slate-600">
                  {prescriptions.length} items ordered
                </span>
              </div>

              {prescriptions.length === 0 ? (
                <div className="p-6 text-center text-slate-400 border border-dashed border-slate-300 rounded-xl font-mono text-xs">
                  No medication items prescribed in this session.
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b-2 border-black text-[10px] font-mono uppercase text-slate-800 font-bold">
                      <th className="p-2 w-8">#</th>
                      <th className="p-2">Medication / Formulation</th>
                      <th className="p-2">Dosage</th>
                      <th className="p-2">Frequency</th>
                      <th className="p-2">Duration</th>
                      <th className="p-2 text-right">Qty</th>
                      <th className="p-2">Patient Instructions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300 text-xs">
                    {prescriptions.map((med, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-2 font-mono font-bold text-slate-600">{idx + 1}.</td>
                        <td className="p-2 font-bold text-black">{med.drugName}</td>
                        <td className="p-2 font-mono font-semibold">{med.dosage}</td>
                        <td className="p-2 font-mono">{med.frequency}</td>
                        <td className="p-2 font-mono">{med.duration}</td>
                        <td className="p-2 font-mono font-bold text-right">{med.qtyPrescribed}</td>
                        <td className="p-2 text-slate-700 italic">{med.instructions || 'As directed by physician'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {effectiveNotes && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-800">
                  <strong className="block text-[10px] uppercase font-mono text-slate-500 mb-0.5">Doctor's Clinical Notes / Advice</strong>
                  <p className="italic">{effectiveNotes}</p>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* 2. MEDICAL CERTIFICATE (Sick Off) */}
          {/* ========================================================================= */}
          {activeDocType === 'medical_certificate' && (
            <div className="space-y-4 text-xs font-sans leading-relaxed">
              <div className="text-center font-bold text-sm uppercase tracking-wide border-b border-black pb-2 text-purple-950">
                To Whom It May Concern
              </div>
              
              <p>
                This is to certify that <strong>{patient.name}</strong>, aged <strong>{patient.age} years</strong> (Gender: {patient.gender}, OPD ID: {patient.id}), was medically examined and evaluated at this healthcare facility on <strong>{dateStr}</strong>.
              </p>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-300 space-y-2">
                <p>
                  <strong>Clinical Assessment / Diagnosis:</strong> {effectiveDiagnosis}
                </p>
                <p>
                  <strong>Clinical Recommendation:</strong> In my professional medical opinion, the patient is currently unfit for work / school duties and requires <strong>{sickDays} day(s)</strong> of outpatient rest and recovery.
                </p>
                <p className="font-mono text-purple-900 font-bold">
                  Effective Period: From {sickStartDate} to {sickEndDate} (Inclusive)
                </p>
                <p className="text-slate-600 text-[11px]">
                  Remarks: {sickReason}
                </p>
              </div>

              <p className="text-[11px] text-slate-600 italic">
                The patient has been prescribed appropriate medical treatment and is scheduled to resume regular active duties on <strong>{sickEndDate}</strong> unless clinical symptoms persist.
              </p>
            </div>
          )}

          {/* ========================================================================= */}
          {/* 3. ENCOUNTER SUMMARY */}
          {/* ========================================================================= */}
          {activeDocType === 'encounter_summary' && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3">
                {effectiveHistory && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <strong className="block text-[10px] uppercase font-mono text-slate-500 mb-0.5">History of Presenting Complaint</strong>
                    <p>{effectiveHistory}</p>
                  </div>
                )}
                {effectiveNotes && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <strong className="block text-[10px] uppercase font-mono text-slate-500 mb-0.5">Clinical Examination Findings & Management Plan</strong>
                    <p>{effectiveNotes}</p>
                  </div>
                )}
              </div>

              {prescriptions.length > 0 && (
                <div className="pt-2">
                  <strong className="block text-[10px] uppercase font-mono text-slate-500 mb-1">Medications Prescribed ({prescriptions.length})</strong>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                    {prescriptions.map((m, i) => (
                      <div key={i} className="p-2 flex justify-between items-center text-xs font-mono">
                        <span>{m.drugName} ({m.dosage}) — {m.frequency} x {m.duration}</span>
                        <span className="font-bold">Qty: {m.qtyPrescribed}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* 4. REFERRAL LETTER */}
          {/* ========================================================================= */}
          {activeDocType === 'referral_letter' && (
            <div className="space-y-4 text-xs font-sans leading-relaxed">
              <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 font-mono">
                <span className="text-[10px] uppercase text-blue-800 font-bold block">Referral Destination</span>
                <p className="font-bold text-sm text-blue-950">{referralFacility}</p>
                <p className="text-xs text-blue-900">Attn: {referralSpecialty}</p>
              </div>

              <p>
                Dear Colleague,
              </p>
              <p>
                Thank you for seeing <strong>{patient.name}</strong> ({patient.age}Y, {patient.gender}, Tel: {patient.phone}), who presents with <strong>{effectiveDiagnosis}</strong>.
              </p>
              
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <strong>Reason for Referral & Clinical Summary:</strong>
                <p>{referralReason}</p>
                {effectiveHistory && <p className="text-slate-700 italic">History: {effectiveHistory}</p>}
              </div>

              <p>
                Kindly assess and manage accordingly. We appreciate your specialized evaluation.
              </p>
            </div>
          )}

          {/* Signature & Stamp Section */}
          <div className="pt-8 border-t-2 border-slate-900 grid grid-cols-2 gap-8 text-xs font-sans">
            <div>
              <p className="border-b border-slate-400 pb-10"></p>
              <p className="mt-1 font-bold text-black">{doctorName}</p>
              <p className="text-[11px] text-slate-600">{doctorRole}</p>
              <p className="text-[10px] font-mono text-slate-400">Medical Council Reg: MCP-{Date.now().toString().slice(-5)}</p>
            </div>
            <div className="text-right">
              <div className="border border-dashed border-slate-400 h-16 w-32 ml-auto rounded flex items-center justify-center text-[9px] text-slate-400 uppercase font-mono">
                Clinic Official Stamp
              </div>
              <p className="mt-1 text-[10px] text-slate-500 font-mono">Verified: {dateStr} {timeStr}</p>
            </div>
          </div>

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
            <span>Print Document</span>
          </button>
        </div>

      </div>
    </div>
  );
}
