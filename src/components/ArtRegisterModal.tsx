import React, { useState, useEffect, useMemo } from 'react';
import { ArtClient, Patient, InventoryItem } from '../types';
import {
  UserPlus, X, ShieldCheck, Calendar, User, Phone, MapPin,
  CheckCircle2, Pill, Scale, FlaskConical, FileText, Heart,
  ChevronDown, ChevronUp, AlertCircle
} from 'lucide-react';
import { ART_REGIMENS } from '../utils/artUtils';
import { toast } from '../lib/toast';

interface ArtRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  patients: Patient[];
  artClients: ArtClient[];
  inventory?: InventoryItem[];
  onAddArtClient: (client: Omit<ArtClient, 'id'>) => void;
}

type Section = 'demographics' | 'initiation_status' | 'confirmatory' | 'treatment_hx' | 'baseline_labs' | 'regimen';

const SECTION_CONFIG: { key: Section; label: string; icon: React.ReactNode; color: string }[] = [
  { key: 'demographics',      label: '1. Patient / Guardian Details',         icon: <User className="w-3.5 h-3.5" />,          color: 'purple' },
  { key: 'initiation_status', label: '2. Status at ART Initiation',           icon: <Heart className="w-3.5 h-3.5" />,          color: 'rose' },
  { key: 'confirmatory',      label: '3. Confirmatory HIV Test & Education',   icon: <ShieldCheck className="w-3.5 h-3.5" />,    color: 'teal' },
  { key: 'treatment_hx',      label: '4. Treatment History',                  icon: <FileText className="w-3.5 h-3.5" />,       color: 'amber' },
  { key: 'baseline_labs',     label: '5. Baseline Lab Results (ART Initiation)', icon: <FlaskConical className="w-3.5 h-3.5" />, color: 'blue' },
  { key: 'regimen',           label: '6. Assigned ART Regimen',               icon: <Pill className="w-3.5 h-3.5" />,           color: 'emerald' },
];

const colorMap: Record<string, string> = {
  purple:  'bg-purple-50/60 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800 text-purple-800 dark:text-purple-200',
  rose:    'bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200',
  teal:    'bg-teal-50/60 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200',
  amber:   'bg-amber-50/60 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200',
  blue:    'bg-blue-50/60 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200',
  emerald: 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200',
};

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] tracking-wide mb-0.5">
      {children}{required && <span className="text-rose-500 ml-0.5">*</span>}
    </label>
  );
}

function Input({ value, onChange, placeholder, type = 'text', required, className = '', readOnly }: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string;
  required?: boolean; className?: string; readOnly?: boolean;
}) {
  return (
    <input
      type={type}
      required={required}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      readOnly={readOnly}
      className={`w-full px-2.5 py-1.5 text-xs bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] ${readOnly ? 'opacity-70 cursor-default' : ''} ${className}`}
    />
  );
}

function Select({ value, onChange, children, className = '' }: {
  value: string; onChange: (v: string) => void; children: React.ReactNode; className?: string;
}) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className={`w-full px-2.5 py-1.5 text-xs bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] ${className}`}
    >
      {children}
    </select>
  );
}

function DateResult({ label, date, setDate, result, setResult, resultPlaceholder = 'Result' }: {
  label: string; date: string; setDate: (v: string) => void;
  result: string; setResult: (v: string) => void; resultPlaceholder?: string;
}) {
  return (
    <div className="p-2 bg-white dark:bg-[#151a33] rounded-[8px] border border-[#d9dcee] dark:border-[#2c3262] space-y-1">
      <span className="text-[10px] font-bold text-[#1a1d33] dark:text-[#e8eaf6]">{label}</span>
      <div className="grid grid-cols-2 gap-1.5">
        <div>
          <FieldLabel>Result</FieldLabel>
          <Input value={result} onChange={setResult} placeholder={resultPlaceholder} />
        </div>
        <div>
          <FieldLabel>Date</FieldLabel>
          <Input type="date" value={date} onChange={setDate} />
        </div>
      </div>
    </div>
  );
}

export default function ArtRegisterModal({ isOpen, onClose, patients, artClients, inventory = [], onAddArtClient }: ArtRegisterModalProps) {

  // ── Patient source ───────────────────────────────────────────────────
  const [patientSource, setPatientSource] = useState<'existing' | 'new'>('existing');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [openSections, setOpenSections] = useState<Record<Section, boolean>>({
    demographics: true, initiation_status: true, confirmatory: false,
    treatment_hx: false, baseline_labs: false, regimen: true,
  });

  // ── Section 1: Demographics & Guardian ──────────────────────────────
  const [artNumber, setArtNumber] = useState('');
  const [childHccNo, setChildHccNo] = useState('');
  const [enrollmentType, setEnrollmentType] = useState<'new_initiation' | 'transfer_in'>('new_initiation');
  const [transferInDate, setTransferInDate] = useState('');
  const [transferFromFacility, setTransferFromFacility] = useState('');

  const [patientName, setPatientName] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Female');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [age, setAge] = useState('');
  const [ageAtArtStart, setAgeAtArtStart] = useState('');
  const [artStartDate, setArtStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianRelation, setGuardianRelation] = useState('');
  const [agreesToFup, setAgreesToFup] = useState(true);

  // ── Section 2: Status at ART Initiation ─────────────────────────────
  const [hivRelatedDiseases, setHivRelatedDiseases] = useState('');
  const [whoStageInit, setWhoStageInit] = useState<'1' | '2' | '3' | '4' | 'P-WHO'>('1');
  const [tbStatusAtArtInit, setTbStatusAtArtInit] = useState<'never_over_2yrs' | 'last_2yrs' | 'current'>('never_over_2yrs');
  const [baselineHeightCm, setBaselineHeightCm] = useState('');
  const [baselineWeight, setBaselineWeight] = useState('');
  const [kaposisSarcoma, setKaposisSarcoma] = useState<'N' | 'Y'>('N');
  const [pregnantOrBreastfeedingInit, setPregnantOrBreastfeedingInit] = useState<'N' | 'Preg' | 'Bf'>('N');

  // ── Section 3: Confirmatory HIV Test & Education ─────────────────────
  const [confirmatoryFacility, setConfirmatoryFacility] = useState('');
  const [confirmatoryLinkId, setConfirmatoryLinkId] = useState('');
  const [confirmatoryTestDate, setConfirmatoryTestDate] = useState('');
  const [confirmatoryTestType, setConfirmatoryTestType] = useState<'Rapid' | 'PCR'>('Rapid');
  const [artEducationDone, setArtEducationDone] = useState(false);
  const [artEducationDate, setArtEducationDate] = useState('');

  // ── Section 4: Treatment History ────────────────────────────────────
  const [otherArvsName, setOtherArvsName] = useState('');
  const [otherArvsStartDate, setOtherArvsStartDate] = useState('');
  const [artReg1, setArtReg1] = useState('');
  const [artReg1StartDate, setArtReg1StartDate] = useState('');
  const [artReg2, setArtReg2] = useState('');
  const [artReg2StartDate, setArtReg2StartDate] = useState('');
  const [tbRegimenHistory, setTbRegimenHistory] = useState('');
  const [tbRegimenStartDate, setTbRegimenStartDate] = useState('');

  // ── Section 5: Baseline Labs ─────────────────────────────────────────
  const [baselineCd4, setBaselineCd4] = useState('');
  const [baselineCd4Date, setBaselineCd4Date] = useState('');
  const [baselineTbXpert, setBaselineTbXpert] = useState('');
  const [baselineTbXpertDate, setBaselineTbXpertDate] = useState('');
  const [baselineUrineLam, setBaselineUrineLam] = useState('');
  const [baselineUrineLamDate, setBaselineUrineLamDate] = useState('');
  const [baselineCrAg, setBaselineCrAg] = useState('');
  const [baselineCrAgDate, setBaselineCrAgDate] = useState('');

  // ── Section 6: Assigned Regimen ──────────────────────────────────────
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

  // ── Auto ART Number ──────────────────────────────────────────────────
  useEffect(() => {
    if (isOpen && !artNumber) {
      const year = new Date().getFullYear();
      const count = artClients.length + 101;
      setArtNumber(`ART/${year}/${String(count).padStart(4, '0')}`);
    }
  }, [isOpen, artClients.length, artNumber]);

  // ── Auto-calc age from DOB ───────────────────────────────────────────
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

  // ── Auto-calc age at ART start ───────────────────────────────────────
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

  // ── Select existing patient ──────────────────────────────────────────
  const handleExistingPatientSelect = (patId: string) => {
    setSelectedPatientId(patId);
    const pat = patients.find(p => p.id === patId);
    if (pat) {
      setPatientName(pat.name);
      setGender(pat.gender === 'Female' ? 'Female' : 'Male');
      setAge(String(pat.age));
      setPhone(pat.phone || '');
      setAddress(pat.address || '');
      if (pat.dob) setDateOfBirth(pat.dob);
      if (pat.nextOfKinName) setGuardianName(pat.nextOfKinName);
      if (pat.nextOfKinPhone) setGuardianPhone(pat.nextOfKinPhone);
    }
  };

  const toggleSection = (key: Section) =>
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (arvInventory.length === 0) {
      toast.warning('Cannot register client: No Antiretroviral medicines found in Inventory. Please add ARVs in the Inventory module first.');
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
      age: parseInt(age) || 30,
      gender,
      phone: phone.trim() || 'N/A',
      address: address.trim() || undefined,
      artStartDate,
      enrolledDate: artStartDate,
      ageAtArtStart: parseInt(ageAtArtStart) || undefined,
      enrollmentType,
      transferInDate: enrollmentType === 'transfer_in' ? transferInDate : undefined,
      transferFromFacility: enrollmentType === 'transfer_in' ? transferFromFacility : undefined,
      childHccNo: childHccNo.trim() || undefined,
      agreesToFup,

      // Guardian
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

      // Assigned Regimen (no medicines issued at registration)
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

    onAddArtClient(newClient);
    onClose();
  };

  const sectionHeader = (key: Section, label: string, icon: React.ReactNode, color: string) => (
    <button
      type="button"
      onClick={() => toggleSection(key)}
      className={`w-full flex items-center justify-between px-3 py-1.5 rounded-[10px] border font-bold text-xs cursor-pointer transition-colors ${colorMap[color]}`}
    >
      <span className="flex items-center gap-1.5">{icon}{label}</span>
      {openSections[key] ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">

        {/* Header */}
        <div className="px-4 py-3 bg-[#f0f2fa] dark:bg-[#1b2141] border-b border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[10px] bg-[#7c5cf0] text-white flex items-center justify-center shadow-xs">
              <UserPlus className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#1a1d33] dark:text-white">Register ART Client — MoH Yellow Card (Version 9)</h3>
              <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">Complete enrollment sections. Medicines are dispensed via Log Visit.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white hover:bg-white/70 dark:hover:bg-[#151a33] rounded-[8px] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-3.5 overflow-y-auto flex-1 space-y-3 text-xs">
            {/* Top Bar: Patient Source + ART Numbers */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-end p-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
              <div className="lg:col-span-4 space-y-1.5">
                <div className="flex gap-1.5">
                  {(['existing', 'new'] as const).map(src => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => {
                        setPatientSource(src);
                        if (src === 'new') { setSelectedPatientId(''); setPatientName(''); setPhone(''); }
                      }}
                      className={`flex-1 py-1.5 px-2.5 rounded-[8px] font-bold border transition-colors cursor-pointer text-center text-[11px] ${
                        patientSource === src
                          ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border-[#7c5cf0]'
                          : 'bg-white dark:bg-[#151a33] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'
                      }`}
                    >
                      {src === 'existing' ? 'Existing Patient' : 'New Patient'}
                    </button>
                  ))}
                </div>
                {patientSource === 'existing' && (
                  <Select value={selectedPatientId} onChange={handleExistingPatientSelect}>
                    <option value="">-- Choose master patient record --</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.gender}, {p.age} yrs, {p.phone || 'N/A'})</option>
                    ))}
                  </Select>
                )}
              </div>

              <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <FieldLabel required>ART Reg No.</FieldLabel>
                  <Input value={artNumber} onChange={setArtNumber} className="font-mono font-bold text-[#5b3fd0] dark:text-[#c4b5fd]" />
                </div>
                <div>
                  <FieldLabel>Child HCC No.</FieldLabel>
                  <Input value={childHccNo} onChange={setChildHccNo} placeholder="HCC-..." />
                </div>
                <div>
                  <FieldLabel required>Enrollment Type</FieldLabel>
                  <Select value={enrollmentType} onChange={v => setEnrollmentType(v as any)}>
                    <option value="new_initiation">New Initiation</option>
                    <option value="transfer_in">Transfer In</option>
                  </Select>
                </div>
                <div>
                  <FieldLabel required>ART Start Date</FieldLabel>
                  <Input type="date" value={artStartDate} onChange={setArtStartDate} />
                </div>
                {enrollmentType === 'transfer_in' && (
                  <>
                    <div>
                      <FieldLabel>Transfer-In Date</FieldLabel>
                      <Input type="date" value={transferInDate} onChange={setTransferInDate} />
                    </div>
                    <div className="col-span-2 sm:col-span-3">
                      <FieldLabel>Transferred From (Facility)</FieldLabel>
                      <Input value={transferFromFacility} onChange={setTransferFromFacility} placeholder="e.g. Bwaila Hospital ART Clinic" />
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Two-Column Main Sections */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
              {/* LEFT COLUMN: Section 1 + Optional Sections 3 & 4 */}
              <div className="space-y-2.5">
                {sectionHeader('demographics', '1. Patient / Guardian Details', <User className="w-3.5 h-3.5" />, 'purple')}
                {openSections.demographics && (
                  <div className="p-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="col-span-2">
                        <FieldLabel required>Patient Full Name</FieldLabel>
                        <Input required value={patientName} onChange={setPatientName} placeholder="e.g. Grace Banda" />
                      </div>
                      <div>
                        <FieldLabel required>Sex</FieldLabel>
                        <Select value={gender} onChange={v => setGender(v as any)}>
                          <option value="Female">Female (F)</option>
                          <option value="Male">Male (M)</option>
                          <option value="Other">Other</option>
                        </Select>
                      </div>
                      <div>
                        <FieldLabel>Date of Birth</FieldLabel>
                        <Input type="date" value={dateOfBirth} onChange={setDateOfBirth} />
                      </div>
                      <div>
                        <FieldLabel>Age (yrs)</FieldLabel>
                        <Input type="number" value={age} onChange={setAge} placeholder="30" className="font-mono text-center" />
                      </div>
                      <div>
                        <FieldLabel>Age at Init.</FieldLabel>
                        <Input value={ageAtArtStart} onChange={setAgeAtArtStart} placeholder="e.g. 28" readOnly={!!dateOfBirth && !!artStartDate} className="font-mono text-center" />
                      </div>
                      <div>
                        <FieldLabel>Phone</FieldLabel>
                        <Input type="tel" value={phone} onChange={setPhone} placeholder="099..." className="font-mono" />
                      </div>
                      <div>
                        <FieldLabel>Address</FieldLabel>
                        <Input value={address} onChange={setAddress} placeholder="Village / TA" />
                      </div>
                    </div>

                    <div className="border-t border-[#d9dcee] dark:border-[#2c3262] pt-2 space-y-1.5">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div>
                          <FieldLabel>Guardian Name</FieldLabel>
                          <Input value={guardianName} onChange={setGuardianName} placeholder="Full name" />
                        </div>
                        <div>
                          <FieldLabel>Guardian Phone</FieldLabel>
                          <Input type="tel" value={guardianPhone} onChange={setGuardianPhone} placeholder="07..." className="font-mono" />
                        </div>
                        <div>
                          <FieldLabel>Relation</FieldLabel>
                          <Select value={guardianRelation} onChange={setGuardianRelation}>
                            <option value="">-- Select --</option>
                            <option value="Spouse">Spouse / Partner</option>
                            <option value="Parent">Parent</option>
                            <option value="Child">Child</option>
                            <option value="Sibling">Sibling</option>
                            <option value="Friend">Friend</option>
                            <option value="Other">Other</option>
                          </Select>
                        </div>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer text-[11px] text-[#1a1d33] dark:text-[#e8eaf6]">
                        <input type="checkbox" checked={agreesToFup}
                          onChange={e => setAgreesToFup(e.target.checked)}
                          className="rounded accent-[#7c5cf0]" />
                        <span className="font-medium">Patient / Guardian agrees to follow-up (FUP)</span>
                      </label>
                    </div>
                  </div>
                )}

                {sectionHeader('confirmatory', '3. Confirmatory HIV Test & Education', <ShieldCheck className="w-3.5 h-3.5" />, 'teal')}
                {openSections.confirmatory && (
                  <div className="p-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="sm:col-span-2">
                        <FieldLabel>Testing Facility</FieldLabel>
                        <Input value={confirmatoryFacility} onChange={setConfirmatoryFacility} placeholder="e.g. Bwaila Hospital" />
                      </div>
                      <div>
                        <FieldLabel>Link ID</FieldLabel>
                        <Input value={confirmatoryLinkId} onChange={setConfirmatoryLinkId} placeholder="Link-ID" className="font-mono" />
                      </div>
                      <div>
                        <FieldLabel>Test Date</FieldLabel>
                        <Input type="date" value={confirmatoryTestDate} onChange={setConfirmatoryTestDate} />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <FieldLabel>Test Modality</FieldLabel>
                        <div className="flex gap-1.5">
                          {(['Rapid', 'PCR'] as const).map(v => (
                            <button key={v} type="button" onClick={() => setConfirmatoryTestType(v)}
                              className={`flex-1 py-1 rounded-[6px] text-xs font-bold border cursor-pointer transition-colors ${confirmatoryTestType === v
                                ? 'bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-300 dark:border-teal-700'
                                : 'bg-white dark:bg-[#151a33] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'}`}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex-1">
                        <FieldLabel>ART Education</FieldLabel>
                        <div className="flex gap-1.5">
                          {([true, false] as const).map(v => (
                            <button key={String(v)} type="button" onClick={() => setArtEducationDone(v)}
                              className={`flex-1 py-1 rounded-[6px] text-xs font-bold border cursor-pointer transition-colors ${artEducationDone === v
                                ? 'bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-300 dark:border-teal-700'
                                : 'bg-white dark:bg-[#151a33] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'}`}
                            >
                              {v ? 'Yes' : 'No'}
                            </button>
                          ))}
                        </div>
                      </div>
                      {artEducationDone && (
                        <div className="flex-1">
                          <FieldLabel>Education Date</FieldLabel>
                          <Input type="date" value={artEducationDate} onChange={setArtEducationDate} />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {sectionHeader('treatment_hx', '4. Treatment History (Previous ARVs & TB)', <FileText className="w-3.5 h-3.5" />, 'amber')}
                {openSections.treatment_hx && (
                  <div className="p-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-1.5">
                    {[
                      { label: 'Other ARVs', name: otherArvsName, setName: setOtherArvsName, date: otherArvsStartDate, setDate: setOtherArvsStartDate, namePh: 'e.g. Nevirapine (NVP)' },
                      { label: 'ART Regimen 1', name: artReg1, setName: setArtReg1, date: artReg1StartDate, setDate: setArtReg1StartDate, namePh: 'e.g. TDF + 3TC + EFV (15A)' },
                      { label: 'ART Regimen 2', name: artReg2, setName: setArtReg2, date: artReg2StartDate, setDate: setArtReg2StartDate, namePh: 'e.g. AZT + 3TC + LPV/r (5A)' },
                      { label: 'TB Regimen', name: tbRegimenHistory, setName: setTbRegimenHistory, date: tbRegimenStartDate, setDate: setTbRegimenStartDate, namePh: 'e.g. 2RHZE / 4RH' },
                    ].map(({ label, name, setName, date, setDate, namePh }) => (
                      <div key={label} className="grid grid-cols-3 gap-2 items-end p-1.5 bg-white dark:bg-[#151a33] rounded-[8px] border border-[#d9dcee] dark:border-[#2c3262]">
                        <div className="col-span-2">
                          <FieldLabel>{label}</FieldLabel>
                          <Input value={name} onChange={setName} placeholder={namePh} />
                        </div>
                        <div>
                          <FieldLabel>Start Date</FieldLabel>
                          <Input type="date" value={date} onChange={setDate} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* RIGHT COLUMN: Section 2 + Section 6 + Optional Section 5 */}
              <div className="space-y-2.5">
                {sectionHeader('initiation_status', '2. Status at ART Initiation', <Heart className="w-3.5 h-3.5" />, 'rose')}
                {openSections.initiation_status && (
                  <div className="p-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2">
                    <div>
                      <FieldLabel>HIV-Related Diseases / OI at Initiation</FieldLabel>
                      <Input value={hivRelatedDiseases} onChange={setHivRelatedDiseases} placeholder="e.g. PCP, Candidiasis, Cryptococcal meningitis..." />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div>
                        <FieldLabel>WHO Stage</FieldLabel>
                        <Select value={whoStageInit} onChange={v => setWhoStageInit(v as any)}>
                          <option value="1">Stage 1</option>
                          <option value="2">Stage 2</option>
                          <option value="3">Stage 3</option>
                          <option value="4">Stage 4</option>
                          <option value="P-WHO">P-WHO (Paediatric)</option>
                        </Select>
                      </div>
                      <div>
                        <FieldLabel>TB Status</FieldLabel>
                        <Select value={tbStatusAtArtInit} onChange={v => setTbStatusAtArtInit(v as any)}>
                          <option value="never_over_2yrs">Never / &gt;2 yrs</option>
                          <option value="last_2yrs">Last 2 Years</option>
                          <option value="current">Current (Active TB)</option>
                        </Select>
                      </div>
                      <div>
                        <FieldLabel>Height (cm)</FieldLabel>
                        <Input type="number" value={baselineHeightCm} onChange={setBaselineHeightCm} placeholder="165" className="font-mono text-center" />
                      </div>
                      <div>
                        <FieldLabel required>Weight (kg)</FieldLabel>
                        <Input type="number" required value={baselineWeight} onChange={setBaselineWeight} placeholder="65.0" className="font-mono text-center" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <FieldLabel>KS (Kaposi&apos;s Sarcoma)</FieldLabel>
                        <div className="flex gap-1.5">
                          {(['N', 'Y'] as const).map(v => (
                            <button key={v} type="button" onClick={() => setKaposisSarcoma(v)}
                              className={`flex-1 py-1 rounded-[6px] text-xs font-bold border cursor-pointer transition-colors ${kaposisSarcoma === v
                                ? (v === 'Y' ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700'
                                  : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700')
                                : 'bg-white dark:bg-[#151a33] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'}`}
                            >
                              {v === 'Y' ? 'Yes (KS+)' : 'No (KS-)'}
                            </button>
                          ))}
                        </div>
                      </div>
                      {gender === 'Female' && (
                        <div>
                          <FieldLabel>Pregnancy / Breastfeeding</FieldLabel>
                          <div className="flex gap-1">
                            {([['N', 'No BF'], ['Preg', 'Pregnant'], ['Bf', 'BF']] as const).map(([v, lbl]) => (
                              <button key={v} type="button" onClick={() => setPregnantOrBreastfeedingInit(v)}
                                className={`flex-1 py-1 rounded-[6px] text-[10px] font-bold border cursor-pointer transition-colors ${pregnantOrBreastfeedingInit === v
                                  ? 'bg-pink-100 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 border-pink-300 dark:border-pink-700'
                                  : 'bg-white dark:bg-[#151a33] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'}`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {sectionHeader('regimen', '6. Assigned ART Regimen', <Pill className="w-3.5 h-3.5" />, 'emerald')}
                {openSections.regimen && (
                  <div className="p-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2">
                    <div className="p-2 bg-blue-50/80 dark:bg-blue-950/40 rounded-[8px] border border-blue-200 dark:border-blue-800 text-[11px] text-blue-800 dark:text-blue-200 flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-blue-600" />
                      <span><strong>Registration Only:</strong> Medicines are dispensed when you click <strong>Log Visit</strong> on the client&apos;s file.</span>
                    </div>
                    <div>
                      <FieldLabel required>Assigned ART Regimen (From Inventory)</FieldLabel>
                      {arvInventory.length === 0 ? (
                        <div className="space-y-1">
                          <Select value="" onChange={() => {}} className="font-bold text-[#4a5072] cursor-not-allowed">
                            <option value="">-- No Antiretrovirals in Inventory --</option>
                          </Select>
                          <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                            No ARVs in inventory. Please add them under Category: Antiretroviral in Inventory.
                          </p>
                        </div>
                      ) : (
                        <Select value={selectedRegimenCode} onChange={setSelectedRegimenCode} className="font-bold">
                          {arvInventory.map(item => (
                            <option key={item.id} value={item.code || item.id}>
                              {item.code ? `[${item.code}] ` : ''}{item.name} {item.genericName ? `(${item.genericName})` : ''} - Stock: {item.dispensaryStock + item.bulkStock} {item.dispensingUnit || item.unit || 'units'}
                            </option>
                          ))}
                        </Select>
                      )}
                    </div>
                    <div>
                      <FieldLabel>Registration Notes</FieldLabel>
                      <input
                        type="text"
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        placeholder="Additional clinical context or referral notes..."
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                      />
                    </div>
                  </div>
                )}

                {sectionHeader('baseline_labs', '5. Baseline Lab Results (ART Initiation)', <FlaskConical className="w-3.5 h-3.5" />, 'blue')}
                {openSections.baseline_labs && (
                  <div className="p-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <DateResult label="CD4 Count" result={baselineCd4} setResult={setBaselineCd4} date={baselineCd4Date} setDate={setBaselineCd4Date} resultPlaceholder="e.g. 350 cells/µL" />
                    <DateResult label="TB GeneXpert (Xpert MTB/RIF)" result={baselineTbXpert} setResult={setBaselineTbXpert} date={baselineTbXpertDate} setDate={setBaselineTbXpertDate} resultPlaceholder="Detected / Not Detected" />
                    <DateResult label="Urine LAM (LF-LAM)" result={baselineUrineLam} setResult={setBaselineUrineLam} date={baselineUrineLamDate} setDate={setBaselineUrineLamDate} resultPlaceholder="Positive / Negative" />
                    <DateResult label="Serum / CSF CrAg" result={baselineCrAg} setResult={setBaselineCrAg} date={baselineCrAgDate} setDate={setBaselineCrAgDate} resultPlaceholder="Positive / Negative" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pinned Actions Footer */}
          <div className="px-4 py-2.5 bg-[#f0f2fa] dark:bg-[#1b2141] border-t border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-end gap-2 shrink-0">
            <button type="button" onClick={onClose}
              className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-white dark:hover:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-semibold cursor-pointer">
              Cancel
            </button>
            <button type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold cursor-pointer shadow-xs active:scale-98">
              <CheckCircle2 className="w-4 h-4" />
              <span>Enroll Patient in ART</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
