import React, { useState, useMemo, useEffect } from 'react';
import { 
  FamilyPlanningClient, 
  FamilyPlanningVisit, 
  Patient, 
  FpMethodCategory, 
  FpClientStatus,
  FpClientCategory,
  FpHivStatus,
  FpMaritalStatus,
  ClinicSettings,
  InventoryItem
} from '../types';
import { 
  HeartHandshake, 
  UserPlus, 
  Calendar, 
  Search, 
  PlusCircle, 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Pill, 
  FileText, 
  Heart, 
  Scale, 
  Printer, 
  Sparkles, 
  X, 
  ChevronRight, 
  Filter, 
  History, 
  UserCheck, 
  AlertCircle,
  Syringe,
  Layers,
  Baby,
  CalendarDays,
  Check,
  Shield,
  Trash2,
  ExternalLink,
  Users,
  Info,
  HelpCircle,
  RefreshCw,
  TrendingUp,
  Thermometer,
  FileSpreadsheet,
  BarChart3
} from 'lucide-react';
import FpVitalsTrendModal from './FpVitalsTrendModal';
import FpClientEnrollmentPage from './FpClientEnrollmentPage';
import FpReportsView from './FpReportsView';
import FpClientPrintModal from './FpClientPrintModal';

interface FamilyPlanningManagerProps {
  fpClients: FamilyPlanningClient[];
  fpVisits: FamilyPlanningVisit[];
  patients: Patient[];
  clinicSettings?: ClinicSettings;
  onAddFpClient: (client: Omit<FamilyPlanningClient, 'id'>) => void;
  onUpdateFpClient: (client: FamilyPlanningClient) => void;
  onAddFpVisit: (visit: Omit<FamilyPlanningVisit, 'id'>) => void;
  inventory?: InventoryItem[];
  currency?: string;
}

export interface FpMethodDefinition {
  id: string;
  name: string;
  shortName: string;
  category: FpMethodCategory;
  defaultUnit: string;
  defaultQty: number;
  defaultIntervalWeeks: number;
  isLarc: boolean;
  supportsRemoval: boolean;
  requiresLotNumber: boolean;
  isSelfInjection?: boolean;
  desc: string;
}

export const FP_METHODS_CATALOG: FpMethodDefinition[] = [
  // 1. Injectables (DMPA)
  {
    id: 'dmpa_sc_pi',
    name: 'Sayana Press (DMPA-SC PI 104mg / Provider-Injected)',
    shortName: 'Sayana Press (SC-PI)',
    category: 'Injectable',
    defaultUnit: 'Uniject device',
    defaultQty: 1,
    defaultIntervalWeeks: 13,
    isLarc: false,
    supportsRemoval: false,
    requiresLotNumber: true,
    desc: 'Subcutaneous progestin injection administered by provider every 13 weeks (3 months).'
  },
  {
    id: 'dmpa_sc_si',
    name: 'Sayana Press (DMPA-SC SI 104mg / Self-Injection)',
    shortName: 'Sayana Press (SC-SI)',
    category: 'Injectable',
    defaultUnit: 'Uniject devices',
    defaultQty: 2, // e.g. 2 or 3 doses for home self-injection
    defaultIntervalWeeks: 26, // 2 doses = 26 weeks, 3 doses = 39 weeks
    isLarc: false,
    supportsRemoval: false,
    requiresLotNumber: true,
    isSelfInjection: true,
    desc: 'Subcutaneous progestin supplied for client home self-injection with supervised first dose.'
  },
  {
    id: 'dmpa_im',
    name: 'Depo-Provera (DMPA-IM 150mg / Intramuscular)',
    shortName: 'Depo-Provera (IM)',
    category: 'Injectable',
    defaultUnit: 'vial (150mg/1ml)',
    defaultQty: 1,
    defaultIntervalWeeks: 13,
    isLarc: false,
    supportsRemoval: false,
    requiresLotNumber: true,
    desc: 'Deep intramuscular progestin injection in deltoid or gluteus every 12–13 weeks.'
  },

  // 2. Oral Contraceptive Pills
  {
    id: 'coc_microgynon',
    name: 'Combined Oral Contraceptives (COC / Microgynon 28 Tabs)',
    shortName: 'Microgynon (COC)',
    category: 'Oral Contraceptive',
    defaultUnit: 'cycles (28-day packs)',
    defaultQty: 3,
    defaultIntervalWeeks: 12,
    isLarc: false,
    supportsRemoval: false,
    requiresLotNumber: false,
    desc: 'Combined oral contraceptive pills containing estrogen and progestin. Standard 3 cycles.'
  },
  {
    id: 'pop_microlut',
    name: 'Progestin-Only Pills (POP / Microlut 28 Tabs)',
    shortName: 'Microlut (POP)',
    category: 'Oral Contraceptive',
    defaultUnit: 'cycles (28-day packs)',
    defaultQty: 3,
    defaultIntervalWeeks: 12,
    isLarc: false,
    supportsRemoval: false,
    requiresLotNumber: false,
    desc: 'Progestin-only daily pills, safe and recommended for breastfeeding mothers. Standard 3 cycles.'
  },
  {
    id: 'ec_levonorgestrel',
    name: 'Emergency Contraception (Levonorgestrel 1.5mg / Postinor-2)',
    shortName: 'Levonorgestrel EC',
    category: 'Emergency',
    defaultUnit: 'packet (2 tabs / 1.5mg)',
    defaultQty: 1,
    defaultIntervalWeeks: 4,
    isLarc: false,
    supportsRemoval: false,
    requiresLotNumber: false,
    desc: 'Post-coital emergency contraception within 72 hours of unprotected intercourse.'
  },

  // 3. Intrauterine Devices (IUDs) - LARC with Insertion or Removal (RV)
  {
    id: 'iud_copper_t',
    name: 'Copper T380A Intrauterine Device (10-12 Year Non-Hormonal)',
    shortName: 'Copper-T IUD',
    category: 'IUD',
    defaultUnit: 'IUD insertion set',
    defaultQty: 1,
    defaultIntervalWeeks: 520, // 10 years
    isLarc: true,
    supportsRemoval: true,
    requiresLotNumber: true,
    desc: 'Long-acting non-hormonal copper intrauterine device effective for 10–12 years.'
  },
  {
    id: 'iud_liletta',
    name: 'Liletta Hormonal IUD (5-Year Levonorgestrel-IUS)',
    shortName: 'Liletta (5 Yrs)',
    category: 'IUD',
    defaultUnit: 'LNG-IUS device',
    defaultQty: 1,
    defaultIntervalWeeks: 260, // 5 years
    isLarc: true,
    supportsRemoval: true,
    requiresLotNumber: true,
    desc: 'Levonorgestrel-releasing intrauterine system effective for 5 years.'
  },
  {
    id: 'iud_avibela',
    name: 'Avibela Hormonal IUD (6-Year Levonorgestrel-IUS)',
    shortName: 'Avibela (6 Yrs)',
    category: 'IUD',
    defaultUnit: 'LNG-IUS device',
    defaultQty: 1,
    defaultIntervalWeeks: 312, // 6 years
    isLarc: true,
    supportsRemoval: true,
    requiresLotNumber: true,
    desc: 'Levonorgestrel intrauterine system providing high contraceptive efficacy for 6 years.'
  },
  {
    id: 'iud_mirena',
    name: 'Mirena Hormonal IUD (6-Year Levonorgestrel-IUS)',
    shortName: 'Mirena (6 Yrs)',
    category: 'IUD',
    defaultUnit: 'LNG-IUS device',
    defaultQty: 1,
    defaultIntervalWeeks: 312, // 6 years
    isLarc: true,
    supportsRemoval: true,
    requiresLotNumber: true,
    desc: 'Hormone-releasing intrauterine system providing up to 6–8 years of pregnancy prevention.'
  },

  // 4. Subdermal Implants - LARC with Insertion or Removal (RV)
  {
    id: 'implant_implanon',
    name: 'Implanon NXT Subdermal Implant (1-Rod / 3-Year Etonogestrel)',
    shortName: 'Implanon (3 Yrs)',
    category: 'Implant',
    defaultUnit: 'single rod sterile set',
    defaultQty: 1,
    defaultIntervalWeeks: 156, // 3 years
    isLarc: true,
    supportsRemoval: true,
    requiresLotNumber: true,
    desc: 'Single-rod progestin subdermal implant inserted in upper arm, effective for 3 years.'
  },
  {
    id: 'implant_levoplant',
    name: 'Levoplant Subdermal Implant (2-Rods / 3-Year Levonorgestrel)',
    shortName: 'Levoplant (3 Yrs)',
    category: 'Implant',
    defaultUnit: '2-rod sterile set',
    defaultQty: 1,
    defaultIntervalWeeks: 156, // 3 years
    isLarc: true,
    supportsRemoval: true,
    requiresLotNumber: true,
    desc: 'Two-rod subdermal implant containing levonorgestrel, effective for 3 years.'
  },
  {
    id: 'implant_jadelle',
    name: 'Jadelle Subdermal Implant (2-Rods / 5-Year Levonorgestrel)',
    shortName: 'Jadelle (5 Yrs)',
    category: 'Implant',
    defaultUnit: '2-rod sterile set',
    defaultQty: 1,
    defaultIntervalWeeks: 260, // 5 years
    isLarc: true,
    supportsRemoval: true,
    requiresLotNumber: true,
    desc: 'Two-rod subdermal implant containing levonorgestrel, effective for 5 years.'
  },

  // 5. Barrier & Dual Protection
  {
    id: 'condom_male',
    name: 'Male Latex Condoms (Dual Protection)',
    shortName: 'Male Condoms',
    category: 'Barrier',
    defaultUnit: 'pieces',
    defaultQty: 60,
    defaultIntervalWeeks: 8,
    isLarc: false,
    supportsRemoval: false,
    requiresLotNumber: false,
    desc: 'Standard barrier method for pregnancy prevention and STI/HIV dual protection (standard supply 60 pcs).'
  },
  {
    id: 'condom_female',
    name: 'Female Condoms (Dual Protection)',
    shortName: 'Female Condoms',
    category: 'Barrier',
    defaultUnit: 'pieces',
    defaultQty: 20,
    defaultIntervalWeeks: 8,
    isLarc: false,
    supportsRemoval: false,
    requiresLotNumber: false,
    desc: 'Female-controlled barrier protection against pregnancy and STIs (standard supply 20 pcs).'
  },

  // 6. Modern Natural & Permanent
  {
    id: 'natural_cyclebeads',
    name: 'Cycle Beads (Standard Days Method / CB)',
    shortName: 'Cycle Beads',
    category: 'Natural',
    defaultUnit: 'string of beads',
    defaultQty: 1,
    defaultIntervalWeeks: 26,
    isLarc: false,
    supportsRemoval: false,
    requiresLotNumber: false,
    desc: 'Visual string of color-coded beads tracking fertile days in menstrual cycles.'
  },
  {
    id: 'natural_lam',
    name: 'Lactational Amenorrhea Method (LAM)',
    shortName: 'LAM Method',
    category: 'Natural',
    defaultUnit: 'counseling guide',
    defaultQty: 1,
    defaultIntervalWeeks: 12,
    isLarc: false,
    supportsRemoval: false,
    requiresLotNumber: false,
    desc: 'Exclusive breastfeeding within first 6 months postpartum while amenorrheic.'
  },
  {
    id: 'btl_tubal_ligation',
    name: 'Bilateral Tubal Ligation (BTL / Surgical Sterilization)',
    shortName: 'Tubal Ligation (BTL)',
    category: 'Permanent',
    defaultUnit: 'procedure',
    defaultQty: 1,
    defaultIntervalWeeks: 520,
    isLarc: false,
    supportsRemoval: false,
    requiresLotNumber: false,
    desc: 'Permanent surgical contraception for women (Immediate Postpartum, Interval, or C-Section).'
  },
  {
    id: 'vasectomy',
    name: 'Vasectomy (Male Surgical Contraception)',
    shortName: 'Vasectomy',
    category: 'Permanent',
    defaultUnit: 'procedure',
    defaultQty: 1,
    defaultIntervalWeeks: 520,
    isLarc: false,
    supportsRemoval: false,
    requiresLotNumber: false,
    desc: 'Permanent minor surgical sterilization procedure for men.'
  }
];

export const DISCONTINUATION_REASONS = [
  { code: 'WB', label: 'WB - Wants another child' },
  { code: 'SH', label: 'SH - Severe headache' },
  { code: 'Preg', label: 'Preg - Pregnancy occurred' },
  { code: 'HBP', label: 'HBP - High blood pressure diagnosed' },
  { code: 'CM', label: 'CM - Changing to new contraceptive method' },
  { code: 'AB', label: 'AB - Abnormal bleeding (heavy/prolonged/spotting)' },
  { code: 'DD', label: 'DD - Due date / Method duration expired' },
  { code: 'ASE', label: 'ASE - Other adverse side effects' }
];

export const SIDE_EFFECTS_MANAGEMENT = [
  { code: 'CN', label: 'CN - Counseling only' },
  { code: 'RA', label: 'RA - Re-assurance provided' },
  { code: 'COC', label: 'COC - Combined Oral Contraceptives for bleeding' },
  { code: 'TA', label: 'TA - Tranexamic acid prescribed for bleeding' },
  { code: 'HIUD', label: 'HIUD - Hormonal IUD management' }
];

export function mapInventoryToFpMethod(item: InventoryItem): FpMethodDefinition {
  const nameLower = (item.name + ' ' + (item.genericName || '')).toLowerCase();
  // Attempt fuzzy match with catalog
  const match = FP_METHODS_CATALOG.find(cat => 
    nameLower.includes(cat.name.toLowerCase()) || 
    nameLower.includes(cat.shortName.toLowerCase()) ||
    cat.name.toLowerCase().includes(item.name.toLowerCase()) ||
    cat.shortName.toLowerCase().includes(item.name.toLowerCase())
  );

  if (match) {
    return {
      ...match,
      id: item.id,
      name: item.name,
      shortName: item.genericName || item.name,
      defaultUnit: item.dispensingUnit || item.unit || match.defaultUnit,
      desc: item.genericName ? `${item.name} (${item.genericName})` : match.desc
    };
  }

  // Infer category from dosageForm, route, or name
  let inferredCategory: FpMethodCategory = 'Oral Contraceptive';
  const dosage = (item.dosageForm || '').toLowerCase();
  const route = (item.route || '').toLowerCase();
  let isLarc = false;
  let supportsRemoval = false;
  let defaultIntervalWeeks = 12;

  if (dosage.includes('inject') || route.includes('im') || route.includes('sc') || nameLower.includes('dmpa') || nameLower.includes('depo')) {
    inferredCategory = 'Injectable';
    defaultIntervalWeeks = 13;
  } else if (nameLower.includes('implant') || dosage.includes('implant')) {
    inferredCategory = 'Implant';
    isLarc = true;
    supportsRemoval = true;
    defaultIntervalWeeks = 156;
  } else if (nameLower.includes('iud') || nameLower.includes('intrauterine') || dosage.includes('device')) {
    inferredCategory = 'IUD';
    isLarc = true;
    supportsRemoval = true;
    defaultIntervalWeeks = 260;
  } else if (nameLower.includes('condom') || dosage.includes('barrier')) {
    inferredCategory = 'Barrier';
    defaultIntervalWeeks = 4;
  } else if (nameLower.includes('emergency') || nameLower.includes('postinor') || nameLower.includes('levonorgestrel 1.5')) {
    inferredCategory = 'Emergency';
    defaultIntervalWeeks = 4;
  }

  return {
    id: item.id,
    name: item.name,
    shortName: item.genericName || item.name,
    category: inferredCategory,
    defaultUnit: item.dispensingUnit || item.unit || 'units',
    defaultQty: item.unitsPerPack || 1,
    defaultIntervalWeeks,
    isLarc,
    supportsRemoval,
    requiresLotNumber: !!item.batchNumber,
    desc: `${item.name} - ${item.dosageForm || 'Contraceptive'} from Inventory`
  };
}

export default function FamilyPlanningManager({
  fpClients,
  fpVisits,
  patients,
  clinicSettings,
  onAddFpClient,
  onUpdateFpClient,
  onAddFpVisit,
  inventory = [],
  currency = 'MWK'
}: FamilyPlanningManagerProps) {
  // Search & Filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [methodCategoryFilter, setMethodCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('active');
  const [activeTab, setActiveTab] = useState<'all' | 'injectable' | 'larc' | 'pills' | 'rv_removals' | 'due'>('all');

  // View Mode: 'register' (Main list & analytics), 'enroll' (Dedicated Enrollment Page), or 'reports' (MOH Reports)
  const [viewMode, setViewMode] = useState<'register' | 'enroll' | 'reports'>('register');

  // Modals
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showTrendModal, setShowTrendModal] = useState(false);
  const [trendClient, setTrendClient] = useState<FamilyPlanningClient | null>(null);
  const [selectedClient, setSelectedClient] = useState<FamilyPlanningClient | null>(null);
  const [fpPrintClient, setFpPrintClient] = useState<FamilyPlanningClient | null>(null);

  // --- Enrollment Form State (Digital Register Demographics) ---
  const [enrollPatientType, setEnrollPatientType] = useState<'existing' | 'new'>('existing');
  const [enrollSelectedPatientId, setEnrollSelectedPatientId] = useState('');
  const [enrollClientNumber, setEnrollClientNumber] = useState(`FP/${new Date().getFullYear()}/${String(fpClients.length + 1).padStart(4, '0')}`);
  const [enrollClientCategory, setEnrollClientCategory] = useState<FpClientCategory>('New');
  const [enrollPreviousMethod, setEnrollPreviousMethod] = useState('');
  const [enrollName, setEnrollName] = useState('');
  const [enrollAge, setEnrollAge] = useState('');
  const [enrollGender, setEnrollGender] = useState<'Female' | 'Male'>('Female');
  const [enrollPhone, setEnrollPhone] = useState('');
  const [enrollAddress, setEnrollAddress] = useState('');
  const [enrollParity, setEnrollParity] = useState('Para 1+0');
  const [enrollParityCount, setEnrollParityCount] = useState('');
  const [enrollSurvivingChildren, setEnrollSurvivingChildren] = useState('');
  const [enrollMaritalStatus, setEnrollMaritalStatus] = useState<FpMaritalStatus>('Married');
  const [enrollHivStatus, setEnrollHivStatus] = useState<FpHivStatus>('Negative');
  const [enrollOnArt, setEnrollOnArt] = useState<'Yes' | 'No' | 'N/A'>('N/A');
  const [enrollAccompanied, setEnrollAccompanied] = useState(false);
  const [enrollIsEarlyPostpartum, setEnrollIsEarlyPostpartum] = useState(false);

  // Method Selection & Dynamic Props
  const [enrollMethodId, setEnrollMethodId] = useState('dmpa_sc_pi');
  const [enrollLarcAction, setEnrollLarcAction] = useState<'Provide / Insertion' | 'Removal (RV)'>('Provide / Insertion');
  const [enrollLotNumber, setEnrollLotNumber] = useState('LOT-2026-X84');
  const [enrollQty, setEnrollQty] = useState('1');
  const [enrollDosesSI, setEnrollDosesSI] = useState('2'); // for DMPA-SC SI
  const [enrollBackupCondoms, setEnrollBackupCondoms] = useState(false);
  const [enrollBackupCondomsType, setEnrollBackupCondomsType] = useState<'Male' | 'Female'>('Male');
  const [enrollBackupCondomsQty, setEnrollBackupCondomsQty] = useState('20');
  const [enrollLmpDate, setEnrollLmpDate] = useState('');
  const [enrollDiscontinuationReason, setEnrollDiscontinuationReason] = useState('');
  const [enrollInsertionFacilityOrDate, setEnrollInsertionFacilityOrDate] = useState('');
  const [enrollPostRemovalPlan, setEnrollPostRemovalPlan] = useState('Counseling & Barrier / Trying to Conceive');
  const [enrollSideEffectsManagement, setEnrollSideEffectsManagement] = useState('');
  const [enrollEnrolledDate, setEnrollEnrolledDate] = useState(new Date().toISOString().split('T')[0]);
  const [enrollNextVisitDate, setEnrollNextVisitDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 91);
    return d.toISOString().split('T')[0];
  });
  const [enrollCounselingNotes, setEnrollCounselingNotes] = useState('');

  // --- Visit / Administration Form State ---
  const [visitClientId, setVisitClientId] = useState('');
  const [visitClientCategory, setVisitClientCategory] = useState<FpClientCategory>('Revisit');
  const [visitType, setVisitType] = useState<'routine_refill' | 're_injection' | 'insertion' | 'removal' | 'switch_method' | 'counseling_initiation' | 'checkup_side_effects'>('re_injection');
  const [visitMethodId, setVisitMethodId] = useState('dmpa_sc_pi');
  const [visitLarcAction, setVisitLarcAction] = useState<'Provide / Insertion' | 'Removal (RV)'>('Provide / Insertion');
  const [visitLotNumber, setVisitLotNumber] = useState('LOT-2026-X84');
  const [visitQty, setVisitQty] = useState('1');
  const [visitDosesSI, setVisitDosesSI] = useState('2');
  const [visitBackupCondoms, setVisitBackupCondoms] = useState(false);
  const [visitBackupCondomsType, setVisitBackupCondomsType] = useState<'Male' | 'Female'>('Male');
  const [visitBackupCondomsQty, setVisitBackupCondomsQty] = useState('20');
  const [visitLmpDate, setVisitLmpDate] = useState('');
  const [visitWeight, setVisitWeight] = useState('');
  const [visitBpSys, setVisitBpSys] = useState('');
  const [visitBpDia, setVisitBpDia] = useState('');
  const [visitTemp, setVisitTemp] = useState('');
  const [visitPulse, setVisitPulse] = useState('');
  const [visitPregTestDone, setVisitPregTestDone] = useState(false);
  const [visitPregTestResult, setVisitPregTestResult] = useState<'Negative' | 'Positive' | 'Not Done'>('Not Done');
  const [visitDiscontinuationReason, setVisitDiscontinuationReason] = useState('');
  const [visitSideEffectsManagement, setVisitSideEffectsManagement] = useState('');
  const [visitPostRemovalPlan, setVisitPostRemovalPlan] = useState('');
  const [visitAccompanied, setVisitAccompanied] = useState(false);
  const [visitIsEarlyPostpartum, setVisitIsEarlyPostpartum] = useState(false);
  const [visitNextDate, setVisitNextDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 91);
    return d.toISOString().split('T')[0];
  });
  const [visitNotes, setVisitNotes] = useState('');

  const contraInventory = useMemo(() => {
    return inventory.filter(item => item.category === 'Contraceptive');
  }, [inventory]);

  const availableFpMethods: FpMethodDefinition[] = useMemo(() => {
    if (contraInventory.length > 0) {
      return contraInventory.map(mapInventoryToFpMethod);
    }
    // Fallback to the built-in catalog when no contraceptive inventory is stocked
    return FP_METHODS_CATALOG;
  }, [contraInventory]);

  // Selected Method Definition Helpers
  const selectedEnrollMethod = useMemo(() => {
    return availableFpMethods.find(m => m.id === enrollMethodId) || availableFpMethods[0] || FP_METHODS_CATALOG[0];
  }, [enrollMethodId, availableFpMethods]);

  const selectedVisitMethod = useMemo(() => {
    return availableFpMethods.find(m => m.id === visitMethodId) || availableFpMethods[0] || FP_METHODS_CATALOG[0];
  }, [visitMethodId, availableFpMethods]);

  useEffect(() => {
    if (availableFpMethods.length > 0) {
      if (!availableFpMethods.some(m => m.id === enrollMethodId)) {
        setEnrollMethodId(availableFpMethods[0].id);
      }
      if (!availableFpMethods.some(m => m.id === visitMethodId)) {
        setVisitMethodId(availableFpMethods[0].id);
      }
    }
  }, [availableFpMethods, enrollMethodId, visitMethodId]);

  const isEnrollRemoval = enrollClientCategory === 'Removal' || (selectedEnrollMethod.supportsRemoval && enrollLarcAction === 'Removal (RV)');
  const isVisitRemoval = visitType === 'removal' || (selectedVisitMethod.supportsRemoval && visitLarcAction === 'Removal (RV)');

  // Reset enrollment form state
  const resetEnrollForm = () => {
    setEnrollPatientType('existing');
    setEnrollSelectedPatientId('');
    setEnrollClientNumber(`FP/${new Date().getFullYear()}/${String(fpClients.length + 1).padStart(4, '0')}`);
    setEnrollClientCategory('New');
    setEnrollPreviousMethod('');
    setEnrollName('');
    setEnrollAge('24');
    setEnrollGender('Female');
    setEnrollPhone('');
    setEnrollAddress('');
    setEnrollParity('Para 1+0');
    setEnrollParityCount('1');
    setEnrollSurvivingChildren('1');
    setEnrollMaritalStatus('Married');
    setEnrollHivStatus('Negative');
    setEnrollOnArt('N/A');
    setEnrollAccompanied(false);
    setEnrollIsEarlyPostpartum(false);

    setEnrollMethodId('dmpa_sc_pi');
    setEnrollLarcAction('Provide / Insertion');
    setEnrollLotNumber('LOT-2026-X84');
    setEnrollQty('1');
    setEnrollDosesSI('2');
    setEnrollBackupCondoms(false);
    setEnrollBackupCondomsType('Male');
    setEnrollBackupCondomsQty('20');
    setEnrollLmpDate('');
    setEnrollDiscontinuationReason('');
    setEnrollInsertionFacilityOrDate('');
    setEnrollPostRemovalPlan('Counseling & Barrier / Trying to Conceive');
    setEnrollSideEffectsManagement('');
    const today = new Date().toISOString().split('T')[0];
    setEnrollEnrolledDate(today);
    const d = new Date();
    d.setDate(d.getDate() + 91);
    setEnrollNextVisitDate(d.toISOString().split('T')[0]);
    setEnrollCounselingNotes('');
  };

  const handleOpenEnrollModal = () => {
    resetEnrollForm();
    setShowEnrollModal(true);
  };

  const handleCloseEnrollModal = () => {
    setShowEnrollModal(false);
    resetEnrollForm();
  };

  // Recalculate default dates and quantities when method changes in enrollment
  const handleEnrollMethodChange = (methodId: string) => {
    setEnrollMethodId(methodId);
    const def = availableFpMethods.find(m => m.id === methodId) || FP_METHODS_CATALOG.find(m => m.id === methodId);
    if (!def) return;

    setEnrollQty(String(def.defaultQty));
    const d = new Date(enrollEnrolledDate);
    
    if (def.isSelfInjection) {
      const doses = parseInt(enrollDosesSI) || 2;
      d.setDate(d.getDate() + (doses * 13 * 7));
    } else {
      d.setDate(d.getDate() + (def.defaultIntervalWeeks * 7));
    }
    setEnrollNextVisitDate(d.toISOString().split('T')[0]);
  };

  // Handle Client Category change in enrollment (auto-switch for Removal category)
  const handleEnrollClientCategoryChange = (cat: FpClientCategory) => {
    setEnrollClientCategory(cat);
    if (cat === 'Removal') {
      setEnrollLarcAction('Removal (RV)');
      // If current method is not a LARC, switch to a LARC method if available
      if (!selectedEnrollMethod.supportsRemoval) {
        const larcMethod = availableFpMethods.find(m => m.supportsRemoval) || FP_METHODS_CATALOG.find(m => m.supportsRemoval);
        if (larcMethod) {
          setEnrollMethodId(larcMethod.id);
        }
      }
      setEnrollNextVisitDate('Follow-up as needed');
    } else {
      setEnrollLarcAction('Provide / Insertion');
    }
  };

  // Recalculate default dates and quantities when method changes in visit
  const handleVisitMethodChange = (methodId: string) => {
    setVisitMethodId(methodId);
    const def = availableFpMethods.find(m => m.id === methodId) || FP_METHODS_CATALOG.find(m => m.id === methodId);
    if (!def) return;

    setVisitQty(String(def.defaultQty));
    const d = new Date();
    
    if (def.isSelfInjection) {
      const doses = parseInt(visitDosesSI) || 2;
      d.setDate(d.getDate() + (doses * 13 * 7));
    } else {
      d.setDate(d.getDate() + (def.defaultIntervalWeeks * 7));
    }
    setVisitNextDate(d.toISOString().split('T')[0]);
  };

  // KPI Calculations
  const activeClients = fpClients.filter(c => c.status === 'active');
  const totalActive = activeClients.length;

  const injectablesCount = activeClients.filter(c => c.methodCategory === 'Injectable').length;
  const implantsCount = activeClients.filter(c => c.methodCategory === 'Implant').length;
  const pillsCount = activeClients.filter(c => c.methodCategory === 'Oral Contraceptive').length;
  const iudCount = activeClients.filter(c => c.methodCategory === 'IUD').length;
  const removalsCount = fpVisits.filter(v => v.larcAction === 'Removal (RV)' || v.visitType === 'removal').length;

  const todayStr = new Date().toISOString().split('T')[0];
  const in7Days = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().split('T')[0];
  const in30Days = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().split('T')[0];

  const dueThisWeekCount = activeClients.filter(c => c.nextVisitDate >= todayStr && c.nextVisitDate <= in7Days).length;
  const overdueCount = activeClients.filter(c => c.nextVisitDate < todayStr).length;

  // Filtered Client List based on search, category filter, and tab selection
  const filteredClients = useMemo(() => {
    return fpClients.filter(client => {
      const matchQuery = 
        client.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.clientNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.phone.includes(searchQuery) ||
        client.currentMethod.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (client.address && client.address.toLowerCase().includes(searchQuery.toLowerCase()));

      let matchCategory = true;
      if (activeTab === 'injectable') matchCategory = client.methodCategory === 'Injectable';
      else if (activeTab === 'larc') matchCategory = client.methodCategory === 'Implant' || client.methodCategory === 'IUD';
      else if (activeTab === 'pills') matchCategory = client.methodCategory === 'Oral Contraceptive';
      else if (activeTab === 'rv_removals') matchCategory = client.larcAction === 'Removal (RV)' || client.status === 'discontinued';
      else if (activeTab === 'due') matchCategory = client.nextVisitDate <= in7Days;
      else if (methodCategoryFilter !== 'all') matchCategory = client.methodCategory === methodCategoryFilter;

      let matchStatus = true;
      const hasDate = client.nextVisitDate && client.nextVisitDate !== 'Pending Visit' && client.nextVisitDate !== 'As needed';
      if (statusFilter === 'active') matchStatus = client.status === 'active';
      else if (statusFilter === 'due_week') matchStatus = Boolean(hasDate && client.nextVisitDate >= todayStr && client.nextVisitDate <= in7Days);
      else if (statusFilter === 'due_month') matchStatus = Boolean(hasDate && client.nextVisitDate >= todayStr && client.nextVisitDate <= in30Days);
      else if (statusFilter === 'overdue') matchStatus = Boolean(hasDate && client.nextVisitDate < todayStr);

      return matchQuery && matchCategory && matchStatus;
    });
  }, [fpClients, searchQuery, methodCategoryFilter, statusFilter, activeTab, todayStr, in7Days, in30Days]);

  // Open Log Visit Modal for a specific client
  const handleOpenVisit = (client: FamilyPlanningClient) => {
    setSelectedClient(client);
    setVisitClientId(client.id);
    const isNewEncounter = !client.lastVisitDate || client.nextVisitDate === 'Pending Visit';
    setVisitClientCategory(isNewEncounter ? (client.clientCategory === 'New' ? 'New' : 'Revisit') : 'Revisit');
    
    // Find matching method from inventory-based availableFpMethods or catalog
    const matched = availableFpMethods.find(m => 
      m.id === client.currentMethod ||
      m.name.toLowerCase() === client.currentMethod.toLowerCase() ||
      client.currentMethod.toLowerCase().includes(m.shortName.toLowerCase()) ||
      m.name.toLowerCase().includes(client.currentMethod.toLowerCase())
    ) || FP_METHODS_CATALOG.find(m => 
      m.name.toLowerCase() === client.currentMethod.toLowerCase() ||
      client.currentMethod.toLowerCase().includes(m.shortName.toLowerCase())
    ) || availableFpMethods[0] || FP_METHODS_CATALOG[0];

    setVisitMethodId(matched.id);
    setVisitLmpDate(client.lmpDate || '');
    setVisitLotNumber(client.lotNumber || 'LOT-2026-X84');
    setVisitLarcAction(client.larcAction || 'Provide / Insertion');
    setVisitAccompanied(client.accompaniedByPartner || false);
    setVisitIsEarlyPostpartum(client.isEarlyPostpartum || false);

    setVisitWeight(client.weightKg !== undefined ? String(client.weightKg) : '');
    setVisitBpSys(client.bpSystolic !== undefined ? String(client.bpSystolic) : '');
    setVisitBpDia(client.bpDiastolic !== undefined ? String(client.bpDiastolic) : '');
    setVisitTemp(client.temperatureC !== undefined ? String(client.temperatureC) : '');
    setVisitPulse(client.pulseBpm !== undefined ? String(client.pulseBpm) : '');

    if (isNewEncounter && client.clientCategory === 'New') {
      setVisitType('counseling_initiation');
      setVisitQty(String(matched.defaultQty));
      const d = new Date();
      d.setDate(d.getDate() + (matched.defaultIntervalWeeks * 7));
      setVisitNextDate(d.toISOString().split('T')[0]);
    } else if (matched.category === 'Injectable') {
      setVisitType('re_injection');
      setVisitQty('1');
      const d = new Date();
      d.setDate(d.getDate() + 91);
      setVisitNextDate(d.toISOString().split('T')[0]);
    } else if (matched.category === 'Oral Contraceptive') {
      setVisitType('routine_refill');
      setVisitQty('3');
      const d = new Date();
      d.setDate(d.getDate() + 84);
      setVisitNextDate(d.toISOString().split('T')[0]);
    } else if (matched.isLarc) {
      setVisitType('checkup_side_effects');
      setVisitQty('1');
      setVisitNextDate(client.nextVisitDate === 'Pending Visit' ? '' : client.nextVisitDate);
    } else {
      setVisitType('routine_refill');
      setVisitQty(String(matched.defaultQty));
      const d = new Date();
      d.setDate(d.getDate() + (matched.defaultIntervalWeeks * 7));
      setVisitNextDate(d.toISOString().split('T')[0]);
    }

    setVisitPregTestDone(false);
    setVisitPregTestResult('Not Done');
    setVisitDiscontinuationReason('');
    setVisitSideEffectsManagement('');
    setVisitNotes('');
    setShowVisitModal(true);
  };

  const handleOpenHistory = (client: FamilyPlanningClient) => {
    setSelectedClient(client);
    setShowHistoryModal(true);
  };

  const handleOpenTrend = (client: FamilyPlanningClient) => {
    setTrendClient(client);
    setShowTrendModal(true);
  };

  // Submit Visit Encounter
  const handleSubmitVisit = (e: React.FormEvent) => {
    e.preventDefault();
    const client = fpClients.find(c => c.id === visitClientId) || selectedClient;
    if (!client) return;

    const methodDef = selectedVisitMethod;
    const isRemoval = visitType === 'removal' || (methodDef.supportsRemoval && visitLarcAction === 'Removal (RV)') || visitClientCategory === 'Removal';

    const parsedWeight = parseFloat(visitWeight) || undefined;
    const parsedBpSys = parseInt(visitBpSys) || undefined;
    const parsedBpDia = parseInt(visitBpDia) || undefined;
    const parsedTemp = parseFloat(visitTemp) || undefined;
    const parsedPulse = parseInt(visitPulse) || undefined;

    const newVisit: Omit<FamilyPlanningVisit, 'id'> = {
      fpClientId: client.id,
      patientId: client.patientId,
      patientName: client.patientName,
      visitDate: new Date().toISOString(),
      visitType: isRemoval ? 'removal' : visitType,
      clientCategory: visitClientCategory,
      previousMethod: client.currentMethod,
      parityCount: client.parityCount,
      survivingChildren: client.survivingChildren,
      maritalStatus: client.maritalStatus,
      hivStatus: client.hivStatus,
      onArt: client.onArt,
      accompaniedByPartner: visitAccompanied,

      methodGiven: methodDef.name,
      methodCategory: methodDef.category,
      larcAction: isRemoval ? 'Removal (RV)' : 'Provide / Insertion',
      lotNumber: methodDef.requiresLotNumber ? visitLotNumber : undefined,
      quantityDispensed: isRemoval ? 0 : (parseFloat(visitQty) || methodDef.defaultQty),
      unit: methodDef.defaultUnit,
      dosesSuppliedSI: !isRemoval && methodDef.isSelfInjection ? parseInt(visitDosesSI) : undefined,
      backupCondomsQty: !isRemoval && visitBackupCondoms ? parseInt(visitBackupCondomsQty) : 0,
      backupCondomsType: !isRemoval && visitBackupCondoms ? visitBackupCondomsType : 'None',
      isEarlyPostpartum: visitIsEarlyPostpartum,

      lmpDate: visitLmpDate || undefined,
      weightKg: parsedWeight,
      bpSystolic: parsedBpSys,
      bpDiastolic: parsedBpDia,
      temperatureC: parsedTemp,
      pulseBpm: parsedPulse,
      pregnancyTestDone: visitPregTestDone,
      pregnancyTestResult: visitPregTestDone ? visitPregTestResult : 'Not Done',
      sideEffectsReported: visitDiscontinuationReason ? [visitDiscontinuationReason] : ['None'],
      discontinuationReason: visitDiscontinuationReason || undefined,
      sideEffectsManagement: visitSideEffectsManagement || undefined,
      nextVisitDate: isRemoval ? 'As needed' : visitNextDate,
      recordedBy: 'Nurse Grace (Family Planning)',
      notes: visitNotes || (isRemoval ? `LARC Removal procedure (${methodDef.shortName}) completed safely. Post-removal plan: ${visitPostRemovalPlan || 'None indicated'}.` : `Routine ${visitType.replace('_', ' ')} administered.`)
    };

    onAddFpVisit(newVisit);

    // Update Client Master Record
    const updatedClient: FamilyPlanningClient = {
      ...client,
      currentMethod: isRemoval ? `Removed: ${methodDef.shortName}` : methodDef.name,
      methodCategory: methodDef.category,
      lastVisitDate: new Date().toISOString().split('T')[0],
      nextVisitDate: isRemoval ? 'As needed' : visitNextDate,
      lmpDate: visitLmpDate || client.lmpDate,
      lotNumber: methodDef.requiresLotNumber ? visitLotNumber : client.lotNumber,
      larcAction: isRemoval ? 'Removal (RV)' : 'Provide / Insertion',
      quantityRemainingOrExpiryDate: isRemoval ? 'Device Removed (N/A - Procedure Only)' : `${visitQty} ${methodDef.defaultUnit}`,
      status: isRemoval ? 'discontinued' : (visitType === 'switch_method' ? 'switched_method' : 'active'),
      discontinuationReason: visitDiscontinuationReason || client.discontinuationReason,
      sideEffectsManagement: visitSideEffectsManagement || client.sideEffectsManagement,
      weightKg: parsedWeight !== undefined ? parsedWeight : client.weightKg,
      bpSystolic: parsedBpSys !== undefined ? parsedBpSys : client.bpSystolic,
      bpDiastolic: parsedBpDia !== undefined ? parsedBpDia : client.bpDiastolic,
      temperatureC: parsedTemp !== undefined ? parsedTemp : client.temperatureC,
      pulseBpm: parsedPulse !== undefined ? parsedPulse : client.pulseBpm
    };

    onUpdateFpClient(updatedClient);
    setShowVisitModal(false);
  };

  // Submit New Enrollment
  const handleSubmitEnroll = (e: React.FormEvent) => {
    e.preventDefault();
    let patId = enrollSelectedPatientId;
    let patName = enrollName;
    let patAge = parseInt(enrollAge) || 24;
    let patGender = enrollGender;
    let patPhone = enrollPhone;
    let patAddress = enrollAddress;

    if (enrollPatientType === 'existing') {
      const existingPat = patients.find(p => p.id === enrollSelectedPatientId);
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

    if (!patName || !enrollClientNumber) return;

    const methodDef = selectedEnrollMethod;
    const isRemoval = enrollClientCategory === 'Removal' || (methodDef.supportsRemoval && enrollLarcAction === 'Removal (RV)');

    const newClient: Omit<FamilyPlanningClient, 'id'> = {
      patientId: patId,
      clientNumber: enrollClientNumber.trim(),
      patientName: patName,
      age: patAge,
      gender: patGender,
      phone: patPhone,
      address: patAddress,
      enrolledDate: enrollEnrolledDate,
      
      // Register demographics
      clientCategory: enrollClientCategory,
      previousMethod: enrollPreviousMethod || (isRemoval ? methodDef.name : undefined),
      parity: enrollParity || `Para ${enrollParityCount}+0`,
      parityCount: parseInt(enrollParityCount) || 0,
      survivingChildren: parseInt(enrollSurvivingChildren) || 0,
      maritalStatus: enrollMaritalStatus,
      hivStatus: enrollHivStatus,
      onArt: enrollHivStatus === 'Positive' ? enrollOnArt : 'N/A',
      accompaniedByPartner: enrollAccompanied,
      isEarlyPostpartum: enrollIsEarlyPostpartum,

      // Target Contraceptive Method & Regimen Assignment
      currentMethod: isRemoval ? `Removal Pending: ${methodDef.shortName}` : methodDef.name,
      methodCategory: methodDef.category,
      larcAction: isRemoval ? 'Removal (RV)' : 'Provide / Insertion',
      lotNumber: undefined,
      dosesSuppliedSI: undefined,
      backupCondomsQty: 0,
      backupCondomsType: 'None',

      lmpDate: enrollLmpDate || undefined,
      nextVisitDate: 'Pending Visit',
      lastVisitDate: undefined,
      quantityRemainingOrExpiryDate: 'Pending Initial Dispensation',
      status: 'active',
      discontinuationReason: enrollDiscontinuationReason || undefined,
      sideEffectsManagement: enrollSideEffectsManagement || undefined,
      counselingNotes: enrollCounselingNotes || (isRemoval ? `Client registered for LARC removal evaluation (${methodDef.shortName}). Procedure & commodities to be logged via Encounter.` : `Client registered with assigned target method: ${methodDef.shortName}. Informed choice verified. Dispensing to be logged via Encounter.`)
    };

    onAddFpClient(newClient);

    resetEnrollForm();
    setShowEnrollModal(false);
  };

  const clientVisits = useMemo(() => {
    if (!selectedClient) return [];
    return fpVisits.filter(v => v.fpClientId === selectedClient.id || v.patientId === selectedClient.patientId);
  }, [fpVisits, selectedClient]);

  if (viewMode === 'enroll') {
    return (
      <FpClientEnrollmentPage
        patients={patients}
        fpClients={fpClients}
        inventory={inventory}
        onSave={(newClient, initialVisit) => {
          onAddFpClient(newClient);
          if (initialVisit) {
            onAddFpVisit(initialVisit);
          }
          setViewMode('register');
        }}
        onCancel={() => setViewMode('register')}
      />
    );
  }

  if (viewMode === 'reports') {
    return (
      <FpReportsView
        fpClients={fpClients}
        fpVisits={fpVisits}
        patients={patients}
        onBack={() => setViewMode('register')}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 flex items-center justify-center">
              <HeartHandshake className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Family Planning & Reproductive Health Register
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Adaptive digital register for contraceptive delivery (DMPA-IM, Sayana Press SC-PI/SI, Oral Pills, Implants, IUDs, Condoms, and Removals).
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setViewMode('reports')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold rounded-lg transition-colors cursor-pointer border border-slate-200 dark:border-slate-600 shadow-xs"
            title="Open HMIS Family Planning Aggregated Report & Charts"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>MOH HMIS Reports & Matrix</span>
          </button>
          <button
            onClick={() => setViewMode('enroll')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-xs"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Enroll Client in FP Register
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Active FP Clients</span>
            <UserCheck className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 mt-1">{totalActive}</p>
          <span className="text-[10px] text-slate-400 font-mono">Enrolled on Contraception</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Injectables (DMPA)</span>
            <Syringe className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-xl font-bold font-mono text-purple-600 dark:text-purple-400 mt-1">{injectablesCount}</p>
          <span className="text-[10px] text-slate-400 font-mono">DMPA-IM • SC-PI • SC-SI</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Implants & IUDs</span>
            <Layers className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400 mt-1">{implantsCount + iudCount}</p>
          <span className="text-[10px] text-slate-400 font-mono">{implantsCount} Implants • {iudCount} IUDs</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Oral Pills (POP/COC)</span>
            <Pill className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">{pillsCount}</p>
          <span className="text-[10px] text-slate-400 font-mono">Microgynon • Microlut</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Resupplies Due (7d)</span>
            <CalendarDays className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-1">{dueThisWeekCount}</p>
          <span className="text-[10px] text-slate-400 font-mono">{overdueCount} Overdue for refill</span>
        </div>
      </div>

      {/* Adaptive Quick Filter Tabs */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-700 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 ${
            activeTab === 'all'
              ? 'bg-teal-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
          }`}
        >
          <span>All Methods</span>
        </button>

        <button
          onClick={() => setActiveTab('injectable')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 ${
            activeTab === 'injectable'
              ? 'bg-purple-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
          }`}
        >
          <Syringe className="w-3.5 h-3.5" />
          <span>Injectables (DMPA / Sayana)</span>
        </button>

        <button
          onClick={() => setActiveTab('larc')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 ${
            activeTab === 'larc'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Implants & IUDs (LARC)</span>
        </button>

        <button
          onClick={() => setActiveTab('pills')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 ${
            activeTab === 'pills'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
          }`}
        >
          <Pill className="w-3.5 h-3.5" />
          <span>Oral Pills (POP / COC)</span>
        </button>

        <button
          onClick={() => setActiveTab('rv_removals')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 ${
            activeTab === 'rv_removals'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Removals (RV) Log</span>
        </button>

        <button
          onClick={() => setActiveTab('due')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 ${
            activeTab === 'due'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
          }`}
        >
          <CalendarDays className="w-3.5 h-3.5" />
          <span>Due for Resupply</span>
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row gap-2.5 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search client name, FP card number, phone, method, address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-teal-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-100"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Enrolled</option>
            <option value="due_week">Due for Resupply (7 Days)</option>
            <option value="due_month">Due This Month (30 Days)</option>
            <option value="overdue">Overdue / Defaulters</option>
          </select>
        </div>
      </div>

      {/* Client Register Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                <th className="py-3 px-4">FP Card No. / Client Demographics</th>
                <th className="py-3 px-4">Category & Reproductive History</th>
                <th className="py-3 px-4">Contraceptive Method & Lot</th>
                <th className="py-3 px-4">HIV & ART Status</th>
                <th className="py-3 px-4">Last Visit & Supply</th>
                <th className="py-3 px-4">Next Resupply / Re-injection</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
              {filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    <HeartHandshake className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2 stroke-1" />
                    <p className="text-xs">No Family Planning clients match the active filter criteria.</p>
                  </td>
                </tr>
              ) : (
                filteredClients.map((client) => {
                  const hasVisitDate = client.nextVisitDate && client.nextVisitDate !== 'Pending Visit' && client.nextVisitDate !== 'As needed';
                  const isPendingVisit = client.nextVisitDate === 'Pending Visit' || !client.lastVisitDate;
                  const isOverdue = hasVisitDate && client.nextVisitDate < todayStr && client.status === 'active';
                  const isDueSoon = hasVisitDate && client.nextVisitDate >= todayStr && client.nextVisitDate <= in7Days && client.status === 'active';
                  const isRemoved = client.larcAction === 'Removal (RV)' || client.status === 'discontinued' || client.clientCategory === 'Removal' || (client.currentMethod || '').toLowerCase().includes('removed') || (client.quantityRemainingOrExpiryDate || '').toLowerCase().includes('removed');

                  return (
                    <tr key={client.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300 flex items-center justify-center font-bold text-xs">
                            {client.patientName[0]}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                              <span>{client.patientName}</span>
                              <span className="font-mono text-[10px] px-1.5 py-0.2 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 rounded font-bold border border-teal-200 dark:border-teal-800">
                                {client.clientNumber}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                              {client.age} yrs • {client.gender} • {client.phone || 'No phone'}
                            </p>
                            {client.address && (
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate max-w-xs">
                                📍 {client.address}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                              client.clientCategory === 'Removal' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' :
                              client.clientCategory === 'New' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' :
                              client.clientCategory === 'Restart' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300' :
                              'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                            }`}>
                              {client.clientCategory || 'New'}
                            </span>
                            <span className="text-[11px] text-slate-700 dark:text-slate-300">
                              {client.maritalStatus || 'Married'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-800 dark:text-slate-200 font-bold">
                            {client.parity || 'Para 0+0'} (Alive: {client.survivingChildren ?? 1})
                          </p>
                          {(client.weightKg || client.bpSystolic) && (
                            <p className="text-[10px] text-teal-700 dark:text-teal-400 font-mono font-medium">
                              {client.weightKg ? `${client.weightKg}kg` : ''} {client.bpSystolic ? `• ${client.bpSystolic}/${client.bpDiastolic}` : ''}
                            </p>
                          )}
                          {client.previousMethod && (
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              Prev: {client.previousMethod}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <div className="font-medium text-slate-800 dark:text-slate-200 text-xs">
                            {client.currentMethod}
                          </div>
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded inline-block ${
                              client.methodCategory === 'Injectable' ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300' :
                              client.methodCategory === 'Implant' ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300' :
                              client.methodCategory === 'Oral Contraceptive' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' :
                              'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}>
                              {client.methodCategory}
                            </span>
                            {client.lotNumber && (
                              <span className="text-[10px] font-mono px-1.5 py-0.2 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded">
                                Lot: {client.lotNumber}
                              </span>
                            )}
                            {isRemoved && (
                              <span className="text-[10px] font-bold px-1.5 py-0.2 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 rounded">
                                RV (Removed)
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono">
                        <div className="space-y-0.5">
                          <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded inline-block ${
                            client.hivStatus === 'Positive' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' :
                            client.hivStatus === 'Negative' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' :
                            'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                          }`}>
                            HIV: {client.hivStatus || 'Negative'}
                          </span>
                          {client.hivStatus === 'Positive' && (
                            <p className="text-[10px] text-slate-600 dark:text-slate-300">
                              ART: <strong>{client.onArt || 'Yes'}</strong>
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="space-y-0.5 font-mono">
                          <div className="text-slate-800 dark:text-slate-200 text-xs">
                            {client.lastVisitDate || <span className="text-slate-400 italic">None logged</span>}
                          </div>
                          {isRemoved ? (
                            <span className="text-[10px] px-1.5 py-0.2 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 rounded font-bold inline-block">
                              Procedure: Device Removed (N/A)
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                              {client.quantityRemainingOrExpiryDate || 'Supply Active'}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="space-y-0.5 font-mono">
                          <div className={`font-bold text-xs flex items-center gap-1 ${
                            isPendingVisit ? 'text-teal-700 dark:text-teal-400' :
                            isRemoved ? 'text-slate-500 dark:text-slate-400' :
                            isOverdue ? 'text-rose-600 dark:text-rose-400' :
                            isDueSoon ? 'text-amber-600 dark:text-amber-400' :
                            'text-slate-700 dark:text-slate-300'
                          }`}>
                            <Calendar className="w-3 h-3" />
                            {isRemoved ? 'As needed' : isPendingVisit ? 'Pending Visit' : client.nextVisitDate}
                          </div>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            {isPendingVisit ? 'Pending Initial Encounter' : isRemoved ? 'Method Discontinued / Removed' : (isOverdue ? '⚠️ Overdue for refill' : isDueSoon ? '🔔 Due within 7d' : 'Scheduled')}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenVisit(client)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/50 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 text-xs font-bold rounded-lg border border-teal-200 dark:border-teal-800 cursor-pointer transition-colors"
                            title="Log Visit / Resupply / Removal"
                          >
                            <Syringe className="w-3.5 h-3.5" />
                            <span>Encounter</span>
                          </button>

                          <button
                            onClick={() => handleOpenTrend(client)}
                            className="inline-flex items-center gap-1 px-2 py-1.5 bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/50 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 text-xs font-bold rounded-lg border border-purple-200 dark:border-purple-800 cursor-pointer transition-colors"
                            title="Examine Weight & BP Trends"
                          >
                            <TrendingUp className="w-3.5 h-3.5" />
                            <span>Trends</span>
                          </button>

                          <button
                            onClick={() => setFpPrintClient(client)}
                            className="inline-flex items-center gap-1 px-2 py-1.5 bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/50 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 text-xs font-bold rounded-lg border border-teal-200 dark:border-teal-800 cursor-pointer transition-colors"
                            title="Print FP Health Passport Card"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Card</span>
                          </button>

                          <button
                            onClick={() => handleOpenHistory(client)}
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg cursor-pointer transition-colors"
                            title="View Client FP Register Record"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Digital Register Enrollment */}
      {showEnrollModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-4 bg-teal-50 dark:bg-teal-950/50 border-b border-teal-100 dark:border-teal-900/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    Enroll Client in Family Planning Register
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Adaptive registration with reproductive demographics, method-specific parameters, and automated pharmacy supply.
                  </p>
                </div>
              </div>
              <button
                onClick={handleCloseEnrollModal}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmitEnroll} className="p-4 overflow-y-auto space-y-4 text-xs">
              {/* Section 1: Demographics & Client Category */}
              <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-teal-600" />
                  <span>1. Client Identification & Reproductive Demographics</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      Patient Source *
                    </label>
                    <select
                      value={enrollPatientType}
                      onChange={(e) => setEnrollPatientType(e.target.value as 'existing' | 'new')}
                      className="w-full text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="existing">Existing OPD Patient</option>
                      <option value="new">Direct FP Walk-In / New</option>
                    </select>
                  </div>

                  {enrollPatientType === 'existing' ? (
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                        Select Patient Record *
                      </label>
                      <select
                        value={enrollSelectedPatientId}
                        onChange={(e) => {
                          setEnrollSelectedPatientId(e.target.value);
                          const p = patients.find(pat => pat.id === e.target.value);
                          if (p) {
                            setEnrollName(p.name);
                            setEnrollAge(String(p.age));
                            setEnrollGender(p.gender === 'Male' ? 'Male' : 'Female');
                            setEnrollPhone(p.phone);
                            setEnrollAddress(p.address);
                          }
                        }}
                        required
                        className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      >
                        <option value="">-- Choose Registered Patient --</option>
                        {patients.map(p => (
                          <option key={p.id} value={p.id}>{p.name} ({p.id}) • {p.age}y • {p.gender} • {p.phone}</option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={enrollName}
                          onChange={(e) => setEnrollName(e.target.value)}
                          placeholder="e.g. Agnes Chintengo"
                          className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                          Age (Years) *
                        </label>
                        <input
                          type="number"
                          required
                          value={enrollAge}
                          onChange={(e) => setEnrollAge(e.target.value)}
                          className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      FP Registration Card No. *
                    </label>
                    <input
                      type="text"
                      required
                      value={enrollClientNumber}
                      onChange={(e) => setEnrollClientNumber(e.target.value)}
                      className="w-full text-xs font-mono font-bold border border-teal-200 dark:border-teal-800 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      Client Category *
                    </label>
                    <select
                      value={enrollClientCategory}
                      onChange={(e) => handleEnrollClientCategoryChange(e.target.value as FpClientCategory)}
                      className="w-full text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="New">New Client (Initiating Contraception)</option>
                      <option value="Revisit">Revisit Client (Routine Refill / Follow-up)</option>
                      <option value="Restart">Restart Client (After Defaulting)</option>
                      <option value="Removal">Removal Client (First Encounter Walk-in for Removal)</option>
                    </select>
                  </div>

                  {enrollClientCategory === 'Restart' ? (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                        Previous Method Used
                      </label>
                      <input
                        type="text"
                        value={enrollPreviousMethod}
                        onChange={(e) => setEnrollPreviousMethod(e.target.value)}
                        placeholder="e.g. DMPA-IM / Jadelle"
                        className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                        Marital Status
                      </label>
                      <select
                        value={enrollMaritalStatus}
                        onChange={(e) => setEnrollMaritalStatus(e.target.value as FpMaritalStatus)}
                        className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      >
                        <option value="Married">Married (M)</option>
                        <option value="Single">Single (S)</option>
                        <option value="Divorced">Divorced (D)</option>
                        <option value="Widow">Widow (W)</option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={enrollPhone}
                      onChange={(e) => setEnrollPhone(e.target.value)}
                      placeholder="e.g. 0888 123 456"
                      className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      Parity (Total Births)
                    </label>
                    <input
                      type="number"
                      value={enrollParityCount}
                      onChange={(e) => {
                        setEnrollParityCount(e.target.value);
                        setEnrollParity(`Para ${e.target.value}+0`);
                      }}
                      className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      Surviving Children
                    </label>
                    <input
                      type="number"
                      value={enrollSurvivingChildren}
                      onChange={(e) => setEnrollSurvivingChildren(e.target.value)}
                      className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      HIV Status
                    </label>
                    <select
                      value={enrollHivStatus}
                      onChange={(e) => setEnrollHivStatus(e.target.value as FpHivStatus)}
                      className="w-full text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="Negative">Negative (Neg)</option>
                      <option value="Positive">Positive (Pos)</option>
                      <option value="Unknown">Unknown (Un)</option>
                    </select>
                  </div>

                  {enrollHivStatus === 'Positive' && (
                    <div>
                      <label className="block text-[11px] font-bold text-rose-600 dark:text-rose-400 uppercase mb-1">
                        On ART Treatment? *
                      </label>
                      <select
                        value={enrollOnArt}
                        onChange={(e) => setEnrollOnArt(e.target.value as 'Yes' | 'No')}
                        className="w-full text-xs font-bold border border-rose-300 dark:border-rose-700 rounded-lg px-2.5 py-1.5 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300"
                      >
                        <option value="Yes">Yes (On ART)</option>
                        <option value="No">No (Refer to ART Clinic)</option>
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                    Address (TA + Village / Town Section)
                  </label>
                  <input
                    type="text"
                    value={enrollAddress}
                    onChange={(e) => setEnrollAddress(e.target.value)}
                    placeholder="e.g. TA Tsabango, Area 23 Village"
                    className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Section 2: Contraceptive Method Assignment */}
              <div className="p-3 bg-teal-50/50 dark:bg-teal-950/30 rounded-xl border border-teal-200 dark:border-teal-800/60 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-teal-800 dark:text-teal-200 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Syringe className="w-3.5 h-3.5 text-teal-600" />
                    <span>2. {isEnrollRemoval ? 'Device Being Removed & Clinical Context' : 'Target Contraceptive Method & Regimen Assignment'}</span>
                  </h4>
                  {isEnrollRemoval ? (
                    <span className="px-2 py-0.5 bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 rounded font-bold text-[10px] font-mono border border-rose-200 dark:border-rose-800">
                      RV (Removal Planned)
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 bg-teal-100 dark:bg-teal-900 text-teal-700 dark:text-teal-200 rounded font-bold text-[10px] font-mono border border-teal-200 dark:border-teal-800">
                      Registration Only (No Dispensing)
                    </span>
                  )}
                </div>

                <div className="p-2.5 bg-blue-50/80 dark:bg-blue-950/40 rounded-lg border border-blue-200 dark:border-blue-900/60 text-xs text-blue-800 dark:text-blue-200 flex items-start gap-2">
                  <span className="text-sm">ℹ️</span>
                  <div>
                    <p className="font-bold text-[11px]">Separate Registration & Dispensation Protocol</p>
                    <p className="text-[11px] text-blue-700 dark:text-blue-300">
                      Enrolling a client records their baseline clinical info and assigned contraceptive method. <strong>Issuing commodities, batch/lot tracking, and appointment scheduling occur during the Encounter / Log Visit.</strong>
                    </p>
                  </div>
                </div>

                {isEnrollRemoval && (
                  <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                    <span className="text-sm">ℹ️</span>
                    <div>
                      <p className="font-bold text-[11px]">LARC Removal Procedure (RV)</p>
                      <p className="text-[11px] text-rose-700 dark:text-rose-300">
                        Client is presenting for device removal evaluation. The clinical removal procedure and post-removal contraception plan will be recorded in the Encounter visit.
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    {isEnrollRemoval ? 'Device / LARC Method to be Removed *' : 'Assigned Contraceptive Method (From Inventory) *'}
                  </label>
                  {availableFpMethods.length === 0 ? (
                    <div className="space-y-1">
                      <select
                        disabled
                        value=""
                        className="w-full text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-slate-100 dark:bg-slate-900 text-slate-400 cursor-not-allowed"
                      >
                        <option value="">-- No Contraceptive items in Inventory --</option>
                      </select>
                      <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                        ⚠️ No contraceptives found in inventory. Please add items under Category: "Contraceptive" in the Inventory module.
                      </p>
                    </div>
                  ) : (
                    <>
                      <select
                        value={enrollMethodId}
                        onChange={(e) => handleEnrollMethodChange(e.target.value)}
                        className="w-full text-xs font-bold border border-teal-300 dark:border-teal-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-teal-500"
                      >
                        {isEnrollRemoval ? (
                          availableFpMethods.filter(m => m.supportsRemoval).length > 0 ? (
                            availableFpMethods.filter(m => m.supportsRemoval).map(m => (
                              <option key={m.id} value={m.id}>[{m.category}] {m.name}</option>
                            ))
                          ) : (
                            <option value={enrollMethodId}>Current: {selectedEnrollMethod.name}</option>
                          )
                        ) : (
                          availableFpMethods.map(m => {
                            const invItem = contraInventory.find(i => i.id === m.id);
                            const stock = invItem ? (invItem.dispensaryStock + invItem.bulkStock) : 0;
                            return (
                              <option key={m.id} value={m.id}>
                                [{m.category}] {m.name} - Stock: {stock} {m.defaultUnit}
                              </option>
                            );
                          })
                        )}
                      </select>
                      <p className="text-[11px] text-teal-700 dark:text-teal-300 mt-1 italic">
                        ℹ️ {selectedEnrollMethod.desc}
                      </p>
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* If LARC (IUD or Implant): Option for Provide / Insertion vs Removal (RV) */}
                  {selectedEnrollMethod.supportsRemoval && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                        Procedure Action *
                      </label>
                      <select
                        value={enrollLarcAction}
                        onChange={(e) => setEnrollLarcAction(e.target.value as 'Provide / Insertion' | 'Removal (RV)')}
                        disabled={isEnrollRemoval}
                        className="w-full text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 disabled:opacity-80"
                      >
                        {!isEnrollRemoval && <option value="Provide / Insertion">Provide / New Insertion</option>}
                        <option value="Removal (RV)">Removal (RV) Procedure</option>
                      </select>
                    </div>
                  )}

                  {/* LMP Date */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      LMP (Last Menstrual Period)
                    </label>
                    <input
                      type="date"
                      value={enrollLmpDate}
                      onChange={(e) => setEnrollLmpDate(e.target.value)}
                      className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                {/* Removal Specific Clinical Details */}
                {isEnrollRemoval && (
                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-rose-200 dark:border-rose-800 space-y-3">
                    <h5 className="font-bold text-rose-800 dark:text-rose-200 text-xs uppercase tracking-wider">
                      Removal & Clinical Discontinuation Details
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                          Reason for Removal / Discontinuation *
                        </label>
                        <select
                          value={enrollDiscontinuationReason}
                          onChange={(e) => setEnrollDiscontinuationReason(e.target.value)}
                          className="w-full text-xs font-bold border border-rose-300 dark:border-rose-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        >
                          <option value="">-- Select Register Discontinuation Reason --</option>
                          {DISCONTINUATION_REASONS.map(r => (
                            <option key={r.code} value={r.label}>{r.label}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                          Previous Insertion Site & Date (if known)
                        </label>
                        <input
                          type="text"
                          value={enrollInsertionFacilityOrDate}
                          onChange={(e) => setEnrollInsertionFacilityOrDate(e.target.value)}
                          placeholder="e.g. Inserted May 2022 at Area 25 Health Centre"
                          className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                          Post-Removal Contraceptive Plan
                        </label>
                        <select
                          value={enrollPostRemovalPlan}
                          onChange={(e) => setEnrollPostRemovalPlan(e.target.value)}
                          className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        >
                          <option value="Wants to Conceive">Wants to Conceive / Pregnancy Desired (WB)</option>
                          <option value="Switching to Depo-Provera">Switching to Depo-Provera (DMPA)</option>
                          <option value="Switching to Sayana Press">Switching to Sayana Press (DMPA-SC)</option>
                          <option value="Switching to Oral Pills">Switching to Oral Contraceptive Pills (POP/COC)</option>
                          <option value="Using Dual Protection Condoms">Using Dual Protection Condoms</option>
                          <option value="Natural Family Planning">Natural Family Planning (LAM/CycleBeads)</option>
                          <option value="No Method / Abstinence">No Method / Abstinence</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                          Side Effects Management / Clinical Advice
                        </label>
                        <select
                          value={enrollSideEffectsManagement}
                          onChange={(e) => setEnrollSideEffectsManagement(e.target.value)}
                          className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        >
                          <option value="">-- None / Routine Removal Completed --</option>
                          {SIDE_EFFECTS_MANAGEMENT.map(s => (
                            <option key={s.code} value={s.label}>{s.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Additional Clinical Context Checkboxes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-teal-200/60 dark:border-teal-800/40">
                  <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={enrollIsEarlyPostpartum}
                      onChange={(e) => setEnrollIsEarlyPostpartum(e.target.checked)}
                      className="rounded text-teal-600"
                    />
                    <span>Early Postpartum (≤ 6 Weeks)</span>
                  </label>

                  <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={enrollAccompanied}
                      onChange={(e) => setEnrollAccompanied(e.target.checked)}
                      className="rounded text-teal-600"
                    />
                    <span>Accompanied by Partner</span>
                  </label>
                </div>
              </div>

              {/* Section 3: Counseling Notes */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                  Counseling Notes & Provider Remarks
                </label>
                <textarea
                  rows={2}
                  value={enrollCounselingNotes}
                  onChange={(e) => setEnrollCounselingNotes(e.target.value)}
                  placeholder="e.g. Client informed about side effects (amenorrhea/spotting); informed choice verified; advised on scheduled refill."
                  className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-teal-500"
                />
              </div>

              {/* Modal Actions */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={handleCloseEnrollModal}
                  className="px-3.5 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  Save Client to Register
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Log FP Administration / Refill / Removal Encounter */}
      {showVisitModal && selectedClient && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-4 bg-teal-50 dark:bg-teal-950/50 border-b border-teal-100 dark:border-teal-900/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center">
                  <Syringe className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    Log Family Planning Encounter & Administration
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                    {selectedClient.patientName} ({selectedClient.clientNumber}) • {selectedClient.age} yrs • Parity: {selectedClient.parity || 'Para 0+0'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowVisitModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmitVisit} className="p-4 overflow-y-auto space-y-4 text-xs">
              {/* Encounter Type & Method Selection */}
              <div className="p-3 bg-teal-50/50 dark:bg-teal-950/30 rounded-xl border border-teal-200 dark:border-teal-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-teal-800 dark:text-teal-200 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Syringe className="w-3.5 h-3.5 text-teal-600" />
                    <span>Encounter Details & Contraceptive Method</span>
                  </h4>
                  {isVisitRemoval && (
                    <span className="px-2 py-0.5 bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 rounded font-bold text-[10px] font-mono border border-rose-200 dark:border-rose-800">
                      RV (Removal Procedure - No items deducted)
                    </span>
                  )}
                </div>

                {isVisitRemoval && (
                  <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                    <span className="text-sm">ℹ️</span>
                    <div>
                      <p className="font-bold text-[11px]">LARC Removal Procedure (RV)</p>
                      <p className="text-[11px] text-rose-700 dark:text-rose-300">
                        This encounter logs a device removal. No items will be dispensed from pharmacy. Record the clinical details, discontinuation reasons, and post-removal counseling below.
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Encounter Type *
                    </label>
                    <select
                      value={visitType}
                      onChange={(e) => {
                        const val = e.target.value as any;
                        setVisitType(val);
                        if (val === 'removal') {
                          setVisitLarcAction('Removal (RV)');
                          setVisitQty('0');
                          setVisitNextDate('As needed');
                        }
                      }}
                      className="w-full text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="re_injection">Routine Re-Injection (DMPA)</option>
                      <option value="routine_refill">Routine Refill (Pills / Condoms)</option>
                      <option value="insertion">New Insertion (Implant / IUD)</option>
                      <option value="removal">LARC Removal Procedure (RV)</option>
                      <option value="switch_method">Switch Contraceptive Method</option>
                      <option value="checkup_side_effects">Clinical Review / Side Effects Check</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      {isVisitRemoval ? 'LARC Device Being Removed *' : 'Contraceptive Method Provided (From Inventory) *'}
                    </label>
                    {availableFpMethods.length === 0 ? (
                      <div className="space-y-1">
                        <select
                          disabled
                          value=""
                          className="w-full text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-slate-100 dark:bg-slate-900 text-slate-400 cursor-not-allowed"
                        >
                          <option value="">-- No Contraceptive items in Inventory --</option>
                        </select>
                        <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                          ⚠️ No contraceptives found in inventory. Please add items in the Inventory module (Category: Contraceptive).
                        </p>
                      </div>
                    ) : (
                      <select
                        value={visitMethodId}
                        onChange={(e) => handleVisitMethodChange(e.target.value)}
                        className="w-full text-xs font-bold border border-teal-300 dark:border-teal-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      >
                        {isVisitRemoval ? (
                          availableFpMethods.filter(m => m.supportsRemoval).length > 0 ? (
                            availableFpMethods.filter(m => m.supportsRemoval).map(m => (
                              <option key={m.id} value={m.id}>[{m.category}] {m.name}</option>
                            ))
                          ) : (
                            <option value={visitMethodId}>Current: {selectedVisitMethod.name}</option>
                          )
                        ) : (
                          availableFpMethods.map(m => {
                            const invItem = contraInventory.find(i => i.id === m.id);
                            const stock = invItem ? (invItem.dispensaryStock + invItem.bulkStock) : 0;
                            return (
                              <option key={m.id} value={m.id}>
                                [{m.category}] {m.name} - Stock: {stock} {m.defaultUnit}
                              </option>
                            );
                          })
                        )}
                      </select>
                    )}
                  </div>
                </div>

                {/* Adaptive Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
                  {selectedVisitMethod.supportsRemoval && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                        Procedure Action *
                      </label>
                      <select
                        value={visitLarcAction}
                        onChange={(e) => setVisitLarcAction(e.target.value as any)}
                        disabled={isVisitRemoval}
                        className="w-full text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 disabled:opacity-80"
                      >
                        {!isVisitRemoval && <option value="Provide / Insertion">Provide / Insertion</option>}
                        <option value="Removal (RV)">Removal (RV) Procedure</option>
                      </select>
                    </div>
                  )}

                  {(selectedVisitMethod.requiresLotNumber || isVisitRemoval) && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                        {isVisitRemoval ? 'Lot Number (if recorded)' : 'Batch / Lot Number *'}
                      </label>
                      <input
                        type="text"
                        required={!isVisitRemoval}
                        value={visitLotNumber}
                        onChange={(e) => setVisitLotNumber(e.target.value)}
                        placeholder={isVisitRemoval ? 'e.g. LOT-2023' : 'e.g. LOT-2026-X84'}
                        className="w-full text-xs font-mono font-bold border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  )}

                  {!isVisitRemoval && selectedVisitMethod.isSelfInjection && (
                    <div>
                      <label className="block text-[11px] font-bold text-purple-700 dark:text-purple-300 uppercase mb-1">
                        # Doses for Self-Injection
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="4"
                        value={visitDosesSI}
                        onChange={(e) => {
                          setVisitDosesSI(e.target.value);
                          const doses = parseInt(e.target.value) || 2;
                          setVisitQty(String(doses));
                          const d = new Date();
                          d.setDate(d.getDate() + (doses * 13 * 7));
                          setVisitNextDate(d.toISOString().split('T')[0]);
                        }}
                        className="w-full text-xs font-mono font-bold border border-purple-300 dark:border-purple-700 rounded-lg px-2.5 py-1.5 bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300"
                      />
                    </div>
                  )}

                  {/* Quantity to Dispense - HIDE if removal */}
                  {!isVisitRemoval && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                        Quantity Issued ({selectedVisitMethod.defaultUnit})
                      </label>
                      <input
                        type="number"
                        value={visitQty}
                        onChange={(e) => setVisitQty(e.target.value)}
                        className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-teal-700 dark:text-teal-300 uppercase mb-1">
                      {isVisitRemoval ? 'Next Follow-up (if needed)' : 'Next Appointment *'}
                    </label>
                    <input
                      type="date"
                      required={!isVisitRemoval}
                      value={visitNextDate}
                      onChange={(e) => setVisitNextDate(e.target.value)}
                      className="w-full text-xs font-mono font-bold border border-teal-300 dark:border-teal-700 rounded-lg px-2.5 py-1.5 bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300"
                    />
                  </div>
                </div>

                {isVisitRemoval && (
                  <div className="pt-2 border-t border-teal-200/60 dark:border-teal-800/40">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Post-Removal Contraceptive Plan
                    </label>
                    <select
                      value={visitPostRemovalPlan}
                      onChange={(e) => setVisitPostRemovalPlan(e.target.value)}
                      className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="Wants to Conceive">Wants to Conceive / Pregnancy Desired (WB)</option>
                      <option value="Switching to Depo-Provera">Switching to Depo-Provera (DMPA)</option>
                      <option value="Switching to Sayana Press">Switching to Sayana Press (DMPA-SC)</option>
                      <option value="Switching to Oral Pills">Switching to Oral Contraceptive Pills (POP/COC)</option>
                      <option value="Using Dual Protection Condoms">Using Dual Protection Condoms</option>
                      <option value="Natural Family Planning">Natural Family Planning (LAM/CycleBeads)</option>
                      <option value="No Method / Abstinence">No Method / Abstinence</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Clinical Vitals & Screening */}
              <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-teal-600" />
                    <span>Clinical Vitals (BP, Weight, BT), LMP & Screening</span>
                  </h4>
                  {selectedClient && (
                    <button
                      type="button"
                      onClick={() => handleOpenTrend(selectedClient)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 hover:bg-purple-200 dark:hover:bg-purple-900/70 text-[11px] font-bold rounded-md transition-colors cursor-pointer border border-purple-200 dark:border-purple-800"
                    >
                      <TrendingUp className="w-3 h-3" />
                      <span>Examine Trends</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      BP Systolic
                    </label>
                    <input
                      type="number"
                      placeholder="120"
                      value={visitBpSys}
                      onChange={(e) => setVisitBpSys(e.target.value)}
                      className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      BP Diastolic
                    </label>
                    <input
                      type="number"
                      placeholder="80"
                      value={visitBpDia}
                      onChange={(e) => setVisitBpDia(e.target.value)}
                      className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      Weight (kg)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="58"
                      value={visitWeight}
                      onChange={(e) => setVisitWeight(e.target.value)}
                      className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      BT (°C)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="36.6"
                      value={visitTemp}
                      onChange={(e) => setVisitTemp(e.target.value)}
                      className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      Pulse (bpm)
                    </label>
                    <input
                      type="number"
                      placeholder="72"
                      value={visitPulse}
                      onChange={(e) => setVisitPulse(e.target.value)}
                      className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      LMP Recorded
                    </label>
                    <input
                      type="date"
                      value={visitLmpDate}
                      onChange={(e) => setVisitLmpDate(e.target.value)}
                      className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                {/* Vitals Warning if BP is high */}
                {parseInt(visitBpSys) >= 140 || parseInt(visitBpDia) >= 90 ? (
                  <div className="p-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-lg text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      <strong>Elevated Blood Pressure Alert ({visitBpSys}/{visitBpDia} mmHg)</strong>: Combined Oral Contraceptives (COC) & DMPA may require caution or clinician review. Consider Progestin-only pills (POP) or Copper IUD.
                    </span>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      {isVisitRemoval ? 'Reason for Removal / Discontinuation *' : 'Reason for Discontinuation / Switching (if any)'}
                    </label>
                    <select
                      value={visitDiscontinuationReason}
                      onChange={(e) => setVisitDiscontinuationReason(e.target.value)}
                      className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="">{isVisitRemoval ? '-- Select Removal Reason --' : '-- None / Continuing Routine Method --'}</option>
                      {DISCONTINUATION_REASONS.map(r => (
                        <option key={r.code} value={r.label}>{r.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                      Management of Side Effects (if any)
                    </label>
                    <select
                      value={visitSideEffectsManagement}
                      onChange={(e) => setVisitSideEffectsManagement(e.target.value)}
                      className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="">-- No Side Effects Managed --</option>
                      {SIDE_EFFECTS_MANAGEMENT.map(s => (
                        <option key={s.code} value={s.label}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                  Encounter Clinical Notes & Advice Given
                </label>
                <textarea
                  rows={2}
                  value={visitNotes}
                  onChange={(e) => setVisitNotes(e.target.value)}
                  placeholder="e.g. Subcutaneous Sayana Press injection administered without complications. Client demonstrated good technique for next self-injection."
                  className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-teal-500"
                />
              </div>

              {/* Actions */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setShowVisitModal(false)}
                  className="px-3.5 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isVisitRemoval ? 'Save Removal Procedure' : 'Save Encounter & Update Pharmacy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Client Family Planning Dossier / Register History */}
      {showHistoryModal && selectedClient && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-teal-50 dark:bg-teal-950/50 border-b border-teal-100 dark:border-teal-900/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center font-bold">
                  {selectedClient.patientName[0]}
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    {selectedClient.patientName} • Family Planning Card
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                    FP No: <strong>{selectedClient.clientNumber}</strong> • Parity: {selectedClient.parity || 'Para 0+0'} • Enrolled: {selectedClient.enrolledDate}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenTrend(selectedClient)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-purple-100 hover:bg-purple-200 dark:bg-purple-950/70 dark:hover:bg-purple-900/70 text-purple-700 dark:text-purple-300 rounded-lg text-xs font-bold cursor-pointer transition-colors border border-purple-200 dark:border-purple-800"
                  title="Examine Weight, BP & Temperature Trends"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Vitals Trends</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="p-1.5 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-700 dark:text-teal-300 rounded-lg cursor-pointer transition-colors"
                  title="Print FP Card"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setShowHistoryModal(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-4 text-xs">
              {/* Summary Banner */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 font-mono">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Current Method</span>
                  <p className="font-bold text-slate-800 dark:text-slate-200 text-xs mt-0.5">{selectedClient.currentMethod}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Batch / Lot #</span>
                  <p className="font-bold text-teal-700 dark:text-teal-300 text-xs mt-0.5">{selectedClient.lotNumber || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold">HIV / ART Status</span>
                  <p className="font-bold text-slate-800 dark:text-slate-200 text-xs mt-0.5">
                    {selectedClient.hivStatus || 'Neg'} {selectedClient.hivStatus === 'Positive' ? `(ART: ${selectedClient.onArt || 'Yes'})` : ''}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Next Resupply Due</span>
                  <p className="font-bold text-teal-700 dark:text-teal-300 text-xs mt-0.5">{selectedClient.nextVisitDate}</p>
                </div>
              </div>

              {/* Visits Timeline */}
              <div>
                <h4 className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px] mb-2.5 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-teal-600" />
                  <span>Administration & Resupply History</span>
                </h4>

                {clientVisits.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-slate-400">
                    <p>No past administration visits logged yet.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {clientVisits.map((visit, i) => (
                      <div key={visit.id || i} className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 rounded font-bold text-[10px] font-mono">
                              {new Date(visit.visitDate).toLocaleDateString('en-GB')}
                            </span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {visit.methodGiven} {visit.quantityDispensed > 0 ? `• ${visit.quantityDispensed} ${visit.unit}` : ''}
                            </span>
                            {visit.larcAction === 'Removal (RV)' && (
                              <span className="px-1.5 py-0.2 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 rounded font-bold text-[10px]">
                                RV (Removed)
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-500 font-mono">
                            By {visit.recordedBy}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600 dark:text-slate-400 font-mono pt-1">
                          <div>Action: <strong className="text-slate-900 dark:text-slate-100">{visit.visitType.replace('_', ' ').toUpperCase()}</strong></div>
                          <div>BP: <strong className="text-slate-900 dark:text-slate-100">{visit.bpSystolic ? `${visit.bpSystolic}/${visit.bpDiastolic} mmHg` : 'N/A'}</strong></div>
                          <div>Lot #: <strong className="text-slate-900 dark:text-slate-100">{visit.lotNumber || 'N/A'}</strong></div>
                          <div>Next Return: <strong className="text-teal-600 dark:text-teal-400">{visit.nextVisitDate}</strong></div>
                        </div>

                        {visit.discontinuationReason && (
                          <p className="text-[10px] text-rose-600 dark:text-rose-400 font-mono pt-0.5">
                            ⚠️ Discontinuation Reason: <strong>{visit.discontinuationReason}</strong>
                          </p>
                        )}

                        {visit.notes && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 italic pt-1 border-t border-slate-100 dark:border-slate-800">
                            &quot;{visit.notes}&quot;
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 flex justify-end">
              <button
                onClick={() => setShowHistoryModal(false)}
                className="px-4 py-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Client Vitals Trends (Weight, Blood Pressure & Body Temperature) */}
      <FpVitalsTrendModal
        client={trendClient}
        visits={trendClient ? fpVisits.filter(v => v.fpClientId === trendClient.id || v.patientId === trendClient.patientId) : []}
        isOpen={showTrendModal}
        onClose={() => {
          setShowTrendModal(false);
          setTrendClient(null);
        }}
      />

      {/* FP Client Health Passport Print Modal */}
      <FpClientPrintModal
        isOpen={fpPrintClient !== null}
        onClose={() => setFpPrintClient(null)}
        client={fpPrintClient}
        visits={fpVisits}
        clinicSettings={clinicSettings}
        currency={currency}
      />
    </div>
  );
}
