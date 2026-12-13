import React, { useState, useEffect, useMemo } from 'react';
import { 
  Patient, 
  DestinationQueue,
  VisitType,
  VisitPriority,
  PaymentScheme,
  Vitals, 
  InsuranceProvider, 
  ArtClient, 
  ArtVisit, 
  FamilyPlanningClient, 
  FamilyPlanningVisit,
  ClinicSettings,
  InventoryItem 
} from '../types';
import { resolveItemTariffPrice, calculateCopayAndClaim } from '../utils/tariffEngine';
import { 
  UserPlus, 
  Activity, 
  ChevronRight, 
  User, 
  PlusCircle, 
  Gauge, 
  Thermometer, 
  Heart, 
  Scale, 
  Compass, 
  Clock,
  CheckCircle,
  AlertTriangle,
  Search,
  ShieldCheck,
  Building2,
  Coins,
  HeartHandshake,
  Pill,
  Syringe,
  Printer,
  Eye,
  QrCode,
  Barcode,
  Users,
  UserCheck,
  X,
  Save,
  MapPin,
  Phone,
  Stethoscope,
  FlaskConical,
  ArrowRight,
  RotateCcw
} from 'lucide-react';
import ArtClinicManager from './ArtClinicManager';
import FamilyPlanningManager from './FamilyPlanningManager';
import PatientStickerModal from './PatientStickerModal';
import AllPatientsDirectoryPage from './AllPatientsDirectoryPage';
import { Button, Input, Select, Badge, Card, ClinicalAlert } from './ui';

interface NurseTriageProps {
  patients: Patient[];
  vitals: Vitals[];
  clinicSettings?: ClinicSettings;
  onRegisterPatient: (patient: Omit<Patient, 'id' | 'registeredAt' | 'status'> & { status?: Patient['status'] }) => Patient | void;
  onRecordVitals: (vitals: Omit<Vitals, 'id' | 'recordedAt'>) => void;
  onInitiateTriage: (patientId: string, options?: { destinationQueue?: DestinationQueue; visitType?: VisitType; priority?: VisitPriority }) => Patient | void;
  insuranceProviders?: InsuranceProvider[];
  artClients?: ArtClient[];
  artVisits?: ArtVisit[];
  onAddArtClient?: (client: Omit<ArtClient, 'id'>) => void;
  onUpdateArtClient?: (client: ArtClient) => void;
  onAddArtVisit?: (visit: Omit<ArtVisit, 'id'>) => void;
  fpClients?: FamilyPlanningClient[];
  fpVisits?: FamilyPlanningVisit[];
  onAddFpClient?: (client: Omit<FamilyPlanningClient, 'id'>) => void;
  onUpdateFpClient?: (client: FamilyPlanningClient) => void;
  onAddFpVisit?: (visit: Omit<FamilyPlanningVisit, 'id'>) => void;
  currency?: string;
  clinicName?: string;
  inventory?: InventoryItem[];
  activeTabProp?: 'register' | 'waiting_triage' | 'completed_vitals' | 'art' | 'family_planning' | 'all_patients';
  onActiveTabChange?: (tab: string) => void;
  initialSearchQuery?: string;
}

export default function NurseTriage({ 
  patients, 
  vitals, 
  onRegisterPatient, 
  onRecordVitals, 
  onInitiateTriage,
  insuranceProviders = [],
  artClients = [],
  artVisits = [],
  onAddArtClient = () => {},
  onUpdateArtClient = () => {},
  onAddArtVisit = () => {},
  fpClients = [],
  fpVisits = [],
  clinicSettings,
  onAddFpClient = () => {},
  onUpdateFpClient = () => {},
  onAddFpVisit = () => {},
  inventory = [],
  currency = 'MWK',
  clinicName = 'MediCore OPD Clinic',
  activeTabProp,
  onActiveTabChange,
  initialSearchQuery
}: NurseTriageProps) {
  // Tabs
  type NurseTabKey = 'register' | 'waiting_triage' | 'completed_vitals' | 'art' | 'family_planning' | 'all_patients';
  const [internalActiveTab, setInternalActiveTab] = useState<NurseTabKey>(activeTabProp || 'register');
  const activeTab: NurseTabKey = activeTabProp ?? internalActiveTab;

  const setActiveTab = (nextTab: NurseTabKey) => {
    setInternalActiveTab(nextTab);
    onActiveTabChange?.(nextTab);
  };

  // Search Existing Patients State
  const [existingSearchQuery, setExistingSearchQuery] = useState('');
  const [submittedSearchQuery, setSubmittedSearchQuery] = useState('');

  const handleFindPatient = () => {
    setSubmittedSearchQuery(existingSearchQuery.trim());
  };

  // Patient View & A8 Sticker Modal State
  const [viewingPatient, setViewingPatient] = useState<Patient | null>(null);
  const [isStickerModalOpen, setIsStickerModalOpen] = useState<boolean>(false);
  const [justRegisteredPatient, setJustRegisteredPatient] = useState<Patient | null>(null);

  const handleOpenPatientSticker = (patient: Patient) => {
    setViewingPatient(patient);
    setIsStickerModalOpen(true);
  };

  // Registration Form State (Adapted Revised Reception Workflow)
  const DRAFT_STORAGE_KEY = 'opd_registration_draft_v2';
  const [regFirstName, setRegFirstName] = useState('');
  const [regSurname, setRegSurname] = useState('');
  const [regDob, setRegDob] = useState('');
  const [regAge, setRegAge] = useState('');
  const [regAgeUnit, setRegAgeUnit] = useState<'years' | 'months'>('years');
  const [regGender, setRegGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [regPhone, setRegPhone] = useState('');
  const [regAltPhone, setRegAltPhone] = useState('');
  const [regAreaVillage, setRegAreaVillage] = useState('');
  const [regTraditionalAuthority, setRegTraditionalAuthority] = useState('');
  const [regNearestLandmark, setRegNearestLandmark] = useState('');
  const [regNokName, setRegNokName] = useState('');
  const [regNokRelation, setRegNokRelation] = useState('');
  const [regNokPhone, setRegNokPhone] = useState('');
  const [regNokSamePhone, setRegNokSamePhone] = useState(false);
  const [regNoNokAvailable, setRegNoNokAvailable] = useState(false);
  const [regDestinationQueue, setRegDestinationQueue] = useState<DestinationQueue>('consultation');
  const [regVisitType, setRegVisitType] = useState<VisitType>('New visit');
  const [regPriority, setRegPriority] = useState<VisitPriority>('routine');
  const [regPaymentScheme, setRegPaymentScheme] = useState<PaymentScheme>('cash');
  const [regInsuranceProviderId, setRegInsuranceProviderId] = useState<string>('INS-CASH');
  const [regInsurancePolicyNumber, setRegInsurancePolicyNumber] = useState<string>('');
  const [regConsentData, setRegConsentData] = useState<boolean>(true);
  const [regConsentSms, setRegConsentSms] = useState<boolean>(false);
  const [regStep, setRegStep] = useState<1 | 2>(1);
  const [regMessage, setRegMessage] = useState('');
  const [regError, setRegError] = useState('');

  // Restore saved draft if available
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const d = JSON.parse(saved);
        if (d.regFirstName) setRegFirstName(d.regFirstName);
        if (d.regSurname) setRegSurname(d.regSurname);
        if (d.regDob) setRegDob(d.regDob);
        if (d.regAge) setRegAge(d.regAge);
        if (d.regAgeUnit) setRegAgeUnit(d.regAgeUnit);
        if (d.regGender) setRegGender(d.regGender);
        if (d.regPhone) setRegPhone(d.regPhone);
        if (d.regAltPhone) setRegAltPhone(d.regAltPhone);
        if (d.regAreaVillage) setRegAreaVillage(d.regAreaVillage);
        if (d.regTraditionalAuthority) setRegTraditionalAuthority(d.regTraditionalAuthority);
        if (d.regNearestLandmark) setRegNearestLandmark(d.regNearestLandmark);
        if (d.regNokName) setRegNokName(d.regNokName);
        if (d.regNokRelation) setRegNokRelation(d.regNokRelation);
        if (d.regNokPhone) setRegNokPhone(d.regNokPhone);
        if (typeof d.regNokSamePhone === 'boolean') setRegNokSamePhone(d.regNokSamePhone);
        if (typeof d.regNoNokAvailable === 'boolean') setRegNoNokAvailable(d.regNoNokAvailable);
        if (d.regDestinationQueue) setRegDestinationQueue(d.regDestinationQueue);
        if (d.regVisitType) setRegVisitType(d.regVisitType);
        if (d.regPriority) setRegPriority(d.regPriority);
        if (d.regPaymentScheme) setRegPaymentScheme(d.regPaymentScheme);
        if (d.regInsuranceProviderId) setRegInsuranceProviderId(d.regInsuranceProviderId);
        if (d.regInsurancePolicyNumber) setRegInsurancePolicyNumber(d.regInsurancePolicyNumber);
        if (typeof d.regConsentData === 'boolean') setRegConsentData(d.regConsentData);
        if (typeof d.regConsentSms === 'boolean') setRegConsentSms(d.regConsentSms);
      }
    } catch {
      // Ignore corrupt draft
    }
  }, []);

  // Triage Select Patient State
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

  // Vitals Form State — blank by default to avoid confusion
  const [bpSys, setBpSys] = useState('');
  const [bpDia, setBpDia] = useState('');
  const [heartRate, setHeartRate] = useState('');
  const [temp, setTemp] = useState('');
  const [respRate, setRespRate] = useState('');
  const [weight, setWeight] = useState('');
  const [spo2, setSpo2] = useState('');

  // Queues (urgent patients surface to top of triage queue)
  const triageQueue = useMemo(() => {
    return patients
      .filter(p => p.status === 'waiting_triage')
      .sort((a, b) => {
        const aUrg = a.priority === 'urgent' ? 0 : 1;
        const bUrg = b.priority === 'urgent' ? 0 : 1;
        if (aUrg !== bUrg) return aUrg - bUrg;
        return new Date(a.registeredAt).getTime() - new Date(b.registeredAt).getTime();
      });
  }, [patients]);
  const readyForConsultQueue = patients.filter(p => p.status === 'waiting_consult');

  // Derived registration helpers
  const formatMalawiPhone = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('+')) return trimmed;
    const stripped = trimmed.replace(/^265/, '').replace(/^0+/, '').trim();
    return stripped ? `+265 ${stripped}` : '';
  };

  const normalizeDigits = (val?: string) => (val || '').replace(/\D/g, '');

  const isUnder18 = useMemo(() => {
    const val = parseInt(regAge, 10);
    if (isNaN(val)) return false;
    return regAgeUnit === 'months' ? val < 216 : val < 18;
  }, [regAge, regAgeUnit]);

  const effectiveProviders = useMemo(() => {
    const base = clinicSettings?.insuranceProviders && clinicSettings.insuranceProviders.length > 0
      ? clinicSettings.insuranceProviders
      : insuranceProviders;
    return base.filter(p => p.status === 'active' && p.id !== 'INS-CASH');
  }, [clinicSettings, insuranceProviders]);

  const filteredSchemeProviders = useMemo(() => {
    if (regPaymentScheme === 'cash') return [];
    if (regPaymentScheme === 'sacco') {
      const micro = effectiveProviders.filter(p => p.type === 'microfinance_scheme');
      return micro.length > 0 ? micro : effectiveProviders;
    }
    const ins = effectiveProviders.filter(p => p.type !== 'microfinance_scheme');
    return ins.length > 0 ? ins : effectiveProviders;
  }, [regPaymentScheme, effectiveProviders]);

  const selectedProvider = useMemo(() => {
    if (regPaymentScheme === 'cash' || regInsuranceProviderId === 'INS-CASH') return undefined;
    return effectiveProviders.find(p => p.id === regInsuranceProviderId) || filteredSchemeProviders[0];
  }, [regPaymentScheme, regInsuranceProviderId, effectiveProviders, filteredSchemeProviders]);

  const billingSummary = useMemo(() => {
    const baseConsult = clinicSettings?.defaultConsultationFee ?? 0;
    const baseReg = clinicSettings?.defaultRegistrationFee ?? 0;
    const consultResolved = resolveItemTariffPrice(baseConsult, 'C-FEE', selectedProvider);
    const regResolved = resolveItemTariffPrice(baseReg, 'REG-FEE', selectedProvider);
    const consultSplit = calculateCopayAndClaim(consultResolved.price, selectedProvider);
    return {
      tierName: selectedProvider
        ? `${selectedProvider.name} (${selectedProvider.code})`
        : regPaymentScheme === 'sacco'
          ? 'SACCO / Microfinance Tariff (No active scheme selected)'
          : regPaymentScheme === 'insurance'
            ? 'Insurance Tariff (No active insurer selected)'
            : 'Standard Cash Tariff (100% Patient)',
      consultFee: consultResolved.price,
      regFee: regResolved.price,
      copayPercent: selectedProvider ? selectedProvider.copayPercent : 100,
      patientConsultPayable: consultSplit.copayAmount,
      insurerConsultPayable: consultSplit.claimAmount,
    };
  }, [clinicSettings, selectedProvider, regPaymentScheme]);

  // Duplicate detection: match full/partial name + DOB/age or phone digits
  const possibleDuplicate = useMemo(() => {
    const fullNameInput = `${regFirstName} ${regSurname}`.trim().toLowerCase();
    const phoneDigits = normalizeDigits(regPhone).slice(-7);
    if (fullNameInput.length < 3 && phoneDigits.length < 6) return null;

    return patients.find(p => {
      const pName = (p.name || '').toLowerCase();
      const pDigits = normalizeDigits(p.phone);
      const phoneMatch = phoneDigits.length >= 6 && pDigits.endsWith(phoneDigits);
      const nameMatch = fullNameInput.length >= 4 && (
        pName === fullNameInput ||
        (regFirstName.trim().length >= 2 && regSurname.trim().length >= 2 &&
          pName.includes(regFirstName.trim().toLowerCase()) && pName.includes(regSurname.trim().toLowerCase()))
      );
      if (phoneMatch) return true;
      if (nameMatch && (!regDob || !p.dob || regDob === p.dob)) return true;
      return false;
    }) || null;
  }, [patients, regFirstName, regSurname, regPhone, regDob]);

  // Dynamic Area / TA autocomplete options derived from clinic patient records + regional defaults
  const areaSuggestions = useMemo(() => {
    const defaults = ['Mpingu', 'Area 25', 'Area 18', 'Area 49', 'Chinsapo', 'Mitundu', 'Lumbadzi', 'Nsaru', 'Nathenje', 'Nkhoma'];
    const fromPatients = patients
      .map(p => p.areaVillage || (p.address && p.address !== 'N/A' ? p.address.split(',')[0].trim() : ''))
      .filter(Boolean) as string[];
    return Array.from(new Set([...fromPatients, ...defaults]));
  }, [patients]);

  const taSuggestions = useMemo(() => {
    const defaults = ['TA Mtema', 'TA Kalolo', 'TA Kabudula', 'TA Malili', 'TA Chadza', 'TA Chiseka', 'TA Chimutu', 'TA Mazengera', 'TA Tsabango'];
    const fromPatients = patients.map(p => p.traditionalAuthority).filter(Boolean) as string[];
    return Array.from(new Set([...fromPatients, ...defaults]));
  }, [patients]);

  // Handlers
  const handleDobChange = (dobString: string) => {
    setRegDob(dobString);
    if (dobString) {
      const birthDate = new Date(dobString);
      const today = new Date();
      if (isNaN(birthDate.getTime()) || birthDate > today) return;

      let years = today.getFullYear() - birthDate.getFullYear();
      let months = today.getMonth() - birthDate.getMonth();
      if (today.getDate() < birthDate.getDate()) {
        months--;
      }
      if (months < 0) {
        years--;
        months += 12;
      }
      const totalMonths = years * 12 + months;
      if (totalMonths >= 0 && totalMonths < 24) {
        setRegAgeUnit('months');
        setRegAge(String(totalMonths));
      } else if (years >= 0) {
        setRegAgeUnit('years');
        setRegAge(String(years));
      }
    }
  };

  const handlePaymentSchemeChange = (scheme: PaymentScheme) => {
    setRegPaymentScheme(scheme);
    if (scheme === 'cash') {
      setRegInsuranceProviderId('INS-CASH');
      setRegInsurancePolicyNumber('');
    } else {
      const pool = scheme === 'sacco'
        ? effectiveProviders.filter(p => p.type === 'microfinance_scheme')
        : effectiveProviders.filter(p => p.type !== 'microfinance_scheme');
      const fallbackPool = pool.length > 0 ? pool : effectiveProviders;
      if (fallbackPool.length > 0) {
        setRegInsuranceProviderId(fallbackPool[0].id);
      } else {
        setRegInsuranceProviderId('INS-CASH');
      }
    }
  };

  const resetRegistrationForm = (clearDraft: boolean = true) => {
    setRegFirstName('');
    setRegSurname('');
    setRegDob('');
    setRegAge('');
    setRegAgeUnit('years');
    setRegGender('Male');
    setRegPhone('');
    setRegAltPhone('');
    setRegAreaVillage('');
    setRegTraditionalAuthority('');
    setRegNearestLandmark('');
    setRegNokName('');
    setRegNokRelation('');
    setRegNokPhone('');
    setRegNokSamePhone(false);
    setRegNoNokAvailable(false);
    setRegDestinationQueue('consultation');
    setRegVisitType('New visit');
    setRegPriority('routine');
    setRegPaymentScheme('cash');
    setRegInsuranceProviderId('INS-CASH');
    setRegInsurancePolicyNumber('');
    setRegConsentData(true);
    setRegConsentSms(false);
    setRegError('');
    if (clearDraft) {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    }
  };

  const handleSaveDraft = () => {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({
      regFirstName,
      regSurname,
      regDob,
      regAge,
      regAgeUnit,
      regGender,
      regPhone,
      regAltPhone,
      regAreaVillage,
      regTraditionalAuthority,
      regNearestLandmark,
      regNokName,
      regNokRelation,
      regNokPhone,
      regNokSamePhone,
      regNoNokAvailable,
      regDestinationQueue,
      regVisitType,
      regPriority,
      regPaymentScheme,
      regInsuranceProviderId,
      regInsurancePolicyNumber,
      regConsentData,
      regConsentSms
    }));
    setRegError('');
    setRegMessage('Registration draft saved locally on this workstation.');
    setTimeout(() => setRegMessage(''), 4000);
  };

  const handleRegister = (queueForService: boolean = true) => {
    setRegError('');
    const first = regFirstName.trim();
    const last = regSurname.trim();
    const parsedAge = parseInt(regAge, 10);
    const formattedPhone = formatMalawiPhone(regPhone);

    if (!first || !last || isNaN(parsedAge) || parsedAge < 0 || !formattedPhone) {
      setRegError('Please fill in all required fields: First name, Surname, Age, and Phone number.');
      return;
    }

    if (isUnder18 && !regNoNokAvailable && (!regNokName.trim() || (!regNokSamePhone && !regNokPhone.trim()))) {
      setRegError('Next of Kin / Guardian name and phone are required for patients under 18 (or mark "No next of kin available").');
      return;
    }

    if (!regConsentData) {
      setRegError('Patient or guardian consent to clinical data recording is required before registering.');
      return;
    }

    const fullName = `${first} ${last}`.trim();
    const ageInYears = regAgeUnit === 'months' ? Math.floor(parsedAge / 12) : parsedAge;
    const formattedAltPhone = formatMalawiPhone(regAltPhone) || undefined;
    const effectiveNokPhone = regNoNokAvailable
      ? undefined
      : (regNokSamePhone ? formattedPhone : (formatMalawiPhone(regNokPhone) || undefined));
    const composedAddress = [
      regAreaVillage.trim(),
      regTraditionalAuthority.trim(),
      regNearestLandmark.trim() ? `Near ${regNearestLandmark.trim()}` : ''
    ].filter(Boolean).join(', ') || 'N/A';

    const destinationToStatus = (dest: DestinationQueue): Patient['status'] => {
      switch (dest) {
        case 'labs': return 'waiting_lab';
        case 'art': return 'waiting_art';
        case 'family_planning': return 'waiting_fp';
        case 'pharmacy': return 'waiting_pharmacy';
        case 'consultation':
        default: return 'waiting_triage';
      }
    };

    const targetStatus: Patient['status'] = queueForService ? destinationToStatus(regDestinationQueue) : 'registered';

    const patientPayload: Omit<Patient, 'id' | 'registeredAt' | 'status'> & { status?: Patient['status'] } = {
      name: fullName,
      firstName: first,
      surname: last,
      age: ageInYears,
      ageValue: parsedAge,
      ageUnit: regAgeUnit,
      gender: regGender,
      phone: formattedPhone,
      alternativePhone: formattedAltPhone,
      areaVillage: regAreaVillage.trim() || undefined,
      traditionalAuthority: regTraditionalAuthority.trim() || undefined,
      nearestLandmark: regNearestLandmark.trim() || undefined,
      address: composedAddress,
      status: targetStatus,
      dob: regDob || undefined,
      nextOfKinName: regNoNokAvailable ? undefined : (regNokName.trim() || undefined),
      nextOfKinRelationship: regNoNokAvailable ? undefined : (regNokRelation.trim() || undefined),
      nextOfKinPhone: effectiveNokPhone,
      nokSamePhoneAsPatient: regNoNokAvailable ? false : regNokSamePhone,
      noNokAvailable: regNoNokAvailable,
      destinationQueue: regDestinationQueue,
      visitType: regVisitType,
      priority: regPriority,
      paymentScheme: regPaymentScheme,
      insuranceProviderId: selectedProvider ? selectedProvider.id : undefined,
      insuranceProviderName: selectedProvider ? selectedProvider.name : undefined,
      insurancePolicyNumber: regPaymentScheme !== 'cash' ? (regInsurancePolicyNumber.trim() || undefined) : undefined,
      insuranceSchemeTier: selectedProvider
        ? `${selectedProvider.type === 'microfinance_scheme' ? 'SACCO / Microfinance' : selectedProvider.name} (${selectedProvider.copayPercent}% Copay)`
        : undefined,
      consentDataRecording: regConsentData,
      consentSmsReminders: regConsentSms
    };

    const created = onRegisterPatient(patientPayload);

    const resolvedPatient: Patient = created || {
      ...patientPayload,
      id: `P-${Date.now().toString().slice(-4)}`,
      registeredAt: new Date().toISOString(),
      status: targetStatus
    };
    setJustRegisteredPatient(resolvedPatient);
    setRegStep(queueForService ? 2 : 1);

    const destLabels: Record<DestinationQueue, string> = {
      consultation: 'Consultation (Nurse Triage)',
      labs: 'Laboratory',
      art: 'ART Clinic',
      family_planning: 'Family Planning',
      pharmacy: 'Pharmacy'
    };

    resetRegistrationForm(true);
    setRegMessage(
      queueForService
        ? `${resolvedPatient.name} (${resolvedPatient.id}) registered and routed to ${destLabels[regDestinationQueue]}${resolvedPatient.queueNumber ? ` · Queue #${resolvedPatient.queueNumber}` : ''}.`
        : `${resolvedPatient.name} (${resolvedPatient.id}) registered to clinic directory.`
    );
  };

  const handleVitalsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) return;

    onRecordVitals({
      patientId: selectedPatientId,
      bpSystolic: parseFloat(bpSys) || 120,
      bpDiastolic: parseFloat(bpDia) || 80,
      heartRate: parseInt(heartRate) || 72,
      temp: parseFloat(temp) || 36.6,
      respiratoryRate: parseInt(respRate) || 16,
      weight: parseFloat(weight) || 70,
      spo2: parseInt(spo2) || 98,
      recordedBy: 'Nurse Emily'
    });

    setSelectedPatientId(null);
    setBpSys('');
    setBpDia('');
    setHeartRate('');
    setTemp('');
    setRespRate('');
    setWeight('');
    setSpo2('');
  };

  // Helper for checking abnormal vitals
  const getVitalsStatus = (sys: number, dia: number, hr: number, t: number, sp: number) => {
    const alerts: string[] = [];
    if (sys >= 140 || dia >= 90) alerts.push('Hypertension Stage (Elevated Blood Pressure)');
    if (sys < 90) alerts.push('Hypotension (Low Blood Pressure)');
    if (t >= 38.0) alerts.push('Hyperthermia (Fever)');
    if (t < 35.5) alerts.push('Hypothermia (Low Temp)');
    if (sp < 95) alerts.push('Hypoxia (Low SpO2)');
    if (hr > 100) alerts.push('Tachycardia (High Heart Rate)');
    if (hr < 55) alerts.push('Bradycardia (Low Heart Rate)');
    return alerts;
  };

  const currentSelectedPatient = patients.find(p => p.id === selectedPatientId);
  const selectedAlerts = currentSelectedPatient 
    ? getVitalsStatus(parseFloat(bpSys) || 120, parseFloat(bpDia) || 80, parseInt(heartRate) || 72, parseFloat(temp) || 36.6, parseInt(spo2) || 98)
    : [];

  return (
    <div className="space-y-3.5">
      {/* Triage Dashboard Nav */}
      <div className="flex border-b border-slate-200 dark:border-slate-700 overflow-x-auto no-scrollbar gap-1">
        <button
          onClick={() => { setActiveTab('register'); setSelectedPatientId(null); }}
          className={`flex items-center gap-2 py-2.5 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'register'
              ? 'border-[#8D4BD5] text-[#8D4BD5] dark:text-purple-400 dark:border-purple-400'
              : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <UserPlus className="w-4 h-4" />
          <span>Register New Patient</span>
        </button>
        <button
          onClick={() => { setActiveTab('waiting_triage'); setSelectedPatientId(null); }}
          className={`flex items-center gap-2 py-2.5 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'waiting_triage'
              ? 'border-[#8D4BD5] text-[#8D4BD5] dark:text-purple-400 dark:border-purple-400'
              : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Search className="w-4 h-4" />
          <span>Search Clients</span>
        </button>
        <button
          onClick={() => { setActiveTab('completed_vitals'); setSelectedPatientId(null); }}
          className={`flex items-center gap-2 py-2.5 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'completed_vitals'
              ? 'border-[#8D4BD5] text-[#8D4BD5] dark:text-purple-400 dark:border-purple-400'
              : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <CheckCircle className="w-4 h-4" />
          <span>Triaged Patients</span>
        </button>
        <button
          onClick={() => { setActiveTab('all_patients'); setSelectedPatientId(null); }}
          className={`flex items-center gap-2 py-2.5 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'all_patients'
              ? 'border-[#8D4BD5] text-[#8D4BD5] dark:text-purple-400 dark:border-purple-400'
              : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>All Patients</span>
        </button>
        <button
          onClick={() => { setActiveTab('art'); setSelectedPatientId(null); }}
          className={`flex items-center gap-2 py-2.5 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'art'
              ? 'border-[#8D4BD5] text-[#8D4BD5] dark:text-purple-400 dark:border-purple-400'
              : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>ART Clinic</span>
        </button>
        <button
          onClick={() => { setActiveTab('family_planning'); setSelectedPatientId(null); }}
          className={`flex items-center gap-2 py-2.5 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'family_planning'
              ? 'border-[#8D4BD5] text-[#8D4BD5] dark:text-purple-400 dark:border-purple-400'
              : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <HeartHandshake className="w-4 h-4" />
          <span>Family Planning</span>
        </button>
      </div>

      {/* View: ART Clinic */}
      {activeTab === 'art' && (
        <ArtClinicManager 
          artClients={artClients}
          artVisits={artVisits}
          patients={patients}
          clinicSettings={clinicSettings}
          onAddArtClient={onAddArtClient}
          onUpdateArtClient={onUpdateArtClient}
          onAddArtVisit={onAddArtVisit}
          inventory={inventory}
          currency={currency}
        />
      )}

      {/* View: Family Planning */}
      {activeTab === 'family_planning' && (
        <FamilyPlanningManager 
          fpClients={fpClients}
          fpVisits={fpVisits}
          patients={patients}
          clinicSettings={clinicSettings}
          onAddFpClient={onAddFpClient}
          onUpdateFpClient={onUpdateFpClient}
          onAddFpVisit={onAddFpVisit}
          inventory={inventory}
          currency={currency}
        />
      )}

      {/* View: Register New Patient - Revised Reception & Queue Routing Workflow */}
      {activeTab === 'register' && (
        <div className="space-y-3">
          {/* Top Page Header + 2-Step Indicator */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                Reception · {clinicName}
              </div>
              <h3 className="font-headline font-bold text-slate-900 dark:text-slate-100 text-base leading-tight flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                Register new patient
              </h3>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-medium">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border ${
                  regStep === 1
                    ? 'bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800 font-bold'
                    : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                }`}
              >
                {regStep === 2 ? <CheckCircle className="w-3 h-3" /> : <span className="font-mono">1</span>}
                <span>· Register</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border ${
                  regStep === 2
                    ? 'bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800 font-bold'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                }`}
              >
                <span className="font-mono">2</span>
                <span>· Route to queue</span>
              </span>
            </div>
          </div>

          {/* Dynamic Duplicate-Detection Banner */}
          {possibleDuplicate && !justRegisteredPatient && (
            <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start sm:items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  Possible existing patient:{' '}
                  <strong className="font-bold">{possibleDuplicate.name}</strong> ·{' '}
                  <span className="font-mono">
                    {possibleDuplicate.dob || `${possibleDuplicate.ageValue ?? possibleDuplicate.age} ${possibleDuplicate.ageUnit || 'yrs'}`}
                  </span>{' '}
                  · phone ending{' '}
                  <strong className="font-mono">{(possibleDuplicate.phone || '').slice(-3) || '---'}</strong>. Same person?
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleOpenPatientSticker(possibleDuplicate)}
                >
                  <Eye className="w-3 h-3 mr-1" />
                  Open existing record
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    const queued = onInitiateTriage(possibleDuplicate.id, {
                      destinationQueue: regDestinationQueue,
                      visitType: 'Follow-up',
                      priority: regPriority
                    });
                    const target = queued || { ...possibleDuplicate, destinationQueue: regDestinationQueue, priority: regPriority };
                    setJustRegisteredPatient(target);
                    setRegStep(2);
                    resetRegistrationForm(true);
                    setRegMessage(`Existing patient ${target.name} (${target.id}) routed to queue${target.queueNumber ? ` · #${target.queueNumber}` : ''}.`);
                  }}
                >
                  <ArrowRight className="w-3 h-3 mr-1" />
                  Queue existing
                </Button>
              </div>
            </div>
          )}

          {/* Validation Error Banner */}
          {regError && (
            <ClinicalAlert
              variant="danger"
              title={regError}
              onDismiss={() => setRegError('')}
            />
          )}

          {/* Step 2 / Success Confirmation Banner */}
          {regMessage && (
            <ClinicalAlert
              variant="success"
              title={regMessage}
              onDismiss={() => { setRegMessage(''); setJustRegisteredPatient(null); setRegStep(1); }}
              action={justRegisteredPatient ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button size="sm" variant="primary" onClick={() => handleOpenPatientSticker(justRegisteredPatient)}>
                    <Printer className="w-3 h-3 mr-1" />Print Token / A8 Sticker
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleOpenPatientSticker(justRegisteredPatient)}>
                    <Eye className="w-3 h-3 mr-1" />View Details
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { setRegMessage(''); setJustRegisteredPatient(null); setRegStep(1); }}>
                    <RotateCcw className="w-3 h-3 mr-1" />Next patient
                  </Button>
                </div>
              ) : undefined}
            >
              {justRegisteredPatient && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono mt-0.5">
                  <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200 font-bold">
                    ID: {justRegisteredPatient.id}
                  </span>
                  {justRegisteredPatient.queueNumber && (
                    <span className="px-2 py-0.5 rounded bg-teal-100 dark:bg-teal-900/60 text-teal-900 dark:text-teal-200 font-bold">
                      Queue: {justRegisteredPatient.queueNumber}
                    </span>
                  )}
                  <span>
                    {justRegisteredPatient.name} · {justRegisteredPatient.gender} ·{' '}
                    {justRegisteredPatient.ageValue ?? justRegisteredPatient.age}{' '}
                    {justRegisteredPatient.ageUnit === 'months' ? 'Mos' : 'Yrs'} · {justRegisteredPatient.phone}
                  </span>
                </div>
              )}
            </ClinicalAlert>
          )}

          {/* 2-Column Compact Registration Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleRegister(true);
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
              {/* LEFT COLUMN: Patient, Contact & Location, Next of Kin */}
              <div className="lg:col-span-7 space-y-3">
                {/* Card 1: Patient Demographics */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-700">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      Patient
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">Demographics</span>
                  </div>

                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-12 sm:col-span-4">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        First name <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        type="text"
                        required
                        value={regFirstName}
                        onChange={(e) => { setRegFirstName(e.target.value); if (regStep === 2) setRegStep(1); }}
                        placeholder="e.g. Chisomo"
                      />
                    </div>

                    <div className="col-span-12 sm:col-span-5">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Surname <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        type="text"
                        required
                        value={regSurname}
                        onChange={(e) => { setRegSurname(e.target.value); if (regStep === 2) setRegStep(1); }}
                        placeholder="e.g. Phiri"
                      />
                    </div>

                    <div className="col-span-12 sm:col-span-3">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Sex <span className="text-rose-500">*</span>
                      </label>
                      <Select
                        value={regGender}
                        onChange={(e) => setRegGender(e.target.value as 'Male' | 'Female' | 'Other')}
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </Select>
                    </div>

                    <div className="col-span-12 sm:col-span-5">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Date of birth
                      </label>
                      <Input
                        type="date"
                        value={regDob}
                        max={new Date().toISOString().slice(0, 10)}
                        onChange={(e) => handleDobChange(e.target.value)}
                        className="font-mono"
                      />
                    </div>

                    <div className="col-span-5 sm:col-span-3">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Age <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        type="number"
                        min={0}
                        max={regAgeUnit === 'months' ? 59 : 130}
                        required
                        value={regAge}
                        onChange={(e) => setRegAge(e.target.value)}
                        placeholder={regAgeUnit === 'months' ? '0–59' : 'Years'}
                        className="font-mono"
                      />
                    </div>

                    <div className="col-span-7 sm:col-span-4">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Unit
                      </label>
                      <Select
                        value={regAgeUnit}
                        onChange={(e) => setRegAgeUnit(e.target.value as 'years' | 'months')}
                      >
                        <option value="years">Years</option>
                        <option value="months">Months (under 5)</option>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Card 2: Contact & Location */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-700">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      Contact &amp; Location
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">Malawi (+265)</span>
                  </div>

                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-12 sm:col-span-6">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Phone number <span className="text-rose-500">*</span>
                      </label>
                      <div className="flex items-center">
                        <span className="h-8 px-2 inline-flex items-center rounded-l-lg border border-r-0 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 text-xs font-mono font-semibold">
                          +265
                        </span>
                        <Input
                          type="tel"
                          required
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="999 123 456"
                          className="rounded-l-none font-mono"
                        />
                      </div>
                    </div>

                    <div className="col-span-12 sm:col-span-6">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Alternative phone
                      </label>
                      <div className="flex items-center">
                        <span className="h-8 px-2 inline-flex items-center rounded-l-lg border border-r-0 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 text-xs font-mono font-semibold">
                          +265
                        </span>
                        <Input
                          type="tel"
                          value={regAltPhone}
                          onChange={(e) => setRegAltPhone(e.target.value)}
                          placeholder="888 000 111"
                          className="rounded-l-none font-mono"
                        />
                      </div>
                    </div>

                    <div className="col-span-12 sm:col-span-6">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Area / village
                      </label>
                      <Input
                        type="text"
                        list="clinic-area-suggestions"
                        value={regAreaVillage}
                        onChange={(e) => setRegAreaVillage(e.target.value)}
                        placeholder="Start typing area or village..."
                      />
                      <datalist id="clinic-area-suggestions">
                        {areaSuggestions.map(area => (
                          <option key={area} value={area} />
                        ))}
                      </datalist>
                    </div>

                    <div className="col-span-12 sm:col-span-6">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Traditional Authority
                      </label>
                      <Input
                        type="text"
                        list="clinic-ta-suggestions"
                        value={regTraditionalAuthority}
                        onChange={(e) => setRegTraditionalAuthority(e.target.value)}
                        placeholder="e.g. TA Mtema"
                      />
                      <datalist id="clinic-ta-suggestions">
                        {taSuggestions.map(ta => (
                          <option key={ta} value={ta} />
                        ))}
                      </datalist>
                    </div>

                    <div className="col-span-12">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Nearest landmark
                      </label>
                      <Input
                        type="text"
                        value={regNearestLandmark}
                        onChange={(e) => setRegNearestLandmark(e.target.value)}
                        placeholder="e.g. Opposite Mpingu Trading Centre / Market"
                      />
                    </div>
                  </div>
                </div>

                {/* Card 3: Next of Kin / Guardian */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-slate-700">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        Next of Kin / Guardian
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                          isUnder18
                            ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                            : 'bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {isUnder18 ? 'Required for patients under 18' : 'Emergency contact'}
                      </span>
                    </div>

                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={regNoNokAvailable}
                        onChange={(e) => setRegNoNokAvailable(e.target.checked)}
                        className="rounded border-slate-300 dark:border-slate-600 text-teal-600 focus:ring-teal-500"
                      />
                      No next of kin available
                    </label>
                  </div>

                  <div className={`grid grid-cols-12 gap-2 ${regNoNokAvailable ? 'opacity-50 pointer-events-none' : ''}`}>
                    <div className="col-span-12 sm:col-span-4">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Full name {isUnder18 && !regNoNokAvailable && <span className="text-rose-500">*</span>}
                      </label>
                      <Input
                        type="text"
                        disabled={regNoNokAvailable}
                        value={regNokName}
                        onChange={(e) => setRegNokName(e.target.value)}
                        placeholder="e.g. Mary Phiri"
                      />
                    </div>

                    <div className="col-span-12 sm:col-span-3">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Relationship
                      </label>
                      <Select
                        disabled={regNoNokAvailable}
                        value={regNokRelation}
                        onChange={(e) => setRegNokRelation(e.target.value)}
                      >
                        <option value="">Select...</option>
                        <option value="Spouse">Spouse</option>
                        <option value="Parent">Parent</option>
                        <option value="Guardian">Guardian</option>
                        <option value="Sibling">Sibling</option>
                        <option value="Other">Other</option>
                      </Select>
                    </div>

                    <div className="col-span-12 sm:col-span-5">
                      <div className="flex items-center justify-between mb-0.5">
                        <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                          Phone {isUnder18 && !regNoNokAvailable && <span className="text-rose-500">*</span>}
                        </label>
                        <label className="inline-flex items-center gap-1 text-[10px] text-teal-700 dark:text-teal-300 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            disabled={regNoNokAvailable}
                            checked={regNokSamePhone}
                            onChange={(e) => setRegNokSamePhone(e.target.checked)}
                            className="rounded border-slate-300 dark:border-slate-600 text-teal-600 focus:ring-teal-500"
                          />
                          Same phone as patient
                        </label>
                      </div>
                      <div className="flex items-center">
                        <span className="h-8 px-2 inline-flex items-center rounded-l-lg border border-r-0 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 text-xs font-mono font-semibold">
                          +265
                        </span>
                        <Input
                          type="tel"
                          disabled={regNoNokAvailable || regNokSamePhone}
                          value={regNokSamePhone ? regPhone : regNokPhone}
                          onChange={(e) => setRegNokPhone(e.target.value)}
                          placeholder="888 123 456"
                          className="rounded-l-none font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: Destination Routing, Billing & Tariff, Consent */}
              <div className="lg:col-span-5 space-y-3">
                {/* Card 4: Where is the patient going? */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-700">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      Where is the patient going?
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">Queue Routing</span>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                      Destination queue
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 'consultation' as DestinationQueue, label: 'Consultation', icon: Stethoscope },
                        { id: 'labs' as DestinationQueue, label: 'Labs', icon: FlaskConical },
                        { id: 'art' as DestinationQueue, label: 'ART Clinic', icon: HeartHandshake },
                        { id: 'family_planning' as DestinationQueue, label: 'Family Planning', icon: Syringe },
                        { id: 'pharmacy' as DestinationQueue, label: 'Pharmacy', icon: Pill },
                      ].map(chip => {
                        const Icon = chip.icon;
                        const active = regDestinationQueue === chip.id;
                        return (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => setRegDestinationQueue(chip.id)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                              active
                                ? 'bg-teal-600 text-white border-teal-600 shadow-2xs'
                                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            {chip.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-12 gap-2 pt-0.5">
                    <div className="col-span-6">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Visit type
                      </label>
                      <Select
                        value={regVisitType}
                        onChange={(e) => setRegVisitType(e.target.value as VisitType)}
                      >
                        <option value="New visit">New visit</option>
                        <option value="Follow-up">Follow-up</option>
                        <option value="Review">Review</option>
                        <option value="Refill only">Refill only</option>
                      </Select>
                    </div>

                    <div className="col-span-6">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Priority
                      </label>
                      <Select
                        value={regPriority}
                        onChange={(e) => setRegPriority(e.target.value as VisitPriority)}
                        className={regPriority === 'urgent' ? 'border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 font-semibold' : ''}
                      >
                        <option value="routine">Routine</option>
                        <option value="urgent">Urgent: move up queue</option>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Card 5: Billing & Tariff Tier */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-700">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                      Billing
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-semibold">
                      Tariff Engine Active
                    </span>
                  </div>

                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-12">
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Payment scheme <span className="text-rose-500">*</span>
                      </label>
                      <Select
                        value={regPaymentScheme}
                        onChange={(e) => handlePaymentSchemeChange(e.target.value as PaymentScheme)}
                      >
                        <option value="cash">Cash / direct self-pay</option>
                        <option value="insurance">Insurance</option>
                        <option value="sacco">SACCO / microfinance policy</option>
                      </Select>
                    </div>

                    {regPaymentScheme !== 'cash' && (
                      <div className="col-span-12 sm:col-span-6">
                        <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                          {regPaymentScheme === 'sacco' ? 'SACCO / Scheme' : 'Insurance Provider'}
                        </label>
                        {filteredSchemeProviders.length > 0 ? (
                          <Select
                            value={regInsuranceProviderId}
                            onChange={(e) => setRegInsuranceProviderId(e.target.value)}
                          >
                            {filteredSchemeProviders.map(prov => (
                              <option key={prov.id} value={prov.id}>
                                {prov.name} ({prov.code}) — {prov.copayPercent}% Copay
                              </option>
                            ))}
                          </Select>
                        ) : (
                          <div className="h-8 px-2.5 flex items-center rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-[11px] text-amber-800 dark:text-amber-300">
                            No active providers in Settings
                          </div>
                        )}
                      </div>
                    )}

                    <div className={regPaymentScheme !== 'cash' ? 'col-span-12 sm:col-span-6' : 'col-span-12'}>
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                        Member / policy ID
                      </label>
                      <Input
                        type="text"
                        disabled={regPaymentScheme === 'cash'}
                        value={regInsurancePolicyNumber}
                        onChange={(e) => setRegInsurancePolicyNumber(e.target.value)}
                        placeholder={regPaymentScheme === 'cash' ? 'N/A for cash patients' : 'Enter policy or member ID'}
                        className={`font-mono ${regPaymentScheme === 'cash' ? 'opacity-60 cursor-not-allowed' : ''}`}
                      />
                    </div>
                  </div>

                  {/* Live Tariff Tier & Consultation Fee Strip */}
                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                        Tariff tier
                      </div>
                      <div className="font-semibold text-slate-800 dark:text-slate-100">
                        {billingSummary.tierName}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-sans font-semibold">
                        Consultation fee
                      </div>
                      <div className="font-bold text-teal-700 dark:text-teal-300">
                        {currency} {billingSummary.consultFee.toLocaleString()}
                        {billingSummary.copayPercent < 100 && (
                          <span className="ml-1 text-[10px] text-slate-500 dark:text-slate-400">
                            (Copay: {currency} {billingSummary.patientConsultPayable.toLocaleString()})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 6: Consent */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs p-3.5 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 pb-1 border-b border-slate-100 dark:border-slate-700">
                    Consent
                  </div>

                  <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={regConsentData}
                      onChange={(e) => setRegConsentData(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 dark:border-slate-600 text-teal-600 focus:ring-teal-500"
                    />
                    <span>
                      Patient (or guardian) consents to clinical data recording &amp; care processing{' '}
                      <span className="text-rose-500">*</span>
                    </span>
                  </label>

                  <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={regConsentSms}
                      onChange={(e) => setRegConsentSms(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 dark:border-slate-600 text-teal-600 focus:ring-teal-500"
                    />
                    <span>Patient consents to SMS appointment &amp; lab result reminders</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Bottom Action Bar */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                <span>Enter submits · Tab navigates</span>
                <span className="hidden sm:inline text-slate-300 dark:text-slate-600">|</span>
                <span className="hidden sm:inline">* Required fields</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="default"
                  onClick={handleSaveDraft}
                >
                  <Save className="w-3.5 h-3.5 mr-1" />
                  Save draft
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="default"
                  onClick={() => handleRegister(false)}
                  title="Register patient into directory without adding to active queue"
                >
                  <UserCheck className="w-3.5 h-3.5 mr-1 text-teal-600 dark:text-teal-400" />
                  Register only
                </Button>

                <Button
                  type="submit"
                  className="bg-teal-600 hover:bg-teal-700 text-white"
                  title="Register patient, assign queue number, and route to selected department"
                >
                  <PlusCircle className="w-3.5 h-3.5 mr-1" />
                  Register and queue
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* View: Search Clients / Pending Triage Queue & Vitals Recording Station */}
      {activeTab === 'waiting_triage' && (
        <div className="space-y-4">
          {/* Top Bar: Search Clients Bar (Horizontal with Find Patient & View All Patients) */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 shadow-xs p-3 sm:p-3.5 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 shrink-0">
                <Search className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <h3 className="font-bold text-gray-800 dark:text-slate-100 text-xs uppercase tracking-wider">Search Clients</h3>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 flex-1 sm:max-w-2xl w-full">
                <div className="relative flex-1 min-w-[200px]">
                  <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                    <Search className="h-3.5 w-3.5 text-gray-400 dark:text-slate-500" />
                  </div>
                  <input
                    type="text"
                    value={existingSearchQuery}
                    onChange={(e) => setExistingSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleFindPatient();
                      }
                    }}
                    placeholder="Search by Name, Phone, or ID..."
                    className="pl-8 pr-7 w-full h-8 text-xs border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-teal-500"
                  />
                  {existingSearchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setExistingSearchQuery('');
                        setSubmittedSearchQuery('');
                      }}
                      className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 cursor-pointer"
                    >
                      <span className="text-xs font-bold leading-none">✕</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleFindPatient}
                  className="h-8 px-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1 shrink-0 cursor-pointer shadow-xs transition-all"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Find Patient</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setActiveTab('all_patients'); setSelectedPatientId(null); }}
                  className="h-8 px-3 rounded-lg bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900/80 text-purple-700 dark:text-purple-300 font-bold text-xs border border-purple-200 dark:border-purple-800 flex items-center gap-1.5 shrink-0 cursor-pointer transition-all"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>View All Patients</span>
                </button>
              </div>
            </div>

            {/* Search Results Dropdown List if Active */}
            {submittedSearchQuery && (
              <div className="border border-teal-200 dark:border-teal-900/50 rounded-lg overflow-hidden max-h-48 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-700 bg-slate-50/70 dark:bg-slate-900/70">
                <div className="px-3 py-1.5 bg-teal-50 dark:bg-teal-950/40 flex items-center justify-between border-b border-teal-100 dark:border-teal-900/40">
                  <span className="text-[11px] font-bold text-teal-800 dark:text-teal-300">
                    Search Results for &quot;{submittedSearchQuery}&quot;
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedSearchQuery('');
                      setExistingSearchQuery('');
                    }}
                    className="text-[10px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline cursor-pointer"
                  >
                    Clear Results
                  </button>
                </div>
                {(() => {
                  const query = submittedSearchQuery.toLowerCase().trim();
                  const filtered = patients.filter(p => 
                    p.name.toLowerCase().includes(query) || 
                    p.phone.includes(query) || 
                    p.id.toLowerCase().includes(query)
                  );

                  if (filtered.length === 0) {
                    return <p className="p-3 text-xs text-gray-400 dark:text-slate-500 italic text-center">No matching clients found for &quot;{submittedSearchQuery}&quot;.</p>;
                  }

                  return filtered.map(patient => {
                    const isAlreadyInQueue = patient.status === 'waiting_triage';
                    return (
                      <div key={patient.id} className="p-2 sm:px-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-white dark:hover:bg-slate-800 transition-all text-xs">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-gray-900 dark:text-slate-100">{patient.name}</span>
                            <span className="font-mono text-[10px] bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-bold px-1.5 py-0.2 rounded border border-teal-100 dark:border-teal-800">
                              {patient.id}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500 dark:text-slate-400 font-mono mt-0.5">
                            {patient.gender} • {patient.age} Yrs {patient.dob ? `(DOB: ${patient.dob})` : ''} • Phone: {patient.phone} • Status: <span className="capitalize font-semibold text-slate-700 dark:text-slate-300">{patient.status.replace('_', ' ')}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenPatientSticker(patient)}
                            className="px-2 py-1 rounded-md bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900/80 text-purple-700 dark:text-purple-300 font-bold text-[11px] border border-purple-200 dark:border-purple-800 flex items-center gap-1 cursor-pointer transition-all"
                            title="View Patient Details & Print A8 Sticker"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Sticker</span>
                          </button>

                          <button
                            type="button"
                            disabled={isAlreadyInQueue}
                            onClick={() => {
                              onInitiateTriage(patient.id);
                              setSelectedPatientId(patient.id);
                              setSubmittedSearchQuery('');
                              setExistingSearchQuery('');
                            }}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                              isAlreadyInQueue
                                ? 'bg-slate-100 dark:bg-slate-700 text-gray-400 dark:text-slate-400 cursor-not-allowed border border-slate-200 dark:border-slate-600'
                                : 'bg-teal-600 hover:bg-teal-700 text-white shadow-xs'
                            }`}
                          >
                            {isAlreadyInQueue ? 'In Triage Queue' : 'Initiate Triage'}
                          </button>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </div>

          {/* Queue and Recording Station Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200/80 dark:border-slate-700 border-t-4 border-t-[#8D4BD5] shadow-xs overflow-hidden">
              <div className="p-4 bg-purple-50/50 dark:bg-slate-900/60 border-b border-purple-100 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2 text-purple-900 dark:text-purple-200 font-semibold text-sm">
                  <Activity className="w-4 h-4 text-[#8D4BD5]" />
                  Awaiting Vitals Signs Recording
                </div>
                <span className="font-mono text-xs text-purple-800 dark:text-purple-300 px-2.5 py-0.5 rounded bg-white dark:bg-slate-800 font-medium border border-purple-200 dark:border-purple-800">
                  {triageQueue.length} Pending
                </span>
              </div>
              
              {triageQueue.length === 0 ? (
                <div className="p-12 text-center text-gray-400 dark:text-slate-500">
                  <User className="w-12 h-12 mx-auto stroke-1 mb-3 text-gray-300 dark:text-slate-600" />
                  <p className="text-sm">No patients are currently waiting for triage.</p>
                  <button 
                    onClick={() => setActiveTab('register')}
                    className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 text-xs font-semibold rounded-lg hover:bg-teal-100 dark:hover:bg-teal-900/80 border border-teal-200 dark:border-teal-800 cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    Register a Patient
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-slate-700">
                  {triageQueue.map((patient) => {
                    const isSelected = selectedPatientId === patient.id;
                    return (
                      <div 
                        key={patient.id} 
                        className={`p-4 transition-all hover:bg-slate-50 dark:hover:bg-slate-700/50 flex items-center justify-between ${
                          isSelected ? 'bg-teal-50/30 dark:bg-teal-950/20 border-l-4 border-teal-500 pl-3' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 font-bold text-sm">
                            {patient.name[0]}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h4 className="font-semibold text-sm text-gray-900 dark:text-slate-100">{patient.name}</h4>
                              <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.2 rounded-full font-medium font-mono">
                                {patient.id}
                              </span>
                              {patient.queueNumber && (
                                <span className="text-[10px] bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 px-2 py-0.2 rounded-full font-bold font-mono">
                                  {patient.queueNumber}
                                </span>
                              )}
                              {patient.priority === 'urgent' && (
                                <span className="text-[10px] bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 px-2 py-0.2 rounded-full font-bold uppercase">
                                  Urgent
                                </span>
                              )}
                              {patient.visitType && patient.visitType !== 'New visit' && (
                                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.2 rounded-full">
                                  {patient.visitType}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 dark:text-slate-400 font-mono mt-0.5">
                              {patient.gender} • {patient.ageValue ?? patient.age} {patient.ageUnit === 'months' ? 'Mos' : 'Yrs'} {patient.dob ? `(DOB: ${patient.dob})` : ''} • {patient.phone}
                            </p>
                            <p className="text-xs text-gray-400 dark:text-slate-500 truncate max-w-md mt-0.5">Address: {patient.address}</p>
                            {patient.nextOfKinName && (
                              <p className="text-[11px] bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-lg mt-1 inline-flex items-center gap-1.5 border border-slate-100 dark:border-slate-800">
                                <span className="font-semibold text-slate-700 dark:text-slate-200">NOK:</span> {patient.nextOfKinName} ({patient.nextOfKinRelationship}) • <span className="font-mono">{patient.nextOfKinPhone}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenPatientSticker(patient)}
                            title="View Details & Print A8 Sticker"
                            className="px-2.5 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900/80 text-purple-700 dark:text-purple-300 font-bold text-xs border border-purple-200 dark:border-purple-800 flex items-center gap-1 cursor-pointer transition-all"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Sticker</span>
                          </button>

                          <button
                            onClick={() => setSelectedPatientId(patient.id)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              isSelected 
                                ? 'bg-teal-600 text-white' 
                                : 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/80 border border-teal-200 dark:border-teal-800'
                            }`}
                          >
                            Record Vitals
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column (Record Vitals panel) */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-xs p-5">
              <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm mb-4 flex items-center gap-2 border-b border-gray-50 dark:border-slate-700 pb-2">
                <Gauge className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                Recording Station
              </h3>

              {selectedPatientId ? (
                <form onSubmit={handleVitalsSubmit} className="space-y-4">
                  {/* Active patient summary */}
                  <div className="p-3.5 bg-teal-50/50 dark:bg-teal-950/40 rounded-xl border border-teal-100/50 dark:border-teal-800/50">
                    <p className="text-[10px] font-mono font-bold text-teal-700 dark:text-teal-300 uppercase tracking-wider">Patient Active</p>
                    <h4 className="font-bold text-sm text-teal-900 dark:text-teal-100 mt-0.5">{currentSelectedPatient?.name}</h4>
                    <p className="text-xs text-teal-800 dark:text-teal-200 font-mono">{currentSelectedPatient?.gender} • {currentSelectedPatient?.age} years • {currentSelectedPatient?.id}</p>
                  </div>

                  {/* Grid of vitals inputs */}
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-bold text-gray-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                          <Heart className="w-3 h-3 text-rose-500" /> Blood Pressure
                        </label>
                        <span className="text-[10px] text-gray-400 dark:text-slate-500 font-mono">mmHg</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          type="number"
                          placeholder="Sys (e.g. 120)"
                          value={bpSys}
                          onChange={(e) => setBpSys(e.target.value)}
                          className="text-center font-mono"
                        />
                        <Input
                          type="number"
                          placeholder="Dia (e.g. 80)"
                          value={bpDia}
                          onChange={(e) => setBpDia(e.target.value)}
                          className="text-center font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-bold text-gray-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                            <Thermometer className="w-3 h-3 text-orange-500" /> Temperature
                          </label>
                          <span className="text-[10px] text-gray-400 dark:text-slate-500 font-mono">°C</span>
                        </div>
                        <Input
                          type="number"
                          step="0.1"
                          placeholder="e.g. 36.8"
                          value={temp}
                          onChange={(e) => setTemp(e.target.value)}
                          className="text-center font-mono"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-bold text-gray-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                            <Heart className="w-3 h-3 text-red-500" /> Heart Rate
                          </label>
                          <span className="text-[10px] text-gray-400 dark:text-slate-500 font-mono">bpm</span>
                        </div>
                        <Input
                          type="number"
                          placeholder="e.g. 72"
                          value={heartRate}
                          onChange={(e) => setHeartRate(e.target.value)}
                          className="text-center font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-bold text-gray-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                            <Compass className="w-3 h-3 text-blue-500" /> SpO2
                          </label>
                          <span className="text-[10px] text-gray-400 dark:text-slate-500 font-mono">%</span>
                        </div>
                        <input
                          type="number"
                          placeholder="e.g. 98"
                          value={spo2}
                          onChange={(e) => setSpo2(e.target.value)}
                          className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-teal-500"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-bold text-gray-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                            <Scale className="w-3 h-3 text-teal-500" /> Weight
                          </label>
                          <span className="text-[10px] text-gray-400 dark:text-slate-500 font-mono">kg</span>
                        </div>
                        <input
                          type="number"
                          step="0.1"
                          placeholder="e.g. 68.4"
                          value={weight}
                          onChange={(e) => setWeight(e.target.value)}
                          className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 text-center font-mono focus:outline-teal-500"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-bold text-gray-600 dark:text-slate-300 uppercase tracking-wider">Respiratory Rate</label>
                        <span className="text-[10px] text-gray-400 dark:text-slate-500 font-mono">breaths/min</span>
                      </div>
                      <input
                        type="number"
                        placeholder="e.g. 16"
                        value={respRate}
                        onChange={(e) => setRespRate(e.target.value)}
                        className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 text-center font-mono focus:outline-teal-500"
                      />
                    </div>
                  </div>

                  {/* Vitals Evaluation Warning alerts */}
                  {selectedAlerts.length > 0 && (
                    <ClinicalAlert
                      variant="warning"
                      title="Clinical Vitals Notice"
                    >
                      <ul className="list-disc list-inside text-[11px] space-y-0.5 mt-1">
                        {selectedAlerts.map((alert, i) => (
                          <li key={i}>{alert}</li>
                        ))}
                      </ul>
                    </ClinicalAlert>
                  )}

                  <Button
                    type="submit"
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white"
                  >
                    <CheckCircle className="w-4 h-4 mr-1.5" />
                    Save & Send to Consultation
                  </Button>
                </form>
              ) : (
                <div className="text-center py-10 text-gray-400 dark:text-slate-500">
                  <Activity className="w-10 h-10 mx-auto text-gray-200 dark:text-slate-600 mb-2" />
                  <p className="text-xs">Search for a client above or select a patient from the queue to begin capturing vitals.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      )}

      {/* View: Triaged Patients Waiting for Doctor */}
      {activeTab === 'completed_vitals' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-b border-gray-100 dark:border-slate-700 flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-semibold text-sm">
              <CheckCircle className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              Triaged and Waiting for Doctor Consultation
            </div>
            <span className="font-mono text-xs text-gray-600 dark:text-slate-300 px-2.5 py-0.5 rounded bg-white dark:bg-slate-800 font-medium border border-slate-200 dark:border-slate-700">
              {readyForConsultQueue.length} Active
            </span>
          </div>

          {readyForConsultQueue.length === 0 ? (
            <div className="p-12 text-center text-gray-400 dark:text-slate-500">
              <Clock className="w-12 h-12 mx-auto stroke-1 mb-3 text-gray-300 dark:text-slate-600" />
              <p className="text-sm">No triaged patients are currently in the consultation waitlist.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-slate-700">
              {readyForConsultQueue.map((patient) => {
                const patientVitals = vitals.find(v => v.patientId === patient.id);
                return (
                  <div key={patient.id} className="p-4 hover:bg-slate-50/50 dark:hover:bg-slate-700/50 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-sm text-gray-900 dark:text-slate-100">{patient.name}</h4>
                        <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.2 rounded-full font-mono">
                          {patient.id}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-slate-400 font-mono mt-0.5">
                        {patient.gender} • {patient.age} Yrs {patient.dob ? `(DOB: ${patient.dob})` : ''} • Vitals Recorded by {patientVitals?.recordedBy || 'Emily'}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      {patientVitals && (
                        <div className="flex flex-wrap gap-2">
                          <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-700 text-[10px] font-semibold text-gray-700 dark:text-slate-300 font-mono">
                            BP: {patientVitals.bpSystolic}/{patientVitals.bpDiastolic}
                          </span>
                          <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-700 text-[10px] font-semibold text-gray-700 dark:text-slate-300 font-mono">
                            Temp: {patientVitals.temp}°C
                          </span>
                          <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-700 text-[10px] font-semibold text-gray-700 dark:text-slate-300 font-mono">
                            HR: {patientVitals.heartRate} bpm
                          </span>
                          <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-700 text-[10px] font-semibold text-gray-700 dark:text-slate-300 font-mono">
                            SpO2: {patientVitals.spo2}%
                          </span>
                          <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-700 text-[10px] font-semibold text-gray-700 dark:text-slate-300 font-mono">
                            Wt: {patientVitals.weight}kg
                          </span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenPatientSticker(patient)}
                        className="px-2.5 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900/80 text-purple-700 dark:text-purple-300 font-bold text-xs border border-purple-200 dark:border-purple-800 flex items-center gap-1 cursor-pointer shrink-0 transition-all"
                        title="View Patient Details & Print A8 Sticker"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Sticker / Profile</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* View: All Patients (Shared Unified View) */}
      {activeTab === 'all_patients' && (
        <AllPatientsDirectoryPage
          patients={patients}
          clinicSettings={clinicSettings}
          clinicName={clinicName}
          initialSearchQuery={initialSearchQuery}
          onInitiateTriage={(patientId) => {
            onInitiateTriage(patientId);
            setSelectedPatientId(patientId);
          }}
          onOpenPatientSticker={handleOpenPatientSticker}
          onNavigateToRegister={() => {
            setActiveTab('register');
            setSelectedPatientId(null);
          }}
          onNavigateToTriage={() => {
            setActiveTab('waiting_triage');
            setSelectedPatientId(null);
          }}
          setFeedbackMessage={setRegMessage}
        />
      )}

      {/* Patient View & ID Sticker Modal (A8 Landscape Print) */}
      <PatientStickerModal
        patient={viewingPatient}
        isOpen={isStickerModalOpen}
        onClose={() => {
          setIsStickerModalOpen(false);
          setViewingPatient(null);
        }}
        clinicName={clinicName}
        vitals={vitals}
        onInitiateTriage={onInitiateTriage}
      />
    </div>
  );
}
