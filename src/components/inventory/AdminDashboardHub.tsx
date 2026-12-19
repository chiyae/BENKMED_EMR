import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  DatabaseBackup,
  DollarSign,
  Package,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import {
  ClinicSettings,
  Consultation,
  FinancialTransaction,
  InsuranceProvider,
  InventoryItem,
  InventoryTransfer,
  Invoice,
  LabTest,
  LocalPurchaseOrder,
  Patient,
  PaymentMethodConfig,
  StaffMember,
  StaffUser,
} from '../../types';
import { ClinicSettingsTab } from '../ClinicSettingsView';

export type AdminDashboardTargetTab =
  | 'dashboard'
  | 'patients'
  | 'inventory_list'
  | 'transfers'
  | 'procurement'
  | 'lpos'
  | 'vendors'
  | 'stocktake'
  | 'reports'
  | 'clinical_reports'
  | 'payroll'
  | 'expenses'
  | 'add_item'
  | 'settings';

interface AuditSummaryState {
  totalCount: number;
  latestActorName: string | null;
  latestEventType: string | null;
  latestCreatedAt: string | null;
}

interface AdminDashboardHubProps {
  clinicSettings?: ClinicSettings;
  inventory: InventoryItem[];
  lowStockItems: InventoryItem[];
  transfers: InventoryTransfer[];
  lpos: LocalPurchaseOrder[];
  patients: Patient[];
  consultations: Consultation[];
  labTests: LabTest[];
  invoices: Invoice[];
  transactions: FinancialTransaction[];
  staffMembers: StaffMember[];
  staffUsers: StaffUser[];
  activeInsuranceProviders: InsuranceProvider[];
  paymentMethods?: PaymentMethodConfig[];
  vendorsCount?: number;
  currency: string;
  onNavigateTab: (tab: AdminDashboardTargetTab) => void;
  onNavigateSetupSubTab: (subTab: ClinicSettingsTab) => void;
  onCreateLowStockLpo: () => void;
  onReviewExpiryList: () => void;
  onOpenBilling?: () => void;
  onOpenAuditModal: () => void;
  onOpenBackupModal: () => void;
  auditRefreshKey?: boolean;
}

const NEAR_EXPIRY_DAYS = 90;
const BACKUP_OVERDUE_MS = 24 * 60 * 60 * 1000;

function formatRelativeTimeAgo(isoDate?: string | null): string {
  if (!isoDate) return 'Never recorded';
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return 'Never recorded';
  const diffMs = Math.max(0, Date.now() - ts);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return days === 1 ? '1 day ago' : `${days} days ago`;
}

export function getNearExpiryItems(inventory: InventoryItem[], windowDays = NEAR_EXPIRY_DAYS) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return inventory
    .map((item) => {
      if (!item.expiryDate) return null;
      const exp = new Date(item.expiryDate);
      if (Number.isNaN(exp.getTime())) return null;
      const daysRemaining = Math.ceil((exp.getTime() - startOfToday) / (1000 * 60 * 60 * 24));
      if (daysRemaining > windowDays) return null;
      return { item, daysRemaining };
    })
    .filter((entry): entry is { item: InventoryItem; daysRemaining: number } => entry !== null)
    .sort((a, b) => a.daysRemaining - b.daysRemaining);
}

export const AdminDashboardHub: React.FC<AdminDashboardHubProps> = ({
  clinicSettings,
  inventory,
  lowStockItems,
  transfers,
  lpos,
  patients,
  consultations,
  labTests,
  invoices,
  transactions,
  staffMembers,
  staffUsers,
  activeInsuranceProviders,
  paymentMethods,
  vendorsCount = 0,
  currency,
  onNavigateTab,
  onNavigateSetupSubTab,
  onCreateLowStockLpo,
  onReviewExpiryList,
  onOpenBilling,
  onOpenAuditModal,
  onOpenBackupModal,
  auditRefreshKey,
}) => {
  const [auditSummary, setAuditSummary] = useState<AuditSummaryState | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch('/api/auth/audit-logs?limit=1')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.success) return;
        const latest = Array.isArray(data.logs) && data.logs.length > 0 ? data.logs[0] : null;
        setAuditSummary({
          totalCount: typeof data.totalCount === 'number' ? data.totalCount : (data.logs?.length ?? 0),
          latestActorName: latest?.actorName || null,
          latestEventType: latest?.eventType || null,
          latestCreatedAt: latest?.createdAt || null,
        });
      })
      .catch(() => {
        // Non-blocking fallback when offline or restricted
      });
    return () => {
      active = false;
    };
  }, [auditRefreshKey, clinicSettings?.lastBackupAt]);

  // 1. Unified Stock Alerts (Live DB)
  const nearExpiryItems = useMemo(() => getNearExpiryItems(inventory, NEAR_EXPIRY_DAYS), [inventory]);
  const pendingTransfers = useMemo(() => transfers.filter((t) => t.status === 'pending'), [transfers]);
  const openLposCount = useMemo(
    () => lpos.filter((l) => l.status === 'draft' || l.status === 'issued').length,
    [lpos]
  );

  // 2. Clinic Setup 5-Step Progress (Live DB)
  const setupChecklist = useMemo(() => {
    const steps: Array<{ key: ClinicSettingsTab; label: string; done: boolean }> = [
      {
        key: 'general',
        label: 'branding & contact',
        done: Boolean(
          clinicSettings?.clinicName?.trim() &&
            (clinicSettings?.clinicPhone?.trim() || clinicSettings?.clinicAddress?.trim())
        ),
      },
      {
        key: 'users',
        label: 'users',
        done: staffUsers.length > 1,
      },
      {
        key: 'catalogues',
        label: 'catalogues',
        done: inventory.length > 0,
      },
      {
        key: 'insurance',
        label: 'insurance schemes',
        done: activeInsuranceProviders.length > 0,
      },
      {
        key: 'payments',
        label: 'payment methods',
        done: (paymentMethods?.filter((m) => m.enabled).length ?? 0) > 0,
      },
    ];
    const completed = steps.filter((s) => s.done).length;
    const missing = steps.filter((s) => !s.done);
    return {
      completed,
      total: steps.length,
      pct: Math.round((completed / steps.length) * 100),
      missing,
      firstMissingTab: missing[0]?.key || 'general',
    };
  }, [clinicSettings, staffUsers.length, inventory.length, activeInsuranceProviders.length, paymentMethods]);

  // 3. Finance Today vs Yesterday Comparison (Live DB transactions)
  const financeMetrics = useMemo(() => {
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);
    const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const yesterdayKey = yest.toISOString().slice(0, 10);

    let todayRevenue = 0;
    let yesterdayRevenue = 0;
    let todayCount = 0;

    for (const tx of transactions) {
      if (tx.isVoided || tx.type !== 'income') continue;
      const d = (tx.date || '').slice(0, 10);
      if (d === todayKey) {
        todayRevenue += tx.amount;
        todayCount += 1;
      } else if (d === yesterdayKey) {
        yesterdayRevenue += tx.amount;
      }
    }

    let comparisonText = 'No income logged yesterday';
    let trendTone: 'up' | 'down' | 'neutral' = 'neutral';

    if (yesterdayRevenue > 0) {
      const pct = Math.round(((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100);
      const sign = pct > 0 ? '+' : '';
      comparisonText = `vs yesterday ${sign}${pct}% (${currency} ${yesterdayRevenue.toLocaleString()})`;
      trendTone = pct >= 0 ? 'up' : 'down';
    } else if (todayRevenue > 0) {
      comparisonText = `${todayCount} transaction${todayCount === 1 ? '' : 's'} collected today`;
      trendTone = 'up';
    } else {
      comparisonText = 'No collections recorded yet today';
    }

    return { todayRevenue, yesterdayRevenue, comparisonText, trendTone };
  }, [transactions, currency]);

  // 4. Staff & Payroll Metrics (Live DB)
  const activeStaff = useMemo(
    () => staffMembers.filter((m) => m.status !== 'inactive'),
    [staffMembers]
  );
  const salariedCount = activeStaff.filter((m) => m.employmentType === 'salaried').length;
  const locumCount = activeStaff.filter((m) => m.employmentType === 'locum').length;
  const monthlySalaryPayout = useMemo(() => {
    const now = new Date();
    const curMonth = now.getMonth();
    const curYear = now.getFullYear();
    return transactions
      .filter((t) => {
        if (t.isVoided || t.type !== 'expense' || t.category !== 'salary') return false;
        const d = new Date(t.date);
        return !Number.isNaN(d.getTime()) && d.getMonth() === curMonth && d.getFullYear() === curYear;
      })
      .reduce((sum, t) => sum + (t.amount || 0), 0);
  }, [transactions]);

  // 5. Patients & Invoices Metrics (Live DB)
  const activeQueuePatientsCount = useMemo(
    () => patients.filter((p) => p.status !== 'discharged').length,
    [patients]
  );

  const invoiceMetrics = useMemo(() => {
    let unpaidCount = 0;
    let unpaidBalance = 0;
    let pendingClaimsCount = 0;
    for (const inv of invoices) {
      if (inv.status === 'voided') continue;
      if (inv.status === 'unpaid' || inv.status === 'partial' || inv.status === 'deferred') {
        unpaidCount += 1;
        unpaidBalance += Math.max(0, (inv.totalAmount || 0) - (inv.paidAmount || 0));
      }
      if (inv.claimStatus === 'pending' || inv.claimStatus === 'submitted') {
        pendingClaimsCount += 1;
      }
    }
    return { unpaidCount, unpaidBalance, pendingClaimsCount };
  }, [invoices]);

  // 6. Records & Safety Metrics (Live DB)
  const lastBackupAt = clinicSettings?.lastBackupAt;
  const isBackupOverdue = useMemo(() => {
    if (!lastBackupAt) return true;
    const ts = new Date(lastBackupAt).getTime();
    if (Number.isNaN(ts)) return true;
    return Date.now() - ts > BACKUP_OVERDUE_MS;
  }, [lastBackupAt]);

  const operationalRecordsCount =
    patients.length + invoices.length + transfers.length + consultations.length + labTests.length;
  const stockAttentionCount = lowStockItems.length + nearExpiryItems.length + pendingTransfers.length;

  return (
    <div className="space-y-4 font-sans">
      {/* 1. PRIMARY ADMIN WORKSPACES */}
      <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-[17px] font-bold text-[#1a1d33] dark:text-[#e8eaf6] tracking-tight">
              Clinic management overview
            </h2>
            <span
              className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-[6px] border ${
                stockAttentionCount > 0 || setupChecklist.missing.length > 0
                  ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/80'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80'
              }`}
            >
              {stockAttentionCount > 0
                ? `${stockAttentionCount} stock alert${stockAttentionCount === 1 ? '' : 's'}`
                : setupChecklist.missing.length > 0
                ? `${setupChecklist.missing.length} setup step${setupChecklist.missing.length === 1 ? '' : 's'} remaining`
                : 'All clear'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono tabular-nums text-[#4a5072] dark:text-[#b4bad6] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              {inventory.length} stock SKUs
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Card 1: Clinic Setup */}
          <div className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-bold text-[#1a1d33] dark:text-[#e8eaf6]">Clinic Setup</span>
                <Settings className="w-4 h-4 text-[#7c5cf0]" />
              </div>
              <div className="text-lg font-bold text-[#1a1d33] dark:text-[#e8eaf6] font-mono tabular-nums">
                {setupChecklist.completed} of {setupChecklist.total} steps done
              </div>
              <div className="h-2 rounded-full bg-[#d9dcee] dark:bg-[#2c3262] mt-2 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#7c5cf0] transition-all duration-300"
                  style={{ width: `${setupChecklist.pct}%` }}
                />
              </div>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-2.5 leading-relaxed">
                {setupChecklist.missing.length > 0
                  ? `Remaining: ${setupChecklist.missing.map((m) => m.label).join(', ')}.`
                  : 'Branding, users, price catalogues, insurance schemes, and payment methods are configured.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigateSetupSubTab(setupChecklist.firstMissingTab)}
              className="w-full min-h-[38px] py-2 px-3 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>
                {setupChecklist.missing.length > 0
                  ? `Finish: ${setupChecklist.missing[0].label}`
                  : 'Open Clinic Setup'}
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>

          {/* Card 2: Stock Management (Consolidated Alerts & Transfers) */}
          <div className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-bold text-[#1a1d33] dark:text-[#e8eaf6]">Stock Management</span>
                <Package className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="text-lg font-bold text-[#1a1d33] dark:text-[#e8eaf6] font-mono tabular-nums">
                {inventory.length} SKUs tracked
              </div>
              <div className="divide-y divide-[#d9dcee] dark:divide-[#2c3262] text-xs mt-2">
                <button
                  type="button"
                  onClick={onCreateLowStockLpo}
                  className="w-full flex items-center justify-between gap-2 py-1.5 text-left hover:text-[#5b3fd0] dark:hover:text-[#c4b5fd] transition-colors cursor-pointer"
                >
                  <span className="text-[#1a1d33] dark:text-[#e8eaf6]">Low stock alerts</span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      lowStockItems.length > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {lowStockItems.length} item{lowStockItems.length === 1 ? '' : 's'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onReviewExpiryList}
                  className="w-full flex items-center justify-between gap-2 py-1.5 text-left hover:text-[#5b3fd0] dark:hover:text-[#c4b5fd] transition-colors cursor-pointer"
                >
                  <span className="text-[#1a1d33] dark:text-[#e8eaf6]">Near expiry ({NEAR_EXPIRY_DAYS}d)</span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      nearExpiryItems.length > 0
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {nearExpiryItems.length} item{nearExpiryItems.length === 1 ? '' : 's'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigateTab('transfers')}
                  className="w-full flex items-center justify-between gap-2 py-1.5 text-left hover:text-[#5b3fd0] dark:hover:text-[#c4b5fd] transition-colors cursor-pointer"
                >
                  <span className="text-[#1a1d33] dark:text-[#e8eaf6]">Pending transfers</span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      pendingTransfers.length > 0
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-[#4a5072] dark:text-[#b4bad6]'
                    }`}
                  >
                    {pendingTransfers.length} awaiting
                  </span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('inventory_list')}
              className="w-full min-h-[38px] py-2 px-3 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>Open Stock Management</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>

          {/* Card 3: Staff & Payroll */}
          <div className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-bold text-[#1a1d33] dark:text-[#e8eaf6]">Staff &amp; Payroll</span>
                <Users className="w-4 h-4 text-orange-500" />
              </div>
              <div className="text-lg font-bold text-[#1a1d33] dark:text-[#e8eaf6] font-mono tabular-nums">
                {activeStaff.length > 0 ? `${activeStaff.length} active staff` : 'No staff added yet'}
              </div>
              <div className="divide-y divide-[#d9dcee] dark:divide-[#2c3262] text-xs mt-2">
                <div className="flex items-center justify-between gap-2 py-1.5">
                  <span className="text-[#4a5072] dark:text-[#b4bad6]">Salaried staff</span>
                  <span className="font-mono font-bold tabular-nums text-[#1a1d33] dark:text-[#e8eaf6]">{salariedCount}</span>
                </div>
                <div className="flex items-center justify-between gap-2 py-1.5">
                  <span className="text-[#4a5072] dark:text-[#b4bad6]">Locum / sessional</span>
                  <span className="font-mono font-bold tabular-nums text-[#1a1d33] dark:text-[#e8eaf6]">{locumCount}</span>
                </div>
                <div className="flex items-center justify-between gap-2 py-1.5">
                  <span className="text-[#4a5072] dark:text-[#b4bad6]">This month payouts</span>
                  <span className="font-mono font-bold tabular-nums text-[#1a1d33] dark:text-[#e8eaf6]">
                    {currency} {monthlySalaryPayout.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('payroll')}
              className="w-full min-h-[38px] py-2 px-3 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>{activeStaff.length > 0 ? 'Manage staff & payroll' : 'Add staff member'}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. 4 SECONDARY MODULE KPI CARDS (Distinct Operational Areas) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {/* Card 1: Finance */}
        <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-xs text-[#4a5072] dark:text-[#b4bad6]">
              <span>Finance · Today&apos;s revenue</span>
              <DollarSign className="w-4 h-4 text-[#7c5cf0]" />
            </div>
            <div className="text-xl font-bold text-[#1a1d33] dark:text-[#e8eaf6] mt-1.5 font-mono tabular-nums">
              {currency} {financeMetrics.todayRevenue.toLocaleString()}
            </div>
            <p
              className={`text-xs mt-1 ${
                financeMetrics.trendTone === 'up'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : financeMetrics.trendTone === 'down'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-[#4a5072] dark:text-[#b4bad6]'
              }`}
            >
              {financeMetrics.comparisonText}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('reports')}
            className="text-left text-xs font-bold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>View P&amp;L</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>

        {/* Card 2: Procurement & LPOs */}
        <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-xs text-[#4a5072] dark:text-[#b4bad6]">
              <span>Procurement &amp; LPOs</span>
              <ShoppingCart className="w-4 h-4 text-[#7c5cf0]" />
            </div>
            <div className="text-xl font-bold text-[#1a1d33] dark:text-[#e8eaf6] mt-1.5 font-mono tabular-nums">
              {openLposCount} open LPO{openLposCount === 1 ? '' : 's'}
            </div>
            <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-1">
              {vendorsCount} vendor{vendorsCount === 1 ? '' : 's'} · {lpos.length} total LPO{lpos.length === 1 ? '' : 's'} issued
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('procurement')}
            className="text-left text-xs font-bold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Open procurement</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>

        {/* Card 3: All Patients Directory */}
        <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-xs text-[#4a5072] dark:text-[#b4bad6]">
              <span>All Patients</span>
              <ClipboardList className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            </div>
            <div className="text-xl font-bold text-[#1a1d33] dark:text-[#e8eaf6] mt-1.5 font-mono tabular-nums">
              {patients.length.toLocaleString()} registered
            </div>
            <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-1">
              {activeQueuePatientsCount} active in clinic workflow
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('patients')}
            className="text-left text-xs font-bold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Browse directory</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>

        {/* Card 4: Invoices & Insurance Claims */}
        <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-xs text-[#4a5072] dark:text-[#b4bad6]">
              <span>Invoices &amp; Claims</span>
              <Receipt className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="text-xl font-bold text-[#1a1d33] dark:text-[#e8eaf6] mt-1.5 font-mono tabular-nums">
              {invoiceMetrics.unpaidCount} open invoice{invoiceMetrics.unpaidCount === 1 ? '' : 's'}
            </div>
            <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-1">
              {currency} {invoiceMetrics.unpaidBalance.toLocaleString()} due · {invoiceMetrics.pendingClaimsCount} claim{invoiceMetrics.pendingClaimsCount === 1 ? '' : 's'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => (onOpenBilling ? onOpenBilling() : onNavigateTab('reports'))}
            className="text-left text-xs font-bold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Open Billing &amp; Claims</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </section>

      {/* 3. RECORDS & SAFETY */}
      <section className="space-y-2.5">
        <h2 className="text-[15px] font-bold text-[#1a1d33] dark:text-[#e8eaf6] tracking-tight">
          Records &amp; safety
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Card 1: Clinical Reports */}
          <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1a1d33] dark:text-[#e8eaf6]">Clinical Reports</h3>
                <Activity className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              </div>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-1">
                {consultations.length} consults and {labTests.length} lab tests, by date
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('clinical_reports')}
              className="text-left text-xs font-bold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>View reports</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>

          {/* Card 2: Data Audit */}
          <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1a1d33] dark:text-[#e8eaf6]">Data Audit</h3>
                <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </div>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-1">
                {auditSummary
                  ? `${auditSummary.totalCount} audit event${auditSummary.totalCount === 1 ? '' : 's'} · last change ${
                      auditSummary.latestActorName ? `by ${auditSummary.latestActorName}` : ''
                    } (${formatRelativeTimeAgo(auditSummary.latestCreatedAt)})`
                  : `${operationalRecordsCount} clinic records indexed`}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAuditModal}
              className="text-left text-xs font-bold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Inspect trail</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>

          {/* Card 3: Backup Status */}
          <div
            className={`bg-white dark:bg-[#151a33] rounded-[12px] p-4 flex flex-col justify-between gap-3 border ${
              isBackupOverdue
                ? 'border-amber-400 dark:border-amber-600/80 ring-1 ring-amber-400/20'
                : 'border-[#d9dcee] dark:border-[#2c3262]'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <h3
                  className={`text-sm font-bold ${
                    isBackupOverdue
                      ? 'text-amber-800 dark:text-amber-300'
                      : 'text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  {isBackupOverdue ? 'Backup overdue' : 'Backup up to date'}
                </h3>
                <DatabaseBackup
                  className={`w-4 h-4 ${
                    isBackupOverdue
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                />
              </div>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-1">
                Last backup: {lastBackupAt ? formatRelativeTimeAgo(lastBackupAt) : 'Never backed up'}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={onOpenBackupModal}
                className={`px-3.5 py-2 rounded-[10px] text-xs font-bold cursor-pointer transition-colors ${
                  isBackupOverdue
                    ? 'bg-amber-400 hover:bg-amber-500 text-amber-950'
                    : 'bg-[#7c5cf0] hover:bg-[#6a48e0] text-white'
                }`}
              >
                Back up now
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
