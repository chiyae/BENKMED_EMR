import React, { useMemo, useState } from 'react';
import { Patient, Vitals, Consultation, LabTest, Prescription, InventoryItem, PrescriptionItem, ConsultationDraft, InsuranceProvider, ClinicSettings, Invoice, Encounter } from '../types';
import PrescriptionPrintModal, { DoctorPrintDocType } from './PrescriptionPrintModal';
import LabReportPrintModal from './LabReportPrintModal';
import PatientHistoryView from './PatientHistoryView';
import ConsultationWorkspace from './ConsultationWorkspace';
import type { ConsultationSubmission } from './ConsultationWorkspace';
import { mergeLabCatalog } from '../utils/labCatalog';
import { getConsultationBillingStatus, getEffectiveBillingModel } from '../utils/serviceBilling';
import {
  Stethoscope,
  FlaskConical,
  CheckCircle,
  FileText,
  Search,
  AlertCircle,
  Activity,
  ArrowLeft,
  Users,
  ClipboardList,
  Clock,
  X,
  Filter,
  Eye,
  Printer,
} from 'lucide-react';

interface DoctorConsultProps {
  patients: Patient[];
  vitals: Vitals[];
  consultations: Consultation[];
  labTests: LabTest[];
  prescriptions: Prescription[];
  inventory: InventoryItem[];
  insuranceProviders?: InsuranceProvider[];
  clinicSettings?: ClinicSettings;
  invoices?: Invoice[];
  encounters?: Encounter[];
  onAddConsultation: (consultation: Omit<Consultation, 'id' | 'consultedAt'>) => void;
  currentUserName?: string;
  onCancelConsultationQueue?: (patientId: string) => void;
  onAmendConsultation?: (original: Consultation, submission: ConsultationSubmission) => void;
  onAddLabOrder: (patientId: string, testName: string, price: number) => void;
  onAddPrescription: (patientId: string, medications: PrescriptionItem[], price: number) => string; // returns Rx ID
  symptomsList?: string[];
  diagnosesList?: string[];
  consultationDrafts?: ConsultationDraft[];
  onSaveConsultationDraft?: (draft: ConsultationDraft) => void;
  onClearConsultationDraft?: (patientId: string) => void;
  onSendToLab?: (patientId: string, draft: ConsultationDraft, newlyOrderedLabs: { name: string; price: number }[]) => void;
  currency?: string;
  consultationFee?: number;
  selectedPatientId?: string | null;
  onSelectPatientId?: (patientId: string | null) => void;
  isHistoryOpen?: boolean;
  onHistoryOpenChange?: (open: boolean) => void;
}

export default function DoctorConsult({
  patients,
  vitals,
  consultations,
  labTests,
  prescriptions,
  inventory,
  insuranceProviders = [],
  clinicSettings,
  invoices = [],
  encounters = [],
  onAddConsultation,
  currentUserName,
  onCancelConsultationQueue,
  onAmendConsultation,
  onAddLabOrder,
  onAddPrescription,
  symptomsList = [],
  diagnosesList = [],
  consultationDrafts = [],
  onSaveConsultationDraft,
  onClearConsultationDraft,
  onSendToLab,
  currency = 'MWK',
  consultationFee = 1500,
  selectedPatientId: controlledPatientId,
  onSelectPatientId,
  isHistoryOpen: controlledHistoryOpen,
  onHistoryOpenChange,
}: DoctorConsultProps) {
  const [internalPatientId, setInternalPatientId] = useState<string | null>(null);
  const selectedPatientId = controlledPatientId !== undefined ? controlledPatientId : internalPatientId;
  const setSelectedPatientId = (id: string | null) => {
    if (onSelectPatientId) {
      onSelectPatientId(id);
    } else {
      setInternalPatientId(id);
    }
  };

  const [activeCardFilter, setActiveCardFilter] = useState<'all' | 'waiting_consult' | 'returned_lab' | 'labs_in_progress' | 'completed_today'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Printing modal states
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printDocType, setPrintDocType] = useState<DoctorPrintDocType>('prescription');
  const [isLabPrintModalOpen, setIsLabPrintModalOpen] = useState(false);
  const [labReportToPrint, setLabReportToPrint] = useState<LabTest | null>(null);
  const [printModalPatient, setPrintModalPatient] = useState<Patient | null>(null);
  const [printModalPrescriptions, setPrintModalPrescriptions] = useState<PrescriptionItem[]>([]);
  const [printModalConsultation, setPrintModalConsultation] = useState<Consultation | null>(null);
  const [printContextData, setPrintContextData] = useState<{
    diagnosis: string;
    symptoms: string;
    historyOfPresentingComplaint: string;
    notes: string;
    sickOffDays?: number;
  }>({
    diagnosis: '',
    symptoms: '',
    historyOfPresentingComplaint: '',
    notes: '',
  });

  // Modals & sub-view state
  const [internalHistoryOpen, setInternalHistoryOpen] = useState(false);
  const isHistoryModalOpen = controlledHistoryOpen !== undefined ? controlledHistoryOpen : internalHistoryOpen;
  const [historyReturnToConsultation, setHistoryReturnToConsultation] = useState(false);
  const [editingConsultationId, setEditingConsultationId] = useState<string | null>(null);
  const setIsHistoryModalOpen = (open: boolean) => {
    if (onHistoryOpenChange) {
      onHistoryOpenChange(open);
    } else {
      setInternalHistoryOpen(open);
    }
  };
  const [isLabHistoryModalOpen, setIsLabHistoryModalOpen] = useState(false);
  const [selectedLabReport, setSelectedLabReport] = useState<LabTest | null>(null);

  // Queue of patients for doctor filtered by active card selection
  const consultQueue = patients.filter(p => {
    const patientLabs = labTests.filter(l => l.patientId === p.id);
    const hasConsultationDraft = consultationDrafts.some(d => d.patientId === p.id);
    const isOtcOnlyLabCustomer =
      patientLabs.length > 0 &&
      patientLabs.every(l => l.id.startsWith('L-OTC-') || l.orderedBy?.startsWith('OTC')) &&
      !hasConsultationDraft;

    if (activeCardFilter === 'waiting_consult') {
      return p.status === 'waiting_consult';
    }
    if (activeCardFilter === 'returned_lab') {
      if (p.status !== 'waiting_lab' || isOtcOnlyLabCustomer) return false;
      return patientLabs.length > 0 && patientLabs.some(l => l.status === 'completed');
    }
    if (activeCardFilter === 'labs_in_progress') {
      if (p.status !== 'waiting_lab' || isOtcOnlyLabCustomer) return false;
      return patientLabs.length === 0 || !patientLabs.some(l => l.status === 'completed');
    }
    if (activeCardFilter === 'completed_today') {
      return consultations.some(c => c.patientId === p.id);
    }
    // Default 'all' active queue
    if (p.status === 'waiting_consult') return true;
    if (p.status === 'waiting_lab') {
      if (isOtcOnlyLabCustomer) return false;
      return patientLabs.length > 0 && patientLabs.some(l => l.status === 'completed');
    }
    if (hasConsultationDraft) return true;
    return false;
  });

  const handleSelectPatient = (id: string) => {
    setSelectedPatientId(id);
    setHistoryReturnToConsultation(false);
    setEditingConsultationId(null);
    setIsHistoryModalOpen(true);
    setSelectedLabReport(null);
  };

  const handleStartConsultation = (id: string) => {
    setSelectedPatientId(id);
    setHistoryReturnToConsultation(false);
    setEditingConsultationId(null);
    setIsHistoryModalOpen(false);
    setSelectedLabReport(null);
  };

  const currentPatient = patients.find(p => p.id === selectedPatientId);
  const editingConsultation = consultations.find(
    (consultation) => consultation.id === editingConsultationId && consultation.patientId === currentPatient?.id
  );
  const editingPrescription = editingConsultation?.prescriptionId
    ? prescriptions.find((prescription) => prescription.id === editingConsultation.prescriptionId)
    : undefined;
  const editingDraft: ConsultationDraft | undefined = editingConsultation
    ? {
        patientId: editingConsultation.patientId,
        symptoms: editingConsultation.symptoms,
        historyOfPresentingComplaint: editingConsultation.historyOfPresentingComplaint,
        diagnosis: editingConsultation.diagnosis,
        diagnosisNotes: editingConsultation.diagnosisNotes,
        notes: editingConsultation.notes,
        prescribedDrugs: editingPrescription?.medications || [],
        diagnosisStatus: editingConsultation.diagnosisStatus,
        visitType: editingConsultation.visitType,
        sickOffDays: editingConsultation.sickOffDays,
      }
    : undefined;
  const currentVitals = vitals.find(v => v.patientId === selectedPatientId);
  const currentLabs = [...labTests.filter(l => l.patientId === selectedPatientId)].sort((a, b) => new Date(b.completedAt || b.orderedAt).getTime() - new Date(a.completedAt || a.orderedAt).getTime());

  // Standard lab templates doctor can order (merged cleanly with clinicSettings customLabTests)
  const mergedAvailableLabs = useMemo(() => {
    return mergeLabCatalog(clinicSettings?.customLabTests).map(c => ({
      name: c.name,
      price: c.price,
    }));
  }, [clinicSettings?.customLabTests]);

  return (
    <div className="space-y-6">
      {!selectedPatientId ? (
        /* SCREEN A: DOCTOR'S DASHBOARD & SPONTANEOUS PATIENT QUEUE */
        <div className="space-y-6">
          {/* Welcome & Overview Banner */}
          <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl p-6 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="font-sans font-bold text-gray-900 dark:text-slate-100 text-lg flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Clinical Consultation Hub
                </h2>
                <p className="text-xs text-gray-600 dark:text-slate-300 mt-1">
                  Manage patient triage queue, examine live-refreshing laboratory diagnostic panels, and issue digital prescriptions.
                </p>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/50 px-3 py-1.5 rounded-lg border border-gray-100 dark:border-slate-700 text-xs text-gray-500 dark:text-slate-400 font-mono">
                <Clock className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
                <span>Duty Room: GP Cabin 1</span>
              </div>
            </div>
          </div>

          {/* Clinical Queue Stats Cards (Active & Clickable Filters) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            
            {/* Card 1: Awaiting GP Consult (Grape Light Accent #8D4BD5) */}
            <button
              type="button"
              onClick={() => setActiveCardFilter(prev => prev === 'waiting_consult' ? 'all' : 'waiting_consult')}
              className={`w-full text-left rounded-xl p-4 flex items-center justify-between gap-3.5 transition-all cursor-pointer border ${
                activeCardFilter === 'waiting_consult'
                  ? 'bg-purple-50/70 dark:bg-purple-950/40 border-purple-500 ring-2 ring-purple-500/20 shadow-xs'
                  : 'bg-white dark:bg-slate-800 hover:border-purple-300 dark:hover:border-purple-600 border-slate-200 dark:border-slate-700 shadow-xs'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block truncate">Awaiting GP Consult</span>
                  <span className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 mt-0.5 block">
                    {patients.filter(p => p.status === 'waiting_consult').length}
                  </span>
                </div>
              </div>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 ${
                activeCardFilter === 'waiting_consult'
                  ? 'bg-purple-200 text-purple-950 dark:bg-purple-900 dark:text-purple-200'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}>
                {activeCardFilter === 'waiting_consult' ? 'Active' : 'Filter'}
              </span>
            </button>

            {/* Card 2: Returned Lab Reviews (Fuchsia Accent) */}
            <button
              type="button"
              onClick={() => setActiveCardFilter(prev => prev === 'returned_lab' ? 'all' : 'returned_lab')}
              className={`w-full text-left rounded-xl p-4 flex items-center justify-between gap-3.5 transition-all cursor-pointer border ${
                activeCardFilter === 'returned_lab'
                  ? 'bg-fuchsia-50/70 dark:bg-fuchsia-950/40 border-fuchsia-500 ring-2 ring-fuchsia-500/20 shadow-xs'
                  : 'bg-white dark:bg-slate-800 hover:border-fuchsia-300 dark:hover:border-fuchsia-600 border-slate-200 dark:border-slate-700 shadow-xs'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-fuchsia-50 dark:bg-fuchsia-950/60 border border-fuchsia-200 dark:border-fuchsia-800 flex items-center justify-center text-fuchsia-600 dark:text-fuchsia-400 shrink-0">
                  <FlaskConical className="w-5 h-5 animate-pulse" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block truncate">Returned Lab Reviews</span>
                  <span className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 mt-0.5 block">
                    {patients.filter(p => {
                      if (p.status !== 'waiting_lab') return false;
                      const patientLabs = labTests.filter(l => l.patientId === p.id);
                      const isOtcOnly =
                        patientLabs.length > 0 &&
                        patientLabs.every(l => l.id.startsWith('L-OTC-') || l.orderedBy?.startsWith('OTC')) &&
                        !consultationDrafts.some(d => d.patientId === p.id);
                      if (isOtcOnly) return false;
                      return patientLabs.length > 0 && patientLabs.some(l => l.status === 'completed');
                    }).length}
                  </span>
                </div>
              </div>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 ${
                activeCardFilter === 'returned_lab'
                  ? 'bg-fuchsia-200 text-fuchsia-950 dark:bg-fuchsia-900 dark:text-fuchsia-200'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}>
                {activeCardFilter === 'returned_lab' ? 'Active' : 'Filter'}
              </span>
            </button>

            {/* Card 3: Labs In Progress (Indigo Accent #B298DC) */}
            <button
              type="button"
              onClick={() => setActiveCardFilter(prev => prev === 'labs_in_progress' ? 'all' : 'labs_in_progress')}
              className={`w-full text-left rounded-xl p-4 flex items-center justify-between gap-3.5 transition-all cursor-pointer border ${
                activeCardFilter === 'labs_in_progress'
                  ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                  : 'bg-white dark:bg-slate-800 hover:border-indigo-300 dark:hover:border-indigo-600 border-slate-200 dark:border-slate-700 shadow-xs'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                  <Clock className="w-5 h-5 animate-spin-slow" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block truncate">Labs In Progress</span>
                  <span className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 mt-0.5 block">
                    {patients.filter(p => {
                      if (p.status !== 'waiting_lab') return false;
                      const patientLabs = labTests.filter(l => l.patientId === p.id);
                      const isOtcOnly =
                        patientLabs.length > 0 &&
                        patientLabs.every(l => l.id.startsWith('L-OTC-') || l.orderedBy?.startsWith('OTC')) &&
                        !consultationDrafts.some(d => d.patientId === p.id);
                      if (isOtcOnly) return false;
                      return patientLabs.length === 0 || !patientLabs.some(l => l.status === 'completed');
                    }).length}
                  </span>
                </div>
              </div>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 ${
                activeCardFilter === 'labs_in_progress'
                  ? 'bg-indigo-200 text-indigo-950 dark:bg-indigo-900 dark:text-indigo-200'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}>
                {activeCardFilter === 'labs_in_progress' ? 'Active' : 'Filter'}
              </span>
            </button>

            {/* Card 4: Consults Completed Today (Blue Accent #B8D0EB) */}
            <button
              type="button"
              onClick={() => setActiveCardFilter(prev => prev === 'completed_today' ? 'all' : 'completed_today')}
              className={`w-full text-left rounded-xl p-4 flex items-center justify-between gap-3.5 transition-all cursor-pointer border ${
                activeCardFilter === 'completed_today'
                  ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                  : 'bg-white dark:bg-slate-800 hover:border-blue-300 dark:hover:border-blue-600 border-slate-200 dark:border-slate-700 shadow-xs'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block truncate">Consults Completed</span>
                  <span className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 mt-0.5 block">
                    {consultations.length}
                  </span>
                </div>
              </div>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 ${
                activeCardFilter === 'completed_today'
                  ? 'bg-blue-200 text-blue-950 dark:bg-blue-900 dark:text-blue-200'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}>
                {activeCardFilter === 'completed_today' ? 'Active' : 'Filter'}
              </span>
            </button>

          </div>

          {/* Spacious Patient Queue Database List */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm uppercase tracking-wider flex items-center gap-2">
                  <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400 animate-pulse" />
                  {activeCardFilter === 'waiting_consult' && 'People Awaiting Consultation'}
                  {activeCardFilter === 'returned_lab' && 'People with Returned Lab Results'}
                  {activeCardFilter === 'labs_in_progress' && 'People with Labs Pending'}
                  {activeCardFilter === 'completed_today' && 'People Consulted Today'}
                  {activeCardFilter === 'all' && 'Active Waiting Queue & Returned Labs'}
                </h3>
                <p className="text-xs text-gray-400 dark:text-slate-400 mt-0.5">
                  Click <span className="font-bold text-blue-600 dark:text-blue-400">View Person</span> to review the patient history.
                </p>
              </div>

              {/* Patient Query Filter */}
              <div className="flex items-center gap-3">
                {activeCardFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setActiveCardFilter('all')}
                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reset Card Filter
                  </button>
                )}
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400 dark:text-slate-400" />
                  <input
                    type="text"
                    placeholder="Filter list by Name or ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full text-xs pl-9 pr-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-900/50 text-gray-800 dark:text-slate-100 focus:outline-blue-500 focus:bg-white dark:focus:bg-slate-800 transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Active Card Filter Banner */}
            {activeCardFilter !== 'all' && (
              <div className="bg-blue-50/80 dark:bg-blue-950/80 border-b border-blue-100 dark:border-blue-900 px-5 py-2.5 flex items-center justify-between text-xs font-semibold text-blue-900 dark:text-blue-100">
                <div className="flex items-center gap-2">
                  <Filter className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>
                    Showing list of <strong>{consultQueue.length}</strong> people in: <span className="font-bold underline">{
                      activeCardFilter === 'waiting_consult' ? 'Awaiting GP Consult' :
                      activeCardFilter === 'returned_lab' ? 'Returned Lab Reviews' :
                      activeCardFilter === 'labs_in_progress' ? 'Labs In Progress' : 'Consults Completed Today'
                    }</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveCardFilter('all')}
                  className="text-[11px] font-bold text-blue-700 dark:text-blue-300 hover:underline cursor-pointer"
                >
                  Clear Filter
                </button>
              </div>
            )}

            <div className="divide-y divide-gray-100 dark:divide-slate-700">
              {consultQueue.length === 0 ? (
                <div className="p-12 text-center text-gray-400 dark:text-slate-400">
                  <Users className="w-12 h-12 mx-auto stroke-1 text-gray-300 dark:text-slate-600 mb-3" />
                  <p className="text-sm font-semibold text-gray-500 dark:text-slate-400">No people found in this section.</p>
                  <p className="text-xs text-gray-400 dark:text-slate-400 mt-1">Try clicking another active card or resetting filters above.</p>
                </div>
              ) : (
                (() => {
                  const filtered = consultQueue.filter(p => 
                    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                    p.id.toLowerCase().includes(searchQuery.toLowerCase())
                  );

                  if (filtered.length === 0) {
                    return (
                      <p className="p-8 text-xs text-gray-400 dark:text-slate-400 italic text-center">
                        No person in this list matches your search query.
                      </p>
                    );
                  }

                  return filtered.map((p) => {
                    const isLabReview = p.status === 'waiting_lab';
                    const ptVitals = vitals.find(v => v.patientId === p.id);
                    const hasDraft = consultationDrafts.some(d => d.patientId === p.id);
                    
                    return (
                      <div 
                        key={p.id}
                        className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all"
                      >
                        {/* Profile Info */}
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-sans font-bold text-gray-900 dark:text-slate-100 text-sm hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                              {p.name}
                            </h4>
                            <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold px-2 py-0.5 rounded border border-gray-200 dark:border-slate-700 dark:border-slate-600">
                              {p.id}
                            </span>
                            {ptVitals && (ptVitals.bpSystolic >= 140 || ptVitals.bpDiastolic >= 90 || ptVitals.temp >= 38.0 || (ptVitals.spo2 && ptVitals.spo2 < 95)) && (
                              <span className="font-mono text-[10px] bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 font-bold px-2 py-0.5 rounded border border-rose-200 dark:border-rose-800 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                                Vitals Alert
                              </span>
                            )}
                          </div>
                          
                          <p className="text-xs text-gray-500 dark:text-slate-400">
                            Age: <strong className="text-gray-700 dark:text-slate-200">{p.age} Yrs</strong> • Gender: <strong className="text-gray-700 dark:text-slate-200">{p.gender}</strong>{p.phone ? <> • Phone: <span className="font-mono">{p.phone}</span></> : null}
                          </p>
                        </div>

                        {/* Recent Triage Vitals Summary */}
                        <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-gray-100 dark:border-slate-700 max-w-sm">
                          {ptVitals ? (
                            <div className="grid grid-cols-3 gap-x-4 gap-y-0.5 text-[11px] font-mono">
                              <div>
                                <span className="text-[9px] text-gray-400 dark:text-slate-400 font-bold uppercase block">BP</span>
                                <span className={`font-bold ${(ptVitals.bpSystolic >= 140 || ptVitals.bpDiastolic >= 90) ? 'text-rose-600 dark:text-rose-400' : 'text-gray-800 dark:text-slate-200'}`}>
                                  {ptVitals.bpSystolic}/{ptVitals.bpDiastolic}
                                </span>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 dark:text-slate-400 font-bold uppercase block">TEMP</span>
                                <span className={`font-bold ${ptVitals.temp >= 38 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                  {ptVitals.temp}°C
                                </span>
                              </div>
                              <div>
                                <span className="text-[9px] text-gray-400 dark:text-slate-400 font-bold uppercase block">PULSE</span>
                                <span className={`font-bold ${(ptVitals.heartRate > 100 || ptVitals.heartRate < 55) ? 'text-amber-600 dark:text-amber-400' : 'text-gray-800 dark:text-slate-200'}`}>
                                  {ptVitals.heartRate} bpm
                                </span>
                              </div>
                            </div>
                          ) : (
                            <p className="text-[11px] text-gray-400 dark:text-slate-400 italic">No triage vitals captured today.</p>
                          )}
                        </div>

                        {/* Badges & Actions */}
                        <div className="flex items-center gap-2 self-end lg:self-auto shrink-0">
                          {hasDraft && (
                            <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 font-bold px-2.5 py-1 rounded-full border border-amber-100 dark:border-amber-800 text-xs">
                              <FileText className="w-3.5 h-3.5" />
                              Draft In-Progress
                            </div>
                          )}

                          {isLabReview ? (
                            <div className="flex items-center gap-1.5 text-xs bg-purple-50 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 font-bold px-2.5 py-1 rounded-full border border-purple-100 dark:border-purple-800">
                              <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-ping" />
                              Lab Results Ready
                            </div>
                          ) : (
                            <div className="text-xs bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 font-bold px-2.5 py-1 rounded-full border border-blue-100 dark:border-blue-800">
                              Ready for GP Visit
                            </div>
                          )}

                          {p.status === 'waiting_consult' && (() => {
                            const activeEnc = [...encounters]
                              .filter(e => e.patientId === p.id && e.status !== 'completed' && e.status !== 'discharged')
                              .sort((a, b) => Date.parse(b.checkInTime) - Date.parse(a.checkInTime))[0];
                            const consultBilling = getConsultationBillingStatus(p.id, invoices, {
                              encounterId: activeEnc?.id,
                              billingModel: getEffectiveBillingModel(activeEnc, clinicSettings),
                              allowInsuredBypass: clinicSettings?.allowInsuredBypassUpfrontPayment !== false,
                            });
                            return (
                              <>
                                {!consultBilling.canProceed && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                    <AlertCircle className="w-3 h-3" />
                                    <span>Consult Fee Due ({currency} {consultBilling.amountDue.toLocaleString()})</span>
                                  </span>
                                )}
                                <button
                                  type="button"
                                  disabled={!consultBilling.canProceed}
                                  onClick={() => handleStartConsultation(p.id)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-2 font-bold text-xs rounded-xl shadow-xs transition-all ${
                                    consultBilling.canProceed
                                      ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                                      : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                                  }`}
                                  title={!consultBilling.canProceed ? 'Patient must pay consultation fee at cashier first.' : undefined}
                                >
                                  <Stethoscope className="w-3.5 h-3.5" />
                                  <span>{consultBilling.canProceed ? 'Initiate Consultation' : 'Awaiting Payment'}</span>
                                </button>
                                {onCancelConsultationQueue && (
                                  <button
                                    type="button"
                                    onClick={() => onCancelConsultationQueue(p.id)}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-bold text-xs rounded-xl transition-all cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                    <span>Remove from Queue</span>
                                  </button>
                                )}
                              </>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => handleSelectPatient(p.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Person</span>
                          </button>
                        </div>
                      </div>
                    );
                  });
                })()
              )}
            </div>
          </div>
        </div>
      ) : isHistoryModalOpen && currentPatient ? (
        <PatientHistoryView
          patient={currentPatient}
          vitals={vitals}
          consultations={consultations}
          labTests={labTests}
          prescriptions={prescriptions}
          insuranceProviders={insuranceProviders}
          clinicSettings={clinicSettings}
          onBack={() => {
            setIsHistoryModalOpen(false);
            if (!historyReturnToConsultation) setSelectedPatientId(null);
          }}
          backLabel={historyReturnToConsultation ? 'Back to consultation' : 'Back to patient queue'}
          onStartConsultation={
            !historyReturnToConsultation &&
            activeCardFilter !== 'completed_today' &&
            activeCardFilter !== 'labs_in_progress' &&
            consultQueue.some((patient) => patient.id === currentPatient.id)
              ? () => {
                  setEditingConsultationId(null);
                  setIsHistoryModalOpen(false);
                }
              : undefined
          }
          onAmendConsultation={
            onAmendConsultation
              ? (consultationId) => {
                  setEditingConsultationId(consultationId);
                  setHistoryReturnToConsultation(false);
                  setIsHistoryModalOpen(false);
                }
              : undefined
          }
          hideHeader={false}
          onInspectLabReport={(lab) => {
            setSelectedLabReport(lab);
            setIsLabHistoryModalOpen(true);
          }}
        />
      ) : currentPatient ? (
        <ConsultationWorkspace
          patient={currentPatient}
          vitals={vitals}
          consultations={consultations}
          labTests={labTests}
          prescriptions={prescriptions}
          inventory={inventory}
          insuranceProviders={insuranceProviders}
          clinicSettings={clinicSettings}
          symptomsList={symptomsList}
          diagnosesList={diagnosesList}
          availableLabs={mergedAvailableLabs}
          existingDraft={
            editingConsultation
              ? editingDraft
              : consultationDrafts.find((draft) => draft.patientId === currentPatient.id)
          }
          editingConsultation={editingConsultation}
          currency={currency}
          consultationFee={consultationFee}
          onBackToQueue={() => {
            setEditingConsultationId(null);
            setSelectedPatientId(null);
            setActiveCardFilter('waiting_consult');
          }}
          onCancelAmendment={() => {
            setEditingConsultationId(null);
            setHistoryReturnToConsultation(false);
            setIsHistoryModalOpen(true);
          }}
          onOpenPatientHistory={() => {
            setHistoryReturnToConsultation(true);
            setIsHistoryModalOpen(true);
          }}
          onOpenLabResultsModal={() => {
            setSelectedLabReport(null);
            setIsLabHistoryModalOpen(true);
          }}
          onOpenPrintModal={(payload) => {
            setPrintDocType(payload.docType);
            setPrintModalPatient(currentPatient);
            setPrintModalPrescriptions(payload.prescriptions);
            setPrintModalConsultation(null);
            setPrintContextData({
              diagnosis: payload.diagnosis,
              symptoms: payload.symptoms,
              historyOfPresentingComplaint: payload.historyOfPresentingComplaint,
              notes: payload.notes,
              sickOffDays: payload.sickOffDays,
            });
            setIsPrintModalOpen(true);
          }}
          onSaveDraft={(draft) => {
            onSaveConsultationDraft?.(draft);
          }}
          onSubmitConsult={(payload) => {
            if (editingConsultation) {
              if (!payload.amendmentReason || !onAmendConsultation) return;
              onAmendConsultation(editingConsultation, payload);
              setEditingConsultationId(null);
              setHistoryReturnToConsultation(false);
              setIsHistoryModalOpen(true);
              return;
            }
            if (payload.orderedLabTests.length > 0) {
              if (onSendToLab) {
                onSendToLab(
                  currentPatient.id,
                  {
                    patientId: currentPatient.id,
                    symptoms: payload.symptoms,
                    historyOfPresentingComplaint: payload.historyOfPresentingComplaint,
                    diagnosis: payload.diagnosis,
                    diagnosisStatus: payload.diagnosisStatus,
                    visitType: payload.visitType,
                    sickOffDays: payload.sickOffDays,
                    notes: payload.notes,
                    prescribedDrugs: payload.prescribedDrugs,
                  },
                  payload.orderedLabTests
                );
              } else {
                payload.orderedLabTests.forEach(test => {
                  onAddLabOrder(currentPatient.id, test.name, test.price);
                });
              }
            } else {
              let rxId: string | undefined = undefined;
              if (payload.prescribedDrugs.length > 0) {
                const rxPrice = payload.prescribedDrugs.reduce((sum, current) => {
                  const invItem = inventory.find(i => i.id === current.drugId);
                  return sum + (invItem ? invItem.unitPrice * current.qtyPrescribed : 0);
                }, 0);
                rxId = onAddPrescription(currentPatient.id, payload.prescribedDrugs, rxPrice);
              }

              onAddConsultation({
                patientId: currentPatient.id,
                vitalsId: currentVitals?.id,
                symptoms: payload.symptoms,
                historyOfPresentingComplaint: payload.historyOfPresentingComplaint,
                diagnosis: payload.diagnosis,
                diagnosisStatus: payload.diagnosisStatus,
                diagnosisNotes: payload.diagnosisNotes,
                visitType: payload.visitType,
                sickOffDays: payload.sickOffDays,
                department: 'OPD',
                notes: payload.notes,
                consultedBy: currentUserName || 'Not recorded',
                labTestIds: [],
                prescriptionId: rxId,
                price: consultationFee,
              });

              onClearConsultationDraft?.(currentPatient.id);
            }
          }}
        />
      ) : null}

      {/* Dedicated LIS Lab History and Reports Modal */}
      {isLabHistoryModalOpen && (
        <div className="fixed inset-0 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 z-50 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] w-full max-w-3xl max-h-[92vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="bg-[#1b2141] dark:bg-[#0b0e1f] border-b border-[#2c3262] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/10 rounded-[10px]">
                  <FlaskConical className="w-5 h-5 text-[#c4b5fd]" />
                </div>
                <div>
                  <h3 className="font-sans font-bold text-sm text-white">
                    {selectedLabReport ? 'Laboratory Result Sheet' : "Patient's Lab History & Records"}
                  </h3>
                  <p className="text-xs text-[#b4bad6] font-medium">
                    {selectedLabReport ? 'Official Diagnostic Lab Report' : `All investigations ordered for ${currentPatient?.name}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsLabHistoryModalOpen(false);
                  setSelectedLabReport(null);
                }}
                className="p-1.5 hover:bg-white/10 rounded-[10px] text-[#b4bad6] hover:text-white transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* If NOT viewing a specific report details, render the LIST page */}
            {!selectedLabReport ? (
              <>
                {/* Patient Summary Bar */}
                <div className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-3 grid grid-cols-3 gap-4 text-xs shrink-0">
                  <div>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] font-mono text-[10px] uppercase font-semibold block">Patient Name</span>
                    <span className="font-bold text-[#1a1d33] dark:text-white">{currentPatient?.name || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] font-mono text-[10px] uppercase font-semibold block">Patient ID</span>
                    <span className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] font-mono">{currentPatient?.id}</span>
                  </div>
                  <div>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] font-mono text-[10px] uppercase font-semibold block">Age / Gender</span>
                    <span className="font-bold text-[#1a1d33] dark:text-[#e8eaf6]">{currentPatient?.age} Yrs • {currentPatient?.gender}</span>
                  </div>
                </div>

                {/* Lab List Body */}
                <div className="p-5 overflow-y-auto flex-1 min-h-0 space-y-3">
                  <div className="flex items-center justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                    <h4 className="text-xs font-bold text-[#1a1d33] dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                      <ClipboardList className="w-4 h-4 text-[#7c5cf0] dark:text-[#c4b5fd]" />
                      Historical Investigations ({currentLabs.length})
                    </h4>
                    <span className="text-[11px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] px-2.5 py-0.5 rounded-[6px] border border-[#c4b5fd] dark:border-[#4c3a94] font-mono tabular-nums font-bold">
                      {currentLabs.filter(l => l.status === 'completed').length} Completed • {currentLabs.filter(l => l.status === 'ordered').length} Pending
                    </span>
                  </div>

                  {currentLabs.length === 0 ? (
                    <div className="py-10 text-center bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-dashed border-[#b9bfdc] dark:border-[#3a4180]">
                      <FlaskConical className="w-9 h-9 text-[#b9bfdc] dark:text-[#3a4180] mx-auto mb-2" />
                      <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-medium">No laboratory records exist for this patient.</p>
                      <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] mt-1">Order lab templates from the left panel to request tests.</p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {currentLabs.map((lab, idx) => (
                        <div
                          key={`lab-rec-${lab.id}-${idx}`}
                          onClick={() => {
                            if (lab.status === 'completed') {
                              setSelectedLabReport(lab);
                            }
                          }}
                          className={`flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-[12px] border transition-all text-xs ${
                            lab.status === 'completed'
                              ? 'bg-white dark:bg-[#151a33] hover:border-[#7c5cf0] border-[#d9dcee] dark:border-[#2c3262] cursor-pointer'
                              : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] border-dashed text-[#4a5072] dark:text-[#b4bad6] select-none'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-[#1a1d33] dark:text-white">
                                {lab.testName}
                              </span>
                              <span className="text-[10px] font-mono text-[#4a5072] dark:text-[#b4bad6]">
                                ID: {lab.id}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                              <span>
                                Ordered: <strong className="text-[#1a1d33] dark:text-[#e8eaf6]">{new Date(lab.orderedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</strong>
                              </span>
                              {lab.completedAt && (
                                <>
                                  <span className="text-[#b9bfdc] dark:text-[#3a4180]">•</span>
                                  <span>
                                    Ready: <strong className="text-[#5b3fd0] dark:text-[#c4b5fd]">{new Date(lab.completedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</strong>
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 mt-2 sm:mt-0 self-end sm:self-auto">
                            {lab.status === 'completed' ? (
                              <>
                                <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-[6px] font-mono uppercase">
                                  Completed
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedLabReport(lab);
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-bold rounded-[8px] transition-all cursor-pointer"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                  View Results
                                </button>
                              </>
                            ) : (
                              <span className="text-[10px] font-bold px-2.5 py-0.5 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded-[6px] font-mono uppercase flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                                Awaiting Lab Tech
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Modal Footer */}
                <div className="px-5 py-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-t border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-end shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsLabHistoryModalOpen(false)}
                    className="px-4 py-2 bg-white dark:bg-[#151a33] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] text-xs font-bold transition-all cursor-pointer"
                  >
                    Close History
                  </button>
                </div>
              </>
            ) : (
              /* If viewing a SPECIFIC report, render the detailed report view */
              <>
                {/* Back Link Button inside modal */}
                <div className="bg-[#ede9fe]/60 dark:bg-[#2a1f5c]/40 border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-2 flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedLabReport(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Lab History List
                  </button>
                </div>

                {/* Patient & Specimen Info Block */}
                <div className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-3 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs shrink-0">
                  <div>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] font-mono text-[10px] uppercase font-semibold block">Patient Name</span>
                    <span className="font-bold text-[#1a1d33] dark:text-white">{currentPatient?.name || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] font-mono text-[10px] uppercase font-semibold block">Patient ID</span>
                    <span className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] font-mono">{selectedLabReport.patientId}</span>
                  </div>
                  <div>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] font-mono text-[10px] uppercase font-semibold block">Age / Gender</span>
                    <span className="font-bold text-[#1a1d33] dark:text-[#e8eaf6]">{currentPatient?.age} Yrs • {currentPatient?.gender}</span>
                  </div>
                  <div>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] font-mono text-[10px] uppercase font-semibold block">Accession ID</span>
                    <span className="font-mono font-bold text-[#5b3fd0] dark:text-[#c4b5fd]">{selectedLabReport.id}</span>
                  </div>

                  <div>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] font-mono text-[10px] uppercase font-semibold block">Specimen Test</span>
                    <span className="font-bold text-[#1a1d33] dark:text-white">{selectedLabReport.testName}</span>
                  </div>
                  <div>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] font-mono text-[10px] uppercase font-semibold block">Requested By</span>
                    <span className="font-bold text-[#1a1d33] dark:text-[#e8eaf6]">{selectedLabReport.orderedBy || 'Clinician'}</span>
                  </div>
                  <div>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] font-mono text-[10px] uppercase font-semibold block">Date Ordered</span>
                    <span className="font-mono text-[#4a5072] dark:text-[#b4bad6]">
                      {new Date(selectedLabReport.orderedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] font-mono text-[10px] uppercase font-semibold block">Date Completed</span>
                    <span className="font-mono text-[#4a5072] dark:text-[#b4bad6]">
                      {selectedLabReport.completedAt 
                        ? new Date(selectedLabReport.completedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) 
                        : 'N/A'}
                    </span>
                  </div>
                </div>

                {/* Results Body */}
                <div className="p-5 overflow-y-auto min-h-0 space-y-4 flex-1">
                  <div>
                    <h4 className="text-xs font-bold text-[#1a1d33] dark:text-white uppercase tracking-wider mb-2 flex items-center gap-1.5 border-b border-[#d9dcee] dark:border-[#2c3262] pb-1.5">
                      <CheckCircle className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> Measured Biomarkers &amp; Quantitative Results
                    </h4>
                    
                    <div className="overflow-hidden border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33]">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] text-[10px] font-mono text-[#4a5072] dark:text-[#b4bad6] font-bold uppercase">
                            <th className="px-4 py-2.5">Biomarker Parameter</th>
                            <th className="px-4 py-2.5 text-right">Measured Value</th>
                            <th className="px-4 py-2.5 text-right">Clinical Reference Range</th>
                            <th className="px-4 py-2.5 text-center">Clinical Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#d9dcee]/70 dark:divide-[#2c3262]/70 text-xs">
                          {selectedLabReport.parameters.map((param, idx) => {
                            const valLower = String(param.value).toLowerCase();
                            const isAbnormal = valLower.includes('positive') || valLower.includes('+') || valLower.includes('high') || valLower.includes('abnormal') || valLower.includes('*');
                            
                            return (
                              <tr key={idx} className="hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] transition-colors">
                                <td className="px-4 py-2.5 text-[#1a1d33] dark:text-white font-bold">{param.name}</td>
                                <td className="px-4 py-2.5 text-right font-mono tabular-nums font-bold text-[#1a1d33] dark:text-white">
                                  {param.value} <span className="text-[10px] font-normal text-[#4a5072] dark:text-[#b4bad6]">{param.unit}</span>
                                </td>
                                <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                                  {param.range}
                                </td>
                                <td className="px-4 py-2.5 text-center">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-[6px] text-[10px] font-bold uppercase font-mono ${
                                    isAbnormal 
                                      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900' 
                                      : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                                  }`}>
                                    {isAbnormal ? 'Out of Range' : 'Normal'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {selectedLabReport.resultNotes && (
                    <div className="bg-[#ede9fe]/40 dark:bg-[#2a1f5c]/40 p-3.5 rounded-[12px] border border-[#c4b5fd] dark:border-[#4c3a94] space-y-1">
                      <span className="text-[10px] text-[#5b3fd0] dark:text-[#c4b5fd] font-mono font-bold uppercase block tracking-wide">
                        Pathologist Interpretive Remarks &amp; Notes:
                      </span>
                      <p className="text-xs text-[#1a1d33] dark:text-[#e8eaf6] font-medium italic leading-relaxed">
                        &quot;{selectedLabReport.resultNotes}&quot;
                      </p>
                    </div>
                  )}

                  {/* Lab Scribe signature placeholder */}
                  <div className="border-t border-dashed border-[#d9dcee] dark:border-[#2c3262] pt-3 flex items-center justify-between text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-mono">
                    <span>Verification Authority: <strong className="text-[#1a1d33] dark:text-white">Automated LIS Scribe</strong></span>
                    <span>Signature Status: <strong className="text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-[6px] border border-emerald-200 dark:border-emerald-900">Electronically Verified</strong></span>
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="px-5 py-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-t border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-end gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const labPatient = patients.find(p => p.id === selectedLabReport.patientId) || null;
                      setPrintModalPatient(labPatient);
                      setLabReportToPrint(selectedLabReport);
                      setIsLabPrintModalOpen(true);
                    }}
                    className="px-4 py-2 bg-white dark:bg-[#151a33] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Printer className="w-4 h-4 text-[#7c5cf0] dark:text-[#c4b5fd]" />
                    <span>Print Lab Report</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLabReport(null)}
                    className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold transition-all shadow-xs cursor-pointer"
                  >
                    Back to List
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Clinical Prescription / Sick Certificate / Summary Print Modal */}
      {isPrintModalOpen && (
        <PrescriptionPrintModal
          key={`rx-print-${printDocType}-${printContextData.sickOffDays ?? 'default'}`}
          isOpen={isPrintModalOpen}
          onClose={() => {
            setIsPrintModalOpen(false);
            setPrintModalPatient(null);
            setPrintModalPrescriptions([]);
            setPrintModalConsultation(null);
          }}
          patient={printModalPatient || currentPatient || null}
          clinicSettings={clinicSettings}
          prescriptions={printModalPrescriptions}
          diagnosis={printContextData.diagnosis || printModalConsultation?.diagnosis || ''}
          symptoms={printContextData.symptoms || printModalConsultation?.symptoms || ''}
          historyOfPresentingComplaint={printContextData.historyOfPresentingComplaint || printModalConsultation?.historyOfPresentingComplaint || ''}
          notes={printContextData.notes || printModalConsultation?.notes || ''}
          doctorName={currentUserName || printModalConsultation?.consultedBy || ''}
          vitals={currentVitals || null}
          consultation={printModalConsultation}
          currency={currency}
          defaultDocType={printDocType}
          initialSickDays={printContextData.sickOffDays}
        />
      )}

      {/* Official Laboratory Diagnostic Report Print Modal */}
      <LabReportPrintModal
        isOpen={isLabPrintModalOpen}
        onClose={() => {
          setIsLabPrintModalOpen(false);
          setLabReportToPrint(null);
        }}
        labTest={labReportToPrint}
        patient={printModalPatient || (labReportToPrint ? patients.find(p => p.id === labReportToPrint.patientId) || null : null)}
        clinicSettings={clinicSettings}
      />
    </div>
  );
}
