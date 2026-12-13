import React, { useState, useMemo } from 'react';
import { 
  Patient, 
  Consultation, 
  LabTest, 
  Invoice, 
  Prescription, 
  ClinicSettings, 
  Vitals 
} from '../types';
import {
  FileSpreadsheet,
  Calendar,
  X,
  Printer,
  Download,
  Filter,
  Users,
  Activity,
  FlaskConical,
  Scissors,
  CheckCircle2,
  AlertCircle,
  Clock,
  TrendingUp,
  ChevronDown,
  Search,
  PieChart as PieIcon,
  BarChart3,
  Stethoscope,
  Sparkles,
  ShieldCheck,
  FileText,
  Layers,
  ArrowUpRight,
  UserCheck,
  ArrowLeft,
  RefreshCw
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
  Cell,
  LineChart,
  Line
} from 'recharts';

export interface ClinicalReportsViewProps {
  patients: Patient[];
  consultations: Consultation[];
  labTests: LabTest[];
  invoices: Invoice[];
  prescriptions: Prescription[];
  vitals?: Vitals[];
  clinicSettings?: ClinicSettings;
  currency?: string;
  onBack?: () => void;
}

export type PeriodType = 'today' | 'this_week' | 'last_4_weeks' | 'this_month' | 'last_month' | 'ytd' | 'custom';
export type AggregationUnit = 'day' | 'week' | 'month';
export type ActiveReportTab = 'attendance' | 'diagnosis' | 'laboratory' | 'procedures' | 'hmis_matrix';

// Standard Epidemiological Age Brackets
export const AGE_BRACKETS = [
  { id: 'under_5', label: '< 5 Years (Under-5s)', short: '<5 yrs', min: 0, max: 4.99 },
  { id: '5_14', label: '5 – 14 Years (Child)', short: '5–14 yrs', min: 5, max: 14.99 },
  { id: '15_24', label: '15 – 24 Years (Youth)', short: '15–24 yrs', min: 15, max: 24.99 },
  { id: '25_49', label: '25 – 49 Years (Adults)', short: '25–49 yrs', min: 25, max: 49.99 },
  { id: '50_64', label: '50 – 64 Years (Mature)', short: '50–64 yrs', min: 50, max: 64.99 },
  { id: '65_plus', label: '65+ Years (Elderly)', short: '65+ yrs', min: 65, max: 150 }
] as const;

export const getAgeBracketId = (age: number): string => {
  if (age < 5) return 'under_5';
  if (age <= 14) return '5_14';
  if (age <= 24) return '15_24';
  if (age <= 49) return '25_49';
  if (age <= 64) return '50_64';
  return '65_plus';
};

export const getAgeBracketLabel = (age: number): string => {
  const b = AGE_BRACKETS.find(x => age >= x.min && age <= x.max);
  return b ? b.short : 'Unknown';
};

// Helper to determine if a lab test is "positive" / abnormal
export const isLabTestPositive = (test: LabTest): { isPositive: boolean; reason?: string } => {
  if (!test) return { isPositive: false };
  
  // Check parameters
  if (test.parameters && test.parameters.length > 0) {
    for (const p of test.parameters) {
      const val = (p.value || '').toLowerCase().trim();
      if (
        val.includes('positive') ||
        val.includes('reactive') ||
        val.includes('detected') ||
        val.includes('abnormal') ||
        val.includes('parasite') ||
        val === '+' ||
        val === '++' ||
        val === '+++' ||
        val.startsWith('pos')
      ) {
        return { isPositive: true, reason: `${p.name}: ${p.value}` };
      }
    }
  }

  // Check result notes
  const notes = (test.resultNotes || '').toLowerCase();
  if (
    notes.includes('positive') ||
    notes.includes('reactive') ||
    notes.includes('detected') ||
    notes.includes('parasites seen') ||
    notes.includes('significant bacterial growth')
  ) {
    return { isPositive: true, reason: test.resultNotes };
  }

  return { isPositive: false };
};

const CHART_COLORS = ['#3b82f6', '#ec4899', '#8b5cf6', '#10b981', '#f59e0b', '#06b6d4', '#6366f1', '#f43f5e'];

export default function ClinicalReportsView({
  patients,
  consultations,
  labTests,
  invoices,
  prescriptions,
  clinicSettings,
  currency = 'MWK',
  onBack
}: ClinicalReportsViewProps) {
  const [activeTab, setActiveTab] = useState<ActiveReportTab>('attendance');
  const [period, setPeriod] = useState<PeriodType>('last_4_weeks');
  const [aggregation, setAggregation] = useState<AggregationUnit>('day');
  
  // Custom Date Range Defaults (last 4 weeks)
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const fourWeeksAgoStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 28);
    return d.toISOString().split('T')[0];
  }, []);
  
  const [customStartDate, setCustomStartDate] = useState<string>(fourWeeksAgoStr);
  const [customEndDate, setCustomEndDate] = useState<string>(todayStr);

  // Filters & Search within reports
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSexFilter, setSelectedSexFilter] = useState<'all' | 'Male' | 'Female'>('all');
  const [selectedAgeBracketFilter, setSelectedAgeBracketFilter] = useState<string>('all');
  const [drilldownDiagnosis, setDrilldownDiagnosis] = useState<string | null>(null);

  // Calculate Date Range Boundaries based on selected period
  const dateRange = useMemo(() => {
    const now = new Date();
    let start = new Date();
    let end = new Date();
    end.setHours(23, 59, 59, 999);

    if (period === 'today') {
      start.setHours(0, 0, 0, 0);
    } else if (period === 'this_week') {
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Monday
      start.setDate(diff);
      start.setHours(0, 0, 0, 0);
    } else if (period === 'last_4_weeks') {
      start.setDate(now.getDate() - 28);
      start.setHours(0, 0, 0, 0);
    } else if (period === 'this_month') {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      start.setHours(0, 0, 0, 0);
    } else if (period === 'last_month') {
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    } else if (period === 'ytd') {
      start = new Date(now.getFullYear(), 0, 1);
      start.setHours(0, 0, 0, 0);
    } else if (period === 'custom') {
      start = customStartDate ? new Date(`${customStartDate}T00:00:00`) : new Date(0);
      end = customEndDate ? new Date(`${customEndDate}T23:59:59`) : new Date();
    }

    return { start, end };
  }, [period, customStartDate, customEndDate]);

  // Helper date checker
  const isDateInRange = (dateStr?: string) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return d >= dateRange.start && d <= dateRange.end;
  };

  // 1. FILTERED PATIENTS SEEN IN PERIOD
  const filteredPatientsSeen = useMemo(() => {
    return patients.filter(patient => {
      // Check if registration was in range
      const regInRange = isDateInRange(patient.registeredAt);

      // Check if patient had consultation in range
      const patientConsults = consultations.filter(c => c.patientId === patient.id && isDateInRange(c.consultedAt));
      // Check if patient had lab tests in range
      const patientLabs = labTests.filter(l => l.patientId === patient.id && isDateInRange(l.orderedAt || l.completedAt));
      // Check if patient had invoices in range
      const patientInvoices = invoices.filter(i => i.patientId === patient.id && isDateInRange(i.createdAt || i.paidAt));

      const isSeen = regInRange || patientConsults.length > 0 || patientLabs.length > 0 || patientInvoices.length > 0;
      if (!isSeen) return false;

      // Apply demographic filters
      if (selectedSexFilter !== 'all' && patient.gender !== selectedSexFilter) return false;
      if (selectedAgeBracketFilter !== 'all' && getAgeBracketId(patient.age) !== selectedAgeBracketFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const consult = patientConsults[0] || consultations.find(c => c.patientId === patient.id);
        const matchName = patient.name.toLowerCase().includes(q);
        const matchId = patient.id.toLowerCase().includes(q);
        const matchDiag = (consult?.diagnosis || '').toLowerCase().includes(q);
        return matchName || matchId || matchDiag;
      }

      return true;
    });
  }, [patients, consultations, labTests, invoices, dateRange, selectedSexFilter, selectedAgeBracketFilter, searchQuery]);

  // 2. FILTERED CONSULTATIONS IN PERIOD
  const filteredConsultations = useMemo(() => {
    return consultations.filter(c => {
      if (!isDateInRange(c.consultedAt)) return false;
      const patient = patients.find(p => p.id === c.patientId);
      if (!patient) return true;

      if (selectedSexFilter !== 'all' && patient.gender !== selectedSexFilter) return false;
      if (selectedAgeBracketFilter !== 'all' && getAgeBracketId(patient.age) !== selectedAgeBracketFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchDiag = (c.diagnosis || '').toLowerCase().includes(q);
        const matchSymp = (c.symptoms || '').toLowerCase().includes(q);
        const matchPatient = (patient?.name || '').toLowerCase().includes(q);
        return matchDiag || matchSymp || matchPatient;
      }

      return true;
    });
  }, [consultations, patients, dateRange, selectedSexFilter, selectedAgeBracketFilter, searchQuery]);

  // 3. FILTERED LAB TESTS IN PERIOD
  const filteredLabTests = useMemo(() => {
    return labTests.filter(l => {
      const dateToCheck = l.orderedAt || l.completedAt;
      if (!isDateInRange(dateToCheck)) return false;
      const patient = patients.find(p => p.id === l.patientId);

      if (selectedSexFilter !== 'all' && patient?.gender !== selectedSexFilter) return false;
      if (selectedAgeBracketFilter !== 'all' && patient && getAgeBracketId(patient.age) !== selectedAgeBracketFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTest = (l.testName || '').toLowerCase().includes(q);
        const matchNotes = (l.resultNotes || '').toLowerCase().includes(q);
        const matchPatient = (patient?.name || '').toLowerCase().includes(q);
        return matchTest || matchNotes || matchPatient;
      }

      return true;
    });
  }, [labTests, patients, dateRange, selectedSexFilter, selectedAgeBracketFilter, searchQuery]);

  // 4. FILTERED PROCEDURES IN PERIOD
  const filteredProcedures = useMemo(() => {
    const list: {
      id: string;
      patientId: string;
      patientName: string;
      gender: string;
      age: number;
      procedureName: string;
      price: number;
      date: string;
      invoiceId: string;
    }[] = [];

    invoices.forEach(inv => {
      const dateToCheck = inv.paidAt || inv.createdAt;
      if (!isDateInRange(dateToCheck)) return;
      const patient = patients.find(p => p.id === inv.patientId);

      inv.items.forEach(item => {
        if (item.type === 'procedures' || item.type === 'procedure' as any) {
          if (selectedSexFilter !== 'all' && patient?.gender !== selectedSexFilter) return;
          if (selectedAgeBracketFilter !== 'all' && patient && getAgeBracketId(patient.age) !== selectedAgeBracketFilter) return;

          if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            const matchProc = item.description.toLowerCase().includes(q);
            const matchPatient = (patient?.name || '').toLowerCase().includes(q);
            if (!matchProc && !matchPatient) return;
          }

          list.push({
            id: item.id,
            patientId: inv.patientId,
            patientName: patient?.name || inv.patientName || 'Patient',
            gender: patient?.gender || 'Unknown',
            age: patient?.age ?? 0,
            procedureName: item.description,
            price: item.price * (item.qty || 1),
            date: dateToCheck || '',
            invoiceId: inv.id
          });
        }
      });
    });

    return list;
  }, [invoices, patients, dateRange, selectedSexFilter, selectedAgeBracketFilter, searchQuery]);

  // 5. ATTENDANCE TIME-SERIES AGGREGATIONS (Day / Week / Month)
  const attendanceTimeSeries = useMemo(() => {
    const map = new Map<string, { label: string; total: number; male: number; female: number; under5: number; adults: number }>();

    filteredPatientsSeen.forEach(p => {
      const dateStr = p.registeredAt ? p.registeredAt.split('T')[0] : '2026-08-01';
      let key = dateStr;
      let label = dateStr;

      const d = new Date(dateStr);
      if (aggregation === 'week') {
        const weekNum = Math.ceil(d.getDate() / 7);
        key = `${d.getFullYear()}-M${d.getMonth() + 1}-W${weekNum}`;
        label = `Wk ${weekNum} (${d.toLocaleString('default', { month: 'short' })})`;
      } else if (aggregation === 'month') {
        key = `${d.getFullYear()}-${d.getMonth() + 1}`;
        label = d.toLocaleString('default', { month: 'short', year: 'numeric' });
      }

      if (!map.has(key)) {
        map.set(key, { label, total: 0, male: 0, female: 0, under5: 0, adults: 0 });
      }

      const item = map.get(key)!;
      item.total += 1;
      if (p.gender === 'Male') item.male += 1;
      else if (p.gender === 'Female') item.female += 1;

      if (p.age < 5) item.under5 += 1;
      else item.adults += 1;
    });

    return Array.from(map.values());
  }, [filteredPatientsSeen, aggregation]);

  // 6. MEDICAL DIAGNOSIS MORBIDITY MATRIX (By Age Group and Sex)
  const diagnosisMatrix = useMemo(() => {
    interface DiagRow {
      diagnosis: string;
      under_5_m: number;
      under_5_f: number;
      age_5_14_m: number;
      age_5_14_f: number;
      age_15_24_m: number;
      age_15_24_f: number;
      age_25_49_m: number;
      age_25_49_f: number;
      age_50_64_m: number;
      age_50_64_f: number;
      age_65_plus_m: number;
      age_65_plus_f: number;
      total_male: number;
      total_female: number;
      grand_total: number;
      percentage: number;
      patientEncounters: { id: string; name: string; age: number; gender: string; date: string }[];
    }

    const diagMap = new Map<string, DiagRow>();
    let totalDiagnosesCount = 0;

    filteredConsultations.forEach(c => {
      const patient = patients.find(p => p.id === c.patientId);
      const diagRaw = (c.diagnosis || 'Routine Checkup').trim();
      const diagClean = diagRaw.split('/')[0].split('(')[0].trim() || diagRaw;
      
      const gender = patient?.gender || 'Unknown';
      const age = patient?.age ?? 25;
      const bracket = getAgeBracketId(age);

      totalDiagnosesCount++;

      if (!diagMap.has(diagClean)) {
        diagMap.set(diagClean, {
          diagnosis: diagClean,
          under_5_m: 0,
          under_5_f: 0,
          age_5_14_m: 0,
          age_5_14_f: 0,
          age_15_24_m: 0,
          age_15_24_f: 0,
          age_25_49_m: 0,
          age_25_49_f: 0,
          age_50_64_m: 0,
          age_50_64_f: 0,
          age_65_plus_m: 0,
          age_65_plus_f: 0,
          total_male: 0,
          total_female: 0,
          grand_total: 0,
          percentage: 0,
          patientEncounters: []
        });
      }

      const row = diagMap.get(diagClean)!;
      row.grand_total++;

      if (gender === 'Male') {
        row.total_male++;
        if (bracket === 'under_5') row.under_5_m++;
        else if (bracket === '5_14') row.age_5_14_m++;
        else if (bracket === '15_24') row.age_15_24_m++;
        else if (bracket === '25_49') row.age_25_49_m++;
        else if (bracket === '50_64') row.age_50_64_m++;
        else if (bracket === '65_plus') row.age_65_plus_m++;
      } else if (gender === 'Female') {
        row.total_female++;
        if (bracket === 'under_5') row.under_5_f++;
        else if (bracket === '5_14') row.age_5_14_f++;
        else if (bracket === '15_24') row.age_15_24_f++;
        else if (bracket === '25_49') row.age_25_49_f++;
        else if (bracket === '50_64') row.age_50_64_f++;
        else if (bracket === '65_plus') row.age_65_plus_f++;
      }

      row.patientEncounters.push({
        id: patient?.id || c.patientId,
        name: patient?.name || 'Patient',
        age: age,
        gender: gender,
        date: c.consultedAt || ''
      });
    });

    const entries = Array.from(diagMap.values());
    entries.forEach(e => {
      e.percentage = totalDiagnosesCount > 0 ? (e.grand_total / totalDiagnosesCount) * 100 : 0;
    });

    return entries.sort((a, b) => b.grand_total - a.grand_total);
  }, [filteredConsultations, patients]);

  // 7. LABORATORY SUMMARY & POSITIVITY REPORT
  const labReportsData = useMemo(() => {
    interface LabTestAgg {
      testName: string;
      totalDone: number;
      completed: number;
      pending: number;
      positiveCount: number;
      positivityRate: number;
      malePos: number;
      femalePos: number;
      tests: {
        id: string;
        patientId: string;
        patientName: string;
        age: number;
        gender: string;
        status: string;
        date: string;
        isPositive: boolean;
        resultNotes?: string;
        parameters: { name: string; value: string; range: string; unit: string }[];
      }[];
    }

    const testMap = new Map<string, LabTestAgg>();
    let grandTotalTests = 0;
    let grandTotalPositive = 0;

    filteredLabTests.forEach(l => {
      const patient = patients.find(p => p.id === l.patientId);
      const testTitle = (l.testName || 'Routine Diagnostic').trim();
      const posCheck = isLabTestPositive(l);

      grandTotalTests++;
      if (posCheck.isPositive) grandTotalPositive++;

      if (!testMap.has(testTitle)) {
        testMap.set(testTitle, {
          testName: testTitle,
          totalDone: 0,
          completed: 0,
          pending: 0,
          positiveCount: 0,
          positivityRate: 0,
          malePos: 0,
          femalePos: 0,
          tests: []
        });
      }

      const agg = testMap.get(testTitle)!;
      agg.totalDone++;
      if (l.status === 'completed') agg.completed++;
      else agg.pending++;

      if (posCheck.isPositive) {
        agg.positiveCount++;
        if (patient?.gender === 'Male') agg.malePos++;
        else if (patient?.gender === 'Female') agg.femalePos++;
      }

      agg.tests.push({
        id: l.id,
        patientId: l.patientId,
        patientName: patient?.name || 'Patient',
        age: patient?.age ?? 0,
        gender: patient?.gender || 'Unknown',
        status: l.status,
        date: l.orderedAt || l.completedAt || '',
        isPositive: posCheck.isPositive,
        resultNotes: l.resultNotes || posCheck.reason,
        parameters: l.parameters || []
      });
    });

    const entries = Array.from(testMap.values());
    entries.forEach(e => {
      e.positivityRate = e.totalDone > 0 ? (e.positiveCount / e.totalDone) * 100 : 0;
    });

    return {
      grandTotalTests,
      grandTotalPositive,
      overallPositivityRate: grandTotalTests > 0 ? (grandTotalPositive / grandTotalTests) * 100 : 0,
      breakdown: entries.sort((a, b) => b.totalDone - a.totalDone)
    };
  }, [filteredLabTests, patients]);

  // 8. PROCEDURES SUMMARY
  const proceduresSummary = useMemo(() => {
    interface ProcAgg {
      procedureName: string;
      count: number;
      totalRevenue: number;
      maleCount: number;
      femaleCount: number;
      under5Count: number;
      adultCount: number;
      cases: { patientId: string; patientName: string; gender: string; age: number; date: string; price: number }[];
    }

    const procMap = new Map<string, ProcAgg>();
    let totalCount = 0;
    let totalRevenue = 0;

    filteredProcedures.forEach(p => {
      totalCount++;
      totalRevenue += p.price;

      if (!procMap.has(p.procedureName)) {
        procMap.set(p.procedureName, {
          procedureName: p.procedureName,
          count: 0,
          totalRevenue: 0,
          maleCount: 0,
          femaleCount: 0,
          under5Count: 0,
          adultCount: 0,
          cases: []
        });
      }

      const item = procMap.get(p.procedureName)!;
      item.count++;
      item.totalRevenue += p.price;
      if (p.gender === 'Male') item.maleCount++;
      if (p.gender === 'Female') item.femaleCount++;

      if (p.age < 5) item.under5Count++;
      else item.adultCount++;

      item.cases.push({
        patientId: p.patientId,
        patientName: p.patientName,
        gender: p.gender,
        age: p.age,
        date: p.date,
        price: p.price
      });
    });

    return {
      totalCount,
      totalRevenue,
      breakdown: Array.from(procMap.values()).sort((a, b) => b.count - a.count)
    };
  }, [filteredProcedures]);

  // CSV Export Handler
  const handleExportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    
    if (activeTab === 'diagnosis' || activeTab === 'hmis_matrix') {
      csvContent += 'Diagnosis,Under 5 M,Under 5 F,5-14 M,5-14 F,15-24 M,15-24 F,25-49 M,25-49 F,50-64 M,50-64 F,65+ M,65+ F,Total Male,Total Female,Grand Total,Percentage (%)\n';
      diagnosisMatrix.forEach(d => {
        csvContent += `"${d.diagnosis}",${d.under_5_m},${d.under_5_f},${d.age_5_14_m},${d.age_5_14_f},${d.age_15_24_m},${d.age_15_24_f},${d.age_25_49_m},${d.age_25_49_f},${d.age_50_64_m},${d.age_50_64_f},${d.age_65_plus_m},${d.age_65_plus_f},${d.total_male},${d.total_female},${d.grand_total},${d.percentage.toFixed(1)}%\n`;
      });
    } else if (activeTab === 'laboratory') {
      csvContent += 'Test Name,Total Ordered,Completed,Pending,Positive Tests,Positivity Rate (%),Male Positive,Female Positive\n';
      labReportsData.breakdown.forEach(l => {
        csvContent += `"${l.testName}",${l.totalDone},${l.completed},${l.pending},${l.positiveCount},${l.positivityRate.toFixed(1)}%,${l.malePos},${l.femalePos}\n`;
      });
    } else if (activeTab === 'procedures') {
      csvContent += 'Procedure Name,Count Performed,Total Revenue,Male Patients,Female Patients,Under 5s,Adults\n';
      proceduresSummary.breakdown.forEach(p => {
        csvContent += `"${p.procedureName}",${p.count},${p.totalRevenue},${p.maleCount},${p.femaleCount},${p.under5Count},${p.adultCount}\n`;
      });
    } else {
      csvContent += 'Patient ID,Name,Age,Gender,Registered Date,Diagnosis,Status\n';
      filteredPatientsSeen.forEach(p => {
        const c = consultations.find(x => x.patientId === p.id);
        csvContent += `"${p.id}","${p.name}",${p.age},"${p.gender}","${p.registeredAt}","${c?.diagnosis || 'Routine Checkup'}","${p.status}"\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Clinical_Report_${activeTab}_${period}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 print:space-y-4 print:p-0">
      
      {/* HEADER SECTION (FULL PAGE) */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-xs space-y-4 print:border-none print:shadow-none print:p-0">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="px-3 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-slate-200 text-white dark:text-slate-900 rounded-xl transition-all cursor-pointer flex items-center gap-2 text-xs font-bold shrink-0 shadow-2xs group print:hidden"
                title="Return to Main Admin Dashboard Hub"
              >
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                <span>Back</span>
              </button>
            )}

            <div className="p-3 bg-indigo-100 dark:bg-indigo-950/80 rounded-2xl text-indigo-700 dark:text-indigo-300">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 font-sans tracking-tight">
                  Clinical & Epidemiological Reports
                </h1>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 px-2.5 py-0.5 rounded-full font-mono">
                  HMIS & MOH Ready
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {clinicSettings?.clinicName || 'MediTrack Pro Clinic'} • Disaggregated Patient Attendance, Morbidity (Age & Sex), Lab Positivity & Procedures
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap print:hidden">
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title="Export active report table data as CSV spreadsheet"
            >
              <Download className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
              title="Print clinical reports matrix"
            >
              <Printer className="w-4 h-4" />
              <span>Print Report</span>
            </button>
          </div>
        </div>

        {/* TIME PERIOD & DISAGGREGATION FILTER TOOLBAR */}
        <div className="bg-slate-50 dark:bg-slate-900/70 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            
            {/* Quick Period Selection Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1.5 flex items-center gap-1">
                <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> Reporting Period:
              </span>
              {(
                [
                  { id: 'today', label: 'Today (Day)' },
                  { id: 'this_week', label: 'This Week' },
                  { id: 'last_4_weeks', label: 'Past 4 Weeks (28d)' },
                  { id: 'this_month', label: 'This Month' },
                  { id: 'last_month', label: 'Last Month' },
                  { id: 'ytd', label: 'YTD' },
                  { id: 'custom', label: 'Custom Range' }
                ] as const
              ).map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriod(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    period === p.id
                      ? 'bg-indigo-600 text-white shadow-2xs font-extrabold'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Aggregation Frequency Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Group By:</span>
              <div className="flex items-center bg-white dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700 text-xs">
                {(
                  [
                    { id: 'day', label: 'Daily' },
                    { id: 'week', label: 'Weekly' },
                    { id: 'month', label: 'Monthly' }
                  ] as const
                ).map(agg => (
                  <button
                    key={agg.id}
                    type="button"
                    onClick={() => setAggregation(agg.id)}
                    className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
                      aggregation === agg.id
                        ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {agg.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Custom Date Range Pickers (Visible when custom period selected) */}
          {period === 'custom' && (
            <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs animate-in fade-in duration-100">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-600 dark:text-slate-300">From Date:</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-800 dark:text-slate-200"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-600 dark:text-slate-300">To Date:</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-800 dark:text-slate-200"
                />
              </div>
              <span className="text-xs text-slate-500 font-mono">
                {customStartDate && customEndDate 
                  ? `Reporting Window: ${new Date(customStartDate).toLocaleDateString('en-GB')} – ${new Date(customEndDate).toLocaleDateString('en-GB')}` 
                  : 'Select bounds'}
              </span>
            </div>
          )}

          {/* Demographic & Search Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter diagnosis, test, patient name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs w-60 sm:w-72 focus:outline-indigo-500 text-slate-800 dark:text-slate-200"
                />
              </div>

              {/* Sex Filter */}
              <select
                value={selectedSexFilter}
                onChange={(e) => setSelectedSexFilter(e.target.value as any)}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-indigo-500"
              >
                <option value="all">All Genders / Sex</option>
                <option value="Male">Male Only</option>
                <option value="Female">Female Only</option>
              </select>

              {/* Age Bracket Filter */}
              <select
                value={selectedAgeBracketFilter}
                onChange={(e) => setSelectedAgeBracketFilter(e.target.value)}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-indigo-500"
              >
                <option value="all">All Age Brackets</option>
                {AGE_BRACKETS.map(b => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>

              {(selectedSexFilter !== 'all' || selectedAgeBracketFilter !== 'all' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSexFilter('all');
                    setSelectedAgeBracketFilter('all');
                    setSearchQuery('');
                  }}
                  className="text-xs text-rose-600 dark:text-rose-400 font-bold hover:underline ml-1"
                >
                  Clear Filters
                </button>
              )}
            </div>

            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Active Scope: <strong className="text-indigo-600 dark:text-indigo-400">{filteredPatientsSeen.length}</strong> Patients Seen • <strong className="text-purple-600 dark:text-purple-400">{filteredConsultations.length}</strong> Consults
            </div>
          </div>
        </div>

        {/* REPORT SUB-TABS NAVIGATION */}
        <div className="flex border-b border-slate-200 dark:border-slate-700 gap-1.5 overflow-x-auto print:hidden">
          {[
            { id: 'attendance', label: '1. Patient Attendance & Volume', icon: Users, count: filteredPatientsSeen.length },
            { id: 'diagnosis', label: '2. Medical Diagnosis by Age & Sex', icon: Stethoscope, count: diagnosisMatrix.length },
            { id: 'laboratory', label: '3. Laboratory Tests & Positives', icon: FlaskConical, count: filteredLabTests.length },
            { id: 'procedures', label: '4. Clinical Procedures Done', icon: Scissors, count: filteredProcedures.length },
            { id: 'hmis_matrix', label: '5. HMIS Morbidity Matrix (Print/MOH)', icon: FileText }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-3 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 shrink-0 border-b-2 cursor-pointer ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/40'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* EXECUTIVE SUMMARY KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono print:grid-cols-4 print:gap-2">
        <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xs">
          <div className="flex justify-between items-start">
            <span className="text-[11px] text-sky-800 dark:text-sky-300 font-sans font-bold uppercase tracking-wider">
              Total Patients Seen
            </span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <span className="text-3xl font-black text-slate-900 dark:text-slate-100 mt-2 block">
            {filteredPatientsSeen.length}
          </span>
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-sans mt-2 pt-2 border-t border-slate-100 dark:border-slate-700">
            <span>M: {filteredPatientsSeen.filter(p => p.gender === 'Male').length}</span>
            <span>F: {filteredPatientsSeen.filter(p => p.gender === 'Female').length}</span>
            <span className="font-bold text-sky-700 dark:text-sky-400">
              U5: {filteredPatientsSeen.filter(p => p.age < 5).length}
            </span>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xs">
          <div className="flex justify-between items-start">
            <span className="text-[11px] text-indigo-800 dark:text-indigo-300 font-sans font-bold uppercase tracking-wider">
              Consultations Logged
            </span>
            <Stethoscope className="w-4 h-4 text-indigo-600" />
          </div>
          <span className="text-3xl font-black text-slate-900 dark:text-slate-100 mt-2 block">
            {filteredConsultations.length}
          </span>
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-sans mt-2 pt-2 border-t border-slate-100 dark:border-slate-700">
            <span>Unique Diagnoses:</span>
            <span className="font-bold text-indigo-700 dark:text-indigo-400 font-mono">
              {diagnosisMatrix.length} Categories
            </span>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xs">
          <div className="flex justify-between items-start">
            <span className="text-[11px] text-fuchsia-800 dark:text-fuchsia-300 font-sans font-bold uppercase tracking-wider">
              Lab Tests & Positivity
            </span>
            <FlaskConical className="w-4 h-4 text-fuchsia-600" />
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-slate-900 dark:text-slate-100">
              {labReportsData.grandTotalTests}
            </span>
            <span className="text-xs font-bold text-rose-600 font-mono">
              ({labReportsData.grandTotalPositive} Positives)
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-sans mt-2 pt-2 border-t border-slate-100 dark:border-slate-700">
            <span>Overall Positivity:</span>
            <span className={`font-bold font-mono ${
              labReportsData.overallPositivityRate > 40 ? 'text-rose-600' : 'text-emerald-600'
            }`}>
              {labReportsData.overallPositivityRate.toFixed(1)}% Rate
            </span>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xs">
          <div className="flex justify-between items-start">
            <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-sans font-bold uppercase tracking-wider">
              Procedures & Minor Surgeries
            </span>
            <Scissors className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-3xl font-black text-slate-900 dark:text-slate-100 mt-2 block">
            {proceduresSummary.totalCount}
          </span>
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-sans mt-2 pt-2 border-t border-slate-100 dark:border-slate-700">
            <span>Procedure Revenue:</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400 font-mono">
              {currency} {proceduresSummary.totalRevenue.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* DYNAMIC TAB BODY */}
      <div className="space-y-6">
        
        {/* ========================================================================= */}
        {/* TAB 1: ATTENDANCE & 4-WEEK PATIENT ENCOUNTERS */}
        {/* ========================================================================= */}
        {activeTab === 'attendance' && (
          <div className="space-y-6">
            
            {/* Chart: Patient Attendance Volume Trend */}
            <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                    Patient Encounters & Attendance Timeline ({aggregation.toUpperCase()})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Disaggregated by Gender and Age cohorts across the selected timeframe
                  </p>
                </div>
                <span className="text-xs font-mono bg-indigo-50 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 px-3 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800">
                  {filteredPatientsSeen.length} Encounters
                </span>
              </div>

              {attendanceTimeSeries.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={attendanceTimeSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#1e293b', 
                          color: '#fff', 
                          borderRadius: '8px', 
                          fontSize: '12px',
                          border: 'none'
                        }} 
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                      <Bar dataKey="male" name="Male Patients" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="female" name="Female Patients" fill="#ec4899" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="under5" name="Under 5s (<5 yrs)" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="py-12 text-center text-slate-400 text-xs font-mono">
                  No patient attendance recorded in the selected period.
                </div>
              )}
            </div>

            {/* Detailed Table: Encounters List */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Patient Encounters List ({filteredPatientsSeen.length} Records)
                </h4>
                <span className="text-xs text-slate-500 font-mono">
                  Period: {period.replace('_', ' ')}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700 font-mono">
                    <tr>
                      <th className="p-3">Patient Name / ID</th>
                      <th className="p-3">Age / Sex</th>
                      <th className="p-3">Age Cohort</th>
                      <th className="p-3">Diagnosis / Chief Complaint</th>
                      <th className="p-3">Registration Date</th>
                      <th className="p-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-slate-700 dark:text-slate-300 font-mono">
                    {filteredPatientsSeen.map((p) => {
                      const consult = consultations.find(c => c.patientId === p.id);
                      return (
                        <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                          <td className="p-3 font-bold font-sans text-slate-900 dark:text-slate-100">
                            {p.name} <span className="text-[10px] text-slate-500 font-mono">({p.id})</span>
                          </td>
                          <td className="p-3">
                            <span className="font-bold">{p.age} yrs</span> • {p.gender}
                          </td>
                          <td className="p-3 font-sans">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                              {getAgeBracketLabel(p.age)}
                            </span>
                          </td>
                          <td className="p-3 font-sans max-w-xs truncate">
                            {consult?.diagnosis || 'Routine Triage / Consultation'}
                          </td>
                          <td className="p-3 text-slate-500">
                            {p.registeredAt ? new Date(p.registeredAt).toLocaleDateString('en-GB') : '-'}
                          </td>
                          <td className="p-3 text-right font-sans">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              {p.status.replace('_', ' ')}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: MEDICAL DIAGNOSIS MORBIDITY MATRIX (By Age & Sex) */}
        {/* ========================================================================= */}
        {activeTab === 'diagnosis' && (
          <div className="space-y-6">
            
            {/* Top Morbidity Diagnoses Chart */}
            <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-indigo-600" />
                    Top Morbidity Diagnoses & Disease Burden
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Distribution of clinical diagnoses across Male and Female patient populations
                  </p>
                </div>
                <span className="text-xs font-mono bg-indigo-50 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 px-3 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800">
                  {diagnosisMatrix.length} Disease Categories
                </span>
              </div>

              {diagnosisMatrix.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart 
                      data={diagnosisMatrix.slice(0, 8)} 
                      layout="vertical"
                      margin={{ top: 5, right: 20, left: 80, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis dataKey="diagnosis" type="category" tick={{ fontSize: 11 }} width={90} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#1e293b', 
                          color: '#fff', 
                          borderRadius: '8px', 
                          fontSize: '12px',
                          border: 'none'
                        }} 
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '5px' }} />
                      <Bar dataKey="total_male" name="Male Cases" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="total_female" name="Female Cases" fill="#ec4899" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="py-12 text-center text-slate-400 text-xs font-mono">
                  No clinical diagnoses recorded in this period.
                </div>
              )}
            </div>

            {/* Disaggregated Morbidity Matrix Table (Age & Sex) */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    Clinical Diagnosis by Age & Sex Disaggregation (MOH Standard)
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Click any diagnosis row to view full patient encounters
                  </p>
                </div>
                <span className="text-xs text-indigo-600 dark:text-indigo-400 font-mono font-bold">
                  Total Cases: {filteredConsultations.length}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse font-mono">
                  <thead className="bg-slate-100 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700 text-[11px]">
                    <tr>
                      <th className="p-2.5 font-sans" rowSpan={2}>Diagnosis / Morbidity</th>
                      <th className="p-2 text-center border-l border-slate-200 dark:border-slate-700 bg-sky-50 dark:bg-sky-950/30" colSpan={2}>&lt; 5 Years</th>
                      <th className="p-2 text-center border-l border-slate-200 dark:border-slate-700 bg-blue-50 dark:bg-blue-950/30" colSpan={2}>5 – 14 Yrs</th>
                      <th className="p-2 text-center border-l border-slate-200 dark:border-slate-700 bg-indigo-50 dark:bg-indigo-950/30" colSpan={2}>15 – 24 Yrs</th>
                      <th className="p-2 text-center border-l border-slate-200 dark:border-slate-700 bg-purple-50 dark:bg-purple-950/30" colSpan={2}>25 – 49 Yrs</th>
                      <th className="p-2 text-center border-l border-slate-200 dark:border-slate-700 bg-amber-50 dark:bg-amber-950/30" colSpan={2}>50 – 64 Yrs</th>
                      <th className="p-2 text-center border-l border-slate-200 dark:border-slate-700 bg-rose-50 dark:bg-rose-950/30" colSpan={2}>65+ Yrs</th>
                      <th className="p-2 text-center border-l border-slate-200 dark:border-slate-700" colSpan={2}>Total by Sex</th>
                      <th className="p-2.5 text-right font-sans border-l border-slate-200 dark:border-slate-700" rowSpan={2}>Grand Total</th>
                    </tr>
                    <tr className="border-b border-slate-200 dark:border-slate-700 text-[10px]">
                      <th className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700 text-blue-600">M</th>
                      <th className="p-1.5 text-center text-pink-600">F</th>
                      <th className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700 text-blue-600">M</th>
                      <th className="p-1.5 text-center text-pink-600">F</th>
                      <th className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700 text-blue-600">M</th>
                      <th className="p-1.5 text-center text-pink-600">F</th>
                      <th className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700 text-blue-600">M</th>
                      <th className="p-1.5 text-center text-pink-600">F</th>
                      <th className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700 text-blue-600">M</th>
                      <th className="p-1.5 text-center text-pink-600">F</th>
                      <th className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700 text-blue-600">M</th>
                      <th className="p-1.5 text-center text-pink-600">F</th>
                      <th className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700 text-blue-600 font-bold">Total M</th>
                      <th className="p-1.5 text-center text-pink-600 font-bold">Total F</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-slate-700 dark:text-slate-300">
                    {diagnosisMatrix.map((d) => {
                      const isDrilled = drilldownDiagnosis === d.diagnosis;
                      return (
                        <React.Fragment key={d.diagnosis}>
                          <tr 
                            onClick={() => setDrilldownDiagnosis(isDrilled ? null : d.diagnosis)}
                            className="hover:bg-indigo-50/50 dark:hover:bg-indigo-950/20 cursor-pointer transition-colors"
                          >
                            <td className="p-2.5 font-bold font-sans text-slate-900 dark:text-slate-100 flex items-center justify-between gap-2">
                              <span>{d.diagnosis}</span>
                              <span className="text-[10px] text-slate-400 font-mono">({d.percentage.toFixed(1)}%)</span>
                            </td>
                            <td className="p-2 text-center border-l border-slate-100 dark:border-slate-800">{d.under_5_m || '-'}</td>
                            <td className="p-2 text-center">{d.under_5_f || '-'}</td>
                            <td className="p-2 text-center border-l border-slate-100 dark:border-slate-800">{d.age_5_14_m || '-'}</td>
                            <td className="p-2 text-center">{d.age_5_14_f || '-'}</td>
                            <td className="p-2 text-center border-l border-slate-100 dark:border-slate-800">{d.age_15_24_m || '-'}</td>
                            <td className="p-2 text-center">{d.age_15_24_f || '-'}</td>
                            <td className="p-2 text-center border-l border-slate-100 dark:border-slate-800">{d.age_25_49_m || '-'}</td>
                            <td className="p-2 text-center">{d.age_25_49_f || '-'}</td>
                            <td className="p-2 text-center border-l border-slate-100 dark:border-slate-800">{d.age_50_64_m || '-'}</td>
                            <td className="p-2 text-center">{d.age_50_64_f || '-'}</td>
                            <td className="p-2 text-center border-l border-slate-100 dark:border-slate-800">{d.age_65_plus_m || '-'}</td>
                            <td className="p-2 text-center">{d.age_65_plus_f || '-'}</td>
                            <td className="p-2 text-center font-bold border-l border-slate-100 dark:border-slate-800 text-blue-600">{d.total_male}</td>
                            <td className="p-2 text-center font-bold text-pink-600">{d.total_female}</td>
                            <td className="p-2.5 text-right font-black text-slate-900 dark:text-slate-100 border-l border-slate-100 dark:border-slate-800">
                              {d.grand_total}
                            </td>
                          </tr>

                          {/* Drill-down Encounter Drawer */}
                          {isDrilled && (
                            <tr className="bg-slate-50 dark:bg-slate-900/60 font-sans">
                              <td colSpan={16} className="p-4 border-l-4 border-indigo-600">
                                <div className="space-y-2">
                                  <div className="flex justify-between items-center">
                                    <h5 className="font-bold text-xs text-indigo-900 dark:text-indigo-300">
                                      Patient Encounters for Diagnosis: &ldquo;{d.diagnosis}&rdquo; ({d.patientEncounters.length} patients)
                                    </h5>
                                    <button 
                                      type="button" 
                                      onClick={(e) => { e.stopPropagation(); setDrilldownDiagnosis(null); }}
                                      className="text-xs text-slate-400 hover:text-slate-600"
                                    >
                                      Close details
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 font-mono text-xs">
                                    {d.patientEncounters.map((pe, idx) => (
                                      <div key={idx} className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex justify-between items-center">
                                        <div>
                                          <span className="font-bold font-sans text-slate-900 dark:text-slate-100">{pe.name}</span>
                                          <span className="text-[10px] text-slate-500 block">{pe.age} yrs • {pe.gender} ({getAgeBracketLabel(pe.age)})</span>
                                        </div>
                                        <span className="text-[10px] text-slate-400">
                                          {pe.date ? new Date(pe.date).toLocaleDateString('en-GB') : '-'}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: LABORATORY TESTS & POSITIVITY RATE REPORT */}
        {/* ========================================================================= */}
        {activeTab === 'laboratory' && (
          <div className="space-y-6">
            
            {/* Laboratory Positivity Rate Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
              <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xs">
                <span className="text-xs font-bold font-sans text-slate-500 uppercase tracking-wider block">
                  Total Specimens Tested
                </span>
                <span className="text-3xl font-black text-slate-900 dark:text-slate-100 mt-1 block">
                  {labReportsData.grandTotalTests}
                </span>
                <span className="text-xs text-slate-500 font-sans mt-1 block">
                  {labReportsData.breakdown.length} Diagnostic Profiles active
                </span>
              </div>

              <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xs">
                <span className="text-xs font-bold font-sans text-rose-600 uppercase tracking-wider block">
                  Positive Pathogen / Findings
                </span>
                <span className="text-3xl font-black text-rose-600 mt-1 block">
                  {labReportsData.grandTotalPositive}
                </span>
                <span className="text-xs text-slate-500 font-sans mt-1 block">
                  Confirmed infections & reactive findings
                </span>
              </div>

              <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xs">
                <span className="text-xs font-bold font-sans text-indigo-600 uppercase tracking-wider block">
                  Overall Lab Positivity Rate
                </span>
                <span className="text-3xl font-black text-indigo-600 mt-1 block">
                  {labReportsData.overallPositivityRate.toFixed(1)}%
                </span>
                <span className="text-xs text-slate-500 font-sans mt-1 block">
                  Positive to total test ratio
                </span>
              </div>
            </div>

            {/* Diagnostic Profile Breakdown Table */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Diagnostic Investigations & Positivity Surveillance
                </h4>
                <span className="text-xs text-slate-500 font-mono">
                  {labReportsData.breakdown.length} Test Profiles
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse font-mono">
                  <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-3 font-sans">Lab Investigation Profile</th>
                      <th className="p-3 text-center">Total Tests</th>
                      <th className="p-3 text-center">Completed</th>
                      <th className="p-3 text-center text-rose-600">Positive Count</th>
                      <th className="p-3 text-center">Positivity Rate (%)</th>
                      <th className="p-3 text-center">Male Pos</th>
                      <th className="p-3 text-center">Female Pos</th>
                      <th className="p-3 text-right font-sans">Surveillance Flag</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-slate-700 dark:text-slate-300">
                    {labReportsData.breakdown.map((l) => (
                      <tr key={l.testName} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                        <td className="p-3 font-bold font-sans text-slate-900 dark:text-slate-100">
                          {l.testName}
                        </td>
                        <td className="p-3 text-center font-bold">{l.totalDone}</td>
                        <td className="p-3 text-center text-emerald-600">{l.completed}</td>
                        <td className="p-3 text-center font-bold text-rose-600">{l.positiveCount}</td>
                        <td className="p-3 text-center font-bold">
                          <div className="flex items-center justify-center gap-2">
                            <span>{l.positivityRate.toFixed(1)}%</span>
                            <div className="w-12 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                              <div 
                                className={`h-full ${l.positivityRate > 50 ? 'bg-rose-500' : 'bg-indigo-500'}`} 
                                style={{ width: `${Math.min(l.positivityRate, 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="p-3 text-center text-blue-600">{l.malePos}</td>
                        <td className="p-3 text-center text-pink-600">{l.femalePos}</td>
                        <td className="p-3 text-right font-sans">
                          {l.positivityRate > 50 ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                              High Positive Alert
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                              Routine Track
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: CLINICAL PROCEDURES DONE */}
        {/* ========================================================================= */}
        {activeTab === 'procedures' && (
          <div className="space-y-6">
            
            {/* Procedures Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
              <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xs">
                <span className="text-xs font-bold font-sans text-slate-500 uppercase tracking-wider block">
                  Total Interventions
                </span>
                <span className="text-3xl font-black text-slate-900 dark:text-slate-100 mt-1 block">
                  {proceduresSummary.totalCount}
                </span>
                <span className="text-xs text-slate-500 font-sans mt-1 block">Minor surgeries & therapies</span>
              </div>

              <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xs">
                <span className="text-xs font-bold font-sans text-emerald-600 uppercase tracking-wider block">
                  Procedure Billing Total
                </span>
                <span className="text-3xl font-black text-emerald-600 mt-1 block">
                  {currency} {proceduresSummary.totalRevenue.toLocaleString()}
                </span>
                <span className="text-xs text-slate-500 font-sans mt-1 block">Invoiced clinical services</span>
              </div>

              <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xs">
                <span className="text-xs font-bold font-sans text-blue-600 uppercase tracking-wider block">
                  Male Patients
                </span>
                <span className="text-3xl font-black text-blue-600 mt-1 block">
                  {proceduresSummary.breakdown.reduce((s, x) => s + x.maleCount, 0)}
                </span>
                <span className="text-xs text-slate-500 font-sans mt-1 block">Male interventions</span>
              </div>

              <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xs">
                <span className="text-xs font-bold font-sans text-pink-600 uppercase tracking-wider block">
                  Female Patients
                </span>
                <span className="text-3xl font-black text-pink-600 mt-1 block">
                  {proceduresSummary.breakdown.reduce((s, x) => s + x.femaleCount, 0)}
                </span>
                <span className="text-xs text-slate-500 font-sans mt-1 block">Female interventions</span>
              </div>
            </div>

            {/* Procedures Table */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Minor Surgical Procedures & Interventions Performed
                </h4>
                <span className="text-xs text-slate-500 font-mono">
                  {proceduresSummary.breakdown.length} Procedure Types
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse font-mono">
                  <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-3 font-sans">Procedure / Service Description</th>
                      <th className="p-3 text-center">Count Done</th>
                      <th className="p-3 text-center">Male Patients</th>
                      <th className="p-3 text-center">Female Patients</th>
                      <th className="p-3 text-center">Under 5s</th>
                      <th className="p-3 text-center">Adults (5+)</th>
                      <th className="p-3 text-right font-sans">Total Revenue ({currency})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-slate-700 dark:text-slate-300">
                    {proceduresSummary.breakdown.map((p) => (
                      <tr key={p.procedureName} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                        <td className="p-3 font-bold font-sans text-slate-900 dark:text-slate-100">
                          {p.procedureName}
                        </td>
                        <td className="p-3 text-center font-bold text-indigo-600">{p.count}</td>
                        <td className="p-3 text-center text-blue-600">{p.maleCount}</td>
                        <td className="p-3 text-center text-pink-600">{p.femaleCount}</td>
                        <td className="p-3 text-center">{p.under5Count}</td>
                        <td className="p-3 text-center">{p.adultCount}</td>
                        <td className="p-3 text-right font-bold text-emerald-600 font-mono">
                          {currency} {p.totalRevenue.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: HMIS 711 MORBIDITY MATRIX (Print & MOH Regulatory Format) */}
        {/* ========================================================================= */}
        {activeTab === 'hmis_matrix' && (
          <div className="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-2xl border border-slate-300 dark:border-slate-700 shadow-sm space-y-6 print:border-none print:shadow-none print:p-0">
            
            {/* Ministry of Health Header */}
            <div className="text-center border-b-2 border-slate-900 dark:border-slate-100 pb-4 space-y-1">
              <span className="text-[10px] font-mono font-bold tracking-widest uppercase text-slate-500">
                Official HMIS Form 711 • Primary Healthcare Outpatient Summary
              </span>
              <h2 className="text-lg sm:text-xl font-bold uppercase tracking-tight text-slate-900 dark:text-slate-100">
                {clinicSettings?.clinicName || 'MediTrack Pro Clinic'}
              </h2>
              <p className="text-xs font-mono text-slate-600 dark:text-slate-400">
                Reporting Period: <strong className="text-slate-900 dark:text-slate-100">{period.toUpperCase().replace('_', ' ')}</strong> ({dateRange.start.toLocaleDateString('en-GB')} – {dateRange.end.toLocaleDateString('en-GB')}) • Facility Code: MW-HLTH-{clinicSettings?.patientIdPrefix || '042'}
              </p>
            </div>

            {/* Section 1: Morbidity & Diagnosis Matrix */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-slate-100">
                Part I: Outpatient Disease Morbidity Matrix (Standard Age & Sex Stratification)
              </h4>
              <div className="border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs border-collapse font-mono">
                  <thead className="bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold border-b border-slate-300 text-[10px]">
                    <tr>
                      <th className="p-2 border-r border-slate-300 font-sans" rowSpan={2}>Disease / Condition</th>
                      <th className="p-1 text-center border-r border-slate-300" colSpan={2}>&lt; 5 Yrs</th>
                      <th className="p-1 text-center border-r border-slate-300" colSpan={2}>5-14 Yrs</th>
                      <th className="p-1 text-center border-r border-slate-300" colSpan={2}>15-49 Yrs</th>
                      <th className="p-1 text-center border-r border-slate-300" colSpan={2}>50+ Yrs</th>
                      <th className="p-2 text-right font-sans" rowSpan={2}>Total</th>
                    </tr>
                    <tr className="border-b border-slate-300 text-[9px]">
                      <th className="p-1 text-center border-r border-slate-300">M</th>
                      <th className="p-1 text-center border-r border-slate-300">F</th>
                      <th className="p-1 text-center border-r border-slate-300">M</th>
                      <th className="p-1 text-center border-r border-slate-300">F</th>
                      <th className="p-1 text-center border-r border-slate-300">M</th>
                      <th className="p-1 text-center border-r border-slate-300">F</th>
                      <th className="p-1 text-center border-r border-slate-300">M</th>
                      <th className="p-1 text-center border-r border-slate-300">F</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700 text-[11px]">
                    {diagnosisMatrix.map((d, i) => (
                      <tr key={d.diagnosis} className={i % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50/50 dark:bg-slate-900/30'}>
                        <td className="p-2 font-sans font-bold text-slate-900 dark:text-slate-100 border-r border-slate-200">
                          {i + 1}. {d.diagnosis}
                        </td>
                        <td className="p-1 text-center border-r border-slate-200">{d.under_5_m || '-'}</td>
                        <td className="p-1 text-center border-r border-slate-200">{d.under_5_f || '-'}</td>
                        <td className="p-1 text-center border-r border-slate-200">{d.age_5_14_m || '-'}</td>
                        <td className="p-1 text-center border-r border-slate-200">{d.age_5_14_f || '-'}</td>
                        <td className="p-1 text-center border-r border-slate-200">{d.age_15_24_m + d.age_25_49_m || '-'}</td>
                        <td className="p-1 text-center border-r border-slate-200">{d.age_15_24_f + d.age_25_49_f || '-'}</td>
                        <td className="p-1 text-center border-r border-slate-200">{d.age_50_64_m + d.age_65_plus_m || '-'}</td>
                        <td className="p-1 text-center border-r border-slate-200">{d.age_50_64_f + d.age_65_plus_f || '-'}</td>
                        <td className="p-2 text-right font-bold text-slate-900 dark:text-slate-100">{d.grand_total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 2: Diagnostic Laboratory Positivity Matrix */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-slate-100">
                Part II: Laboratory Disease Surveillance & Positivity Matrix
              </h4>
              <div className="border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs border-collapse font-mono">
                  <thead className="bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold border-b border-slate-300 text-[10px]">
                    <tr>
                      <th className="p-2 border-r border-slate-300 font-sans">Lab Test Profile</th>
                      <th className="p-1.5 text-center border-r border-slate-300">Specimens Tested</th>
                      <th className="p-1.5 text-center border-r border-slate-300">Positive Findings</th>
                      <th className="p-1.5 text-center border-r border-slate-300">Positivity %</th>
                      <th className="p-1.5 text-center border-r border-slate-300">Male Pos</th>
                      <th className="p-1.5 text-center border-r border-slate-300">Female Pos</th>
                      <th className="p-2 text-right">MOH Surveillance Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700 text-[11px]">
                    {labReportsData.breakdown.map((l, i) => (
                      <tr key={l.testName} className={i % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50/50 dark:bg-slate-900/30'}>
                        <td className="p-2 font-sans font-bold text-slate-900 dark:text-slate-100 border-r border-slate-200">
                          {l.testName}
                        </td>
                        <td className="p-1.5 text-center border-r border-slate-200">{l.totalDone}</td>
                        <td className="p-1.5 text-center border-r border-slate-200 font-bold text-rose-600">{l.positiveCount}</td>
                        <td className="p-1.5 text-center border-r border-slate-200 font-bold">{l.positivityRate.toFixed(1)}%</td>
                        <td className="p-1.5 text-center border-r border-slate-200 text-blue-600">{l.malePos}</td>
                        <td className="p-1.5 text-center border-r border-slate-200 text-pink-600">{l.femalePos}</td>
                        <td className="p-2 text-right font-sans text-[10px] text-slate-500">
                          {l.testName.toLowerCase().includes('malaria') ? 'Endemic Vector Alert' : 'Standard Routine'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Signatures & Certification Footer */}
            <div className="pt-8 grid grid-cols-2 gap-8 text-xs border-t border-slate-300 dark:border-slate-700">
              <div>
                <p className="font-bold text-slate-800 dark:text-slate-200">Compiled by: Clinical Officer / Records In-Charge</p>
                <div className="border-b border-slate-400 mt-6 w-48"></div>
                <p className="text-[10px] text-slate-500 font-mono mt-1">Signature & Date</p>
              </div>
              <div>
                <p className="font-bold text-slate-800 dark:text-slate-200">Approved by: Medical Superintendent / Director</p>
                <div className="border-b border-slate-400 mt-6 w-48"></div>
                <p className="text-[10px] text-slate-500 font-mono mt-1">Official Facility Stamp & Date</p>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
