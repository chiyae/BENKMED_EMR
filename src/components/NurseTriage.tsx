import React, { lazy, Suspense, useState, useEffect, useMemo } from 'react';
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
  InventoryItem,
  InsuranceVerification,
  InsuranceVerificationStatus,
  AllergyRecord,
  AllergySeverity,
  CurrentMedicationItem,
  TriageDraft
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
  RotateCcw,
  Trash2
} from 'lucide-react';
import FamilyPlanningManager from './FamilyPlanningManager';
import PatientStickerModal from './PatientStickerModal';
import AllPatientsDirectoryPage from './AllPatientsDirectoryPage';
import { Button, Input, Select, Badge, Card, ClinicalAlert } from './ui';

const ArtClinicManager = lazy(() => import('./ArtClinicManager'));

interface NurseTriageProps {
  patients: Patient[];
  vitals: Vitals[];
  clinicSettings?: ClinicSettings;
  onRegisterPatient: (
    patient: Omit<Patient, 'id' | 'registeredAt' | 'status'> & { status?: Patient['status'] },
    insuranceVerification?: InsuranceVerification
  ) => Patient | void;
  onRecordVitals: (
    vitals: Omit<Vitals, 'id' | 'recordedAt'>,
    screening?: {
      noKnownAllergies: boolean;
      allergyRecords: AllergyRecord[];
      noChronicConditions: boolean;
      chronicConditions: string[];
      noCurrentMedications: boolean;
      currentMedications: CurrentMedicationItem[];
    },
    options?: {
      targetStatus?: 'waiting_consult' | 'discharged';
    }
  ) => void;
  onSaveTriageDraft?: (patientId: string, draft: TriageDraft) => void;
  onInitiateTriage: (
    patientId: string,
    options?: {
      destinationQueue?: DestinationQueue;
      visitType?: VisitType;
      priority?: VisitPriority;
      insuranceVerification?: InsuranceVerification;
    }
  ) => Patient | void;
  onRemoveTriagePatient?: (patientId: string) => void;
  recordedByName?: string;
  insuranceProviders?: InsuranceProvider[];
  artClients?: ArtClient[];
  artVisits?: ArtVisit[];
  onAddArtClient?: (client: Omit<ArtClient, 'id'>) => void;
  onUpdateArtClient?: (client: ArtClient) => void;
  onAddArtVisit?: (visit: Omit<ArtVisit, 'id'>) => void;
  fpClients?: FamilyPlanningClient[];
  fpVisits?: FamilyPlanningVisit[];
  isLoadingData?: boolean;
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

const STANDARD_CHRONIC_DISEASES = [
  'Hypertension',
  'Diabetes',
  'HIV',
  'Asthma',
  'Epilepsy',
  'TB',
  'Heart disease',
  'Kidney disease',
  'Sickle cell',
] as const;

export default function NurseTriage({ 
  patients, 
  vitals, 
  onRegisterPatient, 
  onRecordVitals, 
  onSaveTriageDraft,
  onInitiateTriage,
  onRemoveTriagePatient,
  recordedByName = 'Not recorded',
  insuranceProviders = [],
  artClients = [],
  artVisits = [],
  onAddArtClient = () => {},
  onUpdateArtClient = () => {},
  onAddArtVisit = () => {},
  fpClients = [],
  fpVisits = [],
  isLoadingData = false,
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
  const [regInsuranceStatus, setRegInsuranceStatus] = useState<InsuranceVerificationStatus>('unverified');
  const [regInsuranceValidThrough, setRegInsuranceValidThrough] = useState('');
  const [regInsuranceRemainingCover, setRegInsuranceRemainingCover] = useState('');
  const [regInsuranceReference, setRegInsuranceReference] = useState('');
  const [regConsentData, setRegConsentData] = useState<boolean>(true);
  const [regConsentSms, setRegConsentSms] = useState<boolean>(false);
  const [regStep, setRegStep] = useState<1 | 2>(1);
  const [regMessage, setRegMessage] = useState('');
  const [regError, setRegError] = useState('');
  const [pendingInsuranceCheckIn, setPendingInsuranceCheckIn] = useState<{
    patient: Patient;
    options?: { destinationQueue?: DestinationQueue; visitType?: VisitType; priority?: VisitPriority };
    origin: 'existing' | 'possible_duplicate';
  } | null>(null);
  const [checkInInsuranceStatus, setCheckInInsuranceStatus] =
    useState<InsuranceVerificationStatus>('unverified');
  const [checkInInsurancePolicyNumber, setCheckInInsurancePolicyNumber] = useState('');
  const [checkInInsuranceValidThrough, setCheckInInsuranceValidThrough] = useState('');
  const [checkInInsuranceRemainingCover, setCheckInInsuranceRemainingCover] = useState('');
  const [checkInInsuranceReference, setCheckInInsuranceReference] = useState('');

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
        if (d.regInsuranceStatus) setRegInsuranceStatus(d.regInsuranceStatus);
        if (d.regInsuranceValidThrough) setRegInsuranceValidThrough(d.regInsuranceValidThrough);
        if (d.regInsuranceRemainingCover) setRegInsuranceRemainingCover(d.regInsuranceRemainingCover);
        if (d.regInsuranceReference) setRegInsuranceReference(d.regInsuranceReference);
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

  // Clinical Screening State (Allergies, Chronic Diseases / NCDs, Current Medicines)
  const [noKnownAllergies, setNoKnownAllergies] = useState(false);
  const [allergyRecords, setAllergyRecords] = useState<AllergyRecord[]>([]);
  const [newAllergen, setNewAllergen] = useState('');
  const [newAllergySeverity, setNewAllergySeverity] = useState<AllergySeverity>('Mild');

  const [noChronicConditions, setNoChronicConditions] = useState(false);
  const [chronicConditions, setChronicConditions] = useState<string[]>([]);
  const [newOtherCondition, setNewOtherCondition] = useState('');

  const [noCurrentMedications, setNoCurrentMedications] = useState(false);
  const [currentMedications, setCurrentMedications] = useState<CurrentMedicationItem[]>([]);
  const [newMedName, setNewMedName] = useState('');
  const [newMedDose, setNewMedDose] = useState('');
  const [newMedFreq, setNewMedFreq] = useState('');

  const [triageFeedback, setTriageFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isTriageQueueExpanded, setIsTriageQueueExpanded] = useState(true);
  const vitalsEntryRef = React.useRef<HTMLElement | null>(null);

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

  // Auto-select first patient in waiting_triage when entering Search Clients / Vitals tab
  useEffect(() => {
    if (activeTab === 'waiting_triage') {
      const stillValid = selectedPatientId && triageQueue.some(p => p.id === selectedPatientId);
      if (!stillValid) {
        setSelectedPatientId(triageQueue.length > 0 ? triageQueue[0].id : null);
      }
    }
  }, [activeTab, triageQueue, selectedPatientId]);

  const selectTriagePatient = (patientId: string) => {
    setSelectedPatientId(patientId);
    setIsTriageQueueExpanded(false);
    window.requestAnimationFrame(() => {
      vitalsEntryRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  };

  // Hydrate Vitals & Screening state whenever selectedPatientId changes (draft -> prior patient record -> blank)
  useEffect(() => {
    setNewAllergen('');
    setNewAllergySeverity('Mild');
    setNewOtherCondition('');
    setNewMedName('');
    setNewMedDose('');
    setNewMedFreq('');
    setTriageFeedback(null);

    if (!selectedPatientId) {
      setBpSys('');
      setBpDia('');
      setHeartRate('');
      setTemp('');
      setRespRate('');
      setWeight('');
      setSpo2('');
      setNoKnownAllergies(false);
      setAllergyRecords([]);
      setNoChronicConditions(false);
      setChronicConditions([]);
      setNoCurrentMedications(false);
      setCurrentMedications([]);
      return;
    }

    const pat = patients.find(p => p.id === selectedPatientId);
    if (!pat) return;

    const draft = pat.triageDraft;
    if (draft && draft.patientId === pat.id) {
      setBpSys(draft.bpSystolic || '');
      setBpDia(draft.bpDiastolic || '');
      setTemp(draft.temp || '');
      setHeartRate(draft.heartRate || '');
      setSpo2(draft.spo2 || '');
      setRespRate(draft.respiratoryRate || '');
      setWeight(draft.weight || '');
      setNoKnownAllergies(Boolean(draft.noKnownAllergies));
      setAllergyRecords(Array.isArray(draft.allergyRecords) ? draft.allergyRecords : []);
      setNoChronicConditions(Boolean(draft.noChronicConditions));
      setChronicConditions(Array.isArray(draft.chronicConditions) ? draft.chronicConditions : []);
      setNoCurrentMedications(Boolean(draft.noCurrentMedications));
      setCurrentMedications(Array.isArray(draft.currentMedications) ? draft.currentMedications : []);
      return;
    }

    // Fresh vitals per encounter, pre-populated longitudinal screening from patient file
    setBpSys('');
    setBpDia('');
    setHeartRate('');
    setTemp('');
    setRespRate('');
    setWeight('');
    setSpo2('');

    const existingAllergies: AllergyRecord[] =
      Array.isArray(pat.allergyRecords) && pat.allergyRecords.length > 0
        ? pat.allergyRecords
        : Array.isArray(pat.allergies) && pat.allergies.length > 0
        ? pat.allergies.filter(Boolean).map(a => ({ allergen: a, severity: 'Moderate' as AllergySeverity }))
        : [];
    setAllergyRecords(existingAllergies);
    setNoKnownAllergies(Boolean(pat.noKnownAllergies) && existingAllergies.length === 0);

    const existingChronic = Array.isArray(pat.chronicConditions) ? pat.chronicConditions.filter(Boolean) : [];
    setChronicConditions(existingChronic);
    setNoChronicConditions(Boolean(pat.noChronicConditions) && existingChronic.length === 0);

    const existingMeds = Array.isArray(pat.currentMedications) ? pat.currentMedications.filter(m => m.medicine?.trim()) : [];
    setCurrentMedications(existingMeds);
    setNoCurrentMedications(Boolean(pat.noCurrentMedications) && existingMeds.length === 0);
  }, [selectedPatientId]);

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
    const consultResolved = resolveItemTariffPrice(baseConsult, 'C-FEE', selectedProvider);
    const consultSplit = calculateCopayAndClaim(consultResolved.price, selectedProvider);
    const insurerConsultPayable =
      selectedProvider && regInsuranceStatus === 'active'
        ? Math.min(consultSplit.claimAmount, Math.max(0, Number(regInsuranceRemainingCover) || 0))
        : 0;
    return {
      tierName: selectedProvider
        ? `${selectedProvider.name} (${selectedProvider.code})`
        : regPaymentScheme === 'sacco'
          ? 'SACCO / Microfinance Tariff (No active scheme selected)'
          : regPaymentScheme === 'insurance'
            ? 'Insurance Tariff (No active insurer selected)'
            : 'Standard Cash Tariff (100% Patient)',
      consultFee: consultResolved.price,
      copayPercent: selectedProvider ? selectedProvider.copayPercent : 100,
      patientConsultPayable: consultResolved.price - insurerConsultPayable,
      insurerConsultPayable,
    };
  }, [clinicSettings, selectedProvider, regPaymentScheme, regInsuranceStatus, regInsuranceRemainingCover]);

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
    setRegInsuranceStatus('unverified');
    setRegInsuranceValidThrough('');
    setRegInsuranceRemainingCover('');
    setRegInsuranceReference('');
    if (scheme === 'cash') {
      setRegInsuranceProviderId('INS-CASH');
      setRegInsurancePolicyNumber('');
      setRegInsuranceStatus('unverified');
      setRegInsuranceValidThrough('');
      setRegInsuranceRemainingCover('');
      setRegInsuranceReference('');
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
      regInsuranceStatus,
      regInsuranceValidThrough,
      regInsuranceRemainingCover,
      regInsuranceReference,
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

    if (!first || !last || isNaN(parsedAge) || parsedAge < 0) {
      setRegError('Please fill in all required fields: First name, Surname, and Age.');
      return;
    }

    if (isUnder18 && !regNoNokAvailable && !regNokName.trim()) {
      setRegError('Next of Kin / Guardian name is required for patients under 18 (or mark "No next of kin available").');
      return;
    }

    if (!regConsentData) {
      setRegError('Patient or guardian consent to clinical data recording is required before registering.');
      return;
    }

    if (queueForService && selectedProvider && regInsuranceStatus === 'active') {
      const remainingCover = Number(regInsuranceRemainingCover);
      if (!regInsurancePolicyNumber.trim()) {
        setRegError('Enter the member / policy ID before confirming active insurance cover.');
        return;
      }
      if (regInsuranceRemainingCover.trim() === '' || !Number.isFinite(remainingCover) || remainingCover < 0) {
        setRegError('Enter the remaining cover amount reported by the insurer (enter 0 if exhausted).');
        return;
      }
      if (regInsuranceValidThrough && regInsuranceValidThrough < new Date().toISOString().slice(0, 10)) {
        setRegError('The cover expiry date has passed. Record the policy as inactive or verify it again.');
        return;
      }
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

    const insuranceVerification = selectedProvider
      ? {
          status: regInsuranceStatus,
          checkedAt: new Date().toISOString(),
          checkedBy: recordedByName,
          policyNumber: regInsurancePolicyNumber.trim() || undefined,
          validThrough: regInsuranceValidThrough || undefined,
          remainingCoverAmount:
            regInsuranceStatus === 'active' && regInsuranceRemainingCover.trim() !== ''
              ? Number(regInsuranceRemainingCover)
              : undefined,
          reference: regInsuranceReference.trim() || undefined
        } satisfies InsuranceVerification
      : undefined;
    const created = onRegisterPatient(
      patientPayload,
      queueForService ? insuranceVerification : undefined
    );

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

  const completePatientCheckIn = (
    patient: Patient,
    options?: { destinationQueue?: DestinationQueue; visitType?: VisitType; priority?: VisitPriority },
    insuranceVerification?: InsuranceVerification
  ) => {
    onInitiateTriage(patient.id, { ...options, insuranceVerification });
    setSelectedPatientId(patient.id);
  };

  const requestPatientCheckIn = (
    patientId: string,
    options?: { destinationQueue?: DestinationQueue; visitType?: VisitType; priority?: VisitPriority },
    origin: 'existing' | 'possible_duplicate' = 'existing'
  ) => {
    const patient = patients.find(item => item.id === patientId);
    if (!patient) return;

    if (patient.insuranceProviderId && patient.insuranceProviderId !== 'INS-CASH' && patient.insuranceProviderId !== 'cash') {
      setCheckInInsuranceStatus('unverified');
      setCheckInInsurancePolicyNumber(patient.insurancePolicyNumber || '');
      setCheckInInsuranceValidThrough('');
      setCheckInInsuranceRemainingCover('');
      setCheckInInsuranceReference('');
      setPendingInsuranceCheckIn({ patient, options, origin });
      return;
    }

    completePatientCheckIn(patient, options);
    if (origin === 'possible_duplicate') {
      const target = { ...patient, destinationQueue: options?.destinationQueue || 'consultation' };
      setJustRegisteredPatient(target);
      setRegStep(2);
      resetRegistrationForm(true);
      setRegMessage(`Existing patient ${target.name} (${target.id}) routed to the queue.`);
    }
  };

  const confirmInsuranceCheckIn = () => {
    if (!pendingInsuranceCheckIn) return;
    const { patient, options, origin } = pendingInsuranceCheckIn;
    const remainingCover = Number(checkInInsuranceRemainingCover);
    if (checkInInsuranceStatus === 'active') {
      if (!checkInInsurancePolicyNumber.trim()) {
        setRegError('Enter the member / policy ID before confirming active insurance cover.');
        return;
      }
      if (checkInInsuranceRemainingCover.trim() === '' || !Number.isFinite(remainingCover) || remainingCover < 0) {
        setRegError('Enter the remaining cover amount reported by the insurer (enter 0 if exhausted).');
        return;
      }
      if (checkInInsuranceValidThrough && checkInInsuranceValidThrough < new Date().toISOString().slice(0, 10)) {
        setRegError('The cover expiry date has passed. Record the policy as inactive or verify it again.');
        return;
      }
    }

    const insuranceVerification: InsuranceVerification = {
      status: checkInInsuranceStatus,
      checkedAt: new Date().toISOString(),
      checkedBy: recordedByName,
      policyNumber: checkInInsurancePolicyNumber.trim() || undefined,
      validThrough: checkInInsuranceValidThrough || undefined,
      remainingCoverAmount:
        checkInInsuranceStatus === 'active' ? remainingCover : undefined,
      reference: checkInInsuranceReference.trim() || undefined
    };
    completePatientCheckIn(patient, options, insuranceVerification);
    setPendingInsuranceCheckIn(null);
    setRegError('');

    if (origin === 'possible_duplicate') {
      const target = { ...patient, destinationQueue: options?.destinationQueue || 'consultation' };
      setJustRegisteredPatient(target);
      setRegStep(2);
      resetRegistrationForm(true);
      setRegMessage(`Existing patient ${target.name} (${target.id}) routed to the queue.`);
    }
  };

  const recordedVitalsCount = [bpSys, bpDia, temp, heartRate, spo2, respRate, weight].filter(
    v => v.trim() !== '' && !isNaN(Number(v)) && Number(v) > 0
  ).length;

  const isAllergiesScreened = noKnownAllergies || allergyRecords.length > 0;
  const isChronicScreened = noChronicConditions || chronicConditions.length > 0;
  const isMedsScreened = noCurrentMedications || currentMedications.length > 0 || Boolean(newMedName.trim());
  const isScreeningConfirmed = isAllergiesScreened && isChronicScreened && isMedsScreened;

  const customChronicDiseases = useMemo(
    () =>
      chronicConditions.filter(
        c => !STANDARD_CHRONIC_DISEASES.some(std => std.toLowerCase() === c.toLowerCase())
      ),
    [chronicConditions]
  );

  const inventoryMedicineSuggestions = useMemo(
    () =>
      Array.from(
        new Set(
          inventory
            .filter(i => i.prescribable !== false)
            .map(i => i.name)
            .filter(Boolean)
        )
      ),
    [inventory]
  );

  const handleAddAllergy = () => {
    const trimmed = newAllergen.trim();
    if (!trimmed) return;
    if (allergyRecords.some(a => a.allergen.toLowerCase() === trimmed.toLowerCase())) {
      setNewAllergen('');
      return;
    }
    setNoKnownAllergies(false);
    setAllergyRecords(prev => [
      ...prev,
      { allergen: trimmed, severity: newAllergySeverity, recordedAt: new Date().toISOString().slice(0, 10) }
    ]);
    setNewAllergen('');
    setNewAllergySeverity('Mild');
  };

  const handleToggleChronicDisease = (condition: string) => {
    const exists = chronicConditions.some(c => c.toLowerCase() === condition.toLowerCase());
    if (exists) {
      setChronicConditions(prev => prev.filter(c => c.toLowerCase() !== condition.toLowerCase()));
    } else {
      setNoChronicConditions(false);
      setChronicConditions(prev => [...prev, condition]);
    }
  };

  const handleAddOtherCondition = () => {
    const trimmed = newOtherCondition.trim();
    if (!trimmed) return;
    if (!chronicConditions.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
      setNoChronicConditions(false);
      setChronicConditions(prev => [...prev, trimmed]);
    }
    setNewOtherCondition('');
  };

  const handleAddCurrentMedicine = () => {
    const med = newMedName.trim();
    if (!med) return;
    setNoCurrentMedications(false);
    setCurrentMedications(prev => [
      ...prev,
      {
        medicine: med,
        dose: newMedDose.trim() || undefined,
        frequency: newMedFreq.trim() || undefined,
      }
    ]);
    setNewMedName('');
    setNewMedDose('');
    setNewMedFreq('');
  };

  const handleSaveVitalsDraft = () => {
    if (!selectedPatientId) {
      setTriageFeedback({ type: 'error', text: 'Select a patient from the queue before saving a draft.' });
      return;
    }
    const pendingMedList =
      !noCurrentMedications && newMedName.trim()
        ? [
            ...currentMedications,
            {
              medicine: newMedName.trim(),
              dose: newMedDose.trim() || undefined,
              frequency: newMedFreq.trim() || undefined,
            },
          ]
        : currentMedications;

    if (!noCurrentMedications && newMedName.trim()) {
      setCurrentMedications(pendingMedList);
      setNewMedName('');
      setNewMedDose('');
      setNewMedFreq('');
    }

    const draft: TriageDraft = {
      patientId: selectedPatientId,
      bpSystolic: bpSys.trim() || undefined,
      bpDiastolic: bpDia.trim() || undefined,
      temp: temp.trim() || undefined,
      heartRate: heartRate.trim() || undefined,
      spo2: spo2.trim() || undefined,
      respiratoryRate: respRate.trim() || undefined,
      weight: weight.trim() || undefined,
      noKnownAllergies,
      allergyRecords: noKnownAllergies ? [] : allergyRecords,
      noChronicConditions,
      chronicConditions: noChronicConditions ? [] : chronicConditions,
      noCurrentMedications,
      currentMedications: noCurrentMedications ? [] : pendingMedList,
      savedAt: new Date().toISOString(),
    };

    onSaveTriageDraft?.(selectedPatientId, draft);
    setTriageFeedback({
      type: 'success',
      text: `Draft saved for ${currentSelectedPatient?.name || selectedPatientId}. Patient remains in triage queue.`,
    });
  };

  const submitVitalsWithTarget = (targetStatus: 'waiting_consult' | 'discharged') => {
    if (!selectedPatientId) {
      setTriageFeedback({ type: 'error', text: 'Please select a waiting patient first.' });
      return;
    }

    if (recordedVitalsCount === 0) {
      setTriageFeedback({
        type: 'error',
        text: targetStatus === 'discharged'
          ? 'Record at least one vital sign (e.g. blood pressure) before saving.'
          : 'Record at least one vital sign before sending to consultation, or use Save draft.',
      });
      return;
    }

    const finalMedications =
      !noCurrentMedications && newMedName.trim()
        ? [
            ...currentMedications,
            {
              medicine: newMedName.trim(),
              dose: newMedDose.trim() || undefined,
              frequency: newMedFreq.trim() || undefined,
            },
          ]
        : currentMedications;

    const finalAllergies = noKnownAllergies ? [] : allergyRecords;
    const finalChronic = noChronicConditions ? [] : chronicConditions;
    const finalMeds = noCurrentMedications ? [] : finalMedications;

    const submittedPatientName = currentSelectedPatient?.name || selectedPatientId;

    onRecordVitals(
      {
        patientId: selectedPatientId,
        bpSystolic: parseInt(bpSys, 10) || 0,
        bpDiastolic: parseInt(bpDia, 10) || 0,
        heartRate: parseInt(heartRate, 10) || 0,
        temp: parseFloat(temp) || 0,
        respiratoryRate: parseInt(respRate, 10) || 0,
        weight: parseFloat(weight) || 0,
        spo2: parseInt(spo2, 10) || 0,
        recordedBy: recordedByName,
      },
      {
        noKnownAllergies,
        allergyRecords: finalAllergies,
        noChronicConditions,
        chronicConditions: finalChronic,
        noCurrentMedications,
        currentMedications: finalMeds,
      },
      { targetStatus }
    );

    const remainingNext = triageQueue.find(p => p.id !== selectedPatientId);
    setSelectedPatientId(remainingNext ? remainingNext.id : null);
    setBpSys('');
    setBpDia('');
    setHeartRate('');
    setTemp('');
    setRespRate('');
    setWeight('');
    setSpo2('');
    setNewMedName('');
    setNewMedDose('');
    setNewMedFreq('');
    setTriageFeedback({
      type: 'success',
      text:
        targetStatus === 'discharged'
          ? `${submittedPatientName} vitals saved without consultation (completed).`
          : `${submittedPatientName} vitals & screening saved and sent to doctor consultation.`,
    });
  };

  const handleVitalsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitVitalsWithTarget('waiting_consult');
  };

  // Helper for checking abnormal vitals (ignores blank/zero unentered fields)
  const getVitalsStatus = (sys: number, dia: number, hr: number, t: number, sp: number) => {
    const alerts: string[] = [];
    if ((sys > 0 && sys >= 140) || (dia > 0 && dia >= 90)) alerts.push('Hypertension Stage (Elevated Blood Pressure)');
    if (sys > 0 && sys < 90) alerts.push('Hypotension (Low Blood Pressure)');
    if (t > 0 && t >= 38.0) alerts.push('Hyperthermia (Fever)');
    if (t > 0 && t < 35.5) alerts.push('Hypothermia (Low Temp)');
    if (sp > 0 && sp < 95) alerts.push('Hypoxia (Low SpO2)');
    if (hr > 0 && hr > 100) alerts.push('Tachycardia (High Heart Rate)');
    if (hr > 0 && hr < 55) alerts.push('Bradycardia (Low Heart Rate)');
    return alerts;
  };

  const currentSelectedPatient = patients.find(p => p.id === selectedPatientId);
  const selectedAlerts = currentSelectedPatient 
    ? getVitalsStatus(
        parseFloat(bpSys) || 0,
        parseFloat(bpDia) || 0,
        parseInt(heartRate, 10) || 0,
        parseFloat(temp) || 0,
        parseInt(spo2, 10) || 0
      )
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
          <span>Triage Queue</span>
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
        <Suspense fallback={<div className="p-4 text-sm text-muted-foreground font-body" role="status">Loading ART clinic...</div>}>
          <ArtClinicManager
            artClients={artClients}
            artVisits={artVisits}
            patients={patients}
            clinicSettings={clinicSettings}
            recordedByName={recordedByName}
            onAddArtClient={onAddArtClient}
            onUpdateArtClient={onUpdateArtClient}
            onAddArtVisit={onAddArtVisit}
            inventory={inventory}
            currency={currency}
          />
        </Suspense>
      )}

      {/* View: Family Planning */}
      {activeTab === 'family_planning' && (
        <FamilyPlanningManager
          fpClients={fpClients}
          fpVisits={fpVisits}
          isLoadingData={isLoadingData}
          patients={patients}
          clinicSettings={clinicSettings}
          recordedByName={recordedByName}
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
                    requestPatientCheckIn(
                      possibleDuplicate.id,
                      {
                        destinationQueue: regDestinationQueue,
                        visitType: 'Follow-up',
                        priority: regPriority
                      },
                      'possible_duplicate'
                    );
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
                        Phone number
                      </label>
                      <div className="flex items-center">
                        <span className="h-8 px-2 inline-flex items-center rounded-l-lg border border-r-0 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 text-xs font-mono font-semibold">
                          +265
                        </span>
                        <Input
                          type="tel"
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
                          Phone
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
                            onChange={(e) => {
                              setRegInsuranceProviderId(e.target.value);
                              setRegInsuranceStatus('unverified');
                              setRegInsuranceValidThrough('');
                              setRegInsuranceRemainingCover('');
                              setRegInsuranceReference('');
                            }}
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

                  {selectedProvider && (
                    <div className="rounded-lg border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-800 p-3 space-y-2">
                      <div className="flex items-start gap-2 text-[11px] text-slate-700 dark:text-slate-200">
                        <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
                        <p>
                          Verify membership with the insurer, then record the reported status and remaining cover.
                          Unverified or inactive policies will be billed as patient-pay.
                        </p>
                      </div>
                      <div className="grid grid-cols-12 gap-2">
                        <div className="col-span-12 sm:col-span-4">
                          <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                            Verification status
                          </label>
                          <Select
                            value={regInsuranceStatus}
                            onChange={(e) => setRegInsuranceStatus(e.target.value as InsuranceVerificationStatus)}
                          >
                            <option value="unverified">Not verified</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive / not eligible</option>
                          </Select>
                        </div>
                        {regInsuranceStatus === 'active' && (
                          <>
                            <div className="col-span-12 sm:col-span-4">
                              <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                                Remaining cover ({currency}) *
                              </label>
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                required
                                value={regInsuranceRemainingCover}
                                onChange={(e) => setRegInsuranceRemainingCover(e.target.value)}
                                placeholder="Enter 0 if exhausted"
                              />
                            </div>
                            <div className="col-span-12 sm:col-span-4">
                              <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                                Cover valid through
                              </label>
                              <Input
                                type="date"
                                value={regInsuranceValidThrough}
                                onChange={(e) => setRegInsuranceValidThrough(e.target.value)}
                              />
                            </div>
                          </>
                        )}
                        <div className="col-span-12">
                          <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-0.5">
                            Insurer verification reference / notes
                          </label>
                          <Input
                            type="text"
                            value={regInsuranceReference}
                            onChange={(e) => setRegInsuranceReference(e.target.value)}
                            placeholder="Portal reference, call reference, or brief notes"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Registration is free; service charges are shown and billed by the relevant clinic. */}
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
                        OPD consultation service fee
                      </div>
                      <div className="font-bold text-teal-700 dark:text-teal-300">
                        {currency} {billingSummary.consultFee.toLocaleString()}
                      </div>
                      {selectedProvider && (
                        <p className="text-[10px] text-slate-600 dark:text-slate-300">
                          Patient pays {currency} {billingSummary.patientConsultPayable.toLocaleString()} ·
                          insurer share {currency} {billingSummary.insurerConsultPayable.toLocaleString()}
                        </p>
                      )}
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Registration is free. This service fee is billed only if an OPD consultation is provided.
                      </p>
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

      {/* View: Search Clients / Record Vitals & Screening Workspace */}
      {activeTab === 'waiting_triage' && (
        <div className="space-y-3.5 text-[13px] text-[#1a1d33] dark:text-[#e8ecf6]">
          {/* Top Search Clients Bar (Quick Patient Lookup / Returning Visit Routing) */}
          <div className="bg-white dark:bg-[#121a3a] rounded-[14px] border border-[#d9dcee] dark:border-[#25325a] p-3 sm:px-4 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 shrink-0">
                <Search className="w-4 h-4 text-[#0d9488] dark:text-[#2dd4bf]" />
                <h3 className="font-bold text-[#1a1d33] dark:text-[#e8ecf6] text-[12px] uppercase tracking-[0.04em]">
                  Find a patient
                </h3>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1 sm:max-w-2xl w-full">
                <div className="relative flex-1 min-w-[200px]">
                  <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                    <Search className="h-3.5 w-3.5 text-[#6b779a]" />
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
                    className="pl-8 pr-7 w-full h-[36px] text-[13px] border border-[#d9dcee] dark:border-[#2b3764] rounded-[9px] bg-[#f4f5fb] dark:bg-[#0a0e26] text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] focus:outline-hidden focus:border-[#14b8a6] dark:focus:border-[#2dd4bf]"
                  />
                  {existingSearchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setExistingSearchQuery('');
                        setSubmittedSearchQuery('');
                      }}
                      className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-[#6b779a] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer"
                    >
                      <span className="text-xs font-bold leading-none">×</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleFindPatient}
                  className="h-[36px] px-3.5 rounded-[9px] bg-[#14b8a6] hover:bg-[#0d9488] text-[#04201d] font-semibold text-[13px] flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Search patients</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setActiveTab('all_patients'); setSelectedPatientId(null); }}
                  className="h-[36px] px-3.5 rounded-[9px] bg-[#ede9fe] hover:bg-[#ddd6fe] dark:bg-[#1d1a4d] dark:hover:bg-[#272266] text-[#3b1fa8] dark:text-[#ddd6fe] font-semibold text-[13px] border border-[#c4b5fd] dark:border-[#4c3fa3] flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Patient directory</span>
                </button>
              </div>
            </div>

            {submittedSearchQuery && (
              <div className="border border-[#14b8a6]/40 dark:border-[#1f8f82] rounded-[10px] overflow-hidden max-h-48 overflow-y-auto divide-y divide-[#d9dcee] dark:divide-[#25325a] bg-[#f8fafc] dark:bg-[#0a0e26]">
                <div className="px-3 py-1.5 bg-[#ccfbf1]/40 dark:bg-[#0d3a3a]/60 flex items-center justify-between border-b border-[#14b8a6]/30 dark:border-[#1f8f82]/60">
                  <span className="text-[11px] font-bold text-[#0f766e] dark:text-[#5eead4]">
                    Search Results for &quot;{submittedSearchQuery}&quot;
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedSearchQuery('');
                      setExistingSearchQuery('');
                    }}
                    className="text-[11px] text-[#4a5072] dark:text-[#8a96b8] hover:underline cursor-pointer"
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
                    return <p className="p-3 text-xs text-[#6b779a] italic text-center">No matching clients found for &quot;{submittedSearchQuery}&quot;.</p>;
                  }

                  return filtered.map(patient => {
                    const isAlreadyInQueue = patient.status === 'waiting_triage';
                    return (
                      <div key={patient.id} className="p-2.5 sm:px-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-white dark:hover:bg-[#121a3a] transition-colors text-xs">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-[#1a1d33] dark:text-[#e8ecf6]">{patient.name}</span>
                            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-[6px] border border-[#d9dcee] dark:border-[#2b3764] text-[#4a5072] dark:text-[#cbd3e6]">
                              {patient.id}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#4a5072] dark:text-[#8a96b8] font-mono mt-0.5">
                            {patient.gender} · {patient.ageValue ?? patient.age} {patient.ageUnit === 'months' ? 'mos' : 'yrs'} {patient.dob ? `(DOB: ${patient.dob})` : ''}{patient.phone ? ` · ${patient.phone}` : ''} · <span className="capitalize font-semibold">{patient.status.replace('_', ' ')}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenPatientSticker(patient)}
                            className="px-2.5 py-1 rounded-[7px] bg-[#ede9fe] hover:bg-[#ddd6fe] dark:bg-[#1d1a4d] dark:hover:bg-[#272266] text-[#3b1fa8] dark:text-[#ddd6fe] font-semibold text-[11px] border border-[#c4b5fd] dark:border-[#4c3fa3] flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Sticker</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (!isAlreadyInQueue) {
                                requestPatientCheckIn(patient.id);
                              }
                              selectTriagePatient(patient.id);
                              setSubmittedSearchQuery('');
                              setExistingSearchQuery('');
                            }}
                            className={`px-2.5 py-1 rounded-[7px] text-[11px] font-semibold cursor-pointer transition-colors ${
                              isAlreadyInQueue
                                ? 'bg-[#f4f5fb] dark:bg-[#0d3a3a] text-[#0f766e] dark:text-[#5eead4] border border-[#14b8a6]/40 dark:border-[#1f8f82]'
                                : 'bg-[#14b8a6] hover:bg-[#0d9488] text-[#04201d]'
                            }`}
                          >
                            {isAlreadyInQueue ? 'Select for Vitals' : 'Check in for triage'}
                          </button>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </div>

          {/* Record Vitals Header */}
          <section className="bg-white dark:bg-[#121a3a] border border-[#d9dcee] dark:border-[#25325a] rounded-[14px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono text-[10px] font-semibold tracking-[0.08em] uppercase text-[#4a5072] dark:text-[#7f8bb0]">
                RECEPTION · {clinicName.toUpperCase()}
              </div>
              <div className="text-[19px] font-bold tracking-tight text-[#1a1d33] dark:text-white mt-0.5">
                Record vitals &amp; screening
              </div>
            </div>

            <div className="font-mono text-[12px] font-medium text-[#4a5072] dark:text-[#8a96b8] ml-auto">
              {triageQueue.length} {triageQueue.length === 1 ? 'patient' : 'patients'} awaiting vitals
            </div>
          </section>

          {/* Inline Validation / Draft Saved Banner */}
          {triageFeedback && (
            <div
              role="status"
              className={`px-3.5 py-2.5 rounded-[10px] border text-xs font-semibold flex items-center justify-between gap-3 ${
                triageFeedback.type === 'success'
                  ? 'bg-[#ccfbf1]/50 dark:bg-[#0d3a3a]/70 border-[#14b8a6]/50 dark:border-[#1f8f82] text-[#0f766e] dark:text-[#5eead4]'
                  : 'bg-[#ffe4e6] dark:bg-[#2a1224] border-[#f43f5e]/50 dark:border-[#7f2a3d] text-[#be123c] dark:text-[#fda4b4]'
              }`}
            >
              <span>{triageFeedback.text}</span>
              <button
                type="button"
                onClick={() => setTriageFeedback(null)}
                className="font-bold px-1.5 cursor-pointer"
                aria-label="Dismiss message"
              >
                ×
              </button>
            </div>
          )}

          {/* Main 2-Column Workspace Grid */}
          <form onSubmit={handleVitalsSubmit} className="space-y-3.5">
            <section className="bg-white dark:bg-slate-800 border border-[#d9dcee] dark:border-[#25325a] rounded-[14px] overflow-hidden">
              <div className="px-4 py-3 flex items-center justify-between border-b border-[#d9dcee] dark:border-[#25325a]">
                <div>
                  <h3 className="text-sm font-bold text-[#1a1d33] dark:text-white">Patients waiting for triage</h3>
                  <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
                    Select a patient to record their vitals. Remove patients who should no longer be in this queue.
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#ccfbf1] dark:bg-[#0d3a3a] px-2.5 py-1 text-xs font-semibold text-[#0f766e] dark:text-[#5eead4]">
                  {triageQueue.length} waiting
                </span>
              </div>

              {triageQueue.length > 0 && isTriageQueueExpanded ? (
                <ul className="divide-y divide-[#d9dcee] dark:divide-[#25325a]">
                  {triageQueue.map(patient => {
                    const isSelected = patient.id === selectedPatientId;
                    return (
                      <li
                        key={patient.id}
                        className={`flex items-center gap-2 px-3 py-2 ${
                          isSelected ? 'bg-[#f0fdfa] dark:bg-slate-700' : ''
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => selectTriagePatient(patient.id)}
                          className="flex min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-[#f4f5fb] dark:hover:bg-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                        >
                          <span className="w-8 h-8 shrink-0 rounded-full bg-[#ede9fe] dark:bg-slate-600 text-[#3b1fa8] dark:text-white flex items-center justify-center text-xs font-bold">
                            {(patient.name || '?')[0].toUpperCase()}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="truncate text-xs font-bold text-[#1a1d33] dark:text-white">{patient.name}</span>
                              <span className="font-mono text-[10px] text-[#4a5072] dark:text-[#cbd3e6]">{patient.id}</span>
                              {patient.queueNumber && (
                                <span className="font-mono text-[10px] font-semibold text-teal-700 dark:text-teal-300">{patient.queueNumber}</span>
                              )}
                              {patient.priority === 'urgent' && (
                                <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-rose-700 dark:bg-rose-950 dark:text-rose-300">Urgent</span>
                              )}
                            </span>
                            <span className="block truncate text-[10px] text-[#4a5072] dark:text-[#b4bad6]">
                              {patient.gender} · {patient.ageValue ?? patient.age} {patient.ageUnit === 'months' ? 'mos' : 'yrs'}
                              {patient.phone ? ` · ${patient.phone}` : ''}
                            </span>
                          </span>
                          <span className={`shrink-0 text-[10px] font-semibold ${isSelected ? 'text-teal-700 dark:text-teal-300' : 'text-[#4a5072] dark:text-[#b4bad6]'}`}>
                            {isSelected ? 'Selected' : 'Select'}
                          </span>
                        </button>
                        {onRemoveTriagePatient && (
                          <button
                            type="button"
                            aria-label={`Remove ${patient.name} from triage queue`}
                            title={`Remove ${patient.name} from triage queue`}
                            onClick={() => onRemoveTriagePatient(patient.id)}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : triageQueue.length > 0 && currentSelectedPatient ? (
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#1a1d33] dark:text-white">
                      Selected: {currentSelectedPatient.name}
                    </p>
                    <p className="truncate font-mono text-[10px] text-[#4a5072] dark:text-[#b4bad6]">
                      {currentSelectedPatient.id}
                      {currentSelectedPatient.queueNumber ? ` · ${currentSelectedPatient.queueNumber}` : ''}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsTriageQueueExpanded(true)}
                    className="shrink-0"
                  >
                    <Users className="mr-1.5 h-3.5 w-3.5" />
                    Change patient
                  </Button>
                </div>
              ) : (
                <p className="px-4 py-6 text-center text-xs text-[#4a5072] dark:text-[#b4bad6]">
                  No patients are currently waiting for triage.
                </p>
              )}
            </section>
            <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_1fr] gap-3.5 items-stretch">
              {/* LEFT COLUMN: Awaiting Vitals + Vital Signs + Medicines Currently In Use */}
              <div className="flex flex-col gap-3.5 min-w-0">
                {/* 1. Awaiting vitals Card */}
                <section className="bg-white dark:bg-[#121a3a] border border-[#d9dcee] dark:border-[#25325a] border-l-[3px] border-l-[#14b8a6] dark:border-l-[#2dd4bf] rounded-[14px] px-[18px] py-4 flex flex-col">
                  <div className="flex items-center gap-2 pb-2.5 mb-3 border-b border-[#d9dcee] dark:border-[#25325a] text-[13px] font-bold tracking-[0.03em] uppercase text-[#1a1d33] dark:text-white">
                    <User className="w-4 h-4 text-[#0d9488] dark:text-[#2dd4bf]" />
                    <span>Awaiting vitals</span>
                    <span className="ml-auto font-mono text-[11px] font-medium text-[#4a5072] dark:text-[#7f8bb0] normal-case tracking-normal">
                      {triageQueue.length} pending
                    </span>
                  </div>

                  {currentSelectedPatient ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-3.5">
                        <span className="w-11 h-11 rounded-full bg-[#ede9fe] dark:bg-[#1d2452] text-[#3b1fa8] dark:text-[#c4b5fd] flex items-center justify-center text-[18px] font-bold shrink-0">
                          {(currentSelectedPatient.name || '?')[0].toUpperCase()}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[16px] font-bold text-[#1a1d33] dark:text-white">
                              {currentSelectedPatient.name}
                            </span>
                            <span className="font-mono text-[11px] font-semibold px-[7px] py-[2px] rounded-[6px] border border-[#d9dcee] dark:border-[#2b3764] text-[#4a5072] dark:text-[#cbd3e6]">
                              {currentSelectedPatient.id}
                            </span>
                            {currentSelectedPatient.queueNumber && (
                              <span className="font-mono text-[11px] font-semibold px-[7px] py-[2px] rounded-[6px] border border-[#14b8a6]/60 dark:border-[#1f8f82] text-[#0f766e] dark:text-[#5eead4]">
                                {currentSelectedPatient.queueNumber}
                              </span>
                            )}
                            {currentSelectedPatient.visitType && (
                              <span className="font-mono text-[11px] font-semibold px-[7px] py-[2px] rounded-[6px] border border-[#d9dcee] dark:border-[#2b3764] text-[#4a5072] dark:text-[#cbd3e6]">
                                {currentSelectedPatient.visitType}
                              </span>
                            )}
                            {currentSelectedPatient.priority === 'urgent' && (
                              <span className="font-mono text-[11px] font-bold px-[7px] py-[2px] rounded-[6px] border border-[#f43f5e]/60 bg-[#ffe4e6] dark:bg-[#2a1224] text-[#be123c] dark:text-[#fda4b4] uppercase">
                                Urgent
                              </span>
                            )}
                            {currentSelectedPatient.triageDraft && (
                              <span className="font-mono text-[10px] font-semibold px-[7px] py-[2px] rounded-[6px] border border-amber-400/50 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
                                Draft loaded
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-[13px] text-[#334155] dark:text-[#cbd3e6]">
                            {currentSelectedPatient.gender} · {currentSelectedPatient.ageValue ?? currentSelectedPatient.age}{' '}
                            {currentSelectedPatient.ageUnit === 'months' ? 'mos' : 'yrs'}
                            {currentSelectedPatient.dob ? ` (DOB ${currentSelectedPatient.dob})` : ''}
                            {currentSelectedPatient.phone ? ` · ${currentSelectedPatient.phone}` : ''}
                          </div>
                          <div className="mt-0.5 text-[12px] text-[#4a5072] dark:text-[#8a96b8] truncate">
                            {currentSelectedPatient.address && currentSelectedPatient.address !== 'N/A'
                              ? currentSelectedPatient.address
                              : 'Address not on file'}
                            {currentSelectedPatient.nextOfKinName
                              ? ` · NOK: ${currentSelectedPatient.nextOfKinName}${
                                  currentSelectedPatient.nextOfKinRelationship
                                    ? ` (${currentSelectedPatient.nextOfKinRelationship})`
                                    : ''
                                }${currentSelectedPatient.nextOfKinPhone ? ` ${currentSelectedPatient.nextOfKinPhone}` : ''}`
                              : ''}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenPatientSticker(currentSelectedPatient)}
                          className="h-[38px] px-3.5 rounded-[9px] text-[13px] font-semibold border border-[#c4b5fd] dark:border-[#4c3fa3] bg-[#ede9fe] hover:bg-[#ddd6fe] dark:bg-[#1d1a4d] dark:hover:bg-[#272266] text-[#3b1fa8] dark:text-[#ddd6fe] cursor-pointer shrink-0 transition-colors"
                        >
                          Sticker
                        </button>
                      </div>

                    </div>
                  ) : (
                    <div className="py-6 text-center text-[#6b779a] dark:text-[#8a96b8] space-y-2.5">
                      <User className="w-9 h-9 mx-auto stroke-1 opacity-60" />
                      <p className="text-xs">No patients are currently waiting in the triage queue.</p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('register')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-xs font-semibold bg-[#ccfbf1] dark:bg-[#0d3a3a] text-[#0f766e] dark:text-[#5eead4] border border-[#14b8a6]/50 dark:border-[#1f8f82] cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        Register a Patient
                      </button>
                    </div>
                  )}
                </section>

                {/* 2. Vital signs Card */}
                <section ref={vitalsEntryRef} className="bg-white dark:bg-[#121a3a] border border-[#d9dcee] dark:border-[#25325a] rounded-[14px] px-[18px] py-4 flex flex-col scroll-mt-4">
                  <div className="flex items-center gap-2 pb-2.5 mb-3 border-b border-[#d9dcee] dark:border-[#25325a] text-[13px] font-bold tracking-[0.03em] uppercase text-[#1a1d33] dark:text-white">
                    <Activity className="w-4 h-4 text-[#0d9488] dark:text-[#2dd4bf]" />
                    <span>Vital signs</span>
                    <span className="ml-auto font-mono text-[11px] font-medium text-[#4a5072] dark:text-[#7f8bb0] normal-case tracking-normal">
                      {recordedVitalsCount} of 7 recorded
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[1.5fr_1fr_1fr] gap-x-3.5 gap-y-4">
                    <div>
                      <label htmlFor="triage-bp-sys" className="block text-[11px] font-bold uppercase tracking-[0.03em] text-[#334155] dark:text-[#cbd3e6] mb-1.5">
                        Blood pressure
                      </label>
                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5 gap-1 w-[104px]">
                          <input
                            id="triage-bp-sys"
                            type="number"
                            inputMode="numeric"
                            min={40}
                            max={300}
                            placeholder="Sys"
                            value={bpSys}
                            onChange={(e) => setBpSys(e.target.value)}
                            disabled={!currentSelectedPatient}
                            className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] font-medium text-[13px] tabular-nums"
                          />
                          <span className="text-[11px] text-[#6b779a] dark:text-[#8a96b8]">mmHg</span>
                        </div>
                        <span className="text-[11px] text-[#6b779a] dark:text-[#8a96b8]">/</span>
                        <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5 gap-1 w-[104px]">
                          <input
                            aria-label="Diastolic blood pressure"
                            type="number"
                            inputMode="numeric"
                            min={20}
                            max={200}
                            placeholder="Dia"
                            value={bpDia}
                            onChange={(e) => setBpDia(e.target.value)}
                            disabled={!currentSelectedPatient}
                            className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] font-medium text-[13px] tabular-nums"
                          />
                          <span className="text-[11px] text-[#6b779a] dark:text-[#8a96b8]">mmHg</span>
                        </div>
                      </div>
                      <div className="text-[11px] text-[#6b779a] dark:text-[#7f8bb0] mt-1">Normal below 120 / 80</div>
                    </div>

                    <div>
                      <label htmlFor="triage-temp" className="block text-[11px] font-bold uppercase tracking-[0.03em] text-[#334155] dark:text-[#cbd3e6] mb-1.5">
                        Temperature
                      </label>
                      <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5 gap-1.5 w-[98px]">
                        <input
                          id="triage-temp"
                          type="number"
                          step="0.1"
                          inputMode="decimal"
                          placeholder="36.8"
                          value={temp}
                          onChange={(e) => setTemp(e.target.value)}
                          disabled={!currentSelectedPatient}
                          className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] font-medium text-[13px] tabular-nums"
                        />
                        <span className="text-[11px] text-[#6b779a] dark:text-[#8a96b8]">°C</span>
                      </div>
                      <div className="text-[11px] text-[#6b779a] dark:text-[#7f8bb0] mt-1">Normal 36.1–37.2</div>
                    </div>

                    <div>
                      <label htmlFor="triage-hr" className="block text-[11px] font-bold uppercase tracking-[0.03em] text-[#334155] dark:text-[#cbd3e6] mb-1.5">
                        Heart rate
                      </label>
                      <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5 gap-1.5 w-[98px]">
                        <input
                          id="triage-hr"
                          type="number"
                          inputMode="numeric"
                          placeholder="72"
                          value={heartRate}
                          onChange={(e) => setHeartRate(e.target.value)}
                          disabled={!currentSelectedPatient}
                          className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] font-medium text-[13px] tabular-nums"
                        />
                        <span className="text-[11px] text-[#6b779a] dark:text-[#8a96b8]">bpm</span>
                      </div>
                      <div className="text-[11px] text-[#6b779a] dark:text-[#7f8bb0] mt-1">Normal 60–100</div>
                    </div>

                    <div>
                      <label htmlFor="triage-spo2" className="block text-[11px] font-bold uppercase tracking-[0.03em] text-[#334155] dark:text-[#cbd3e6] mb-1.5">
                        SpO2
                      </label>
                      <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5 gap-1.5 w-[86px]">
                        <input
                          id="triage-spo2"
                          type="number"
                          inputMode="numeric"
                          max={100}
                          placeholder="98"
                          value={spo2}
                          onChange={(e) => setSpo2(e.target.value)}
                          disabled={!currentSelectedPatient}
                          className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] font-medium text-[13px] tabular-nums"
                        />
                        <span className="text-[11px] text-[#6b779a] dark:text-[#8a96b8]">%</span>
                      </div>
                      <div className="text-[11px] text-[#6b779a] dark:text-[#7f8bb0] mt-1">Normal 95–100</div>
                    </div>

                    <div>
                      <label htmlFor="triage-rr" className="block text-[11px] font-bold uppercase tracking-[0.03em] text-[#334155] dark:text-[#cbd3e6] mb-1.5">
                        Resp. rate
                      </label>
                      <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5 gap-1.5 w-[98px]">
                        <input
                          id="triage-rr"
                          type="number"
                          inputMode="numeric"
                          placeholder="16"
                          value={respRate}
                          onChange={(e) => setRespRate(e.target.value)}
                          disabled={!currentSelectedPatient}
                          className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] font-medium text-[13px] tabular-nums"
                        />
                        <span className="text-[11px] text-[#6b779a] dark:text-[#8a96b8]">/min</span>
                      </div>
                      <div className="text-[11px] text-[#6b779a] dark:text-[#7f8bb0] mt-1">Normal 12–20</div>
                    </div>

                    <div>
                      <label htmlFor="triage-weight" className="block text-[11px] font-bold uppercase tracking-[0.03em] text-[#334155] dark:text-[#cbd3e6] mb-1.5">
                        Weight
                      </label>
                      <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5 gap-1.5 w-[98px]">
                        <input
                          id="triage-weight"
                          type="number"
                          step="0.1"
                          inputMode="decimal"
                          placeholder="68.4"
                          value={weight}
                          onChange={(e) => setWeight(e.target.value)}
                          disabled={!currentSelectedPatient}
                          className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] font-medium text-[13px] tabular-nums"
                        />
                        <span className="text-[11px] text-[#6b779a] dark:text-[#8a96b8]">kg</span>
                      </div>
                    </div>
                  </div>

                  {selectedAlerts.length > 0 && (
                    <div className="mt-3.5">
                      <ClinicalAlert variant="warning" title="Clinical Vitals Notice">
                        <ul className="list-disc list-inside text-[11px] space-y-0.5 mt-1">
                          {selectedAlerts.map((alert, i) => (
                            <li key={i}>{alert}</li>
                          ))}
                        </ul>
                      </ClinicalAlert>
                    </div>
                  )}
                </section>

                {/* 3. Medicines currently in use Card */}
                <section className="bg-white dark:bg-[#121a3a] border border-[#d9dcee] dark:border-[#25325a] rounded-[14px] px-[18px] py-4 flex flex-col flex-1">
                  <div className="flex items-center gap-2 pb-2.5 mb-3 border-b border-[#d9dcee] dark:border-[#25325a] text-[13px] font-bold tracking-[0.03em] uppercase text-[#1a1d33] dark:text-white">
                    <Pill className="w-4 h-4 text-[#0d9488] dark:text-[#2dd4bf]" />
                    <span>Medicines currently in use</span>
                    <label
                      className={`ml-auto inline-flex items-center gap-1.5 rounded-[10px] px-2.5 py-1 text-[12px] font-semibold border cursor-pointer normal-case tracking-normal select-none transition-colors ${
                        noCurrentMedications
                          ? 'bg-[#14b8a6] border-[#14b8a6] text-[#04201d]'
                          : 'bg-[#f4f5fb] dark:bg-[#0a0e26] border-[#d9dcee] dark:border-[#2b3764] text-[#334155] dark:text-[#cbd3e6]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={noCurrentMedications}
                        disabled={!currentSelectedPatient}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setNoCurrentMedications(checked);
                          if (checked) {
                            setCurrentMedications([]);
                            setNewMedName('');
                            setNewMedDose('');
                            setNewMedFreq('');
                          }
                        }}
                        className="accent-[#14b8a6] w-3.5 h-3.5 m-0"
                      />
                      None
                    </label>
                  </div>

                  {noCurrentMedications ? (
                    <div className="flex-1 flex items-center justify-center py-5 text-xs text-[#4a5072] dark:text-[#8a96b8] bg-[#f4f5fb] dark:bg-[#0a0e26] border border-dashed border-[#d9dcee] dark:border-[#2b3764] rounded-[10px]">
                      Confirmed: patient is not currently taking any medicines.
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-[1.5fr_.8fr_1fr_38px] gap-2 items-center mb-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-[0.03em] text-[#334155] dark:text-[#cbd3e6]">
                          Medicine
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-[0.03em] text-[#334155] dark:text-[#cbd3e6]">
                          Dose
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-[0.03em] text-[#334155] dark:text-[#cbd3e6]">
                          Frequency
                        </span>
                        <span />
                      </div>

                      <div className="flex flex-col gap-2">
                        {currentMedications.map((med, idx) => (
                          <div key={`${med.medicine}-${idx}`} className="grid grid-cols-[1.5fr_.8fr_1fr_38px] gap-2 items-center">
                            <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5">
                              <input
                                aria-label="Medicine"
                                value={med.medicine}
                                disabled={!currentSelectedPatient}
                                onChange={(e) =>
                                  setCurrentMedications(prev =>
                                    prev.map((m, i) => (i === idx ? { ...m, medicine: e.target.value } : m))
                                  )
                                }
                                className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] font-medium text-[13px]"
                              />
                            </div>
                            <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5">
                              <input
                                aria-label="Dose"
                                value={med.dose || ''}
                                placeholder="Dose"
                                disabled={!currentSelectedPatient}
                                onChange={(e) =>
                                  setCurrentMedications(prev =>
                                    prev.map((m, i) => (i === idx ? { ...m, dose: e.target.value } : m))
                                  )
                                }
                                className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] font-medium text-[13px]"
                              />
                            </div>
                            <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5">
                              <input
                                aria-label="Frequency"
                                value={med.frequency || ''}
                                placeholder="Frequency"
                                disabled={!currentSelectedPatient}
                                onChange={(e) =>
                                  setCurrentMedications(prev =>
                                    prev.map((m, i) => (i === idx ? { ...m, frequency: e.target.value } : m))
                                  )
                                }
                                className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] font-medium text-[13px]"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => setCurrentMedications(prev => prev.filter((_, i) => i !== idx))}
                              aria-label="Remove medicine"
                              className="h-[38px] w-[38px] rounded-[9px] border border-[#c4b5fd] dark:border-[#4c3fa3] bg-[#ede9fe] hover:bg-[#ddd6fe] dark:bg-[#1d1a4d] dark:hover:bg-[#272266] text-[#3b1fa8] dark:text-[#ddd6fe] font-semibold cursor-pointer flex items-center justify-center"
                            >
                              ×
                            </button>
                          </div>
                        ))}

                        {/* Composer Row */}
                        <div className="grid grid-cols-[1.5fr_.8fr_1fr_38px] gap-2 items-center">
                          <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5">
                            <input
                              aria-label="New medicine"
                              list="triage-medicine-list"
                              placeholder="Search or type medicine"
                              value={newMedName}
                              disabled={!currentSelectedPatient}
                              onChange={(e) => setNewMedName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddCurrentMedicine();
                                }
                              }}
                              className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] font-medium text-[13px]"
                            />
                            <datalist id="triage-medicine-list">
                              {inventoryMedicineSuggestions.map(name => (
                                <option key={name} value={name} />
                              ))}
                            </datalist>
                          </div>
                          <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5">
                            <input
                              aria-label="New dose"
                              placeholder="Dose"
                              value={newMedDose}
                              disabled={!currentSelectedPatient}
                              onChange={(e) => setNewMedDose(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddCurrentMedicine();
                                }
                              }}
                              className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] font-medium text-[13px]"
                            />
                          </div>
                          <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5">
                            <input
                              aria-label="New frequency"
                              placeholder="Frequency"
                              value={newMedFreq}
                              disabled={!currentSelectedPatient}
                              onChange={(e) => setNewMedFreq(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddCurrentMedicine();
                                }
                              }}
                              className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] font-medium text-[13px]"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={handleAddCurrentMedicine}
                            disabled={!currentSelectedPatient}
                            aria-label="Add medicine"
                            className="h-[38px] w-[38px] rounded-[9px] border border-[#c4b5fd] dark:border-[#4c3fa3] bg-[#ede9fe] hover:bg-[#ddd6fe] dark:bg-[#1d1a4d] dark:hover:bg-[#272266] text-[#3b1fa8] dark:text-[#ddd6fe] font-semibold cursor-pointer flex items-center justify-center disabled:opacity-50"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </section>
              </div>

              {/* RIGHT COLUMN: Allergies + Chronic diseases */}
              <div className="flex flex-col gap-3.5 min-w-0">
                {/* 4. Allergies Screening Card */}
                <section className="bg-white dark:bg-[#121a3a] border border-[#d9dcee] dark:border-[#25325a] rounded-[14px] px-[18px] py-4 flex flex-col flex-1">
                  <div className="flex items-center gap-2 pb-2.5 mb-3 border-b border-[#d9dcee] dark:border-[#25325a] text-[13px] font-bold tracking-[0.03em] uppercase text-[#1a1d33] dark:text-white">
                    <AlertTriangle className="w-4 h-4 text-[#0d9488] dark:text-[#2dd4bf]" />
                    <span>Allergies</span>
                    <label
                      className={`ml-auto inline-flex items-center gap-1.5 rounded-[10px] px-2.5 py-1 text-[12px] font-semibold border cursor-pointer normal-case tracking-normal select-none transition-colors ${
                        noKnownAllergies
                          ? 'bg-[#14b8a6] border-[#14b8a6] text-[#04201d]'
                          : 'bg-[#f4f5fb] dark:bg-[#0a0e26] border-[#d9dcee] dark:border-[#2b3764] text-[#334155] dark:text-[#cbd3e6]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={noKnownAllergies}
                        disabled={!currentSelectedPatient}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setNoKnownAllergies(checked);
                          if (checked) {
                            setAllergyRecords([]);
                            setNewAllergen('');
                          }
                        }}
                        className="accent-[#14b8a6] w-3.5 h-3.5 m-0"
                      />
                      No known allergies
                    </label>
                  </div>

                  {noKnownAllergies ? (
                    <div className="flex-1 flex items-center justify-center py-5 text-xs text-[#0f766e] dark:text-[#5eead4] bg-[#ccfbf1]/30 dark:bg-[#0d3a3a]/40 border border-dashed border-[#14b8a6]/40 dark:border-[#1f8f82] rounded-[10px]">
                      Confirmed: no known drug, food, or environmental allergies.
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col gap-2 mb-3">
                        {allergyRecords.length === 0 ? (
                          <div className="text-xs text-[#6b779a] dark:text-[#7f8bb0] py-2">
                            No allergies added yet. Add an allergen below or check &quot;No known allergies&quot;.
                          </div>
                        ) : (
                          allergyRecords.map((item, idx) => (
                            <div
                              key={`${item.allergen}-${idx}`}
                              className="flex items-center gap-2.5 bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] rounded-[9px] px-3 py-2"
                            >
                              <b className="font-semibold text-[#1a1d33] dark:text-[#e8ecf6]">{item.allergen}</b>
                              <span
                                className={`ml-auto rounded-[10px] px-2.5 py-0.5 text-[11px] font-semibold border ${
                                  item.severity === 'Severe'
                                    ? 'bg-[#ffe4e6] dark:bg-[#2a1224] border-[#f43f5e]/50 dark:border-[#7f2a3d] text-[#be123c] dark:text-[#fda4b4]'
                                    : item.severity === 'Moderate'
                                    ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-400/50 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                                    : 'bg-white dark:bg-[#0a0e26] border-[#d9dcee] dark:border-[#2b3764] text-[#4a5072] dark:text-[#cbd3e6]'
                                }`}
                              >
                                {item.severity}
                              </span>
                              <button
                                type="button"
                                onClick={() => setAllergyRecords(prev => prev.filter((_, i) => i !== idx))}
                                aria-label={`Remove allergy ${item.allergen}`}
                                className="text-[#6b779a] hover:text-[#be123c] dark:text-[#8a96b8] dark:hover:text-[#fda4b4] font-bold px-1 cursor-pointer"
                              >
                                ×
                              </button>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="grid grid-cols-[1.5fr_1fr_auto] gap-2 mt-auto">
                        <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5">
                          <input
                            aria-label="Allergen"
                            placeholder="Drug, food or other allergen"
                            value={newAllergen}
                            disabled={!currentSelectedPatient}
                            onChange={(e) => setNewAllergen(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddAllergy();
                              }
                            }}
                            className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] font-medium text-[13px]"
                          />
                        </div>
                        <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5">
                          <select
                            aria-label="Severity"
                            value={newAllergySeverity}
                            disabled={!currentSelectedPatient}
                            onChange={(e) => setNewAllergySeverity(e.target.value as AllergySeverity)}
                            className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] font-medium text-[13px] cursor-pointer"
                          >
                            <option value="Mild" className="bg-white dark:bg-[#0a0e26]">Mild</option>
                            <option value="Moderate" className="bg-white dark:bg-[#0a0e26]">Moderate</option>
                            <option value="Severe" className="bg-white dark:bg-[#0a0e26]">Severe</option>
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddAllergy}
                          disabled={!currentSelectedPatient}
                          className="h-[38px] px-4 rounded-[9px] text-[13px] font-semibold border border-[#c4b5fd] dark:border-[#4c3fa3] bg-[#ede9fe] hover:bg-[#ddd6fe] dark:bg-[#1d1a4d] dark:hover:bg-[#272266] text-[#3b1fa8] dark:text-[#ddd6fe] cursor-pointer disabled:opacity-50"
                        >
                          Add
                        </button>
                      </div>
                    </>
                  )}
                </section>

                {/* 5. Chronic diseases (NCDs) Screening Card */}
                <section className="bg-white dark:bg-[#121a3a] border border-[#d9dcee] dark:border-[#25325a] rounded-[14px] px-[18px] py-4 flex flex-col flex-1">
                  <div className="flex items-center gap-2 pb-2.5 mb-3 border-b border-[#d9dcee] dark:border-[#25325a] text-[13px] font-bold tracking-[0.03em] uppercase text-[#1a1d33] dark:text-white">
                    <Heart className="w-4 h-4 text-[#0d9488] dark:text-[#2dd4bf]" />
                    <span>Chronic diseases</span>
                    <label
                      className={`ml-auto inline-flex items-center gap-1.5 rounded-[10px] px-2.5 py-1 text-[12px] font-semibold border cursor-pointer normal-case tracking-normal select-none transition-colors ${
                        noChronicConditions
                          ? 'bg-[#14b8a6] border-[#14b8a6] text-[#04201d]'
                          : 'bg-[#f4f5fb] dark:bg-[#0a0e26] border-[#d9dcee] dark:border-[#2b3764] text-[#334155] dark:text-[#cbd3e6]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={noChronicConditions}
                        disabled={!currentSelectedPatient}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setNoChronicConditions(checked);
                          if (checked) {
                            setChronicConditions([]);
                            setNewOtherCondition('');
                          }
                        }}
                        className="accent-[#14b8a6] w-3.5 h-3.5 m-0"
                      />
                      None
                    </label>
                  </div>

                  {noChronicConditions ? (
                    <div className="flex-1 flex items-center justify-center py-5 text-xs text-[#4a5072] dark:text-[#8a96b8] bg-[#f4f5fb] dark:bg-[#0a0e26] border border-dashed border-[#d9dcee] dark:border-[#2b3764] rounded-[10px]">
                      Confirmed: no chronic diseases or NCDs reported.
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {[...STANDARD_CHRONIC_DISEASES, ...customChronicDiseases].map((disease) => {
                          const active = chronicConditions.some(c => c.toLowerCase() === disease.toLowerCase());
                          return (
                            <label
                              key={disease}
                              className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-[13px] font-semibold border cursor-pointer select-none transition-colors ${
                                active
                                  ? 'bg-[#14b8a6] border-[#14b8a6] text-[#04201d]'
                                  : 'bg-[#f4f5fb] dark:bg-[#0a0e26] border-[#d9dcee] dark:border-[#2b3764] text-[#334155] dark:text-[#cbd3e6] hover:border-[#14b8a6]/60'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={active}
                                disabled={!currentSelectedPatient}
                                onChange={() => handleToggleChronicDisease(disease)}
                                className="accent-[#14b8a6] w-3.5 h-3.5 m-0"
                              />
                              <span>{disease}</span>
                            </label>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2 mt-auto">
                        <div className="flex-1 flex items-center bg-[#f4f5fb] dark:bg-[#0a0e26] border border-[#d9dcee] dark:border-[#2b3764] focus-within:border-[#14b8a6] dark:focus-within:border-[#2dd4bf] rounded-[9px] h-[38px] px-2.5">
                          <input
                            aria-label="Other chronic disease"
                            placeholder="Other condition (type to add)"
                            value={newOtherCondition}
                            disabled={!currentSelectedPatient}
                            onChange={(e) => setNewOtherCondition(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddOtherCondition();
                              }
                            }}
                            className="flex-1 min-w-0 bg-transparent border-0 outline-0 text-[#1a1d33] dark:text-[#e8ecf6] placeholder:text-[#6b779a] font-medium text-[13px]"
                          />
                        </div>
                        {newOtherCondition.trim() && (
                          <button
                            type="button"
                            onClick={handleAddOtherCondition}
                            className="h-[38px] px-3.5 rounded-[9px] text-[13px] font-semibold border border-[#c4b5fd] dark:border-[#4c3fa3] bg-[#ede9fe] dark:bg-[#1d1a4d] text-[#3b1fa8] dark:text-[#ddd6fe] cursor-pointer"
                          >
                            Add
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </section>
              </div>
            </div>

            {/* Bottom Status & Action Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="font-mono text-[12px] font-medium text-[#4a5072] dark:text-[#8a96b8]">
                Vitals {recordedVitalsCount}/7 · Screening {isScreeningConfirmed ? 'confirmed' : 'pending confirmation'}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveVitalsDraft}
                  disabled={!currentSelectedPatient}
                  className="h-[38px] px-4 rounded-[9px] text-[13px] font-semibold border border-[#c4b5fd] dark:border-[#4c3fa3] bg-[#ede9fe] hover:bg-[#ddd6fe] dark:bg-[#1d1a4d] dark:hover:bg-[#272266] text-[#3b1fa8] dark:text-[#ddd6fe] cursor-pointer disabled:opacity-50"
                >
                  Save draft
                </button>
                <button
                  type="button"
                  onClick={() => submitVitalsWithTarget('discharged')}
                  disabled={!currentSelectedPatient}
                  title="Save vitals/BP check without queuing for doctor consultation"
                  className="h-[38px] px-4 rounded-[9px] text-[13px] font-semibold border border-[#14b8a6]/70 dark:border-[#1f8f82] bg-[#f0fdfa] hover:bg-[#ccfbf1] dark:bg-[#0d3a3a]/70 dark:hover:bg-[#0d3a3a] text-[#0f766e] dark:text-[#5eead4] cursor-pointer disabled:opacity-50 transition-colors"
                >
                  Save Vitals Only
                </button>
                <button
                  type="submit"
                  disabled={!currentSelectedPatient}
                  className="h-[38px] px-[22px] rounded-[9px] text-[13px] font-semibold bg-[#14b8a6] hover:bg-[#0d9488] text-[#04201d] border border-[#14b8a6] cursor-pointer disabled:opacity-50 transition-colors"
                >
                  Save &amp; Send to Consultation
                </button>
              </div>
            </div>
          </form>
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
                const patientVitals = vitals
                  .filter(v => v.patientId === patient.id)
                  .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0];
                const patientAllergyNames =
                  patient.allergyRecords && patient.allergyRecords.length > 0
                    ? patient.allergyRecords.map(a => `${a.allergen} (${a.severity})`)
                    : patient.allergies || [];
                return (
                  <div key={patient.id} className="p-4 hover:bg-slate-50/50 dark:hover:bg-slate-700/50 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-semibold text-sm text-gray-900 dark:text-slate-100">{patient.name}</h4>
                        <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.2 rounded-full font-mono">
                          {patient.id}
                        </span>
                        {patientAllergyNames.length > 0 && (
                          <span className="text-[10px] bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 px-2 py-0.5 rounded-full font-semibold">
                            Allergy: {patientAllergyNames.join(', ')}
                          </span>
                        )}
                        {patient.chronicConditions && patient.chronicConditions.length > 0 && (
                          <span className="text-[10px] bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-full font-semibold">
                            NCD: {patient.chronicConditions.join(', ')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-slate-400 font-mono mt-0.5">
                        {patient.gender} • {patient.age} Yrs {patient.dob ? `(DOB: ${patient.dob})` : ''} • Vitals Recorded by {patientVitals?.recordedBy || 'Triage Nurse'}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      {patientVitals && (
                        <div className="flex flex-wrap gap-2">
                          {patientVitals.bpSystolic > 0 && (
                            <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-700 text-[10px] font-semibold text-gray-700 dark:text-slate-300 font-mono">
                              BP: {patientVitals.bpSystolic}/{patientVitals.bpDiastolic}
                            </span>
                          )}
                          {patientVitals.temp > 0 && (
                            <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-700 text-[10px] font-semibold text-gray-700 dark:text-slate-300 font-mono">
                              Temp: {patientVitals.temp}°C
                            </span>
                          )}
                          {patientVitals.heartRate > 0 && (
                            <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-700 text-[10px] font-semibold text-gray-700 dark:text-slate-300 font-mono">
                              HR: {patientVitals.heartRate} bpm
                            </span>
                          )}
                          {patientVitals.spo2 > 0 && (
                            <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-700 text-[10px] font-semibold text-gray-700 dark:text-slate-300 font-mono">
                              SpO2: {patientVitals.spo2}%
                            </span>
                          )}
                          {patientVitals.weight > 0 && (
                            <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-700 text-[10px] font-semibold text-gray-700 dark:text-slate-300 font-mono">
                              Wt: {patientVitals.weight}kg
                            </span>
                          )}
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
            requestPatientCheckIn(patientId);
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

      {pendingInsuranceCheckIn && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-3" role="presentation">
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="insurance-checkin-title"
            onSubmit={(event) => {
              event.preventDefault();
              confirmInsuranceCheckIn();
            }}
            className="w-full max-w-lg space-y-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-2xl"
          >
            <div>
              <h2 id="insurance-checkin-title" className="font-headline text-base font-bold text-foreground">
                Verify cover before check-in
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {pendingInsuranceCheckIn.patient.name} · {pendingInsuranceCheckIn.patient.insuranceProviderName ||
                  insuranceProviders.find(provider => provider.id === pendingInsuranceCheckIn.patient.insuranceProviderId)?.name ||
                  'Insurance provider'}
                {' · Policy '}
                {pendingInsuranceCheckIn.patient.insurancePolicyNumber || 'not recorded'}
              </p>
            </div>

            <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
              Confirm membership with the insurer. Inactive or unverified cover will be billed to the patient.
            </div>

            {regError && (
              <div role="alert" className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-800 dark:text-rose-200">
                {regError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-semibold text-foreground">
                Verification status
                <Select
                  value={checkInInsuranceStatus}
                  onChange={(event) => setCheckInInsuranceStatus(event.target.value as InsuranceVerificationStatus)}
                >
                  <option value="unverified">Not verified</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive / not eligible</option>
                </Select>
              </label>
              <label className="space-y-1 text-xs font-semibold text-foreground">
                Member / policy ID
                <Input
                  value={checkInInsurancePolicyNumber}
                  onChange={(event) => setCheckInInsurancePolicyNumber(event.target.value)}
                  placeholder="Member or policy number"
                />
              </label>
              {checkInInsuranceStatus === 'active' && (
                <>
                  <label className="space-y-1 text-xs font-semibold text-foreground">
                    Remaining cover ({currency}) *
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={checkInInsuranceRemainingCover}
                      onChange={(event) => setCheckInInsuranceRemainingCover(event.target.value)}
                      placeholder="Enter 0 if exhausted"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-foreground">
                    Cover valid through
                    <Input
                      type="date"
                      value={checkInInsuranceValidThrough}
                      onChange={(event) => setCheckInInsuranceValidThrough(event.target.value)}
                    />
                  </label>
                </>
              )}
              <label className="space-y-1 text-xs font-semibold text-foreground sm:col-span-2">
                Insurer verification reference / notes
                <Input
                  value={checkInInsuranceReference}
                  onChange={(event) => setCheckInInsuranceReference(event.target.value)}
                  placeholder="Portal reference, call reference, or brief notes"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 dark:border-slate-700 pt-3">
              <Button type="button" variant="outline" onClick={() => {
                setPendingInsuranceCheckIn(null);
                setRegError('');
              }}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save verification &amp; check in
              </Button>
            </div>
          </form>
        </div>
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
        onInitiateTriage={(patientId) => requestPatientCheckIn(patientId)}
      />
    </div>
  );
}
