import React, { useEffect, useMemo, useState } from 'react';
import {
  FamilyPlanningClient,
  FamilyPlanningVisit,
  FpClientCategory,
  FpHivStatus,
  FpMaritalStatus,
  InventoryItem,
  Patient
} from '../types';
import {
  DISCONTINUATION_REASONS,
  FP_METHODS_CATALOG,
  FpMethodDefinition,
  SIDE_EFFECTS_MANAGEMENT,
  mapInventoryToFpMethod
} from './FamilyPlanningManager';
import { ArrowLeft, Search } from 'lucide-react';

interface FpClientEnrollmentPageProps {
  patients: Patient[];
  fpClients: FamilyPlanningClient[];
  inventory?: InventoryItem[];
  onSave: (client: Omit<FamilyPlanningClient, 'id'>, initialVisit?: Omit<FamilyPlanningVisit, 'id'>) => void;
  onCancel: () => void;
}

type ValidationErrors = Partial<
  Record<'clientNumber' | 'name' | 'age' | 'weight' | 'bpSys' | 'bpDia' | 'methodId' | 'discontinuationReason', string>
>;

export default function FpClientEnrollmentPage({
  patients,
  fpClients,
  inventory = [],
  onSave,
  onCancel
}: FpClientEnrollmentPageProps) {
  const defaultFpNo = useMemo(
    () => `FP/${new Date().getFullYear()}/${String(fpClients.length + 1).padStart(4, '0')}`,
    [fpClients.length]
  );
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Section A: Identifiers & Category
  const [clientNumber, setClientNumber] = useState(defaultFpNo);
  const [clientCategory, setClientCategory] = useState<FpClientCategory>('New');
  const [previousMethod, setPreviousMethod] = useState('');
  const [enrolledDate, setEnrolledDate] = useState(todayIso);

  // Section B: Client Source & Reproductive Demographics
  const [patientType, setPatientType] = useState<'existing' | 'new'>('new');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [patientSearchQuery, setPatientSearchQuery] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'Female' | 'Male'>('Female');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [maritalStatus, setMaritalStatus] = useState<FpMaritalStatus>('Married');
  const [parityCount, setParityCount] = useState('');
  const [survivingChildren, setSurvivingChildren] = useState('');
  const [hivStatus, setHivStatus] = useState<FpHivStatus>('Negative');
  const [onArt, setOnArt] = useState<'Yes' | 'No' | 'N/A'>('N/A');
  const [accompaniedByPartner, setAccompaniedByPartner] = useState(false);
  const [isEarlyPostpartum, setIsEarlyPostpartum] = useState(false);

  // Section C: Baseline Clinical Vitals & Screening
  const [weight, setWeight] = useState('');
  const [bpSys, setBpSys] = useState('');
  const [bpDia, setBpDia] = useState('');
  const [temperature, setTemperature] = useState('');
  const [pulse, setPulse] = useState('');
  const [lmpDate, setLmpDate] = useState('');
  const [pregnancyTestDone, setPregnancyTestDone] = useState(false);
  const [pregnancyTestResult, setPregnancyTestResult] = useState<'Negative' | 'Positive' | 'Not Done'>('Not Done');

  // Section D: Target Contraceptive Method & LARC Action
  const contraInventory = useMemo(
    () => inventory.filter(item => item.category === 'Contraceptive'),
    [inventory]
  );

  const availableMethods: FpMethodDefinition[] = useMemo(() => {
    if (contraInventory.length > 0) {
      return contraInventory.map(mapInventoryToFpMethod);
    }
    return [];
  }, [contraInventory]);

  const [methodId, setMethodId] = useState(() => {
    const contras = inventory.filter(item => item.category === 'Contraceptive');
    return contras.length > 0 ? contras[0].id : '';
  });
  const [larcAction, setLarcAction] = useState<'Provide / Insertion' | 'Removal (RV)'>('Provide / Insertion');
  const [discontinuationReason, setDiscontinuationReason] = useState('');
  const [insertionFacilityOrDate, setInsertionFacilityOrDate] = useState('');
  const [postRemovalPlan, setPostRemovalPlan] = useState('Counseling & Barrier / Trying to Conceive');
  const [sideEffectsManagement, setSideEffectsManagement] = useState('');

  // Section E: Counseling & Notes
  const [counselingNotes, setCounselingNotes] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});

  const selectedMethod: FpMethodDefinition = useMemo(
    () => availableMethods.find(m => m.id === methodId) || availableMethods[0] || FP_METHODS_CATALOG[0],
    [methodId, availableMethods]
  );

  useEffect(() => {
    if (availableMethods.length > 0 && !availableMethods.some(m => m.id === methodId)) {
      setMethodId(availableMethods[0].id);
    }
  }, [availableMethods, methodId]);

  const isRemoval =
    clientCategory === 'Removal' || (selectedMethod.supportsRemoval && larcAction === 'Removal (RV)');

  // Existing patients search results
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
    setName(pat.name);
    setAge(String(pat.age || ''));
    setGender(pat.gender === 'Male' ? 'Male' : 'Female');
    setPhone(pat.phone || '');
    setAddress(pat.address || '');
  };

  const handleClearPatient = () => {
    setSelectedPatientId('');
    setName('');
    setAge('');
    setGender('Female');
    setPhone('');
    setAddress('');
  };

  const handleClientCategoryChange = (cat: FpClientCategory) => {
    setClientCategory(cat);
    if (cat === 'Removal') {
      setLarcAction('Removal (RV)');
      if (!selectedMethod.supportsRemoval) {
        const larcMethod = availableMethods.find(m => m.supportsRemoval);
        if (larcMethod) setMethodId(larcMethod.id);
      }
    } else {
      setLarcAction('Provide / Insertion');
    }
  };

  // Real-time BP Assessment
  const bpAssessment = useMemo(() => {
    const sys = parseInt(bpSys, 10);
    const dia = parseInt(bpDia, 10);
    if (Number.isNaN(sys) || Number.isNaN(dia)) return null;

    if (sys >= 140 || dia >= 90) {
      return {
        level: 'Stage 2 Hypertension',
        tone: 'text-[#be123c] dark:text-[#fb7185]',
        alert:
          'Caution: Stage 2 HTN carries MEC Category 3/4 caution for Estrogen COCs. Progestin-only or Copper IUD is preferred after clinical review.'
      };
    }
    if (sys >= 130 || dia >= 80) {
      return {
        level: 'Stage 1 Hypertension',
        tone: 'text-[#a15c00] dark:text-[#fbbf24]',
        alert: 'Elevated BP reading. Re-check before dispensing and advise routine blood pressure monitoring.'
      };
    }
    if (sys >= 120 && dia < 80) {
      return {
        level: 'Elevated BP',
        tone: 'text-[#1d4ed8] dark:text-[#93c5fd]',
        alert: null
      };
    }
    return {
      level: 'Normal BP (<120/80)',
      tone: 'text-emerald-700 dark:text-emerald-300',
      alert: null
    };
  }, [bpSys, bpDia]);

  const selectedMethodItem = useMemo(
    () => contraInventory.find(i => i.id === selectedMethod.id) || null,
    [contraInventory, selectedMethod]
  );

  // Required progress calculation
  const reqTotal = 7;
  const reqDone = [
    clientNumber.trim(),
    name.trim(),
    age !== '' && !Number.isNaN(Number(age)) && Number(age) >= 0 ? age : '',
    Number(weight) > 0 ? weight : '',
    Number(bpSys) > 0 ? bpSys : '',
    Number(bpDia) > 0 ? bpDia : '',
    availableMethods.length > 0 && methodId ? methodId : ''
  ].filter(Boolean).length;

  const progressPct = Math.round((reqDone / reqTotal) * 100);
  const errorCount = Object.keys(errors).length;

  const handleReset = () => {
    setPatientType('new');
    setSelectedPatientId('');
    setPatientSearchQuery('');
    setClientNumber(defaultFpNo);
    setClientCategory('New');
    setPreviousMethod('');
    setEnrolledDate(todayIso);
    setName('');
    setAge('');
    setGender('Female');
    setPhone('');
    setAddress('');
    setMaritalStatus('Married');
    setParityCount('');
    setSurvivingChildren('');
    setHivStatus('Negative');
    setOnArt('N/A');
    setAccompaniedByPartner(false);
    setIsEarlyPostpartum(false);
    setWeight('');
    setBpSys('');
    setBpDia('');
    setTemperature('');
    setPulse('');
    setLmpDate('');
    setPregnancyTestDone(false);
    setPregnancyTestResult('Not Done');
    setMethodId(availableMethods.length > 0 ? availableMethods[0].id : '');
    setLarcAction('Provide / Insertion');
    setDiscontinuationReason('');
    setInsertionFacilityOrDate('');
    setPostRemovalPlan('Counseling & Barrier / Trying to Conceive');
    setSideEffectsManagement('');
    setCounselingNotes('');
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: ValidationErrors = {};

    if (!clientNumber.trim()) {
      nextErrors.clientNumber = 'Required';
    } else if (
      fpClients.some(c => c.clientNumber.toLowerCase() === clientNumber.trim().toLowerCase())
    ) {
      nextErrors.clientNumber = 'Already in use';
    }
    if (!name.trim()) nextErrors.name = 'Required';
    if (age === '' || Number.isNaN(Number(age)) || Number(age) < 0) nextErrors.age = 'Required';
    if (!(Number(weight) > 0)) nextErrors.weight = 'Required';
    if (!(Number(bpSys) > 0)) nextErrors.bpSys = 'Required';
    if (!(Number(bpDia) > 0)) nextErrors.bpDia = 'Required';
    if (availableMethods.length === 0 || !methodId) nextErrors.methodId = 'Required';
    if (isRemoval && !discontinuationReason) nextErrors.discontinuationReason = 'Required';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const methodDef = selectedMethod;
    const parsedWeight = parseFloat(weight) || undefined;
    const parsedBpSys = parseInt(bpSys, 10) || undefined;
    const parsedBpDia = parseInt(bpDia, 10) || undefined;
    const parsedTemp = parseFloat(temperature) || undefined;
    const parsedPulse = parseInt(pulse, 10) || undefined;
    const parsedParity = parseInt(parityCount, 10) || 0;

    const newClient: Omit<FamilyPlanningClient, 'id'> = {
      patientId: selectedPatientId || `P-FP-${Date.now().toString().slice(-4)}`,
      clientNumber: clientNumber.trim(),
      patientName: name.trim(),
      age: parseInt(age, 10) || 24,
      gender,
      phone: phone.trim(),
      address: address.trim(),
      enrolledDate,

      clientCategory,
      previousMethod: previousMethod.trim() || (isRemoval ? methodDef.name : undefined),
      parity: `Para ${parsedParity}+0`,
      parityCount: parsedParity,
      survivingChildren: parseInt(survivingChildren, 10) || 0,
      maritalStatus,
      hivStatus,
      onArt: hivStatus === 'Positive' ? onArt : 'N/A',
      accompaniedByPartner,
      isEarlyPostpartum,

      weightKg: parsedWeight,
      bpSystolic: parsedBpSys,
      bpDiastolic: parsedBpDia,
      temperatureC: parsedTemp,
      pulseBpm: parsedPulse,
      lmpDate: lmpDate || undefined,
      pregnancyTestDone,
      pregnancyTestResult: pregnancyTestDone ? pregnancyTestResult : 'Not Done',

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
      counselingNotes:
        counselingNotes.trim() ||
        `Client enrolled on ${methodDef.shortName}. Informed choice verified. Baseline vitals: Weight ${
          parsedWeight || 'N/A'
        } kg, BP ${parsedBpSys || 'N/A'}/${parsedBpDia || 'N/A'} mmHg.${
          isRemoval && postRemovalPlan ? ` Post-removal plan: ${postRemovalPlan}.` : ''
        }${insertionFacilityOrDate ? ` Previous insertion: ${insertionFacilityOrDate}.` : ''}`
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
          aria-label="Back to Family Planning register"
          className="w-10 h-10 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] flex items-center justify-center text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <span className="text-[11px] font-bold text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#5b3fd0] dark:border-[#c4b5fd] rounded-[6px] px-2 py-0.5 whitespace-nowrap">
          MOH FP-REG-01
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
            Enroll client in FP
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

      {/* A. Identifiers and client category */}
      <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] px-3.5 py-3">
        <div className="flex items-center gap-2 mb-2.5">
          <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-xs font-bold flex items-center justify-center">
            A
          </span>
          <h3 className="text-[13px] font-bold text-[#0b0e1f] dark:text-white">
            Identifiers and client category
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-3 min-w-0">
            <label className={labelClass}>
              FP REGISTER CARD NO. <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
            </label>
            <input
              type="text"
              value={clientNumber}
              onChange={e => setClientNumber(e.target.value)}
              placeholder="FP/2026/0001"
              className={`${inputClass} font-mono font-bold tabular-nums`}
            />
            {errors.clientNumber && (
              <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                {errors.clientNumber}
              </div>
            )}
          </div>

          <div className="sm:col-span-3 min-w-0">
            <label className={labelClass}>CLIENT CATEGORY</label>
            <select
              value={clientCategory}
              onChange={e => handleClientCategoryChange(e.target.value as FpClientCategory)}
              className={inputClass}
            >
              <option value="New">New (Starting Contraception)</option>
              <option value="Revisit">Revisit (Routine Refill)</option>
              <option value="Restart">Restart (Returning &gt; 3m)</option>
              <option value="Removal">Removal (Walk-in for LARC Removal)</option>
            </select>
          </div>

          <div className="sm:col-span-3 min-w-0">
            <label className={labelClass}>ENROLLMENT DATE</label>
            <input
              type="date"
              value={enrolledDate}
              onChange={e => setEnrolledDate(e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>

          {(clientCategory === 'Revisit' || clientCategory === 'Restart' || clientCategory === 'Removal') && (
            <div className="sm:col-span-3 min-w-0">
              <label className={labelClass}>PREVIOUS METHOD (IF KNOWN)</label>
              <input
                type="text"
                value={previousMethod}
                onChange={e => setPreviousMethod(e.target.value)}
                placeholder="e.g. Depo-Provera, Jadelle"
                className={inputClass}
              />
            </div>
          )}
        </div>
      </section>

      {/* B. Client and reproductive demographics */}
      <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] px-3.5 py-3">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-xs font-bold flex items-center justify-center">
              B
            </span>
            <h3 className="text-[13px] font-bold text-[#0b0e1f] dark:text-white">
              Client and reproductive demographics
            </h3>
          </div>

          <div className="flex items-center gap-1 p-0.5 rounded-[9px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262]">
            {([
              ['existing', 'Select existing patient'],
              ['new', 'Enter new client']
            ] as const).map(([key, label]) => {
              const active = patientType === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setPatientType(key);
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
        {patientType === 'existing' && (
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
              CLIENT FULL NAME <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Agnes Chintengo"
              className={inputClass}
            />
            {errors.name && (
              <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                {errors.name}
              </div>
            )}
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>
              AGE (YRS) <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
            </label>
            <input
              type="number"
              min="10"
              value={age}
              onChange={e => setAge(e.target.value)}
              placeholder="24"
              className={`${inputClass} font-mono tabular-nums`}
            />
            {errors.age && (
              <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                {errors.age}
              </div>
            )}
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>SEX</label>
            <select
              value={gender}
              onChange={e => setGender(e.target.value as 'Female' | 'Male')}
              className={inputClass}
            >
              <option value="Female">Female</option>
              <option value="Male">Male</option>
            </select>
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

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>MARITAL STATUS</label>
            <select
              value={maritalStatus}
              onChange={e => setMaritalStatus(e.target.value as FpMaritalStatus)}
              className={inputClass}
            >
              <option value="Married">Married</option>
              <option value="Single">Single</option>
              <option value="Divorced">Divorced</option>
              <option value="Widow">Widow</option>
            </select>
          </div>

          <div className="sm:col-span-4 min-w-0">
            <label className={labelClass}>PHYSICAL ADDRESS / TA / VILLAGE</label>
            <input
              type="text"
              value={address}
              onChange={e => setAddress(e.target.value)}
              placeholder="Optional"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>TOTAL BIRTHS</label>
            <input
              type="number"
              min="0"
              value={parityCount}
              onChange={e => setParityCount(e.target.value)}
              placeholder="e.g. 2"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>LIVING CHILDREN</label>
            <input
              type="number"
              min="0"
              value={survivingChildren}
              onChange={e => setSurvivingChildren(e.target.value)}
              placeholder="e.g. 2"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>HIV STATUS</label>
            <select
              value={hivStatus}
              onChange={e => setHivStatus(e.target.value as FpHivStatus)}
              className={inputClass}
            >
              <option value="Negative">Negative</option>
              <option value="Positive">Positive</option>
              <option value="Unknown">Unknown</option>
            </select>
          </div>

          {hivStatus === 'Positive' && (
            <div className="sm:col-span-2 min-w-0">
              <label className={labelClass}>ON ART?</label>
              <select
                value={onArt}
                onChange={e => setOnArt(e.target.value as 'Yes' | 'No' | 'N/A')}
                className={inputClass}
              >
                <option value="Yes">Yes - On ART</option>
                <option value="No">No - Refer ART</option>
              </select>
            </div>
          )}

          <div className="sm:col-span-12 flex items-center gap-5 pt-1 flex-wrap">
            <button
              type="button"
              aria-pressed={accompaniedByPartner}
              onClick={() => setAccompaniedByPartner(!accompaniedByPartner)}
              className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer"
            >
              <span
                className={`w-5 h-5 rounded-[5px] border-2 flex items-center justify-center text-xs ${
                  accompaniedByPartner
                    ? 'border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                    : 'border-[#b9bfdc] dark:border-[#3a4180] bg-transparent'
                }`}
              >
                {accompaniedByPartner ? '✓' : ''}
              </span>
              <span>Accompanied by partner</span>
            </button>

            <button
              type="button"
              aria-pressed={isEarlyPostpartum}
              onClick={() => setIsEarlyPostpartum(!isEarlyPostpartum)}
              className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer"
            >
              <span
                className={`w-5 h-5 rounded-[5px] border-2 flex items-center justify-center text-xs ${
                  isEarlyPostpartum
                    ? 'border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                    : 'border-[#b9bfdc] dark:border-[#3a4180] bg-transparent'
                }`}
              >
                {isEarlyPostpartum ? '✓' : ''}
              </span>
              <span>Early postpartum (≤ 6 weeks)</span>
            </button>
          </div>
        </div>
      </section>

      {/* C. Baseline clinical vitals and pregnancy screening */}
      <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] px-3.5 py-3">
        <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-xs font-bold flex items-center justify-center">
              C
            </span>
            <h3 className="text-[13px] font-bold text-[#0b0e1f] dark:text-white">
              Baseline clinical vitals and pregnancy screening
            </h3>
          </div>
          {bpAssessment && (
            <span className={`text-xs font-bold tabular-nums ${bpAssessment.tone}`}>
              {bpAssessment.level} ({bpSys}/{bpDia} mmHg)
            </span>
          )}
        </div>

        {bpAssessment?.alert && (
          <div className="mb-2.5 px-3 py-2 rounded-[8px] border border-[#a15c00]/50 dark:border-[#fbbf24]/40 bg-[#a15c00]/5 dark:bg-[#fbbf24]/10 text-[#a15c00] dark:text-[#fbbf24] text-xs font-semibold">
            {bpAssessment.alert}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>
              WEIGHT (KG) <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
            </label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={weight}
              onChange={e => setWeight(e.target.value)}
              placeholder="58.0"
              className={`${inputClass} font-mono tabular-nums`}
            />
            {errors.weight && (
              <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                {errors.weight}
              </div>
            )}
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>
              BP SYSTOLIC <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
            </label>
            <input
              type="number"
              min="50"
              value={bpSys}
              onChange={e => setBpSys(e.target.value)}
              placeholder="118"
              className={`${inputClass} font-mono tabular-nums`}
            />
            {errors.bpSys && (
              <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                {errors.bpSys}
              </div>
            )}
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>
              BP DIASTOLIC <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
            </label>
            <input
              type="number"
              min="30"
              value={bpDia}
              onChange={e => setBpDia(e.target.value)}
              placeholder="76"
              className={`${inputClass} font-mono tabular-nums`}
            />
            {errors.bpDia && (
              <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                {errors.bpDia}
              </div>
            )}
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>BODY TEMP (°C)</label>
            <input
              type="number"
              step="0.1"
              value={temperature}
              onChange={e => setTemperature(e.target.value)}
              placeholder="36.6"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>PULSE (BPM)</label>
            <input
              type="number"
              value={pulse}
              onChange={e => setPulse(e.target.value)}
              placeholder="72"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className={labelClass}>LMP DATE</label>
            <input
              type="date"
              value={lmpDate}
              onChange={e => setLmpDate(e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div className="mt-2.5 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-between gap-3 flex-wrap">
          <span className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
            Pregnancy exclusion: confirm client is reasonably certain not pregnant prior to hormonal method or IUD insertion.
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-pressed={pregnancyTestDone}
              onClick={() => {
                const next = !pregnancyTestDone;
                setPregnancyTestDone(next);
                if (!next) setPregnancyTestResult('Not Done');
                else if (pregnancyTestResult === 'Not Done') setPregnancyTestResult('Negative');
              }}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer"
            >
              <span
                className={`w-5 h-5 rounded-[5px] border-2 flex items-center justify-center text-xs ${
                  pregnancyTestDone
                    ? 'border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                    : 'border-[#b9bfdc] dark:border-[#3a4180] bg-transparent'
                }`}
              >
                {pregnancyTestDone ? '✓' : ''}
              </span>
              <span>Urine hCG test done</span>
            </button>

            {pregnancyTestDone && (
              <select
                aria-label="Urine hCG test result"
                value={pregnancyTestResult}
                onChange={e => setPregnancyTestResult(e.target.value as any)}
                className="min-h-[34px] px-2.5 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-xs font-semibold"
              >
                <option value="Negative">Negative (Non-Pregnant)</option>
                <option value="Positive">Positive (Pregnant)</option>
                <option value="Not Done">Not Done</option>
              </select>
            )}
          </div>
        </div>
      </section>

      {/* D. Target contraceptive method and LARC details */}
      <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] px-3.5 py-3">
        <div className="flex items-center gap-2 mb-2.5 flex-wrap">
          <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-xs font-bold flex items-center justify-center">
            D
          </span>
          <h3 className="text-[13px] font-bold text-[#0b0e1f] dark:text-white">
            {isRemoval ? 'LARC removal device and context' : 'Assigned contraceptive method and notes'}
          </h3>
          <span className="ml-auto text-[11px] font-bold text-[#1d4ed8] dark:text-[#93c5fd] border border-[#1d4ed8]/60 dark:border-[#93c5fd]/60 rounded-[6px] px-2 py-0.5 whitespace-nowrap">
            {isRemoval ? 'Removal planned · no dispensing' : 'Registration only, no dispensing'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className={`${selectedMethod.supportsRemoval ? 'sm:col-span-5' : 'sm:col-span-6'} min-w-0`}>
            <label className={labelClass}>
              {isRemoval ? 'DEVICE TO BE REMOVED' : 'CONTRACEPTIVE METHOD (FROM INVENTORY)'}{' '}
              <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
            </label>
            {availableMethods.length === 0 ? (
              <select disabled value="" className={`${inputClass} opacity-60 cursor-not-allowed`}>
                <option value="">No Contraceptive items in Inventory</option>
              </select>
            ) : (
              <select
                value={methodId}
                onChange={e => setMethodId(e.target.value)}
                className={inputClass}
              >
                {availableMethods.map(m => {
                  const invItem = contraInventory.find(i => i.id === m.id);
                  const stock = invItem ? invItem.dispensaryStock + invItem.bulkStock : 0;
                  return (
                    <option key={m.id} value={m.id}>
                      [{m.category}] {m.name} ·{' '}
                      {stock > 0 ? `${stock} ${m.defaultUnit} in stock` : 'out of stock'}
                    </option>
                  );
                })}
              </select>
            )}
            {errors.methodId && (
              <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                {errors.methodId}
              </div>
            )}
            {availableMethods.length > 0 && (
              <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] mt-1">{selectedMethod.desc}</p>
            )}
          </div>

          {selectedMethod.supportsRemoval && (
            <div className="sm:col-span-3 min-w-0">
              <label className={labelClass}>LARC CLINICAL ACTION</label>
              <select
                value={larcAction}
                onChange={e => setLarcAction(e.target.value as 'Provide / Insertion' | 'Removal (RV)')}
                disabled={clientCategory === 'Removal'}
                className={inputClass}
              >
                {clientCategory !== 'Removal' && (
                  <option value="Provide / Insertion">Provide / Insertion</option>
                )}
                <option value="Removal (RV)">Removal (RV) Procedure</option>
              </select>
            </div>
          )}

          <div className={`${selectedMethod.supportsRemoval ? 'sm:col-span-4' : 'sm:col-span-6'} min-w-0`}>
            <label className={labelClass}>COUNSELING &amp; INFORMED CHOICE NOTES</label>
            <textarea
              rows={2}
              value={counselingNotes}
              onChange={e => setCounselingNotes(e.target.value)}
              placeholder="Informed choice verified, side effects discussed, MEC remarks"
              className="w-full min-h-[62px] px-2.5 py-2 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] resize-y"
            />
          </div>
        </div>

        {/* Quick clinical note tags */}
        <div className="flex items-center gap-1.5 flex-wrap mt-2">
          <span className="text-[11px] font-bold text-[#4a5072] dark:text-[#b4bad6]">Quick tags:</span>
          {[
            'Informed choice verified',
            'Explained bleeding changes',
            'Taught self-injection',
            'MEC BP checked',
            'Dual protection advised'
          ].map(tag => (
            <button
              key={tag}
              type="button"
              onClick={() => setCounselingNotes(prev => (prev ? `${prev}. ${tag}` : tag))}
              className="px-2 py-1 rounded-[6px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f0f2fa] dark:bg-[#1b2141] hover:border-[#5b3fd0] text-[11px] font-medium cursor-pointer"
            >
              + {tag}
            </button>
          ))}
        </div>

        {isRemoval && (
          <div className="mt-3 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262] grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-3 min-w-0">
              <label className={labelClass}>
                REMOVAL REASON <span className="text-[#be123c] dark:text-[#fb7185]">*</span>
              </label>
              <select
                value={discontinuationReason}
                onChange={e => setDiscontinuationReason(e.target.value)}
                className={inputClass}
              >
                <option value="">Select reason</option>
                {DISCONTINUATION_REASONS.map(r => (
                  <option key={r.code} value={r.label}>
                    {r.label}
                  </option>
                ))}
              </select>
              {errors.discontinuationReason && (
                <div className="text-[#be123c] dark:text-[#fb7185] text-[11px] font-semibold mt-0.5">
                  {errors.discontinuationReason}
                </div>
              )}
            </div>

            <div className="sm:col-span-3 min-w-0">
              <label className={labelClass}>PREVIOUS INSERTION SITE / DATE</label>
              <input
                type="text"
                value={insertionFacilityOrDate}
                onChange={e => setInsertionFacilityOrDate(e.target.value)}
                placeholder="e.g. Area 25 HC / Mar 2023"
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-3 min-w-0">
              <label className={labelClass}>POST-REMOVAL PLAN</label>
              <select
                value={postRemovalPlan}
                onChange={e => setPostRemovalPlan(e.target.value)}
                className={inputClass}
              >
                <option value="Counseling & Barrier / Trying to Conceive">
                  Counseling &amp; Barrier / Trying to Conceive
                </option>
                <option value="Switching to Depo-Provera">Switching to Depo-Provera (DMPA)</option>
                <option value="Switching to Sayana Press">Switching to Sayana Press (DMPA-SC)</option>
                <option value="Switching to Oral Pills">Switching to Oral Pills (POP/COC)</option>
                <option value="Using Dual Protection Condoms">Dual Protection Condoms</option>
                <option value="No Method / Abstinence">No Method / Abstinence</option>
              </select>
            </div>

            <div className="sm:col-span-3 min-w-0">
              <label className={labelClass}>SIDE EFFECTS MANAGEMENT</label>
              <select
                value={sideEffectsManagement}
                onChange={e => setSideEffectsManagement(e.target.value)}
                className={inputClass}
              >
                <option value="">None / Routine</option>
                {SIDE_EFFECTS_MANAGEMENT.map(s => (
                  <option key={s.code} value={s.label}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {contraInventory.length === 0 && (
          <div className="text-[#a15c00] dark:text-[#fbbf24] text-xs font-semibold mt-2">
            No Contraceptive items found in Inventory. Add items under Category &quot;Contraceptive&quot; in Inventory before enrolling.
          </div>
        )}
        {selectedMethodItem && (selectedMethodItem.dispensaryStock || 0) === 0 && (
          <div className="text-[#a15c00] dark:text-[#fbbf24] text-xs font-semibold mt-2">
            This contraceptive currently has 0 stock in the dispensary. Enrollment is allowed, and stock should be replenished before dispensing the first encounter.
          </div>
        )}
      </section>
    </form>
  );
}
