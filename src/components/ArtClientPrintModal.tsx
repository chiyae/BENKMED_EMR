import React, { useState } from 'react';
import { ArtClient, ArtVisit, ClinicSettings } from '../types';
import { PrintHeader } from './ClinicLogo';
import { displayStaffName } from '../utils/displayStaffName';
import { Printer, X, Pill, Heart, Calendar, User, Activity, CheckCircle, FileText, FlaskConical, ShieldCheck } from 'lucide-react';

interface ArtClientPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: ArtClient | null;
  visits?: ArtVisit[];
  clinicSettings?: ClinicSettings;
  activeDoc?: 'master_card' | 'refill_slip';
  currency?: string;
}

export default function ArtClientPrintModal({
  isOpen, onClose, client, visits = [], clinicSettings, activeDoc = 'master_card', currency = 'MWK'
}: ArtClientPrintModalProps) {
  const [docType, setDocType] = useState<'master_card' | 'refill_slip'>(activeDoc);
  if (!isOpen || !client) return null;

  const clientVisits = visits.filter(v => v.artClientId === client.id || v.patientId === client.patientId);
  const latestVisit = clientVisits[0] ?? null;
  const dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  const Field = ({ label, value }: { label: string; value?: string | number | boolean | null }) => (
    <div>
      <div className="text-[9px] text-slate-500 uppercase font-mono">{label}</div>
      <div className="font-bold text-[11px] border-b border-slate-300 pb-0.5 min-h-[16px]">
        {value !== undefined && value !== null && value !== '' ? String(value) : '—'}
      </div>
    </div>
  );

  const tbInitLabel = (v?: string) =>
    v === 'never_over_2yrs' ? 'Never / >2 yrs' : v === 'last_2yrs' ? 'Last 2 Years' : v === 'current' ? 'Current (Active TB)' : '—';

  const prefLabel = (v?: string) =>
    v === 'Preg' ? 'Pregnant' : v === 'Bf' ? 'Breastfeeding' : v === 'N' ? 'No BF' : '—';

  const regLabel = (v?: string) =>
    v === 'transfer_in' ? 'Transfer In' : 'New Initiation';

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 print:p-0 print:bg-white">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-4xl w-full shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 print:max-h-none print:overflow-visible print:border-none print:shadow-none print:bg-white">

        {/* Top Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-3.5 shrink-0 no-print">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center">
              <Heart className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1a1d33] dark:text-white">ART &amp; HIV Clinic Documentation</h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums">ART #{client.artNumber} • {client.patientName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => window.print()}
              className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-semibold rounded-[10px] shadow-xs flex items-center gap-1.5 cursor-pointer">
              <Printer className="w-4 h-4" />Print Document
            </button>
            <button type="button" onClick={onClose}
              className="p-2 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white rounded-[10px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-tab Selection */}
        <div className="px-5 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] shrink-0 no-print">
          <div className="flex gap-1.5 bg-white dark:bg-[#151a33] p-1 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] text-xs font-semibold">
            {(['master_card', 'refill_slip'] as const).map(dt => (
              <button key={dt} type="button" onClick={() => setDocType(dt)}
                className={`flex-1 py-1.5 px-3 rounded-[8px] transition-all flex items-center justify-center gap-1.5 cursor-pointer ${docType === dt ? 'bg-[#7c5cf0] text-white shadow-xs font-semibold' : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'}`}>
                {dt === 'master_card' ? <><FileText className="w-3.5 h-3.5" />ART Client Master Clinical Card</> : <><Pill className="w-3.5 h-3.5" />ART ARV Refill &amp; Appointment Voucher</>}
              </button>
            ))}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* PRINT BODY                                                     */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        <div className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-5 bg-[#f4f5fb] dark:bg-[#0b0e1f] print:p-0 print:bg-white print:overflow-visible">
        <div id="art-client-print-sheet" className="print-container bg-white text-black rounded-2xl border-2 border-slate-300 shadow-sm font-sans space-y-4 text-left p-6 sm:p-8 print:border-none print:shadow-none">

          <PrintHeader
            settings={clinicSettings}
            documentTitle={docType === 'master_card' ? 'NATIONAL HIV / ART MASTER CARD — Adult ARV Formulations (Version 9)' : 'ART ARV REFILL & ENCOUNTER VOUCHER'}
            docNumber={`ART-${client.artNumber}`}
            docDate={dateStr}
          />

          {/* ── Row 1: ART Reg No / HCC No / Transfer ── */}
          <div className="grid grid-cols-3 gap-3 p-3 bg-purple-50 rounded-xl border border-purple-200 text-xs font-mono">
            <Field label="ART Reg. No." value={client.artNumber} />
            <Field label="Child HCC No." value={client.childHccNo} />
            <Field label="Enrollment Type / Transfer-In Date" value={`${regLabel(client.enrollmentType)}${client.transferInDate ? ` — ${client.transferInDate}` : ''}`} />
            {client.transferFromFacility && <div className="col-span-3"><Field label="Transferred From (Facility)" value={client.transferFromFacility} /></div>}
          </div>

          {/* ── SECTION A: Patient / Guardian Details ── */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest border-b-2 border-slate-800 pb-1 font-mono flex items-center gap-1.5">
              <User className="w-3 h-3" /> A. PATIENT / GUARDIAN DETAILS
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="col-span-2"><Field label="Patient Full Name" value={client.patientName} /></div>
              <Field label="Sex" value={client.gender} />
              <Field label="Date of Birth" value={client.dateOfBirth} />
              <Field label="Age (Current)" value={client.age ? `${client.age} yrs` : undefined} />
              <Field label="Age at ART Initiation" value={client.ageAtArtStart ? `${client.ageAtArtStart} yrs` : undefined} />
              <Field label="ART Start Date" value={client.artStartDate} />
              <Field label="Phone" value={client.phone} />
              <div className="col-span-2 sm:col-span-4"><Field label="Physical Address" value={client.address} /></div>
            </div>
            {/* Guardian */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono p-2 bg-slate-50 rounded-lg border border-slate-200">
              <div className="col-span-2"><Field label="Guardian Name" value={client.guardianName ?? client.nextOfKinName} /></div>
              <Field label="Guardian Phone" value={client.guardianPhone ?? client.nextOfKinPhone} />
              <Field label="Relation to Patient" value={client.guardianRelation ?? client.nextOfKinRelationship} />
              <Field label="Agrees to Follow-up (FUP)" value={client.agreesToFup === true ? 'Yes' : client.agreesToFup === false ? 'No' : '—'} />
            </div>
          </div>

          {/* ── SECTION B: Status at ART Initiation ── */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest border-b-2 border-slate-800 pb-1 font-mono flex items-center gap-1.5">
              <Heart className="w-3 h-3" /> B. STATUS AT ART INITIATION
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="col-span-2 sm:col-span-4"><Field label="HIV-Related Diseases / OI at Initiation" value={client.hivRelatedDiseases} /></div>
              <Field label="WHO Clinical Stage" value={client.whoStageInit ? `Stage ${client.whoStageInit}` : (client.whoStage ?? '—')} />
              <Field label="TB Status at ART Init." value={tbInitLabel(client.tbStatusAtArtInit)} />
              <Field label="Height (cm)" value={client.baselineHeightCm} />
              <Field label="Baseline Weight (kg)" value={client.latestWeightKg} />
              <Field label="KS (Kaposi's Sarcoma)" value={client.kaposisSarcoma === true ? 'Yes (Y)' : client.kaposisSarcoma === false ? 'No (N)' : '—'} />
              <Field label="Preg. / Breastfeeding" value={prefLabel(client.pregnantOrBreastfeedingInit)} />
            </div>
          </div>

          {/* ── SECTION C: Confirmatory HIV Test ── */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest border-b-2 border-slate-800 pb-1 font-mono flex items-center gap-1.5">
              <ShieldCheck className="w-3 h-3" /> C. CONFIRMATORY HIV TEST & ART EDUCATION
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="col-span-2"><Field label="Testing Facility" value={client.confirmatoryFacility} /></div>
              <Field label="Link-ID" value={client.confirmatoryLinkId} />
              <Field label="Test Date" value={client.confirmatoryTestDate} />
              <Field label="Test Modality" value={client.confirmatoryTestType} />
              <Field label="ART Education Done" value={client.artEducationDone === true ? 'Yes' : client.artEducationDone === false ? 'No' : '—'} />
              <Field label="ART Education Date" value={client.artEducationDate} />
            </div>
          </div>

          {/* ── SECTION D: Treatment History ── */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest border-b-2 border-slate-800 pb-1 font-mono flex items-center gap-1.5">
              <FileText className="w-3 h-3" /> D. TREATMENT HISTORY
            </h4>
            <table className="w-full text-left border-collapse text-[11px] font-mono">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-[9px] font-bold uppercase">
                  <th className="p-2">Regimen Type</th>
                  <th className="p-2">Name / Description</th>
                  <th className="p-2">Start Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {[
                  { type: 'Other ARVs', name: client.otherArvsName, date: client.otherArvsStartDate },
                  { type: 'ART Regimen 1', name: client.artReg1 ?? client.currentRegimen, date: client.artReg1StartDate ?? client.artStartDate },
                  { type: 'ART Regimen 2', name: client.artReg2, date: client.artReg2StartDate },
                  { type: 'TB Regimen', name: client.tbRegimenHistory, date: client.tbRegimenStartDate },
                ].map(row => (
                  <tr key={row.type} className="hover:bg-slate-50">
                    <td className="p-2 font-bold">{row.type}</td>
                    <td className="p-2">{row.name ?? '—'}</td>
                    <td className="p-2">{row.date ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── SECTION E: Baseline Lab Results ── */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest border-b-2 border-slate-800 pb-1 font-mono flex items-center gap-1.5">
              <FlaskConical className="w-3 h-3" /> E. BASELINE LAB RESULTS (ART INITIATION)
            </h4>
            <table className="w-full text-left border-collapse text-[11px] font-mono">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-[9px] font-bold uppercase">
                  <th className="p-2">Test</th>
                  <th className="p-2">Result</th>
                  <th className="p-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {[
                  { test: 'CD4 Count', result: client.baselineCd4, date: client.baselineCd4Date },
                  { test: 'TB GeneXpert (Xpert MTB/RIF)', result: client.baselineTbXpert, date: client.baselineTbXpertDate },
                  { test: 'Urine LAM (LF-LAM)', result: client.baselineUrineLam, date: client.baselineUrineLamDate },
                  { test: 'Serum / CSF CrAg', result: client.baselineCrAg, date: client.baselineCrAgDate },
                ].map(row => (
                  <tr key={row.test} className="hover:bg-slate-50">
                    <td className="p-2 font-bold">{row.test}</td>
                    <td className="p-2">{row.result ?? '—'}</td>
                    <td className="p-2">{row.date ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── SECTION F: Longitudinal Treatment Timeline ── */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest border-b-2 border-slate-800 pb-1 font-mono flex items-center gap-1.5">
              <Activity className="w-3 h-3" /> F. ART LONGITUDINAL TREATMENT & DISPENSATION TIMELINE
            </h4>
            {clientVisits.length === 0 ? (
              <div className="p-4 text-center text-slate-500 text-xs font-mono border border-dashed border-slate-300 rounded-lg">
                No visit records logged yet. Click "Log Visit" to begin dispensing.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b-2 border-black text-[9px] font-mono text-slate-800 font-bold uppercase">
                    <th className="p-2">Visit Date</th>
                    <th className="p-2">Regimen Dispensed</th>
                    <th className="p-2">Bottles / Tabs</th>
                    <th className="p-2">Weight / BP</th>
                    <th className="p-2">Adherence</th>
                    <th className="p-2">Next Return Date</th>
                    <th className="p-2">Clinician</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300 text-xs font-mono">
                  {clientVisits.map((v, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-2">{v.visitDate?.slice(0, 10)}</td>
                      <td className="p-2 font-bold font-sans">{v.regimenDispensed}</td>
                      <td className="p-2">{v.bottlesDispensed ?? 1} bot. ({v.tabletsSupplied ?? 30} tabs)</td>
                      <td className="p-2">{v.weightKg ? `${v.weightKg}kg` : '—'} • {v.bpSystolic ? `${v.bpSystolic}/${v.bpDiastolic}` : '—'}</td>
                      <td className="p-2 font-bold text-emerald-800">{v.adherenceCategory ?? (v.adherencePercent ? `${v.adherencePercent}%` : 'Good (>95%)')}</td>
                      <td className="p-2 font-bold text-purple-900">{v.nextAppointmentDate}</td>
                      <td className="p-2 text-[10px] text-slate-600">{displayStaffName(v.recordedBy)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* ── Treatment Guidance ── */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-300 text-xs space-y-1">
            <strong className="block text-[10px] uppercase font-mono text-slate-700">Client Treatment Guidance & Adherence Notes</strong>
            <p className="text-[11px] text-slate-700">
              • Take ARV medication strictly every day at the same time.<br />
              • Bring this card and empty pill container to every clinic appointment.<br />
              • Routine viral load monitoring recommended every 6 to 12 months.
            </p>
          </div>

          {/* ── Signatures ── */}
          <div className="pt-8 border-t-2 border-slate-900 grid grid-cols-2 gap-8 text-xs font-sans">
            <div>
              <p className="border-b border-slate-400 pb-10"></p>
              <p className="mt-1 font-bold text-black">{displayStaffName(latestVisit?.recordedBy)}</p>
              <p className="text-[11px] text-slate-600">Signature &amp; date</p>
            </div>
            <div className="text-right">
              <div className="border border-dashed border-slate-400 h-16 w-32 ml-auto rounded flex items-center justify-center text-[9px] text-slate-400 uppercase font-mono">
                ART Official Stamp
              </div>
              <p className="mt-1 text-[10px] text-slate-500 font-mono">Verified: {dateStr}</p>
            </div>
          </div>
        </div>
        </div>

        {/* Footer Buttons */}
        <div className="flex justify-end gap-2.5 px-5 py-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-t border-[#d9dcee] dark:border-[#2c3262] shrink-0 no-print">
          <button type="button" onClick={onClose}
            className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-semibold hover:bg-white dark:hover:bg-[#1b2141] cursor-pointer">
            Close
          </button>
          <button type="button" onClick={() => window.print()}
            className="px-5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer">
            <Printer className="w-4 h-4" />Print ART Document
          </button>
        </div>
      </div>
    </div>
  );
}
