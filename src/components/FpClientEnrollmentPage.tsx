import React, { useState, useMemo, useEffect } from 'react';
import { 
  FamilyPlanningClient, 
  FamilyPlanningVisit, 
  Patient, 
  FpClientCategory, 
  FpHivStatus, 
  FpMaritalStatus,
  InventoryItem 
} from '../types';
import { 
  FP_METHODS_CATALOG, 
  DISCONTINUATION_REASONS, 
  SIDE_EFFECTS_MANAGEMENT,
  FpMethodDefinition,
  mapInventoryToFpMethod 
} from './FamilyPlanningManager';
import { 
  HeartHandshake, 
  UserPlus, 
  Calendar, 
  Search, 
  Scale, 
  Heart, 
  Thermometer, 
  Activity, 
  Syringe, 
  Pill, 
  Layers, 
  Shield, 
  Baby, 
  CheckCircle2, 
  AlertTriangle, 
  RotateCcw, 
  ArrowLeft, 
  Check, 
  Info, 
  Clock, 
  AlertCircle,
  HelpCircle,
  FileText
} from 'lucide-react';

interface FpClientEnrollmentPageProps {
  patients: Patient[];
  fpClients: FamilyPlanningClient[];
  inventory?: InventoryItem[];
  onSave: (client: Omit<FamilyPlanningClient, 'id'>, initialVisit?: Omit<FamilyPlanningVisit, 'id'>) => void;
  onCancel: () => void;
}

export default function FpClientEnrollmentPage({
  patients,
  fpClients,
  inventory = [],
  onSave,
  onCancel
}: FpClientEnrollmentPageProps) {
  // Form State
  const [patientType, setPatientType] = useState<'existing' | 'new'>('existing');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [patientSearchQuery, setPatientSearchQuery] = useState('');
  
  const [clientNumber, setClientNumber] = useState(`FP/${new Date().getFullYear()}/${String(fpClients.length + 1).padStart(4, '0')}`);
  const [clientCategory, setClientCategory] = useState<FpClientCategory>('New');
  const [previousMethod, setPreviousMethod] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'Female' | 'Male'>('Female');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [parity, setParity] = useState('Para 1+0');
  const [parityCount, setParityCount] = useState('');
  const [survivingChildren, setSurvivingChildren] = useState('');
  const [maritalStatus, setMaritalStatus] = useState<FpMaritalStatus>('Married');
  const [hivStatus, setHivStatus] = useState<FpHivStatus>('Negative');
  const [onArt, setOnArt] = useState<'Yes' | 'No' | 'N/A'>('N/A');
  const [accompaniedByPartner, setAccompaniedByPartner] = useState(false);
  const [isEarlyPostpartum, setIsEarlyPostpartum] = useState(false);

  // Vitals & Screening (Weight, BP, BT, Pulse, LMP, Pregnancy Test)
  const [weight, setWeight] = useState('');
  const [bpSys, setBpSys] = useState('');
  const [bpDia, setBpDia] = useState('');
  const [temperature, setTemperature] = useState('');
  const [pulse, setPulse] = useState('');
  const [lmpDate, setLmpDate] = useState('');
  const [pregnancyTestDone, setPregnancyTestDone] = useState(false);
  const [pregnancyTestResult, setPregnancyTestResult] = useState<'Negative' | 'Positive' | 'Not Done'>('Not Done');

  // Method Selection
  const [methodId, setMethodId] = useState('dmpa_sc_pi');
  const [larcAction, setLarcAction] = useState<'Provide / Insertion' | 'Removal (RV)'>('Provide / Insertion');
  const [lotNumber, setLotNumber] = useState('LOT-2026-X84');
  const [qty, setQty] = useState('1');
  const [dosesSI, setDosesSI] = useState('2');
  const [backupCondoms, setBackupCondoms] = useState(false);
  const [backupCondomsType, setBackupCondomsType] = useState<'Male' | 'Female'>('Male');
  const [backupCondomsQty, setBackupCondomsQty] = useState('20');
  const [discontinuationReason, setDiscontinuationReason] = useState('');
  const [insertionFacilityOrDate, setInsertionFacilityOrDate] = useState('');
  const [postRemovalPlan, setPostRemovalPlan] = useState('Counseling & Barrier / Trying to Conceive');
  const [sideEffectsManagement, setSideEffectsManagement] = useState('');
  const [enrolledDate, setEnrolledDate] = useState(new Date().toISOString().split('T')[0]);
  const [nextVisitDate, setNextVisitDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 91);
    return d.toISOString().split('T')[0];
  });
  const [counselingNotes, setCounselingNotes] = useState('');

  const contraInventory = useMemo(() => {
    return inventory.filter(item => item.category === 'Contraceptive');
  }, [inventory]);

  const availableMethods: FpMethodDefinition[] = useMemo(() => {
    if (contraInventory.length > 0) {
      return contraInventory.map(mapInventoryToFpMethod);
    }
    return [];
  }, [contraInventory]);

  // Selected Method Definition
  const selectedMethod: FpMethodDefinition = useMemo(() => {
    return availableMethods.find(m => m.id === methodId) || availableMethods[0] || FP_METHODS_CATALOG[0];
  }, [methodId, availableMethods]);

  useEffect(() => {
    if (availableMethods.length > 0 && !availableMethods.some(m => m.id === methodId)) {
      setMethodId(availableMethods[0].id);
    }
  }, [availableMethods, methodId]);

  const isRemoval = clientCategory === 'Removal' || (selectedMethod.supportsRemoval && larcAction === 'Removal (RV)');

  // Recalculate default dates and quantities when method changes
  const handleMethodChange = (newMethodId: string) => {
    setMethodId(newMethodId);
    const def = availableMethods.find(m => m.id === newMethodId) || FP_METHODS_CATALOG.find(m => m.id === newMethodId);
    if (!def) return;

    setQty(String(def.defaultQty));
    const d = new Date(enrolledDate || new Date());
    
    if (def.isSelfInjection) {
      const doses = parseInt(dosesSI) || 2;
      d.setDate(d.getDate() + (doses * 91));
    } else {
      d.setDate(d.getDate() + (def.defaultIntervalWeeks * 7));
    }
    setNextVisitDate(d.toISOString().split('T')[0]);
  };

  // Reset entire form
  const handleReset = () => {
    setPatientType('existing');
    setSelectedPatientId('');
    setPatientSearchQuery('');
    setClientNumber(`FP/${new Date().getFullYear()}/${String(fpClients.length + 1).padStart(4, '0')}`);
    setClientCategory('New');
    setPreviousMethod('');
    setName('');
    setAge('24');
    setGender('Female');
    setPhone('');
    setAddress('');
    setParity('Para 1+0');
    setParityCount('1');
    setSurvivingChildren('1');
    setMaritalStatus('Married');
    setHivStatus('Negative');
    setOnArt('N/A');
    setAccompaniedByPartner(false);
    setIsEarlyPostpartum(false);

    setWeight('58.0');
    setBpSys('118');
    setBpDia('76');
    setTemperature('36.6');
    setPulse('72');
    setLmpDate('');
    setPregnancyTestDone(false);
    setPregnancyTestResult('Not Done');

    setMethodId('dmpa_sc_pi');
    setLarcAction('Provide / Insertion');
    setLotNumber('LOT-2026-X84');
    setQty('1');
    setDosesSI('2');
    setBackupCondoms(false);
    setBackupCondomsType('Male');
    setBackupCondomsQty('20');
    setDiscontinuationReason('');
    setInsertionFacilityOrDate('');
    setPostRemovalPlan('Counseling & Barrier / Trying to Conceive');
    setSideEffectsManagement('');
    const today = new Date().toISOString().split('T')[0];
    setEnrolledDate(today);
    const d = new Date();
    d.setDate(d.getDate() + 91);
    setNextVisitDate(d.toISOString().split('T')[0]);
    setCounselingNotes('');
  };

  // Filter existing patients
  const filteredPatients = useMemo(() => {
    if (!patientSearchQuery.trim()) return patients.slice(0, 20);
    const q = patientSearchQuery.toLowerCase();
    return patients.filter(p => 
      p.name.toLowerCase().includes(q) || 
      p.id.toLowerCase().includes(q) || 
      p.phone?.toLowerCase().includes(q)
    ).slice(0, 20);
  }, [patients, patientSearchQuery]);

  // Handle existing patient selection
  const handleSelectPatient = (patId: string) => {
    setSelectedPatientId(patId);
    const pat = patients.find(p => p.id === patId);
    if (pat) {
      setName(pat.name);
      setAge(String(pat.age || 24));
      setGender(pat.gender === 'Male' ? 'Male' : 'Female');
      setPhone(pat.phone || '');
      setAddress(pat.address || '');
    }
  };

  // Real-time BP Assessment
  const bpAssessment = useMemo(() => {
    const sys = parseInt(bpSys);
    const dia = parseInt(bpDia);
    if (isNaN(sys) || isNaN(dia)) return null;

    if (sys >= 140 || dia >= 90) {
      return { 
        level: 'Stage 2 Hypertension', 
        badge: 'text-rose-700 bg-rose-100 dark:bg-rose-950/80 border-rose-300 dark:border-rose-800',
        alert: 'Caution: Stage 2 HTN is a Medical Eligibility Criteria (MEC) Category 3/4 caution for Estrogen COCs. Progestin-only/IUD preferred after clinical review.'
      };
    }
    if (sys >= 130 || dia >= 80) {
      return { 
        level: 'Stage 1 Hypertension', 
        badge: 'text-amber-700 bg-amber-100 dark:bg-amber-950/80 border-amber-300 dark:border-amber-800',
        alert: 'Elevated BP reading. Recommend re-checking before dispensing and advise routine BP monitoring.'
      };
    }
    if (sys >= 120 && dia < 80) {
      return { 
        level: 'Elevated BP', 
        badge: 'text-yellow-700 bg-yellow-100 dark:bg-yellow-950/80 border-yellow-300 dark:border-yellow-800',
        alert: null
      };
    }
    return { 
      level: 'Normal BP (<120/80)', 
      badge: 'text-emerald-700 bg-emerald-100 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-800',
      alert: null
    };
  }, [bpSys, bpDia]);

  // Handle Submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let patId = selectedPatientId;
    let patName = name.trim();
    let patAge = parseInt(age) || 24;
    let patGender = gender;
    let patPhone = phone.trim();
    let patAddress = address.trim();

    if (patientType === 'existing') {
      const existingPat = patients.find(p => p.id === selectedPatientId);
      if (existingPat) {
        patId = existingPat.id;
        patName = existingPat.name;
        patAge = existingPat.age;
        patGender = existingPat.gender === 'Male' ? 'Male' : 'Female';
        patPhone = existingPat.phone;
        patAddress = existingPat.address;
      }
    } else {
      patId = `P-FP-${Date.now().toString().slice(-4)}`;
    }

    if (!patName || !clientNumber) {
      alert('Please provide client name and FP register card number.');
      return;
    }

    if (availableMethods.length === 0) {
      alert('Cannot enroll client: No Contraceptive supplies found in Inventory. Please add items under Category: "Contraceptive" in the Inventory module first.');
      return;
    }

    const methodDef = selectedMethod;
    const parsedWeight = parseFloat(weight) || undefined;
    const parsedBpSys = parseInt(bpSys) || undefined;
    const parsedBpDia = parseInt(bpDia) || undefined;
    const parsedTemp = parseFloat(temperature) || undefined;
    const parsedPulse = parseInt(pulse) || undefined;

    const newClient: Omit<FamilyPlanningClient, 'id'> = {
      patientId: patId,
      clientNumber: clientNumber.trim(),
      patientName: patName,
      age: patAge,
      gender: patGender,
      phone: patPhone,
      address: patAddress,
      enrolledDate: enrolledDate,
      
      // Register demographics
      clientCategory: clientCategory,
      previousMethod: previousMethod || (isRemoval ? methodDef.name : undefined),
      parity: parity || `Para ${parityCount}+0`,
      parityCount: parseInt(parityCount) || 0,
      survivingChildren: parseInt(survivingChildren) || 0,
      maritalStatus: maritalStatus,
      hivStatus: hivStatus,
      onArt: hivStatus === 'Positive' ? onArt : 'N/A',
      accompaniedByPartner: accompaniedByPartner,
      isEarlyPostpartum: isEarlyPostpartum,

      // Baseline Clinical Vitals
      weightKg: parsedWeight,
      bpSystolic: parsedBpSys,
      bpDiastolic: parsedBpDia,
      temperatureC: parsedTemp,
      pulseBpm: parsedPulse,
      lmpDate: lmpDate || undefined,
      pregnancyTestDone: pregnancyTestDone,
      pregnancyTestResult: pregnancyTestResult,

      // Method Selection (Registration only - no dispensing)
      currentMethod: methodDef.name,
      methodCategory: methodDef.category,
      larcAction: isRemoval ? 'Removal (RV)' : 'Provide / Insertion',
      lotNumber: undefined,
      dosesSuppliedSI: undefined,
      backupCondomsQty: 0,
      backupCondomsType: 'None',

      nextVisitDate: 'Pending Visit',
      lastVisitDate: undefined,
      quantityRemainingOrExpiryDate: 'Pending Initial Dispensation',
      status: 'active',
      discontinuationReason: discontinuationReason || undefined,
      sideEffectsManagement: sideEffectsManagement || undefined,
      counselingNotes: counselingNotes || `Client enrolled on ${methodDef.shortName}. Informed choice verified. Baseline Vitals: Weight ${parsedWeight || 'N/A'}kg, BP ${parsedBpSys || 'N/A'}/${parsedBpDia || 'N/A'}mmHg.`
    };

    onSave(newClient);
  };

  return (
    <div className="space-y-4 max-w-6xl mx-auto animate-in fade-in duration-150">
      
      {/* Top Header / Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition-colors cursor-pointer"
            title="Return to Register"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-200 text-xs font-bold font-mono">
                MOH FP-REG-01
              </span>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Enroll Client in Family Planning Register
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Complete reproductive health registration, baseline vitals & blood pressure assessment, and contraceptive method allocation.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Form
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Save & Enroll Client
          </button>
        </div>
      </div>

      {/* Main Enrollment Form */}
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        
        {/* SECTION 1: Client Demographics & Register Details */}
        <div className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-xs uppercase tracking-wider flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-teal-600" />
              <span>Section 1: Client Identification & Demographic Register</span>
            </h3>
            <span className="text-[11px] text-slate-500">Step 1 of 4</span>
          </div>

          {/* Patient Source Switcher */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-1 space-y-1.5">
              <label className="font-bold text-slate-700 dark:text-slate-300">Client Record Source</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPatientType('existing')}
                  className={`p-2 rounded-lg border text-center font-bold text-xs transition-all cursor-pointer ${
                    patientType === 'existing'
                      ? 'bg-teal-50 border-teal-500 text-teal-800 dark:bg-teal-950/80 dark:text-teal-200 dark:border-teal-600'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                  }`}
                >
                  Existing Clinic Patient
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPatientType('new');
                    setSelectedPatientId('');
                  }}
                  className={`p-2 rounded-lg border text-center font-bold text-xs transition-all cursor-pointer ${
                    patientType === 'new'
                      ? 'bg-teal-50 border-teal-500 text-teal-800 dark:bg-teal-950/80 dark:text-teal-200 dark:border-teal-600'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                  }`}
                >
                  Direct Walk-In FP Client
                </button>
              </div>
            </div>

            {/* Existing Patient Search/Select */}
            {patientType === 'existing' ? (
              <div className="md:col-span-2 space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300">Select Clinic Patient (Auto-fills profile)</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search patient by name / ID..."
                      value={patientSearchQuery}
                      onChange={(e) => setPatientSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                    />
                  </div>
                  <select
                    value={selectedPatientId}
                    onChange={(e) => handleSelectPatient(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium"
                  >
                    <option value="">-- Choose Patient ({filteredPatients.length} matches) --</option>
                    {filteredPatients.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.id}) - {p.gender}, {p.age}y - {p.phone || 'No phone'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="md:col-span-2 p-2 bg-slate-50 dark:bg-slate-900/60 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <Info className="w-4 h-4 text-teal-600 shrink-0" />
                <span>Registering an unregistered walk-in client directly into the Ministry of Health Family Planning Register.</span>
              </div>
            )}
          </div>

          {/* Demographics Inputs Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">FP Register Number *</label>
              <input
                type="text"
                required
                value={clientNumber}
                onChange={(e) => setClientNumber(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono font-bold text-teal-700 dark:text-teal-300"
                placeholder="FP/2026/0001"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">Client Category *</label>
              <select
                value={clientCategory}
                onChange={(e) => setClientCategory(e.target.value as FpClientCategory)}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
              >
                <option value="New">New (Starting Contraception / First Time)</option>
                <option value="Revisit">Revisit (Routine Refill / Continuation)</option>
                <option value="Restart">Restart (Defaulted &gt; 3 Months &amp; Returning)</option>
                <option value="Removal">Removal (First Encounter Walk-in for LARC Removal)</option>
              </select>
            </div>

            {(clientCategory === 'Revisit' || clientCategory === 'Restart' || clientCategory === 'Removal') && (
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300">Previous Method (if known)</label>
                <input
                  type="text"
                  value={previousMethod}
                  onChange={(e) => setPreviousMethod(e.target.value)}
                  className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  placeholder="e.g. Depo-Provera, Jadelle"
                />
              </div>
            )}

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">Enrollment Date</label>
              <input
                type="date"
                value={enrolledDate}
                onChange={(e) => setEnrolledDate(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
                placeholder="Client full name"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">Age (Years) *</label>
              <input
                type="number"
                required
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                placeholder="24"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as 'Female' | 'Male')}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              >
                <option value="Female">Female</option>
                <option value="Male">Male (Vasectomy / Condoms)</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                placeholder="0999 123 456"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-bold text-slate-700 dark:text-slate-300">Village / Traditional Authority / Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                placeholder="Village / Location details"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">Marital Status</label>
              <select
                value={maritalStatus}
                onChange={(e) => setMaritalStatus(e.target.value as FpMaritalStatus)}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              >
                <option value="Married">Married</option>
                <option value="Single">Single</option>
                <option value="Divorced">Divorced</option>
                <option value="Widow">Widow</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">Parity / Surviving Children</label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <input
                  type="number"
                  value={parityCount}
                  onChange={(e) => {
                    setParityCount(e.target.value);
                    setParity(`Para ${e.target.value}+0`);
                  }}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  placeholder="Births (e.g. 2)"
                  title="Total Births"
                />
                <input
                  type="number"
                  value={survivingChildren}
                  onChange={(e) => setSurvivingChildren(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  placeholder="Living (e.g. 2)"
                  title="Surviving Children"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300">HIV Status</label>
              <select
                value={hivStatus}
                onChange={(e) => setHivStatus(e.target.value as FpHivStatus)}
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              >
                <option value="Negative">Negative</option>
                <option value="Positive">Positive</option>
                <option value="Unknown">Unknown / Not Tested</option>
              </select>
            </div>

            {hivStatus === 'Positive' && (
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300">On ART (Antiretroviral)?</label>
                <select
                  value={onArt}
                  onChange={(e) => setOnArt(e.target.value as 'Yes' | 'No' | 'N/A')}
                  className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-teal-700 dark:text-teal-300"
                >
                  <option value="Yes">Yes - On Active ART</option>
                  <option value="No">No - Not on ART</option>
                </select>
              </div>
            )}

            <div className="sm:col-span-2 flex items-center gap-4 pt-4">
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={accompaniedByPartner}
                  onChange={(e) => setAccompaniedByPartner(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500"
                />
                <span className="font-medium">Accompanied by Male/Female Partner</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isEarlyPostpartum}
                  onChange={(e) => setIsEarlyPostpartum(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500"
                />
                <span className="font-medium">Early Postpartum (&le; 6 Weeks)</span>
              </label>
            </div>
          </div>
        </div>

        {/* SECTION 2: Baseline Clinical Vitals & Screening (Prominent & High Information Density) */}
        <div className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-rose-500" />
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-xs uppercase tracking-wider">
                Section 2: Baseline Clinical Vitals, BP &amp; Medical Screening
              </h3>
            </div>
            {bpAssessment && (
              <span className={`px-2 py-0.5 rounded font-bold text-[11px] border ${bpAssessment.badge}`}>
                {bpAssessment.level}
              </span>
            )}
          </div>

          {bpAssessment?.alert && (
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-lg flex items-start gap-2 text-amber-800 dark:text-amber-200 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
              <span>{bpAssessment.alert}</span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {/* Weight */}
            <div className="p-2.5 bg-teal-50/50 dark:bg-teal-950/30 rounded-xl border border-teal-200 dark:border-teal-800 space-y-1">
              <label className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Scale className="w-3.5 h-3.5 text-teal-600" />
                Weight (kg) *
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-700 rounded-lg text-xs font-mono font-bold"
                placeholder="58.0"
              />
              <span className="text-[10px] text-slate-500">Baseline for trend</span>
            </div>

            {/* Systolic BP */}
            <div className="p-2.5 bg-rose-50/50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-800 space-y-1">
              <label className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Heart className="w-3.5 h-3.5 text-rose-500" />
                BP Systolic *
              </label>
              <input
                type="number"
                required
                value={bpSys}
                onChange={(e) => setBpSys(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-700 rounded-lg text-xs font-mono font-bold"
                placeholder="118"
              />
              <span className="text-[10px] text-slate-500">mmHg (e.g. 120)</span>
            </div>

            {/* Diastolic BP */}
            <div className="p-2.5 bg-purple-50/50 dark:bg-purple-950/30 rounded-xl border border-purple-200 dark:border-purple-800 space-y-1">
              <label className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Heart className="w-3.5 h-3.5 text-purple-500" />
                BP Diastolic *
              </label>
              <input
                type="number"
                required
                value={bpDia}
                onChange={(e) => setBpDia(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 rounded-lg text-xs font-mono font-bold"
                placeholder="76"
              />
              <span className="text-[10px] text-slate-500">mmHg (e.g. 80)</span>
            </div>

            {/* Body Temperature (BT) */}
            <div className="p-2.5 bg-amber-50/50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800 space-y-1">
              <label className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                Body Temp (BT)
              </label>
              <input
                type="number"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg text-xs font-mono font-bold"
                placeholder="36.6"
              />
              <span className="text-[10px] text-slate-500">°C (Normal 36-37.5)</span>
            </div>

            {/* Pulse Rate */}
            <div className="p-2.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
              <label className="font-bold text-slate-700 dark:text-slate-300">Pulse / HR</label>
              <input
                type="number"
                value={pulse}
                onChange={(e) => setPulse(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono"
                placeholder="72"
              />
              <span className="text-[10px] text-slate-500">bpm</span>
            </div>

            {/* LMP Date */}
            <div className="p-2.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
              <label className="font-bold text-slate-700 dark:text-slate-300">Last Menstrual (LMP)</label>
              <input
                type="date"
                value={lmpDate}
                onChange={(e) => setLmpDate(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
              <span className="text-[10px] text-slate-500">First day of last period</span>
            </div>
          </div>

          {/* Pregnancy Screening & Verification */}
          <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Baby className="w-4 h-4 text-indigo-500 shrink-0" />
              <div>
                <span className="font-bold text-slate-800 dark:text-slate-200">Pregnancy Screening &amp; Exclusion</span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Ensure client is reasonably certain not pregnant before hormonal administration or IUD insertion.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pregnancyTestDone}
                  onChange={(e) => setPregnancyTestDone(e.target.checked)}
                  className="rounded text-teal-600"
                />
                <span className="font-bold">Urine hCG Test Done</span>
              </label>

              {pregnancyTestDone && (
                <select
                  value={pregnancyTestResult}
                  onChange={(e) => setPregnancyTestResult(e.target.value as 'Negative' | 'Positive' | 'Not Done')}
                  className="px-2.5 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-emerald-700 dark:text-emerald-300"
                >
                  <option value="Negative">Negative (Non-Pregnant)</option>
                  <option value="Positive">Positive (Pregnant)</option>
                  <option value="Not Done">Not Done</option>
                </select>
              )}
            </div>
          </div>
        </div>

        {/* SECTION 3: Contraceptive Method Selection & Regimen Assignment */}
        <div className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Syringe className="w-4 h-4 text-teal-600" />
              <span>Section 3: Target Contraceptive Method &amp; Regimen Assignment</span>
            </h3>
            <span className="px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 font-bold text-[11px] border border-teal-200 dark:border-teal-800">
              {selectedMethod.category} Method
            </span>
          </div>

          <div className="p-2.5 bg-teal-50/70 dark:bg-teal-950/40 rounded-lg border border-teal-100 dark:border-teal-900/40 text-[11px] text-teal-900 dark:text-teal-200">
            💡 <strong>Registration Mode:</strong> This form captures client identification, baseline vitals, and target contraceptive method. Issuing commodities (lot numbers, physical quantities, injections, implants, or dual-protection condoms) is done when you click <strong>Encounter</strong> on the client's file.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-slate-700 dark:text-slate-300">Selected Contraceptive Method (From Inventory) *</label>
              {availableMethods.length === 0 ? (
                <div className="space-y-1">
                  <select
                    disabled
                    value=""
                    className="w-full px-2.5 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-400 cursor-not-allowed"
                  >
                    <option value="">-- No Contraceptive items in Inventory --</option>
                  </select>
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1 font-medium bg-amber-50 dark:bg-amber-950/40 p-2 rounded-lg border border-amber-200 dark:border-amber-800">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
                    <span>No Contraceptive items found in Inventory. Please add items under Category: "Contraceptive" in the Inventory module.</span>
                  </p>
                </div>
              ) : (
                <>
                  <select
                    value={methodId}
                    onChange={(e) => handleMethodChange(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-900 dark:text-slate-100"
                  >
                    {availableMethods.map(m => {
                      const invItem = contraInventory.find(i => i.id === m.id);
                      const stock = invItem ? (invItem.dispensaryStock + invItem.bulkStock) : 0;
                      return (
                        <option key={m.id} value={m.id}>
                          [{m.category}] {m.name} - Stock: {stock} {m.defaultUnit}
                        </option>
                      );
                    })}
                  </select>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {selectedMethod.desc}
                  </p>
                </>
              )}
            </div>

            {/* LARC Action if applicable */}
            {selectedMethod.supportsRemoval && (
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">LARC Clinical Action</label>
                <select
                  value={larcAction}
                  onChange={(e) => setLarcAction(e.target.value as 'Provide / Insertion' | 'Removal (RV)')}
                  className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
                >
                  <option value="Provide / Insertion">Provide / Insertion (New/Renewal)</option>
                  <option value="Removal (RV)">Removal (RV) Procedure Only</option>
                </select>
              </div>
            )}
          </div>

          {/* Removal Adaptive Fields */}
          {isRemoval && (
            <div className="p-3 bg-amber-50/70 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 space-y-3">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200 font-bold">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Clinical LARC Removal Encounter Details</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300">Reason for Removal *</label>
                  <select
                    value={discontinuationReason}
                    onChange={(e) => setDiscontinuationReason(e.target.value)}
                    className="w-full mt-1 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg text-xs font-bold"
                  >
                    <option value="">-- Select Reason --</option>
                    {DISCONTINUATION_REASONS.map(r => (
                      <option key={r.code} value={r.label}>{r.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300">Previous Insertion Date / Facility</label>
                  <input
                    type="text"
                    value={insertionFacilityOrDate}
                    onChange={(e) => setInsertionFacilityOrDate(e.target.value)}
                    className="w-full mt-1 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg text-xs"
                    placeholder="e.g. Area 25 HC / March 2023"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300">Post-Removal Contraceptive Plan</label>
                  <input
                    type="text"
                    value={postRemovalPlan}
                    onChange={(e) => setPostRemovalPlan(e.target.value)}
                    className="w-full mt-1 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg text-xs"
                    placeholder="Switching to DMPA / Trying to conceive"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SECTION 4: Clinical Counseling Notes & Verification */}
        <div className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-xs uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-teal-600" />
              <span>Section 4: Clinical Counseling, Informed Choice &amp; Provider Notes</span>
            </h3>
            <span className="text-[11px] text-slate-400">MOH Clinical Record</span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] text-slate-500 font-bold">Quick Clinical Tags:</span>
              {[
                'Informed choice verified',
                'Explained side effects (bleeding changes)',
                'Taught self-injection procedure',
                'MEC blood pressure checked',
                'Dual protection advised'
              ].map((tag, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setCounselingNotes(prev => prev ? `${prev}. ${tag}` : tag);
                  }}
                  className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 hover:bg-teal-100 dark:hover:bg-teal-950 text-slate-700 dark:text-slate-300 hover:text-teal-800 dark:hover:text-teal-200 rounded text-[11px] transition-colors cursor-pointer"
                >
                  + {tag}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={counselingNotes}
              onChange={(e) => setCounselingNotes(e.target.value)}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              placeholder="Record counseling topics discussed, client preferences, medical eligibility criteria remarks, and follow-up guidance..."
            />
          </div>
        </div>

        {/* Form Action Bar */}
        <div className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-teal-600" />
            <span>
              Enrolling on <strong className="text-slate-800 dark:text-slate-200">{selectedMethod.name}</strong> • Baseline Weight: <strong className="text-teal-600">{weight} kg</strong>, BP: <strong className="text-teal-600">{bpSys}/{bpDia} mmHg</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold cursor-pointer"
            >
              Cancel &amp; Return to Register
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Save &amp; Enroll Client
            </button>
          </div>
        </div>

      </form>
    </div>
  );
}
