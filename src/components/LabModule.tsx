import React, { useState } from 'react';
import { LabTest, Patient, ClinicSettings } from '../types';
import LabReportPrintModal from './LabReportPrintModal';
import { 
  FlaskConical, 
  CheckCircle, 
  FileSpreadsheet, 
  Clock, 
  Beaker, 
  ChevronRight, 
  User, 
  HelpCircle,
  FileText,
  Printer
} from 'lucide-react';

interface LabModuleProps {
  labTests: LabTest[];
  patients: Patient[];
  clinicSettings?: ClinicSettings;
  onCompleteLabTest: (testId: string, parameters: { name: string; value: string; range: string; unit: string }[], resultNotes: string) => void;
}

export default function LabModule({ labTests, patients, clinicSettings, onCompleteLabTest }: LabModuleProps) {
  const [activeTab, setActiveTab] = useState<'pending' | 'completed'>('pending');
  const [selectedTestId, setSelectedTestId] = useState<string | null>(null);
  const [printTest, setPrintTest] = useState<LabTest | null>(null);
  
  // Results form state
  const [paramValues, setParamValues] = useState<Record<string, string>>({});
  const [resultNotes, setResultNotes] = useState('');

  const pendingTests = labTests.filter(t => t.status === 'ordered');
  const completedTests = labTests.filter(t => t.status === 'completed');
  const walkInLabPatients = patients.filter(
    p => p.status === 'waiting_lab' && !pendingTests.some(t => t.patientId === p.id)
  );

  const handleSelectTest = (test: LabTest) => {
    setSelectedTestId(test.id);
    const initialValues: Record<string, string> = {};
    test.parameters.forEach(p => {
      initialValues[p.name] = p.value || '';
    });
    setParamValues(initialValues);
    setResultNotes(test.resultNotes || '');
  };

  const handleValueChange = (paramName: string, val: string) => {
    setParamValues({
      ...paramValues,
      [paramName]: val
    });
  };

  const handleSubmitResults = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTestId) return;

    const test = labTests.find(t => t.id === selectedTestId);
    if (!test) return;

    // Map form values back to parameters
    const updatedParameters = test.parameters.map(p => ({
      ...p,
      value: paramValues[p.name] || 'N/A'
    }));

    onCompleteLabTest(selectedTestId, updatedParameters, resultNotes);
    setSelectedTestId(null);
    setParamValues({});
    setResultNotes('');
  };

  const currentTest = labTests.find(t => t.id === selectedTestId);
  const currentPatient = currentTest ? patients.find(p => p.id === currentTest.patientId) : null;

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-700 gap-1 overflow-x-auto no-scrollbar">
        <button
          onClick={() => { setActiveTab('pending'); setSelectedTestId(null); }}
          className={`flex items-center gap-2 py-2.5 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'pending'
              ? 'border-[#8D4BD5] text-[#8D4BD5] dark:text-purple-400 dark:border-purple-400'
              : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Beaker className="w-4 h-4" />
          Pending Lab Queue
        </button>
        <button
          onClick={() => { setActiveTab('completed'); setSelectedTestId(null); }}
          className={`flex items-center gap-2 py-2.5 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'completed'
              ? 'border-[#8D4BD5] text-[#8D4BD5] dark:text-purple-400 dark:border-purple-400'
              : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <CheckCircle className="w-4 h-4" />
          Completed Tests
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left main: Tests list */}
        <div className="lg:col-span-2 space-y-4">
          {activeTab === 'pending' && (
            <div className="space-y-4">
              {walkInLabPatients.length > 0 && (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-teal-200 dark:border-teal-800 shadow-xs overflow-hidden">
                  <div className="px-4 py-2.5 bg-teal-50/70 dark:bg-teal-950/40 border-b border-teal-100 dark:border-teal-900 flex items-center justify-between">
                    <span className="text-teal-800 dark:text-teal-300 font-semibold text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Beaker className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      Reception-Routed Lab Queue (Awaiting Test Request Selection)
                    </span>
                    <span className="text-[11px] font-mono bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 font-bold">
                      {walkInLabPatients.length} Waiting
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {walkInLabPatients.map(p => (
                      <div key={p.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-slate-100">{p.name}</span>
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">{p.id}</span>
                            {p.queueNumber && (
                              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                                {p.queueNumber}
                              </span>
                            )}
                            {p.priority === 'urgent' && (
                              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                                Urgent
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                            {p.gender} • {p.ageValue ?? p.age} {p.ageUnit === 'months' ? 'Mos' : 'Yrs'} • {p.phone}
                            {p.visitType ? ` • ${p.visitType.replace('_', '-')}` : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
              <div className="p-4 bg-purple-50/50 dark:bg-purple-950/40 border-b border-purple-100 dark:border-purple-900/50 flex items-center justify-between">
                <span className="text-purple-800 dark:text-purple-300 font-semibold text-sm flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  Diagnostic Investigations Ordered
                </span>
                <span className="text-xs font-mono bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-purple-100 dark:border-purple-800 text-purple-700 dark:text-purple-300 font-medium">
                  {pendingTests.length} Pending
                </span>
              </div>

              {pendingTests.length === 0 ? (
                <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                  <Clock className="w-12 h-12 mx-auto stroke-1 mb-3 text-slate-300 dark:text-slate-600" />
                  <p className="text-sm">No pending laboratory requests at the moment.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {pendingTests.map((test) => {
                    const patient = patients.find(p => p.id === test.patientId);
                    const isSelected = selectedTestId === test.id;
                    const isOtcLab = test.id.startsWith('L-OTC-') || test.orderedBy?.startsWith('OTC');
                    return (
                      <div 
                        key={test.id} 
                        className={`p-4 transition-all hover:bg-slate-50/60 dark:hover:bg-slate-700/50 flex items-center justify-between ${
                          isSelected ? 'bg-purple-50/30 dark:bg-purple-900/30 border-l-4 border-purple-600 dark:border-purple-400 pl-3' : ''
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-semibold text-sm text-slate-900 dark:text-slate-100">{test.testName}</h4>
                            <span className="text-[10px] bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-2 py-0.2 rounded-full font-mono font-bold">
                              {test.id}
                            </span>
                            {isOtcLab && (
                              <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full font-semibold">
                                OTC Lab-Only
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                            Patient: <span className="font-semibold text-slate-700 dark:text-slate-200">{patient?.name || 'Unknown'}</span> ({patient?.id}) • Ordered by {test.orderedBy}
                          </p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">Ordered At: {test.orderedAt.slice(11, 16)} (Today)</p>
                        </div>

                        <button
                          onClick={() => handleSelectTest(test)}
                          className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            isSelected 
                              ? 'bg-purple-600 dark:bg-purple-500 text-white' 
                              : 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/80'
                          }`}
                        >
                          Perform Test
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
              </div>
            </div>
          )}

          {activeTab === 'completed' && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
              <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="text-slate-800 dark:text-slate-200 font-semibold text-sm flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Completed Lab Logs (Today)
                </span>
                <span className="text-xs font-mono bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                  {completedTests.length} Recorded
                </span>
              </div>

              {completedTests.length === 0 ? (
                <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                  <FileSpreadsheet className="w-12 h-12 mx-auto stroke-1 mb-3 text-slate-300 dark:text-slate-600" />
                  <p className="text-sm">No completed tests logged today yet.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {completedTests.map((test) => {
                    const patient = patients.find(p => p.id === test.patientId);
                    const isOtcLab = test.id.startsWith('L-OTC-') || test.orderedBy?.startsWith('OTC');
                    return (
                      <div key={test.id} className="p-4 space-y-2 hover:bg-slate-50/50 dark:hover:bg-slate-700/50">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-semibold text-sm text-slate-900 dark:text-slate-100">{test.testName}</h4>
                              <span className="text-[9px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.2 rounded font-mono font-bold">
                                COMPLETED
                              </span>
                              {isOtcLab && (
                                <span className="text-[9px] bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 px-2 py-0.2 rounded font-semibold">
                                  OTC Lab-Only
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                              Patient: <span className="font-semibold text-slate-700 dark:text-slate-200">{patient?.name}</span> ({patient?.id}) • Tested by {test.conductedBy}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">{test.completedAt?.slice(11, 16)}</span>
                            <button
                              type="button"
                              onClick={() => setPrintTest(test)}
                              className="px-2.5 py-1 bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3 h-3" />
                              <span>Print Report</span>
                            </button>
                          </div>
                        </div>

                        {/* Parameter matrix preview */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-xl border border-slate-200/50 dark:border-slate-700/50">
                          {test.parameters.map((p, i) => (
                            <div key={i} className="text-[11px] font-mono border-r last:border-0 border-slate-200 dark:border-slate-700/50 pr-2 last:pr-0">
                              <p className="text-slate-400 dark:text-slate-400 truncate">{p.name}</p>
                              <p className="font-bold text-slate-800 dark:text-slate-200">{p.value} <span className="text-[9px] font-normal text-slate-400 dark:text-slate-500">{p.unit}</span></p>
                              <p className="text-[9px] text-slate-400 dark:text-slate-500 italic">Range: {p.range}</p>
                            </div>
                          ))}
                        </div>
                        {test.resultNotes && (
                          <p className="text-xs italic text-slate-600 dark:text-slate-300 bg-amber-50/50 dark:bg-amber-950/30 p-2 rounded border border-amber-100/30 dark:border-amber-900/30">
                            <strong>Summary Findings:</strong> {test.resultNotes}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right column: Form entry panel */}
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs p-4">
            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm mb-4 flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-2">
              <Beaker className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              Laboratorian Worksheet
            </h3>

            {selectedTestId && currentTest && currentPatient ? (
              <form onSubmit={handleSubmitResults} className="space-y-4">
                {/* Active test reference */}
                <div className="p-3.5 bg-purple-50/50 dark:bg-purple-950/40 rounded-xl border border-purple-100/50 dark:border-purple-900/50 space-y-1">
                  <p className="text-[10px] font-mono font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider">Test Ordered</p>
                  <h4 className="font-bold text-sm text-purple-900 dark:text-purple-200">{currentTest.testName}</h4>
                  <p className="text-xs text-purple-800 dark:text-purple-300 font-mono">Patient: {currentPatient.name} ({currentPatient.id})</p>
                </div>

                {/* Form fields for each parameter */}
                <div className="space-y-3 pt-2">
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider font-mono">Log Parameter Values</p>
                  
                  {currentTest.parameters.map((param) => (
                    <div key={param.name} className="space-y-1 p-2 bg-slate-50/50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">{param.name}</span>
                        <span className="text-[10px] text-slate-400 dark:text-slate-400 font-mono">Range: {param.range} {param.unit}</span>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          required
                          placeholder="Measured Value"
                          value={paramValues[param.name] || ''}
                          onChange={(e) => handleValueChange(param.name, e.target.value)}
                          className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-purple-500 font-mono"
                        />
                        {param.unit && (
                          <span className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-mono flex items-center px-2 rounded border border-slate-200 dark:border-slate-700">
                            {param.unit}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1 font-mono">
                    Lab Findings / Microscopic Remarks
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Describe microscopic features, observations, or warnings..."
                    value={resultNotes}
                    onChange={(e) => setResultNotes(e.target.value)}
                    className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-purple-500 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-purple-600 dark:bg-purple-500 hover:bg-purple-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  {currentTest.id.startsWith('L-OTC-') || currentTest.orderedBy?.startsWith('OTC')
                    ? 'Save & Complete OTC Lab Result'
                    : 'Save & Release Results to Doctor'}
                </button>
              </form>
            ) : (
              <div className="text-center py-12 text-slate-400 dark:text-slate-500">
                <FlaskConical className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                <p className="text-xs">Select an investigation from the pending list on the left to begin compiling values and remarks.</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Official Laboratory Report Print Modal */}
      <LabReportPrintModal
        isOpen={printTest !== null}
        onClose={() => setPrintTest(null)}
        labTest={printTest}
        patient={printTest ? patients.find(p => p.id === printTest.patientId) || null : null}
        clinicSettings={clinicSettings}
      />
    </div>
  );
}
