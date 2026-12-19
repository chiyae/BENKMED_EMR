import React, { useState } from 'react';
import {
  Activity,
  FlaskConical,
  HeartPulse,
  Pill,
  Receipt,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import {
  Consultation,
  Invoice,
  LabTest,
  Patient,
  Prescription,
  Vitals,
} from '../../types';

interface AdminPatientProfileModalProps {
  patient: Patient;
  vitals: Vitals[];
  consultations: Consultation[];
  labTests: LabTest[];
  prescriptions: Prescription[];
  invoices: Invoice[];
  currency: string;
  onClose: () => void;
}

export const AdminPatientProfileModal: React.FC<AdminPatientProfileModalProps> = ({
  patient,
  vitals,
  consultations,
  labTests,
  prescriptions,
  invoices,
  currency,
  onClose,
}) => {
  const [tab, setTab] = useState<'profile' | 'vitals' | 'consultations' | 'labs' | 'prescriptions' | 'invoices'>('profile');

  const patientVitals = vitals.filter(v => v.patientId === patient.id);
  const patientConsults = consultations.filter(c => c.patientId === patient.id);
  const patientLabs = labTests.filter(l => l.patientId === patient.id);
  const patientRx = prescriptions.filter(pr => pr.patientId === patient.id);
  const patientInvoices = invoices.filter(i => i.patientId === patient.id);

  const tabs: Array<{ id: typeof tab; label: string; icon: React.ComponentType<any> }> = [
    { id: 'profile', label: 'Demographics', icon: Users },
    { id: 'vitals', label: `Vitals History (${patientVitals.length})`, icon: Activity },
    { id: 'consultations', label: `Doctor Consults (${patientConsults.length})`, icon: Stethoscope },
    { id: 'labs', label: `Lab Investigations (${patientLabs.length})`, icon: FlaskConical },
    { id: 'prescriptions', label: `Prescriptions (${patientRx.length})`, icon: Pill },
    { id: 'invoices', label: `Invoices & Clearance (${patientInvoices.length})`, icon: Receipt },
  ];

  return (
    <div className="fixed inset-0 bg-[#0b0e1f]/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 animate-fadeIn">
      <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] max-w-4xl w-full shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-start justify-between border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-3.5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] font-bold text-base flex items-center justify-center border border-[#c4b5fd] dark:border-[#4c3a94]">
              {patient.name[0]}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-[#1a1d33] dark:text-white">{patient.name}</h3>
                <span className="text-xs font-mono font-bold bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] px-2 py-0.5 rounded-[6px] border border-[#c4b5fd] dark:border-[#4c3a94]">
                  {patient.id}
                </span>
              </div>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-mono mt-0.5">
                {patient.gender} • {patient.age} Yrs {patient.dob ? `(DOB: ${patient.dob})` : ''} • Phone: {patient.phone}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] rounded-[10px] transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb]/60 dark:bg-[#0b0e1f]/60 px-5 overflow-x-auto gap-1 shrink-0">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                tab === id
                  ? 'border-[#7c5cf0] text-[#5b3fd0] dark:text-[#c4b5fd]'
                  : 'border-transparent text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 p-5 space-y-4">
          {tab === 'profile' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-[#f4f5fb] dark:bg-[#0b0e1f] p-4 rounded-[12px] space-y-3 border border-[#d9dcee] dark:border-[#2c3262]">
                <h4 className="font-bold text-[#1a1d33] dark:text-white text-sm flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#7c5cf0] dark:text-[#c4b5fd]" />
                  Personal Information
                </h4>
                <div className="space-y-2 text-[#1a1d33] dark:text-[#e8eaf6]">
                  <div><span className="text-[#4a5072] dark:text-[#b4bad6] font-mono">Full Name:</span> <strong>{patient.name}</strong></div>
                  <div><span className="text-[#4a5072] dark:text-[#b4bad6] font-mono">Patient Code:</span> <strong className="font-mono">{patient.id}</strong></div>
                  <div><span className="text-[#4a5072] dark:text-[#b4bad6] font-mono">Gender:</span> <strong>{patient.gender}</strong></div>
                  <div><span className="text-[#4a5072] dark:text-[#b4bad6] font-mono">Age:</span> <strong>{patient.age} Years</strong></div>
                  {patient.dob && <div><span className="text-[#4a5072] dark:text-[#b4bad6] font-mono">Date of Birth:</span> <strong>{patient.dob}</strong></div>}
                  <div><span className="text-[#4a5072] dark:text-[#b4bad6] font-mono">Contact Phone:</span> <strong>{patient.phone}</strong></div>
                  <div><span className="text-[#4a5072] dark:text-[#b4bad6] font-mono">Residential Address:</span> <strong>{patient.address || 'N/A'}</strong></div>
                  <div><span className="text-[#4a5072] dark:text-[#b4bad6] font-mono">Registered On:</span> <strong>{new Date(patient.registeredAt).toLocaleString('en-GB')}</strong></div>
                </div>
              </div>

              <div className="bg-[#f4f5fb] dark:bg-[#0b0e1f] p-4 rounded-[12px] space-y-3 border border-[#d9dcee] dark:border-[#2c3262]">
                <h4 className="font-bold text-[#1a1d33] dark:text-white text-sm flex items-center gap-1.5">
                  <HeartPulse className="w-4 h-4 text-[#7c5cf0] dark:text-[#c4b5fd]" />
                  Next of Kin &amp; Emergency Contact
                </h4>
                {patient.nextOfKinName ? (
                  <div className="space-y-2 text-[#1a1d33] dark:text-[#e8eaf6]">
                    <div><span className="text-[#4a5072] dark:text-[#b4bad6] font-mono">NOK Name:</span> <strong>{patient.nextOfKinName}</strong></div>
                    <div><span className="text-[#4a5072] dark:text-[#b4bad6] font-mono">Relationship:</span> <strong>{patient.nextOfKinRelationship}</strong></div>
                    <div><span className="text-[#4a5072] dark:text-[#b4bad6] font-mono">Emergency Phone:</span> <strong className="font-mono">{patient.nextOfKinPhone}</strong></div>
                  </div>
                ) : (
                  <p className="text-[#4a5072] dark:text-[#b4bad6] italic">No Next of Kin record attached.</p>
                )}
              </div>
            </div>
          )}

          {tab === 'vitals' && (
            <div className="space-y-3">
              {patientVitals.length === 0 ? (
                <div className="p-8 text-center text-[#4a5072] dark:text-[#b4bad6] bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
                  <Activity className="w-8 h-8 mx-auto mb-2 text-[#b9bfdc] dark:text-[#3a4180]" />
                  <p>No vitals recorded for this patient yet.</p>
                </div>
              ) : (
                patientVitals.map(v => (
                  <div key={v.id} className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] space-y-3">
                    <div className="flex justify-between items-center text-xs border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                      <span className="font-bold text-[#1a1d33] dark:text-white font-mono">Vitals ID: {v.id}</span>
                      <span className="text-[#4a5072] dark:text-[#b4bad6] font-mono">Recorded: {new Date(v.recordedAt).toLocaleString('en-GB')} by {v.recordedBy}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
                      <div className="bg-white dark:bg-[#151a33] p-2.5 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
                        <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] uppercase block font-sans">Blood Pressure</span>
                        <span className="font-bold text-[#1a1d33] dark:text-white text-sm">{v.bpSystolic}/{v.bpDiastolic} mmHg</span>
                      </div>
                      <div className="bg-white dark:bg-[#151a33] p-2.5 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
                        <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] uppercase block font-sans">Heart Rate</span>
                        <span className="font-bold text-[#1a1d33] dark:text-white text-sm">{v.heartRate} bpm</span>
                      </div>
                      <div className="bg-white dark:bg-[#151a33] p-2.5 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
                        <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] uppercase block font-sans">Temperature</span>
                        <span className="font-bold text-[#1a1d33] dark:text-white text-sm">{v.temp} °C</span>
                      </div>
                      <div className="bg-white dark:bg-[#151a33] p-2.5 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
                        <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] uppercase block font-sans">SpO2 / Weight</span>
                        <span className="font-bold text-[#1a1d33] dark:text-white text-sm">{v.spo2}% • {v.weight}kg</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'consultations' && (
            <div className="space-y-3">
              {patientConsults.length === 0 ? (
                <div className="p-8 text-center text-[#4a5072] dark:text-[#b4bad6] bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
                  <Stethoscope className="w-8 h-8 mx-auto mb-2 text-[#b9bfdc] dark:text-[#3a4180]" />
                  <p>No consultation records logged yet.</p>
                </div>
              ) : (
                patientConsults.map(c => (
                  <div key={c.id} className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] space-y-3 text-xs">
                    <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                      <span className="font-bold text-[#1a1d33] dark:text-white">Consultation #{c.id}</span>
                      <span className="text-[#4a5072] dark:text-[#b4bad6] font-mono">{new Date(c.consultedAt).toLocaleString('en-GB')} by {c.consultedBy}</span>
                    </div>
                    <div className="space-y-1.5">
                      <div><strong className="text-[#1a1d33] dark:text-[#e8eaf6]">Symptoms:</strong> <span className="text-[#4a5072] dark:text-[#b4bad6]">{c.symptoms}</span></div>
                      {c.historyOfPresentingComplaint && <div><strong className="text-[#1a1d33] dark:text-[#e8eaf6]">HPC Notes:</strong> <span className="text-[#4a5072] dark:text-[#b4bad6]">{c.historyOfPresentingComplaint}</span></div>}
                      <div><strong className="text-[#1a1d33] dark:text-[#e8eaf6]">Clinical Diagnosis:</strong> <span className="font-bold text-[#5b3fd0] dark:text-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c] px-2 py-0.5 rounded-[6px]">{c.diagnosis}</span></div>
                      {c.notes && <div><strong className="text-[#1a1d33] dark:text-[#e8eaf6]">Doctor Notes:</strong> <span className="text-[#4a5072] dark:text-[#b4bad6]">{c.notes}</span></div>}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'labs' && (
            <div className="space-y-3">
              {patientLabs.length === 0 ? (
                <div className="p-8 text-center text-[#4a5072] dark:text-[#b4bad6] bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
                  <FlaskConical className="w-8 h-8 mx-auto mb-2 text-[#b9bfdc] dark:text-[#3a4180]" />
                  <p>No lab tests ordered for this patient.</p>
                </div>
              ) : (
                patientLabs.map(l => (
                  <div key={l.id} className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] space-y-3 text-xs">
                    <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                      <span className="font-bold text-[#1a1d33] dark:text-white">{l.testName} ({l.id})</span>
                      <span className={`px-2 py-0.5 font-bold rounded-[6px] text-[10px] ${l.status === 'completed' ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'}`}>
                        {l.status === 'completed' ? 'Results Ready' : 'In Progress'}
                      </span>
                    </div>
                    {l.parameters && l.parameters.length > 0 && (
                      <div className="bg-white dark:bg-[#151a33] rounded-[10px] p-3 border border-[#d9dcee] dark:border-[#2c3262] space-y-1">
                        <span className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] block mb-1">Parameter Findings:</span>
                        {l.parameters.map((p, pIdx) => (
                          <div key={pIdx} className="flex justify-between font-mono text-[11px]">
                            <span className="text-[#4a5072] dark:text-[#b4bad6]">{p.name}:</span>
                            <span className="font-bold text-[#1a1d33] dark:text-white">{p.value} {p.unit} (Normal: {p.range})</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {l.resultNotes && <p className="text-[#4a5072] dark:text-[#b4bad6] italic">Notes: {l.resultNotes}</p>}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'prescriptions' && (
            <div className="space-y-3">
              {patientRx.length === 0 ? (
                <div className="p-8 text-center text-[#4a5072] dark:text-[#b4bad6] bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
                  <Pill className="w-8 h-8 mx-auto mb-2 text-[#b9bfdc] dark:text-[#3a4180]" />
                  <p>No prescriptions issued for this patient.</p>
                </div>
              ) : (
                patientRx.map(pr => (
                  <div key={pr.id} className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] space-y-3 text-xs">
                    <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                      <span className="font-bold text-[#1a1d33] dark:text-white">Prescription #{pr.id}</span>
                      <span className={`px-2 py-0.5 font-bold rounded-[6px] text-[10px] ${pr.status === 'dispensed' ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'}`}>
                        {pr.status === 'dispensed' ? 'Dispensed' : 'Awaiting Pharmacy'}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {pr.medications.map((m, mIdx) => (
                        <div key={mIdx} className="flex justify-between font-mono bg-white dark:bg-[#151a33] p-2 rounded-[8px] border border-[#d9dcee] dark:border-[#2c3262]">
                          <span className="text-[#1a1d33] dark:text-[#e8eaf6]"><strong>{m.drugName}</strong> ({m.dosage}, {m.frequency}, {m.duration})</span>
                          <span className="text-[#4a5072] dark:text-[#b4bad6]">Qty: {m.qtyPrescribed}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'invoices' && (
            <div className="space-y-3">
              {patientInvoices.length === 0 ? (
                <div className="p-8 text-center text-[#4a5072] dark:text-[#b4bad6] bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
                  <Receipt className="w-8 h-8 mx-auto mb-2 text-[#b9bfdc] dark:text-[#3a4180]" />
                  <p>No invoices recorded for this patient.</p>
                </div>
              ) : (
                patientInvoices.map(inv => (
                  <div key={inv.id} className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] space-y-3 text-xs">
                    <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                      <span className="font-bold text-[#1a1d33] dark:text-white font-mono">Invoice #{inv.id}</span>
                      <span className={`px-2.5 py-0.5 font-bold rounded-[6px] text-[10px] ${
                        inv.status === 'paid' ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                      }`}>
                        {inv.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="space-y-1 font-mono tabular-nums">
                      <div className="flex justify-between">
                        <span className="text-[#4a5072] dark:text-[#b4bad6]">Total Bill Amount:</span>
                        <span className="font-bold text-[#1a1d33] dark:text-white">{currency} {inv.totalAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#4a5072] dark:text-[#b4bad6]">Paid Amount:</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">{currency} {inv.paidAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#4a5072] dark:text-[#b4bad6]">Balance Due:</span>
                        <span className="font-bold text-rose-600 dark:text-rose-400">{currency} {(inv.totalAmount - inv.paidAmount).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end px-5 py-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-t border-[#d9dcee] dark:border-[#2c3262] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs rounded-[10px] transition-all cursor-pointer"
          >
            Close Patient Profile
          </button>
        </div>
      </div>
    </div>
  );
};
