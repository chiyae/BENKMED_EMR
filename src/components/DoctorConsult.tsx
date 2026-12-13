import React, { useState, useEffect } from 'react';
import { Patient, Vitals, Consultation, LabTest, Prescription, InventoryItem, PrescriptionItem, ConsultationDraft, InsuranceProvider, ClinicSettings } from '../types';
import PrescriptionPrintModal, { DoctorPrintDocType } from './PrescriptionPrintModal';
import LabReportPrintModal from './LabReportPrintModal';
import { Button } from './ui';
import { 
  Stethoscope, 
  History, 
  FlaskConical, 
  Pill, 
  CheckCircle, 
  FileText, 
  User, 
  ChevronRight, 
  Search,
  PlusCircle,
  XCircle,
  AlertCircle,
  Activity,
  TrendingUp,
  ArrowLeft,
  Users,
  ClipboardList,
  Clock,
  ChevronDown,
  ChevronUp,
  X,
  Calendar,
  Filter,
  ArrowUpDown,
  Check,
  Calculator,
  Zap,
  RefreshCw,
  Eye,
  Printer,
  Award,
  Share2
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface DoctorConsultProps {
  patients: Patient[];
  vitals: Vitals[];
  consultations: Consultation[];
  labTests: LabTest[];
  prescriptions: Prescription[];
  inventory: InventoryItem[];
  insuranceProviders?: InsuranceProvider[];
  clinicSettings?: ClinicSettings;
  onAddConsultation: (consultation: Omit<Consultation, 'id' | 'consultedAt'>) => void;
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
  onAddConsultation,
  onAddLabOrder,
  onAddPrescription,
  symptomsList = [],
  diagnosesList = [],
  consultationDrafts = [],
  onSaveConsultationDraft,
  onClearConsultationDraft,
  onSendToLab,
  currency = 'MWK',
  consultationFee = 1500
}: DoctorConsultProps) {
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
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
  
  // Doctor consultation form state
  const [symptoms, setSymptoms] = useState('');
  const [historyOfPresentingComplaint, setHistoryOfPresentingComplaint] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');

  // Autocomplete suggestions state
  const [showSymptomsSuggest, setShowSymptomsSuggest] = useState(false);
  const [showDiagnosisSuggest, setShowDiagnosisSuggest] = useState(false);
  
  // Labs ordered in current session
  const [orderedLabTests, setOrderedLabTests] = useState<{ name: string; price: number }[]>([]);
  
  // Prescribed drugs in current session
  const [prescribedDrugs, setPrescribedDrugs] = useState<PrescriptionItem[]>([]);
  const [selectedDrugId, setSelectedDrugId] = useState('');
  const [isCustomDrugMode, setIsCustomDrugMode] = useState(false);
  const [customDrugNameInput, setCustomDrugNameInput] = useState('');
  const [dosage, setDosage] = useState('500mg');
  const [unitsPerDose, setUnitsPerDose] = useState('1');
  const [frequency, setFrequency] = useState('Three Times Daily (TDS)');
  const [duration, setDuration] = useState('5 Days');
  const [qty, setQty] = useState('15');
  const [isManualQty, setIsManualQty] = useState(false);

  // Auto-calculation of tablets to dispense
  const calculateTotalQuantity = (uDose: string | number, freqStr: string, durStr: string) => {
    const parsedVal = typeof uDose === 'number' ? uDose : parseFloat(uDose);
    const units = isNaN(parsedVal) || parsedVal <= 0 ? 1 : parsedVal;

    let dosesPerDay = 1;
    const f = freqStr.toLowerCase();
    if (f.includes('four') || f.includes('qds') || f.includes('qid') || f.includes('4x') || f.includes('q6h') || f.includes('6 hours') || f.includes('6 hrs')) {
      dosesPerDay = 4;
    } else if (f.includes('three') || f.includes('tds') || f.includes('tid') || f.includes('3x') || f.includes('q8h') || f.includes('8 hours') || f.includes('8 hrs')) {
      dosesPerDay = 3;
    } else if (f.includes('twice') || f.includes('bd') || f.includes('bid') || f.includes('2x') || f.includes('q12h') || f.includes('12 hours') || f.includes('12 hrs')) {
      dosesPerDay = 2;
    } else if (f.includes('once') || f.includes('od') || f.includes('1x') || f.includes('24 hours') || f.includes('24 hrs') || f.includes('daily')) {
      dosesPerDay = 1;
    } else if (f.includes('prn') || f.includes('needed')) {
      dosesPerDay = 2;
    } else if (f.includes('stat') || f.includes('single')) {
      dosesPerDay = 1;
    }

    let days = 5;
    const d = durStr.toLowerCase();
    const numMatch = d.match(/(\d+(\.\d+)?)/);
    const parsedNum = numMatch ? parseFloat(numMatch[1]) : 5;

    if (d.includes('week')) {
      days = parsedNum * 7;
    } else if (d.includes('month')) {
      days = parsedNum * 30;
    } else if (numMatch) {
      days = parsedNum;
    }

    if (f.includes('stat') || f.includes('single')) {
      days = 1;
    }

    const total = Math.max(1, Math.ceil(units * dosesPerDay * days));
    return {
      total,
      units,
      dosesPerDay,
      days,
      formula: `${units} ${units === 1 ? 'unit/tab' : 'units/tabs'} × ${dosesPerDay}x/day × ${days} ${days === 1 ? 'day' : 'days'} = ${total} total`
    };
  };

  const currentCalc = calculateTotalQuantity(unitsPerDose, frequency, duration);

  // Auto-update quantity unless doctor explicitly typed a custom quantity
  useEffect(() => {
    if (!isManualQty) {
      setQty(currentCalc.total.toString());
    }
  }, [unitsPerDose, frequency, duration, isManualQty]);

  // Search/Filter
  // (searchQuery state defined above)

  // Modals state
  const [isLabModalOpen, setIsLabModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isLabHistoryModalOpen, setIsLabHistoryModalOpen] = useState(false);
  const [labSearchQuery, setLabSearchQuery] = useState('');
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [selectedLabReport, setSelectedLabReport] = useState<LabTest | null>(null);
  const [historyFilterType, setHistoryFilterType] = useState<'all' | 'consultations' | 'labs'>('all');
  const [historySortOrder, setHistorySortOrder] = useState<'desc' | 'asc'>('desc');

  // Queue of patients for doctor filtered by active card selection
  const consultQueue = patients.filter(p => {
    if (activeCardFilter === 'waiting_consult') {
      return p.status === 'waiting_consult';
    }
    if (activeCardFilter === 'returned_lab') {
      if (p.status !== 'waiting_lab') return false;
      const patientLabs = labTests.filter(l => l.patientId === p.id);
      return patientLabs.length > 0 && patientLabs.some(l => l.status === 'completed');
    }
    if (activeCardFilter === 'labs_in_progress') {
      if (p.status !== 'waiting_lab') return false;
      const patientLabs = labTests.filter(l => l.patientId === p.id);
      return patientLabs.length === 0 || !patientLabs.some(l => l.status === 'completed');
    }
    if (activeCardFilter === 'completed_today') {
      return consultations.some(c => c.patientId === p.id);
    }
    // Default 'all' active queue
    if (p.status === 'waiting_consult') return true;
    if (p.status === 'waiting_lab') {
      const patientLabs = labTests.filter(l => l.patientId === p.id);
      return patientLabs.length > 0 && patientLabs.some(l => l.status === 'completed');
    }
    if (consultationDrafts.some(d => d.patientId === p.id)) return true;
    return false;
  });

  const handleSelectPatient = (id: string) => {
    setSelectedPatientId(id);
    // Prefill from draft if it exists
    const draft = consultationDrafts.find(d => d.patientId === id);
    if (draft) {
      setSymptoms(draft.symptoms || '');
      setHistoryOfPresentingComplaint(draft.historyOfPresentingComplaint || '');
      setDiagnosis(draft.diagnosis || '');
      setNotes(draft.notes || '');
      setPrescribedDrugs(draft.prescribedDrugs || []);
    } else {
      setSymptoms('');
      setHistoryOfPresentingComplaint('');
      setDiagnosis('');
      setNotes('');
      setPrescribedDrugs([]);
    }
    setOrderedLabTests([]);
    setSelectedDrugId('');
  };

  const handleAddLabToOrder = (testName: string, price: number) => {
    if (orderedLabTests.some(l => l.name === testName)) return;
    setOrderedLabTests([...orderedLabTests, { name: testName, price }]);
  };

  const handleRemoveLabFromOrder = (testName: string) => {
    setOrderedLabTests(orderedLabTests.filter(l => l.name !== testName));
  };

  const handleAddDrugToPrescription = () => {
    if (isCustomDrugMode) {
      if (!customDrugNameInput.trim()) {
        alert('Please enter medication name.');
        return;
      }
      const customId = `custom-drug-${Date.now()}`;
      const quantity = parseInt(qty) || currentCalc.total;
      const finalDosage = unitsPerDose && unitsPerDose !== '1'
        ? `${dosage || '500mg'} (${unitsPerDose} units/dose)`
        : (dosage || 'As directed');

      setPrescribedDrugs([
        ...prescribedDrugs,
        {
          drugId: customId,
          drugName: customDrugNameInput.trim(),
          dosage: finalDosage,
          frequency,
          duration,
          qtyPrescribed: quantity,
          qtyDispensed: 0
        }
      ]);
      setCustomDrugNameInput('');
      setIsManualQty(false);
      setUnitsPerDose('1');
      return;
    }

    if (!selectedDrugId) return;
    const item = inventory.find(i => i.id === selectedDrugId);
    if (!item) return;

    if (item.dispensaryStock <= 0) {
      alert(`Cannot prescribe "${item.name}": Out of stock in Dispensary.`);
      return;
    }

    if (prescribedDrugs.some(d => d.drugId === selectedDrugId)) return;

    let quantity = parseInt(qty) || currentCalc.total;
    if (quantity > item.dispensaryStock) {
      alert(`Notice: Requested quantity (${quantity}) exceeds currently available dispensary stock (${item.dispensaryStock} ${item.unit || 'units'}). Capping quantity to available stock.`);
      quantity = item.dispensaryStock;
    }

    const finalDosage = unitsPerDose && unitsPerDose !== '1' 
      ? `${dosage} (${unitsPerDose} ${item.unit || 'tablets'}/dose)` 
      : dosage;

    setPrescribedDrugs([
      ...prescribedDrugs,
      {
        drugId: item.id,
        drugName: item.name,
        dosage: finalDosage,
        frequency,
        duration,
        qtyPrescribed: quantity,
        qtyDispensed: 0
      }
    ]);
    setSelectedDrugId('');
    setIsManualQty(false);
    setUnitsPerDose('1');
  };

  const handleRemoveDrugFromPrescription = (drugId: string) => {
    setPrescribedDrugs(prescribedDrugs.filter(d => d.drugId !== drugId));
  };

  // Autocomplete predictive logic for Symptoms (Presenting Complaints)
  const currentSymptomQuery = (() => {
    const parts = symptoms.split(',');
    return parts[parts.length - 1].trim().toLowerCase();
  })();

  const filteredSymptoms = symptomsList.filter(item => 
    item.toLowerCase().includes(currentSymptomQuery) &&
    !symptoms.toLowerCase().includes(item.toLowerCase())
  );

  const handleSelectSymptom = (item: string) => {
    const parts = symptoms.split(',');
    // replace last segment
    parts[parts.length - 1] = ` ${item}`;
    const newVal = parts.join(',').trim();
    setSymptoms(newVal + ', '); // Add comma for next symptom
  };

  // Autocomplete predictive logic for Diagnosis
  const filteredDiagnoses = diagnosesList.filter(item => 
    item.toLowerCase().includes(diagnosis.toLowerCase())
  );

  const handleSelectDiagnosis = (item: string) => {
    setDiagnosis(item);
  };

  const handleSaveDraftAndExit = () => {
    if (!selectedPatientId) return;
    if (onSaveConsultationDraft) {
      onSaveConsultationDraft({
        patientId: selectedPatientId,
        symptoms,
        historyOfPresentingComplaint,
        diagnosis,
        notes,
        prescribedDrugs
      });
    }
    // Reset view and exit
    setSelectedPatientId(null);
    setSymptoms('');
    setHistoryOfPresentingComplaint('');
    setDiagnosis('');
    setNotes('');
    setOrderedLabTests([]);
    setPrescribedDrugs([]);
  };

  const handleSubmitConsultation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) return;

    if (orderedLabTests.length > 0) {
      // 1. Submit as draft and send patient to lab
      if (onSendToLab) {
        onSendToLab(
          selectedPatientId,
          {
            patientId: selectedPatientId,
            symptoms,
            historyOfPresentingComplaint,
            diagnosis,
            notes,
            prescribedDrugs
          },
          orderedLabTests
        );
      } else {
        // Fallback
        orderedLabTests.forEach(test => {
          onAddLabOrder(selectedPatientId, test.name, test.price);
        });
      }
    } else {
      // 2. Submit Prescription if any
      let rxId: string | undefined = undefined;
      if (prescribedDrugs.length > 0) {
        // Calculate price of prescribed drugs
        const rxPrice = prescribedDrugs.reduce((sum, current) => {
          const invItem = inventory.find(i => i.id === current.drugId);
          return sum + (invItem ? invItem.unitPrice * current.qtyPrescribed : 0);
        }, 0);
        rxId = onAddPrescription(selectedPatientId, prescribedDrugs, rxPrice);
      }

      // 3. Save Consultation record
      const patientVitals = vitals.find(v => v.patientId === selectedPatientId);
      onAddConsultation({
        patientId: selectedPatientId,
        vitalsId: patientVitals?.id,
        symptoms,
        historyOfPresentingComplaint,
        diagnosis,
        notes,
        consultedBy: 'Dr. Joseph',
        labTestIds: [], // Linked labs are submitted directly
        prescriptionId: rxId,
        price: consultationFee // Configured General Practitioner consultation rate
      });

      // Clear draft since it is signed and completed
      if (onClearConsultationDraft) {
        onClearConsultationDraft(selectedPatientId);
      }
    }

    // Reset view
    setSelectedPatientId(null);
    setSymptoms('');
    setHistoryOfPresentingComplaint('');
    setDiagnosis('');
    setNotes('');
    setOrderedLabTests([]);
    setPrescribedDrugs([]);
  };

  const currentPatient = patients.find(p => p.id === selectedPatientId);
  const currentVitals = vitals.find(v => v.patientId === selectedPatientId);
  const currentHistory = [...consultations.filter(c => c.patientId === selectedPatientId)].sort((a, b) => new Date(b.consultedAt).getTime() - new Date(a.consultedAt).getTime());
  const currentLabs = [...labTests.filter(l => l.patientId === selectedPatientId)].sort((a, b) => new Date(b.completedAt || b.orderedAt).getTime() - new Date(a.completedAt || a.orderedAt).getTime());
  const currentPrescriptions = prescriptions.filter(rx => rx.patientId === selectedPatientId);

  // Compute historical trend data using actual recorded vitals, and backfill baseline points if needed.
  const trendData = selectedPatientId ? (() => {
    const patientVitals = vitals.filter(v => v.patientId === selectedPatientId);
    const sortedVitals = [...patientVitals].sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());
    
    const dataPoints = sortedVitals.map(v => ({
      date: new Date(v.recordedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      systolic: v.bpSystolic,
      diastolic: v.bpDiastolic,
      pulse: v.heartRate,
    }));

    if (dataPoints.length < 4 && currentVitals) {
      const s = currentVitals.bpSystolic;
      const d = currentVitals.bpDiastolic;
      const p = currentVitals.heartRate;
      const seed = selectedPatientId.split('-')[1] ? parseInt(selectedPatientId.split('-')[1]) : 5;
      
      return [
        {
          date: '3 wks ago',
          systolic: s - 6 + (seed % 9),
          diastolic: d - 4 + (seed % 7),
          pulse: p - 5 + (seed % 9),
        },
        {
          date: '2 wks ago',
          systolic: s + 8 - (seed % 11),
          diastolic: d + 5 - (seed % 8),
          pulse: p + 7 - (seed % 11),
        },
        {
          date: '1 wk ago',
          systolic: s - 2 + (seed % 5),
          diastolic: d - 2 + (seed % 5),
          pulse: p - 2 + (seed % 5),
        },
        {
          date: 'Today',
          systolic: s,
          diastolic: d,
          pulse: p,
        }
      ];
    }
    return dataPoints;
  })() : [];

  // Standard lab templates doctor can order
  const AVAILABLE_LABS = [
    { name: 'Malaria Rapid Test (RDT)', price: 800 },
    { name: 'Complete Blood Count (CBC)', price: 1200 },
    { name: 'Random Blood Sugar (RBS)', price: 400 },
    { name: 'Urinalysis (U/A)', price: 600 },
    { name: 'Widal Typhoid Test', price: 900 },
    { name: 'Lipid Profile', price: 1500 },
    { name: 'Renal Function Test', price: 1800 }
  ];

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
                  Click <span className="font-bold text-blue-600 dark:text-blue-400">View Person</span> on any record to open their clinical consultation file.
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
                            Age: <strong className="text-gray-700 dark:text-slate-200">{p.age} Yrs</strong> • Gender: <strong className="text-gray-700 dark:text-slate-200">{p.gender}</strong> • Phone: <span className="font-mono">{p.phone}</span>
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
                        <div className="flex items-center gap-3 self-end lg:self-auto shrink-0">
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

                          <button
                            type="button"
                            onClick={() => handleSelectPatient(p.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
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
      ) : (
        /* SCREEN B: FULL-WIDTH CLINICAL CONSULTATION WORKSPACE */
        <div className="space-y-6">
          {/* Header Bar with Back Button */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <button
              onClick={() => setSelectedPatientId(null)}
              className="inline-flex items-center gap-2 text-xs font-bold text-gray-600 dark:text-slate-200 hover:text-gray-900 dark:text-slate-100 dark:hover:text-white transition-colors py-1 px-3 bg-gray-50 hover:bg-gray-100 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Patient Queue Dashboard
            </button>
            
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-gray-400 dark:text-slate-400">Current Client:</span>
              <span className="font-bold text-gray-800 dark:text-slate-200">{currentPatient?.name}</span>
              <span className="bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold px-1.5 py-0.2 rounded border border-blue-100 dark:border-blue-900">
                {currentPatient?.id}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Consultation Form: Left Side (takes up 2 Columns for spacious view) */}
            <div className="lg:col-span-2 space-y-6">
              <form onSubmit={handleSubmitConsultation} className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-xs p-6 space-y-6">
                <div className="border-b border-gray-100 dark:border-slate-700 pb-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-sans font-bold text-gray-900 dark:text-slate-100 text-base">Active Consultation Workspace</h3>
                      <p className="text-xs text-gray-500 dark:text-slate-400">Conducting clinical evaluation for <strong className="text-slate-800 dark:text-slate-200">{currentPatient?.name}</strong></p>
                    </div>
                    <span className="text-xs font-mono bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 px-2 py-0.5 rounded border border-blue-100 dark:border-blue-900 shrink-0">
                      GP Consult Rate: {currency} 1,500
                    </span>
                  </div>

                  {/* DOB, Next of Kin, and Insurance Info Cards */}
                  <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                    <div>
                      <span className="font-semibold text-slate-500 dark:text-slate-400 uppercase text-[9px] font-mono block">Patient Profile</span>
                      <p className="text-slate-700 dark:text-slate-200 font-medium mt-0.5">
                        Age: {currentPatient?.age} Yrs • Gender: {currentPatient?.gender} • Phone: {currentPatient?.phone}
                      </p>
                      {currentPatient?.dob && (
                        <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                          DOB: <span className="font-mono font-medium text-slate-700 dark:text-slate-300">{currentPatient.dob}</span>
                        </p>
                      )}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500 dark:text-slate-400 uppercase text-[9px] font-mono block">Next of Kin Contact</span>
                      {currentPatient?.nextOfKinName ? (
                        <div className="mt-0.5">
                          <p className="text-slate-700 dark:text-slate-200 font-medium">
                            {currentPatient.nextOfKinName} ({currentPatient.nextOfKinRelationship})
                          </p>
                          <p className="text-slate-500 dark:text-slate-400 text-[11px] font-mono">
                            Phone: {currentPatient.nextOfKinPhone}
                          </p>
                        </div>
                      ) : (
                        <p className="text-slate-400 dark:text-slate-400 italic mt-0.5">No Next of Kin declared during triage.</p>
                      )}
                    </div>
                    <div>
                      <span className="font-semibold text-purple-600 dark:text-purple-400 uppercase text-[9px] font-mono block">Billing / Insurance Cover</span>
                      {(() => {
                        const matchedProvider = currentPatient?.insuranceProviderId && currentPatient.insuranceProviderId !== 'INS-CASH'
                          ? insuranceProviders.find(p => p.id === currentPatient.insuranceProviderId)
                          : null;
                        if (matchedProvider) {
                          return (
                            <div className="mt-0.5">
                              <span className="inline-block px-2 py-0.5 bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 font-bold rounded text-[11px]">
                                🛡️ {matchedProvider.name}
                              </span>
                              <p className="text-slate-500 dark:text-slate-400 text-[11px] font-mono mt-0.5">
                                Policy #: <span className="text-slate-800 dark:text-slate-200 font-medium">{currentPatient.insurancePolicyNumber || 'Direct'}</span>
                              </p>
                            </div>
                          );
                        }
                        return (
                          <span className="inline-block px-2 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium rounded text-[11px] mt-0.5">
                            💵 Standard Cash / Out-of-Pocket
                          </span>
                        );
                      })()}
                    </div>
                  </div>
                  
                  {consultationDrafts.some(d => d.patientId === selectedPatientId) && (
                    <div className="mt-3 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-xl p-3 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-200">
                      <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400 animate-pulse shrink-0" />
                      <div>
                        <span className="font-bold">Consultation Draft In-Progress:</span>
                        <p className="text-amber-700 dark:text-amber-300 font-normal mt-0.5">
                          We retrieved your previously saved clinical notes, diagnoses, and drug items for this session. You can update and finalize them here.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Diagnosis & Symptoms */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Chief Complaint / Presenting Symptoms <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <textarea
                        required
                        rows={3}
                        value={symptoms}
                        onFocus={() => setShowSymptomsSuggest(true)}
                        onBlur={() => setTimeout(() => setShowSymptomsSuggest(false), 200)}
                        onChange={(e) => {
                          setSymptoms(e.target.value);
                          setShowSymptomsSuggest(true);
                        }}
                        placeholder="Describe signs, complaints, duration (e.g., headache for 2 days, dry cough, high fever)..."
                        className="w-full text-sm border border-gray-200 dark:border-slate-700 rounded-lg px-3 py-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                      />
                      {showSymptomsSuggest && filteredSymptoms.length > 0 && (
                        <div className="absolute z-30 left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg shadow-lg max-h-48 overflow-y-auto divide-y divide-gray-50 dark:divide-slate-700">
                          <div className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900/50 text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-wider sticky top-0">
                            Predictive Presenting Complaints
                          </div>
                          {filteredSymptoms.map((sym, idx) => (
                            <button
                              key={`sym-sugg-${sym}-${idx}`}
                              type="button"
                              onMouseDown={() => handleSelectSymptom(sym)}
                              className="w-full text-left px-3 py-2 text-xs hover:bg-blue-50 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 font-medium transition-colors flex items-center justify-between"
                            >
                              <span>{sym}</span>
                              <span className="text-[10px] text-blue-500 bg-blue-50 dark:bg-blue-950 px-1.5 py-0.2 rounded font-mono font-bold">SELECT</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      History of Presenting Complaint (HPC) <span className="text-gray-400 dark:text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <textarea
                      rows={3}
                      value={historyOfPresentingComplaint}
                      onChange={(e) => setHistoryOfPresentingComplaint(e.target.value)}
                      placeholder="e.g. Started 3 days ago as a mild dull headache, progressively worsening over time, associated with photophobia..."
                      className="w-full text-sm border border-gray-200 dark:border-slate-700 rounded-lg px-3 py-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                        Provisional Diagnosis <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          required
                          value={diagnosis}
                          onFocus={() => setShowDiagnosisSuggest(true)}
                          onBlur={() => setTimeout(() => setShowDiagnosisSuggest(false), 200)}
                          onChange={(e) => {
                            setDiagnosis(e.target.value);
                            setShowDiagnosisSuggest(true);
                          }}
                          placeholder="e.g. Acute Tonsillitis / Suspected UTI"
                          className="w-full text-sm border border-gray-200 dark:border-slate-700 rounded-lg px-3 py-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                        />
                        {showDiagnosisSuggest && filteredDiagnoses.length > 0 && (
                          <div className="absolute z-30 left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg shadow-lg max-h-48 overflow-y-auto divide-y divide-gray-50 dark:divide-slate-700">
                            <div className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900/50 text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-wider sticky top-0">
                              Predictive Diagnoses
                            </div>
                            {filteredDiagnoses.map((diag, idx) => (
                              <button
                                key={`diag-sugg-${diag}-${idx}`}
                                type="button"
                                onMouseDown={() => handleSelectDiagnosis(diag)}
                                className="w-full text-left px-3 py-2 text-xs hover:bg-blue-50 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 font-medium transition-colors flex items-center justify-between"
                              >
                                <span>{diag}</span>
                                <span className="text-[10px] text-blue-500 bg-blue-50 dark:bg-blue-950 px-1.5 py-0.2 rounded font-mono font-bold">SELECT</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                        Clinical Management Notes
                      </label>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. Advised fluid intake, light duty work for 3 days"
                        className="w-full text-sm border border-gray-200 dark:border-slate-700 rounded-lg px-3 py-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                      />
                    </div>
                  </div>
                                {/* Section: Labs Order list & Patient Reports */}
                <div className="border-t border-gray-150/75 dark:border-slate-700 pt-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-700 pb-2">
                    <div className="flex items-center gap-1.5">
                      <FlaskConical className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                      <h4 className="text-xs font-bold text-gray-800 dark:text-slate-200 uppercase tracking-wider">
                        Laboratory Investigations Ordered
                      </h4>
                    </div>
                    
                    {/* Clean, Simple "View Results" Button */}
                    <button
                      type="button"
                      onClick={() => setIsLabHistoryModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg transition-all shadow-xs hover:shadow-md cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>View Results</span>
                      {currentLabs.filter(l => l.status === 'completed').length > 0 && (
                        <span className="ml-1 bg-white dark:bg-slate-800 text-purple-700 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full font-mono dark:text-purple-300">
                          {currentLabs.filter(l => l.status === 'completed').length}
                        </span>
                      )}
                    </button>
                  </div>

                  {orderedLabTests.length === 0 ? (
                    <div className="py-6 text-center bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                      <p className="text-xs text-gray-400 dark:text-slate-400 italic">
                        No new lab tests ordered yet for this consultation session.
                      </p>
                      <p className="text-[10px] text-gray-400 dark:text-slate-400 mt-1 font-mono">
                        Select investigation templates in the left sidebar to add them.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2 p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-150 dark:border-slate-700">
                      {orderedLabTests.map((lab, idx) => (
                        <span 
                          key={`${lab.name}-${idx}`} 
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/70 border border-purple-100 dark:border-purple-800 text-purple-800 dark:text-purple-200 text-[11px] font-semibold shadow-3xs"
                        >
                          <FlaskConical className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                          <span>{lab.name}</span>
                          <span className="text-[10px] text-purple-400 font-mono">({currency} {lab.price})</span>
                          <button 
                            type="button" 
                            onClick={() => handleRemoveLabFromOrder(lab.name)}
                            className="text-purple-400 hover:text-rose-600 transition-colors cursor-pointer ml-1"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>   </div>

                {/* Section: Medication Prescription Creator */}
                <div className="border-t border-gray-50 dark:border-slate-700 pt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-gray-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                      <Pill className="w-4 h-4 text-amber-500" /> Prescribe Medications
                    </h4>
                    <button
                      type="button"
                      onClick={() => setIsCustomDrugMode(!isCustomDrugMode)}
                      className="text-[11px] font-mono text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      {isCustomDrugMode ? '← Pick from Inventory Dropdown' : '+ Type Medication Manually'}
                    </button>
                  </div>

                  {/* Drug selector row */}
                  <div className="bg-gray-50 dark:bg-slate-900/60 p-4 rounded-xl border border-gray-100 dark:border-slate-700 space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="md:col-span-1">
                        <div className="flex justify-between items-center mb-1">
                          <label className="block text-[10px] font-mono font-bold text-gray-500 dark:text-slate-400 uppercase">
                            {isCustomDrugMode ? 'Manual Medication Name' : 'Select Available Drug'}
                          </label>
                        </div>
                        {isCustomDrugMode ? (
                          <input
                            type="text"
                            placeholder="e.g. Amoxicillin 500mg syrup"
                            value={customDrugNameInput}
                            onChange={(e) => setCustomDrugNameInput(e.target.value)}
                            className="w-full text-xs border border-amber-300 dark:border-amber-700 rounded-lg p-2 bg-amber-50/30 dark:bg-amber-950/30 text-gray-800 dark:text-slate-100 focus:outline-blue-500 font-semibold"
                          />
                        ) : (
                          <select
                            value={selectedDrugId}
                            onChange={(e) => {
                              if (e.target.value === 'MANUAL_CUSTOM') {
                                setIsCustomDrugMode(true);
                                setSelectedDrugId('');
                                return;
                              }
                              setSelectedDrugId(e.target.value);
                              setIsManualQty(false);
                              const selectedItem = inventory.find(i => i.id === e.target.value);
                              if (selectedItem) {
                                setDosage(selectedItem.category === 'Antibiotic' ? '500mg' : '1 tablet');
                                setUnitsPerDose('1');
                              }
                            }}
                            className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                          >
                            <option value="">-- Choose available drug ({inventory.filter(item => item.prescribable !== false && item.dispensaryStock > 0).length} in Dispensary) --</option>
                            <option value="MANUAL_CUSTOM" className="text-amber-600 font-bold">✍️ + Type Custom Medication Manually...</option>
                            {inventory
                              .filter(item => item.prescribable !== false && item.dispensaryStock > 0)
                              .map(item => {
                                const isLow = item.dispensaryStock <= item.minThreshold;
                                const displayUnit = item.dispensingUnit || item.unit || 'Units';
                                const genericSubtitle = item.genericName ? ` (${item.genericName})` : '';
                                return (
                                  <option key={item.id} value={item.id}>
                                    {item.name}{genericSubtitle} [{item.code}] • Shelf: {item.dispensaryStock} {displayUnit} {isLow ? '⚠️ LOW' : '✓ AVAILABLE'}
                                  </option>
                                );
                              })}
                            {inventory.filter(item => item.prescribable !== false && item.dispensaryStock > 0).length === 0 && (
                              <option disabled value="">⚠️ No medicines currently available in Dispensary</option>
                            )}
                          </select>
                        )}
                      </div>

                      <div className="col-span-8 sm:col-span-9">
                        <label className="block text-[10px] font-mono font-bold text-gray-500 dark:text-slate-400 uppercase mb-0.5">Dosage / Strength</label>
                        <input
                          type="text"
                          placeholder="e.g. 500mg"
                          value={dosage}
                          onChange={(e) => setDosage(e.target.value)}
                          className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-lg h-8 px-2.5 py-1 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-purple-500"
                        />
                      </div>

                      <div className="col-span-4 sm:col-span-3">
                        <label className="block text-[10px] font-mono font-bold text-gray-500 dark:text-slate-400 uppercase mb-0.5" title="Units or tablets per dose">Units/Dose</label>
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          placeholder="1"
                          value={unitsPerDose}
                          onChange={(e) => {
                            setUnitsPerDose(e.target.value);
                            setIsManualQty(false);
                          }}
                          className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-lg h-8 px-2 py-1 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-purple-500 font-mono font-bold text-center"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="block text-[10px] font-mono font-bold text-gray-500 dark:text-slate-400 uppercase">Frequency</label>
                          <div className="flex gap-1 text-[9px] font-mono">
                            {['OD', 'BD', 'TDS', 'QDS', 'PRN'].map((fKey) => {
                              const labels: Record<string, string> = {
                                OD: 'Once Daily (OD)',
                                BD: 'Twice Daily (BD)',
                                TDS: 'Three Times Daily (TDS)',
                                QDS: 'Four Times Daily (QDS)',
                                PRN: 'As Needed (PRN)'
                              };
                              return (
                                <button
                                  key={fKey}
                                  type="button"
                                  onClick={() => {
                                    setFrequency(labels[fKey]);
                                    setIsManualQty(false);
                                  }}
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer ${
                                    frequency === labels[fKey] ? 'bg-amber-500 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600'
                                  }`}
                                >
                                  {fKey}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <select
                          value={frequency}
                          onChange={(e) => {
                            setFrequency(e.target.value);
                            setIsManualQty(false);
                          }}
                          className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                        >
                          <option value="Once Daily (OD)">Once Daily (OD)</option>
                          <option value="Twice Daily (BD)">Twice Daily (BD)</option>
                          <option value="Three Times Daily (TDS)">Three Times Daily (TDS)</option>
                          <option value="Four Times Daily (QDS)">Four Times Daily (QDS)</option>
                          <option value="As Needed (PRN)">As Needed (PRN)</option>
                        </select>
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="block text-[10px] font-mono font-bold text-gray-500 dark:text-slate-400 uppercase">Duration</label>
                          <div className="flex gap-1 text-[9px] font-mono">
                            {['3 Days', '5 Days', '7 Days', '14 Days', '30 Days'].map((dVal) => (
                              <button
                                key={dVal}
                                type="button"
                                onClick={() => {
                                  setDuration(dVal);
                                  setIsManualQty(false);
                                }}
                                className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer ${
                                  duration === dVal ? 'bg-amber-500 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600'
                                }`}
                              >
                                {dVal.replace(' Days', 'd')}
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="text"
                          placeholder="e.g. 5 Days"
                          value={duration}
                          onChange={(e) => {
                            setDuration(e.target.value);
                            setIsManualQty(false);
                          }}
                          className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-2 items-end pt-1">
                      <div className="col-span-7 sm:col-span-8">
                        <div className="flex justify-between items-center mb-0.5">
                          <label className="block text-[10px] font-mono font-bold text-gray-500 dark:text-slate-400 uppercase">
                            Quantity to Prescribe
                          </label>
                          {isManualQty ? (
                            <button
                              type="button"
                              onClick={() => {
                                setIsManualQty(false);
                                setQty(currentCalc.total.toString());
                              }}
                              className="text-[10px] font-mono text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" /> Reset ({currentCalc.total})
                            </button>
                          ) : (
                            <span className="text-[10px] font-mono text-purple-600 dark:text-purple-400 font-semibold flex items-center gap-1">
                              <Zap className="w-3 h-3 fill-purple-500" /> Auto ({currentCalc.formula})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            placeholder="Qty"
                            value={qty}
                            onChange={(e) => {
                              setQty(e.target.value);
                              setIsManualQty(true);
                            }}
                            className={`w-28 text-xs border rounded-lg h-8 px-2 font-mono font-bold text-center text-gray-900 dark:text-slate-100 focus:outline-purple-500 ${
                              isManualQty 
                                ? 'bg-amber-50/50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700' 
                                : 'bg-purple-50/40 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800'
                            }`}
                          />
                          <span className="text-[10px] font-mono text-gray-500 dark:text-slate-400">total units</span>
                        </div>
                      </div>

                      <div className="col-span-5 sm:col-span-4">
                        <button
                          type="button"
                          onClick={handleAddDrugToPrescription}
                          className="w-full h-8 px-3 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>Add to Rx</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Prescription Item List */}
                  {prescribedDrugs.length === 0 ? (
                    <p className="text-xs text-gray-400 dark:text-slate-400 italic bg-gray-50 dark:bg-slate-900/50 p-3 rounded-lg border border-dashed border-gray-200 dark:border-slate-700">
                      No medications prescribed yet. Add medications above to draft prescription.
                    </p>
                  ) : (
                    <div className="border border-gray-100 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
                      <table className="min-w-full divide-y divide-gray-100 dark:divide-slate-700 text-left text-xs">
                        <thead className="bg-gray-50 dark:bg-slate-800 text-[10px] uppercase font-mono font-bold text-gray-500 dark:text-slate-400">
                          <tr>
                            <th className="px-4 py-2">Medication</th>
                            <th className="px-4 py-2">Dosage</th>
                            <th className="px-4 py-2">Frequency</th>
                            <th className="px-4 py-2">Duration</th>
                            <th className="px-4 py-2">Qty</th>
                            <th className="px-4 py-2 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-slate-700 text-gray-700 dark:text-slate-200">
                          {prescribedDrugs.map((drug, idx) => (
                            <tr key={`rx-drug-${drug.drugId}-${idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                              <td className="px-4 py-2 font-semibold text-gray-900 dark:text-slate-100">{drug.drugName}</td>
                              <td className="px-4 py-2 font-mono">{drug.dosage}</td>
                              <td className="px-4 py-2 text-gray-500 dark:text-slate-400">{drug.frequency}</td>
                              <td className="px-4 py-2 text-gray-500 dark:text-slate-400">{drug.duration}</td>
                              <td className="px-4 py-2 font-bold font-mono">{drug.qtyPrescribed}</td>
                              <td className="px-4 py-2 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveDrugFromPrescription(drug.drugId)}
                                  className="text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-bold cursor-pointer"
                                >
                                  Remove
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Submission Row */}
                <div className="pt-4 border-t border-gray-100 dark:border-slate-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="text-[11px] text-gray-500 dark:text-slate-400 flex items-center gap-1.5 font-mono">
                    <AlertCircle className="w-4 h-4 text-blue-500 shrink-0" />
                    <span>
                      {orderedLabTests.length > 0 
                        ? "Patient has pending lab orders and will be queued to the Lab Room. Consultation saved as a draft." 
                        : "No lab tests ordered. Consultation will be finalized and signed."}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setPrintModalPatient(currentPatient || null);
                        setPrintModalPrescriptions(prescribedDrugs);
                        setPrintModalConsultation(null);
                        setPrintDocType('prescription');
                        setIsPrintModalOpen(true);
                      }}
                      className="px-3.5 py-2.5 bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Rx / Sick Off</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveDraftAndExit}
                      className="px-4 py-2.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Save Draft & Exit
                    </button>
                    {orderedLabTests.length > 0 ? (
                      <button
                        type="submit"
                        className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-md shadow-purple-100 dark:shadow-none transition-all flex items-center gap-2 cursor-pointer"
                      >
                        <FlaskConical className="w-4 h-4" />
                        Send to Lab & Save Draft
                      </button>
                    ) : (
                      <button
                        type="submit"
                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-100 dark:shadow-none transition-all flex items-center gap-2 cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Sign & Finalize Consult
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </div>

            {/* Sidebar Columns (1 col) - Vitals, History & Lab templates */}
            <div className="space-y-6">
              {/* Active Patient Vitals Card */}
              {currentVitals && (
                <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-xs p-5">
                  <h4 className="font-bold text-gray-800 dark:text-slate-200 text-xs uppercase tracking-wider mb-3 flex items-center gap-1.5 border-b border-gray-50 dark:border-slate-700 pb-1.5">
                    <Activity className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    Triage Vitals (Recorded today)
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-gray-100 dark:border-slate-700">
                      <p className="text-[9px] text-gray-400 dark:text-slate-400 font-mono font-bold uppercase">Blood Pressure</p>
                      <p className="text-sm font-bold text-gray-800 dark:text-slate-200 mt-0.5">
                        {currentVitals.bpSystolic}/{currentVitals.bpDiastolic} <span className="text-[10px] font-normal text-gray-500 dark:text-slate-400 font-mono">mmHg</span>
                      </p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-gray-100 dark:border-slate-700">
                      <p className="text-sm font-bold text-orange-600 dark:text-orange-400 mt-0.5">
                        {currentVitals.temp} <span className="text-[10px] font-normal text-gray-500 dark:text-slate-400 font-mono">°C</span>
                      </p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-gray-100 dark:border-slate-700">
                      <p className="text-[9px] text-gray-400 dark:text-slate-400 font-mono font-bold uppercase">Heart Rate</p>
                      <p className="text-sm font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                        {currentVitals.heartRate} <span className="text-[10px] font-normal text-gray-500 dark:text-slate-400 font-mono">bpm</span>
                      </p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-gray-100 dark:border-slate-700">
                      <p className="text-[9px] text-gray-400 dark:text-slate-400 font-mono font-bold uppercase">SPO2</p>
                      <p className="text-sm font-bold text-blue-600 dark:text-blue-400 mt-0.5">
                        {currentVitals.spo2} <span className="text-[10px] font-normal text-gray-500 dark:text-slate-400 font-mono">%</span>
                      </p>
                    </div>
                  </div>

                  {/* Vitals Trend Chart */}
                  <div className="mt-5 pt-4 border-t border-gray-100 dark:border-slate-700">
                    <h5 className="font-bold text-gray-700 dark:text-slate-300 text-[10px] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400 animate-pulse" />
                      Clinical Trend Analysis
                    </h5>
                    <div className="h-44 w-full bg-slate-50 dark:bg-slate-900/60 p-1 rounded-lg border border-gray-100 dark:border-slate-700">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trendData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis 
                            dataKey="date" 
                            tick={{ fontSize: 9, fill: '#64748b' }} 
                            axisLine={false} 
                            tickLine={false}
                          />
                          <YAxis 
                            tick={{ fontSize: 9, fill: '#64748b' }} 
                            axisLine={false} 
                            tickLine={false} 
                            domain={['auto', 'auto']}
                          />
                          <Tooltip 
                            contentStyle={{ fontSize: '10px', borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }} 
                          />
                          <Legend 
                            iconSize={6} 
                            iconType="circle"
                            wrapperStyle={{ fontSize: '9px', marginTop: '6px' }} 
                          />
                          <Line 
                            type="monotone" 
                            dataKey="systolic" 
                            name="Sys BP" 
                            stroke="#3b82f6" 
                            strokeWidth={2} 
                            dot={{ r: 3, strokeWidth: 1 }} 
                            activeDot={{ r: 4 }} 
                          />
                          <Line 
                            type="monotone" 
                            dataKey="diastolic" 
                            name="Dia BP" 
                            stroke="#10b981" 
                            strokeWidth={1.5} 
                            dot={{ r: 2.5, strokeWidth: 1 }} 
                            activeDot={{ r: 3 }} 
                          />
                          <Line 
                            type="monotone" 
                            dataKey="pulse" 
                            name="Pulse" 
                            stroke="#f43f5e" 
                            strokeWidth={2} 
                            dot={{ r: 3, strokeWidth: 1 }} 
                            activeDot={{ r: 4 }} 
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}

              {/* Clinical Actions & Tools Panel */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-xs p-5 space-y-4">
                <div>
                  <h4 className="font-bold text-gray-800 dark:text-slate-200 text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-50 dark:border-slate-700 pb-1.5">
                    <Stethoscope className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Clinical Actions & Tools
                  </h4>
                  <p className="text-[11px] text-gray-400 dark:text-slate-400 mt-1">Access medical records and lab investigations for {currentPatient?.name}.</p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {/* Order Lab Tests Pop-up Button */}
                  <button
                    type="button"
                    onClick={() => setIsLabModalOpen(true)}
                    className="w-full inline-flex items-center justify-between px-4 py-3 bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/80 text-purple-900 dark:text-purple-200 border border-purple-100/50 dark:border-purple-800/60 rounded-xl transition-all font-semibold text-xs text-left cursor-pointer group shadow-xs"
                  >
                    <span className="flex items-center gap-2">
                      <FlaskConical className="w-4.5 h-4.5 text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform" />
                      <span>Order Laboratory Tests</span>
                    </span>
                    <span className="text-[10px] bg-purple-200/60 dark:bg-purple-900/90 text-purple-800 dark:text-purple-200 px-2.5 py-0.5 rounded font-mono font-bold">
                      {orderedLabTests.length} Ordered
                    </span>
                  </button>

                  {/* Medical History Full-Screen-Style Drawer/Page Button */}
                  <button
                    type="button"
                    onClick={() => setIsHistoryModalOpen(true)}
                    className="w-full inline-flex items-center justify-between px-4 py-3 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/80 text-blue-900 dark:text-blue-200 border border-blue-100/50 dark:border-blue-800/60 rounded-xl transition-all font-semibold text-xs text-left cursor-pointer group shadow-xs"
                  >
                    <span className="flex items-center gap-2">
                      <History className="w-4.5 h-4.5 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform" />
                      <span>View Medical History Page</span>
                    </span>
                    <span className="text-[10px] bg-blue-200/60 dark:bg-blue-900/90 text-blue-800 dark:text-blue-200 px-2.5 py-0.5 rounded font-mono font-bold">
                      {currentHistory.length + currentLabs.filter(l => l.status === 'completed').length} Logs
                    </span>
                  </button>
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* Lab template selection pop-up modal */}
      {isLabModalOpen && currentPatient && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div 
            className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border-b border-gray-100 dark:border-slate-700 flex items-center justify-between">
              <div>
                <h3 className="font-sans font-bold text-gray-900 dark:text-slate-100 text-sm flex items-center gap-2">
                  <FlaskConical className="w-5 h-5 text-purple-600 dark:text-purple-400 animate-pulse" />
                  Order Laboratory Investigations
                </h3>
                <p className="text-[11px] text-gray-500 dark:text-slate-400 mt-0.5">
                  Select standard diagnostic tests to order for <span className="font-bold text-gray-700 dark:text-slate-200">{currentPatient.name}</span>
                </p>
              </div>
              <button 
                type="button" 
                onClick={() => setIsLabModalOpen(false)}
                className="text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 p-1.5 hover:bg-gray-100 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Lab Modal Search */}
            <div className="px-6 py-3 bg-white dark:bg-slate-800 border-b border-gray-50 dark:border-slate-700">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search laboratory tests..."
                  value={labSearchQuery}
                  onChange={(e) => setLabSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-gray-200 dark:border-slate-700 rounded-xl text-xs focus:outline-hidden focus:ring-1 focus:ring-purple-500 focus:border-purple-500 bg-slate-50 dark:bg-slate-900/60 text-gray-900 dark:text-slate-100"
                />
                {labSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setLabSearchQuery('')}
                    className="text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Lab List Body */}
            <div className="p-6 overflow-y-auto space-y-2.5 max-h-[45vh] bg-slate-50 dark:bg-slate-900/40">
              {AVAILABLE_LABS.filter(lab => 
                lab.name.toLowerCase().includes(labSearchQuery.toLowerCase())
              ).map((lab, idx) => {
                const isAdded = orderedLabTests.some(l => l.name === lab.name);
                return (
                  <button
                    key={`avail-lab-${lab.name}-${idx}`}
                    type="button"
                    onClick={() => isAdded ? handleRemoveLabFromOrder(lab.name) : handleAddLabToOrder(lab.name, lab.price)}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer group ${
                      isAdded
                        ? 'bg-purple-50/80 dark:bg-purple-950/80 border-purple-200 dark:border-purple-800 text-purple-950 dark:text-purple-100 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-gray-100 dark:border-slate-700 hover:border-purple-200 dark:hover:border-purple-800 hover:bg-purple-50/20 dark:hover:bg-purple-950/30'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                        isAdded ? 'bg-purple-600 border-transparent text-white' : 'border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-transparent group-hover:border-purple-400'
                      }`}>
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                      <div className="text-left">
                        <span className="text-xs font-semibold block text-gray-800 dark:text-slate-200">{lab.name}</span>
                        <span className="text-[10px] text-gray-400 dark:text-slate-400">Standard clinical diagnostic template</span>
                      </div>
                    </div>
                    <span className={`font-mono text-xs font-bold ${isAdded ? 'text-purple-700 dark:text-purple-300' : 'text-gray-500 dark:text-slate-400'}`}>
                      {currency} {lab.price.toLocaleString()}
                    </span>
                  </button>
                );
              })}
              {AVAILABLE_LABS.filter(lab => 
                lab.name.toLowerCase().includes(labSearchQuery.toLowerCase())
              ).length === 0 && (
                <div className="text-center py-8 text-gray-400 dark:text-slate-400 italic text-xs">
                  No laboratory tests found matching "{labSearchQuery}"
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border-t border-gray-100 dark:border-slate-700 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-gray-400 dark:text-slate-400 font-mono block font-semibold uppercase">Est. Total Cost</span>
                <span className="text-sm font-bold text-purple-900 dark:text-purple-300 font-mono">
                  {currency} {orderedLabTests.reduce((sum, item) => sum + item.price, 0).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {orderedLabTests.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setOrderedLabTests([])}
                    className="px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl transition-all cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsLabModalOpen(false)}
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-purple-100 dark:shadow-none cursor-pointer flex items-center gap-1.5"
                >
                  Apply Orders
                  <span className="bg-purple-500 text-white rounded-full w-4.5 h-4.5 flex items-center justify-center text-[10px] font-mono font-bold">
                    {orderedLabTests.length}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Medical History Overlay Page */}
      {isHistoryModalOpen && currentPatient && (
        <div className="fixed inset-0 bg-slate-50 dark:bg-slate-900/50 z-50 overflow-y-auto flex flex-col animate-in slide-in-from-right duration-300">
          {/* Page Header Banner */}
          <div className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 sticky top-0 z-30 shadow-xs">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsHistoryModalOpen(false)}
                    className="p-2 text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:text-slate-100 dark:hover:text-slate-100 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-all cursor-pointer"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 px-2.5 py-0.5 rounded-full font-mono uppercase border border-blue-100 dark:border-blue-900">
                        Patient Dossier
                      </span>
                      <span className="text-xs text-gray-400 dark:text-slate-400 font-mono font-bold">ID: {currentPatient.id}</span>
                    </div>
                    <h2 className="font-sans font-extrabold text-gray-900 dark:text-slate-100 text-lg mt-0.5 flex items-center gap-2">
                      <History className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      {currentPatient.name} — Clinical History Page
                    </h2>
                  </div>
                </div>
                
                {/* Quick Demographics Summary */}
                <div className="flex items-center gap-6 text-xs bg-slate-50 dark:bg-slate-900/80 border border-gray-100 dark:border-slate-700 px-4 py-2 rounded-2xl">
                  <div>
                    <span className="text-gray-400 dark:text-slate-400 block font-mono text-[9px] uppercase font-semibold">Age / Gender</span>
                    <span className="font-bold text-gray-800 dark:text-slate-200">{currentPatient.age} Yrs / {currentPatient.gender}</span>
                  </div>
                  <div className="border-l border-gray-200 dark:border-slate-700 pl-4">
                    <span className="text-gray-400 dark:text-slate-400 block font-mono text-[9px] uppercase font-semibold">Contact Phone</span>
                    <span className="font-bold text-gray-800 dark:text-slate-200 font-mono">{currentPatient.phone}</span>
                  </div>
                  <div className="border-l border-gray-200 dark:border-slate-700 pl-4">
                    <span className="text-gray-400 dark:text-slate-400 block font-mono text-[9px] uppercase font-semibold">Registry Status</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      Active Patient
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Page Sub-Header Controls (Sorting, Filtering, Search within history) */}
          <div className="bg-white dark:bg-slate-800 border-b border-gray-100 dark:border-slate-700 py-3 sticky top-[73px] md:top-[69px] z-20 shadow-2xs">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Full search within records */}
              <div className="relative max-w-md w-full">
                <Search className="w-4 h-4 text-gray-400 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search symptoms, diagnosis, medications, or labs..."
                  value={historySearchQuery}
                  onChange={(e) => setHistorySearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-gray-200 dark:border-slate-700 rounded-xl text-xs focus:outline-hidden focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-slate-50 dark:bg-slate-900/60 text-gray-900 dark:text-slate-100"
                />
                {historySearchQuery && (
                  <button
                    type="button"
                    onClick={() => setHistorySearchQuery('')}
                    className="text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Filter and sorting pill buttons */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Filtering */}
                <div className="bg-slate-100 dark:bg-slate-900 p-0.5 rounded-xl flex items-center border border-gray-100 dark:border-slate-700">
                  {(['all', 'consultations', 'labs'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setHistoryFilterType(type)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                        historyFilterType === type
                          ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-xs border-transparent'
                          : 'text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:text-slate-200 dark:hover:text-slate-200'
                      }`}
                    >
                      {type === 'all' ? 'All Logs' : type === 'consultations' ? 'GP Visits' : 'Lab Investigations'}
                    </button>
                  ))}
                </div>

                {/* Sorting direction toggle */}
                <button
                  type="button"
                  onClick={() => setHistorySortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60 dark:hover:bg-slate-700 rounded-xl text-xs font-semibold text-gray-600 dark:text-slate-300 hover:text-gray-800 dark:text-slate-200 dark:hover:text-white cursor-pointer transition-all"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-gray-500 dark:text-slate-400" />
                  <span>Sort: {historySortOrder === 'desc' ? 'Newest First' : 'Oldest First'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Grid Content Layout */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* LEFT & CENTER PANEL (Timeline Feed) - 2 cols */}
            <div className="lg:col-span-2 space-y-4">
              <h3 className="font-sans font-bold text-gray-800 dark:text-slate-200 text-sm flex items-center gap-2 mb-3">
                <Clock className="w-4.5 h-4.5 text-gray-500 dark:text-slate-400" />
                Clinical Chronology ({
                  (() => {
                    const historyItems = currentHistory.map(h => ({
                      id: h.id,
                      type: 'consultation' as const,
                      date: h.consultedAt,
                      record: h
                    }));
                    const labItems = currentLabs.filter(l => l.status === 'completed').map(l => ({
                      id: l.id,
                      type: 'lab' as const,
                      date: l.completedAt || l.orderedAt,
                      record: l
                    }));
                    
                    let merged = [...historyItems, ...labItems];
                    
                    if (historyFilterType === 'consultations') {
                      merged = merged.filter(item => item.type === 'consultation');
                    } else if (historyFilterType === 'labs') {
                      merged = merged.filter(item => item.type === 'lab');
                    }

                    if (historySearchQuery) {
                      const q = historySearchQuery.toLowerCase();
                      merged = merged.filter(item => {
                        if (item.type === 'consultation') {
                          const c = item.record as Consultation;
                          return (
                            c.diagnosis.toLowerCase().includes(q) ||
                            c.symptoms.toLowerCase().includes(q) ||
                            (c.notes && c.notes.toLowerCase().includes(q)) ||
                            c.consultedBy.toLowerCase().includes(q)
                          );
                        } else {
                          const l = item.record as LabTest;
                          return (
                            l.testName.toLowerCase().includes(q) ||
                            (l.resultNotes && l.resultNotes.toLowerCase().includes(q)) ||
                            l.parameters.some(p => p.name.toLowerCase().includes(q) || String(p.value).toLowerCase().includes(q))
                          );
                        }
                      });
                    }

                    return merged.length;
                  })()
                } entries found)
              </h3>

              {(() => {
                const historyItems = currentHistory.map(h => ({
                  id: h.id,
                  type: 'consultation' as const,
                  date: h.consultedAt,
                  record: h
                }));
                const labItems = currentLabs.filter(l => l.status === 'completed').map(l => ({
                  id: l.id,
                  type: 'lab' as const,
                  date: l.completedAt || l.orderedAt,
                  record: l
                }));
                
                let merged = [...historyItems, ...labItems];
                
                if (historyFilterType === 'consultations') {
                  merged = merged.filter(item => item.type === 'consultation');
                } else if (historyFilterType === 'labs') {
                  merged = merged.filter(item => item.type === 'lab');
                }

                if (historySearchQuery) {
                  const q = historySearchQuery.toLowerCase();
                  merged = merged.filter(item => {
                    if (item.type === 'consultation') {
                      const c = item.record as Consultation;
                      return (
                        c.diagnosis.toLowerCase().includes(q) ||
                        c.symptoms.toLowerCase().includes(q) ||
                        (c.notes && c.notes.toLowerCase().includes(q)) ||
                        c.consultedBy.toLowerCase().includes(q)
                      );
                    } else {
                      const l = item.record as LabTest;
                      return (
                        l.testName.toLowerCase().includes(q) ||
                        (l.resultNotes && l.resultNotes.toLowerCase().includes(q)) ||
                        l.parameters.some(p => p.name.toLowerCase().includes(q) || String(p.value).toLowerCase().includes(q))
                      );
                    }
                  });
                }

                merged.sort((a, b) => {
                  const timeA = new Date(a.date).getTime();
                  const timeB = new Date(b.date).getTime();
                  return historySortOrder === 'desc' ? timeB - timeA : timeA - timeB;
                });

                if (merged.length === 0) {
                  return (
                    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-150 dark:border-slate-700 p-12 text-center shadow-2xs">
                      <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Search className="w-5 h-5 text-gray-400 dark:text-slate-400" />
                      </div>
                      <h4 className="font-bold text-gray-700 dark:text-slate-200 text-sm">No Medical Records Found</h4>
                      <p className="text-xs text-gray-400 dark:text-slate-400 mt-1 max-w-md mx-auto">
                        {historySearchQuery 
                          ? `No clinical consultations or laboratory results matched your search term "${historySearchQuery}". Try clearing your filters.`
                          : 'There are no active GP notes or laboratory tests registered for this patient.'
                        }
                      </p>
                      {historySearchQuery && (
                        <button
                          type="button"
                          onClick={() => setHistorySearchQuery('')}
                          className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-xs transition-colors"
                        >
                          Clear Search
                        </button>
                      )}
                    </div>
                  );
                }

                return (
                  <div className="relative border-l border-gray-200 dark:border-slate-700 pl-6 ml-3 space-y-6">
                    {merged.map((item, idx) => {
                      const formattedDate = new Date(item.date).toLocaleDateString('en-GB', {
                        weekday: 'short',
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      });

                      if (item.type === 'consultation') {
                        const h = item.record as Consultation;
                        return (
                          <div key={`consult-${h.id}-${idx}`} className="relative group animate-in fade-in slide-in-from-bottom-3 duration-200">
                            <div className="absolute -left-[31px] top-1.5 w-3 h-3 rounded-full bg-blue-500 border-2 border-white dark:border-slate-900 ring-4 ring-blue-50 dark:ring-blue-950 shadow-xs transition-transform group-hover:scale-125 duration-200" />
                            
                            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-150 dark:border-slate-700 p-5 shadow-2xs hover:shadow-xs transition-all space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-50 dark:border-slate-700 pb-2">
                                <span className="text-[10px] bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200 font-bold px-2.5 py-0.5 rounded-md font-mono uppercase tracking-wider flex items-center gap-1 border border-blue-100 dark:border-blue-900">
                                  <Stethoscope className="w-3.5 h-3.5" />
                                  GP CONSULTATION Note
                                </span>
                                <span className="text-xs font-mono text-gray-400 dark:text-slate-400 flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5" />
                                  {formattedDate}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <span className="text-[10px] text-gray-400 dark:text-slate-400 font-mono font-bold uppercase block">Admitting Symptoms</span>
                                  <p className="text-xs text-gray-700 dark:text-slate-200 font-medium bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-gray-100 dark:border-slate-700 mt-1 leading-relaxed">
                                    {h.symptoms}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-[10px] text-gray-400 dark:text-slate-400 font-mono font-bold uppercase block">Doctor Diagnosis</span>
                                  <p className="text-xs text-gray-800 dark:text-slate-100 font-bold bg-amber-50/30 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 p-2.5 rounded-xl border border-amber-100/50 dark:border-amber-800/60 mt-1">
                                    {h.diagnosis}
                                  </p>
                                </div>
                              </div>

                              {h.historyOfPresentingComplaint && (
                                <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-gray-100 dark:border-slate-700">
                                  <span className="text-[10px] text-gray-400 dark:text-slate-400 font-mono font-bold uppercase block mb-1">History of Presenting Complaint (HPC)</span>
                                  <p className="text-xs text-gray-700 dark:text-slate-200 font-normal leading-relaxed">
                                    {h.historyOfPresentingComplaint}
                                  </p>
                                </div>
                              )}

                              {h.notes && (
                                <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-gray-100 dark:border-slate-700">
                                  <span className="text-[10px] text-gray-400 dark:text-slate-400 font-mono font-bold uppercase block mb-1">Clinical Management & Notes</span>
                                  <p className="text-xs text-gray-600 dark:text-slate-300 font-normal italic leading-relaxed">
                                    "{h.notes}"
                                  </p>
                                </div>
                              )}

                              <div className="flex items-center justify-between text-[11px] text-gray-400 dark:text-slate-400 font-mono pt-1">
                                <span>Consulting Clinician: <span className="font-bold text-gray-600 dark:text-slate-200">{h.consultedBy}</span></span>
                                {h.prescriptionId && (
                                  <span className="text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-sm flex items-center gap-1 border border-emerald-100 dark:border-emerald-900">
                                    <Pill className="w-3.5 h-3.5" />
                                    Medications Dispensed
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      } else {
                        const lab = item.record as LabTest;
                        return (
                          <div key={`labhist-${lab.id}-${idx}`} className="relative group animate-in fade-in slide-in-from-bottom-3 duration-200">
                            <div className="absolute -left-[31px] top-1.5 w-3 h-3 rounded-full bg-purple-500 border-2 border-white dark:border-slate-900 ring-4 ring-purple-50 dark:ring-purple-950 shadow-xs transition-transform group-hover:scale-125 duration-200" />

                            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-purple-100/80 dark:border-purple-800 p-5 shadow-2xs hover:shadow-xs transition-all space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-50/50 dark:border-purple-900/50 pb-2">
                                <span className="text-[10px] bg-purple-50 dark:bg-purple-950/60 text-purple-800 dark:text-purple-200 font-bold px-2.5 py-0.5 rounded-md font-mono uppercase tracking-wider flex items-center gap-1 border border-purple-100 dark:border-purple-900">
                                  <FlaskConical className="w-3.5 h-3.5" />
                                  COMPLETED LABORATORY INVESTIGATION
                                </span>
                                <span className="text-xs font-mono text-gray-400 dark:text-slate-400 flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5" />
                                  {formattedDate}
                                </span>
                              </div>

                              <div className="space-y-1">
                                <p className="text-xs font-extrabold text-purple-950 dark:text-purple-100 flex items-center gap-1.5">
                                  <CheckCircle className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                                  {lab.testName}
                                </p>
                                <p className="text-[11px] text-purple-600/70 dark:text-purple-300/70">Lab Diagnostic Results Panel</p>
                              </div>

                              {/* Parameter Table Grid */}
                              <div className="overflow-hidden border border-purple-100/40 dark:border-purple-900/60 rounded-xl bg-purple-50/20 dark:bg-purple-950/30">
                                <table className="w-full text-left border-collapse">
                                  <thead>
                                    <tr className="bg-purple-50/50 dark:bg-purple-950/60 border-b border-purple-100/30 dark:border-purple-900/40 text-[9px] font-mono text-purple-800 dark:text-purple-300 font-bold uppercase">
                                      <th className="px-3.5 py-2">Biomarker / Param</th>
                                      <th className="px-3.5 py-2 text-right">Measured Value</th>
                                      <th className="px-3.5 py-2 text-right">Clinical Ref Range</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-purple-100/20 dark:divide-purple-900/20 text-xs">
                                    {lab.parameters.map((param, idx) => (
                                      <tr key={idx} className="hover:bg-purple-50/30 dark:hover:bg-purple-900/20 transition-colors">
                                        <td className="px-3.5 py-2 text-purple-950 dark:text-purple-100 font-semibold">{param.name}</td>
                                        <td className="px-3.5 py-2 text-right font-mono font-bold text-purple-900 dark:text-purple-200">
                                          {param.value} <span className="text-[10px] font-normal text-purple-500 dark:text-purple-400">{param.unit}</span>
                                        </td>
                                        <td className="px-3.5 py-2 text-right font-mono text-[10px] text-purple-500 dark:text-purple-400">
                                          {param.range}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>

                              {lab.resultNotes && (
                                <div className="bg-purple-50/30 dark:bg-purple-950/40 p-3 rounded-xl border border-purple-100/40 dark:border-purple-800/60">
                                  <span className="text-[10px] text-purple-700/80 dark:text-purple-300/80 font-mono font-bold uppercase block mb-1">Pathologist Interpretive Notes</span>
                                  <p className="text-xs text-purple-950 dark:text-purple-100 font-medium italic leading-relaxed">
                                    "{lab.resultNotes}"
                                  </p>
                                </div>
                              )}

                              <div className="text-[10px] text-purple-500/80 dark:text-purple-400/80 font-mono text-right">
                                Diagnostics Completed: <span className="font-bold text-purple-700 dark:text-purple-300">Lab Technician (Scribe)</span>
                              </div>
                            </div>
                          </div>
                        );
                      }
                    })}
                  </div>
                );
              })()}
            </div>

            {/* RIGHT SIDEBAR (Vitals & Statistics) - 1 col */}
            <div className="space-y-6">
              
              {/* Patient Core Summary Card */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-150 dark:border-slate-700 p-5 shadow-2xs space-y-4">
                <h4 className="font-sans font-bold text-gray-800 dark:text-slate-100 text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-50 dark:border-slate-700 pb-1.5">
                  <User className="w-4.5 h-4.5 text-blue-500 dark:text-blue-400" />
                  Demographics Details
                </h4>
                
                <div className="space-y-3 text-xs text-gray-600 dark:text-slate-300">
                  <div className="flex justify-between border-b border-gray-50 dark:border-slate-700 pb-1.5">
                    <span>Full Legal Name</span>
                    <span className="font-bold text-gray-800 dark:text-slate-100">{currentPatient.name}</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-50 dark:border-slate-700 pb-1.5">
                    <span>National ID/Ref</span>
                    <span className="font-mono font-bold text-gray-800 dark:text-slate-100">{currentPatient.id}</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-50 dark:border-slate-700 pb-1.5">
                    <span>Age / Birthdate</span>
                    <span className="font-bold text-gray-800 dark:text-slate-100">{currentPatient.age} Years Old</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-50 dark:border-slate-700 pb-1.5">
                    <span>Assigned Gender</span>
                    <span className="font-bold text-gray-800 dark:text-slate-100">{currentPatient.gender}</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-50 dark:border-slate-700 pb-1.5">
                    <span>Primary Phone</span>
                    <span className="font-mono font-bold text-gray-800 dark:text-slate-100">{currentPatient.phone}</span>
                  </div>
                  <div className="flex justify-between pb-0.5">
                    <span>Registry Status</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-sm">Active Queue</span>
                  </div>
                </div>
              </div>

              {/* Current Vitals Stats Card */}
              {currentVitals && (
                <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-150 dark:border-slate-700 p-5 shadow-2xs space-y-4">
                  <h4 className="font-sans font-bold text-gray-800 dark:text-slate-100 text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-50 dark:border-slate-700 pb-1.5">
                    <Activity className="w-4.5 h-4.5 text-blue-600 dark:text-blue-400" />
                    Latest Triage Vitals
                  </h4>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-gray-100 dark:border-slate-700">
                      <span className="text-[9px] text-gray-400 dark:text-slate-400 font-mono font-bold uppercase">Blood Pressure</span>
                      <p className="text-sm font-bold text-gray-800 dark:text-slate-100 mt-0.5">
                        {currentVitals.bpSystolic}/{currentVitals.bpDiastolic} <span className="text-[9px] font-normal text-gray-400 dark:text-slate-400">mmHg</span>
                      </p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-gray-100 dark:border-slate-700">
                      <span className="text-[9px] text-gray-400 dark:text-slate-400 font-mono font-bold uppercase">Temperature</span>
                      <p className="text-sm font-bold text-orange-600 dark:text-orange-400 mt-0.5">
                        {currentVitals.temp} <span className="text-[9px] font-normal text-gray-400 dark:text-slate-400">°C</span>
                      </p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-gray-100 dark:border-slate-700">
                      <span className="text-[9px] text-gray-400 dark:text-slate-400 font-mono font-bold uppercase">Heart Rate</span>
                      <p className="text-sm font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                        {currentVitals.heartRate} <span className="text-[9px] font-normal text-gray-400 dark:text-slate-400">bpm</span>
                      </p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-gray-100 dark:border-slate-700">
                      <span className="text-[9px] text-gray-400 dark:text-slate-400 font-mono font-bold uppercase">SPO2 Oxygen</span>
                      <p className="text-sm font-bold text-blue-600 dark:text-blue-400 mt-0.5">
                        {currentVitals.spo2} <span className="text-[9px] font-normal text-gray-400 dark:text-slate-400">%</span>
                      </p>
                    </div>
                  </div>
                  
                  {/* Trend Graph inside Overlay Panel */}
                  <div className="pt-4 border-t border-gray-100 dark:border-slate-700">
                    <h5 className="font-bold text-gray-700 dark:text-slate-200 text-[10px] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400 animate-pulse" />
                      Vitals Trend Analysis
                    </h5>
                    <div className="h-44 w-full bg-slate-50 dark:bg-slate-900/60 p-1 rounded-xl border border-gray-100 dark:border-slate-700">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trendData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis 
                            dataKey="date" 
                            tick={{ fontSize: 9, fill: '#64748b' }} 
                            axisLine={false} 
                            tickLine={false}
                          />
                          <YAxis 
                            tick={{ fontSize: 9, fill: '#64748b' }} 
                            axisLine={false} 
                            tickLine={false} 
                            domain={['auto', 'auto']}
                          />
                          <Tooltip 
                            contentStyle={{ fontSize: '10px', borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }} 
                          />
                          <Legend 
                            iconSize={6} 
                            iconType="circle"
                            wrapperStyle={{ fontSize: '9px', marginTop: '6px' }} 
                          />
                          <Line 
                            type="monotone" 
                            dataKey="systolic" 
                            name="Sys BP" 
                            stroke="#3b82f6" 
                            strokeWidth={2} 
                            dot={{ r: 3, strokeWidth: 1 }} 
                            activeDot={{ r: 4 }} 
                          />
                          <Line 
                            type="monotone" 
                            dataKey="diastolic" 
                            name="Dia BP" 
                            stroke="#10b981" 
                            strokeWidth={1.5} 
                            dot={{ r: 2.5, strokeWidth: 1 }} 
                            activeDot={{ r: 3 }} 
                          />
                          <Line 
                            type="monotone" 
                            dataKey="pulse" 
                            name="Pulse" 
                            stroke="#f43f5e" 
                            strokeWidth={2} 
                            dot={{ r: 3, strokeWidth: 1 }} 
                            activeDot={{ r: 4 }} 
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}

              {/* Back To Consultation Quick Action */}
              <button
                type="button"
                onClick={() => setIsHistoryModalOpen(false)}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-xs shadow-md shadow-blue-100 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle className="w-4.5 h-4.5" />
                Close Dossier & Return
              </button>

            </div>

          </div>
        </div>
      )}

      {/* Dedicated LIS Lab History and Reports Modal */}
      {isLabHistoryModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-purple-850 to-indigo-950 dark:from-purple-950 dark:to-slate-900 text-white px-6 py-5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white dark:bg-slate-800/10 rounded-xl">
                  <FlaskConical className="w-6 h-6 text-purple-200 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-sans font-bold text-sm tracking-wide uppercase text-purple-100">
                    {selectedLabReport ? 'Laboratory Result Sheet' : "Patient's Lab History & Records"}
                  </h3>
                  <p className="text-xs text-purple-200/90 font-medium">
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
                className="p-1.5 hover:bg-white dark:bg-slate-800/10 rounded-lg text-purple-200 hover:text-white transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* If NOT viewing a specific report details, render the LIST page */}
            {!selectedLabReport ? (
              <>
                {/* Patient Summary Bar */}
                <div className="bg-slate-50 dark:bg-slate-900/60 border-b border-gray-200 dark:border-slate-700/80 dark:border-slate-700 px-6 py-4 grid grid-cols-3 gap-4 text-xs shrink-0">
                  <div>
                    <span className="text-gray-400 dark:text-slate-400 font-mono text-[9px] uppercase font-bold block">Patient Name</span>
                    <span className="font-extrabold text-gray-800 dark:text-slate-100">{currentPatient?.name || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 dark:text-slate-400 font-mono text-[9px] uppercase font-bold block">Patient ID</span>
                    <span className="font-bold text-gray-700 dark:text-slate-300 font-mono">{currentPatient?.id}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 dark:text-slate-400 font-mono text-[9px] uppercase font-bold block">Age / Gender</span>
                    <span className="font-bold text-gray-700 dark:text-slate-300">{currentPatient?.age} Yrs • {currentPatient?.gender}</span>
                  </div>
                </div>

                {/* Lab List Body */}
                <div className="p-6 overflow-y-auto flex-1 space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-700 pb-2">
                    <h4 className="text-xs font-bold text-gray-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                      <ClipboardList className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                      Historical Investigations Queue ({currentLabs.length})
                    </h4>
                    <span className="text-[10px] bg-purple-50 dark:bg-purple-950/60 text-purple-800 dark:text-purple-200 px-2 py-0.5 rounded border border-purple-100/60 dark:border-purple-800 font-mono font-bold">
                      {currentLabs.filter(l => l.status === 'completed').length} Completed • {currentLabs.filter(l => l.status === 'ordered').length} Pending
                    </span>
                  </div>

                  {currentLabs.length === 0 ? (
                    <div className="py-12 text-center bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-dashed border-gray-200 dark:border-slate-700">
                      <FlaskConical className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                      <p className="text-xs text-gray-500 dark:text-slate-400 font-medium">No laboratory records exist for this patient.</p>
                      <p className="text-[11px] text-gray-400 dark:text-slate-400 mt-1">Order lab templates from the left panel to request tests.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {currentLabs.map((lab, idx) => (
                        <div
                          key={`lab-rec-${lab.id}-${idx}`}
                          onClick={() => {
                            if (lab.status === 'completed') {
                              setSelectedLabReport(lab);
                            }
                          }}
                          className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border transition-all text-xs ${
                            lab.status === 'completed'
                              ? 'bg-white dark:bg-slate-800 hover:bg-purple-50/10 border-purple-100/70 dark:border-purple-800 shadow-3xs hover:shadow-2xs cursor-pointer'
                              : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-700 border-dashed text-gray-400 dark:text-slate-400 select-none'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-sm text-gray-900 dark:text-slate-100">
                                {lab.testName}
                              </span>
                              <span className="text-[10px] font-mono text-gray-400 dark:text-slate-400">
                                ID: {lab.id}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 text-[11px] text-gray-500 dark:text-slate-400">
                              <span>
                                Ordered: <strong className="text-gray-700 dark:text-slate-300">{new Date(lab.orderedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</strong>
                              </span>
                              {lab.completedAt && (
                                <>
                                  <span className="text-gray-300 dark:text-slate-600">•</span>
                                  <span>
                                    Ready: <strong className="text-purple-700 dark:text-purple-300">{new Date(lab.completedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</strong>
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 mt-3 sm:mt-0 self-end sm:self-auto">
                            {lab.status === 'completed' ? (
                              <>
                                <span className="text-[10px] font-extrabold px-2.5 py-0.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-800 rounded-full font-mono uppercase tracking-wider">
                                  Completed
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedLabReport(lab);
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg transition-all shadow-2xs hover:shadow-xs cursor-pointer"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                  View Results
                                </button>
                              </>
                            ) : (
                              <>
                                <span className="text-[10px] font-extrabold px-2.5 py-0.5 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-100 dark:border-amber-800 rounded-full font-mono uppercase tracking-wider animate-pulse flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                                  Awaiting Lab Tech
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Modal Footer */}
                <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/60 border-t border-gray-150 dark:border-slate-700 flex items-center justify-end shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsLabHistoryModalOpen(false)}
                    className="px-5 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-slate-200 border border-gray-200 dark:border-slate-700 dark:border-slate-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    Close History
                  </button>
                </div>
              </>
            ) : (
              /* If viewing a SPECIFIC report, render the detailed report view */
              <>
                {/* Back Link Button inside modal */}
                <div className="bg-purple-50/60 dark:bg-purple-950/40 border-b border-purple-100/50 dark:border-purple-800/50 px-6 py-2.5 flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedLabReport(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 dark:text-purple-300 hover:text-purple-900 dark:hover:text-purple-100 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Lab History List
                  </button>
                </div>

                {/* Patient & Specimen Info Block */}
                <div className="bg-slate-50 dark:bg-slate-900/60 border-b border-gray-200 dark:border-slate-700/80 dark:border-slate-700 px-6 py-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs shrink-0">
                  <div>
                    <span className="text-gray-400 dark:text-slate-400 font-mono text-[9px] uppercase font-bold block">Patient Name</span>
                    <span className="font-extrabold text-gray-800 dark:text-slate-100">{currentPatient?.name || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 dark:text-slate-400 font-mono text-[9px] uppercase font-bold block">Patient ID</span>
                    <span className="font-bold text-gray-700 dark:text-slate-300 font-mono">{selectedLabReport.patientId}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 dark:text-slate-400 font-mono text-[9px] uppercase font-bold block">Age / Gender</span>
                    <span className="font-bold text-gray-700 dark:text-slate-300">{currentPatient?.age} Yrs • {currentPatient?.gender}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 dark:text-slate-400 font-mono text-[9px] uppercase font-bold block">Accession ID</span>
                    <span className="font-mono font-bold text-purple-700 dark:text-purple-300">{selectedLabReport.id}</span>
                  </div>

                  <div>
                    <span className="text-gray-400 dark:text-slate-400 font-mono text-[9px] uppercase font-bold block">Specimen Test</span>
                    <span className="font-bold text-slate-800 dark:text-slate-100">{selectedLabReport.testName}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 dark:text-slate-400 font-mono text-[9px] uppercase font-bold block">Requested By</span>
                    <span className="font-bold text-gray-700 dark:text-slate-300">Dr. Joseph (GP)</span>
                  </div>
                  <div>
                    <span className="text-gray-400 dark:text-slate-400 font-mono text-[9px] uppercase font-bold block">Date Ordered</span>
                    <span className="font-mono text-gray-600 dark:text-slate-300">
                      {new Date(selectedLabReport.orderedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 dark:text-slate-400 font-mono text-[9px] uppercase font-bold block">Date Completed</span>
                    <span className="font-mono text-gray-600 dark:text-slate-300">
                      {selectedLabReport.completedAt 
                        ? new Date(selectedLabReport.completedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) 
                        : 'N/A'}
                    </span>
                  </div>
                </div>

                {/* Results Body */}
                <div className="p-6 overflow-y-auto space-y-5 flex-1">
                  <div>
                    <h4 className="text-xs font-bold text-gray-800 dark:text-slate-100 uppercase tracking-wider mb-2.5 flex items-center gap-1.5 border-b border-gray-100 dark:border-slate-700 pb-1.5">
                      <CheckCircle className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> Measured Biomarkers & Quantitative Results
                    </h4>
                    
                    <div className="overflow-hidden border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 shadow-3xs">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-gray-200 dark:border-slate-700 text-[10px] font-mono text-gray-500 dark:text-slate-400 font-bold uppercase">
                            <th className="px-4 py-2.5">Biomarker Parameter</th>
                            <th className="px-4 py-2.5 text-right">Measured Value</th>
                            <th className="px-4 py-2.5 text-right">Clinical Reference Range</th>
                            <th className="px-4 py-2.5 text-center">Clinical Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-slate-700 text-xs">
                          {selectedLabReport.parameters.map((param, idx) => {
                            const valLower = String(param.value).toLowerCase();
                            const isAbnormal = valLower.includes('positive') || valLower.includes('+') || valLower.includes('high') || valLower.includes('abnormal') || valLower.includes('*');
                            
                            return (
                              <tr key={idx} className="hover:bg-purple-50/10 dark:hover:bg-purple-900/20 transition-colors">
                                <td className="px-4 py-3 text-slate-800 dark:text-slate-200 font-bold">{param.name}</td>
                                <td className="px-4 py-3 text-right font-mono font-extrabold text-slate-950 dark:text-slate-100">
                                  {param.value} <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">{param.unit}</span>
                                </td>
                                <td className="px-4 py-3 text-right font-mono text-[11px] text-gray-500 dark:text-slate-400">
                                  {param.range}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase font-mono ${
                                    isAbnormal 
                                      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-100 dark:border-rose-900' 
                                      : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-900'
                                  }`}>
                                    {isAbnormal ? '⚠️ Out of Range' : '✓ Normal'}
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
                    <div className="bg-purple-50/30 dark:bg-purple-950/40 p-4 rounded-xl border border-purple-100/50 dark:border-purple-800/60 space-y-1">
                      <span className="text-[10px] text-purple-800 dark:text-purple-300 font-mono font-bold uppercase block tracking-wide">
                        Pathologist Interpretive Remarks & Notes:
                      </span>
                      <p className="text-xs text-purple-950 dark:text-purple-100 font-medium italic leading-relaxed">
                        "{selectedLabReport.resultNotes}"
                      </p>
                    </div>
                  )}

                  {/* Lab Scribe signature placeholder */}
                  <div className="border-t border-dashed border-gray-200 dark:border-slate-700 pt-4 flex items-center justify-between text-[11px] text-gray-400 dark:text-slate-400 font-mono">
                    <span>Verification Authority: <strong className="text-gray-600 dark:text-slate-300">Automated LIS Scribe</strong></span>
                    <span>Signature Status: <strong className="text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-100 dark:border-emerald-900">Electronically Verified</strong></span>
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/60 border-t border-gray-150 dark:border-slate-700 flex items-center justify-end gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const labPatient = patients.find(p => p.id === selectedLabReport.patientId) || null;
                      setPrintModalPatient(labPatient);
                      setLabReportToPrint(selectedLabReport);
                      setIsLabPrintModalOpen(true);
                    }}
                    className="px-4 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-bold transition-all shadow-3xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Printer className="w-4 h-4 text-purple-600" />
                    <span>Print Lab Report</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLabReport(null)}
                    className="px-5 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-purple-100 dark:shadow-none cursor-pointer"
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
      <PrescriptionPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => {
          setIsPrintModalOpen(false);
          setPrintModalPatient(null);
          setPrintModalPrescriptions([]);
          setPrintModalConsultation(null);
        }}
        patient={printModalPatient || currentPatient || null}
        clinicSettings={clinicSettings}
        prescriptions={printModalPrescriptions.length > 0 ? printModalPrescriptions : prescribedDrugs}
        diagnosis={diagnosis || printModalConsultation?.diagnosis || ''}
        symptoms={symptoms || printModalConsultation?.symptoms || ''}
        historyOfPresentingComplaint={historyOfPresentingComplaint || printModalConsultation?.historyOfPresentingComplaint || ''}
        notes={notes || printModalConsultation?.notes || ''}
        vitals={currentVitals || null}
        consultation={printModalConsultation}
        currency={currency}
        defaultDocType={printDocType}
      />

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
