import React, { useEffect, useMemo, useState } from 'react';
import {
  ClinicSettings,
  FamilyPlanningClient,
  FamilyPlanningVisit,
  FpClientCategory,
  FpMethodCategory,
  InventoryItem,
  Patient
} from '../types';
import {
  FileSpreadsheet,
  History,
  Phone,
  Printer,
  Search,
  Stethoscope,
  TrendingUp,
  X
} from 'lucide-react';
import FpVitalsTrendModal from './FpVitalsTrendModal';
import FpClientEnrollmentPage from './FpClientEnrollmentPage';
import FpReportsView from './FpReportsView';
import FpClientPrintModal from './FpClientPrintModal';
import { findFamilyPlanningInventoryItem } from '../utils/fpInventory';
import { displayStaffName } from '../utils/displayStaffName';

interface FamilyPlanningManagerProps {
  fpClients: FamilyPlanningClient[];
  fpVisits: FamilyPlanningVisit[];
  isLoadingData?: boolean;
  patients: Patient[];
  clinicSettings?: ClinicSettings;
  recordedByName?: string;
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
    defaultQty: 2,
    defaultIntervalWeeks: 26,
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
  {
    id: 'iud_copper_t',
    name: 'Copper T380A Intrauterine Device (10-12 Year Non-Hormonal)',
    shortName: 'Copper-T IUD',
    category: 'IUD',
    defaultUnit: 'IUD insertion set',
    defaultQty: 1,
    defaultIntervalWeeks: 520,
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
    defaultIntervalWeeks: 260,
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
    defaultIntervalWeeks: 312,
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
    defaultIntervalWeeks: 312,
    isLarc: true,
    supportsRemoval: true,
    requiresLotNumber: true,
    desc: 'Hormone-releasing intrauterine system providing up to 6–8 years of pregnancy prevention.'
  },
  {
    id: 'implant_implanon',
    name: 'Implanon NXT Subdermal Implant (1-Rod / 3-Year Etonogestrel)',
    shortName: 'Implanon (3 Yrs)',
    category: 'Implant',
    defaultUnit: 'single rod sterile set',
    defaultQty: 1,
    defaultIntervalWeeks: 156,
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
    defaultIntervalWeeks: 156,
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
    defaultIntervalWeeks: 260,
    isLarc: true,
    supportsRemoval: true,
    requiresLotNumber: true,
    desc: 'Two-rod subdermal implant containing levonorgestrel, effective for 5 years.'
  },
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
  const nameLower = `${item.name} ${item.genericName || ''}`.toLowerCase();
  const match = FP_METHODS_CATALOG.find(
    cat =>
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

  let inferredCategory: FpMethodCategory = 'Oral Contraceptive';
  const dosage = (item.dosageForm || '').toLowerCase();
  const route = (item.route || '').toLowerCase();
  let isLarc = false;
  let supportsRemoval = false;
  let defaultIntervalWeeks = 12;

  if (
    dosage.includes('inject') ||
    route.includes('im') ||
    route.includes('sc') ||
    nameLower.includes('dmpa') ||
    nameLower.includes('depo')
  ) {
    inferredCategory = 'Injectable';
    defaultIntervalWeeks = 13;
  } else if (nameLower.includes('implant') || dosage.includes('implant')) {
    inferredCategory = 'Implant';
    isLarc = true;
    supportsRemoval = true;
    defaultIntervalWeeks = 156;
  } else if (
    nameLower.includes('iud') ||
    nameLower.includes('intrauterine') ||
    dosage.includes('device')
  ) {
    inferredCategory = 'IUD';
    isLarc = true;
    supportsRemoval = true;
    defaultIntervalWeeks = 260;
  } else if (nameLower.includes('condom') || dosage.includes('barrier')) {
    inferredCategory = 'Barrier';
    defaultIntervalWeeks = 4;
  } else if (
    nameLower.includes('emergency') ||
    nameLower.includes('postinor') ||
    nameLower.includes('levonorgestrel 1.5')
  ) {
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

function getDefaultMethodTariff(methodName: string, isRemoval = false): number {
  if (isRemoval) return 2500;
  const m = methodName.toLowerCase();
  if (m.includes('implant') || m.includes('jadelle') || m.includes('implanon') || m.includes('levoplant')) {
    return 3000;
  }
  if (m.includes('iud') || m.includes('copper') || m.includes('mirena') || m.includes('liletta') || m.includes('avibela')) {
    return 2500;
  }
  if (m.includes('depo') || m.includes('sayana') || m.includes('inject') || m.includes('dmpa')) {
    return 1200;
  }
  if (m.includes('pill') || m.includes('microgynon') || m.includes('oral') || m.includes('microlut')) {
    return 800;
  }
  if (m.includes('emergency') || m.includes('postinor')) {
    return 600;
  }
  if (m.includes('condom')) {
    return 300;
  }
  return 1000;
}

function getFpUrgency(client: FamilyPlanningClient, todayStr: string) {
  const isRemoved =
    client.larcAction === 'Removal (RV)' ||
    client.status === 'discontinued' ||
    client.clientCategory === 'Removal' ||
    (client.currentMethod || '').toLowerCase().includes('removed') ||
    (client.quantityRemainingOrExpiryDate || '').toLowerCase().includes('removed');

  if (isRemoved) {
    return {
      status: 'removed' as const,
      label: 'Discontinued / RV',
      textClass: 'text-[#4a5072] dark:text-[#b4bad6] font-semibold',
      daysDiff: 9999,
      isOverdue: false,
      isDueSoon: false,
      isPending: false,
      isRemoved: true
    };
  }

  const next = client.nextVisitDate;
  if (!next || next === 'Pending Visit' || next === 'As needed' || !client.lastVisitDate) {
    return {
      status: 'pending' as const,
      label: 'First visit due',
      textClass: 'text-[#5b3fd0] dark:text-[#c4b5fd] font-bold',
      daysDiff: 0,
      isOverdue: false,
      isDueSoon: false,
      isPending: true,
      isRemoved: false
    };
  }

  const today = new Date(`${todayStr}T00:00:00`);
  const appt = new Date(`${next.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(appt.getTime())) {
    return {
      status: 'scheduled' as const,
      label: 'Scheduled',
      textClass: 'text-[#1a1d33] dark:text-[#e8eaf6] font-semibold',
      daysDiff: 30,
      isOverdue: false,
      isDueSoon: false,
      isPending: false,
      isRemoved: false
    };
  }

  const daysDiff = Math.round((appt.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (daysDiff < 0) {
    const overdue = Math.abs(daysDiff);
    return {
      status: 'overdue' as const,
      label: `Overdue · ${overdue} ${overdue === 1 ? 'day' : 'days'}`,
      textClass: 'text-[#be123c] dark:text-[#fb7185] font-bold',
      daysDiff,
      isOverdue: true,
      isDueSoon: false,
      isPending: false,
      isRemoved: false
    };
  }
  if (daysDiff === 0) {
    return {
      status: 'due_today' as const,
      label: 'Due today',
      textClass: 'text-[#a15c00] dark:text-[#fbbf24] font-bold',
      daysDiff: 0,
      isOverdue: false,
      isDueSoon: true,
      isPending: false,
      isRemoved: false
    };
  }
  if (daysDiff <= 7) {
    return {
      status: 'due_soon' as const,
      label: `Due in ${daysDiff} ${daysDiff === 1 ? 'day' : 'days'}`,
      textClass: 'text-[#a15c00] dark:text-[#fbbf24] font-bold',
      daysDiff,
      isOverdue: false,
      isDueSoon: true,
      isPending: false,
      isRemoved: false
    };
  }
  return {
    status: 'on_track' as const,
    label: 'On track',
    textClass: 'text-emerald-700 dark:text-emerald-300 font-semibold',
    daysDiff,
    isOverdue: false,
    isDueSoon: false,
    isPending: false,
    isRemoved: false
  };
}

type SubTabType = 'all' | 'due' | 'injectable' | 'larc' | 'pills' | 'rv_removals' | 'history';
type FpVisitType =
  | 'routine_refill'
  | 're_injection'
  | 'insertion'
  | 'removal'
  | 'switch_method'
  | 'counseling_initiation'
  | 'checkup_side_effects';

export default function FamilyPlanningManager({
  fpClients,
  fpVisits,
  isLoadingData = false,
  patients,
  clinicSettings,
  recordedByName = 'Not recorded',
  onAddFpClient,
  onUpdateFpClient,
  onAddFpVisit,
  inventory = [],
  currency = 'MWK'
}: FamilyPlanningManagerProps) {
  const [viewMode, setViewMode] = useState<'register' | 'enroll' | 'reports'>('register');
  const [subTab, setSubTab] = useState<SubTabType>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [flashMessage, setFlashMessage] = useState('');

  // Inline Quick Log FP Encounter & Billing Bar State
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [quickClientId, setQuickClientId] = useState('');
  const [quickVisitType, setQuickVisitType] = useState<FpVisitType>('re_injection');
  const [quickMethodId, setQuickMethodId] = useState('dmpa_sc_pi');
  const [quickQty, setQuickQty] = useState('1');
  const [quickNextDate, setQuickNextDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 91);
    return d.toISOString().slice(0, 10);
  });
  const [quickConsultFee, setQuickConsultFee] = useState('0');
  const [quickProcFee, setQuickProcFee] = useState('1200');
  const [quickPaymentMethod, setQuickPaymentMethod] = useState('Cash');
  const [quickPaymentStatus, setQuickPaymentStatus] = useState<'paid' | 'pending' | 'exempted' | 'insurance'>('paid');

  // Modals (Full Clinical Encounter, Vitals Trends, Dossier History, Passport Card Print)
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showTrendModal, setShowTrendModal] = useState(false);
  const [trendClient, setTrendClient] = useState<FamilyPlanningClient | null>(null);
  const [selectedClient, setSelectedClient] = useState<FamilyPlanningClient | null>(null);
  const [fpPrintClient, setFpPrintClient] = useState<FamilyPlanningClient | null>(null);

  // Full Encounter Modal Form State
  const [visitClientId, setVisitClientId] = useState('');
  const [visitClientCategory, setVisitClientCategory] = useState<FpClientCategory>('Revisit');
  const [visitType, setVisitType] = useState<FpVisitType>('re_injection');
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
  const [visitPostRemovalPlan, setVisitPostRemovalPlan] = useState('Counseling & Barrier / Trying to Conceive');
  const [visitAccompanied, setVisitAccompanied] = useState(false);
  const [visitIsEarlyPostpartum, setVisitIsEarlyPostpartum] = useState(false);
  const [visitNextDate, setVisitNextDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 91);
    return d.toISOString().slice(0, 10);
  });
  const [visitFee, setVisitFee] = useState('1200');
  const [visitPaymentStatus, setVisitPaymentStatus] = useState<'paid' | 'pending' | 'exempted' | 'insurance'>('paid');
  const [visitPaymentMethod, setVisitPaymentMethod] = useState('Cash');
  const [visitNotes, setVisitNotes] = useState('');

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const in7Days = useMemo(() => new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 10), []);
  const in30Days = useMemo(() => new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10), []);

  const contraInventory = useMemo(
    () => inventory.filter(item => item.category === 'Contraceptive'),
    [inventory]
  );

  const availableFpMethods: FpMethodDefinition[] = useMemo(() => {
    if (contraInventory.length > 0) {
      return contraInventory.map(mapInventoryToFpMethod);
    }
    return FP_METHODS_CATALOG;
  }, [contraInventory]);

  const selectedQuickMethod = useMemo(
    () => availableFpMethods.find(m => m.id === quickMethodId) || availableFpMethods[0] || FP_METHODS_CATALOG[0],
    [quickMethodId, availableFpMethods]
  );

  const selectedVisitMethod = useMemo(
    () => availableFpMethods.find(m => m.id === visitMethodId) || availableFpMethods[0] || FP_METHODS_CATALOG[0],
    [visitMethodId, availableFpMethods]
  );

  useEffect(() => {
    if (fpClients.length > 0 && !fpClients.some(c => c.id === quickClientId)) {
      setQuickClientId(fpClients[0].id);
    }
  }, [fpClients, quickClientId]);

  useEffect(() => {
    if (availableFpMethods.length > 0) {
      if (!availableFpMethods.some(m => m.id === quickMethodId)) {
        setQuickMethodId(availableFpMethods[0].id);
      }
      if (!availableFpMethods.some(m => m.id === visitMethodId)) {
        setVisitMethodId(availableFpMethods[0].id);
      }
    }
  }, [availableFpMethods, quickMethodId, visitMethodId]);

  const quickClient = useMemo(
    () => fpClients.find(c => c.id === quickClientId) || fpClients[0] || null,
    [fpClients, quickClientId]
  );

  const matchClientMethodDef = (client: FamilyPlanningClient): FpMethodDefinition => {
    const stockItem = findFamilyPlanningInventoryItem(client.currentMethod || '', contraInventory);
    const stockMethod = stockItem && availableFpMethods.find(method => method.id === stockItem.id);
    if (stockMethod) return stockMethod;

    return (
      availableFpMethods.find(
        m =>
          m.id === client.currentMethod ||
          m.name.toLowerCase() === (client.currentMethod || '').toLowerCase() ||
          (client.currentMethod || '').toLowerCase().includes(m.shortName.toLowerCase()) ||
          m.name.toLowerCase().includes((client.currentMethod || '').toLowerCase())
      ) ||
      FP_METHODS_CATALOG.find(
        m =>
          m.name.toLowerCase() === (client.currentMethod || '').toLowerCase() ||
          (client.currentMethod || '').toLowerCase().includes(m.shortName.toLowerCase())
      ) ||
      availableFpMethods[0] ||
      FP_METHODS_CATALOG[0]
    );
  };

  // Urgency map across cohort
  const clientUrgencyMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getFpUrgency>>();
    fpClients.forEach(c => {
      map.set(c.id, getFpUrgency(c, todayStr));
    });
    return map;
  }, [fpClients, todayStr]);

  // Cohort metrics
  const activeClients = useMemo(() => fpClients.filter(c => c.status === 'active'), [fpClients]);
  const totalActive = activeClients.length;
  const injectablesCount = useMemo(() => activeClients.filter(c => c.methodCategory === 'Injectable').length, [activeClients]);
  const implantsCount = useMemo(() => activeClients.filter(c => c.methodCategory === 'Implant').length, [activeClients]);
  const iudCount = useMemo(() => activeClients.filter(c => c.methodCategory === 'IUD').length, [activeClients]);
  const pillsCount = useMemo(() => activeClients.filter(c => c.methodCategory === 'Oral Contraceptive').length, [activeClients]);
  const removalsCount = useMemo(
    () => fpVisits.filter(v => v.larcAction === 'Removal (RV)' || v.visitType === 'removal').length,
    [fpVisits]
  );

  const rvClientsCount = useMemo(
    () => fpClients.filter(c => c.larcAction === 'Removal (RV)' || c.status === 'discontinued').length,
    [fpClients]
  );

  const dueAndOverdueClients = useMemo(() => {
    return fpClients
      .filter(c => {
        const u = clientUrgencyMap.get(c.id);
        return !u?.isRemoved && (u?.isOverdue || u?.isDueSoon);
      })
      .sort((a, b) => (clientUrgencyMap.get(a.id)?.daysDiff ?? 0) - (clientUrgencyMap.get(b.id)?.daysDiff ?? 0));
  }, [fpClients, clientUrgencyMap]);

  const overdueClients = useMemo(
    () => dueAndOverdueClients.filter(c => clientUrgencyMap.get(c.id)?.isOverdue),
    [dueAndOverdueClients, clientUrgencyMap]
  );

  const dueThisWeekCount = useMemo(
    () => dueAndOverdueClients.filter(c => clientUrgencyMap.get(c.id)?.isDueSoon).length,
    [dueAndOverdueClients, clientUrgencyMap]
  );

  const oldestOverdueDays = useMemo(() => {
    return overdueClients.reduce((max, c) => {
      const diff = clientUrgencyMap.get(c.id)?.daysDiff ?? 0;
      return diff < 0 ? Math.max(max, Math.abs(diff)) : max;
    }, 0);
  }, [overdueClients, clientUrgencyMap]);

  const totalBilling = useMemo(() => {
    return fpVisits.reduce((acc, v) => {
      const amount =
        v.billingAmount ??
        v.feeCharged ??
        getDefaultMethodTariff(v.methodGiven || '', v.larcAction === 'Removal (RV)' || v.visitType === 'removal');
      return acc + amount;
    }, 0);
  }, [fpVisits]);

  // Filtered clients for cohort tabs
  const displayedClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fpClients
      .filter(client => {
        if (q) {
          const matched =
            client.patientName.toLowerCase().includes(q) ||
            client.clientNumber.toLowerCase().includes(q) ||
            (client.phone || '').toLowerCase().includes(q) ||
            (client.currentMethod || '').toLowerCase().includes(q) ||
            (client.address || '').toLowerCase().includes(q);
          if (!matched) return false;
        }

        if (subTab === 'injectable' && client.methodCategory !== 'Injectable') return false;
        if (subTab === 'larc' && client.methodCategory !== 'Implant' && client.methodCategory !== 'IUD') return false;
        if (subTab === 'pills' && client.methodCategory !== 'Oral Contraceptive') return false;
        if (subTab === 'rv_removals' && client.larcAction !== 'Removal (RV)' && client.status !== 'discontinued') {
          return false;
        }
        if (subTab === 'due') {
          const u = clientUrgencyMap.get(client.id);
          if (u?.isRemoved || (!u?.isOverdue && !u?.isDueSoon)) return false;
        }

        const hasDate =
          client.nextVisitDate && client.nextVisitDate !== 'Pending Visit' && client.nextVisitDate !== 'As needed';
        if (statusFilter === 'active' && client.status !== 'active') return false;
        if (statusFilter === 'due_week' && !(hasDate && client.nextVisitDate >= todayStr && client.nextVisitDate <= in7Days)) {
          return false;
        }
        if (statusFilter === 'due_month' && !(hasDate && client.nextVisitDate >= todayStr && client.nextVisitDate <= in30Days)) {
          return false;
        }
        if (statusFilter === 'overdue' && !(hasDate && client.nextVisitDate < todayStr)) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (subTab === 'due') {
          return (clientUrgencyMap.get(a.id)?.daysDiff ?? 0) - (clientUrgencyMap.get(b.id)?.daysDiff ?? 0);
        }
        return 0;
      });
  }, [fpClients, searchQuery, subTab, statusFilter, clientUrgencyMap, todayStr, in7Days, in30Days]);

  const clientById = useMemo(() => {
    const map = new Map<string, FamilyPlanningClient>();
    fpClients.forEach(c => {
      map.set(c.id, c);
      if (c.patientId) map.set(c.patientId, c);
    });
    return map;
  }, [fpClients]);

  const displayedVisits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fpVisits
      .filter(v => {
        if (!q) return true;
        const linked = clientById.get(v.fpClientId) || clientById.get(v.patientId);
        return (
          v.patientName.toLowerCase().includes(q) ||
          (linked?.clientNumber || '').toLowerCase().includes(q) ||
          (v.methodGiven || '').toLowerCase().includes(q) ||
          (v.visitTypeLabel || v.visitType || '').toLowerCase().includes(q) ||
          (v.lotNumber || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime());
  }, [fpVisits, searchQuery, clientById]);

  const clientVisits = useMemo(() => {
    if (!selectedClient) return [];
    return fpVisits.filter(v => v.fpClientId === selectedClient.id || v.patientId === selectedClient.patientId);
  }, [fpVisits, selectedClient]);

  const isQuickRemoval = quickVisitType === 'removal';
  const isVisitRemoval =
    visitType === 'removal' ||
    (selectedVisitMethod.supportsRemoval && visitLarcAction === 'Removal (RV)');

  const quickConsultNum = quickPaymentStatus === 'exempted' ? 0 : Math.max(0, Number(quickConsultFee) || 0);
  const quickProcNum = quickPaymentStatus === 'exempted' ? 0 : Math.max(0, Number(quickProcFee) || 0);
  const quickTotal = quickConsultNum + quickProcNum;

  // Quick-bar helpers
  const syncQuickDefaultsForClient = (client: FamilyPlanningClient) => {
    const matched = matchClientMethodDef(client);
    setQuickMethodId(matched.id);
    setQuickQty(String(matched.defaultQty));

    const isNewEncounter = !client.lastVisitDate || client.nextVisitDate === 'Pending Visit';
    let nextType: FpVisitType = 'routine_refill';
    if (client.clientCategory === 'Removal' || client.larcAction === 'Removal (RV)') {
      nextType = 'removal';
    } else if (isNewEncounter && client.clientCategory === 'New') {
      nextType = 'counseling_initiation';
    } else if (matched.category === 'Injectable') {
      nextType = 're_injection';
    } else if (matched.isLarc) {
      nextType = 'checkup_side_effects';
    }
    setQuickVisitType(nextType);

    if (nextType === 'removal') {
      setQuickQty('0');
      setQuickNextDate('As needed');
      setQuickProcFee(String(getDefaultMethodTariff(matched.name, true)));
    } else {
      const d = new Date();
      d.setDate(d.getDate() + matched.defaultIntervalWeeks * 7);
      setQuickNextDate(d.toISOString().slice(0, 10));
      setQuickProcFee(String(getDefaultMethodTariff(matched.name, false)));
    }
  };

  const openQuickLogForClient = (client?: FamilyPlanningClient | null) => {
    setFlashMessage('');
    const target = client || quickClient || fpClients[0] || null;
    if (target) {
      setQuickClientId(target.id);
      syncQuickDefaultsForClient(target);
    }
    setQuickLogOpen(true);
  };

  const handleQuickClientChange = (id: string) => {
    setQuickClientId(id);
    const target = fpClients.find(c => c.id === id);
    if (target) syncQuickDefaultsForClient(target);
  };

  const handleQuickMethodChange = (methodId: string) => {
    setQuickMethodId(methodId);
    const def = availableFpMethods.find(m => m.id === methodId) || FP_METHODS_CATALOG.find(m => m.id === methodId);
    if (!def) return;
    if (quickVisitType === 'removal') {
      setQuickQty('0');
      setQuickNextDate('As needed');
      setQuickProcFee(String(getDefaultMethodTariff(def.name, true)));
      return;
    }
    setQuickQty(String(def.defaultQty));
    const d = new Date();
    d.setDate(d.getDate() + def.defaultIntervalWeeks * 7);
    setQuickNextDate(d.toISOString().slice(0, 10));
    setQuickProcFee(String(getDefaultMethodTariff(def.name, false)));
  };

  const handleQuickVisitTypeChange = (nextType: FpVisitType) => {
    setQuickVisitType(nextType);
    if (nextType === 'removal') {
      setQuickQty('0');
      setQuickNextDate('As needed');
      setQuickProcFee(String(getDefaultMethodTariff(selectedQuickMethod.name, true)));
    } else {
      setQuickQty(String(selectedQuickMethod.defaultQty));
      const d = new Date();
      d.setDate(d.getDate() + selectedQuickMethod.defaultIntervalWeeks * 7);
      setQuickNextDate(d.toISOString().slice(0, 10));
      setQuickProcFee(String(getDefaultMethodTariff(selectedQuickMethod.name, false)));
    }
  };

  const handleSaveQuickLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickClient) return;

    const methodDef = selectedQuickMethod;
    const isRemoval = quickVisitType === 'removal';
    const qtyVal = isRemoval ? 0 : parseFloat(quickQty) || methodDef.defaultQty;
    const resolvedNext = isRemoval ? 'As needed' : quickNextDate;
    const typeLabelMap: Record<FpVisitType, string> = {
      re_injection: 'Re-injection',
      routine_refill: 'Routine refill',
      insertion: 'LARC insertion',
      removal: 'LARC removal (RV)',
      switch_method: 'Method switch',
      counseling_initiation: 'Initiation',
      checkup_side_effects: 'Clinical checkup'
    };

    const newVisit: Omit<FamilyPlanningVisit, 'id'> = {
      fpClientId: quickClient.id,
      patientId: quickClient.patientId,
      patientName: quickClient.patientName,
      visitDate: new Date().toISOString(),
      visitType: quickVisitType,
      visitTypeLabel: typeLabelMap[quickVisitType],
      clientCategory: isRemoval ? 'Removal' : quickClient.lastVisitDate ? 'Revisit' : quickClient.clientCategory || 'New',
      previousMethod: quickClient.currentMethod,
      parityCount: quickClient.parityCount,
      survivingChildren: quickClient.survivingChildren,
      maritalStatus: quickClient.maritalStatus,
      hivStatus: quickClient.hivStatus,
      onArt: quickClient.onArt,
      accompaniedByPartner: quickClient.accompaniedByPartner,
      methodGiven: methodDef.name,
      methodCategory: methodDef.category,
      larcAction: isRemoval ? 'Removal (RV)' : 'Provide / Insertion',
      lotNumber: methodDef.requiresLotNumber ? quickClient.lotNumber || 'LOT-2026-X84' : undefined,
      quantityDispensed: qtyVal,
      unit: methodDef.defaultUnit,
      backupCondomsQty: 0,
      backupCondomsType: 'None',
      isEarlyPostpartum: quickClient.isEarlyPostpartum,
      lmpDate: quickClient.lmpDate,
      weightKg: quickClient.weightKg,
      bpSystolic: quickClient.bpSystolic,
      bpDiastolic: quickClient.bpDiastolic,
      temperatureC: quickClient.temperatureC,
      pulseBpm: quickClient.pulseBpm,
      pregnancyTestDone: quickClient.pregnancyTestDone,
      pregnancyTestResult: quickClient.pregnancyTestResult || 'Not Done',
      sideEffectsReported: ['None'],
      nextVisitDate: resolvedNext,
      consultationFee: quickConsultNum,
      procedureFee: quickProcNum,
      feeCharged: quickTotal,
      billingAmount: quickTotal,
      paymentStatus: quickPaymentStatus,
      paymentMethod: quickPaymentStatus === 'exempted' ? 'Exempted' : quickPaymentMethod,
      recordedBy: recordedByName,
      notes: isRemoval
        ? `LARC Removal procedure (${methodDef.shortName}) completed safely.`
        : `${typeLabelMap[quickVisitType]} · ${methodDef.shortName} (${qtyVal} ${methodDef.defaultUnit}).`
    };

    onAddFpVisit(newVisit);

    const updatedClient: FamilyPlanningClient = {
      ...quickClient,
      currentMethod: isRemoval ? `Removed: ${methodDef.shortName}` : methodDef.name,
      methodCategory: methodDef.category,
      lastVisitDate: todayStr,
      nextVisitDate: resolvedNext,
      lotNumber: methodDef.requiresLotNumber ? quickClient.lotNumber || 'LOT-2026-X84' : quickClient.lotNumber,
      larcAction: isRemoval ? 'Removal (RV)' : 'Provide / Insertion',
      quantityRemainingOrExpiryDate: isRemoval
        ? 'Device Removed (N/A - Procedure Only)'
        : `${qtyVal} ${methodDef.defaultUnit}`,
      status: isRemoval ? 'discontinued' : quickVisitType === 'switch_method' ? 'switched_method' : 'active'
    };
    onUpdateFpClient(updatedClient);

    setQuickLogOpen(false);
    setFlashMessage(
      `Encounter logged for ${quickClient.patientName}. Billed ${currency} ${quickTotal.toLocaleString()}. Next return ${resolvedNext}.`
    );
  };

  // Open Full Clinical Encounter Modal
  const handleOpenVisitModal = (client: FamilyPlanningClient | null) => {
    const target = client || quickClient || fpClients[0] || null;
    if (!target) return;
    setSelectedClient(target);
    setVisitClientId(target.id);

    const isNewEncounter = !target.lastVisitDate || target.nextVisitDate === 'Pending Visit';
    setVisitClientCategory(isNewEncounter ? (target.clientCategory === 'New' ? 'New' : 'Revisit') : 'Revisit');

    const matched = matchClientMethodDef(target);
    setVisitMethodId(matched.id);
    setVisitLmpDate(target.lmpDate || '');
    setVisitLotNumber(target.lotNumber || 'LOT-2026-X84');
    setVisitLarcAction(target.larcAction || 'Provide / Insertion');
    setVisitAccompanied(target.accompaniedByPartner || false);
    setVisitIsEarlyPostpartum(target.isEarlyPostpartum || false);

    setVisitWeight(target.weightKg !== undefined ? String(target.weightKg) : '');
    setVisitBpSys(target.bpSystolic !== undefined ? String(target.bpSystolic) : '');
    setVisitBpDia(target.bpDiastolic !== undefined ? String(target.bpDiastolic) : '');
    setVisitTemp(target.temperatureC !== undefined ? String(target.temperatureC) : '');
    setVisitPulse(target.pulseBpm !== undefined ? String(target.pulseBpm) : '');

    let defaultType: FpVisitType = 'routine_refill';
    if (target.clientCategory === 'Removal' || target.larcAction === 'Removal (RV)') {
      defaultType = 'removal';
    } else if (isNewEncounter && target.clientCategory === 'New') {
      defaultType = 'counseling_initiation';
    } else if (matched.category === 'Injectable') {
      defaultType = 're_injection';
    } else if (matched.isLarc) {
      defaultType = 'checkup_side_effects';
    }
    setVisitType(defaultType);

    if (defaultType === 'removal') {
      setVisitLarcAction('Removal (RV)');
      setVisitQty('0');
      setVisitNextDate('As needed');
      setVisitFee(String(getDefaultMethodTariff(matched.name, true)));
    } else {
      setVisitQty(String(matched.defaultQty));
      const d = new Date();
      d.setDate(d.getDate() + matched.defaultIntervalWeeks * 7);
      setVisitNextDate(
        matched.isLarc && target.nextVisitDate && target.nextVisitDate !== 'Pending Visit'
          ? target.nextVisitDate
          : d.toISOString().slice(0, 10)
      );
      setVisitFee(String(getDefaultMethodTariff(matched.name, false)));
    }

    setVisitPregTestDone(false);
    setVisitPregTestResult('Not Done');
    setVisitBackupCondoms(false);
    setVisitBackupCondomsType('Male');
    setVisitBackupCondomsQty('20');
    setVisitDiscontinuationReason('');
    setVisitSideEffectsManagement('');
    setVisitPaymentStatus('paid');
    setVisitPaymentMethod('Cash');
    setVisitNotes('');
    setShowVisitModal(true);
  };

  const handleVisitMethodChange = (methodId: string) => {
    setVisitMethodId(methodId);
    const def = availableFpMethods.find(m => m.id === methodId) || FP_METHODS_CATALOG.find(m => m.id === methodId);
    if (!def) return;
    setVisitQty(String(def.defaultQty));
    const d = new Date();
    if (def.isSelfInjection) {
      const doses = parseInt(visitDosesSI, 10) || 2;
      d.setDate(d.getDate() + doses * 13 * 7);
    } else {
      d.setDate(d.getDate() + def.defaultIntervalWeeks * 7);
    }
    setVisitNextDate(d.toISOString().slice(0, 10));
    setVisitFee(String(getDefaultMethodTariff(def.name, visitType === 'removal')));
  };

  const handleSubmitVisit = (e: React.FormEvent) => {
    e.preventDefault();
    const client = fpClients.find(c => c.id === visitClientId) || selectedClient;
    if (!client) return;

    const methodDef = selectedVisitMethod;
    const isRemoval =
      visitType === 'removal' ||
      (methodDef.supportsRemoval && visitLarcAction === 'Removal (RV)') ||
      visitClientCategory === 'Removal';

    const parsedWeight = parseFloat(visitWeight) || undefined;
    const parsedBpSys = parseInt(visitBpSys, 10) || undefined;
    const parsedBpDia = parseInt(visitBpDia, 10) || undefined;
    const parsedTemp = parseFloat(visitTemp) || undefined;
    const parsedPulse = parseInt(visitPulse, 10) || undefined;
    const parsedFee = visitPaymentStatus === 'exempted' ? 0 : Math.max(0, Number(visitFee) || 0);
    const resolvedNext = isRemoval ? 'As needed' : visitNextDate;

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
      quantityDispensed: isRemoval ? 0 : parseFloat(visitQty) || methodDef.defaultQty,
      unit: methodDef.defaultUnit,
      dosesSuppliedSI: !isRemoval && methodDef.isSelfInjection ? parseInt(visitDosesSI, 10) : undefined,
      backupCondomsQty: !isRemoval && visitBackupCondoms ? parseInt(visitBackupCondomsQty, 10) : 0,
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
      nextVisitDate: resolvedNext,
      feeCharged: parsedFee,
      billingAmount: parsedFee,
      procedureFee: parsedFee,
      paymentStatus: visitPaymentStatus,
      paymentMethod: visitPaymentStatus === 'exempted' ? 'Exempted' : visitPaymentMethod,
      recordedBy: recordedByName,
      notes:
        visitNotes ||
        (isRemoval
          ? `LARC Removal procedure (${methodDef.shortName}) completed safely. Post-removal plan: ${
              visitPostRemovalPlan || 'None indicated'
            }.`
          : `Routine ${visitType.replace('_', ' ')} administered.`)
    };

    onAddFpVisit(newVisit);

    const updatedClient: FamilyPlanningClient = {
      ...client,
      currentMethod: isRemoval ? `Removed: ${methodDef.shortName}` : methodDef.name,
      methodCategory: methodDef.category,
      lastVisitDate: todayStr,
      nextVisitDate: resolvedNext,
      lmpDate: visitLmpDate || client.lmpDate,
      lotNumber: methodDef.requiresLotNumber ? visitLotNumber : client.lotNumber,
      larcAction: isRemoval ? 'Removal (RV)' : 'Provide / Insertion',
      quantityRemainingOrExpiryDate: isRemoval
        ? 'Device Removed (N/A - Procedure Only)'
        : `${visitQty} ${methodDef.defaultUnit}`,
      status: isRemoval ? 'discontinued' : visitType === 'switch_method' ? 'switched_method' : 'active',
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
    setQuickLogOpen(false);
    setFlashMessage(
      `Clinical encounter saved for ${client.patientName}. Billed ${currency} ${parsedFee.toLocaleString()}. Next return ${resolvedNext}.`
    );
  };

  if (isLoadingData && fpClients.length === 0 && fpVisits.length === 0) {
    return (
      <section
        className="rounded-[14px] border border-slate-200 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-800"
        role="status"
        aria-live="polite"
      >
        <p className="font-semibold text-foreground">Loading Family Planning records...</p>
        <p className="mt-1 text-sm text-muted-foreground">Client and visit entries are syncing.</p>
      </section>
    );
  }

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
          setSubTab('all');
          setSearchQuery('');
          setFlashMessage(
            `${newClient.patientName} enrolled as ${newClient.clientNumber}. Registration only: log the first encounter to dispense ${newClient.currentMethod}.`
          );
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
        clinicSettings={clinicSettings}
        onBack={() => setViewMode('register')}
      />
    );
  }

  const inputClass =
    'w-full min-h-[38px] px-2.5 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px]';
  const labelClass =
    'block text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] mb-1 uppercase';

  return (
    <div className="space-y-3 text-[#1a1d33] dark:text-[#e8eaf6]">
      {/* Flash Confirmation Banner */}
      {flashMessage && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-[10px] border border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe]/60 dark:bg-[#2a1f5c]/45 text-[#3b1fa8] dark:text-[#e8eaf6] text-xs font-semibold flex items-center justify-between gap-3"
        >
          <span>{flashMessage}</span>
          <button
            type="button"
            onClick={() => setFlashMessage('')}
            aria-label="Dismiss notification"
            className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Compact Top Module Header */}
      <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="min-w-[260px] flex-1">
          <h2 className="text-[20px] font-bold tracking-tight text-[#0b0e1f] dark:text-white leading-tight">
            Family Planning
          </h2>
          <p className="text-[13px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
            Contraceptive delivery, resupply scheduling, due-visit tracking, LARC removals and billing.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('reports')}
            className="min-h-[40px] px-3.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
            <span>MOH HMIS Reports</span>
          </button>

          <button
            type="button"
            onClick={() => openQuickLogForClient()}
            className="min-h-[40px] px-3.5 rounded-[10px] border border-[#5b3fd0] dark:border-[#c4b5fd] bg-transparent hover:bg-[#ede9fe]/60 dark:hover:bg-[#2a1f5c]/50 text-[#5b3fd0] dark:text-[#c4b5fd] text-[13px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
          >
            Log encounter and billing
          </button>

          <button
            type="button"
            onClick={() => {
              setFlashMessage('');
              setViewMode('enroll');
            }}
            className="min-h-[40px] px-4 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6d4fd6] text-white text-[13px] font-bold cursor-pointer transition-colors whitespace-nowrap"
          >
            Enroll client
          </button>
        </div>
      </section>

      {/* 4 Compact Clickable KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => setSubTab('all')}
          className="text-left bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] hover:border-[#7c5cf0] rounded-[12px] px-3.5 py-2.5 cursor-pointer transition-colors"
        >
          <div className="text-[11px] font-bold tracking-[0.04em] text-[#5b3fd0] dark:text-[#c4b5fd]">
            ACTIVE COHORT
          </div>
          <div className="text-[22px] font-bold text-[#0b0e1f] dark:text-white my-0.5 tabular-nums">
            {totalActive}
          </div>
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
            {injectablesCount} Inj · {implantsCount + iudCount} LARC · {pillsCount} Pills
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('due')}
          className={`text-left bg-white dark:bg-[#151a33] border rounded-[12px] px-3.5 py-2.5 cursor-pointer transition-colors ${
            overdueClients.length > 0
              ? 'border-[#be123c]/50 dark:border-[#fb7185]/40 hover:border-[#be123c]'
              : 'border-[#d9dcee] dark:border-[#2c3262] hover:border-[#7c5cf0]'
          }`}
        >
          <div
            className={`text-[11px] font-bold tracking-[0.04em] ${
              overdueClients.length > 0
                ? 'text-[#be123c] dark:text-[#fb7185]'
                : 'text-[#1d4ed8] dark:text-[#93c5fd]'
            }`}
          >
            DUE &amp; OVERDUE
          </div>
          <div className="text-[22px] font-bold text-[#0b0e1f] dark:text-white my-0.5 tabular-nums">
            {overdueClients.length + dueThisWeekCount}
          </div>
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
            {overdueClients.length > 0
              ? `${overdueClients.length} overdue (${oldestOverdueDays}d max) · ${dueThisWeekCount} due 7d`
              : dueThisWeekCount > 0
              ? `${dueThisWeekCount} resupply due in 7 days`
              : 'All appointments on track'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('history')}
          className="text-left bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] hover:border-[#7c5cf0] rounded-[12px] px-3.5 py-2.5 cursor-pointer transition-colors"
        >
          <div className="text-[11px] font-bold tracking-[0.04em] text-[#1d4ed8] dark:text-[#93c5fd]">
            ENCOUNTERS LOGGED
          </div>
          <div className="text-[22px] font-bold text-[#0b0e1f] dark:text-white my-0.5 tabular-nums">
            {fpVisits.length}
          </div>
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
            {removalsCount} LARC removals · {fpClients.length} registered
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('history')}
          className="text-left bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] hover:border-[#7c5cf0] rounded-[12px] px-3.5 py-2.5 cursor-pointer transition-colors"
        >
          <div className="text-[11px] font-bold tracking-[0.04em] text-[#5b3fd0] dark:text-[#c4b5fd]">
            TOTAL BILLING
          </div>
          <div className="text-[22px] font-bold text-[#0b0e1f] dark:text-white my-0.5 tabular-nums">
            {currency} {totalBilling.toLocaleString()}
          </div>
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
            Consultation and method revenue
          </div>
        </button>
      </section>

      {/* Expandable Inline Quick Log Encounter & Billing Bar */}
      {quickLogOpen && (
        <section className="bg-white dark:bg-[#151a33] border border-[#5b3fd0] dark:border-[#c4b5fd] rounded-[12px] px-4 py-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h3 className="text-sm font-bold text-[#0b0e1f] dark:text-white">
              Log encounter and billing
            </h3>
            <button
              type="button"
              onClick={() => handleOpenVisitModal(quickClient)}
              disabled={fpClients.length === 0}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer disabled:opacity-50"
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>Full clinical screening, BP, weight &amp; LARC removal</span>
            </button>
          </div>

          {fpClients.length === 0 ? (
            <div className="mt-3 flex items-center justify-between gap-3 text-xs text-[#4a5072] dark:text-[#b4bad6]">
              <span>No enrolled FP clients yet. Enroll a client first before logging an encounter.</span>
              <button
                type="button"
                onClick={() => setQuickLogOpen(false)}
                className="min-h-[36px] px-3 rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSaveQuickLog} className="mt-2.5 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
                <div className="lg:col-span-3 min-w-0">
                  <label className="block text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    CLIENT
                  </label>
                  <select
                    value={quickClient?.id || ''}
                    onChange={e => handleQuickClientChange(e.target.value)}
                    className="w-full min-h-[38px] px-2.5 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] font-medium"
                  >
                    {fpClients.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.patientName} · {c.clientNumber}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-2 min-w-0">
                  <label className="block text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    ENCOUNTER TYPE
                  </label>
                  <select
                    value={quickVisitType}
                    onChange={e => handleQuickVisitTypeChange(e.target.value as FpVisitType)}
                    className="w-full min-h-[38px] px-2.5 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] font-medium"
                  >
                    <option value="re_injection">Re-injection (DMPA)</option>
                    <option value="routine_refill">Routine Refill</option>
                    <option value="insertion">LARC Insertion</option>
                    <option value="removal">LARC Removal (RV)</option>
                    <option value="switch_method">Switch Method</option>
                    <option value="counseling_initiation">Initiation</option>
                    <option value="checkup_side_effects">Clinical Checkup</option>
                  </select>
                </div>

                <div className="lg:col-span-3 min-w-0">
                  <label className="block text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    METHOD PROVIDED
                  </label>
                  <select
                    value={quickMethodId}
                    onChange={e => handleQuickMethodChange(e.target.value)}
                    className="w-full min-h-[38px] px-2.5 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] font-medium"
                  >
                    {(isQuickRemoval && availableFpMethods.some(m => m.supportsRemoval)
                      ? availableFpMethods.filter(m => m.supportsRemoval)
                      : availableFpMethods
                    ).map(m => (
                      <option key={m.id} value={m.id}>
                        {m.shortName} ({m.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-1 min-w-0">
                  <label className="block text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    QTY
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={isQuickRemoval}
                    value={isQuickRemoval ? '0' : quickQty}
                    onChange={e => setQuickQty(e.target.value)}
                    className="w-full min-h-[38px] px-2 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] tabular-nums disabled:opacity-50"
                  />
                </div>

                <div className="lg:col-span-2 min-w-0">
                  <label className="block text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    PROCEDURE / FEE ({currency})
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min="0"
                      aria-label="Consultation fee"
                      placeholder="Consult"
                      title="Consultation fee"
                      value={quickConsultFee}
                      disabled={quickPaymentStatus === 'exempted'}
                      onChange={e => setQuickConsultFee(e.target.value)}
                      className="w-1/2 min-h-[38px] px-2 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] tabular-nums disabled:opacity-50"
                    />
                    <input
                      type="number"
                      min="0"
                      aria-label="Method or procedure fee"
                      placeholder="Method"
                      title="Method / procedure fee"
                      value={quickProcFee}
                      disabled={quickPaymentStatus === 'exempted'}
                      onChange={e => setQuickProcFee(e.target.value)}
                      className="w-1/2 min-h-[38px] px-2 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] tabular-nums disabled:opacity-50"
                    />
                  </div>
                </div>

                <div className="lg:col-span-1 min-w-0">
                  <label className="block text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    PAYMENT
                  </label>
                  <select
                    value={quickPaymentStatus}
                    onChange={e => setQuickPaymentStatus(e.target.value as any)}
                    className="w-full min-h-[38px] px-2 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-xs font-medium"
                  >
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="exempted">Exempt</option>
                    <option value="insurance">Claim</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                <div className="text-[13px] text-[#4a5072] dark:text-[#b4bad6] tabular-nums flex items-center gap-2.5 flex-wrap">
                  <span>
                    Total{' '}
                    <strong className="text-[#0b0e1f] dark:text-white">
                      {currency} {quickTotal.toLocaleString()}
                    </strong>
                    {' · '}
                    {isQuickRemoval ? (
                      <span>Removal only (no pharmacy deduction)</span>
                    ) : (
                      <span>
                        {quickQty || selectedQuickMethod.defaultQty} {selectedQuickMethod.defaultUnit}
                      </span>
                    )}
                    {' · '}
                    next return
                  </span>
                  {!isQuickRemoval && (
                    <input
                      type="date"
                      aria-label="Next appointment date"
                      value={quickNextDate}
                      onChange={e => setQuickNextDate(e.target.value)}
                      className="min-h-[30px] px-2 rounded-md bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-xs font-mono text-[#0b0e1f] dark:text-white"
                    />
                  )}
                  {isQuickRemoval && <strong className="text-[#0b0e1f] dark:text-white">As needed</strong>}
                  {quickPaymentStatus !== 'exempted' && (
                    <select
                      aria-label="Payment method"
                      value={quickPaymentMethod}
                      onChange={e => setQuickPaymentMethod(e.target.value)}
                      className="min-h-[30px] px-2 rounded-md bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-xs text-[#1a1d33] dark:text-[#e8eaf6]"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Airtel Money">Airtel Money</option>
                      <option value="Mpamba">Mpamba</option>
                      <option value="Insurance">Insurance</option>
                    </select>
                  )}
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setQuickLogOpen(false)}
                    className="min-h-[38px] px-3.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[38px] px-4 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6d4fd6] text-white text-[13px] font-bold cursor-pointer"
                  >
                    Log encounter
                  </button>
                </div>
              </div>
            </form>
          )}
        </section>
      )}

      {/* Unified Sub-Tabs, Filter, Search & Data Table Panel */}
      <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] overflow-hidden">
        <div className="px-3.5 py-2 border-b border-[#d9dcee] dark:border-[#2c3262] bg-[#f0f2fa] dark:bg-[#1b2141] flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 flex-wrap">
            {[
              { key: 'all' as const, label: 'All Clients', count: fpClients.length },
              { key: 'due' as const, label: 'Due & Overdue', count: dueAndOverdueClients.length },
              { key: 'injectable' as const, label: 'Injectables', count: injectablesCount },
              { key: 'larc' as const, label: 'LARC', count: implantsCount + iudCount },
              { key: 'pills' as const, label: 'Oral Pills', count: pillsCount },
              { key: 'rv_removals' as const, label: 'Removals (RV)', count: rvClientsCount },
              { key: 'history' as const, label: 'Visits & Billing History', count: 0 }
            ].map(tabItem => {
              const active = subTab === tabItem.key;
              return (
                <button
                  key={tabItem.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSubTab(tabItem.key)}
                  className={`min-h-[34px] px-2.5 rounded-[8px] text-[12px] font-semibold cursor-pointer transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                    active
                      ? 'bg-[#7c5cf0] text-white'
                      : 'text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-white/70 dark:hover:bg-[#151a33]'
                  }`}
                >
                  <span>{tabItem.label}</span>
                  {tabItem.count > 0 && (
                    <span
                      className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                        active
                          ? 'bg-white/25 text-white'
                          : tabItem.key === 'due' && overdueClients.length > 0
                          ? 'bg-[#be123c]/15 text-[#be123c] dark:text-[#fb7185]'
                          : 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                      }`}
                    >
                      {tabItem.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="ml-auto flex items-center gap-2 w-full sm:w-auto flex-wrap sm:flex-nowrap">
            {subTab !== 'history' && (
              <select
                aria-label="Filter client status"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="min-h-[36px] px-2.5 rounded-[8px] bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[12px] font-medium"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Enrolled</option>
                <option value="due_week">Due 7 Days</option>
                <option value="due_month">Due 30 Days</option>
                <option value="overdue">Overdue Only</option>
              </select>
            )}

            <div className="relative flex-1 sm:w-[230px]">
              <Search className="w-3.5 h-3.5 text-[#4a5072] dark:text-[#b4bad6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="Search Family Planning clients"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search name, FP no., method"
                className="w-full min-h-[36px] pl-8 pr-3 rounded-[8px] bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px]"
              />
            </div>
          </div>
        </div>

        {/* Client Cohort Table */}
        {subTab !== 'history' && (
          <div className="overflow-x-auto">
            {displayedClients.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-2">
                <p className="text-sm font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">
                  {subTab === 'due'
                    ? 'All resupply appointments are on track — no clients overdue or due this week.'
                    : 'No Family Planning clients match your filter.'}
                </p>
                {subTab === 'all' && fpClients.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setViewMode('enroll')}
                    className="min-h-[38px] px-4 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6d4fd6] text-white text-xs font-bold cursor-pointer"
                  >
                    Enroll first FP client
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full min-w-[940px] text-left border-collapse text-[13px] tabular-nums">
                <thead>
                  <tr className="text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] border-b border-[#d9dcee] dark:border-[#2c3262]">
                    <th className="py-2 px-3.5">FP NO.</th>
                    <th className="py-2 px-3">CLIENT</th>
                    <th className="py-2 px-3">METHOD &amp; VITALS</th>
                    <th className="py-2 px-3">REPRODUCTIVE / HIV</th>
                    <th className="py-2 px-3">LAST VISIT</th>
                    <th className="py-2 px-3">NEXT RETURN</th>
                    <th className="py-2 px-3.5 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9dcee] dark:divide-[#2c3262]">
                  {displayedClients.map(client => {
                    const urgency = clientUrgencyMap.get(client.id);
                    const phoneValid = client.phone && client.phone !== 'N/A';

                    return (
                      <tr
                        key={client.id}
                        className="hover:bg-[#f0f2fa]/50 dark:hover:bg-[#1b2141]/55 transition-colors"
                      >
                        <td className="py-2.5 px-3.5 font-mono text-xs text-[#4a5072] dark:text-[#b4bad6] whitespace-nowrap">
                          {client.clientNumber}
                        </td>

                        <td className="py-2.5 px-3">
                          <div className="font-bold text-[#0b0e1f] dark:text-white">
                            {client.patientName}
                          </div>
                          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] flex items-center gap-1.5 flex-wrap">
                            <span>
                              {client.gender} · {client.age} yrs · {client.clientCategory || 'New'}
                            </span>
                            {phoneValid && (
                              <>
                                <span aria-hidden="true">·</span>
                                <a
                                  href={`tel:${client.phone}`}
                                  className="inline-flex items-center gap-1 text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline"
                                  title={`Call ${client.phone}`}
                                >
                                  {urgency?.isOverdue && <Phone className="w-3 h-3" />}
                                  <span>{client.phone}</span>
                                </a>
                              </>
                            )}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 max-w-[260px]">
                          <div className="font-medium text-[#1a1d33] dark:text-[#e8eaf6] truncate" title={client.currentMethod}>
                            {client.currentMethod}
                          </div>
                          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
                            {[
                              client.methodCategory,
                              client.lotNumber ? `Lot ${client.lotNumber}` : null,
                              client.weightKg ? `${client.weightKg} kg` : null,
                              client.bpSystolic ? `BP ${client.bpSystolic}/${client.bpDiastolic}` : null
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="font-medium text-[#1a1d33] dark:text-[#e8eaf6]">
                            {client.parity || 'Para 0+0'} · Alive {client.survivingChildren ?? 0}
                          </div>
                          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
                            HIV: {client.hivStatus || 'Negative'}
                            {client.hivStatus === 'Positive' ? ` (ART: ${client.onArt || 'Yes'})` : ''}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="text-[#4a5072] dark:text-[#b4bad6]">
                            {client.lastVisitDate ? client.lastVisitDate.slice(0, 10) : '—'}
                          </div>
                          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] truncate max-w-[160px]">
                            {client.quantityRemainingOrExpiryDate || 'Supply active'}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className={urgency?.textClass || 'font-bold text-[#5b3fd0] dark:text-[#c4b5fd]'}>
                            {urgency?.label || 'Scheduled'}
                          </div>
                          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
                            {urgency?.isRemoved
                              ? 'Device removed'
                              : urgency?.isPending
                              ? 'Not dispensed yet'
                              : client.nextVisitDate}
                          </div>
                        </td>

                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setTrendClient(client);
                                setShowTrendModal(true);
                              }}
                              title="Examine Weight & BP Trends"
                              className="min-h-[34px] px-2.5 rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <TrendingUp className="w-3.5 h-3.5" />
                              <span>Trends</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setSelectedClient(client);
                                setShowHistoryModal(true);
                              }}
                              title="View Client FP Dossier & History"
                              className="min-h-[34px] px-2.5 rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <History className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => setFpPrintClient(client)}
                              title="Print FP Health Passport Card"
                              className="min-h-[34px] px-2.5 rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Card</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openQuickLogForClient(client)}
                              className="min-h-[34px] px-3 rounded-[8px] border border-[#5b3fd0] dark:border-[#c4b5fd] text-[#5b3fd0] dark:text-[#c4b5fd] hover:bg-[#ede9fe]/60 dark:hover:bg-[#2a1f5c]/50 text-[13px] font-semibold cursor-pointer transition-colors"
                            >
                              Encounter
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Visits & Billing History Table */}
        {subTab === 'history' && (
          <div className="overflow-x-auto">
            {displayedVisits.length === 0 ? (
              <div className="py-10 px-4 text-center text-sm text-[#4a5072] dark:text-[#b4bad6]">
                No Family Planning encounter or billing records match your query.
              </div>
            ) : (
              <div>
                <table className="w-full min-w-[880px] text-left border-collapse text-[13px] tabular-nums">
                  <thead>
                    <tr className="text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] border-b border-[#d9dcee] dark:border-[#2c3262]">
                      <th className="py-2 px-3.5">DATE</th>
                      <th className="py-2 px-3">FP NO.</th>
                      <th className="py-2 px-3">CLIENT</th>
                      <th className="py-2 px-3">TYPE / METHOD</th>
                      <th className="py-2 px-3 text-right">QTY</th>
                      <th className="py-2 px-3">VITALS / LOT</th>
                      <th className="py-2 px-3">NEXT RETURN</th>
                      <th className="py-2 px-3.5 text-right">TOTAL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d9dcee] dark:divide-[#2c3262]">
                    {displayedVisits.map(visit => {
                      const linked = clientById.get(visit.fpClientId) || clientById.get(visit.patientId);
                      const isRemoval = visit.larcAction === 'Removal (RV)' || visit.visitType === 'removal';
                      const total =
                        visit.billingAmount ??
                        visit.feeCharged ??
                        getDefaultMethodTariff(visit.methodGiven || '', isRemoval);

                      return (
                        <tr
                          key={visit.id}
                          className="hover:bg-[#f0f2fa]/50 dark:hover:bg-[#1b2141]/55 transition-colors"
                        >
                          <td className="py-2.5 px-3.5 text-[#4a5072] dark:text-[#b4bad6] whitespace-nowrap">
                            {visit.visitDate.slice(0, 10)}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs text-[#4a5072] dark:text-[#b4bad6] whitespace-nowrap">
                            {linked?.clientNumber || visit.id}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-[#0b0e1f] dark:text-white">
                            {visit.patientName}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="text-[#1a1d33] dark:text-[#e8eaf6] font-medium">
                              {visit.visitTypeLabel || visit.visitType.replace('_', ' ')}
                              {isRemoval ? ' · RV' : ''}
                            </div>
                            <div
                              className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] truncate max-w-[230px]"
                              title={visit.methodGiven}
                            >
                              {visit.methodGiven}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right text-[#1a1d33] dark:text-[#e8eaf6] whitespace-nowrap">
                            {isRemoval ? '0 (RV)' : `${visit.quantityDispensed} ${visit.unit || ''}`}
                          </td>
                          <td className="py-2.5 px-3 text-[#4a5072] dark:text-[#b4bad6] whitespace-nowrap">
                            {[
                              visit.bpSystolic ? `BP ${visit.bpSystolic}/${visit.bpDiastolic}` : null,
                              visit.weightKg ? `${visit.weightKg}kg` : null,
                              visit.lotNumber ? `Lot ${visit.lotNumber}` : null
                            ]
                              .filter(Boolean)
                              .join(' · ') || '—'}
                          </td>
                          <td className="py-2.5 px-3 text-[#4a5072] dark:text-[#b4bad6] whitespace-nowrap">
                            {visit.nextVisitDate}
                          </td>
                          <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                            <div className="font-bold text-[#0b0e1f] dark:text-white">
                              {total.toLocaleString()}
                            </div>
                            <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                              {visit.paymentStatus === 'paid'
                                ? 'Paid'
                                : visit.paymentStatus === 'exempted'
                                ? 'Exempted'
                                : visit.paymentStatus === 'insurance'
                                ? 'Insurance'
                                : 'Pending'}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div className="flex items-center justify-end gap-4 px-4 py-2.5 border-t-2 border-[#b9bfdc] dark:border-[#3a4180] font-bold text-[13px] tabular-nums">
                  <span className="text-[#4a5072] dark:text-[#b4bad6]">Total billing</span>
                  <span className="text-[#0b0e1f] dark:text-white">
                    {currency} {totalBilling.toLocaleString()}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* MODAL: Full Clinical FP Administration / Refill / Removal Encounter */}
      {showVisitModal && selectedClient && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden text-[#1a1d33] dark:text-[#e8eaf6]">
            {/* Modal Header */}
            <div className="px-4 py-3 bg-[#f0f2fa] dark:bg-[#1b2141] border-b border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-between gap-3 shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#5b3fd0] dark:border-[#c4b5fd] rounded-[6px] px-2 py-0.5">
                    Clinical Encounter
                  </span>
                  <h3 className="font-bold text-sm text-[#0b0e1f] dark:text-white">
                    {selectedClient.patientName} · {selectedClient.clientNumber}
                  </h3>
                </div>
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5 font-mono tabular-nums">
                  {selectedClient.age} yrs · {selectedClient.parity || 'Para 0+0'} · Current: {selectedClient.currentMethod}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTrendClient(selectedClient);
                    setShowTrendModal(true);
                  }}
                  className="min-h-[34px] px-2.5 rounded-[8px] border border-[#5b3fd0] dark:border-[#c4b5fd] text-[#5b3fd0] dark:text-[#c4b5fd] hover:bg-[#ede9fe]/60 dark:hover:bg-[#2a1f5c]/40 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Examine trends</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowVisitModal(false)}
                  aria-label="Close modal"
                  className="p-1.5 text-[#4a5072] dark:text-[#b4bad6] hover:text-[#0b0e1f] dark:hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmitVisit} className="flex flex-col flex-1 min-h-0">
              <div className="p-3.5 overflow-y-auto flex-1 text-xs">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                  {/* LEFT COLUMN: Section A + Section C Billing */}
                  <div className="lg:col-span-6 space-y-2.5">
                    {/* Section A: Encounter & Contraceptive Method */}
                    <div className="p-3 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-[20px] h-[20px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-[11px] font-bold flex items-center justify-center">
                            A
                          </span>
                          <h4 className="text-[13px] font-bold text-[#0b0e1f] dark:text-white">
                            Encounter details &amp; contraceptive method
                          </h4>
                        </div>
                        {isVisitRemoval && (
                          <span className="text-[10px] font-bold text-[#be123c] dark:text-[#fb7185] border border-[#be123c]/50 dark:border-[#fb7185]/40 rounded-[6px] px-2 py-0.5 font-mono">
                            RV · Removal only
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className={labelClass}>Encounter Type *</label>
                          <select
                            value={visitType}
                            onChange={e => {
                              const val = e.target.value as FpVisitType;
                              setVisitType(val);
                              if (val === 'removal') {
                                setVisitLarcAction('Removal (RV)');
                                setVisitQty('0');
                                setVisitNextDate('As needed');
                                setVisitFee(String(getDefaultMethodTariff(selectedVisitMethod.name, true)));
                              } else {
                                setVisitLarcAction('Provide / Insertion');
                                setVisitQty(String(selectedVisitMethod.defaultQty));
                                setVisitFee(String(getDefaultMethodTariff(selectedVisitMethod.name, false)));
                              }
                            }}
                            className={inputClass}
                          >
                            <option value="re_injection">Routine Re-Injection (DMPA)</option>
                            <option value="routine_refill">Routine Refill (Pills / Condoms)</option>
                            <option value="insertion">New Insertion (Implant / IUD)</option>
                            <option value="removal">LARC Removal Procedure (RV)</option>
                            <option value="switch_method">Switch Contraceptive Method</option>
                            <option value="counseling_initiation">Initiation &amp; Counseling</option>
                            <option value="checkup_side_effects">Clinical Review / Side Effects Check</option>
                          </select>
                        </div>

                        <div>
                          <label className={labelClass}>
                            {isVisitRemoval ? 'LARC Device Removed *' : 'Contraceptive Method *'}
                          </label>
                          <select
                            value={visitMethodId}
                            onChange={e => handleVisitMethodChange(e.target.value)}
                            className={inputClass}
                          >
                            {isVisitRemoval ? (
                              availableFpMethods.filter(m => m.supportsRemoval).length > 0 ? (
                                availableFpMethods
                                  .filter(m => m.supportsRemoval)
                                  .map(m => (
                                    <option key={m.id} value={m.id}>
                                      [{m.category}] {m.name}
                                    </option>
                                  ))
                              ) : (
                                <option value={visitMethodId}>{selectedVisitMethod.name}</option>
                              )
                            ) : (
                              availableFpMethods.map(m => {
                                const invItem = contraInventory.find(i => i.id === m.id);
                                const stock = invItem ? invItem.dispensaryStock + invItem.bulkStock : 0;
                                return (
                                  <option key={m.id} value={m.id}>
                                    [{m.category}] {m.name}
                                    {invItem ? ` · Stock: ${stock} ${m.defaultUnit}` : ''}
                                  </option>
                                );
                              })
                            )}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {selectedVisitMethod.supportsRemoval && (
                          <div>
                            <label className={labelClass}>Procedure Action</label>
                            <select
                              value={visitLarcAction}
                              onChange={e => setVisitLarcAction(e.target.value as any)}
                              disabled={visitType === 'removal'}
                              className={inputClass}
                            >
                              {visitType !== 'removal' && <option value="Provide / Insertion">Provide / Insertion</option>}
                              <option value="Removal (RV)">Removal (RV) Procedure</option>
                            </select>
                          </div>
                        )}

                        {(selectedVisitMethod.requiresLotNumber || isVisitRemoval) && (
                          <div>
                            <label className={labelClass}>
                              {isVisitRemoval ? 'Lot Number' : 'Batch / Lot Number *'}
                            </label>
                            <input
                              type="text"
                              required={!isVisitRemoval}
                              value={visitLotNumber}
                              onChange={e => setVisitLotNumber(e.target.value)}
                              placeholder={isVisitRemoval ? 'e.g. LOT-2023' : 'LOT-2026-X84'}
                              className={`${inputClass} font-mono font-bold`}
                            />
                          </div>
                        )}

                        {!isVisitRemoval && selectedVisitMethod.isSelfInjection && (
                          <div>
                            <label className={labelClass}>Self-Injection Doses</label>
                            <input
                              type="number"
                              min="1"
                              max="4"
                              value={visitDosesSI}
                              onChange={e => {
                                setVisitDosesSI(e.target.value);
                                const doses = parseInt(e.target.value, 10) || 2;
                                setVisitQty(String(doses));
                                const d = new Date();
                                d.setDate(d.getDate() + doses * 13 * 7);
                                setVisitNextDate(d.toISOString().slice(0, 10));
                              }}
                              className={`${inputClass} font-mono font-bold tabular-nums`}
                            />
                          </div>
                        )}

                        {!isVisitRemoval && (
                          <div>
                            <label className={labelClass}>Qty ({selectedVisitMethod.defaultUnit})</label>
                            <input
                              type="number"
                              value={visitQty}
                              onChange={e => setVisitQty(e.target.value)}
                              className={`${inputClass} font-mono tabular-nums`}
                            />
                          </div>
                        )}

                        <div>
                          <label className={labelClass}>
                            {isVisitRemoval ? 'Follow-up Date' : 'Next Appointment *'}
                          </label>
                          <input
                            type="date"
                            required={!isVisitRemoval}
                            value={visitNextDate === 'As needed' ? '' : visitNextDate}
                            onChange={e => setVisitNextDate(e.target.value)}
                            className={`${inputClass} font-mono tabular-nums`}
                          />
                        </div>
                      </div>

                      {!isVisitRemoval && (
                        <div className="flex items-center gap-2.5 flex-wrap pt-1.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-medium">
                            <input
                              type="checkbox"
                              checked={visitBackupCondoms}
                              onChange={e => setVisitBackupCondoms(e.target.checked)}
                              className="rounded accent-[#7c5cf0]"
                            />
                            <span>Backup condoms</span>
                          </label>
                          {visitBackupCondoms && (
                            <div className="flex items-center gap-1.5">
                              <select
                                value={visitBackupCondomsType}
                                onChange={e => setVisitBackupCondomsType(e.target.value as 'Male' | 'Female')}
                                className="min-h-[30px] px-2 rounded-[6px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-xs"
                              >
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                              </select>
                              <input
                                type="number"
                                min="1"
                                value={visitBackupCondomsQty}
                                onChange={e => setVisitBackupCondomsQty(e.target.value)}
                                className="w-16 min-h-[30px] px-2 rounded-[6px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-xs font-mono tabular-nums"
                              />
                            </div>
                          )}

                          <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-medium">
                            <input
                              type="checkbox"
                              checked={visitIsEarlyPostpartum}
                              onChange={e => setVisitIsEarlyPostpartum(e.target.checked)}
                              className="rounded accent-[#7c5cf0]"
                            />
                            <span>Early postpartum (≤ 6w)</span>
                          </label>

                          <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-medium">
                            <input
                              type="checkbox"
                              checked={visitAccompanied}
                              onChange={e => setVisitAccompanied(e.target.checked)}
                              className="rounded accent-[#7c5cf0]"
                            />
                            <span>Partner accompanied</span>
                          </label>
                        </div>
                      )}

                      {isVisitRemoval && (
                        <div className="pt-1.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                          <label className={labelClass}>Post-Removal Contraceptive Plan</label>
                          <select
                            value={visitPostRemovalPlan}
                            onChange={e => setVisitPostRemovalPlan(e.target.value)}
                            className={inputClass}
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

                    {/* Section C: Billing */}
                    <div className="p-3 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="w-[20px] h-[20px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-[11px] font-bold flex items-center justify-center">
                          C
                        </span>
                        <h4 className="text-[13px] font-bold text-[#0b0e1f] dark:text-white">
                          Billing &amp; payment
                        </h4>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className={labelClass}>Service Fee ({currency})</label>
                          <input
                            type="number"
                            min="0"
                            disabled={visitPaymentStatus === 'exempted'}
                            value={visitFee}
                            onChange={e => setVisitFee(e.target.value)}
                            className={`${inputClass} font-mono tabular-nums disabled:opacity-50`}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Payment Status</label>
                          <select
                            value={visitPaymentStatus}
                            onChange={e => setVisitPaymentStatus(e.target.value as any)}
                            className={inputClass}
                          >
                            <option value="paid">Paid</option>
                            <option value="pending">Pending</option>
                            <option value="exempted">Exempted</option>
                            <option value="insurance">Insurance Claim</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelClass}>Payment Method</label>
                          <select
                            value={visitPaymentMethod}
                            disabled={visitPaymentStatus === 'exempted'}
                            onChange={e => setVisitPaymentMethod(e.target.value)}
                            className={`${inputClass} disabled:opacity-50`}
                          >
                            <option value="Cash">Cash</option>
                            <option value="Airtel Money">Airtel Money</option>
                            <option value="Mpamba">Mpamba</option>
                            <option value="Insurance">Insurance</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT COLUMN: Section B Clinical Vitals, Screening & Notes */}
                  <div className="lg:col-span-6 p-3 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-[20px] h-[20px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-[11px] font-bold flex items-center justify-center">
                        B
                      </span>
                      <h4 className="text-[13px] font-bold text-[#0b0e1f] dark:text-white">
                        Clinical vitals &amp; medical screening
                      </h4>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className={labelClass}>BP Systolic</label>
                        <input
                          type="number"
                          placeholder="120"
                          value={visitBpSys}
                          onChange={e => setVisitBpSys(e.target.value)}
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>BP Diastolic</label>
                        <input
                          type="number"
                          placeholder="80"
                          value={visitBpDia}
                          onChange={e => setVisitBpDia(e.target.value)}
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Weight (kg)</label>
                        <input
                          type="number"
                          step="0.1"
                          placeholder="58.0"
                          value={visitWeight}
                          onChange={e => setVisitWeight(e.target.value)}
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Temp (°C)</label>
                        <input
                          type="number"
                          step="0.1"
                          placeholder="36.6"
                          value={visitTemp}
                          onChange={e => setVisitTemp(e.target.value)}
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Pulse (bpm)</label>
                        <input
                          type="number"
                          placeholder="72"
                          value={visitPulse}
                          onChange={e => setVisitPulse(e.target.value)}
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>LMP Date</label>
                        <input
                          type="date"
                          value={visitLmpDate}
                          onChange={e => setVisitLmpDate(e.target.value)}
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                    </div>

                    {(parseInt(visitBpSys, 10) >= 140 || parseInt(visitBpDia, 10) >= 90) && (
                      <div className="p-2 rounded-[8px] border border-[#be123c]/50 dark:border-[#fb7185]/40 bg-[#be123c]/5 dark:bg-[#fb7185]/10 text-[#be123c] dark:text-[#fb7185] text-[11px] font-medium">
                        Elevated BP Alert ({visitBpSys}/{visitBpDia} mmHg): Combined Oral Contraceptives (COC) and DMPA carry MEC Category 3/4 caution. Consider POP or Copper IUD.
                      </div>
                    )}

                    <div className="flex items-center gap-3 flex-wrap">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-medium">
                        <input
                          type="checkbox"
                          checked={visitPregTestDone}
                          onChange={e => setVisitPregTestDone(e.target.checked)}
                          className="rounded accent-[#7c5cf0]"
                        />
                        <span>Urine hCG pregnancy test performed</span>
                      </label>
                      {visitPregTestDone && (
                        <select
                          value={visitPregTestResult}
                          onChange={e => setVisitPregTestResult(e.target.value as any)}
                          className="min-h-[30px] px-2.5 rounded-[6px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-xs font-semibold"
                        >
                          <option value="Negative">Negative (Non-Pregnant)</option>
                          <option value="Positive">Positive (Pregnant)</option>
                          <option value="Not Done">Not Done</option>
                        </select>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className={labelClass}>
                          {isVisitRemoval ? 'Removal Reason' : 'Discontinuation / Switch'}
                        </label>
                        <select
                          value={visitDiscontinuationReason}
                          onChange={e => setVisitDiscontinuationReason(e.target.value)}
                          className={inputClass}
                        >
                          <option value="">{isVisitRemoval ? 'Select removal reason' : 'None / Continuing method'}</option>
                          {DISCONTINUATION_REASONS.map(r => (
                            <option key={r.code} value={r.label}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className={labelClass}>Side Effects Management</label>
                        <select
                          value={visitSideEffectsManagement}
                          onChange={e => setVisitSideEffectsManagement(e.target.value)}
                          className={inputClass}
                        >
                          <option value="">No side effects managed</option>
                          {SIDE_EFFECTS_MANAGEMENT.map(s => (
                            <option key={s.code} value={s.label}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>Encounter Clinical Notes</label>
                      <textarea
                        rows={2}
                        value={visitNotes}
                        onChange={e => setVisitNotes(e.target.value)}
                        placeholder="Record counseling, side-effect advice, procedure tolerance, or follow-up guidance..."
                        className="w-full px-2.5 py-1.5 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-xs resize-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Pinned Action Footer */}
              <div className="px-4 py-2.5 bg-[#f0f2fa] dark:bg-[#1b2141] border-t border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowVisitModal(false)}
                  className="min-h-[36px] px-3.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[36px] px-4 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-bold cursor-pointer"
                >
                  {isVisitRemoval ? 'Save removal procedure' : 'Save encounter & invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Client Family Planning Dossier & Visit Timeline */}
      {showHistoryModal && selectedClient && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden text-[#1a1d33] dark:text-[#e8eaf6]">
            <div className="px-4 py-3 bg-[#f0f2fa] dark:bg-[#1b2141] border-b border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm text-[#0b0e1f] dark:text-white">
                  {selectedClient.patientName} · Family Planning Card
                </h3>
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums mt-0.5">
                  FP No: {selectedClient.clientNumber} · {selectedClient.parity || 'Para 0+0'} · Enrolled{' '}
                  {selectedClient.enrolledDate}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setTrendClient(selectedClient);
                    setShowTrendModal(true);
                  }}
                  className="min-h-[34px] px-2.5 rounded-[8px] border border-[#5b3fd0] dark:border-[#c4b5fd] text-[#5b3fd0] dark:text-[#c4b5fd] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Trends</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFpPrintClient(selectedClient)}
                  className="min-h-[34px] px-2.5 rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowHistoryModal(false)}
                  aria-label="Close modal"
                  className="p-1.5 text-[#4a5072] dark:text-[#b4bad6] hover:text-[#0b0e1f] dark:hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-[10px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] tabular-nums">
                <div>
                  <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] uppercase font-bold">
                    Current Method
                  </span>
                  <p className="font-bold text-[#0b0e1f] dark:text-white mt-0.5">{selectedClient.currentMethod}</p>
                </div>
                <div>
                  <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] uppercase font-bold">
                    Batch / Lot #
                  </span>
                  <p className="font-bold font-mono text-[#5b3fd0] dark:text-[#c4b5fd] mt-0.5">
                    {selectedClient.lotNumber || 'N/A'}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] uppercase font-bold">
                    HIV / ART Status
                  </span>
                  <p className="font-bold text-[#0b0e1f] dark:text-white mt-0.5">
                    {selectedClient.hivStatus || 'Negative'}
                    {selectedClient.hivStatus === 'Positive' ? ` (ART: ${selectedClient.onArt || 'Yes'})` : ''}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] uppercase font-bold">
                    Next Return Due
                  </span>
                  <p className="font-bold font-mono text-[#5b3fd0] dark:text-[#c4b5fd] mt-0.5">
                    {selectedClient.nextVisitDate}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#0b0e1f] dark:text-white text-[12px] uppercase tracking-wider mb-2">
                  Administration &amp; Resupply History
                </h4>
                {clientVisits.length === 0 ? (
                  <div className="p-8 text-center rounded-[10px] border border-dashed border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6]">
                    No past administration encounters logged yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {clientVisits.map((visit, i) => (
                      <div
                        key={visit.id || i}
                        className="p-3 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-1 tabular-nums"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="font-bold text-[#0b0e1f] dark:text-white">
                            <span className="font-mono text-[#5b3fd0] dark:text-[#c4b5fd] mr-2">
                              {visit.visitDate.slice(0, 10)}
                            </span>
                            {visit.methodGiven}
                            {visit.quantityDispensed > 0 ? ` · ${visit.quantityDispensed} ${visit.unit}` : ''}
                            {visit.larcAction === 'Removal (RV)' ? ' · RV (Removed)' : ''}
                          </div>
                          <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                            By {displayStaffName(visit.recordedBy)}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-mono flex items-center gap-3 flex-wrap">
                          <span>Action: {visit.visitType.replace('_', ' ')}</span>
                          <span>BP: {visit.bpSystolic ? `${visit.bpSystolic}/${visit.bpDiastolic} mmHg` : 'N/A'}</span>
                          <span>Lot: {visit.lotNumber || 'N/A'}</span>
                          <span>Next: {visit.nextVisitDate}</span>
                        </div>
                        {visit.discontinuationReason && (
                          <div className="text-[11px] text-[#be123c] dark:text-[#fb7185] font-semibold">
                            Discontinuation reason: {visit.discontinuationReason}
                          </div>
                        )}
                        {visit.notes && (
                          <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] pt-1 border-t border-[#d9dcee] dark:border-[#2c3262]">
                            {visit.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-4 py-2.5 bg-[#f0f2fa] dark:bg-[#1b2141] border-t border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setShowHistoryModal(false);
                  handleOpenVisitModal(selectedClient);
                }}
                className="min-h-[36px] px-3.5 rounded-[8px] border border-[#5b3fd0] dark:border-[#c4b5fd] text-[#5b3fd0] dark:text-[#c4b5fd] text-xs font-semibold cursor-pointer"
              >
                Log clinical encounter
              </button>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="min-h-[36px] px-4 rounded-[8px] bg-[#7c5cf0] hover:bg-[#6d4fd6] text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Client Vitals Trends */}
      <FpVitalsTrendModal
        client={trendClient}
        visits={
          trendClient
            ? fpVisits.filter(v => v.fpClientId === trendClient.id || v.patientId === trendClient.patientId)
            : []
        }
        isOpen={showTrendModal}
        onClose={() => {
          setShowTrendModal(false);
          setTrendClient(null);
        }}
        onRecordNewVisit={c => {
          setShowTrendModal(false);
          handleOpenVisitModal(c);
        }}
      />

      {/* MODAL: FP Client Health Passport Card Print */}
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
