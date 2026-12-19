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
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-3xl w-full max-h-[90vh] flex flex-col p-4 sm:p-5 space-y-3 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
        <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-rose-50 dark:bg-rose-950/50 rounded-[10px] text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#1a1d33] dark:text-white">Stock Shortage &amp; Supply Board</h3>
                <span className="text-xs font-mono tabular-nums font-bold px-2 py-0.5 rounded-[6px] bg-rose-600 text-white">
                  {lowStockItems.length} Low
                </span>
              </div>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
                Items with inventory counts at or below minimum threshold levels in Dispensary or Bulk Storage.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white rounded-[8px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {lowStockItems.length === 0 ? (
          <div className="p-8 text-center bg-emerald-50/60 dark:bg-emerald-950/30 rounded-[12px] border border-emerald-200 dark:border-emerald-800 space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
            <h4 className="font-bold text-emerald-900 dark:text-emerald-200 text-sm">All Stock Levels Healthy!</h4>
            <p className="text-xs text-emerald-700 dark:text-emerald-400 max-w-md mx-auto">
              No inventory items are currently flagged for shortage. All dispensary counters and bulk store quantities are above minimum threshold levels.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 flex-1 min-h-0 flex flex-col">
            <div className="flex justify-between items-center text-xs text-[#4a5072] dark:text-[#b4bad6] font-medium px-1 shrink-0">
              <span>Critical Stock Items ({lowStockItems.length})</span>
              <span className="font-mono text-[11px]">Threshold Criteria: Disp &le; Min or Bulk &le; Min &times; 3</span>
            </div>

            <div className="space-y-2 flex-1 min-h-0 overflow-y-auto pr-1">
              {lowStockItems.map((item) => {
                const isLowDisp = item.dispensaryStock <= item.minThreshold;
                const isLowBlk = item.bulkStock <= item.minThreshold * 3;
                const suggestedReorder = Math.max(item.minThreshold * 5 - (item.bulkStock + item.dispensaryStock), 50);

                return (
                  <div
                    key={`modal-low-${item.id}`}
                    className="p-4 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] space-y-3 hover:border-[#7c5cf0]/50 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#1a1d33] dark:text-white text-sm">{item.name}</span>
                        <span className="text-[10px] font-mono font-bold bg-white dark:bg-[#151a33] text-[#4a5072] dark:text-[#b4bad6] border border-[#d9dcee] dark:border-[#2c3262] px-1.5 py-0.5 rounded-[6px]">
                          {item.code}
                        </span>
                        <span className="text-[10px] font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c] px-2 py-0.5 rounded-[6px]">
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
                          className="px-2.5 py-1.5 bg-white dark:bg-[#151a33] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] text-xs font-semibold transition-all cursor-pointer flex items-center gap-1"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                          Transfer Stock
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onNavigateTab('procurement');
                          }}
                          className="px-2.5 py-1.5 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[8px] text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Order / LPO
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                      <div
                        className={`p-2.5 rounded-[10px] border ${
                          isLowDisp
                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                            : 'bg-white dark:bg-[#151a33] border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6]'
                        }`}
                      >
                        <span className="text-[10px] uppercase font-sans font-bold block opacity-70">Dispensary Stock</span>
                        <div className="flex items-baseline justify-between mt-0.5">
                          <span className="text-base font-bold">{item.dispensaryStock} {item.unit}</span>
                          <span className="text-[10px] opacity-80">Min: {item.minThreshold}</span>
                        </div>
                      </div>

                      <div
                        className={`p-2.5 rounded-[10px] border ${
                          isLowBlk
                            ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                            : 'bg-white dark:bg-[#151a33] border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6]'
                        }`}
                      >
                        <span className="text-[10px] uppercase font-sans font-bold block opacity-70">Bulk Room Store</span>
                        <div className="flex items-baseline justify-between mt-0.5">
                          <span className="text-base font-bold">{item.bulkStock} {item.unit}</span>
                          <span className="text-[10px] opacity-80">Min: {item.minThreshold * 3}</span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-[10px] border bg-[#ede9fe]/60 dark:bg-[#2a1f5c]/40 border-[#7c5cf0]/30 dark:border-[#7c5cf0]/40 text-[#5b3fd0] dark:text-[#c4b5fd]">
                        <span className="text-[10px] uppercase font-sans font-bold block opacity-80">Suggested Reorder Qty</span>
                        <div className="flex items-baseline justify-between mt-0.5">
                          <span className="text-base font-bold">+{suggestedReorder} {item.unit}</span>
                          <span className="text-[10px] font-sans font-bold">LPO Rec</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-[#d9dcee] dark:border-[#2c3262]">
          <span className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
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
                className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-semibold text-xs rounded-[10px] transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Open Procurement Manager
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-xs rounded-[10px] transition-all cursor-pointer"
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
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-4xl w-full max-h-[90vh] flex flex-col p-4 sm:p-5 space-y-3 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
        <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[#ede9fe] dark:bg-[#2a1f5c] rounded-[10px] text-[#5b3fd0] dark:text-[#c4b5fd]">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1a1d33] dark:text-white">System Data Audit Trail</h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
                Event tracking for patient records, billing settlements, clinical actions, and inventory transactions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white rounded-[8px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 justify-between items-center bg-[#f4f5fb] dark:bg-[#0b0e1f] p-3 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#4a5072] dark:text-[#b4bad6]" />
            <input
              type="text"
              placeholder="Search audit trail..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] text-xs font-medium text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
            />
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto text-xs">
            {(['all', 'security', 'care', 'billing', 'stock'] as const).map((cat) => (
              <button
                key={`audit-cat-${cat}`}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-[8px] font-semibold capitalize transition-all cursor-pointer whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-[#7c5cf0] text-white shadow-xs'
                    : 'bg-white dark:bg-[#151a33] text-[#4a5072] dark:text-[#b4bad6] border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#ede9fe]/50 dark:hover:bg-[#1b2141]'
                }`}
              >
                {cat === 'all' ? 'All Events' : cat === 'security' ? 'DB Audit Logs' : cat === 'care' ? 'Patient Care' : cat === 'billing' ? 'Billing' : 'Stock'}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] overflow-hidden flex-1 min-h-0 overflow-y-auto text-xs">
          <table className="w-full text-left">
            <thead className="bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] font-semibold border-b border-[#d9dcee] dark:border-[#2c3262]">
              <tr>
                <th className="p-2.5">Timestamp</th>
                <th className="p-2.5">Category</th>
                <th className="p-2.5">Event Action</th>
                <th className="p-2.5">Entity Reference</th>
                <th className="p-2.5 text-right">Operator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d9dcee]/70 dark:divide-[#2c3262]/70 text-[#1a1d33] dark:text-[#e8eaf6] font-mono tabular-nums">
              {events.map((evt) => (
                <tr key={evt.id} className="hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141]">
                  <td className="p-2.5 text-[#4a5072] dark:text-[#b4bad6] font-sans">{evt.time}</td>
                  <td className="p-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-[6px] text-[10px] font-bold capitalize font-sans ${
                        evt.category === 'security'
                          ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                          : evt.category === 'billing'
                          ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                          : evt.category === 'care'
                          ? 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200'
                          : 'bg-[#ede9fe] text-[#5b3fd0] dark:bg-[#2a1f5c] dark:text-[#c4b5fd]'
                      }`}
                    >
                      {evt.category === 'security' ? 'DB Security' : evt.category}
                    </span>
                  </td>
                  <td className="p-2.5 font-bold font-sans text-[#1a1d33] dark:text-white">{evt.action}</td>
                  <td className="p-2.5 font-sans">{evt.ref}</td>
                  <td className="p-2.5 text-right font-sans font-bold text-[#5b3fd0] dark:text-[#c4b5fd]">{evt.user}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-between items-center pt-3 border-t border-[#d9dcee] dark:border-[#2c3262]">
          <span className="text-xs text-[#4a5072] dark:text-[#b4bad6]">Showing top audit logs for current session</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-semibold text-xs rounded-[10px] cursor-pointer shadow-xs"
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
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-2xl w-full p-4 sm:p-5 space-y-3.5 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
        <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[#ede9fe] dark:bg-[#2a1f5c] rounded-[10px] text-[#5b3fd0] dark:text-[#c4b5fd]">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1a1d33] dark:text-white">Database Backup &amp; Recovery</h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
                Export full system JSON snapshot or review local database health status.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white rounded-[8px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs text-[#1a1d33] dark:text-white uppercase tracking-wider">Live System Data Volume</span>
            <span className="text-xs font-mono font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-[6px]">
              Status: Healthy
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs tabular-nums">
            {[
              { label: 'Patients', count: patients.length },
              { label: 'Stock Codes', count: inventory.length },
              { label: 'Invoices', count: invoices.length },
              { label: 'Staff Users', count: staffMembers.length },
            ].map((stat) => (
              <div key={stat.label} className="p-2.5 bg-white dark:bg-[#151a33] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] text-center">
                <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] block font-sans">{stat.label}</span>
                <span className="text-base font-extrabold text-[#5b3fd0] dark:text-[#c4b5fd]">{stat.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs text-[#1a1d33] dark:text-white">Backup &amp; Export Actions</h4>
            <span className="text-[11px] font-mono text-[#4a5072] dark:text-[#b4bad6]">
              Last recorded:{' '}
              {clinicSettings?.lastBackupAt
                ? new Date(clinicSettings.lastBackupAt).toLocaleString()
                : 'Never'}
            </span>
          </div>
          {backupNotice && (
            <div className="p-2.5 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{backupNotice}</span>
            </div>
          )}
          <div className="p-4 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h5 className="font-bold text-xs text-[#1a1d33] dark:text-white">Full JSON Database Dump</h5>
              <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
                Download complete snapshot of all patient files, consultations, financial ledgers, and inventory catalog.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-semibold text-xs rounded-[10px] cursor-pointer transition-all shrink-0 flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-4 h-4" />
              Download Backup JSON
            </button>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-[#d9dcee] dark:border-[#2c3262]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-xs rounded-[10px] cursor-pointer"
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

    const parsedCostRaw = typeof unitCost === 'string' ? (unitCost.trim() === '' ? NaN : parseFloat(unitCost)) : unitCost;
    const parsedPriceRaw = typeof unitPrice === 'string' ? (unitPrice.trim() === '' ? NaN : parseFloat(unitPrice)) : unitPrice;
    const finalCost = !isNaN(parsedCostRaw) && parsedCostRaw >= 0 ? parsedCostRaw : selectedItem.costPrice;
    const finalPrice = !isNaN(parsedPriceRaw) && parsedPriceRaw >= 0 ? parsedPriceRaw : selectedItem.unitPrice;
    const newBulkStock = selectedItem.bulkStock + parsedQty;

    const cleanedTariffs: Record<string, number> = {};
    Object.entries(insuranceTariffs).forEach(([pId, val]) => {
      if (val === '' || val === undefined || val === null) return;
      const num = typeof val === 'string' ? parseFloat(val) : Number(val);
      if (!isNaN(num) && num >= 0) cleanedTariffs[pId] = num;
    });

    if (onUpdateInventoryItem) {
      onUpdateInventoryItem({
        ...selectedItem,
        bulkStock: newBulkStock,
        costPrice: finalCost,
        unitPrice: finalPrice,
        supplier: supplier.trim() || selectedItem.supplier,
        batchNumber: batchNo.trim() || selectedItem.batchNumber,
        expiryDate: expiryDate.trim() || selectedItem.expiryDate,
        insuranceTariffs: Object.keys(cleanedTariffs).length > 0 ? cleanedTariffs : undefined,
      });
    } else if (onUpdateStockQuantity) {
      onUpdateStockQuantity(selectedItem.id, 'bulk', newBulkStock, `Stock Intake: +${parsedQty} ${selectedItem.unit} via ${source}`);
    }

    const totalExpenseAmount = parsedQty * finalCost;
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

  const parsedQtyPreview = typeof qty === 'string' ? parseInt(qty, 10) || 0 : qty;
  const previewCostRaw = String(unitCost).trim() === '' ? NaN : Number(unitCost);
  const effectivePreviewCost = !isNaN(previewCostRaw) && previewCostRaw >= 0 ? previewCostRaw : (selectedItem?.costPrice ?? 0);
  const totalCostPreview = (Number(qty) || 0) * effectivePreviewCost;

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-4xl w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible p-4 sm:p-5 space-y-3 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
        {/* Compact Header */}
        <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-[#ede9fe] dark:bg-[#2a1f5c] rounded-[10px] text-[#5b3fd0] dark:text-[#c4b5fd] shrink-0">
              <Plus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-[#1a1d33] dark:text-white leading-tight">
                Add Stock Intake
              </h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] truncate">
                Record non-LPO cash purchases, supplier deliveries, and emergency intake for Bulk Store.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white rounded-[8px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {successMsg && (
          <div className="px-3 py-2 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-xs border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 font-semibold shadow-xs">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-3">
          {/* Item Selector & Live Balance Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-end">
            <div className="lg:col-span-6">
              <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                Stock Item to Receive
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
                className="w-full h-9 px-3 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] font-medium"
              >
                {inventory.map(i => (
                  <option key={i.id} value={i.id}>
                    {i.code} - {i.name} ({i.category}) [Bulk: {i.bulkStock} {i.unit}]
                  </option>
                ))}
              </select>
            </div>

            {selectedItem && (
              <div className="lg:col-span-6 h-9 px-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] grid grid-cols-3 gap-2 items-center text-xs tabular-nums">
                <div className="flex items-center justify-between lg:block truncate">
                  <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] mr-1">Bulk:</span>
                  <span className="font-mono font-bold text-[#5b3fd0] dark:text-[#c4b5fd]">
                    {selectedItem.bulkStock.toLocaleString()} {selectedItem.unit}
                  </span>
                </div>
                <div className="flex items-center justify-between lg:block truncate">
                  <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] mr-1">Cost:</span>
                  <span className="font-mono font-bold text-[#1a1d33] dark:text-white">
                    {currency} {selectedItem.costPrice}
                  </span>
                </div>
                <div className="flex items-center justify-between lg:block truncate">
                  <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] mr-1">Cash:</span>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                    {currency} {selectedItem.unitPrice}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Compact Two-Column Body */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
            {/* Left Column: Quantities, Pricing, Source & Batch */}
            <div className="lg:col-span-7 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Qty Received ({selectedItem?.unit || 'Units'})
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="w-full h-9 px-2.5 text-sm font-mono tabular-nums font-bold rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Unit Cost ({currency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={unitCost}
                    onChange={(e) => setUnitCost(e.target.value)}
                    placeholder={String(selectedItem?.costPrice ?? 0)}
                    className="w-full h-9 px-2.5 text-sm font-mono tabular-nums font-bold rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] mb-1 flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Cash Price ({currency})</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    placeholder={String(selectedItem?.unitPrice ?? 0)}
                    className="w-full h-9 px-2.5 text-sm font-mono tabular-nums font-bold rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Intake Source / Channel
                  </label>
                  <select
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] font-medium"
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
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Supplier / Vendor (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Apex Pharma Ltd"
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Batch / Lot Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BATCH-2026-X1"
                    value={batchNo}
                    onChange={(e) => setBatchNo(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs font-mono rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Shelf Expiry Date
                  </label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs font-mono rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Voucher / Invoice Ref
                  </label>
                  <input
                    type="text"
                    placeholder="Receipt #8892"
                    value={invoiceRef}
                    onChange={(e) => setInvoiceRef(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                  Notes / Remarks (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Received directly by storekeeper, batch verified"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                />
              </div>
            </div>

            {/* Right Column: Insurance Tariffs & Expense Toggle */}
            <div className="lg:col-span-5 flex flex-col justify-start gap-2.5">
              {activeInsuranceProviders.length > 0 && (
                <div className="flex-1 p-3 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Insurance Scheme Tariffs</span>
                    </span>
                    <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] whitespace-nowrap">
                      Blank = auto markup
                    </span>
                  </div>

                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
                    {activeInsuranceProviders.map(provider => {
                      const parsedBase = String(unitPrice).trim() === '' ? NaN : parseFloat(String(unitPrice));
                      const base = !isNaN(parsedBase) && parsedBase >= 0 ? parsedBase : (selectedItem?.unitPrice ?? 0);
                      const autoRate = base > 0 ? Math.round(base * (1 + provider.defaultMarkupPercent / 100)) : 0;
                      const customVal = insuranceTariffs[provider.id];

                      return (
                        <div
                          key={provider.id}
                          className="px-2.5 py-1.5 rounded-[10px] bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 truncate">
                              <span className="font-semibold text-[#1a1d33] dark:text-white truncate">{provider.name}</span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] font-bold shrink-0">
                                {provider.code}
                              </span>
                            </div>
                            <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums block">
                              Auto: {currency} {autoRate} ({provider.defaultMarkupPercent > 0 ? `+${provider.defaultMarkupPercent}%` : `${provider.defaultMarkupPercent}%`})
                            </span>
                          </div>

                          <div className="w-24 shrink-0">
                            <input
                              type="number"
                              min={0}
                              step="any"
                              placeholder={String(autoRate)}
                              value={customVal ?? ''}
                              onChange={(e) => setInsuranceTariffs(prev => ({ ...prev, [provider.id]: e.target.value }))}
                              className="w-full h-7 px-2 text-xs font-mono tabular-nums font-bold rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] text-right"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-[#1a1d33] dark:text-white flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd] shrink-0" />
                    <span className="truncate">Record Expense Transaction</span>
                  </span>
                  <span className="text-xs text-[#4a5072] dark:text-[#b4bad6] block font-mono tabular-nums mt-0.5">
                    Total Cost: {currency} {totalCostPreview.toLocaleString()}
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={recordExpense}
                    onChange={(e) => setRecordExpense(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-[#b9bfdc] peer-focus:outline-none rounded-full peer dark:bg-[#2c3262] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#b9bfdc] after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#7c5cf0]"></div>
                </label>
              </div>
            </div>
          </div>

          {/* Compact Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
            <div className="text-xs text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
              {selectedItem && (
                <span>
                  New bulk balance:{' '}
                  <strong className="font-mono text-[#1a1d33] dark:text-white">
                    {(selectedItem.bulkStock + Math.max(0, parsedQtyPreview)).toLocaleString()} {selectedItem.unit}
                  </strong>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-xs rounded-[10px] cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-semibold text-xs rounded-[10px] cursor-pointer shadow-xs transition-all flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add Stock to Bulk Store</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
