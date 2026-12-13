import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle,
  CheckCircle2,
  DollarSign,
  Download,
  FileSpreadsheet,
  Plus,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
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
  Prescription,
  RecurringExpense,
  StaffMember,
  Vendor,
  VendorPriceQuote,
  Vitals,
} from '../../types';

interface StockShortageModalProps {
  isOpen: boolean;
  lowStockItems: InventoryItem[];
  onClose: () => void;
  onNavigateTab: (tab: 'transfers' | 'procurement') => void;
}

export const StockShortageModal: React.FC<StockShortageModalProps> = ({
  isOpen,
  lowStockItems,
  onClose,
  onNavigateTab,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl border border-rose-200 dark:border-rose-900 animate-in fade-in zoom-in-95 duration-150 my-8">
        <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-700 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-rose-100 dark:bg-rose-950/60 rounded-2xl text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Stock Shortage &amp; Supply Board</h3>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white">
                  {lowStockItems.length} Low
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Items with inventory counts at or below minimum threshold levels in Dispensary or Bulk Storage.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {lowStockItems.length === 0 ? (
          <div className="p-8 text-center bg-emerald-50/50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-100 dark:border-emerald-900 space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
            <h4 className="font-bold text-emerald-900 dark:text-emerald-200 text-sm">All Stock Levels Healthy!</h4>
            <p className="text-xs text-emerald-700 dark:text-emerald-400 max-w-md mx-auto">
              No inventory items are currently flagged for shortage. All dispensary counters and bulk store quantities are above minimum threshold levels.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400 font-medium px-1">
              <span>Critical Stock Items ({lowStockItems.length})</span>
              <span className="font-mono text-[11px]">Threshold Criteria: Disp ≤ Min or Bulk ≤ Min × 3</span>
            </div>

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {lowStockItems.map((item) => {
                const isLowDisp = item.dispensaryStock <= item.minThreshold;
                const isLowBlk = item.bulkStock <= item.minThreshold * 3;
                const suggestedReorder = Math.max(item.minThreshold * 5 - (item.bulkStock + item.dispensaryStock), 50);

                return (
                  <div
                    key={`modal-low-${item.id}`}
                    className="p-4 rounded-xl border border-rose-100 dark:border-rose-900 bg-rose-50/40 dark:bg-rose-950/20 space-y-3 hover:border-rose-300 dark:hover:border-rose-700 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-rose-100 dark:border-rose-900 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">{item.name}</span>
                        <span className="text-[10px] font-mono font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded">
                          {item.code}
                        </span>
                        <span className="text-[10px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60 px-2 py-0.5 rounded-full">
                          {item.category}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onNavigateTab('transfers');
                          }}
                          className="px-2.5 py-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          Transfer Stock
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onNavigateTab('procurement');
                          }}
                          className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Order / LPO
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
                      <div
                        className={`p-2.5 rounded-lg border ${
                          isLowDisp
                            ? 'bg-amber-100/60 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="text-[10px] uppercase font-sans font-bold block opacity-70">Dispensary Stock</span>
                        <div className="flex items-baseline justify-between mt-0.5">
                          <span className="text-base font-bold">{item.dispensaryStock} {item.unit}</span>
                          <span className="text-[10px] opacity-80">Min: {item.minThreshold}</span>
                        </div>
                      </div>

                      <div
                        className={`p-2.5 rounded-lg border ${
                          isLowBlk
                            ? 'bg-rose-100/60 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="text-[10px] uppercase font-sans font-bold block opacity-70">Bulk Room Store</span>
                        <div className="flex items-baseline justify-between mt-0.5">
                          <span className="text-base font-bold">{item.bulkStock} {item.unit}</span>
                          <span className="text-[10px] opacity-80">Min: {item.minThreshold * 3}</span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-lg border bg-blue-50/60 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200">
                        <span className="text-[10px] uppercase font-sans font-bold block opacity-70">Suggested Reorder Qty</span>
                        <div className="flex items-baseline justify-between mt-0.5">
                          <span className="text-base font-bold text-blue-700 dark:text-blue-300">+{suggestedReorder} {item.unit}</span>
                          <span className="text-[10px] font-sans font-bold text-blue-600 dark:text-blue-400">LPO Rec</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-700">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click any action button to initiate stock transfers or supplier orders.
          </span>

          <div className="flex items-center gap-2">
            {lowStockItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateTab('procurement');
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Open Procurement Manager
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ServerAuditLogEntry {
  id: number | string;
  eventType: string;
  actorId?: string | null;
  actorName?: string | null;
  actorRole?: string | null;
  targetEntity?: string | null;
  targetId?: string | null;
  ipAddress?: string | null;
  status?: string | null;
  createdAt?: string | null;
}

interface DataAuditModalProps {
  isOpen: boolean;
  patients: Patient[];
  invoices: Invoice[];
  transfers: InventoryTransfer[];
  currency: string;
  onClose: () => void;
}

export const DataAuditModal: React.FC<DataAuditModalProps> = ({
  isOpen,
  patients,
  invoices,
  transfers,
  currency,
  onClose,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'security' | 'care' | 'billing' | 'stock'>('all');
  const [serverLogs, setServerLogs] = useState<ServerAuditLogEntry[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    apiFetch('/api/auth/audit-logs?limit=40')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.success && Array.isArray(data.logs)) {
          setServerLogs(data.logs);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const events = [
    ...serverLogs.map((log) => ({
      id: `audit-db-${log.id}`,
      category: 'security' as const,
      time: log.createdAt ? new Date(log.createdAt).toLocaleString('en-GB') : 'Recent',
      action: log.eventType.replace(/_/g, ' '),
      ref: `${log.targetEntity || 'system'}${log.targetId ? ` #${log.targetId}` : ''}${log.status ? ` · ${log.status}` : ''}`,
      user: log.actorName || log.actorId || 'System',
    })),
    ...invoices.map((inv) => ({
      id: `audit-inv-${inv.id}`,
      category: 'billing' as const,
      time: inv.createdAt ? new Date(inv.createdAt).toLocaleDateString('en-GB') : 'Today',
      action: `Invoice Created #${inv.id}`,
      ref: `${inv.patientName} (${currency} ${inv.totalAmount})`,
      user: 'Billing Desk',
    })),
    ...patients.map((p) => ({
      id: `audit-pt-${p.id}`,
      category: 'care' as const,
      time: p.registeredAt ? new Date(p.registeredAt).toLocaleDateString('en-GB') : 'Today',
      action: 'Patient Registration',
      ref: `${p.name} (${p.id})`,
      user: 'Receptionist',
    })),
    ...transfers.map((t) => ({
      id: `audit-tr-${t.id}`,
      category: 'stock' as const,
      time: t.transferredAt ? new Date(t.transferredAt).toLocaleDateString('en-GB') : 'Today',
      action: `Stock Transfer: ${t.itemName}`,
      ref: `${t.qty} Units to ${t.toLocation}`,
      user: 'Pharmacy Admin',
    })),
  ]
    .filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          item.action.toLowerCase().includes(q) ||
          item.ref.toLowerCase().includes(q) ||
          item.user.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .slice(0, 40);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-4xl w-full p-6 space-y-5 shadow-2xl border border-amber-200 dark:border-amber-900 animate-in fade-in zoom-in-95 duration-150 my-8">
        <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-700 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-100 dark:bg-amber-950/60 rounded-2xl text-amber-600 dark:text-amber-400">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">System Data Audit Trail</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Event tracking for patient records, billing settlements, clinical actions, and inventory transactions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 justify-between items-center bg-slate-50 dark:bg-slate-700/30 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search audit trail..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto text-xs">
            {(['all', 'security', 'care', 'billing', 'stock'] as const).map((cat) => (
              <button
                key={`audit-cat-${cat}`}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-lg font-bold capitalize transition-all cursor-pointer whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-amber-500 text-white shadow-2xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {cat === 'all' ? 'All Events' : cat === 'security' ? 'DB Audit Logs' : cat === 'care' ? 'Patient Care' : cat === 'billing' ? 'Billing' : 'Stock'}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden max-h-80 overflow-y-auto text-xs">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="p-2.5">Timestamp</th>
                <th className="p-2.5">Category</th>
                <th className="p-2.5">Event Action</th>
                <th className="p-2.5">Entity Reference</th>
                <th className="p-2.5 text-right">Operator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300 font-mono">
              {events.map((evt) => (
                <tr key={evt.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                  <td className="p-2.5 text-slate-500 dark:text-slate-400 font-sans">{evt.time}</td>
                  <td className="p-2.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold capitalize font-sans ${
                        evt.category === 'security'
                          ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                          : evt.category === 'billing'
                          ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
                          : evt.category === 'care'
                          ? 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200'
                          : 'bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200'
                      }`}
                    >
                      {evt.category === 'security' ? 'DB Security' : evt.category}
                    </span>
                  </td>
                  <td className="p-2.5 font-bold font-sans text-slate-900 dark:text-slate-100">{evt.action}</td>
                  <td className="p-2.5 font-sans">{evt.ref}</td>
                  <td className="p-2.5 text-right font-sans font-bold text-amber-800 dark:text-amber-300">{evt.user}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-slate-700">
          <span className="text-xs text-slate-500 dark:text-slate-400">Showing top audit logs for current session</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl cursor-pointer shadow-2xs"
          >
            Close Audit Log
          </button>
        </div>
      </div>
    </div>
  );
};

interface DatabaseBackupModalProps {
  isOpen: boolean;
  clinicSettings?: ClinicSettings;
  patients: Patient[];
  vitals: Vitals[];
  consultations: Consultation[];
  labTests: LabTest[];
  prescriptions: Prescription[];
  inventory: InventoryItem[];
  transfers: InventoryTransfer[];
  invoices: Invoice[];
  transactions: FinancialTransaction[];
  staffMembers: StaffMember[];
  recurringExpenses: RecurringExpense[];
  vendors: Vendor[];
  vendorQuotes: VendorPriceQuote[];
  lpos: LocalPurchaseOrder[];
  onRecordBackup?: () => Promise<void> | void;
  onClose: () => void;
}

export const DatabaseBackupModal: React.FC<DatabaseBackupModalProps> = ({
  isOpen,
  clinicSettings,
  patients,
  vitals,
  consultations,
  labTests,
  prescriptions,
  inventory,
  transfers,
  invoices,
  transactions,
  staffMembers,
  recurringExpenses,
  vendors,
  vendorQuotes,
  lpos,
  onRecordBackup,
  onClose,
}) => {
  const [backupNotice, setBackupNotice] = useState('');

  useEffect(() => {
    if (!isOpen) setBackupNotice('');
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDownloadJson = async () => {
    const exportData = {
      exportDate: new Date().toISOString(),
      clinicSettings,
      patients,
      vitals,
      consultations,
      labTests,
      prescriptions,
      inventory,
      transfers,
      invoices,
      transactions,
      staffMembers,
      recurringExpenses,
      vendors,
      vendorQuotes,
      lpos,
    };
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `meditrack_database_backup_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    if (onRecordBackup) {
      await onRecordBackup();
      setBackupNotice('Snapshot downloaded and backup timestamp saved to PostgreSQL.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl border border-teal-200 dark:border-teal-900 animate-in fade-in zoom-in-95 duration-150 my-8">
        <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-700 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-teal-100 dark:bg-teal-950/60 rounded-2xl text-teal-600 dark:text-teal-400">
              <Download className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Database Backup &amp; Recovery</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Export full system JSON snapshot or review local database health status.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 bg-teal-50 dark:bg-teal-950/30 rounded-2xl border border-teal-200 dark:border-teal-900 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs text-teal-950 dark:text-teal-200 uppercase tracking-wider">Live System Data Volume</span>
            <span className="text-xs font-mono font-bold bg-teal-200 dark:bg-teal-900 text-teal-950 dark:text-teal-100 px-2.5 py-0.5 rounded-full">
              Status: Healthy
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
            {[
              { label: 'Patients', count: patients.length },
              { label: 'Stock Codes', count: inventory.length },
              { label: 'Invoices', count: invoices.length },
              { label: 'Staff Users', count: staffMembers.length },
            ].map((stat) => (
              <div key={stat.label} className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-teal-100 dark:border-teal-900 text-center">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-sans">{stat.label}</span>
                <span className="text-base font-black text-teal-900 dark:text-teal-200">{stat.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200">Backup &amp; Export Actions</h4>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Last recorded:{' '}
              {clinicSettings?.lastBackupAt
                ? new Date(clinicSettings.lastBackupAt).toLocaleString()
                : 'Never'}
            </span>
          </div>
          {backupNotice && (
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{backupNotice}</span>
            </div>
          )}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h5 className="font-bold text-xs text-slate-900 dark:text-slate-100">Full JSON Database Dump</h5>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Download complete snapshot of all patient files, consultations, financial ledgers, and inventory catalog.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl cursor-pointer transition-all shrink-0 flex items-center gap-1.5 shadow-2xs"
            >
              <Download className="w-4 h-4" />
              Download Backup JSON
            </button>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-700">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

interface AddStockIntakeModalProps {
  isOpen: boolean;
  initialItem: InventoryItem | null;
  inventory: InventoryItem[];
  activeInsuranceProviders: InsuranceProvider[];
  currency: string;
  onUpdateInventoryItem?: (updatedItem: InventoryItem) => void;
  onUpdateStockQuantity?: (itemId: string, location: 'bulk' | 'dispensary', newQuantity: number, reason?: string) => void;
  onAddTransaction?: (tx: Omit<FinancialTransaction, 'id' | 'date'>) => void;
  onClose: () => void;
}

export const AddStockIntakeModal: React.FC<AddStockIntakeModalProps> = ({
  isOpen,
  initialItem,
  inventory,
  activeInsuranceProviders,
  currency,
  onUpdateInventoryItem,
  onUpdateStockQuantity,
  onAddTransaction,
  onClose,
}) => {
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [qty, setQty] = useState<number | string>(100);
  const [source, setSource] = useState('Direct Cash Purchase (Non-LPO)');
  const [supplier, setSupplier] = useState('');
  const [invoiceRef, setInvoiceRef] = useState('');
  const [unitCost, setUnitCost] = useState<number | string>('');
  const [unitPrice, setUnitPrice] = useState<number | string>('');
  const [insuranceTariffs, setInsuranceTariffs] = useState<Record<string, string | number>>({});
  const [recordExpense, setRecordExpense] = useState(true);
  const [batchNo, setBatchNo] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const target = initialItem || inventory[0] || null;
    setSelectedItem(target);
    setQty(100);
    setSource('Direct Cash Purchase (Non-LPO)');
    setSupplier(target?.supplier || '');
    setInvoiceRef('');
    setBatchNo(target?.batchNumber || '');
    setExpiryDate(target?.expiryDate || '');
    setUnitCost(target ? target.costPrice : '');
    setUnitPrice(target ? target.unitPrice : '');
    const initTariffs: Record<string, string | number> = {};
    if (target?.insuranceTariffs) {
      Object.entries(target.insuranceTariffs).forEach(([k, v]) => {
        if (v !== undefined && v !== null) {
          initTariffs[k] = Number(v);
        }
      });
    }
    setInsuranceTariffs(initTariffs);
    setRecordExpense(true);
    setNotes('');
    setSuccessMsg('');
  }, [isOpen, initialItem, inventory]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    const parsedQty = typeof qty === 'string' ? parseInt(qty, 10) || 0 : qty;
    if (parsedQty <= 0) return;

    const parsedCost = typeof unitCost === 'string' ? parseFloat(unitCost) || selectedItem.costPrice : unitCost;
    const parsedPrice = typeof unitPrice === 'string' ? parseFloat(unitPrice) || selectedItem.unitPrice : unitPrice;
    const newBulkStock = selectedItem.bulkStock + parsedQty;

    const cleanedTariffs: Record<string, number> = {};
    Object.entries(insuranceTariffs).forEach(([pId, val]) => {
      const num = typeof val === 'string' ? parseFloat(val) : Number(val);
      if (!isNaN(num) && num > 0) cleanedTariffs[pId] = num;
    });

    if (onUpdateInventoryItem) {
      onUpdateInventoryItem({
        ...selectedItem,
        bulkStock: newBulkStock,
        costPrice: parsedCost > 0 ? parsedCost : selectedItem.costPrice,
        unitPrice: parsedPrice > 0 ? parsedPrice : selectedItem.unitPrice,
        supplier: supplier.trim() || selectedItem.supplier,
        batchNumber: batchNo.trim() || selectedItem.batchNumber,
        expiryDate: expiryDate.trim() || selectedItem.expiryDate,
        insuranceTariffs: Object.keys(cleanedTariffs).length > 0 ? cleanedTariffs : undefined,
      });
    } else if (onUpdateStockQuantity) {
      onUpdateStockQuantity(selectedItem.id, 'bulk', newBulkStock, `Stock Intake: +${parsedQty} ${selectedItem.unit} via ${source}`);
    }

    const totalExpenseAmount = parsedQty * (parsedCost > 0 ? parsedCost : selectedItem.costPrice);
    if (recordExpense && totalExpenseAmount > 0 && onAddTransaction) {
      onAddTransaction({
        type: 'expense',
        category: 'supplies',
        amount: totalExpenseAmount,
        description: `Direct Stock Intake: ${selectedItem.name} (x${parsedQty.toLocaleString()} ${selectedItem.unit}) - ${source}${invoiceRef ? ` [Ref: ${invoiceRef}]` : ''}${supplier ? ` from ${supplier}` : ''}`,
      });
    }

    setSuccessMsg(`Successfully added +${parsedQty.toLocaleString()} ${selectedItem.unit} to Bulk Store for ${selectedItem.name}. New bulk balance: ${newBulkStock.toLocaleString()} ${selectedItem.unit}.`);
    setTimeout(() => {
      setSuccessMsg('');
      onClose();
    }, 1400);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl border border-slate-200 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150 my-8">
        <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-700 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-100 dark:bg-emerald-950/60 rounded-2xl text-emerald-600 dark:text-emerald-400">
              <Plus className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Add Stock Intake</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Record non-LPO cash purchases, supplier deliveries, and emergency stock intake for Bulk Store.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-xs border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 font-bold shadow-2xs">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Select Stock Item to Receive
            </label>
            <select
              value={selectedItem?.id || ''}
              onChange={(e) => {
                const match = inventory.find(i => i.id === e.target.value);
                if (match) {
                  setSelectedItem(match);
                  setUnitCost(match.costPrice);
                  setUnitPrice(match.unitPrice);
                  const tariffs: Record<string, string | number> = {};
                  if (match.insuranceTariffs) {
                    Object.entries(match.insuranceTariffs).forEach(([k, v]) => {
                      if (v !== undefined && v !== null) {
                        tariffs[k] = Number(v);
                      }
                    });
                  }
                  setInsuranceTariffs(tariffs);
                }
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-emerald-600 font-medium"
            >
              {inventory.map(i => (
                <option key={i.id} value={i.id}>
                  {i.code} - {i.name} ({i.category}) [Bulk: {i.bulkStock} {i.unit}]
                </option>
              ))}
            </select>
          </div>

          {selectedItem && (
            <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 grid grid-cols-3 gap-2 text-xs font-mono">
              <div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-sans">Current Bulk Store</span>
                <span className="font-bold text-blue-700 dark:text-blue-300 text-sm">{selectedItem.bulkStock.toLocaleString()} {selectedItem.unit}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-sans">Cost Price</span>
                <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">{currency} {selectedItem.costPrice}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-sans">Selling Price (Cash)</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-300 text-sm">{currency} {selectedItem.unitPrice}</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Quantity Received ({selectedItem?.unit || 'Units'})
              </label>
              <input
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-emerald-600"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Unit Purchase Cost ({currency})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                placeholder={String(selectedItem?.costPrice || 0)}
                className="w-full px-3 py-2 text-sm font-mono font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-emerald-600"
              />
            </div>
          </div>

          <div className="space-y-3 p-3.5 rounded-xl border border-purple-200/70 dark:border-purple-800/70 bg-purple-50/40 dark:bg-purple-950/20">
            <div>
              <label className="block text-xs font-bold text-purple-950 dark:text-purple-200 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span>Selling Price - Standard Cash ({currency})</span>
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                placeholder={String(selectedItem?.unitPrice || 0)}
                className="w-full px-3 py-2 text-sm font-mono font-bold rounded-xl border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-purple-600"
              />
            </div>

            {activeInsuranceProviders.length > 0 && (
              <div className="space-y-2 pt-1 border-t border-purple-200/50 dark:border-purple-800/50">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-purple-900 dark:text-purple-200 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                    <span>Insurance Scheme Pricing / Tariffs</span>
                  </label>
                  <span className="text-[10px] text-purple-700 dark:text-purple-400">
                    Leave empty to auto-apply provider markup %
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeInsuranceProviders.map(provider => {
                    const base = parseFloat(String(unitPrice)) || selectedItem?.unitPrice || 0;
                    const autoRate = Math.round(base * (1 + provider.defaultMarkupPercent / 100));
                    const customVal = insuranceTariffs[provider.id];

                    return (
                      <div
                        key={provider.id}
                        className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 truncate">
                            <span className="font-bold text-slate-900 dark:text-slate-100 truncate">{provider.name}</span>
                            <span className="text-[10px] font-mono px-1 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold shrink-0">
                              {provider.code}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono block">
                            Auto: {currency} {autoRate} ({provider.defaultMarkupPercent > 0 ? `+${provider.defaultMarkupPercent}%` : `${provider.defaultMarkupPercent}%`})
                          </span>
                        </div>

                        <div className="w-28 shrink-0">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            placeholder={String(autoRate)}
                            value={customVal ?? ''}
                            onChange={(e) => setInsuranceTariffs(prev => ({ ...prev, [provider.id]: e.target.value }))}
                            className="w-full px-2 py-1 text-xs font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-purple-600 text-right"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Intake Source / Channel
              </label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-emerald-600 font-medium"
              >
                <option value="Direct Cash Purchase (Non-LPO)">Direct Cash Purchase (Non-LPO)</option>
                <option value="Emergency Local Procurement">Emergency Local Procurement</option>
                <option value="Direct Supplier Bonus / Sample">Direct Supplier Bonus / Sample</option>
                <option value="Inter-facility Loan / Donation">Inter-facility Loan / Donation</option>
                <option value="Ward Return / Re-stocking">Ward Return / Re-stocking</option>
                <option value="Data Entry Correction">Data Entry Correction</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Supplier / Vendor Name (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Apex Pharma Ltd, Local Chemist"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Batch / Lot Number
              </label>
              <input
                type="text"
                placeholder="e.g. BATCH-2026-X1"
                value={batchNo}
                onChange={(e) => setBatchNo(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Shelf Expiry Date
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-emerald-600"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Voucher / Receipt / Invoice Ref (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Cash Receipt #8892, Delivery Note #441"
                value={invoiceRef}
                onChange={(e) => setInvoiceRef(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-emerald-600"
              />
            </div>

            <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200/60 dark:border-emerald-800/60 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                  Record Expense Transaction
                </span>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 block font-mono mt-0.5">
                  Total Cost: {currency} {((Number(qty) || 0) * (Number(unitCost) || selectedItem?.costPrice || 0)).toLocaleString()}
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordExpense}
                  onChange={(e) => setRecordExpense(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Notes / Remarks (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Received directly by storekeeper, batch verified"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-emerald-600"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer shadow-xs transition-all flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Stock to Bulk Store</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
