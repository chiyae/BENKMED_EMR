import React, { useState, useEffect, useMemo } from 'react';
import { ArtClient, Patient, InventoryItem } from '../types';
import {
  UserPlus,
  ArrowLeft,
  RotateCcw,
  CheckCircle2,
  ShieldCheck,
  Calendar,
  User,
  Phone,
  MapPin,
  Pill,
  Scale,
  FlaskConical,
  FileText,
  Heart,
  AlertCircle,
  Activity,
  Check,
  Search,
  Sparkles,
  Info
} from 'lucide-react';
import { ART_REGIMENS } from '../utils/artUtils';

interface ArtClientEnrollmentPageProps {
  patients: Patient[];
  artClients: ArtClient[];
  inventory?: InventoryItem[];
  onSave: (client: Omit<ArtClient, 'id'>) => void;
  onCancel: () => void;
}

export default function ArtClientEnrollmentPage({
  patients,
  artClients,
  inventory = [],
  onSave,
  onCancel
}: ArtClientEnrollmentPageProps) {
  // ── Patient Source & Master Search ────────────────────────────────────
  const [patientSource, setPatientSource] = useState<'existing' | 'new'>('existing');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [patientSearchQuery, setPatientSearchQuery] = useState('');

  // ── Header Meta & Identifiers ─────────────────────────────────────────
  const [artNumber, setArtNumber] = useState(`ART/${new Date().getFullYear()}/${String(artClients.length + 101).padStart(4, '0')}`);
  const [childHccNo, setChildHccNo] = useState('');
  const [enrollmentType, setEnrollmentType] = useState<'new_initiation' | 'transfer_in'>('new_initiation');
  const [transferInDate, setTransferInDate] = useState('');
  const [transferFromFacility, setTransferFromFacility] = useState('');
  const [artStartDate, setArtStartDate] = useState(new Date().toISOString().split('T')[0]);

  // ── Section 1: Demographics & Guardian ────────────────────────────────
  const [patientName, setPatientName] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Female');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [age, setAge] = useState('');
  const [ageAtArtStart, setAgeAtArtStart] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianRelation, setGuardianRelation] = useState('');
  const [agreesToFup, setAgreesToFup] = useState(true);

  // ── Section 2: Status at ART Initiation ───────────────────────────────
  const [hivRelatedDiseases, setHivRelatedDiseases] = useState('');
  const [whoStageInit, setWhoStageInit] = useState<'1' | '2' | '3' | '4' | 'P-WHO'>('1');
  const [tbStatusAtArtInit, setTbStatusAtArtInit] = useState<'never_over_2yrs' | 'last_2yrs' | 'current'>('never_over_2yrs');
  const [baselineHeightCm, setBaselineHeightCm] = useState('');
  const [baselineWeight, setBaselineWeight] = useState('');
  const [kaposisSarcoma, setKaposisSarcoma] = useState<'N' | 'Y'>('N');
  const [pregnantOrBreastfeedingInit, setPregnantOrBreastfeedingInit] = useState<'N' | 'Preg' | 'Bf'>('N');

  // ── Section 3: Confirmatory HIV Test & Education ───────────────────────
  const [confirmatoryFacility, setConfirmatoryFacility] = useState('');
  const [confirmatoryLinkId, setConfirmatoryLinkId] = useState('');
  const [confirmatoryTestDate, setConfirmatoryTestDate] = useState('');
  const [confirmatoryTestType, setConfirmatoryTestType] = useState<'Rapid' | 'PCR'>('Rapid');
  const [artEducationDone, setArtEducationDone] = useState(false);
  const [artEducationDate, setArtEducationDate] = useState('');

  // ── Section 4: Treatment History ──────────────────────────────────────
  const [otherArvsName, setOtherArvsName] = useState('');
  const [otherArvsStartDate, setOtherArvsStartDate] = useState('');
  const [artReg1, setArtReg1] = useState('');
  const [artReg1StartDate, setArtReg1StartDate] = useState('');
  const [artReg2, setArtReg2] = useState('');
  const [artReg2StartDate, setArtReg2StartDate] = useState('');
  const [tbRegimenHistory, setTbRegimenHistory] = useState('');
  const [tbRegimenStartDate, setTbRegimenStartDate] = useState('');

  // ── Section 5: Baseline Labs ───────────────────────────────────────────
  const [baselineCd4, setBaselineCd4] = useState('');
  const [baselineCd4Date, setBaselineCd4Date] = useState('');
  const [baselineTbXpert, setBaselineTbXpert] = useState('');
  const [baselineTbXpertDate, setBaselineTbXpertDate] = useState('');
  const [baselineUrineLam, setBaselineUrineLam] = useState('');
  const [baselineUrineLamDate, setBaselineUrineLamDate] = useState('');
  const [baselineCrAg, setBaselineCrAg] = useState('');
  const [baselineCrAgDate, setBaselineCrAgDate] = useState('');

  // ── Section 6: Assigned Regimen ────────────────────────────────────────
  const arvInventory = useMemo(() => {
    return inventory.filter(item => item.category === 'Antiretroviral');
  }, [inventory]);

  const [selectedRegimenCode, setSelectedRegimenCode] = useState(() => {
    const arvs = inventory.filter(item => item.category === 'Antiretroviral');
    return arvs.length > 0 ? (arvs[0].code || arvs[0].id) : '';
  });

  useEffect(() => {
    if (arvInventory.length > 0 && (!selectedRegimenCode || !arvInventory.some(i => i.id === selectedRegimenCode || i.code === selectedRegimenCode))) {
      setSelectedRegimenCode(arvInventory[0].code || arvInventory[0].id);
    }
  }, [arvInventory, selectedRegimenCode]);

  const [notes, setNotes] = useState('');

  // Filter existing patients for search - only search when user types (min 1 char)
  const filteredPatients = useMemo(() => {
    const q = patientSearchQuery.trim().toLowerCase();
    if (!q) return [];
    return patients.filter(p =>
      p.name.toLowerCase().includes(q) ||
      (p.nationalId && p.nationalId.toLowerCase().includes(q)) ||
      (p.phone && p.phone.includes(q))
    ).slice(0, 15);
  }, [patients, patientSearchQuery]);

  // Selected patient object
  const selectedPatient = useMemo(() => {
    return patients.find(p => p.id === selectedPatientId) || null;
  }, [patients, selectedPatientId]);

  // Handle selecting an existing patient
  const handleSelectPatient = (pat: Patient) => {
    setSelectedPatientId(pat.id);
    setPatientSearchQuery('');
    setPatientName(pat.name);
    setGender(pat.gender === 'Female' ? 'Female' : 'Male');
    setAge(String(pat.age));
    setPhone(pat.phone || '');
    setAddress(pat.address || '');
    if (pat.dob) setDateOfBirth(pat.dob);
    if (pat.nextOfKinName) setGuardianName(pat.nextOfKinName);
    if (pat.nextOfKinPhone) setGuardianPhone(pat.nextOfKinPhone);
  };

  // Clear selected patient
  const handleClearPatient = () => {
    setSelectedPatientId('');
    setPatientName('');
    setDateOfBirth('');
    setAge('');
    setAgeAtArtStart('');
    setPhone('');
    setAddress('');
    setGuardianName('');
    setGuardianPhone('');
    setGuardianRelation('');
  };

  // Auto-calculate age from DOB
  useEffect(() => {
    if (dateOfBirth) {
      const birth = new Date(dateOfBirth);
      const today = new Date();
      let calc = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) calc--;
      if (calc >= 0) setAge(String(calc));
    }
  }, [dateOfBirth]);

  // Auto-calculate age at ART initiation
  useEffect(() => {
    if (dateOfBirth && artStartDate) {
      const birth = new Date(dateOfBirth);
      const start = new Date(artStartDate);
      let calc = start.getFullYear() - birth.getFullYear();
      const m = start.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && start.getDate() < birth.getDate())) calc--;
      if (calc >= 0) setAgeAtArtStart(String(calc));
    }
  }, [dateOfBirth, artStartDate]);

  // BMI Calculation helper
  const bmiInfo = useMemo(() => {
    const w = parseFloat(baselineWeight);
    const h = parseFloat(baselineHeightCm);
    if (!w || !h || h <= 0) return null;
    const heightM = h / 100;
    const bmi = w / (heightM * heightM);
    let category = 'Normal';
    let badgeColor = 'text-emerald-700 bg-emerald-100 dark:bg-emerald-950/70 border-emerald-300';
    if (bmi < 18.5) {
      category = 'Underweight (Nutritional Support Needed)';
      badgeColor = 'text-amber-700 bg-amber-100 dark:bg-amber-950/70 border-amber-300';
    } else if (bmi >= 25 && bmi < 30) {
      category = 'Overweight';
      badgeColor = 'text-blue-700 bg-blue-100 dark:bg-blue-950/70 border-blue-300';
    } else if (bmi >= 30) {
      category = 'Obese';
      badgeColor = 'text-rose-700 bg-rose-100 dark:bg-rose-950/70 border-rose-300';
    }
    return { val: bmi.toFixed(1), category, badgeColor };
  }, [baselineWeight, baselineHeightCm]);

  // Reset all fields
  const handleReset = () => {
    setPatientSource('existing');
    setSelectedPatientId('');
    setPatientSearchQuery('');
    setArtNumber(`ART/${new Date().getFullYear()}/${String(artClients.length + 101).padStart(4, '0')}`);
    setChildHccNo('');
    setEnrollmentType('new_initiation');
    setTransferInDate('');
    setTransferFromFacility('');
    setArtStartDate(new Date().toISOString().split('T')[0]);
    setPatientName('');
    setGender('Female');
    setDateOfBirth('');
    setAge('');
    setAgeAtArtStart('');
    setPhone('');
    setAddress('');
    setGuardianName('');
    setGuardianPhone('');
    setGuardianRelation('');
    setAgreesToFup(true);
    setHivRelatedDiseases('');
    setWhoStageInit('1');
    setTbStatusAtArtInit('never_over_2yrs');
    setBaselineHeightCm('');
    setBaselineWeight('');
    setKaposisSarcoma('N');
    setPregnantOrBreastfeedingInit('N');
    setConfirmatoryFacility('');
    setConfirmatoryLinkId('');
    setConfirmatoryTestDate('');
    setConfirmatoryTestType('Rapid');
    setArtEducationDone(false);
    setArtEducationDate('');
    setOtherArvsName('');
    setOtherArvsStartDate('');
    setArtReg1('');
    setArtReg1StartDate('');
    setArtReg2('');
    setArtReg2StartDate('');
    setTbRegimenHistory('');
    setTbRegimenStartDate('');
    setBaselineCd4('');
    setBaselineCd4Date('');
    setBaselineTbXpert('');
    setBaselineTbXpertDate('');
    setBaselineUrineLam('');
    setBaselineUrineLamDate('');
    setBaselineCrAg('');
    setBaselineCrAgDate('');
    setSelectedRegimenCode('15A');
    setNotes('');
  };

  // Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim()) {
      alert('Please provide the patient full name.');
      return;
    }
    if (!artNumber.trim()) {
      alert('Please provide the ART Registration number.');
      return;
    }

    if (arvInventory.length === 0) {
      alert('Cannot register client: No Antiretroviral medicines found in Inventory. Please add ARV items to the Inventory module first.');
      return;
    }

    const chosenItem = arvInventory.find(r => r.code === selectedRegimenCode || r.id === selectedRegimenCode) || arvInventory[0];
    const isPaed = chosenItem.dosageForm?.toLowerCase().includes('paed') || chosenItem.name.toLowerCase().includes('ped');
    const isPrevention = chosenItem.name.toLowerCase().includes('prep') || chosenItem.name.toLowerCase().includes('pep');
    const inferredLine = isPaed ? 'Paediatric' : isPrevention ? 'Prevention' : 'Adult';

    const newClient: Omit<ArtClient, 'id'> = {
      patientId: selectedPatientId || `P-${Date.now().toString().slice(-4)}`,
      artNumber: artNumber.trim(),
      patientName: patientName.trim(),
      dateOfBirth: dateOfBirth || undefined,
      age: parseInt(age, 10) || 30,
      gender,
      phone: phone.trim() || 'N/A',
      address: address.trim() || undefined,
      artStartDate,
      enrolledDate: artStartDate,
      ageAtArtStart: parseInt(ageAtArtStart, 10) || undefined,
      enrollmentType,
      transferInDate: enrollmentType === 'transfer_in' ? transferInDate : undefined,
      transferFromFacility: enrollmentType === 'transfer_in' ? transferFromFacility : undefined,
      childHccNo: childHccNo.trim() || undefined,
      agreesToFup,

      // Guardian / Next of Kin
      guardianName: guardianName.trim() || undefined,
      guardianPhone: guardianPhone.trim() || undefined,
      guardianRelation: guardianRelation.trim() || undefined,
      nextOfKinName: guardianName.trim() || undefined,
      nextOfKinPhone: guardianPhone.trim() || undefined,
      nextOfKinRelationship: guardianRelation.trim() || undefined,

      // Status at ART Initiation
      hivRelatedDiseases: hivRelatedDiseases.trim() || undefined,
      whoStageInit,
      whoStage: `WHO Stage ${whoStageInit}`,
      tbStatusAtArtInit,
      tbInLast2Years: tbStatusAtArtInit === 'last_2yrs',
      baselineHeightCm: parseFloat(baselineHeightCm) || undefined,
      latestWeightKg: parseFloat(baselineWeight) || undefined,
      kaposisSarcoma: kaposisSarcoma === 'Y',
      pregnantOrBreastfeedingInit,
      pregnantOrBreastfeeding: gender === 'Female'
        ? (pregnantOrBreastfeedingInit === 'Preg' ? 'pregnant' : pregnantOrBreastfeedingInit === 'Bf' ? 'breastfeeding' : 'no')
        : 'not_applicable',

      // Confirmatory HIV Test
      confirmatoryFacility: confirmatoryFacility.trim() || undefined,
      confirmatoryLinkId: confirmatoryLinkId.trim() || undefined,
      confirmatoryTestDate: confirmatoryTestDate || undefined,
      confirmatoryTestType,
      artEducationDone,
      artEducationDate: artEducationDone ? artEducationDate : undefined,

      // Treatment History
      otherArvsName: otherArvsName.trim() || undefined,
      otherArvsStartDate: otherArvsStartDate || undefined,
      artReg1: artReg1.trim() || undefined,
      artReg1StartDate: artReg1StartDate || undefined,
      artReg2: artReg2.trim() || undefined,
      artReg2StartDate: artReg2StartDate || undefined,
      tbRegimenHistory: tbRegimenHistory.trim() || undefined,
      tbRegimenStartDate: tbRegimenStartDate || undefined,

      // Baseline Labs
      baselineCd4: baselineCd4.trim() || undefined,
      baselineCd4Date: baselineCd4Date || undefined,
      baselineTbXpert: baselineTbXpert.trim() || undefined,
      baselineTbXpertDate: baselineTbXpertDate || undefined,
      baselineUrineLam: baselineUrineLam.trim() || undefined,
      baselineUrineLamDate: baselineUrineLamDate || undefined,
      baselineCrAg: baselineCrAg.trim() || undefined,
      baselineCrAgDate: baselineCrAgDate || undefined,

      // Assigned Regimen (Registration only - no medicine issued yet)
      currentRegimen: chosenItem.name,
      regimenCode: chosenItem.code || chosenItem.id,
      regimenLine: inferredLine as any,
      latestPillsRemaining: 0,
      latestMissedDoses: 0,
      latestTabletsSupplied: 0,
      nextAppointmentDate: 'Pending Refill',
      lastRefillDate: undefined,
      monthsOfRefill: 0,
      adherenceRate: 100,
      adherenceStatus: 'good',
      tbScreeningStatus: tbStatusAtArtInit === 'current' ? 'on_tb_treatment' : 'not_suspected',
      status: 'active',
      notes: notes.trim() || undefined,
    };

    onSave(newClient);
  };

  return (
    <div className="space-y-4 max-w-6xl mx-auto animate-in fade-in duration-150 pb-12">
      {/* ── Top Header / Navigation ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs sticky top-0 z-20 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition-colors cursor-pointer"
            title="Return to ART Cohort"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-[#8D4BD5] dark:text-purple-300 text-xs font-bold font-mono border border-purple-200 dark:border-purple-800">
                MOH ART-CARD-V9 (YELLOW CARD)
              </span>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Adult ARV Formulations — Client Registration
              </h2>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Form
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#8D4BD5] hover:bg-purple-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer active:scale-98"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Enroll Patient in ART</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* ── Top Meta Bar: ART Number, HCC No, & Transfer In Status ── */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-purple-200 dark:border-purple-900/60 shadow-xs">
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-100 dark:border-slate-700">
            <ShieldCheck className="w-4 h-4 text-[#8D4BD5]" />
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              National Registration Identifiers & Transfer Status
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-purple-900 dark:text-purple-300 uppercase tracking-wider mb-1">
                ART Reg. No. <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={artNumber}
                onChange={e => setArtNumber(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono font-bold text-[#8D4BD5] bg-purple-50/50 dark:bg-purple-950/30 border border-purple-300 dark:border-purple-700 rounded-lg focus:outline-purple-500"
                placeholder="ART/2026/0101"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Child HCC No. (if exposed/paediatric)
              </label>
              <input
                type="text"
                value={childHccNo}
                onChange={e => setChildHccNo(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                placeholder="e.g. HCC-2024-089"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Registration Type
              </label>
              <select
                value={enrollmentType}
                onChange={e => setEnrollmentType(e.target.value as any)}
                className="w-full px-3 py-2 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-purple-500"
              >
                <option value="new_initiation">New Initiation (Fresh Enrollment)</option>
                <option value="transfer_in">Transfer In (From another facility)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                ART Start Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={artStartDate}
                onChange={e => setArtStartDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-purple-500"
              />
            </div>

            {enrollmentType === 'transfer_in' && (
              <>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider mb-1">
                    Transferred From Facility *
                  </label>
                  <input
                    type="text"
                    required
                    value={transferFromFacility}
                    onChange={e => setTransferFromFacility(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-amber-50/40 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-700 rounded-lg"
                    placeholder="e.g. Bwaila Hospital ART Clinic, Lilongwe"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider mb-1">
                    Transfer-In Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={transferInDate}
                    onChange={e => setTransferInDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-amber-50/40 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-700 rounded-lg"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── SECTION 1: Patient / Guardian Details ── */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-[#8D4BD5]" />
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                1. Patient / Guardian Details
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {(['existing', 'new'] as const).map(source => (
                <button
                  key={source}
                  type="button"
                  onClick={() => {
                    setPatientSource(source);
                    if (source === 'new') {
                      setSelectedPatientId('');
                      setPatientName('');
                      setPhone('');
                      setAddress('');
                    }
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    patientSource === source
                      ? 'bg-purple-100 dark:bg-purple-950 text-[#8D4BD5] border-purple-300 dark:border-purple-700'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {source === 'existing' ? 'Select Existing Patient' : 'Enter New Patient'}
                </button>
              ))}
            </div>
          </div>

          {/* Compact Section 1 Grid */}
          <div className="space-y-2.5">
            {/* ROW 1: Search / Select + Name + Sex + DOB + Age at Art Init + Current Age */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              {/* Patient Search & Picker (Cols: 3) */}
              <div className="sm:col-span-3">
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    {patientSource === 'existing' ? 'Search Registered Patient' : 'Manual Entry'}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const next = patientSource === 'existing' ? 'new' : 'existing';
                      setPatientSource(next);
                      if (next === 'new') {
                        setSelectedPatientId('');
                        setPatientName('');
                        setPhone('');
                        setAddress('');
                      }
                    }}
                    className="text-[9px] font-bold text-[#8D4BD5] hover:underline"
                  >
                    {patientSource === 'existing' ? 'Switch to New' : 'Switch to Search'}
                  </button>
                </div>

                {patientSource === 'existing' ? (
                  selectedPatient ? (
                    <div className="flex items-center justify-between px-2.5 py-1.5 bg-purple-50 dark:bg-purple-950/40 border border-purple-300 dark:border-purple-700 rounded-lg text-xs">
                      <div className="truncate font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span className="truncate">{selectedPatient.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleClearPatient}
                        className="text-[10px] text-rose-600 font-bold hover:underline shrink-0 ml-1 cursor-pointer"
                        title="Search another patient"
                      >
                        Change
                      </button>
                    </div>
                  ) : (
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                      <input
                        type="text"
                        value={patientSearchQuery}
                        onChange={e => setPatientSearchQuery(e.target.value)}
                        placeholder="Search name/phone/ID..."
                        className="w-full pl-7 pr-6 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-purple-500 font-medium"
                      />
                      {patientSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setPatientSearchQuery('')}
                          className="absolute right-2 top-1.5 text-xs text-slate-400 hover:text-slate-600"
                        >
                          ✕
                        </button>
                      )}

                      {/* Dropdown Suggestions */}
                      {patientSearchQuery.trim().length > 0 && (
                        <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl divide-y divide-slate-100 dark:divide-slate-700 max-h-48 overflow-y-auto">
                          {filteredPatients.length === 0 ? (
                            <div className="p-2.5 text-[11px] text-slate-400 text-center">
                              No match found
                            </div>
                          ) : (
                            filteredPatients.map(p => (
                              <div
                                key={p.id}
                                onClick={() => handleSelectPatient(p)}
                                className="p-2 hover:bg-purple-50/70 dark:hover:bg-purple-950/40 cursor-pointer flex items-center justify-between text-xs"
                              >
                                <div className="truncate">
                                  <div className="font-bold text-slate-800 dark:text-slate-200 truncate">{p.name}</div>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    {p.gender}, {p.age}y • {p.phone || 'No phone'}
                                  </div>
                                </div>
                                <span className="text-[9px] text-[#8D4BD5] font-bold px-1.5 py-0.5 bg-purple-50 dark:bg-purple-950 rounded border border-purple-200 shrink-0">
                                  Select
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  )
                ) : (
                  <span className="text-[10px] text-slate-400 italic block py-1.5">Direct Registration Mode</span>
                )}
              </div>

              {/* Patient Full Name (Cols: 3) */}
              <div className="sm:col-span-3">
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Patient Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={e => setPatientName(e.target.value)}
                  placeholder="e.g. Grace Banda"
                  className="w-full px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-purple-500"
                />
              </div>

              {/* Sex (Cols: 1) */}
              <div className="sm:col-span-1">
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Sex *
                </label>
                <select
                  value={gender}
                  onChange={e => setGender(e.target.value as any)}
                  className="w-full px-2 py-1.5 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-purple-500"
                >
                  <option value="Female">F</option>
                  <option value="Male">M</option>
                  <option value="Other">O</option>
                </select>
              </div>

              {/* Date of Birth (Cols: 2) */}
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={e => setDateOfBirth(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-purple-500"
                />
              </div>

              {/* Age at ART Initiation (Cols: 1) */}
              <div className="sm:col-span-1">
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1" title="Age when patient started ART">
                  Start Age
                </label>
                <input
                  type="number"
                  value={ageAtArtStart}
                  onChange={e => setAgeAtArtStart(e.target.value)}
                  placeholder="28"
                  className="w-full px-1.5 py-1.5 text-xs font-mono font-bold text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              {/* Current Age (Cols: 2) */}
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Current Age (yrs) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={age}
                  onChange={e => setAge(e.target.value)}
                  placeholder="30"
                  className="w-full px-2 py-1.5 text-xs font-mono font-bold text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>

            {/* ROW 2: Phone Number + Physical Address + Guardian Information + FUP Checkbox */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end pt-1 border-t border-slate-100 dark:border-slate-700/60">
              {/* Phone (Cols: 2) */}
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="099... / 088..."
                  className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              {/* Physical Address (Cols: 3) */}
              <div className="sm:col-span-3">
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Physical Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="Village / TA / District"
                  className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              {/* Guardian Name (Cols: 2) */}
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Guardian Name
                </label>
                <input
                  type="text"
                  value={guardianName}
                  onChange={e => setGuardianName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              {/* Guardian Phone (Cols: 2) */}
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Guardian Phone
                </label>
                <input
                  type="tel"
                  value={guardianPhone}
                  onChange={e => setGuardianPhone(e.target.value)}
                  placeholder="0888..."
                  className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              {/* Guardian Relation (Cols: 2) */}
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Relation
                </label>
                <select
                  value={guardianRelation}
                  onChange={e => setGuardianRelation(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="">-- Relation --</option>
                  <option value="Spouse">Spouse / Partner</option>
                  <option value="Parent">Parent</option>
                  <option value="Child">Child</option>
                  <option value="Sibling">Sibling</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Agrees to FUP (Cols: 1) */}
              <div className="sm:col-span-1 flex items-center justify-center pb-2">
                <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-slate-700 dark:text-slate-300 font-bold" title="Patient / Guardian agrees to follow-up (FUP)">
                  <input
                    type="checkbox"
                    checked={agreesToFup}
                    onChange={e => setAgreesToFup(e.target.checked)}
                    className="rounded text-purple-600 w-3.5 h-3.5"
                  />
                  <span>FUP</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* ── SECTION 2: Status at ART Initiation ── */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-700">
            <Heart className="w-4 h-4 text-rose-500" />
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              2. Status at ART Initiation
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                HIV-Related Diseases / OI at Initiation
              </label>
              <input
                type="text"
                value={hivRelatedDiseases}
                onChange={e => setHivRelatedDiseases(e.target.value)}
                placeholder="e.g. PCP, Oesophageal candidiasis, Cryptococcal meningitis..."
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                WHO Clinical Stage <span className="text-rose-500">*</span>
              </label>
              <select
                value={whoStageInit}
                onChange={e => setWhoStageInit(e.target.value as any)}
                className="w-full px-3 py-2 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-purple-500"
              >
                <option value="1">WHO Clinical Stage 1 (Asymptomatic)</option>
                <option value="2">WHO Clinical Stage 2 (Mild)</option>
                <option value="3">WHO Clinical Stage 3 (Advanced)</option>
                <option value="4">WHO Clinical Stage 4 (Severe / AIDS)</option>
                <option value="P-WHO">P-WHO (Paediatric Staging)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                TB Status at ART Init. <span className="text-rose-500">*</span>
              </label>
              <select
                value={tbStatusAtArtInit}
                onChange={e => setTbStatusAtArtInit(e.target.value as any)}
                className="w-full px-3 py-2 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-purple-500"
              >
                <option value="never_over_2yrs">Never / &gt; 2 years</option>
                <option value="last_2yrs">Last 2 Years</option>
                <option value="current">Current (Active TB Treatment)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Baseline Height (cm)
              </label>
              <input
                type="number"
                step="0.5"
                value={baselineHeightCm}
                onChange={e => setBaselineHeightCm(e.target.value)}
                placeholder="165"
                className="w-full px-3 py-2 text-xs font-mono text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Baseline Weight (kg) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={baselineWeight}
                onChange={e => setBaselineWeight(e.target.value)}
                placeholder="65.0"
                className="w-full px-3 py-2 text-xs font-mono font-bold text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-purple-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                KS (Kaposi's Sarcoma)
              </label>
              <div className="flex gap-2">
                {(['N', 'Y'] as const).map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setKaposisSarcoma(v)}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      kaposisSarcoma === v
                        ? v === 'Y'
                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border-rose-400'
                          : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-400'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {v === 'Y' ? 'Yes (KS+)' : 'No (KS-)'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Preg. / Breastfeeding (Preg/BF)
              </label>
              {gender === 'Female' ? (
                <div className="flex gap-1.5">
                  {([
                    ['N', 'No BF'],
                    ['Preg', 'Pregnant'],
                    ['Bf', 'Breastfeeding']
                  ] as const).map(([code, lbl]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setPregnantOrBreastfeedingInit(code)}
                      className={`flex-1 py-2 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                        pregnantOrBreastfeedingInit === code
                          ? 'bg-pink-100 dark:bg-pink-950/60 text-pink-800 dark:text-pink-200 border-pink-400'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="py-2 text-xs font-mono text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-900 rounded-lg text-center border border-slate-200 dark:border-slate-700">
                  N/A (Male)
                </div>
              )}
            </div>
          </div>

          {bmiInfo && (
            <div className={`p-2.5 rounded-lg border text-xs font-mono flex items-center justify-between ${bmiInfo.badgeColor}`}>
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4" />
                <span>Calculated Baseline BMI: <strong>{bmiInfo.val} kg/m²</strong></span>
              </div>
              <span className="font-bold">{bmiInfo.category}</span>
            </div>
          )}
        </div>

        {/* ── SECTION 3: Confirmatory HIV Test & ART Education ── */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-700">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              3. Confirmatory HIV Test & ART Education
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Testing Facility
              </label>
              <input
                type="text"
                value={confirmatoryFacility}
                onChange={e => setConfirmatoryFacility(e.target.value)}
                placeholder="e.g. Bwaila District Hospital HTS"
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Link-ID
              </label>
              <input
                type="text"
                value={confirmatoryLinkId}
                onChange={e => setConfirmatoryLinkId(e.target.value)}
                placeholder="e.g. LNK-2026-90"
                className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Confirmatory Test Date
              </label>
              <input
                type="date"
                value={confirmatoryTestDate}
                onChange={e => setConfirmatoryTestDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Test Modality
              </label>
              <div className="flex gap-2">
                {(['Rapid', 'PCR'] as const).map(modality => (
                  <button
                    key={modality}
                    type="button"
                    onClick={() => setConfirmatoryTestType(modality)}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      confirmatoryTestType === modality
                        ? 'bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 border-teal-400'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {modality}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                ART Education Done
              </label>
              <div className="flex gap-2">
                {[true, false].map(val => (
                  <button
                    key={String(val)}
                    type="button"
                    onClick={() => setArtEducationDone(val)}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      artEducationDone === val
                        ? 'bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 border-teal-400'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {val ? 'Yes' : 'No'}
                  </button>
                ))}
              </div>
            </div>

            {artEducationDone && (
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  ART Education Completion Date
                </label>
                <input
                  type="date"
                  value={artEducationDate}
                  onChange={e => setArtEducationDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            )}
          </div>
        </div>

        {/* ── SECTION 4: Treatment History ── */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-700">
            <FileText className="w-4 h-4 text-amber-600" />
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              4. Treatment History (Previous ARVs & TB Regimens)
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 uppercase">
                Other ARVs Exposure
              </span>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[10px] text-slate-500 uppercase">Drug / Regimen Name</label>
                  <input
                    type="text"
                    value={otherArvsName}
                    onChange={e => setOtherArvsName(e.target.value)}
                    placeholder="e.g. Nevirapine (NVP)"
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase">Start Date</label>
                  <input
                    type="date"
                    value={otherArvsStartDate}
                    onChange={e => setOtherArvsStartDate(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 uppercase">
                ART Regimen 1 (Previous)
              </span>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[10px] text-slate-500 uppercase">Regimen Description</label>
                  <input
                    type="text"
                    value={artReg1}
                    onChange={e => setArtReg1(e.target.value)}
                    placeholder="e.g. TDF + 3TC + EFV (15A)"
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase">Start Date</label>
                  <input
                    type="date"
                    value={artReg1StartDate}
                    onChange={e => setArtReg1StartDate(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 uppercase">
                ART Regimen 2 (Previous)
              </span>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[10px] text-slate-500 uppercase">Regimen Description</label>
                  <input
                    type="text"
                    value={artReg2}
                    onChange={e => setArtReg2(e.target.value)}
                    placeholder="e.g. AZT + 3TC + LPV/r (5A)"
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase">Start Date</label>
                  <input
                    type="date"
                    value={artReg2StartDate}
                    onChange={e => setArtReg2StartDate(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 uppercase">
                TB Regimen (Previous or Concurrent)
              </span>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[10px] text-slate-500 uppercase">TB Treatment Regimen</label>
                  <input
                    type="text"
                    value={tbRegimenHistory}
                    onChange={e => setTbRegimenHistory(e.target.value)}
                    placeholder="e.g. 2RHZE / 4RH"
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase">Start Date</label>
                  <input
                    type="date"
                    value={tbRegimenStartDate}
                    onChange={e => setTbRegimenStartDate(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── SECTION 5: Baseline Lab Results at ART Initiation ── */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-700">
            <FlaskConical className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              5. Baseline Lab Results (ART Initiation)
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {/* CD4 */}
            <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 uppercase block">
                Baseline CD4
              </span>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase">CD4 Count (cells/µL)</label>
                <input
                  type="text"
                  value={baselineCd4}
                  onChange={e => setBaselineCd4(e.target.value)}
                  placeholder="e.g. 350"
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase">Date Sample Taken</label>
                <input
                  type="date"
                  value={baselineCd4Date}
                  onChange={e => setBaselineCd4Date(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                />
              </div>
            </div>

            {/* TB Xpert */}
            <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 uppercase block">
                TB GeneXpert (MTB/RIF)
              </span>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase">Result</label>
                <input
                  type="text"
                  value={baselineTbXpert}
                  onChange={e => setBaselineTbXpert(e.target.value)}
                  placeholder="e.g. MTB Not Detected"
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase">Test Date</label>
                <input
                  type="date"
                  value={baselineTbXpertDate}
                  onChange={e => setBaselineTbXpertDate(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                />
              </div>
            </div>

            {/* Urine LAM */}
            <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 uppercase block">
                Urine LAM (LF-LAM)
              </span>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase">Result</label>
                <input
                  type="text"
                  value={baselineUrineLam}
                  onChange={e => setBaselineUrineLam(e.target.value)}
                  placeholder="e.g. Negative"
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase">Test Date</label>
                <input
                  type="date"
                  value={baselineUrineLamDate}
                  onChange={e => setBaselineUrineLamDate(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                />
              </div>
            </div>

            {/* CrAg */}
            <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 uppercase block">
                Serum / CSF CrAg
              </span>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase">Result</label>
                <input
                  type="text"
                  value={baselineCrAg}
                  onChange={e => setBaselineCrAg(e.target.value)}
                  placeholder="e.g. Negative"
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase">Test Date</label>
                <input
                  type="date"
                  value={baselineCrAgDate}
                  onChange={e => setBaselineCrAgDate(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── SECTION 6: Assigned ART Regimen (Registration Only) ── */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <Pill className="w-4 h-4 text-emerald-600" />
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                6. Assigned ART Regimen & Registration Notes
              </h3>
            </div>
            <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-200 text-xs font-bold font-mono">
              Registration Only (No Dispensing)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Assigned ART Regimen (From Inventory) <span className="text-rose-500">*</span>
              </label>
              {arvInventory.length === 0 ? (
                <div className="space-y-1.5">
                  <select
                    disabled
                    value=""
                    className="w-full px-3 py-2 text-xs font-bold bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-400 cursor-not-allowed"
                  >
                    <option value="">-- No Antiretroviral medicines in Inventory --</option>
                  </select>
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1 font-medium bg-amber-50 dark:bg-amber-950/40 p-2 rounded-lg border border-amber-200 dark:border-amber-800">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
                    <span>No Antiretroviral medicines found in inventory. Please add ARVs under Category: "Antiretroviral" in the Inventory module.</span>
                  </p>
                </div>
              ) : (
                <select
                  value={selectedRegimenCode}
                  onChange={e => setSelectedRegimenCode(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-purple-500 text-slate-900 dark:text-slate-100"
                >
                  {arvInventory.map(item => (
                    <option key={item.id} value={item.code || item.id}>
                      {item.code ? `[${item.code}] ` : ''}{item.name} {item.genericName ? `(${item.genericName})` : ''} - Stock: {item.dispensaryStock + item.bulkStock} {item.dispensingUnit || item.unit || 'units'}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Registration / Clinical Provider Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Remarks on client baseline, counseling, or transfer-in details..."
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-purple-500 resize-none"
              />
            </div>
          </div>
        </div>

        {/* ── Bottom Submit Bar ── */}
        <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg transition-colors cursor-pointer"
          >
            Cancel & Return to Cohort
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg transition-colors cursor-pointer"
            >
              Reset All
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#8D4BD5] hover:bg-purple-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer active:scale-98"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Enroll Patient in ART Register</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
