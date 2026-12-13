import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  DatabaseBackup,
  DollarSign,
  FileSpreadsheet,
  Package,
  Settings,
  ShieldCheck,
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
  currency: string;
  onNavigateTab: (tab: AdminDashboardTargetTab) => void;
  onNavigateSetupSubTab: (subTab: ClinicSettingsTab) => void;
  onCreateLowStockLpo: () => void;
  onReviewExpiryList: () => void;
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
  currency,
  onNavigateTab,
  onNavigateSetupSubTab,
  onCreateLowStockLpo,
  onReviewExpiryList,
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

  // 1. Attention Panel Data (Live DB)
  const prioritizedLowStock = useMemo(() => {
    return [...lowStockItems].sort((a, b) => {
      const aTotal = a.bulkStock + a.dispensaryStock;
      const bTotal = b.bulkStock + b.dispensaryStock;
      if ((aTotal === 0 || a.dispensaryStock === 0) !== (bTotal === 0 || b.dispensaryStock === 0)) {
        return aTotal === 0 || a.dispensaryStock === 0 ? -1 : 1;
      }
      return a.dispensaryStock - b.dispensaryStock;
    });
  }, [lowStockItems]);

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

  // 5. Records & Safety Metrics (Live DB)
  const lastBackupAt = clinicSettings?.lastBackupAt;
  const isBackupOverdue = useMemo(() => {
    if (!lastBackupAt) return true;
    const ts = new Date(lastBackupAt).getTime();
    if (Number.isNaN(ts)) return true;
    return Date.now() - ts > BACKUP_OVERDUE_MS;
  }, [lastBackupAt]);

  const operationalRecordsCount =
    patients.length + invoices.length + transfers.length + consultations.length + labTests.length;
  const totalAttentionCount = lowStockItems.length + nearExpiryItems.length + pendingTransfers.length;

  return (
    <div className="space-y-4 font-body">
      {/* 1. NEEDS ATTENTION TODAY */}
      <section className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-foreground font-headline tracking-tight">
              Needs attention today
            </h2>
            <span
              className={`text-[10px] font-code font-bold px-2 py-0.5 rounded-full ${
                totalAttentionCount > 0
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
              }`}
            >
              {totalAttentionCount > 0 ? `${totalAttentionCount} action item${totalAttentionCount === 1 ? '' : 's'}` : 'All clear'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Live DB ({inventory.length} stock SKUs)
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('patients')}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-700 text-foreground text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ClipboardList className="w-3.5 h-3.5 text-[#6F2DBD] dark:text-purple-400" />
              <span>All Patients ({patients.length})</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Card A: Low stock */}
          <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-700 rounded-xl p-3.5 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-foreground">
                  Low stock · {lowStockItems.length} item{lowStockItems.length === 1 ? '' : 's'}
                </span>
                <Package className="w-4 h-4 text-rose-500" />
              </div>
              {prioritizedLowStock.length === 0 ? (
                <div className="py-4 text-xs text-muted-foreground border-t border-slate-200 dark:border-slate-700">
                  All dispensary &amp; bulk store stock levels are above minimum thresholds.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-700 text-xs">
                  {prioritizedLowStock.slice(0, 3).map((item) => {
                    const isOut = item.dispensaryStock === 0 || item.bulkStock + item.dispensaryStock === 0;
                    return (
                      <div key={item.id} className="flex items-center justify-between gap-2 py-1.5">
                        <span className="text-foreground truncate" title={item.name}>
                          {item.name}
                        </span>
                        <span
                          className={`font-code font-bold shrink-0 ${
                            isOut
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {item.dispensaryStock === 0 ? 'Out · 0' : `Low · ${item.dispensaryStock}`}
                        </span>
                      </div>
                    );
                  })}
                  {prioritizedLowStock.length > 3 && (
                    <div className="pt-1.5 text-[11px] text-muted-foreground">
                      +{prioritizedLowStock.length - 3} more below reorder level
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onCreateLowStockLpo}
              className={`w-full py-2 px-3 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                lowStockItems.length > 0
                  ? 'bg-[#6F2DBD] hover:bg-[#8D4BD5] text-white shadow-xs'
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-foreground'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>
                {lowStockItems.length > 0
                  ? `Create LPO for ${lowStockItems.length} item${lowStockItems.length === 1 ? '' : 's'}`
                  : 'Open Procurement'}
              </span>
            </button>
          </div>

          {/* Card B: Near expiry */}
          <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-700 rounded-xl p-3.5 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-foreground">
                  Near expiry · {nearExpiryItems.length} item{nearExpiryItems.length === 1 ? '' : 's'}
                </span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              {nearExpiryItems.length === 0 ? (
                <div className="py-4 text-xs text-muted-foreground border-t border-slate-200 dark:border-slate-700">
                  No stock items expiring within the next {NEAR_EXPIRY_DAYS} days.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-700 text-xs">
                  {nearExpiryItems.slice(0, 3).map(({ item, daysRemaining }) => {
                    const isExpiredOrCritical = daysRemaining <= 14;
                    return (
                      <div key={item.id} className="flex items-center justify-between gap-2 py-1.5">
                        <span className="text-foreground truncate" title={`${item.name} (Exp: ${item.expiryDate})`}>
                          {item.name}
                        </span>
                        <span
                          className={`font-code font-bold shrink-0 ${
                            isExpiredOrCritical
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {daysRemaining < 0 ? 'Expired' : daysRemaining === 0 ? 'Today' : `${daysRemaining} days`}
                        </span>
                      </div>
                    );
                  })}
                  {nearExpiryItems.length > 3 && (
                    <div className="pt-1.5 text-[11px] text-muted-foreground">
                      +{nearExpiryItems.length - 3} more approaching expiry
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onReviewExpiryList}
              className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-foreground font-bold text-xs transition-colors cursor-pointer"
            >
              Review expiry list
            </button>
          </div>

          {/* Card C: Pending transfers */}
          <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-700 rounded-xl p-3.5 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-foreground">
                  Pending transfers · {pendingTransfers.length}
                </span>
                <AlertTriangle className="w-4 h-4 text-sky-500" />
              </div>
              {pendingTransfers.length === 0 ? (
                <div className="py-4 text-xs text-muted-foreground border-t border-slate-200 dark:border-slate-700">
                  No awaiting transfers between Bulk Store and Dispensary.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-700 text-xs">
                  {pendingTransfers.slice(0, 3).map((trf) => {
                    const fromLabel = trf.fromLocation === 'bulk' ? 'Bulk room' : 'Dispensary';
                    const toLabel = trf.toLocation === 'dispensary' ? 'Dispensary' : 'Bulk room';
                    return (
                      <div key={trf.id} className="flex items-center justify-between gap-2 py-1.5">
                        <span className="text-foreground truncate" title={`${trf.itemName} (${trf.qty})`}>
                          {fromLabel} → {toLabel} · {trf.itemName}
                        </span>
                        <span className="font-code font-bold text-sky-600 dark:text-sky-400 shrink-0">
                          Awaiting
                        </span>
                      </div>
                    );
                  })}
                  {pendingTransfers.length > 3 && (
                    <div className="pt-1.5 text-[11px] text-muted-foreground">
                      +{pendingTransfers.length - 3} more awaiting sign-off
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('transfers')}
              className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-foreground font-bold text-xs transition-colors cursor-pointer"
            >
              Confirm transfers
            </button>
          </div>
        </div>
      </section>

      {/* 2. 4 MODULE KPI CARDS */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {/* Card 1: Clinic Setup */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Clinic Setup</span>
              <Settings className="w-4 h-4 text-[#6F2DBD] dark:text-purple-400" />
            </div>
            <div className="text-xl font-bold text-foreground mt-1.5 font-headline">
              {setupChecklist.completed} of {setupChecklist.total} steps done
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 mt-2.5 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#8D4BD5] transition-all duration-300"
                style={{ width: `${setupChecklist.pct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateSetupSubTab(setupChecklist.firstMissingTab)}
            className="text-left text-xs font-bold text-[#6F2DBD] dark:text-purple-300 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span className="truncate">
              {setupChecklist.missing.length > 0
                ? `Finish: add ${setupChecklist.missing
                    .slice(0, 2)
                    .map((m) => m.label)
                    .join(', ')}`
                : 'Setup complete · Configure clinic'}
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>

        {/* Card 2: Stock Management */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Stock Management</span>
              <Package className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="text-xl font-bold text-foreground mt-1.5 font-headline">
              {lowStockItems.length > 0
                ? `${lowStockItems.length} below reorder level`
                : `${inventory.length} SKUs healthy`}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {pendingTransfers.length} transfer{pendingTransfers.length === 1 ? '' : 's'} pending · {openLposCount}{' '}
              LPO{openLposCount === 1 ? '' : 's'} open
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('inventory_list')}
            className="text-left text-xs font-bold text-[#6F2DBD] dark:text-purple-300 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Open stock</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>

        {/* Card 3: Finance */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Finance · Today&apos;s revenue</span>
              <DollarSign className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="text-xl font-bold text-foreground mt-1.5 font-headline">
              {currency} {financeMetrics.todayRevenue.toLocaleString()}
            </div>
            <p
              className={`text-xs mt-1 ${
                financeMetrics.trendTone === 'up'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : financeMetrics.trendTone === 'down'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-muted-foreground'
              }`}
            >
              {financeMetrics.comparisonText}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('reports')}
            className="text-left text-xs font-bold text-[#6F2DBD] dark:text-purple-300 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>View P&amp;L</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>

        {/* Card 4: Staff & Payroll */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Staff &amp; Payroll</span>
              <Users className="w-4 h-4 text-orange-500" />
            </div>
            <div className="text-xl font-bold text-foreground mt-1.5 font-headline">
              {activeStaff.length > 0 ? `${activeStaff.length} active staff` : 'No staff added yet'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {activeStaff.length > 0
                ? `${salariedCount} salaried · ${locumCount} locum staff`
                : 'Add your first staff member to start payroll'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('payroll')}
            className="text-left text-xs font-bold text-[#6F2DBD] dark:text-purple-300 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>{activeStaff.length > 0 ? 'Manage payroll' : 'Add staff'}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </section>

      {/* 3. RECORDS & SAFETY */}
      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-foreground font-headline tracking-tight">
          Records &amp; safety
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Card 1: Clinical Reports */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-foreground">Clinical Reports</h3>
                <Activity className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {consultations.length} consults and {labTests.length} lab tests, by date
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('clinical_reports')}
              className="text-left text-xs font-bold text-[#6F2DBD] dark:text-purple-300 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>View reports</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>

          {/* Card 2: Data Audit */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-foreground">Data Audit</h3>
                <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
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
              className="text-left text-xs font-bold text-[#6F2DBD] dark:text-purple-300 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Inspect trail</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>

          {/* Card 3: Backup Status */}
          <div
            className={`bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3 border ${
              isBackupOverdue
                ? 'border-amber-400 dark:border-amber-600/80 ring-1 ring-amber-400/20'
                : 'border-slate-200 dark:border-slate-700'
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
              <p className="text-xs text-muted-foreground mt-1">
                Last backup: {lastBackupAt ? formatRelativeTimeAgo(lastBackupAt) : 'Never backed up'}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={onOpenBackupModal}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  isBackupOverdue
                    ? 'bg-amber-400 hover:bg-amber-500 text-amber-950 shadow-2xs'
                    : 'bg-teal-600 hover:bg-teal-700 text-white shadow-2xs'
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
