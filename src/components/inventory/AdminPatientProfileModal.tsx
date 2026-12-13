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
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-4xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto my-8">
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-700 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-bold text-lg flex items-center justify-center border border-blue-200 dark:border-blue-800">
              {patient.name[0]}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-lg text-slate-900 dark:text-slate-100">{patient.name}</h3>
                <span className="text-xs font-mono font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 px-2.5 py-0.5 rounded-lg border border-blue-200 dark:border-blue-800">
                  {patient.id}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                {patient.gender} • {patient.age} Yrs {patient.dob ? `(DOB: ${patient.dob})` : ''} • Phone: {patient.phone}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-all cursor-pointer dark:text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-slate-100 dark:border-slate-700 overflow-x-auto gap-1">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                tab === id
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {tab === 'profile' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl space-y-3 border border-slate-100 dark:border-slate-700">
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Personal Information
                </h4>
                <div className="space-y-2 text-slate-700 dark:text-slate-300">
                  <div><span className="text-slate-400 font-mono">Full Name:</span> <strong>{patient.name}</strong></div>
                  <div><span className="text-slate-400 font-mono">Patient Code:</span> <strong className="font-mono">{patient.id}</strong></div>
                  <div><span className="text-slate-400 font-mono">Gender:</span> <strong>{patient.gender}</strong></div>
                  <div><span className="text-slate-400 font-mono">Age:</span> <strong>{patient.age} Years</strong></div>
                  {patient.dob && <div><span className="text-slate-400 font-mono">Date of Birth:</span> <strong>{patient.dob}</strong></div>}
                  <div><span className="text-slate-400 font-mono">Contact Phone:</span> <strong>{patient.phone}</strong></div>
                  <div><span className="text-slate-400 font-mono">Residential Address:</span> <strong>{patient.address || 'N/A'}</strong></div>
                  <div><span className="text-slate-400 font-mono">Registered On:</span> <strong>{new Date(patient.registeredAt).toLocaleString('en-GB')}</strong></div>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl space-y-3 border border-slate-100 dark:border-slate-700">
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-1.5">
                  <HeartPulse className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  Next of Kin &amp; Emergency Contact
                </h4>
                {patient.nextOfKinName ? (
                  <div className="space-y-2 text-slate-700 dark:text-slate-300">
                    <div><span className="text-slate-400 font-mono">NOK Name:</span> <strong>{patient.nextOfKinName}</strong></div>
                    <div><span className="text-slate-400 font-mono">Relationship:</span> <strong>{patient.nextOfKinRelationship}</strong></div>
                    <div><span className="text-slate-400 font-mono">Emergency Phone:</span> <strong className="font-mono">{patient.nextOfKinPhone}</strong></div>
                  </div>
                ) : (
                  <p className="text-slate-400 italic dark:text-slate-500">No Next of Kin record attached.</p>
                )}
              </div>
            </div>
          )}

          {tab === 'vitals' && (
            <div className="space-y-3">
              {patientVitals.length === 0 ? (
                <div className="p-8 text-center text-slate-400 bg-slate-50 dark:bg-slate-900/60 rounded-2xl">
                  <Activity className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                  <p>No vitals recorded for this patient yet.</p>
                </div>
              ) : (
                patientVitals.map(v => (
                  <div key={v.id} className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-100 dark:border-slate-700 space-y-3">
                    <div className="flex justify-between items-center text-xs border-b border-slate-200 dark:border-slate-700 pb-2">
                      <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">Vitals ID: {v.id}</span>
                      <span className="text-slate-500 dark:text-slate-400 font-mono">Recorded: {new Date(v.recordedAt).toLocaleString('en-GB')} by {v.recordedBy}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                      <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                        <span className="text-[10px] text-slate-400 uppercase block">Blood Pressure</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">{v.bpSystolic}/{v.bpDiastolic} mmHg</span>
                      </div>
                      <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                        <span className="text-[10px] text-slate-400 uppercase block">Heart Rate</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">{v.heartRate} bpm</span>
                      </div>
                      <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                        <span className="text-[10px] text-slate-400 uppercase block">Temperature</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">{v.temp} °C</span>
                      </div>
                      <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                        <span className="text-[10px] text-slate-400 uppercase block">SpO2 / Weight</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">{v.spo2}% • {v.weight}kg</span>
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
                <div className="p-8 text-center text-slate-400 bg-slate-50 dark:bg-slate-900/60 rounded-2xl">
                  <Stethoscope className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                  <p>No consultation records logged yet.</p>
                </div>
              ) : (
                patientConsults.map(c => (
                  <div key={c.id} className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-100 dark:border-slate-700 space-y-3 text-xs">
                    <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-700 pb-2">
                      <span className="font-bold text-slate-900 dark:text-slate-100">Consultation #{c.id}</span>
                      <span className="text-slate-500 dark:text-slate-400 font-mono">{new Date(c.consultedAt).toLocaleString('en-GB')} by {c.consultedBy}</span>
                    </div>
                    <div className="space-y-1.5">
                      <div><strong className="text-slate-700 dark:text-slate-300">Symptoms:</strong> <span className="text-slate-600 dark:text-slate-400">{c.symptoms}</span></div>
                      {c.historyOfPresentingComplaint && <div><strong className="text-slate-700 dark:text-slate-300">HPC Notes:</strong> <span className="text-slate-600 dark:text-slate-400">{c.historyOfPresentingComplaint}</span></div>}
                      <div><strong className="text-slate-700 dark:text-slate-300">Clinical Diagnosis:</strong> <span className="font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded">{c.diagnosis}</span></div>
                      {c.notes && <div><strong className="text-slate-700 dark:text-slate-300">Doctor Notes:</strong> <span className="text-slate-600 dark:text-slate-400">{c.notes}</span></div>}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'labs' && (
            <div className="space-y-3">
              {patientLabs.length === 0 ? (
                <div className="p-8 text-center text-slate-400 bg-slate-50 dark:bg-slate-900/60 rounded-2xl">
                  <FlaskConical className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                  <p>No lab tests ordered for this patient.</p>
                </div>
              ) : (
                patientLabs.map(l => (
                  <div key={l.id} className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-100 dark:border-slate-700 space-y-3 text-xs">
                    <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-700 pb-2">
                      <span className="font-bold text-slate-900 dark:text-slate-100">{l.testName} ({l.id})</span>
                      <span className={`px-2 py-0.5 font-bold rounded-full text-[10px] ${l.status === 'completed' ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'}`}>
                        {l.status === 'completed' ? 'Results Ready' : 'In Progress'}
                      </span>
                    </div>
                    {l.parameters && l.parameters.length > 0 && (
                      <div className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-200 dark:border-slate-700 space-y-1">
                        <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Parameter Findings:</span>
                        {l.parameters.map((p, pIdx) => (
                          <div key={pIdx} className="flex justify-between font-mono text-[11px]">
                            <span className="text-slate-500 dark:text-slate-400">{p.name}:</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">{p.value} {p.unit} (Normal: {p.range})</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {l.resultNotes && <p className="text-slate-600 dark:text-slate-400 italic">Notes: {l.resultNotes}</p>}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'prescriptions' && (
            <div className="space-y-3">
              {patientRx.length === 0 ? (
                <div className="p-8 text-center text-slate-400 bg-slate-50 dark:bg-slate-900/60 rounded-2xl">
                  <Pill className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                  <p>No prescriptions issued for this patient.</p>
                </div>
              ) : (
                patientRx.map(pr => (
                  <div key={pr.id} className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-100 dark:border-slate-700 space-y-3 text-xs">
                    <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-700 pb-2">
                      <span className="font-bold text-slate-900 dark:text-slate-100">Prescription #{pr.id}</span>
                      <span className={`px-2 py-0.5 font-bold rounded-full text-[10px] ${pr.status === 'dispensed' ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'}`}>
                        {pr.status === 'dispensed' ? 'Dispensed' : 'Awaiting Pharmacy'}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {pr.medications.map((m, mIdx) => (
                        <div key={mIdx} className="flex justify-between font-mono bg-white dark:bg-slate-800 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                          <span className="text-slate-800 dark:text-slate-200"><strong>{m.drugName}</strong> ({m.dosage}, {m.frequency}, {m.duration})</span>
                          <span className="text-slate-600 dark:text-slate-400">Qty: {m.qtyPrescribed}</span>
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
                <div className="p-8 text-center text-slate-400 bg-slate-50 dark:bg-slate-900/60 rounded-2xl">
                  <Receipt className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                  <p>No invoices recorded for this patient.</p>
                </div>
              ) : (
                patientInvoices.map(inv => (
                  <div key={inv.id} className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-100 dark:border-slate-700 space-y-3 text-xs">
                    <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-700 pb-2">
                      <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">Invoice #{inv.id}</span>
                      <span className={`px-2.5 py-0.5 font-bold rounded-full text-[10px] ${
                        inv.status === 'paid' ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                      }`}>
                        {inv.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="space-y-1 font-mono">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Total Bill Amount:</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">{currency} {inv.totalAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Paid Amount:</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">{currency} {inv.paidAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Balance Due:</span>
                        <span className="font-bold text-rose-600 dark:text-rose-400">{currency} {(inv.totalAmount - inv.paidAmount).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-700">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
          >
            Close Patient Profile
          </button>
        </div>
      </div>
    </div>
  );
};
