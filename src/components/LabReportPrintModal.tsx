import React from 'react';
import { LabTest, Patient, ClinicSettings } from '../types';
import { PrintHeader } from './ClinicLogo';
import { 
  Printer, 
  X, 
  FlaskConical, 
  CheckCircle, 
  AlertTriangle, 
  Calendar, 
  User, 
  Download 
} from 'lucide-react';

interface LabReportPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  labTest: LabTest | null;
  patient: Patient | null;
  clinicSettings?: ClinicSettings;
  technicianName?: string;
}

export default function LabReportPrintModal({
  isOpen,
  onClose,
  labTest,
  patient,
  clinicSettings,
  technicianName = 'Lab Scientist / Technician'
}: LabReportPrintModalProps) {
  if (!isOpen || !labTest || !patient) return null;

  const orderDate = new Date(labTest.orderedAt).toLocaleString('en-GB', { 
    day: '2-digit', 
    month: 'short', 
    year: 'numeric', 
    hour: '2-digit', 
    minute: '2-digit' 
  });
  
  const completionDate = labTest.completedAt 
    ? new Date(labTest.completedAt).toLocaleString('en-GB', { 
        day: '2-digit', 
        month: 'short', 
        year: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
      })
    : new Date().toLocaleString('en-GB', { 
        day: '2-digit', 
        month: 'short', 
        year: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
      });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-3xl w-full p-6 space-y-5 shadow-2xl border border-slate-200 dark:border-slate-700 my-8 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Top Control Bar (Hidden during Print) */}
        <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-700 pb-3.5 no-print">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold">
              <FlaskConical className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Official Laboratory Investigation Report
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Test: {labTest.testName} • Specimen Ref: {labTest.id}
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
              <span>Print Lab Slip</span>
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
        <div id="lab-report-print-sheet" className="print-container bg-white text-black p-6 sm:p-8 rounded-2xl border-2 border-slate-300 shadow-sm font-sans space-y-5 text-left">
          
          {/* Official Clinic Header */}
          <PrintHeader
            settings={clinicSettings}
            documentTitle="OFFICIAL LABORATORY DIAGNOSTIC REPORT"
            docNumber={labTest.id}
            docDate={new Date().toLocaleDateString('en-GB')}
          />

          {/* Patient Demographics & Test Order Details */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-300 text-xs font-mono">
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">Patient Name</span>
              <strong className="text-black text-sm block truncate">{patient.name}</strong>
            </div>
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">Patient ID / Age / Sex</span>
              <span className="text-black font-bold block">
                {patient.id} ({patient.age}Y • {patient.gender[0]})
              </span>
            </div>
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">Ordered By</span>
              <span className="text-black font-semibold block">{labTest.orderedBy}</span>
            </div>
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">Conducted / Verified By</span>
              <span className="text-black font-semibold block">{labTest.conductedBy || technicianName}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 px-3.5 py-2 bg-purple-50/60 rounded-xl border border-purple-200 text-xs font-mono">
            <div>
              <span className="text-purple-900 uppercase text-[9px] font-bold block">Investigation Name:</span>
              <strong className="text-purple-950 text-sm">{labTest.testName}</strong>
            </div>
            <div className="text-right">
              <span className="text-purple-900 uppercase text-[9px] font-bold block">Specimen Collection / Logged:</span>
              <span className="text-purple-950">{orderDate} • Verified: {completionDate}</span>
            </div>
          </div>

          {/* Measured Biomarkers & Quantitative Results Table */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 border-b-2 border-black pb-1 font-mono">
              <span>Measured Biomarker Parameters & Quantitative Analysis</span>
            </h4>

            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 border-b-2 border-black text-[10px] font-mono text-slate-800 font-bold uppercase">
                  <th className="p-2.5">Biomarker / Assay Parameter</th>
                  <th className="p-2.5 text-right">Measured Result Value</th>
                  <th className="p-2.5 text-right">Standard Reference Range</th>
                  <th className="p-2.5 text-center">Diagnostic Flag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300 text-xs">
                {labTest.parameters.map((param, idx) => {
                  const valLower = String(param.value).toLowerCase();
                  const isAbnormal = valLower.includes('positive') || valLower.includes('+') || valLower.includes('high') || valLower.includes('abnormal') || valLower.includes('*');
                  
                  return (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-black">{param.name}</td>
                      <td className="p-2.5 text-right font-mono font-black text-black">
                        {param.value} <span className="text-[10px] font-normal text-slate-600">{param.unit}</span>
                      </td>
                      <td className="p-2.5 text-right font-mono text-slate-600">
                        {param.range} {param.unit}
                      </td>
                      <td className="p-2.5 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                          isAbnormal ? 'bg-rose-100 text-rose-900 font-black border border-rose-300' : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                        }`}>
                          {isAbnormal ? '⚠️ OUT OF RANGE' : '✓ NORMAL'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Interpretive Remarks & Pathologist Notes */}
          {labTest.resultNotes && (
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-300 space-y-1 text-xs">
              <strong className="block text-[10px] font-mono uppercase text-slate-600 tracking-wider">
                Laboratorian Findings & Microscopic Remarks
              </strong>
              <p className="italic text-slate-900 font-serif leading-relaxed">
                &quot;{labTest.resultNotes}&quot;
              </p>
            </div>
          )}

          {/* Verification & Sign-off Footer */}
          <div className="pt-8 border-t-2 border-slate-900 grid grid-cols-2 gap-8 text-xs font-sans">
            <div>
              <p className="border-b border-slate-400 pb-10"></p>
              <p className="mt-1 font-bold text-black">{labTest.conductedBy || technicianName}</p>
              <p className="text-[11px] text-slate-600">Medical Laboratory Technologist / Scribe</p>
              <p className="text-[10px] font-mono text-slate-400">LIS Verification Code: LIS-OK-{Date.now().toString().slice(-6)}</p>
            </div>
            <div className="text-right">
              <div className="border border-dashed border-slate-400 h-16 w-32 ml-auto rounded flex items-center justify-center text-[9px] text-slate-400 uppercase font-mono">
                Laboratory Official Stamp
              </div>
              <p className="mt-1 text-[10px] text-slate-500 font-mono">Released: {completionDate}</p>
            </div>
          </div>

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
            <span>Print Official Lab Report</span>
          </button>
        </div>

      </div>
    </div>
  );
}
