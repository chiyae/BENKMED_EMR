import React, { useEffect, useMemo, useState } from 'react';
import { ArtClient, InventoryItem, Patient } from '../types';
import { ArrowLeft, Search } from 'lucide-react';

interface ArtClientEnrollmentPageProps {
  patients: Patient[];
  artClients: ArtClient[];
  inventory?: InventoryItem[];
  onSave: (client: Omit<ArtClient, 'id'>) => void;
  onCancel: () => void;
}

type ValidationErrors = Partial<
  Record<
    | 'artNumber'
    | 'artStartDate'
    | 'transferFromFacility'
    | 'transferInDate'
    | 'patientName'
    | 'gender'
    | 'age'
    | 'whoStageInit'
    | 'tbStatusAtArtInit'
    | 'baselineWeight'
    | 'selectedRegimenCode',
    string
  >
>;

export default function ArtClientEnrollmentPage({
  patients,
  artClients,
  inventory = [],
  onSave,
  onCancel
}: ArtClientEnrollmentPageProps) {
  const defaultArtNo = useMemo(
    () => `ART/${new Date().getFullYear()}/${String(artClients.length + 101).padStart(4, '0')}`,
    [artClients.length]
  );
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Patient Source & Search
  const [patientSource, setPatientSource] = useState<'existing' | 'new'>('new');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [patientSearchQuery, setPatientSearchQuery] = useState('');

  // Section A: Identifiers & Transfer Status
  const [artNumber, setArtNumber] = useState(defaultArtNo);
  const [childHccNo, setChildHccNo] = useState('');
  const [showManualHcc, setShowManualHcc] = useState(false);
  const [enrollmentType, setEnrollmentType] = useState<'new_initiation' | 'transfer_in' | 're_initiation'>(
    'new_initiation'
  );
  const [transferInDate, setTransferInDate] = useState('');
  const [transferFromFacility, setTransferFromFacility] = useState('');
  const [artStartDate, setArtStartDate] = useState(todayIso);

  // Section B: Patient & Guardian Details
  const [patientName, setPatientName] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other' | ''>('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [age, setAge] = useState('');
  const [ageAtArtStart, setAgeAtArtStart] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianRelation, setGuardianRelation] = useState('');
  const [agreesToFup, setAgreesToFup] = useState(true);

  // Section C: Status at ART Initiation
  const [hivRelatedDiseases, setHivRelatedDiseases] = useState('');
  const [whoStageInit, setWhoStageInit] = useState<'1' | '2' | '3' | '4' | 'P-WHO' | ''>('');
  const [tbStatusAtArtInit, setTbStatusAtArtInit] = useState<'never_over_2yrs' | 'last_2yrs' | 'current' | ''>('');
  const [baselineHeightCm, setBaselineHeightCm] = useState('');
  const [baselineWeight, setBaselineWeight] = useState('');
  const [kaposisSarcoma, setKaposisSarcoma] = useState<'N' | 'Y'>('N');
  const [pregnantOrBreastfeedingInit, setPregnantOrBreastfeedingInit] = useState<'N' | 'Preg' | 'Bf'>('N');

  // Section D: Confirmatory HIV Test & ART Education
  const [confirmatoryFacility, setConfirmatoryFacility] = useState('');
  const [confirmatoryLinkId, setConfirmatoryLinkId] = useState('');
  const [confirmatoryTestDate, setConfirmatoryTestDate] = useState('');
  const [confirmatoryTestType, setConfirmatoryTestType] = useState<'Rapid' | 'PCR'>('Rapid');
  const [artEducationDone, setArtEducationDone] = useState(false);
  const [artEducationDate, setArtEducationDate] = useState('');

  // Section E: Collapsible Treatment History (default collapsed)
  const [openTreatmentHistory, setOpenTreatmentHistory] = useState(false);
  const [otherArvsName, setOtherArvsName] = useState('');
  const [otherArvsStartDate, setOtherArvsStartDate] = useState('');
  const [artReg1, setArtReg1] = useState('');
  const [artReg1StartDate, setArtReg1StartDate] = useState('');
  const [artReg2, setArtReg2] = useState('');
  const [artReg2StartDate, setArtReg2StartDate] = useState('');
  const [tbRegimenHistory, setTbRegimenHistory] = useState('');
  const [tbRegimenStartDate, setTbRegimenStartDate] = useState('');

  // Section F: Collapsible Baseline Lab Results (default collapsed)
  const [openBaselineLabs, setOpenBaselineLabs] = useState(false);
  const [baselineCd4, setBaselineCd4] = useState('');
  const [baselineCd4Date, setBaselineCd4Date] = useState('');
  const [baselineTbXpert, setBaselineTbXpert] = useState('');
  const [baselineTbXpertDate, setBaselineTbXpertDate] = useState('');
  const [baselineUrineLam, setBaselineUrineLam] = useState('');
  const [baselineUrineLamDate, setBaselineUrineLamDate] = useState('');
  const [baselineCrAg, setBaselineCrAg] = useState('');
  const [baselineCrAgDate, setBaselineCrAgDate] = useState('');

  // Section G: Assigned Regimen & Notes
  const arvInventory = useMemo(
    () => inventory.filter(item => item.category === 'Antiretroviral'),
    [inventory]
  );

  const [selectedRegimenCode, setSelectedRegimenCode] = useState(() => {
    const arvs = inventory.filter(item => item.category === 'Antiretroviral');
    return arvs.length > 0 ? arvs[0].code || arvs[0].id : '';
  });

  useEffect(() => {
    if (
      arvInventory.length > 0 &&
      (!selectedRegimenCode ||
        !arvInventory.some(i => i.id === selectedRegimenCode || i.code === selectedRegimenCode))
    ) {
      setSelectedRegimenCode(arvInventory[0].code || arvInventory[0].id);
    }
  }, [arvInventory, selectedRegimenCode]);

  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});

  // Filtered existing patients
  const filteredPatients = useMemo(() => {
    const q = patientSearchQuery.trim().toLowerCase();
    if (!q) return [];
    return patients
      .filter(
        p =>
          p.name.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          (p.nationalId && p.nationalId.toLowerCase().includes(q)) ||
          (p.phone && p.phone.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [patients, patientSearchQuery]);

  const selectedPatient = useMemo(
    () => patients.find(p => p.id === selectedPatientId) || null,
    [patients, selectedPatientId]
  );

  const handleSelectPatient = (pat: Patient) => {
    setSelectedPatientId(pat.id);
    setPatientSearchQuery('');
    setPatientName(pat.name);
    setGender(pat.gender === 'Female' ? 'Female' : pat.gender === 'Male' ? 'Male' : 'Other');
    setAge(String(pat.age));
    setPhone(pat.phone || '');
    setAddress(pat.address || '');
    if (pat.dob) setDateOfBirth(pat.dob);
    if (pat.nextOfKinName) setGuardianName(pat.nextOfKinName);
    if (pat.nextOfKinPhone) setGuardianPhone(pat.nextOfKinPhone);
  };

  const handleClearPatient = () => {
    setSelectedPatientId('');
    setPatientName('');
    setGender('');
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
    let tone = 'text-emerald-700 dark:text-emerald-300';
    if (bmi < 18.5) {
      category = 'Underweight (Nutritional support needed)';
      tone = 'text-[#a15c00] dark:text-[#fbbf24]';
    } else if (bmi >= 25 && bmi < 30) {
      category = 'Overweight';
      tone = 'text-[#1d4ed8] dark:text-[#93c5fd]';
    } else if (bmi >= 30) {
      category = 'Obese';
      tone = 'text-[#be123c] dark:text-[#fb7185]';
    }
    return { val: bmi.toFixed(1), category, tone };
  }, [baselineWeight, baselineHeightCm]);

  const parsedAge = age === '' ? null : Number(age);
  const showHcc = showManualHcc || (parsedAge !== null && !Number.isNaN(parsedAge) && parsedAge < 15);

  const selectedRegimenItem = useMemo(
    () =>
      arvInventory.find(
        i => i.code === selectedRegimenCode || i.id === selectedRegimenCode
      ) || null,
    [arvInventory, selectedRegimenCode]
  );

  const treatmentFilledCount = [otherArvsName, artReg1, artReg2, tbRegimenHistory].filter(
    v => v.trim() !== ''
  ).length;
  const labsFilledCount = [baselineCd4, baselineTbXpert, baselineUrineLam, baselineCrAg].filter(
    v => v.trim() !== ''
  ).length;

  // Required progress calculation
  const reqTotal = 9;
  const reqDone = [
    artNumber.trim(),
    artStartDate,
    patientName.trim(),
    gender,
    age !== '' && !Number.isNaN(Number(age)) && Number(age) >= 0 ? age : '',
    whoStageInit,
    tbStatusAtArtInit,
    Number(baselineWeight) > 0 ? baselineWeight : '',
    selectedRegimenCode
  ].filter(Boolean).length;

  const progressPct = Math.round((reqDone / reqTotal) * 100);
  const errorCount = Object.keys(errors).length;

  const handleReset = () => {
    setPatientSource('new');
    setSelectedPatientId('');
    setPatientSearchQuery('');
    setArtNumber(defaultArtNo);
    setChildHccNo('');
    setShowManualHcc(false);
    setEnrollmentType('new_initiation');
    setTransferInDate('');
    setTransferFromFacility('');
    setArtStartDate(todayIso);
    setPatientName('');
    setGender('');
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
    setWhoStageInit('');
    setTbStatusAtArtInit('');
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
    setOpenTreatmentHistory(false);
    setOtherArvsName('');
    setOtherArvsStartDate('');
    setArtReg1('');
    setArtReg1StartDate('');
    setArtReg2('');
    setArtReg2StartDate('');
    setTbRegimenHistory('');
    setTbRegimenStartDate('');
    setOpenBaselineLabs(false);
    setBaselineCd4('');
    setBaselineCd4Date('');
    setBaselineTbXpert('');
    setBaselineTbXpertDate('');
    setBaselineUrineLam('');
    setBaselineUrineLamDate('');
    setBaselineCrAg('');
    setBaselineCrAgDate('');
    setSelectedRegimenCode(arvInventory.length > 0 ? arvInventory[0].code || arvInventory[0].id : '');
    setNotes('');
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: ValidationErrors = {};

    if (!artNumber.trim()) {
      nextErrors.artNumber = 'Required';
    } else if (
      artClients.some(c => c.artNumber.toLowerCase() === artNumber.trim().toLowerCase())
    ) {
      nextErrors.artNumber = 'Already in use';
    }
    if (!artStartDate) nextErrors.artStartDate = 'Required';
    if (enrollmentType === 'transfer_in') {
      if (!transferFromFacility.trim()) nextErrors.transferFromFacility = 'Required';
      if (!transferInDate) nextErrors.transferInDate = 'Required';
    }
    if (!patientName.trim()) nextErrors.patientName = 'Required';
    if (!gender) nextErrors.gender = 'Required';
    if (age === '' || Number.isNaN(Number(age)) || Number(age) < 0) nextErrors.age = 'Required';
    if (!whoStageInit) nextErrors.whoStageInit = 'Required';
    if (!tbStatusAtArtInit) nextErrors.tbStatusAtArtInit = 'Required';
    if (!(Number(baselineWeight) > 0)) nextErrors.baselineWeight = 'Required';
    if (arvInventory.length === 0 || !selectedRegimenCode) {
      nextErrors.selectedRegimenCode = 'Required';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const chosenItem =
      arvInventory.find(r => r.code === selectedRegimenCode || r.id === selectedRegimenCode) ||
      arvInventory[0];
    const isPaed =
      chosenItem.dosageForm?.toLowerCase().includes('paed') ||
      chosenItem.name.toLowerCase().includes('ped') ||
      chosenItem.name.toLowerCase().includes('paed');
    const isPrep = chosenItem.name.toLowerCase().includes('prep');
    const isPep = chosenItem.name.toLowerCase().includes('pep');
    const inferredLine = isPaed ? 'Paediatric' : isPrep ? 'PrEP' : isPep ? 'PEP' : '1st Line';

    const resolvedGender: 'Male' | 'Female' | 'Other' = gender || 'Female';

    const newClient: Omit<ArtClient, 'id'> = {
      patientId: selectedPatientId || `P-${Date.now().toString().slice(-4)}`,
      artNumber: artNumber.trim(),
      patientName: patientName.trim(),
      dateOfBirth: dateOfBirth || undefined,
      age: parseInt(age, 10) || 30,
      gender: resolvedGender,
      phone: phone.trim() || '',
      address: address.trim() || undefined,
      artStartDate,
      enrolledDate: artStartDate,
      ageAtArtStart: parseInt(ageAtArtStart, 10) || undefined,
      enrollmentType,
      transferInDate: enrollmentType === 'transfer_in' ? transferInDate : undefined,
      transferFromFacility:
        enrollmentType === 'transfer_in' ? transferFromFacility.trim() : undefined,
      childHccNo: childHccNo.trim() || undefined,
      agreesToFup,

      guardianName: guardianName.trim() || undefined,
      guardianPhone: guardianPhone.trim() || undefined,
      guardianRelation: guardianRelation.trim() || undefined,
      nextOfKinName: guardianName.trim() || undefined,
      nextOfKinPhone: guardianPhone.trim() || undefined,
      nextOfKinRelationship: guardianRelation.trim() || undefined,

      hivRelatedDiseases: hivRelatedDiseases.trim() || undefined,
      whoStageInit: whoStageInit as '1' | '2' | '3' | '4' | 'P-WHO',
      whoStage: `WHO Stage ${whoStageInit}`,
      tbStatusAtArtInit: tbStatusAtArtInit as 'never_over_2yrs' | 'last_2yrs' | 'current',
      tbInLast2Years: tbStatusAtArtInit === 'last_2yrs',
      baselineHeightCm: parseFloat(baselineHeightCm) || undefined,
      latestWeightKg: parseFloat(baselineWeight) || undefined,
      kaposisSarcoma: kaposisSarcoma === 'Y',
      pregnantOrBreastfeedingInit,
      pregnantOrBreastfeeding:
        resolvedGender === 'Female'
          ? pregnantOrBreastfeedingInit === 'Preg'
            ? 'pregnant'
            : pregnantOrBreastfeedingInit === 'Bf'
            ? 'breastfeeding'
            : 'no'
          : 'not_applicable',

      confirmatoryFacility: confirmatoryFacility.trim() || undefined,
      confirmatoryLinkId: confirmatoryLinkId.trim() || undefined,
      confirmatoryTestDate: confirmatoryTestDate || undefined,
      confirmatoryTestType,
      artEducationDone,
      artEducationDate: artEducationDone ? artEducationDate || undefined : undefined,

      otherArvsName: otherArvsName.trim() || undefined,
      otherArvsStartDate: otherArvsStartDate || undefined,
      artReg1: artReg1.trim() || undefined,
      artReg1StartDate: artReg1StartDate || undefined,
      artReg2: artReg2.trim() || undefined,
      artReg2StartDate: artReg2StartDate || undefined,
      tbRegimenHistory: tbRegimenHistory.trim() || undefined,
      tbRegimenStartDate: tbRegimenStartDate || undefined,

      baselineCd4: baselineCd4.trim() || undefined,
      baselineCd4Date: baselineCd4Date || undefined,
      baselineTbXpert: baselineTbXpert.trim() || undefined,
      baselineTbXpertDate: baselineTbXpertDate || undefined,
      baselineUrineLam: baselineUrineLam.trim() || undefined,
      baselineUrineLamDate: baselineUrineLamDate || undefined,
      baselineCrAg: baselineCrAg.trim() || undefined,
      baselineCrAgDate: baselineCrAgDate || undefined,

      currentRegimen: chosenItem.name,
      regimenCode: chosenItem.code || chosenItem.id,
      regimenLine: inferredLine,
      latestPillsRemaining: 0,
      latestMissedDoses: 0,
      latestTabletsSupplied: 0,
      nextAppointmentDate: 'Pending Refill',
      lastRefillDate: undefined,
      monthsOfRefill: 0,
      adherenceRate: 100,
      adherenceStatus: 'good',
      tbScreeningStatus:
        tbStatusAtArtInit === 'current' ? 'positive_on_treatment' : 'not_suspected',
      status: 'active',
      notes: notes.trim() || undefined
    };

    onSave(newClient);
  };

  const inputClass =
    'w-full min-h-[38px] px-2.5 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px]';
  const labelClass =
    'block text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] mb-1 uppercase';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3 pb-10 text-[#1a1d33] dark:text-[#e8eaf6]">
      {/* Compact Sticky Top Bar with Progress Meter */}
      <section className="sticky top-0 z-20 bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] px-3.5 py-2.5 flex items-center gap-2.5 flex-wrap">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Back to cohort"
          className="w-10 h-10 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] flex items-center justify-center text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <span className="text-[11px] font-bold text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#5b3fd0] dark:border-[#c4b5fd] rounded-[6px] px-2 py-0.5 whitespace-nowrap">
          MOH ART CARD V9 (YELLOW CARD)
        </span>

        <h2 className="text-base font-bold text-[#0b0e1f] dark:text-white whitespace-nowrap">
          Client registration
        </h2>

        {/* Required Fields Progress */}
        <div className="flex-1 min-w-[180px] max-w-[280px] sm:ml-2">
          <div className="flex items-center justify-between text-[11px] text-[#4a5072] dark:text-[#b4bad6] mb-1 tabular-nums">
            <span>Required fields</span>
            <strong className="text-[#0b0e1f] dark:text-white">
              {reqDone} of {reqTotal}
            </strong>
          </div>
          <div className="h-[6px] rounded-[3px] bg-[#d9dcee] dark:bg-[#2c3262] overflow-hidden">
            <div
              className="h-full rounded-[3px] bg-[#5b3fd0] dark:bg-[#c4b5fd] transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[40px] px-3.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] font-semibold cursor-pointer whitespace-nowrap"
          >
            Reset form
          </button>
          <button
            type="submit"
            className="min-h-[40px] px-4 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6d4fd6] text-white text-[13px] font-bold cursor-pointer whitespace-nowrap"
          >
            Enroll patient in ART
          </button>
        </div>
      </section>

      {/* Inline Validation Error Summary */}
      {errorCount > 0 && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-[10px] border border-[#be123c] dark:border-[#fb7185] bg-[#be123c]/5 dark:bg-[#fb7185]/10 text-[#be123c] dark:text-[#fb7185] text-xs font-semibold"
        >
          {errorCount} {errorCount === 1 ? 'required field is' : 'required fields are'} missing or invalid. They are marked below.
        </div>
      )}

      {/* A. Identifiers and transfer status */}
      <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] px-3.5 py-3">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-xs font-bold flex items-center justify-center">
              A
            </span>
            <h3 className="text-[13px] font-bold text-[#0b0e1f] dark:text-white">
              Identifiers and transfer status
            </h3>
          </div>
          {!showHcc && (
            <button
              type="button"
              onClick={() => setShowManualHcc(true)}
              className="text-xs font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer"
            >
              + Child HCC No.
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-3 min-w-0">
            <label className={labelClass}>
              ART REG. NO. <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
            </label>
            <input
              type="text"
              value={artNumber}
              onChange={e => setArtNumber(e.target.value)}
              placeholder="ART/2026/0101"
              className={`${inputClass} font-mono font-bold tabular-nums`}
            />
            {errors.artNumber && (
              <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                {errors.artNumber}
              </div>
            )}
          </div>

          {showHcc && (
            <div className="sm:col-span-3 min-w-0">
              <label className={labelClass}>CHILD HCC NO.</label>
              <input
                type="text"
                value={childHccNo}
                onChange={e => setChildHccNo(e.target.value)}
                placeholder="e.g. HCC-2024-089"
                className={`${inputClass} font-mono`}
              />
            </div>
          )}

          <div className="sm:col-span-3 min-w-0">
            <label className={labelClass}>REGISTRATION TYPE</label>
            <select
              value={enrollmentType}
              onChange={e => setEnrollmentType(e.target.value as any)}
              className={inputClass}
            >
              <option value="new_initiation">New Initiation (Fresh Enrollment)</option>
              <option value="transfer_in">Transfer In (From another facility)</option>
              <option value="re_initiation">Re-initiation (after interruption)</option>
            </select>
          </div>

          <div className="sm:col-span-3 min-w-0">
            <label className={labelClass}>
              ART START DATE <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
            </label>
            <input
              type="date"
              value={artStartDate}
              onChange={e => setArtStartDate(e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
            {errors.artStartDate && (
              <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                {errors.artStartDate}
              </div>
            )}
          </div>

          {enrollmentType === 'transfer_in' && (
            <>
              <div className="sm:col-span-6 min-w-0">
                <label className={labelClass}>
                  TRANSFERRED FROM FACILITY <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
                </label>
                <input
                  type="text"
                  value={transferFromFacility}
                  onChange={e => setTransferFromFacility(e.target.value)}
                  placeholder="e.g. Bwaila Hospital ART Clinic, Lilongwe"
                  className={inputClass}
                />
                {errors.transferFromFacility && (
                  <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                    {errors.transferFromFacility}
                  </div>
                )}
              </div>
              <div className="sm:col-span-3 min-w-0">
                <label className={labelClass}>
                  TRANSFER-IN DATE <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
                </label>
                <input
                  type="date"
                  value={transferInDate}
                  onChange={e => setTransferInDate(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
                {errors.transferInDate && (
                  <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                    {errors.transferInDate}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {/* B. Patient and guardian details */}
      <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] px-3.5 py-3">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-xs font-bold flex items-center justify-center">
              B
            </span>
            <h3 className="text-[13px] font-bold text-[#0b0e1f] dark:text-white">
              Patient and guardian details
            </h3>
          </div>

          <div className="flex items-center gap-1 p-0.5 rounded-[9px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262]">
            {([
              ['existing', 'Select existing patient'],
              ['new', 'Enter new patient']
            ] as const).map(([key, label]) => {
              const active = patientSource === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setPatientSource(key);
                    if (key === 'new') {
                      setSelectedPatientId('');
                      setPatientSearchQuery('');
                    }
                  }}
                  className={`min-h-[32px] px-3 rounded-[7px] text-xs font-semibold cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                      : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#0b0e1f] dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search Registered Patient Bar */}
        {patientSource === 'existing' && (
          <div className="mb-2.5">
            {selectedPatient ? (
              <div className="min-h-[38px] px-3 rounded-[8px] bg-[#ede9fe]/50 dark:bg-[#2a1f5c]/50 border border-[#5b3fd0]/50 dark:border-[#c4b5fd]/50 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0b0e1f] dark:text-white">
                  Linked patient: {selectedPatient.name} · {selectedPatient.id} ·{' '}
                  {selectedPatient.gender}, {selectedPatient.age} yrs
                </span>
                <button
                  type="button"
                  onClick={handleClearPatient}
                  className="font-bold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer"
                >
                  Change
                </button>
              </div>
            ) : (
              <div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#4a5072] dark:text-[#b4bad6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    aria-label="Search registered patient"
                    value={patientSearchQuery}
                    onChange={e => setPatientSearchQuery(e.target.value)}
                    placeholder="Search registered patient by name, phone or ID"
                    className={`${inputClass} pl-8`}
                  />
                </div>
                {patientSearchQuery.trim().length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {filteredPatients.length === 0 ? (
                      <span className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
                        No matching registered patient found.
                      </span>
                    ) : (
                      filteredPatients.map(p => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectPatient(p)}
                          className="min-h-[34px] px-3 rounded-[8px] border border-[#5b3fd0] dark:border-[#c4b5fd] text-[#5b3fd0] dark:text-[#c4b5fd] hover:bg-[#ede9fe]/50 dark:hover:bg-[#2a1f5c]/40 text-xs font-semibold cursor-pointer tabular-nums"
                        >
                          {p.name} · {p.id} · {p.gender[0]} · {p.age}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-4 min-w-0">
            <label className={labelClass}>
              PATIENT FULL NAME <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
            </label>
            <input
              type="text"
              value={patientName}
              onChange={e => setPatientName(e.target.value)}
              placeholder="e.g. Grace Banda"
              className={inputClass}
            />
            {errors.patientName && (
              <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                {errors.patientName}
              </div>
            )}
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>
              SEX <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
            </label>
            <select
              value={gender}
              onChange={e => setGender(e.target.value as any)}
              className={inputClass}
            >
              <option value="">Select</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
            {errors.gender && (
              <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                {errors.gender}
              </div>
            )}
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>DATE OF BIRTH</label>
            <input
              type="date"
              value={dateOfBirth}
              onChange={e => setDateOfBirth(e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>START AGE</label>
            <input
              type="number"
              min="0"
              value={ageAtArtStart}
              onChange={e => setAgeAtArtStart(e.target.value)}
              placeholder="auto"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>
              CURRENT AGE (YRS) <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
            </label>
            <input
              type="number"
              min="0"
              value={age}
              onChange={e => setAge(e.target.value)}
              placeholder="30"
              className={`${inputClass} font-mono tabular-nums`}
            />
            {errors.age && (
              <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                {errors.age}
              </div>
            )}
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>PHONE</label>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="Optional"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div className="sm:col-span-3 min-w-0">
            <label className={labelClass}>PHYSICAL ADDRESS</label>
            <input
              type="text"
              value={address}
              onChange={e => setAddress(e.target.value)}
              placeholder="Village / TA / District"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>GUARDIAN NAME</label>
            <input
              type="text"
              value={guardianName}
              onChange={e => setGuardianName(e.target.value)}
              placeholder="Full name"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>GUARDIAN PHONE</label>
            <input
              type="tel"
              value={guardianPhone}
              onChange={e => setGuardianPhone(e.target.value)}
              placeholder="Optional"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>RELATION</label>
            <select
              value={guardianRelation}
              onChange={e => setGuardianRelation(e.target.value)}
              className={inputClass}
            >
              <option value="">Relation</option>
              <option value="Parent">Parent</option>
              <option value="Spouse">Spouse</option>
              <option value="Sibling">Sibling</option>
              <option value="Child">Child</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="sm:col-span-1 flex items-end">
            <button
              type="button"
              aria-pressed={agreesToFup}
              aria-label="Agrees to follow-up"
              onClick={() => setAgreesToFup(!agreesToFup)}
              className="min-h-[38px] inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer"
            >
              <span
                className={`w-5 h-5 rounded-[5px] border-2 flex items-center justify-center text-xs ${
                  agreesToFup
                    ? 'border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                    : 'border-[#b9bfdc] dark:border-[#3a4180] bg-transparent'
                }`}
              >
                {agreesToFup ? '✓' : ''}
              </span>
              <span>FUP</span>
            </button>
          </div>
        </div>
      </section>

      {/* C & D Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
        {/* C. Status at ART initiation */}
        <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] px-3.5 py-3">
          <div className="flex items-center gap-2 mb-2.5">
            <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-xs font-bold flex items-center justify-center">
              C
            </span>
            <h3 className="text-[13px] font-bold text-[#0b0e1f] dark:text-white">
              Status at ART initiation
            </h3>
          </div>

          <div className="grid grid-cols-12 gap-2.5">
            <div className="col-span-12 min-w-0">
              <label className={labelClass}>HIV-RELATED DISEASES / OI AT INITIATION</label>
              <input
                type="text"
                value={hivRelatedDiseases}
                onChange={e => setHivRelatedDiseases(e.target.value)}
                placeholder="e.g. PCP, oesophageal candidiasis, cryptococcal meningitis"
                className={inputClass}
              />
            </div>

            <div className="col-span-12 sm:col-span-6 min-w-0">
              <label className={labelClass}>
                WHO CLINICAL STAGE <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
              </label>
              <select
                value={whoStageInit}
                onChange={e => setWhoStageInit(e.target.value as any)}
                className={inputClass}
              >
                <option value="">Select stage</option>
                <option value="1">WHO Clinical Stage 1 (Asymptomatic)</option>
                <option value="2">WHO Clinical Stage 2 (Mild)</option>
                <option value="3">WHO Clinical Stage 3 (Advanced)</option>
                <option value="4">WHO Clinical Stage 4 (Severe)</option>
                <option value="P-WHO">P-WHO (Paediatric Staging)</option>
              </select>
              {errors.whoStageInit && (
                <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                  {errors.whoStageInit}
                </div>
              )}
            </div>

            <div className="col-span-12 sm:col-span-6 min-w-0">
              <label className={labelClass}>
                TB STATUS AT ART INIT. <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
              </label>
              <select
                value={tbStatusAtArtInit}
                onChange={e => setTbStatusAtArtInit(e.target.value as any)}
                className={inputClass}
              >
                <option value="">Select status</option>
                <option value="never_over_2yrs">Never / &gt; 2 years</option>
                <option value="last_2yrs">Within last 2 years</option>
                <option value="current">Current TB (Active treatment)</option>
              </select>
              {errors.tbStatusAtArtInit && (
                <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                  {errors.tbStatusAtArtInit}
                </div>
              )}
            </div>

            <div className="col-span-6 sm:col-span-3 min-w-0">
              <label className={labelClass}>HEIGHT (CM)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={baselineHeightCm}
                onChange={e => setBaselineHeightCm(e.target.value)}
                placeholder="165"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div className="col-span-6 sm:col-span-3 min-w-0">
              <label className={labelClass}>
                WEIGHT (KG) <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={baselineWeight}
                onChange={e => setBaselineWeight(e.target.value)}
                placeholder="65.0"
                className={`${inputClass} font-mono tabular-nums`}
              />
              {errors.baselineWeight && (
                <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                  {errors.baselineWeight}
                </div>
              )}
            </div>

            <div className="col-span-12 sm:col-span-6 min-w-0">
              <label className={labelClass}>KS (KAPOSI’S SARCOMA)</label>
              <div className="flex gap-1.5">
                {([
                  ['N', 'No (KS-)'],
                  ['Y', 'Yes (KS+)']
                ] as const).map(([val, lbl]) => {
                  const active = kaposisSarcoma === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setKaposisSarcoma(val)}
                      className={`flex-1 min-h-[38px] px-2.5 rounded-[8px] text-[13px] font-semibold border cursor-pointer transition-colors ${
                        active
                          ? 'border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                          : 'border-[#b9bfdc] dark:border-[#3a4180] bg-[#f0f2fa] dark:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6]'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>

            {gender === 'Female' && (
              <div className="col-span-12 min-w-0">
                <label className={labelClass}>PREGNANT / BREASTFEEDING</label>
                <div className="flex gap-1.5">
                  {([
                    ['N', 'Neither'],
                    ['Preg', 'Pregnant'],
                    ['Bf', 'Breastfeeding']
                  ] as const).map(([val, lbl]) => {
                    const active = pregnantOrBreastfeedingInit === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPregnantOrBreastfeedingInit(val)}
                        className={`flex-1 min-h-[38px] px-2.5 rounded-[8px] text-[13px] font-semibold border cursor-pointer transition-colors ${
                          active
                            ? 'border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                            : 'border-[#b9bfdc] dark:border-[#3a4180] bg-[#f0f2fa] dark:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6]'
                        }`}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {bmiInfo && (
              <div className="col-span-12 pt-1 flex items-center justify-between text-xs font-mono tabular-nums border-t border-[#d9dcee] dark:border-[#2c3262]">
                <span className="text-[#4a5072] dark:text-[#b4bad6]">
                  Baseline BMI: <strong className="text-[#0b0e1f] dark:text-white">{bmiInfo.val} kg/m²</strong>
                </span>
                <span className={`font-bold ${bmiInfo.tone}`}>{bmiInfo.category}</span>
              </div>
            )}
          </div>
        </section>

        {/* D. Confirmatory HIV test and ART education */}
        <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] px-3.5 py-3">
          <div className="flex items-center gap-2 mb-2.5">
            <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-xs font-bold flex items-center justify-center">
              D
            </span>
            <h3 className="text-[13px] font-bold text-[#0b0e1f] dark:text-white">
              Confirmatory HIV test and ART education
            </h3>
          </div>

          <div className="grid grid-cols-12 gap-2.5">
            <div className="col-span-12 sm:col-span-6 min-w-0">
              <label className={labelClass}>TESTING FACILITY</label>
              <input
                type="text"
                value={confirmatoryFacility}
                onChange={e => setConfirmatoryFacility(e.target.value)}
                placeholder="e.g. Bwaila District Hospital HTS"
                className={inputClass}
              />
            </div>

            <div className="col-span-6 sm:col-span-3 min-w-0">
              <label className={labelClass}>LINK-ID</label>
              <input
                type="text"
                value={confirmatoryLinkId}
                onChange={e => setConfirmatoryLinkId(e.target.value)}
                placeholder="LNK-2026-90"
                className={`${inputClass} font-mono`}
              />
            </div>

            <div className="col-span-6 sm:col-span-3 min-w-0">
              <label className={labelClass}>TEST DATE</label>
              <input
                type="date"
                value={confirmatoryTestDate}
                onChange={e => setConfirmatoryTestDate(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div className="col-span-12 sm:col-span-6 min-w-0">
              <label className={labelClass}>TEST MODALITY</label>
              <div className="flex gap-1.5">
                {(['Rapid', 'PCR'] as const).map(mod => {
                  const active = confirmatoryTestType === mod;
                  return (
                    <button
                      key={mod}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setConfirmatoryTestType(mod)}
                      className={`flex-1 min-h-[38px] px-2.5 rounded-[8px] text-[13px] font-semibold border cursor-pointer transition-colors ${
                        active
                          ? 'border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                          : 'border-[#b9bfdc] dark:border-[#3a4180] bg-[#f0f2fa] dark:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6]'
                      }`}
                    >
                      {mod}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="col-span-12 sm:col-span-6 min-w-0">
              <label className={labelClass}>ART EDUCATION DONE</label>
              <div className="flex gap-1.5">
                {([
                  [true, 'Yes'],
                  [false, 'No']
                ] as const).map(([val, lbl]) => {
                  const active = artEducationDone === val;
                  return (
                    <button
                      key={lbl}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setArtEducationDone(val)}
                      className={`flex-1 min-h-[38px] px-2.5 rounded-[8px] text-[13px] font-semibold border cursor-pointer transition-colors ${
                        active
                          ? 'border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                          : 'border-[#b9bfdc] dark:border-[#3a4180] bg-[#f0f2fa] dark:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6]'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>

            {artEducationDone && (
              <div className="col-span-12 min-w-0">
                <label className={labelClass}>ART EDUCATION COMPLETION DATE</label>
                <input
                  type="date"
                  value={artEducationDate}
                  onChange={e => setArtEducationDate(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            )}
          </div>
        </section>
      </div>

      {/* E & F Side-by-Side Collapsible Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
        {/* E. Treatment history */}
        <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] px-3.5 py-2.5">
          <button
            type="button"
            aria-expanded={openTreatmentHistory}
            onClick={() => setOpenTreatmentHistory(!openTreatmentHistory)}
            className="w-full min-h-[32px] flex items-center gap-2 text-left cursor-pointer"
          >
            <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-xs font-bold flex items-center justify-center">
              E
            </span>
            <span className="text-[13px] font-bold text-[#0b0e1f] dark:text-white">
              Treatment history
            </span>
            <span className="text-xs text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
              Optional · {treatmentFilledCount} of 4 filled
            </span>
            <span className="ml-auto text-[13px] font-bold text-[#5b3fd0] dark:text-[#c4b5fd]">
              {openTreatmentHistory ? 'Hide' : 'Show'}
            </span>
          </button>

          {openTreatmentHistory && (
            <div className="mt-2 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262] space-y-1.5">
              <div className="grid grid-cols-[130px_minmax(0,1fr)_140px] gap-2 text-[11px] font-bold text-[#4a5072] dark:text-[#b4bad6]">
                <span>Item</span>
                <span>Drug / regimen</span>
                <span>Start date</span>
              </div>

              {[
                {
                  label: 'Other ARV exposure',
                  val: otherArvsName,
                  setVal: setOtherArvsName,
                  date: otherArvsStartDate,
                  setDate: setOtherArvsStartDate,
                  ph: 'e.g. nevirapine (NVP)'
                },
                {
                  label: 'ART regimen 1',
                  val: artReg1,
                  setVal: setArtReg1,
                  date: artReg1StartDate,
                  setDate: setArtReg1StartDate,
                  ph: 'e.g. TDF + 3TC + EFV (5A)'
                },
                {
                  label: 'ART regimen 2',
                  val: artReg2,
                  setVal: setArtReg2,
                  date: artReg2StartDate,
                  setDate: setArtReg2StartDate,
                  ph: 'e.g. AZT + 3TC + LPV/r (12A)'
                },
                {
                  label: 'TB regimen',
                  val: tbRegimenHistory,
                  setVal: setTbRegimenHistory,
                  date: tbRegimenStartDate,
                  setDate: setTbRegimenStartDate,
                  ph: 'e.g. 2RHZE / 4RH'
                }
              ].map(row => (
                <div
                  key={row.label}
                  className="grid grid-cols-[130px_minmax(0,1fr)_140px] gap-2 items-center py-0.5"
                >
                  <span className="text-xs font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
                    {row.label}
                  </span>
                  <input
                    type="text"
                    value={row.val}
                    onChange={e => row.setVal(e.target.value)}
                    placeholder={row.ph}
                    className={inputClass}
                  />
                  <input
                    type="date"
                    value={row.date}
                    onChange={e => row.setDate(e.target.value)}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* F. Baseline lab results */}
        <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] px-3.5 py-2.5">
          <button
            type="button"
            aria-expanded={openBaselineLabs}
            onClick={() => setOpenBaselineLabs(!openBaselineLabs)}
            className="w-full min-h-[32px] flex items-center gap-2 text-left cursor-pointer"
          >
            <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-xs font-bold flex items-center justify-center">
              F
            </span>
            <span className="text-[13px] font-bold text-[#0b0e1f] dark:text-white">
              Baseline lab results
            </span>
            <span className="text-xs text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
              Optional · {labsFilledCount} of 4 filled
            </span>
            <span className="ml-auto text-[13px] font-bold text-[#5b3fd0] dark:text-[#c4b5fd]">
              {openBaselineLabs ? 'Hide' : 'Show'}
            </span>
          </button>

          {openBaselineLabs && (
            <div className="mt-2 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262] space-y-1.5">
              <div className="grid grid-cols-[130px_minmax(0,1fr)_140px] gap-2 text-[11px] font-bold text-[#4a5072] dark:text-[#b4bad6]">
                <span>Test</span>
                <span>Result</span>
                <span>Test date</span>
              </div>

              {[
                {
                  label: 'CD4 (cells/ml)',
                  type: 'text',
                  val: baselineCd4,
                  setVal: setBaselineCd4,
                  date: baselineCd4Date,
                  setDate: setBaselineCd4Date,
                  ph: 'e.g. 350'
                },
                {
                  label: 'TB GeneXpert',
                  type: 'text',
                  val: baselineTbXpert,
                  setVal: setBaselineTbXpert,
                  date: baselineTbXpertDate,
                  setDate: setBaselineTbXpertDate,
                  ph: 'e.g. MTB not detected'
                },
                {
                  label: 'Urine LAM',
                  type: 'text',
                  val: baselineUrineLam,
                  setVal: setBaselineUrineLam,
                  date: baselineUrineLamDate,
                  setDate: setBaselineUrineLamDate,
                  ph: 'e.g. negative'
                },
                {
                  label: 'Serum / CSF CrAg',
                  type: 'text',
                  val: baselineCrAg,
                  setVal: setBaselineCrAg,
                  date: baselineCrAgDate,
                  setDate: setBaselineCrAgDate,
                  ph: 'e.g. negative'
                }
              ].map(row => (
                <div
                  key={row.label}
                  className="grid grid-cols-[130px_minmax(0,1fr)_140px] gap-2 items-center py-0.5"
                >
                  <span className="text-xs font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
                    {row.label}
                  </span>
                  <input
                    type={row.type}
                    value={row.val}
                    onChange={e => row.setVal(e.target.value)}
                    placeholder={row.ph}
                    className={inputClass}
                  />
                  <input
                    type="date"
                    value={row.date}
                    onChange={e => row.setDate(e.target.value)}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* G. Assigned ART regimen and notes */}
      <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] px-3.5 py-3">
        <div className="flex items-center gap-2 mb-2.5 flex-wrap">
          <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-xs font-bold flex items-center justify-center">
            G
          </span>
          <h3 className="text-[13px] font-bold text-[#0b0e1f] dark:text-white">
            Assigned ART regimen and notes
          </h3>
          <span className="ml-auto text-[11px] font-bold text-[#1d4ed8] dark:text-[#93c5fd] border border-[#1d4ed8]/60 dark:border-[#93c5fd]/60 rounded-[6px] px-2 py-0.5 whitespace-nowrap">
            Registration only, no dispensing
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-5 min-w-0">
            <label className={labelClass}>
              ASSIGNED ART REGIMEN (FROM INVENTORY){' '}
              <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
            </label>
            {arvInventory.length === 0 ? (
              <select
                disabled
                value=""
                className={`${inputClass} opacity-60 cursor-not-allowed`}
              >
                <option value="">No Antiretroviral medicines in Inventory</option>
              </select>
            ) : (
              <select
                value={selectedRegimenCode}
                onChange={e => setSelectedRegimenCode(e.target.value)}
                className={inputClass}
              >
                <option value="">Select regimen from inventory</option>
                {arvInventory.map(item => {
                  const totalStock = (item.dispensaryStock || 0) + (item.bulkStock || 0);
                  const unit = item.dispensingUnit || item.unit || 'units';
                  return (
                    <option key={item.id} value={item.code || item.id}>
                      {item.code ? `[${item.code}] ` : ''}
                      {item.name} ·{' '}
                      {totalStock > 0 ? `${totalStock} ${unit} in stock` : 'out of stock'}
                    </option>
                  );
                })}
              </select>
            )}
            {errors.selectedRegimenCode && (
              <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                {errors.selectedRegimenCode}
              </div>
            )}
          </div>

          <div className="sm:col-span-7 min-w-0">
            <label className={labelClass}>REGISTRATION / CLINICAL PROVIDER NOTES</label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Remarks on baseline, counselling or transfer-in details"
              className="w-full min-h-[62px] px-2.5 py-2 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] resize-y"
            />
          </div>
        </div>

        {arvInventory.length === 0 && (
          <div className="text-[#a15c00] dark:text-[#fbbf24] text-xs font-semibold mt-2">
            No Antiretroviral medicines found in inventory. Add ARVs under Category "Antiretroviral" in Inventory before enrolling.
          </div>
        )}
        {selectedRegimenItem &&
          (selectedRegimenItem.dispensaryStock || 0) === 0 && (
            <div className="text-[#a15c00] dark:text-[#fbbf24] text-xs font-semibold mt-2">
              This regimen currently has 0 stock in the dispensary. Enrollment is allowed, and stock should be replenished before dispensing the first visit.
            </div>
          )}
      </section>
    </form>
  );
}
