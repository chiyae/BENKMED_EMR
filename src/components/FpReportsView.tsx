import React, { useState, useMemo } from 'react';
import { FamilyPlanningClient, FamilyPlanningVisit, Patient, ClinicSettings } from '../types';
import {
  FileSpreadsheet,
  Calendar,
  Printer,
  Download,
  Filter,
  Users,
  Activity,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Search,
  PieChart as PieIcon,
  BarChart3,
  Sparkles,
  ShieldCheck,
  FileText,
  Layers,
  ArrowUpRight,
  UserCheck,
  ArrowLeft,
  RefreshCw,
  Syringe,
  Pill,
  HeartHandshake,
  UserX,
  Stethoscope,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  HelpCircle,
  Clock,
  Info
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  PieChart,
  Pie,
  Cell
} from 'recharts';

interface FpReportsViewProps {
  fpClients: FamilyPlanningClient[];
  fpVisits: FamilyPlanningVisit[];
  patients?: Patient[];
  clinicSettings?: ClinicSettings;
  onBack?: () => void;
}

export type FpReportPeriod = 'all' | 'today' | 'this_week' | 'this_month' | 'last_month' | 'ytd' | 'custom';
export type FpReportTab = 'all_summary' | 'method_by_category' | 'new_clients_demographics' | 'discontinuations' | 'side_effects';

// Standard FP Age Brackets for MOH & HMIS
export const FP_AGE_BRACKETS = [
  { id: '10_14', label: '10–14 Yrs (Early Adolescent)', short: '10–14 yrs', min: 10, max: 14.99 },
  { id: '15_19', label: '15–19 Yrs (Adolescent)', short: '15–19 yrs', min: 15, max: 19.99 },
  { id: '20_24', label: '20–24 Yrs (Youth)', short: '20–24 yrs', min: 20, max: 24.99 },
  { id: '25_49', label: '25–49 Yrs (Adult Women)', short: '25–49 yrs', min: 25, max: 49.99 },
  { id: '50_plus', label: '50+ Yrs (Perimenopausal)', short: '50+ yrs', min: 50, max: 150 }
] as const;

export const getFpAgeBracketId = (age: number): string => {
  if (age <= 14) return '10_14';
  if (age <= 19) return '15_19';
  if (age <= 24) return '20_24';
  if (age <= 49) return '25_49';
  return '50_plus';
};

// Parity Brackets
export const FP_PARITY_BRACKETS = [
  { id: 'para_0', label: 'Para 0 (Nulliparous)', short: 'Para 0', min: 0, max: 0 },
  { id: 'para_1_2', label: 'Para 1–2 (Low Parity)', short: 'Para 1–2', min: 1, max: 2 },
  { id: 'para_3_4', label: 'Para 3–4 (Moderate Parity)', short: 'Para 3–4', min: 3, max: 4 },
  { id: 'para_5_plus', label: 'Para 5+ (Grand Multiparous)', short: 'Para 5+', min: 5, max: 99 }
] as const;

export const getFpParityBracketId = (parityCount: number = 0): string => {
  if (parityCount === 0) return 'para_0';
  if (parityCount <= 2) return 'para_1_2';
  if (parityCount <= 4) return 'para_3_4';
  return 'para_5_plus';
};

// Standard Contraceptive Methods Aggregation Groups
export const STANDARD_FP_METHOD_GROUPS = [
  { id: 'dmpa_sc_si', name: 'Sayana Press (DMPA-SC SI / Self-Injection)', category: 'Injectable', color: '#8b5cf6' },
  { id: 'dmpa_sc_pi', name: 'Sayana Press (DMPA-SC PI / Provider Administered)', category: 'Injectable', color: '#a855f7' },
  { id: 'dmpa_im', name: 'Depo-Provera (DMPA-IM 150mg)', category: 'Injectable', color: '#7c3aed' },
  { id: 'implant_implanon', name: 'Implanon NXT (1-Rod / 3-Year)', category: 'Implant', color: '#3b82f6' },
  { id: 'implant_jadelle', name: 'Jadelle (2-Rods / 5-Year)', category: 'Implant', color: '#2563eb' },
  { id: 'implant_levoplant', name: 'Levoplant (2-Rods / 3-Year)', category: 'Implant', color: '#1d4ed8' },
  { id: 'iud_copper_t', name: 'Copper T380A IUD (10-Year)', category: 'IUD', color: '#0284c7' },
  { id: 'iud_hormonal', name: 'Hormonal IUS (Mirena / Liletta / Avibela)', category: 'IUD', color: '#0369a1' },
  { id: 'pills_coc', name: 'Combined Oral Pills (COC / Microgynon)', category: 'Oral Contraceptive', color: '#10b981' },
  { id: 'pills_pop', name: 'Progestin-Only Pills (POP / Microlut)', category: 'Oral Contraceptive', color: '#059669' },
  { id: 'condoms_male', name: 'Male Condoms (Dual Protection)', category: 'Condoms', color: '#f59e0b' },
  { id: 'condoms_female', name: 'Female Condoms (FC2)', category: 'Condoms', color: '#d97706' },
  { id: 'emergency_ec', name: 'Emergency Contraceptive Pills (EC / LNG)', category: 'Emergency', color: '#f43f5e' },
  { id: 'permanent_btl', name: 'Bilateral Tubal Ligation / Vasectomy', category: 'Permanent', color: '#64748b' },
  { id: 'other_nfp', name: 'Natural Family Planning / LAM / Other', category: 'Other', color: '#94a3b8' }
];

export const normalizeMethodToGroup = (methodName: string = ''): string => {
  const m = methodName.toLowerCase();
  if (m.includes('self-injection') || m.includes('sc si') || m.includes('dmpa-sc si')) return 'dmpa_sc_si';
  if (m.includes('sayana') || m.includes('sc pi') || m.includes('dmpa-sc pi') || m.includes('subcutaneous')) return 'dmpa_sc_pi';
  if (m.includes('depo') || m.includes('dmpa-im') || m.includes('intramuscular')) return 'dmpa_im';
  if (m.includes('implanon')) return 'implant_implanon';
  if (m.includes('jadelle')) return 'implant_jadelle';
  if (m.includes('levoplant')) return 'implant_levoplant';
  if (m.includes('copper') || m.includes('t380a')) return 'iud_copper_t';
  if (m.includes('ius') || m.includes('mirena') || m.includes('liletta') || m.includes('avibela') || (m.includes('hormonal') && m.includes('iud'))) return 'iud_hormonal';
  if (m.includes('combined') || m.includes('coc') || m.includes('microgynon')) return 'pills_coc';
  if (m.includes('progestin') || m.includes('pop') || m.includes('microlut')) return 'pills_pop';
  if (m.includes('female condom')) return 'condoms_female';
  if (m.includes('condom') || m.includes('male condom')) return 'condoms_male';
  if (m.includes('emergency') || m.includes('postinor') || m.includes('ec')) return 'emergency_ec';
  if (m.includes('tubal') || m.includes('btl') || m.includes('vasectomy') || m.includes('sterilization')) return 'permanent_btl';
  return 'other_nfp';
};

// Standard Discontinuation Reasons for MOH HMIS
export const STANDARD_DISCONTINUATION_REASONS = [
  { id: 'wants_pregnancy', label: 'Wants Pregnancy / Desires Child (WB)', keywords: ['wants', 'desires child', 'pregnancy desired', 'conceive'] },
  { id: 'side_effects_bleeding', label: 'Side Effects: Irregular / Heavy Bleeding', keywords: ['bleeding', 'spotting', 'hemorrhage', 'menorrhagia'] },
  { id: 'side_effects_other', label: 'Side Effects: Weight / Headache / Pain / Other', keywords: ['weight', 'headache', 'dizziness', 'nausea', 'pain', 'side effect', 'acne', 'mood'] },
  { id: 'infrequent_sex', label: 'Infrequent Sex / Partner Away', keywords: ['infrequent', 'away', 'husband away', 'separated', 'abstain'] },
  { id: 'partner_opposition', label: 'Partner / Spousal Opposition', keywords: ['partner', 'husband', 'spouse', 'opposition', 'family objection'] },
  { id: 'method_failure', label: 'Method Failure / Accidental Pregnancy', keywords: ['failure', 'pregnant on method', 'accidental'] },
  { id: 'expired_duration', label: 'LARC Duration Expired (Routine Removal)', keywords: ['expired', 'duration', 'completed 3 years', 'completed 5 years', 'completed 10 years', 'routine'] },
  { id: 'switched_method', label: 'Switched to Alternative Contraceptive Method', keywords: ['switch', 'switched', 'change method'] },
  { id: 'other_reason', label: 'Relocated / Medical Condition / Other', keywords: ['relocate', 'medical', 'other', 'unknown', 'hypertension'] }
];

export const normalizeDiscontinuationReason = (reason: string = ''): string => {
  const r = reason.toLowerCase();
  for (const item of STANDARD_DISCONTINUATION_REASONS) {
    if (item.keywords.some(kw => r.includes(kw))) {
      return item.id;
    }
  }
  return 'other_reason';
};

export default function FpReportsView({
  fpClients,
  fpVisits,
  patients = [],
  clinicSettings,
  onBack
}: FpReportsViewProps) {
  const [activeTab, setActiveTab] = useState<FpReportTab>('all_summary');
  const [period, setPeriod] = useState<FpReportPeriod>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Collapsible state for the 4 HMIS Report sections
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
    sec1: false,
    sec2: false,
    sec3: false,
    sec4: false
  });

  const toggleSection = (secKey: 'sec1' | 'sec2' | 'sec3' | 'sec4') => {
    setCollapsedSections(prev => ({ ...prev, [secKey]: !prev[secKey] }));
  };

  const allCollapsed = collapsedSections.sec1 && collapsedSections.sec2 && collapsedSections.sec3 && collapsedSections.sec4;

  const toggleCollapseAll = () => {
    if (allCollapsed) {
      setCollapsedSections({ sec1: false, sec2: false, sec3: false, sec4: false });
    } else {
      setCollapsedSections({ sec1: true, sec2: true, sec3: true, sec4: true });
    }
  };

  // Determine Date Range
  const dateRange = useMemo(() => {
    const now = new Date();
    let start: Date;
    let end: Date = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    switch (period) {
      case 'today':
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        break;
      case 'this_week': {
        const day = now.getDay();
        const diff = now.getDate() - day + (day === 0 ? -6 : 1);
        start = new Date(now.setDate(diff));
        start.setHours(0, 0, 0, 0);
        break;
      }
      case 'this_month':
        start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
        break;
      case 'last_month':
        start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0);
        end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        break;
      case 'ytd':
        start = new Date(now.getFullYear(), 0, 1, 0, 0, 0);
        break;
      case 'custom':
        start = customStartDate ? new Date(`${customStartDate}T00:00:00`) : new Date(2020, 0, 1);
        end = customEndDate ? new Date(`${customEndDate}T23:59:59`) : new Date();
        break;
      case 'all':
      default:
        start = new Date(2020, 0, 1);
        end = new Date(2035, 11, 31);
        break;
    }
    return { start, end };
  }, [period, customStartDate, customEndDate]);

  // Filter Visits within period
  const filteredVisits = useMemo(() => {
    return fpVisits.filter(v => {
      if (!v.visitDate) return true;
      const vDate = new Date(v.visitDate);
      if (isNaN(vDate.getTime())) return true;
      return vDate >= dateRange.start && vDate <= dateRange.end;
    });
  }, [fpVisits, dateRange]);

  // Filter Clients within period (based on enrolledDate or lastVisitDate)
  const filteredClients = useMemo(() => {
    return fpClients.filter(c => {
      if (period === 'all') return true;
      const eDate = c.enrolledDate ? new Date(c.enrolledDate) : null;
      const lDate = c.lastVisitDate ? new Date(c.lastVisitDate) : null;
      
      const enrolledInRange = eDate && !isNaN(eDate.getTime()) && eDate >= dateRange.start && eDate <= dateRange.end;
      const visitedInRange = lDate && !isNaN(lDate.getTime()) && lDate >= dateRange.start && lDate <= dateRange.end;
      
      return enrolledInRange || visitedInRange;
    });
  }, [fpClients, period, dateRange]);

  // -------------------------------------------------------------
  // 1. TOTAL CLIENTS BY METHOD BY CATEGORY (New, Revisit, Restart, Changing Method)
  // -------------------------------------------------------------
  const methodCategoryMatrix = useMemo(() => {
    // We aggregate over all client enrollments and visit records in period
    const matrix: Record<string, { newClients: number; revisits: number; restarts: number; changingMethod: number; total: number }> = {};
    
    STANDARD_FP_METHOD_GROUPS.forEach(g => {
      matrix[g.id] = { newClients: 0, revisits: 0, restarts: 0, changingMethod: 0, total: 0 };
    });

    // 1. Process client enrollments
    filteredClients.forEach(client => {
      const gId = normalizeMethodToGroup(client.currentMethod);
      if (!matrix[gId]) matrix[gId] = { newClients: 0, revisits: 0, restarts: 0, changingMethod: 0, total: 0 };

      const cat = (client.clientCategory || '').toLowerCase();
      if (cat.includes('new')) {
        matrix[gId].newClients += 1;
      } else if (cat.includes('restart')) {
        matrix[gId].restarts += 1;
      } else if (cat.includes('chang') || cat.includes('switch')) {
        matrix[gId].changingMethod += 1;
      } else {
        matrix[gId].revisits += 1;
      }
      matrix[gId].total += 1;
    });

    // 2. Process additional visits (revisits, re-injections, switches) not already counted as primary client
    // For visits that represent follow-ups in the period
    filteredVisits.forEach(v => {
      const gId = normalizeMethodToGroup(v.methodGiven || '');
      if (!matrix[gId]) matrix[gId] = { newClients: 0, revisits: 0, restarts: 0, changingMethod: 0, total: 0 };

      const vCat = (v.clientCategory || '').toLowerCase();
      const vType = (v.visitType || '').toLowerCase();

      // Only count visits if we are looking at total deliveries / encounters
      if (vType === 're_injection' || vType === 'routine_refill') {
        matrix[gId].revisits += 1;
        matrix[gId].total += 1;
      } else if (vType === 'switch_method' || vCat.includes('chang')) {
        matrix[gId].changingMethod += 1;
        matrix[gId].total += 1;
      }
    });

    // Compute totals
    let grandNew = 0;
    let grandRevisit = 0;
    let grandRestart = 0;
    let grandChanging = 0;
    let grandTotal = 0;

    STANDARD_FP_METHOD_GROUPS.forEach(g => {
      const row = matrix[g.id];
      grandNew += row.newClients;
      grandRevisit += row.revisits;
      grandRestart += row.restarts;
      grandChanging += row.changingMethod;
      grandTotal += row.total;
    });

    return {
      matrix,
      grandNew,
      grandRevisit,
      grandRestart,
      grandChanging,
      grandTotal
    };
  }, [filteredClients, filteredVisits]);

  // -------------------------------------------------------------
  // 2. NEW CLIENTS BREAKDOWN BY AGE, PARITY & METHOD
  // -------------------------------------------------------------
  const newClientsAnalysis = useMemo(() => {
    const newClients = filteredClients.filter(c => (c.clientCategory || '').toLowerCase().includes('new'));

    // By Age Bracket
    const ageMap: Record<string, number> = {
      '10_14': 0,
      '15_19': 0,
      '20_24': 0,
      '25_49': 0,
      '50_plus': 0
    };

    // By Parity Bracket
    const parityMap: Record<string, number> = {
      'para_0': 0,
      'para_1_2': 0,
      'para_3_4': 0,
      'para_5_plus': 0
    };

    // By Method
    const methodMap: Record<string, number> = {};
    STANDARD_FP_METHOD_GROUPS.forEach(g => { methodMap[g.id] = 0; });

    // Cross-tab: Method vs Age Bracket
    const methodByAgeMatrix: Record<string, Record<string, number>> = {};
    // Cross-tab: Method vs Parity Bracket
    const methodByParityMatrix: Record<string, Record<string, number>> = {};

    STANDARD_FP_METHOD_GROUPS.forEach(g => {
      methodByAgeMatrix[g.id] = { '10_14': 0, '15_19': 0, '20_24': 0, '25_49': 0, '50_plus': 0, total: 0 };
      methodByParityMatrix[g.id] = { 'para_0': 0, 'para_1_2': 0, 'para_3_4': 0, 'para_5_plus': 0, total: 0 };
    });

    newClients.forEach(client => {
      const ageId = getFpAgeBracketId(client.age);
      ageMap[ageId] = (ageMap[ageId] || 0) + 1;

      const parityId = getFpParityBracketId(client.parityCount ?? 0);
      parityMap[parityId] = (parityMap[parityId] || 0) + 1;

      const methodId = normalizeMethodToGroup(client.currentMethod);
      methodMap[methodId] = (methodMap[methodId] || 0) + 1;

      if (methodByAgeMatrix[methodId]) {
        methodByAgeMatrix[methodId][ageId] = (methodByAgeMatrix[methodId][ageId] || 0) + 1;
        methodByAgeMatrix[methodId].total = (methodByAgeMatrix[methodId].total || 0) + 1;
      }
      if (methodByParityMatrix[methodId]) {
        methodByParityMatrix[methodId][parityId] = (methodByParityMatrix[methodId][parityId] || 0) + 1;
        methodByParityMatrix[methodId].total = (methodByParityMatrix[methodId].total || 0) + 1;
      }
    });

    return {
      totalNew: newClients.length,
      newClientsList: newClients,
      ageMap,
      parityMap,
      methodMap,
      methodByAgeMatrix,
      methodByParityMatrix
    };
  }, [filteredClients]);

  // -------------------------------------------------------------
  // 3. DISCONTINUATIONS BY METHOD AND REASON
  // -------------------------------------------------------------
  const discontinuationsAnalysis = useMemo(() => {
    // Look at discontinued clients and removal visits
    const discClients = fpClients.filter(c => c.status === 'discontinued' || c.discontinuationReason);
    const removalVisits = fpVisits.filter(v => v.visitType === 'removal' || v.discontinuationReason || (v.larcAction && v.larcAction.includes('Removal')));

    // Matrix of Method vs Reason
    const matrix: Record<string, Record<string, number>> = {};
    STANDARD_FP_METHOD_GROUPS.forEach(g => {
      matrix[g.id] = { total: 0 };
      STANDARD_DISCONTINUATION_REASONS.forEach(r => {
        matrix[g.id][r.id] = 0;
      });
    });

    // Reason aggregate totals
    const reasonTotals: Record<string, number> = {};
    STANDARD_DISCONTINUATION_REASONS.forEach(r => { reasonTotals[r.id] = 0; });

    let grandTotalDisc = 0;

    const recordedIds = new Set<string>();

    discClients.forEach(c => {
      recordedIds.add(c.id);
      const mId = normalizeMethodToGroup(c.currentMethod);
      const rId = normalizeDiscontinuationReason(c.discontinuationReason || '');

      if (!matrix[mId]) {
        matrix[mId] = { total: 0 };
        STANDARD_DISCONTINUATION_REASONS.forEach(r => { matrix[mId][r.id] = 0; });
      }

      matrix[mId][rId] = (matrix[mId][rId] || 0) + 1;
      matrix[mId].total += 1;
      reasonTotals[rId] = (reasonTotals[rId] || 0) + 1;
      grandTotalDisc += 1;
    });

    removalVisits.forEach(v => {
      // Avoid double counting if already counted via client
      if (v.fpClientId && recordedIds.has(v.fpClientId)) return;

      const mId = normalizeMethodToGroup(v.methodGiven || '');
      const rId = normalizeDiscontinuationReason(v.discontinuationReason || '');

      if (!matrix[mId]) {
        matrix[mId] = { total: 0 };
        STANDARD_DISCONTINUATION_REASONS.forEach(r => { matrix[mId][r.id] = 0; });
      }

      matrix[mId][rId] = (matrix[mId][rId] || 0) + 1;
      matrix[mId].total += 1;
      reasonTotals[rId] = (reasonTotals[rId] || 0) + 1;
      grandTotalDisc += 1;
    });

    return {
      matrix,
      reasonTotals,
      grandTotalDisc,
      discClients
    };
  }, [fpClients, fpVisits]);

  // -------------------------------------------------------------
  // 4. SIDE EFFECTS TREATMENT & MANAGEMENT REPORT
  // -------------------------------------------------------------
  const sideEffectsAnalysis = useMemo(() => {
    // Find all visits or client records where side effects were reported or management was provided
    const treatedVisits: Array<{
      id: string;
      patientName: string;
      date: string;
      method: string;
      sideEffects: string[];
      management: string;
      recordedBy: string;
    }> = [];

    let totalSideEffectsReported = 0;
    let totalTreatedManaged = 0;

    const treatmentTypes: Record<string, number> = {
      'nsaids_mefenamic': 0,
      'counseling_reassurance': 0,
      'tranexamic_coc': 0,
      'switched_method': 0,
      'analgesics': 0,
      'iron_folate': 0,
      'other_treatment': 0
    };

    // 1. Visits with side effects / management
    fpVisits.forEach(v => {
      const hasReported = v.sideEffectsReported && v.sideEffectsReported.length > 0 && !v.sideEffectsReported.includes('None');
      const hasManagement = v.sideEffectsManagement && v.sideEffectsManagement !== '' && !v.sideEffectsManagement.includes('None / Routine');

      if (hasReported) totalSideEffectsReported += 1;

      if (hasManagement) {
        totalTreatedManaged += 1;
        const mgmt = v.sideEffectsManagement || '';
        const mLower = mgmt.toLowerCase();

        if (mLower.includes('nsaid') || mLower.includes('ibuprofen') || mLower.includes('mefenamic')) {
          treatmentTypes['nsaids_mefenamic'] += 1;
        } else if (mLower.includes('tranexamic') || mLower.includes('short-course coc')) {
          treatmentTypes['tranexamic_coc'] += 1;
        } else if (mLower.includes('switch')) {
          treatmentTypes['switched_method'] += 1;
        } else if (mLower.includes('counsel') || mLower.includes('reassur')) {
          treatmentTypes['counseling_reassurance'] += 1;
        } else if (mLower.includes('analgesic') || mLower.includes('paracetamol')) {
          treatmentTypes['analgesics'] += 1;
        } else if (mLower.includes('iron') || mLower.includes('folate')) {
          treatmentTypes['iron_folate'] += 1;
        } else {
          treatmentTypes['other_treatment'] += 1;
        }

        treatedVisits.push({
          id: v.id,
          patientName: v.patientName,
          date: v.visitDate ? v.visitDate.split('T')[0] : 'Recent',
          method: v.methodGiven,
          sideEffects: v.sideEffectsReported || ['Reported Discomfort'],
          management: mgmt,
          recordedBy: v.recordedBy || 'FP Nurse'
        });
      }
    });

    // 2. Also check clients with sideEffectsManagement on file not in visits
    fpClients.forEach(c => {
      if (c.sideEffectsManagement && !c.sideEffectsManagement.includes('None') && !treatedVisits.some(t => t.patientName === c.patientName)) {
        totalTreatedManaged += 1;
        const mgmt = c.sideEffectsManagement;
        const mLower = mgmt.toLowerCase();

        if (mLower.includes('nsaid') || mLower.includes('ibuprofen') || mLower.includes('mefenamic')) {
          treatmentTypes['nsaids_mefenamic'] += 1;
        } else if (mLower.includes('counsel') || mLower.includes('reassur')) {
          treatmentTypes['counseling_reassurance'] += 1;
        } else {
          treatmentTypes['other_treatment'] += 1;
        }

        treatedVisits.push({
          id: `FPC-${c.id}`,
          patientName: c.patientName,
          date: c.lastVisitDate || c.enrolledDate,
          method: c.currentMethod,
          sideEffects: ['Side effects noted on file'],
          management: mgmt,
          recordedBy: 'Clinical Officer'
        });
      }
    });

    return {
      totalSideEffectsReported: Math.max(totalSideEffectsReported, totalTreatedManaged),
      totalTreatedManaged,
      treatmentTypes,
      treatedVisits
    };
  }, [fpVisits, fpClients]);

  // Export Table Data to CSV
  const handleExportCsv = (section: string) => {
    let csvContent = 'data:text/csv;charset=utf-8,';

    if (section === 'method_category') {
      csvContent += 'Contraceptive Method,Category,New Clients (N),Revisit Clients (R),Restart Clients (RS),Changing Method (CM),Total Deliveries\n';
      STANDARD_FP_METHOD_GROUPS.forEach(g => {
        const row = methodCategoryMatrix.matrix[g.id];
        csvContent += `"${g.name}","${g.category}",${row.newClients},${row.revisits},${row.restarts},${row.changingMethod},${row.total}\n`;
      });
      csvContent += `"Grand Total","--",${methodCategoryMatrix.grandNew},${methodCategoryMatrix.grandRevisit},${methodCategoryMatrix.grandRestart},${methodCategoryMatrix.grandChanging},${methodCategoryMatrix.grandTotal}\n`;
    } else if (section === 'new_clients_demographics') {
      csvContent += 'Contraceptive Method,10-14 Yrs,15-19 Yrs,20-24 Yrs,25-49 Yrs,50+ Yrs,Para 0,Para 1-2,Para 3-4,Para 5+,Total New Clients\n';
      STANDARD_FP_METHOD_GROUPS.forEach(g => {
        const aRow = newClientsAnalysis.methodByAgeMatrix[g.id] || {};
        const pRow = newClientsAnalysis.methodByParityMatrix[g.id] || {};
        csvContent += `"${g.name}",${aRow['10_14'] || 0},${aRow['15_19'] || 0},${aRow['20_24'] || 0},${aRow['25_49'] || 0},${aRow['50_plus'] || 0},${pRow['para_0'] || 0},${pRow['para_1_2'] || 0},${pRow['para_3_4'] || 0},${pRow['para_5_plus'] || 0},${aRow.total || 0}\n`;
      });
    } else if (section === 'discontinuations') {
      csvContent += 'Contraceptive Method,Wants Pregnancy,Bleeding Side Effect,Other Side Effect,Infrequent Sex,Partner Opposition,Method Failure,Expired Duration,Switched Method,Other Reason,Total Discontinuations\n';
      STANDARD_FP_METHOD_GROUPS.forEach(g => {
        const row = discontinuationsAnalysis.matrix[g.id] || {};
        csvContent += `"${g.name}",${row['wants_pregnancy'] || 0},${row['side_effects_bleeding'] || 0},${row['side_effects_other'] || 0},${row['infrequent_sex'] || 0},${row['partner_opposition'] || 0},${row['method_failure'] || 0},${row['expired_duration'] || 0},${row['switched_method'] || 0},${row['other_reason'] || 0},${row.total || 0}\n`;
      });
    } else if (section === 'side_effects') {
      csvContent += 'Patient Name,Encounter Date,Contraceptive Method,Side Effects Reported,Treatment / Clinical Management Given,Recorded By\n';
      sideEffectsAnalysis.treatedVisits.forEach(v => {
        csvContent += `"${v.patientName}","${v.date}","${v.method}","${v.sideEffects.join('; ')}","${v.management}","${v.recordedBy}"\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `FP_Report_${section}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Chart data for Method by Category
  const methodChartData = useMemo(() => {
    return STANDARD_FP_METHOD_GROUPS.map(g => {
      const row = methodCategoryMatrix.matrix[g.id];
      return {
        name: g.name.length > 22 ? `${g.name.substring(0, 20)}...` : g.name,
        fullName: g.name,
        'New (N)': row.newClients,
        'Revisit (R)': row.revisits,
        'Restart (RS)': row.restarts,
        'Changing Method (CM)': row.changingMethod,
        total: row.total
      };
    }).filter(x => x.total > 0);
  }, [methodCategoryMatrix]);

  // Chart data for New Clients by Age
  const newClientsAgeChartData = useMemo(() => {
    return FP_AGE_BRACKETS.map(b => ({
      name: b.short,
      fullName: b.label,
      count: newClientsAnalysis.ageMap[b.id] || 0
    }));
  }, [newClientsAnalysis]);

  // Chart data for Discontinuations by Reason
  const discReasonsChartData = useMemo(() => {
    return STANDARD_DISCONTINUATION_REASONS.map(r => ({
      name: r.label.length > 24 ? `${r.label.substring(0, 22)}...` : r.label,
      fullName: r.label,
      count: discontinuationsAnalysis.reasonTotals[r.id] || 0
    })).filter(x => x.count > 0);
  }, [discontinuationsAnalysis]);

  const COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#64748b'];

  return (
    <div className="space-y-4 font-body">
      {/* Top Header / Action Bar */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg cursor-pointer transition-colors"
              title="Return to FP Register"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div className="w-9 h-9 rounded-xl bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 flex items-center justify-center">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Family Planning & Reproductive Health Monthly HMIS Report
              </h2>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 rounded-md">
                MOH Register Matrix
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Aggregated contraceptive statistics, new acceptor demographics, discontinuation audits, and side effects treatment logs.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print MOH Report</span>
          </button>
          <button
            onClick={() => handleExportCsv(activeTab === 'all_summary' ? 'method_category' : activeTab)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Date & Period Filters */}
      <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1 mr-1">
            <Calendar className="w-3.5 h-3.5" />
            Reporting Period:
          </span>
          {(['all', 'today', 'this_week', 'this_month', 'last_month', 'ytd', 'custom'] as FpReportPeriod[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg cursor-pointer transition-colors ${
                period === p
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {p === 'all' ? 'All Time' : p.replace('_', ' ').toUpperCase()}
            </button>
          ))}
        </div>

        {period === 'custom' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
            />
          </div>
        )}
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Encounters</span>
            <Users className="w-3.5 h-3.5 text-teal-600" />
          </div>
          <p className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 mt-1">{methodCategoryMatrix.grandTotal}</p>
          <span className="text-[10px] text-slate-400 font-mono">All Categories</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider">New Acceptors (N)</span>
            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
          </div>
          <p className="text-xl font-bold font-mono text-teal-600 dark:text-teal-400 mt-1">{methodCategoryMatrix.grandNew}</p>
          <span className="text-[10px] text-slate-400 font-mono">
            {methodCategoryMatrix.grandTotal > 0 ? `${((methodCategoryMatrix.grandNew / methodCategoryMatrix.grandTotal) * 100).toFixed(1)}%` : '0%'} of Total
          </span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">Revisits (R)</span>
            <RefreshCw className="w-3.5 h-3.5 text-purple-600" />
          </div>
          <p className="text-xl font-bold font-mono text-purple-600 dark:text-purple-400 mt-1">{methodCategoryMatrix.grandRevisit}</p>
          <span className="text-[10px] text-slate-400 font-mono">Routine resupplies</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Restarts (RS) & Switch</span>
            <Layers className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <p className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400 mt-1">
            {methodCategoryMatrix.grandRestart + methodCategoryMatrix.grandChanging}
          </p>
          <span className="text-[10px] text-slate-400 font-mono">{methodCategoryMatrix.grandRestart} RS • {methodCategoryMatrix.grandChanging} Switch</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Discontinuations</span>
            <UserX className="w-3.5 h-3.5 text-rose-600" />
          </div>
          <p className="text-xl font-bold font-mono text-rose-600 dark:text-rose-400 mt-1">{discontinuationsAnalysis.grandTotalDisc}</p>
          <span className="text-[10px] text-slate-400 font-mono">Removals & Exits</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Side Effects Treated</span>
            <Stethoscope className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <p className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
            {sideEffectsAnalysis.totalTreatedManaged}
          </p>
          <span className="text-[10px] text-slate-400 font-mono">Clinical Rx / Counsel</span>
        </div>
      </div>

      {/* Navigation Sub-Tabs & Global Collapse Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            onClick={() => {
              setActiveTab('all_summary');
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 shrink-0 ${
              activeTab === 'all_summary'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Full Unified HMIS Report</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('method_by_category');
              setCollapsedSections(prev => ({ ...prev, sec1: false }));
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 shrink-0 ${
              activeTab === 'method_by_category'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>1. Method by Category</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('new_clients_demographics');
              setCollapsedSections(prev => ({ ...prev, sec2: false }));
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 shrink-0 ${
              activeTab === 'new_clients_demographics'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>2. New Clients Demographics</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('discontinuations');
              setCollapsedSections(prev => ({ ...prev, sec3: false }));
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 shrink-0 ${
              activeTab === 'discontinuations'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <UserX className="w-3.5 h-3.5" />
            <span>3. Discontinuations</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('side_effects');
              setCollapsedSections(prev => ({ ...prev, sec4: false }));
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 shrink-0 ${
              activeTab === 'side_effects'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>4. Side Effects Log</span>
          </button>
        </div>

        {/* Global Expand / Collapse All Toggle */}
        <button
          onClick={toggleCollapseAll}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
          title={allCollapsed ? "Expand all 4 report sections" : "Collapse all 4 report sections"}
        >
          {allCollapsed ? (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>Expand All Sections (1–4)</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>Collapse All Sections (1–4)</span>
            </>
          )}
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: TOTAL CLIENTS BY METHOD BY CATEGORY (New, Revisit, Restart, Changing Method) */}
      {/* ========================================================================= */}
      {(activeTab === 'all_summary' || activeTab === 'method_by_category') && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden transition-all duration-200">
          {/* Collapsible Section Header */}
          <div 
            onClick={() => toggleSection('sec1')}
            className="p-3.5 sm:p-4 bg-slate-50/70 hover:bg-slate-100/80 dark:bg-slate-800/90 dark:hover:bg-slate-700/60 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 cursor-pointer select-none transition-colors"
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 sm:mt-0">
                1
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <span>Total Contraceptive Clients by Method by Client Category</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 font-bold border border-teal-200 dark:border-teal-800">
                    {methodCategoryMatrix.grandTotal} Clients Total
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Disaggregated by New (N), Revisit (R), Restart (RS), and Changing Method / Switch (CM).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleExportCsv('method_category');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg border border-slate-200 dark:border-slate-600 cursor-pointer shadow-2xs"
                title="Export Method Matrix CSV"
              >
                <Download className="w-3 h-3" />
                <span>Export CSV</span>
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleSection('sec1');
                }}
                className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                title={collapsedSections.sec1 ? "Expand Section 1" : "Collapse Section 1"}
              >
                {collapsedSections.sec1 ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Collapsed State Summary Pill Bar */}
          {collapsedSections.sec1 && (
            <div className="p-3 bg-slate-50/40 dark:bg-slate-900/30 flex items-center justify-between gap-2 flex-wrap text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Category Breakdown:</span>
                <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-mono font-bold text-[11px]">
                  New: {methodCategoryMatrix.grandNew}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-mono font-bold text-[11px]">
                  Revisit: {methodCategoryMatrix.grandRevisit}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-mono font-bold text-[11px]">
                  Restart: {methodCategoryMatrix.grandRestart}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-mono font-bold text-[11px]">
                  Changing Method: {methodCategoryMatrix.grandChanging}
                </span>
              </div>
              <button
                onClick={() => toggleSection('sec1')}
                className="text-xs text-teal-600 hover:text-teal-700 dark:text-teal-400 font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>Show Matrix & Chart</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Expanded Content */}
          {!collapsedSections.sec1 && (
            <div className="p-4 space-y-3">
              {/* Stacked Visual Bar Chart */}
              {methodChartData.length > 0 && (
                <div className="h-64 w-full pt-2 pb-2 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-800">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={methodChartData} margin={{ top: 10, right: 20, left: 0, bottom: 25 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="name" angle={-15} textAnchor="end" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                      <Bar dataKey="New (N)" stackId="a" fill="#14b8a6" />
                      <Bar dataKey="Revisit (R)" stackId="a" fill="#8b5cf6" />
                      <Bar dataKey="Restart (RS)" stackId="a" fill="#3b82f6" />
                      <Bar dataKey="Changing Method (CM)" stackId="a" fill="#f59e0b" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* HMIS Table Matrix */}
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-bold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-700">Contraceptive Method</th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-700">Category</th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-700 text-center text-teal-700 dark:text-teal-400 bg-teal-50/50 dark:bg-teal-950/20">
                        New Clients (N)
                      </th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-700 text-center text-purple-700 dark:text-purple-400 bg-purple-50/50 dark:bg-purple-950/20">
                        Revisit Clients (R)
                      </th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-700 text-center text-blue-700 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20">
                        Restart Clients (RS)
                      </th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-700 text-center text-amber-700 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/20">
                        Changing Method (CM)
                      </th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-700 text-center font-bold text-slate-900 dark:text-slate-100 bg-slate-200/60 dark:bg-slate-800">
                        Total Deliveries
                      </th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-700 text-right">% Volume</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {STANDARD_FP_METHOD_GROUPS.map((g, idx) => {
                      const row = methodCategoryMatrix.matrix[g.id] || { newClients: 0, revisits: 0, restarts: 0, changingMethod: 0, total: 0 };
                      const pct = methodCategoryMatrix.grandTotal > 0 ? ((row.total / methodCategoryMatrix.grandTotal) * 100).toFixed(1) : '0.0';

                      return (
                        <tr key={g.id} className={idx % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50/50 dark:bg-slate-900/30'}>
                          <td className="p-2.5 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: g.color }} />
                            <span>{g.name}</span>
                          </td>
                          <td className="p-2.5 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                              {g.category}
                            </span>
                          </td>
                          <td className="p-2.5 text-center font-mono font-bold text-teal-700 dark:text-teal-300 bg-teal-50/30 dark:bg-teal-950/10">
                            {row.newClients}
                          </td>
                          <td className="p-2.5 text-center font-mono font-bold text-purple-700 dark:text-purple-300 bg-purple-50/30 dark:bg-purple-950/10">
                            {row.revisits}
                          </td>
                          <td className="p-2.5 text-center font-mono font-bold text-blue-700 dark:text-blue-300 bg-blue-50/30 dark:bg-blue-950/10">
                            {row.restarts}
                          </td>
                          <td className="p-2.5 text-center font-mono font-bold text-amber-700 dark:text-amber-300 bg-amber-50/30 dark:bg-amber-950/10">
                            {row.changingMethod}
                          </td>
                          <td className="p-2.5 text-center font-mono font-bold text-slate-900 dark:text-slate-100 bg-slate-100/70 dark:bg-slate-800/80">
                            {row.total}
                          </td>
                          <td className="p-2.5 text-right font-mono text-slate-500 dark:text-slate-400 text-[11px]">
                            {pct}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-100 dark:bg-slate-900 font-bold border-t-2 border-slate-300 dark:border-slate-600">
                    <tr>
                      <td colSpan={2} className="p-2.5 text-slate-900 dark:text-slate-100 uppercase tracking-wider font-bold">
                        Column Grand Totals (MOH Delivery Total)
                      </td>
                      <td className="p-2.5 text-center font-mono font-bold text-teal-700 dark:text-teal-300 bg-teal-100/60 dark:bg-teal-950/40">
                        {methodCategoryMatrix.grandNew}
                      </td>
                      <td className="p-2.5 text-center font-mono font-bold text-purple-700 dark:text-purple-300 bg-purple-100/60 dark:bg-purple-950/40">
                        {methodCategoryMatrix.grandRevisit}
                      </td>
                      <td className="p-2.5 text-center font-mono font-bold text-blue-700 dark:text-blue-300 bg-blue-100/60 dark:bg-blue-950/40">
                        {methodCategoryMatrix.grandRestart}
                      </td>
                      <td className="p-2.5 text-center font-mono font-bold text-amber-700 dark:text-amber-300 bg-amber-100/60 dark:bg-amber-950/40">
                        {methodCategoryMatrix.grandChanging}
                      </td>
                      <td className="p-2.5 text-center font-mono font-bold text-base text-slate-900 dark:text-slate-100 bg-slate-200 dark:bg-slate-700">
                        {methodCategoryMatrix.grandTotal}
                      </td>
                      <td className="p-2.5 text-right font-mono text-slate-900 dark:text-slate-100 font-bold">
                        100.0%
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 2: NEW CLIENTS ANALYSIS (BY AGE, PARITY, AND METHOD) */}
      {/* ========================================================================= */}
      {(activeTab === 'all_summary' || activeTab === 'new_clients_demographics') && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden transition-all duration-200">
          {/* Collapsible Section Header */}
          <div 
            onClick={() => toggleSection('sec2')}
            className="p-3.5 sm:p-4 bg-slate-50/70 hover:bg-slate-100/80 dark:bg-slate-800/90 dark:hover:bg-slate-700/60 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 cursor-pointer select-none transition-colors"
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 sm:mt-0">
                2
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <span>New Contraceptive Clients by Age Bracket, Parity, and Method</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 font-bold border border-teal-200 dark:border-teal-800">
                    {newClientsAnalysis.totalNew} New Acceptors
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Epidemiological cross-tabulation of new acceptors across age cohorts and parity classifications.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleExportCsv('new_clients_demographics');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg border border-slate-200 dark:border-slate-600 cursor-pointer shadow-2xs"
                title="Export Demographics CSV"
              >
                <Download className="w-3 h-3" />
                <span>Export CSV</span>
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleSection('sec2');
                }}
                className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                title={collapsedSections.sec2 ? "Expand Section 2" : "Collapse Section 2"}
              >
                {collapsedSections.sec2 ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Collapsed State Summary Pill Bar */}
          {collapsedSections.sec2 && (
            <div className="p-3 bg-slate-50/40 dark:bg-slate-900/30 flex items-center justify-between gap-2 flex-wrap text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Demographics Snapshot:</span>
                <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-mono font-bold text-[11px]">
                  10–19 Yrs (Adolescent): {(newClientsAnalysis.ageMap['10_14'] || 0) + (newClientsAnalysis.ageMap['15_19'] || 0)}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-mono font-bold text-[11px]">
                  20–24 Yrs: {newClientsAnalysis.ageMap['20_24'] || 0}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-mono font-bold text-[11px]">
                  25–49 Yrs: {newClientsAnalysis.ageMap['25_49'] || 0}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-mono font-bold text-[11px]">
                  Nulliparous (Para 0): {newClientsAnalysis.parityMap['para_0'] || 0}
                </span>
              </div>
              <button
                onClick={() => toggleSection('sec2')}
                className="text-xs text-teal-600 hover:text-teal-700 dark:text-teal-400 font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>Show Age & Parity Matrix</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Expanded Content */}
          {!collapsedSections.sec2 && (
            <div className="p-4 space-y-4">
              {/* Demographic Summary Charts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Age Distribution */}
                <div className="bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-teal-600" />
                    <span>New Clients by Age Bracket (Total: {newClientsAnalysis.totalNew})</span>
                  </h4>
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={newClientsAgeChartData}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                        />
                        <Bar dataKey="count" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Parity Distribution */}
                <div className="bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-purple-600" />
                    <span>New Clients by Parity Classification</span>
                  </h4>
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    {FP_PARITY_BRACKETS.map(p => {
                      const cnt = newClientsAnalysis.parityMap[p.id] || 0;
                      const pct = newClientsAnalysis.totalNew > 0 ? ((cnt / newClientsAnalysis.totalNew) * 100).toFixed(0) : '0';
                      return (
                        <div key={p.id} className="p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">{p.label}</span>
                          <div className="flex items-baseline justify-between mt-1">
                            <span className="text-lg font-bold font-mono text-purple-700 dark:text-purple-300">{cnt}</span>
                            <span className="text-xs font-mono text-slate-400">{pct}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* New Clients Comprehensive Matrix (Method vs Age vs Parity) */}
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-bold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th rowSpan={2} className="p-2 border-b border-r border-slate-200 dark:border-slate-700">Contraceptive Method</th>
                      <th colSpan={5} className="p-1.5 text-center border-b border-r border-slate-200 dark:border-slate-700 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300">
                        New Clients by Age Bracket
                      </th>
                      <th colSpan={4} className="p-1.5 text-center border-b border-r border-slate-200 dark:border-slate-700 bg-purple-50 dark:bg-purple-950/40 text-purple-800 dark:text-purple-300">
                        New Clients by Parity
                      </th>
                      <th rowSpan={2} className="p-2 text-center border-b border-slate-200 dark:border-slate-700 bg-slate-200/70 dark:bg-slate-800">
                        Total New
                      </th>
                    </tr>
                    <tr>
                      <th className="p-1.5 text-center border-b border-slate-200 dark:border-slate-700 text-[9px]">10–14</th>
                      <th className="p-1.5 text-center border-b border-slate-200 dark:border-slate-700 text-[9px]">15–19</th>
                      <th className="p-1.5 text-center border-b border-slate-200 dark:border-slate-700 text-[9px]">20–24</th>
                      <th className="p-1.5 text-center border-b border-slate-200 dark:border-slate-700 text-[9px]">25–49</th>
                      <th className="p-1.5 text-center border-b border-r border-slate-200 dark:border-slate-700 text-[9px]">50+</th>
                      <th className="p-1.5 text-center border-b border-slate-200 dark:border-slate-700 text-[9px]">Para 0</th>
                      <th className="p-1.5 text-center border-b border-slate-200 dark:border-slate-700 text-[9px]">Para 1–2</th>
                      <th className="p-1.5 text-center border-b border-slate-200 dark:border-slate-700 text-[9px]">Para 3–4</th>
                      <th className="p-1.5 text-center border-b border-r border-slate-200 dark:border-slate-700 text-[9px]">Para 5+</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {STANDARD_FP_METHOD_GROUPS.map((g, idx) => {
                      const aRow = newClientsAnalysis.methodByAgeMatrix[g.id] || {};
                      const pRow = newClientsAnalysis.methodByParityMatrix[g.id] || {};
                      const totalForMethod = aRow.total || 0;

                      return (
                        <tr key={g.id} className={idx % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50/50 dark:bg-slate-900/30'}>
                          <td className="p-2 font-bold text-slate-800 dark:text-slate-200 border-r border-slate-200 dark:border-slate-700">
                            {g.name}
                          </td>
                          <td className="p-1.5 text-center font-mono text-slate-700 dark:text-slate-300">{aRow['10_14'] || 0}</td>
                          <td className="p-1.5 text-center font-mono font-bold text-teal-700 dark:text-teal-300">{aRow['15_19'] || 0}</td>
                          <td className="p-1.5 text-center font-mono font-bold text-teal-700 dark:text-teal-300">{aRow['20_24'] || 0}</td>
                          <td className="p-1.5 text-center font-mono font-bold text-teal-700 dark:text-teal-300">{aRow['25_49'] || 0}</td>
                          <td className="p-1.5 text-center font-mono text-slate-700 dark:text-slate-300 border-r border-slate-200 dark:border-slate-700">{aRow['50_plus'] || 0}</td>

                          <td className="p-1.5 text-center font-mono font-bold text-purple-700 dark:text-purple-300">{pRow['para_0'] || 0}</td>
                          <td className="p-1.5 text-center font-mono font-bold text-purple-700 dark:text-purple-300">{pRow['para_1_2'] || 0}</td>
                          <td className="p-1.5 text-center font-mono font-bold text-purple-700 dark:text-purple-300">{pRow['para_3_4'] || 0}</td>
                          <td className="p-1.5 text-center font-mono font-bold text-purple-700 dark:text-purple-300 border-r border-slate-200 dark:border-slate-700">{pRow['para_5_plus'] || 0}</td>

                          <td className="p-2 text-center font-mono font-bold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800/80">
                            {totalForMethod}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-100 dark:bg-slate-900 font-bold border-t-2 border-slate-300 dark:border-slate-600">
                    <tr>
                      <td className="p-2 text-slate-900 dark:text-slate-100 uppercase tracking-wider font-bold border-r border-slate-200 dark:border-slate-700">
                        Grand Totals (New Acceptors)
                      </td>
                      <td className="p-1.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200">{newClientsAnalysis.ageMap['10_14'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-teal-700 dark:text-teal-300">{newClientsAnalysis.ageMap['15_19'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-teal-700 dark:text-teal-300">{newClientsAnalysis.ageMap['20_24'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-teal-700 dark:text-teal-300">{newClientsAnalysis.ageMap['25_49'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200 border-r border-slate-200 dark:border-slate-700">{newClientsAnalysis.ageMap['50_plus'] || 0}</td>

                      <td className="p-1.5 text-center font-mono font-bold text-purple-700 dark:text-purple-300">{newClientsAnalysis.parityMap['para_0'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-purple-700 dark:text-purple-300">{newClientsAnalysis.parityMap['para_1_2'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-purple-700 dark:text-purple-300">{newClientsAnalysis.parityMap['para_3_4'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-purple-700 dark:text-purple-300 border-r border-slate-200 dark:border-slate-700">{newClientsAnalysis.parityMap['para_5_plus'] || 0}</td>

                      <td className="p-2 text-center font-mono font-bold text-base text-teal-700 dark:text-teal-300 bg-slate-200 dark:bg-slate-700">
                        {newClientsAnalysis.totalNew}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 3: DISCONTINUATIONS BY METHOD AND REASON */}
      {/* ========================================================================= */}
      {(activeTab === 'all_summary' || activeTab === 'discontinuations') && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden transition-all duration-200">
          {/* Collapsible Section Header */}
          <div 
            onClick={() => toggleSection('sec3')}
            className="p-3.5 sm:p-4 bg-slate-50/70 hover:bg-slate-100/80 dark:bg-slate-800/90 dark:hover:bg-slate-700/60 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 cursor-pointer select-none transition-colors"
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 sm:mt-0">
                3
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <span>Number of Patients Discontinuing by Contraceptive Method and Reason</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 font-bold border border-rose-200 dark:border-rose-800">
                    {discontinuationsAnalysis.grandTotalDisc} Exits / Discontinuations
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Clinical discontinuation audit disaggregated by reason (Desires pregnancy, side effects, spousal objection, expiration, etc.).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleExportCsv('discontinuations');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg border border-slate-200 dark:border-slate-600 cursor-pointer shadow-2xs"
                title="Export Discontinuations CSV"
              >
                <Download className="w-3 h-3" />
                <span>Export CSV</span>
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleSection('sec3');
                }}
                className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                title={collapsedSections.sec3 ? "Expand Section 3" : "Collapse Section 3"}
              >
                {collapsedSections.sec3 ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Collapsed State Summary Pill Bar */}
          {collapsedSections.sec3 && (
            <div className="p-3 bg-slate-50/40 dark:bg-slate-900/30 flex items-center justify-between gap-2 flex-wrap text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Top Discontinuation Reasons:</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-mono font-bold text-[11px]">
                  Desires Child: {discontinuationsAnalysis.reasonTotals['wants_pregnancy'] || 0}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-mono font-bold text-[11px]">
                  Bleeding Effects: {discontinuationsAnalysis.reasonTotals['side_effects_bleeding'] || 0}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-mono font-bold text-[11px]">
                  Other Side Effects: {discontinuationsAnalysis.reasonTotals['side_effects_other'] || 0}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-mono font-bold text-[11px]">
                  Switched Method: {discontinuationsAnalysis.reasonTotals['switched_method'] || 0}
                </span>
              </div>
              <button
                onClick={() => toggleSection('sec3')}
                className="text-xs text-rose-600 hover:text-rose-700 dark:text-rose-400 font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>Show Reasons Breakdown Matrix</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Expanded Content */}
          {!collapsedSections.sec3 && (
            <div className="p-4 space-y-4">
              {/* Discontinuation Reasons Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {STANDARD_DISCONTINUATION_REASONS.map((r) => {
                  const count = discontinuationsAnalysis.reasonTotals[r.id] || 0;
                  const pct = discontinuationsAnalysis.grandTotalDisc > 0 ? ((count / discontinuationsAnalysis.grandTotalDisc) * 100).toFixed(1) : '0.0';

                  return (
                    <div key={r.id} className="p-2.5 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 line-clamp-1" title={r.label}>
                        {r.label}
                      </span>
                      <div className="flex items-baseline justify-between mt-1">
                        <span className="text-lg font-bold font-mono text-rose-600 dark:text-rose-400">{count}</span>
                        <span className="text-[10px] font-mono text-slate-400">{pct}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Discontinuations Cross-Tabulation Matrix */}
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-bold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-700">Contraceptive Method</th>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-700 text-center text-emerald-700 dark:text-emerald-400">
                        Wants Child (WB)
                      </th>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-700 text-center text-rose-700 dark:text-rose-400">
                        Bleeding Side Effects
                      </th>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-700 text-center text-amber-700 dark:text-amber-400">
                        Other Side Effects
                      </th>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-700 text-center">
                        Infrequent Sex
                      </th>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-700 text-center">
                        Partner Objection
                      </th>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-700 text-center">
                        Method Failure
                      </th>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-700 text-center text-blue-700 dark:text-blue-400">
                        LARC Expired
                      </th>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-700 text-center text-purple-700 dark:text-purple-400">
                        Switched Method
                      </th>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-700 text-center">
                        Other / Relocated
                      </th>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-700 text-center font-bold text-slate-900 dark:text-slate-100 bg-rose-50 dark:bg-rose-950/40">
                        Total Exits
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {STANDARD_FP_METHOD_GROUPS.map((g, idx) => {
                      const row = discontinuationsAnalysis.matrix[g.id] || {};
                      const totalDisc = row.total || 0;

                      return (
                        <tr key={g.id} className={idx % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50/50 dark:bg-slate-900/30'}>
                          <td className="p-2 font-bold text-slate-800 dark:text-slate-200">
                            {g.name}
                          </td>
                          <td className="p-1.5 text-center font-mono font-bold text-emerald-700 dark:text-emerald-400">{row['wants_pregnancy'] || 0}</td>
                          <td className="p-1.5 text-center font-mono font-bold text-rose-700 dark:text-rose-400">{row['side_effects_bleeding'] || 0}</td>
                          <td className="p-1.5 text-center font-mono font-bold text-amber-700 dark:text-amber-400">{row['side_effects_other'] || 0}</td>
                          <td className="p-1.5 text-center font-mono text-slate-700 dark:text-slate-300">{row['infrequent_sex'] || 0}</td>
                          <td className="p-1.5 text-center font-mono text-slate-700 dark:text-slate-300">{row['partner_opposition'] || 0}</td>
                          <td className="p-1.5 text-center font-mono text-slate-700 dark:text-slate-300">{row['method_failure'] || 0}</td>
                          <td className="p-1.5 text-center font-mono font-bold text-blue-700 dark:text-blue-300">{row['expired_duration'] || 0}</td>
                          <td className="p-1.5 text-center font-mono font-bold text-purple-700 dark:text-purple-300">{row['switched_method'] || 0}</td>
                          <td className="p-1.5 text-center font-mono text-slate-700 dark:text-slate-300">{row['other_reason'] || 0}</td>
                          <td className="p-2 text-center font-mono font-bold text-rose-700 dark:text-rose-300 bg-rose-50/40 dark:bg-rose-950/20">
                            {totalDisc}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-100 dark:bg-slate-900 font-bold border-t-2 border-slate-300 dark:border-slate-600">
                    <tr>
                      <td className="p-2 text-slate-900 dark:text-slate-100 uppercase tracking-wider font-bold">
                        Discontinuation Reason Totals
                      </td>
                      <td className="p-1.5 text-center font-mono font-bold text-emerald-700 dark:text-emerald-400">{discontinuationsAnalysis.reasonTotals['wants_pregnancy'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-rose-700 dark:text-rose-400">{discontinuationsAnalysis.reasonTotals['side_effects_bleeding'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-amber-700 dark:text-amber-400">{discontinuationsAnalysis.reasonTotals['side_effects_other'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200">{discontinuationsAnalysis.reasonTotals['infrequent_sex'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200">{discontinuationsAnalysis.reasonTotals['partner_opposition'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200">{discontinuationsAnalysis.reasonTotals['method_failure'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-blue-700 dark:text-blue-300">{discontinuationsAnalysis.reasonTotals['expired_duration'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-purple-700 dark:text-purple-300">{discontinuationsAnalysis.reasonTotals['switched_method'] || 0}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200">{discontinuationsAnalysis.reasonTotals['other_reason'] || 0}</td>
                      <td className="p-2 text-center font-mono font-bold text-base text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60">
                        {discontinuationsAnalysis.grandTotalDisc}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 4: NUMBER OF PATIENTS RECEIVED TREATMENT FOR SIDE EFFECTS */}
      {/* ========================================================================= */}
      {(activeTab === 'all_summary' || activeTab === 'side_effects') && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden transition-all duration-200">
          {/* Collapsible Section Header */}
          <div 
            onClick={() => toggleSection('sec4')}
            className="p-3.5 sm:p-4 bg-slate-50/70 hover:bg-slate-100/80 dark:bg-slate-800/90 dark:hover:bg-slate-700/60 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 cursor-pointer select-none transition-colors"
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 sm:mt-0">
                4
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <span>Number of Patients Received Treatment & Clinical Management for Side Effects</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800">
                    {sideEffectsAnalysis.totalTreatedManaged} Clients Managed
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Log of contraceptive clients who reported adverse side effects and received medical treatments or counseling.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleExportCsv('side_effects');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg border border-slate-200 dark:border-slate-600 cursor-pointer shadow-2xs"
                title="Export Treatment Log CSV"
              >
                <Download className="w-3 h-3" />
                <span>Export CSV</span>
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleSection('sec4');
                }}
                className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                title={collapsedSections.sec4 ? "Expand Section 4" : "Collapse Section 4"}
              >
                {collapsedSections.sec4 ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Collapsed State Summary Pill Bar */}
          {collapsedSections.sec4 && (
            <div className="p-3 bg-slate-50/40 dark:bg-slate-900/30 flex items-center justify-between gap-2 flex-wrap text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Management Modalities:</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-mono font-bold text-[11px]">
                  NSAIDs/Mefenamic: {sideEffectsAnalysis.treatmentTypes['nsaids_mefenamic'] || 0}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono font-bold text-[11px]">
                  Counseling: {sideEffectsAnalysis.treatmentTypes['counseling_reassurance'] || 0}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono font-bold text-[11px]">
                  Tranexamic/COC: {sideEffectsAnalysis.treatmentTypes['tranexamic_coc'] || 0}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-mono font-bold text-[11px]">
                  Switched Method: {sideEffectsAnalysis.treatmentTypes['switched_method'] || 0}
                </span>
              </div>
              <button
                onClick={() => toggleSection('sec4')}
                className="text-xs text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>Show Treatment Log & Encounters</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Expanded Content */}
          {!collapsedSections.sec4 && (
            <div className="p-4 space-y-4">
              {/* Treatment Modalities Breakdown Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800">
                  <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 uppercase">Total Patients Managed</span>
                  <p className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-300 mt-1">
                    {sideEffectsAnalysis.totalTreatedManaged}
                  </p>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">100% of symptomatic</span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">NSAIDs / Mefenamic</span>
                  <p className="text-xl font-bold font-mono text-slate-800 dark:text-slate-200 mt-1">
                    {sideEffectsAnalysis.treatmentTypes['nsaids_mefenamic']}
                  </p>
                  <span className="text-[10px] text-slate-400 font-mono">For spotting & cramping</span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">Counseling & Reassurance</span>
                  <p className="text-xl font-bold font-mono text-slate-800 dark:text-slate-200 mt-1">
                    {sideEffectsAnalysis.treatmentTypes['counseling_reassurance']}
                  </p>
                  <span className="text-[10px] text-slate-400 font-mono">Amenorrhea & spotting</span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">Tranexamic / Short COC</span>
                  <p className="text-xl font-bold font-mono text-slate-800 dark:text-slate-200 mt-1">
                    {sideEffectsAnalysis.treatmentTypes['tranexamic_coc']}
                  </p>
                  <span className="text-[10px] text-slate-400 font-mono">Heavy bleeding protocol</span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">Switched Method</span>
                  <p className="text-xl font-bold font-mono text-slate-800 dark:text-slate-200 mt-1">
                    {sideEffectsAnalysis.treatmentTypes['switched_method']}
                  </p>
                  <span className="text-[10px] text-slate-400 font-mono">Severe intolerance</span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">Analgesics & Other</span>
                  <p className="text-xl font-bold font-mono text-slate-800 dark:text-slate-200 mt-1">
                    {sideEffectsAnalysis.treatmentTypes['analgesics'] + sideEffectsAnalysis.treatmentTypes['other_treatment']}
                  </p>
                  <span className="text-[10px] text-slate-400 font-mono">Headache & GI symptoms</span>
                </div>
              </div>

              {/* Detailed Side Effects Treatment Encounter Audit Log */}
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-bold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-700">Client / Patient</th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-700">Encounter Date</th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-700">Contraceptive Method</th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-700">Side Effect(s) Reported</th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-700">Clinical Treatment & Management Given</th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-700">Clinician / Nurse</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {sideEffectsAnalysis.treatedVisits.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-4 text-center text-slate-400 text-xs italic">
                          No side effects treatment encounters recorded for the selected period.
                        </td>
                      </tr>
                    ) : (
                      sideEffectsAnalysis.treatedVisits.map((item, idx) => (
                        <tr key={item.id || idx} className={idx % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50/50 dark:bg-slate-900/30'}>
                          <td className="p-2.5 font-bold text-slate-900 dark:text-slate-100">
                            {item.patientName}
                          </td>
                          <td className="p-2.5 font-mono text-slate-600 dark:text-slate-300 text-[11px]">
                            {item.date}
                          </td>
                          <td className="p-2.5 text-slate-800 dark:text-slate-200 font-medium">
                            {item.method}
                          </td>
                          <td className="p-2.5">
                            <div className="flex flex-wrap gap-1">
                              {item.sideEffects.map((se, sidx) => (
                                <span
                                  key={sidx}
                                  className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                                >
                                  {se}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="p-2.5">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>{item.management}</span>
                            </span>
                          </td>
                          <td className="p-2.5 text-slate-500 dark:text-slate-400 text-[11px]">
                            {item.recordedBy}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
