import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  Calculator,
  Check,
  CheckCircle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FileCheck2,
  FileText,
  Printer,
  RefreshCw,
  Scale,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import StocktakeReportModal from '../StocktakeReportModal';
import { ListPagination } from '../ListPagination';
import { ClinicSettings, InventoryItem, StocktakeRecord } from '../../types';
import { toast } from '../../lib/toast';

const DEFAULT_STOCKTAKES: StocktakeRecord[] = [
  {
    id: 'STK-001',
    sessionId: 'STK-2026-07',
    itemId: 'M-001',
    itemCode: 'AMX500',
    itemName: 'Amoxicillin 500mg',
    category: 'Antibiotic',
    unit: 'Capsules',
    systemStock: 2000,
    physicalCount: 2000,
    varianceQty: 0,
    costPrice: 20,
    varianceValue: 0,
    status: 'balanced',
    conductedBy: 'Chief Pharmacist Chisomo',
    timestamp: '2026-07-28T14:30:00-07:00',
    reason: 'Routine Periodic Stocktake',
    notes: 'Warehouse batch verified. Perfect match with ledger count.',
  },
  {
    id: 'STK-002',
    sessionId: 'STK-2026-07',
    itemId: 'M-002',
    itemCode: 'PARA500',
    itemName: 'Paracetamol 500mg',
    category: 'Analgesic',
    unit: 'Tablets',
    systemStock: 5050,
    physicalCount: 5000,
    varianceQty: -50,
    costPrice: 3,
    varianceValue: -150,
    status: 'shortage',
    conductedBy: 'Chief Pharmacist Chisomo',
    timestamp: '2026-07-28T14:45:00-07:00',
    reason: 'Damaged / Broken in Warehouse',
    notes: 'One pack of 50 damaged during storage rearrangement and discarded.',
  },
  {
    id: 'STK-003',
    sessionId: 'STK-2026-07',
    itemId: 'M-003',
    itemCode: 'AML5',
    itemName: 'Amlodipine 5mg',
    category: 'Antihypertensive',
    unit: 'Tablets',
    systemStock: 790,
    physicalCount: 800,
    varianceQty: 10,
    costPrice: 8,
    varianceValue: 80,
    status: 'surplus',
    conductedBy: 'Chief Pharmacist Chisomo',
    timestamp: '2026-07-28T15:00:00-07:00',
    reason: 'Direct Supplier Sample Intake',
    notes: 'Supplier rep added 10 bonus units not recorded on prior invoice.',
  },
  {
    id: 'STK-004',
    sessionId: 'STK-2026-07',
    itemId: 'M-004',
    itemCode: 'MET500',
    itemName: 'Metformin 500mg',
    category: 'Antidiabetic',
    unit: 'Tablets',
    systemStock: 1515,
    physicalCount: 1500,
    varianceQty: -15,
    costPrice: 10,
    varianceValue: -150,
    status: 'shortage',
    conductedBy: 'Chief Pharmacist Chisomo',
    timestamp: '2026-07-28T15:15:00-07:00',
    reason: 'Routine Periodic Stocktake',
    notes: 'Slight strip packing shortfall verified during manual count.',
  },
];

interface AdminStocktakeSectionProps {
  inventory: InventoryItem[];
  currency: string;
  clinicSettings?: ClinicSettings;
  stocktakes?: StocktakeRecord[];
  onSaveStocktakeRecords?: (records: StocktakeRecord[]) => Promise<boolean> | void;
  onUpdateStockQuantity?: (itemId: string, location: 'bulk' | 'dispensary', newQuantity: number, reason?: string) => void;
  onUpdateInventoryItem?: (updatedItem: InventoryItem) => void;
}

export const AdminStocktakeSection: React.FC<AdminStocktakeSectionProps> = ({
  inventory,
  currency,
  clinicSettings,
  stocktakes: propStocktakes,
  onSaveStocktakeRecords,
  onUpdateStockQuantity,
  onUpdateInventoryItem,
}) => {
  const [localStocktakes, setLocalStocktakes] = useState<StocktakeRecord[]>(() => {
    if (propStocktakes) return propStocktakes;
    const saved = localStorage.getItem('opd_stocktakes');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_STOCKTAKES;
      }
    }
    return DEFAULT_STOCKTAKES;
  });

  const stocktakes = propStocktakes ?? localStocktakes;

  useEffect(() => {
    if (!propStocktakes) {
      localStorage.setItem('opd_stocktakes', JSON.stringify(localStocktakes));
    }
  }, [localStocktakes, propStocktakes]);

  const [isStocktakeModalOpen, setIsStocktakeModalOpen] = useState(false);
  const [stocktakeItem, setStocktakeItem] = useState<InventoryItem | null>(null);
  const [stocktakePhysicalCount, setStocktakePhysicalCount] = useState<number | string>('');
  const [stocktakeAuditor, setStocktakeAuditor] = useState<string>('Chief Pharmacist Chisomo');
  const [stocktakeReason, setStocktakeReason] = useState<string>('Routine Periodic Stocktake');
  const [stocktakeNotes, setStocktakeNotes] = useState<string>('');
  const [stocktakeSuccessMsg, setStocktakeSuccessMsg] = useState<string>('');
  const [stocktakeActiveSessionId, setStocktakeActiveSessionId] = useState<string>(() => `STK-${new Date().toISOString().slice(0, 7)}`);

  const [stocktakeActiveMode, setStocktakeActiveMode] = useState<'sheet' | 'history'>('sheet');
  const [sheetPhysicalCounts, setSheetPhysicalCounts] = useState<Record<string, string | number>>({});
  const [sheetReasons, setSheetReasons] = useState<Record<string, string>>({});
  const [sheetNotes, setSheetNotes] = useState<Record<string, string>>({});
  const [sheetAuditor, setSheetAuditor] = useState<string>('Chief Pharmacist Chisomo');
  const [sheetSessionId, setSheetSessionId] = useState<string>(() => `STK-${new Date().toISOString().slice(0, 7)}`);
  const [sheetDefaultReason, setSheetDefaultReason] = useState<string>('Routine Periodic Stocktake');
  const [sheetSearch, setSheetSearch] = useState<string>('');
  const [sheetCategoryFilter, setSheetCategoryFilter] = useState<string>('all');
  const [sheetStatusFilter, setSheetStatusFilter] = useState<'all' | 'variances' | 'shortages' | 'surpluses' | 'balanced' | 'uncounted'>('all');
  const [sheetBatchSuccessMsg, setSheetBatchSuccessMsg] = useState<string>('');

  const [stocktakeSearch, setStocktakeSearch] = useState<string>('');
  const [stocktakeCategoryFilter, setStocktakeCategoryFilter] = useState<string>('all');
  const [stocktakeDiscrepancyFilter, setStocktakeDiscrepancyFilter] = useState<'all' | 'discrepancies_only' | 'shortages_only' | 'surpluses_only' | 'balanced_only'>('all');
  const [stocktakePage, setStocktakePage] = useState<number>(1);
  const [stocktakePerPage, setStocktakePerPage] = useState<number>(15);
  const [stocktakeSortOrder, setStocktakeSortOrder] = useState<'asc' | 'desc'>('desc');
  const [isStocktakeReportModalOpen, setIsStocktakeReportModalOpen] = useState<boolean>(false);

  const handleOpenStocktake = (item?: InventoryItem) => {
    const targetItem = item || inventory[0] || null;
    setStocktakeItem(targetItem);
    setStocktakePhysicalCount(targetItem ? targetItem.bulkStock : 0);
    setStocktakeAuditor('Chief Pharmacist Chisomo');
    setStocktakeReason('Routine Periodic Stocktake');
    setStocktakeNotes('');
    setStocktakeSuccessMsg('');
    setIsStocktakeModalOpen(true);
  };

  const handleSaveStocktake = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stocktakeItem) return;

    const physicalCount = typeof stocktakePhysicalCount === 'string' ? parseInt(stocktakePhysicalCount, 10) || 0 : stocktakePhysicalCount;
    const systemStock = stocktakeItem.bulkStock;
    const varianceQty = physicalCount - systemStock;
    const varianceValue = varianceQty * stocktakeItem.costPrice;
    const status: 'balanced' | 'surplus' | 'shortage' = varianceQty === 0 ? 'balanced' : varianceQty > 0 ? 'surplus' : 'shortage';

    const newRecord: StocktakeRecord = {
      id: `STK-${Date.now().toString().slice(-6)}`,
      sessionId: stocktakeActiveSessionId || `STK-${new Date().toISOString().slice(0, 7)}`,
      itemId: stocktakeItem.id,
      itemCode: stocktakeItem.code,
      itemName: stocktakeItem.name,
      category: stocktakeItem.category,
      unit: stocktakeItem.unit,
      systemStock,
      physicalCount,
      varianceQty,
      costPrice: stocktakeItem.costPrice,
      varianceValue,
      status,
      conductedBy: stocktakeAuditor || 'Chief Pharmacist Chisomo',
      timestamp: new Date().toISOString(),
      reason: stocktakeReason,
      notes: stocktakeNotes,
    };

    if (onSaveStocktakeRecords) {
      onSaveStocktakeRecords([newRecord]);
    } else {
      setLocalStocktakes(prev => [newRecord, ...prev]);

      if (onUpdateStockQuantity) {
        onUpdateStockQuantity(
          stocktakeItem.id,
          'bulk',
          physicalCount,
          `Stocktake Reconciliation: ${varianceQty >= 0 ? `+${varianceQty}` : varianceQty} ${stocktakeItem.unit} (${stocktakeReason})`
        );
      } else if (onUpdateInventoryItem) {
        onUpdateInventoryItem({ ...stocktakeItem, bulkStock: physicalCount });
      }
    }

    const varianceText =
      varianceQty === 0
        ? 'Balanced (0 variance)'
        : varianceQty > 0
          ? `Surplus (+${varianceQty} ${stocktakeItem.unit}, +${currency} ${varianceValue.toLocaleString()})`
          : `Shortage (${varianceQty} ${stocktakeItem.unit}, -${currency} ${Math.abs(varianceValue).toLocaleString()})`;

    setStocktakeSuccessMsg(`Stocktake saved for ${stocktakeItem.name}! Ledger reconciled to ${physicalCount.toLocaleString()} ${stocktakeItem.unit}. [${varianceText}]`);
    setTimeout(() => {
      setStocktakeSuccessMsg('');
      setIsStocktakeModalOpen(false);
      setStocktakeItem(null);
    }, 1600);
  };

  const handleExportStocktakeReportCSV = () => {
    const headers = ['Audit ID', 'Session ID', 'Date & Time', 'Item Code', 'Item Name', 'Category', 'Unit', 'System Ledger Qty', 'Physical Counted Qty', 'Variance Qty', 'Unit Cost Price', 'Total Variance Value', 'Status', 'Discrepancy Reason', 'Auditor / Conducted By', 'Notes'];
    const rows = stocktakes.map(r => [
      `"${r.id}"`, `"${r.sessionId}"`, `"${new Date(r.timestamp).toLocaleString()}"`, `"${r.itemCode}"`,
      `"${r.itemName.replace(/"/g, '""')}"`, `"${r.category}"`, `"${r.unit}"`, r.systemStock, r.physicalCount,
      r.varianceQty, r.costPrice, r.varianceValue, `"${r.status.toUpperCase()}"`,
      `"${r.reason.replace(/"/g, '""')}"`, `"${r.conductedBy.replace(/"/g, '""')}"`, `"${(r.notes || '').replace(/"/g, '""')}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Stocktake_Audit_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSheetCountChange = (itemId: string, value: string | number) => {
    setSheetPhysicalCounts(prev => ({ ...prev, [itemId]: value }));
    if (sheetBatchSuccessMsg) setSheetBatchSuccessMsg('');
  };

  const handleMatchSystemStock = (itemId: string) => {
    const item = inventory.find(i => i.id === itemId);
    if (item) {
      setSheetPhysicalCounts(prev => ({ ...prev, [itemId]: item.bulkStock }));
      if (sheetBatchSuccessMsg) setSheetBatchSuccessMsg('');
    }
  };

  const handleAutoFillAllStock = () => {
    const filled: Record<string, number> = {};
    inventory.forEach(item => { filled[item.id] = item.bulkStock; });
    setSheetPhysicalCounts(filled);
    if (sheetBatchSuccessMsg) setSheetBatchSuccessMsg('');
  };

  const handleClearAllSheet = () => {
    if (Object.keys(sheetPhysicalCounts).length === 0) return;
    if (window.confirm('Are you sure you want to clear all entered physical counts in this sheet?')) {
      setSheetPhysicalCounts({});
      setSheetReasons({});
      setSheetNotes({});
      setSheetBatchSuccessMsg('');
    }
  };

  const handleSaveBatchStocktake = () => {
    const countedItemIds = Object.keys(sheetPhysicalCounts).filter(id => {
      const val = sheetPhysicalCounts[id];
      return val !== '' && val !== undefined && val !== null;
    });
    if (countedItemIds.length === 0) {
      toast.warning('Please enter a physical count for at least one stock item before saving.');
      return;
    }

    const newRecords: StocktakeRecord[] = [];
    let balancedCount = 0;
    let shortageCount = 0;
    let surplusCount = 0;
    let totalShortageVal = 0;
    let totalSurplusVal = 0;

    countedItemIds.forEach(itemId => {
      const item = inventory.find(i => i.id === itemId);
      if (!item) return;

      const rawVal = sheetPhysicalCounts[itemId];
      const physicalCount = typeof rawVal === 'string' ? parseInt(rawVal, 10) || 0 : Number(rawVal);
      const systemStock = item.bulkStock;
      const varianceQty = physicalCount - systemStock;
      const varianceValue = varianceQty * item.costPrice;
      const status: 'balanced' | 'surplus' | 'shortage' = varianceQty === 0 ? 'balanced' : varianceQty > 0 ? 'surplus' : 'shortage';
      const reason = sheetReasons[itemId] || sheetDefaultReason || 'Routine Periodic Stocktake';
      const notes = sheetNotes[itemId] || '';

      if (status === 'balanced') balancedCount++;
      if (status === 'shortage') { shortageCount++; totalShortageVal += Math.abs(varianceValue); }
      if (status === 'surplus') { surplusCount++; totalSurplusVal += varianceValue; }

      newRecords.push({
        id: `STK-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`,
        sessionId: sheetSessionId || `STK-${new Date().toISOString().slice(0, 7)}`,
        itemId: item.id, itemCode: item.code, itemName: item.name, category: item.category, unit: item.unit,
        systemStock, physicalCount, varianceQty, costPrice: item.costPrice, varianceValue, status,
        conductedBy: sheetAuditor || 'Chief Pharmacist Chisomo',
        timestamp: new Date().toISOString(),
        reason, notes,
      });

      if (!onSaveStocktakeRecords) {
        if (onUpdateStockQuantity) {
          onUpdateStockQuantity(item.id, 'bulk', physicalCount, `Batch Stocktake (${sheetSessionId}): ${varianceQty >= 0 ? `+${varianceQty}` : varianceQty} ${item.unit} (${reason})`);
        } else if (onUpdateInventoryItem) {
          onUpdateInventoryItem({ ...item, bulkStock: physicalCount });
        }
      }
    });

    if (onSaveStocktakeRecords) {
      onSaveStocktakeRecords(newRecords);
    } else {
      setLocalStocktakes(prev => [...newRecords, ...prev]);
    }
    const netDiscrepancy = totalSurplusVal - totalShortageVal;
    setSheetBatchSuccessMsg(
      `Successfully reconciled ${newRecords.length} items! (${balancedCount} balanced, ${shortageCount} shortages totaling -${currency} ${totalShortageVal.toLocaleString()}, ${surplusCount} surpluses totaling +${currency} ${totalSurplusVal.toLocaleString()}). Net variance: ${netDiscrepancy >= 0 ? `+${currency} ${netDiscrepancy.toLocaleString()}` : `-${currency} ${Math.abs(netDiscrepancy).toLocaleString()}`}.`
    );
  };

  // Live Sheet Filtering & Calculations
  const sheetFilteredItems = inventory.filter(item => {
    if (sheetSearch.trim()) {
      const q = sheetSearch.toLowerCase();
      if (!item.name.toLowerCase().includes(q) && !item.code.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) return false;
    }
    if (sheetCategoryFilter !== 'all' && item.category !== sheetCategoryFilter) return false;
    const rawCount = sheetPhysicalCounts[item.id];
    const isCounted = rawCount !== undefined && rawCount !== '';
    const physical = isCounted ? (typeof rawCount === 'string' ? parseInt(rawCount, 10) || 0 : Number(rawCount)) : null;
    const variance = physical !== null ? physical - item.bulkStock : null;

    if (sheetStatusFilter === 'uncounted') return !isCounted;
    if (sheetStatusFilter === 'balanced') return isCounted && variance === 0;
    if (sheetStatusFilter === 'variances') return isCounted && variance !== 0;
    if (sheetStatusFilter === 'shortages') return isCounted && variance !== null && variance < 0;
    if (sheetStatusFilter === 'surpluses') return isCounted && variance !== null && variance > 0;
    return true;
  });

  const sheetTotalItemsCount = inventory.length;
  const sheetCountedItemsList = inventory.filter(i => sheetPhysicalCounts[i.id] !== undefined && sheetPhysicalCounts[i.id] !== '');
  const sheetCountedCount = sheetCountedItemsList.length;
  const sheetBalancedList = sheetCountedItemsList.filter(i => Number(sheetPhysicalCounts[i.id]) - i.bulkStock === 0);
  const sheetShortageList = sheetCountedItemsList.filter(i => Number(sheetPhysicalCounts[i.id]) - i.bulkStock < 0);
  const sheetSurplusList = sheetCountedItemsList.filter(i => Number(sheetPhysicalCounts[i.id]) - i.bulkStock > 0);
  const sheetTotalShortageValue = sheetShortageList.reduce((sum, i) => sum + Math.abs(Number(sheetPhysicalCounts[i.id]) - i.bulkStock) * i.costPrice, 0);
  const sheetTotalSurplusValue = sheetSurplusList.reduce((sum, i) => sum + (Number(sheetPhysicalCounts[i.id]) - i.bulkStock) * i.costPrice, 0);
  const sheetNetDiscrepancyValuation = sheetTotalSurplusValue - sheetTotalShortageValue;

  const filteredStocktakes = stocktakes.filter(st => {
    if (stocktakeSearch.trim()) {
      const q = stocktakeSearch.toLowerCase();
      const matches = st.itemName.toLowerCase().includes(q) || st.itemCode.toLowerCase().includes(q) ||
        st.id.toLowerCase().includes(q) || st.sessionId.toLowerCase().includes(q) ||
        st.conductedBy.toLowerCase().includes(q) || st.reason.toLowerCase().includes(q) ||
        (st.notes && st.notes.toLowerCase().includes(q));
      if (!matches) return false;
    }
    if (stocktakeCategoryFilter !== 'all' && st.category !== stocktakeCategoryFilter) return false;
    if (stocktakeDiscrepancyFilter === 'discrepancies_only' && st.status === 'balanced') return false;
    if (stocktakeDiscrepancyFilter === 'shortages_only' && st.status !== 'shortage') return false;
    if (stocktakeDiscrepancyFilter === 'surpluses_only' && st.status !== 'surplus') return false;
    if (stocktakeDiscrepancyFilter === 'balanced_only' && st.status !== 'balanced') return false;
    return true;
  });

  const sortedStocktakes = [...filteredStocktakes].sort((a, b) => {
    const timeA = new Date(a.timestamp).getTime();
    const timeB = new Date(b.timestamp).getTime();
    return stocktakeSortOrder === 'asc' ? timeA - timeB : timeB - timeA;
  });

  const totalStocktakeRecords = sortedStocktakes.length;
  const currentStocktakeRecords = stocktakePerPage >= 99999 ? sortedStocktakes : sortedStocktakes.slice((stocktakePage - 1) * stocktakePerPage, stocktakePage * stocktakePerPage);
  const historyBalancedCount = stocktakes.filter(s => s.status === 'balanced').length;
  const historyShortages = stocktakes.filter(s => s.status === 'shortage');
  const historySurpluses = stocktakes.filter(s => s.status === 'surplus');
  const historyTotalShortageValue = historyShortages.reduce((sum, s) => sum + Math.abs(s.varianceValue), 0);
  const historyTotalSurplusValue = historySurpluses.reduce((sum, s) => sum + s.varianceValue, 0);
  const historyNetVarianceValuation = stocktakes.reduce((sum, s) => sum + s.varianceValue, 0);

  return (
    <>
      <div className="space-y-5 animate-fadeIn">
        <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-[#7c5cf0]/10 rounded-xl text-[#7c5cf0] border border-[#7c5cf0]/25 shrink-0">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#1a1d33] dark:text-[#e8eaf6] flex items-center gap-2">
                  Stock Taking &amp; Physical Count Ledger
                </h3>
                <p className="text-xs text-[#686f94] dark:text-[#9ea5cc] mt-0.5">
                  Rapidly count available shelf inventory, view live stock variations &amp; valuation impact, and reconcile bulk store ledgers.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex bg-[#f4f5fb] dark:bg-[#0b0e1f] p-1 rounded-xl border border-[#d9dcee] dark:border-[#2c3262] gap-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setStocktakeActiveMode('sheet')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    stocktakeActiveMode === 'sheet' ? 'bg-[#7c5cf0] text-white shadow-xs' : 'text-[#686f94] dark:text-[#9ea5cc] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                  }`}
                >
                  <Boxes className="w-3.5 h-3.5" />
                  <span>Live Stocktake Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStocktakeActiveMode('history')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    stocktakeActiveMode === 'history' ? 'bg-[#7c5cf0] text-white shadow-xs' : 'text-[#686f94] dark:text-[#9ea5cc] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                  }`}
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>Audit History</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsStocktakeReportModalOpen(true)}
                className="px-3.5 py-2 bg-[#7c5cf0]/10 hover:bg-[#7c5cf0]/20 text-[#7c5cf0] dark:text-[#a894ff] font-bold text-xs rounded-xl border border-[#7c5cf0]/30 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <FileText className="w-4 h-4" />
                <span>Print Audit Report</span>
              </button>

              <button
                type="button"
                onClick={handleExportStocktakeReportCSV}
                className="px-3.5 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:border-[#7c5cf0] text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-xs rounded-xl border border-[#d9dcee] dark:border-[#2c3262] transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Download className="w-4 h-4 text-[#686f94] dark:text-[#9ea5cc]" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-3 border-t border-[#d9dcee] dark:border-[#2c3262]">
            <div className="p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-xl border border-[#d9dcee] dark:border-[#2c3262]">
              <div className="flex items-center justify-between text-[#686f94] dark:text-[#9ea5cc] mb-1">
                <span className="text-[11px] font-bold font-sans">{stocktakeActiveMode === 'sheet' ? 'Inventory Items' : 'Total Audits'}</span>
                <Scale className="w-3.5 h-3.5 text-[#7c5cf0]" />
              </div>
              <div className="text-xl font-extrabold text-[#1a1d33] dark:text-[#e8eaf6] font-mono tabular-nums">
                {stocktakeActiveMode === 'sheet' ? (
                  <>{sheetCountedCount} <span className="text-xs font-sans text-[#686f94] dark:text-[#9ea5cc] font-normal">/ {sheetTotalItemsCount} Counted</span></>
                ) : (
                  <>{stocktakes.length} <span className="text-xs font-sans text-[#686f94] dark:text-[#9ea5cc] font-normal">Records</span></>
                )}
              </div>
            </div>

            <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200/60 dark:border-emerald-800/60">
              <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-300 mb-1">
                <span className="text-[11px] font-bold font-sans">Balanced (100% Match)</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              </div>
              <div className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">
                {stocktakeActiveMode === 'sheet' ? sheetBalancedList.length : historyBalancedCount}{' '}
                <span className="text-xs font-sans text-emerald-600/70 font-normal">Items</span>
              </div>
            </div>

            <div className="p-3 bg-rose-50/50 dark:bg-rose-950/30 rounded-xl border border-rose-200/60 dark:border-rose-800/60">
              <div className="flex items-center justify-between text-rose-700 dark:text-rose-300 mb-1">
                <span className="text-[11px] font-bold font-sans">Shortage Incidents</span>
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
              </div>
              <div className="text-xl font-extrabold text-rose-600 dark:text-rose-400 font-mono tabular-nums">
                {stocktakeActiveMode === 'sheet' ? sheetShortageList.length : historyShortages.length}{' '}
                <span className="text-xs font-sans font-normal text-rose-500/80">
                  (-{currency} {(stocktakeActiveMode === 'sheet' ? sheetTotalShortageValue : historyTotalShortageValue).toLocaleString()})
                </span>
              </div>
            </div>

            <div className="p-3 bg-amber-50/50 dark:bg-amber-950/30 rounded-xl border border-amber-200/60 dark:border-amber-800/60">
              <div className="flex items-center justify-between text-amber-700 dark:text-amber-300 mb-1">
                <span className="text-[11px] font-bold font-sans">Surplus Incidents</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-amber-600" />
              </div>
              <div className="text-xl font-extrabold text-amber-700 dark:text-amber-300 font-mono tabular-nums">
                {stocktakeActiveMode === 'sheet' ? sheetSurplusList.length : historySurpluses.length}{' '}
                <span className="text-xs font-sans font-normal text-amber-600/80">
                  (+{currency} {(stocktakeActiveMode === 'sheet' ? sheetTotalSurplusValue : historyTotalSurplusValue).toLocaleString()})
                </span>
              </div>
            </div>

            {(() => {
              const netVal = stocktakeActiveMode === 'sheet' ? sheetNetDiscrepancyValuation : historyNetVarianceValuation;
              return (
                <div
                  className={`p-3 rounded-xl border col-span-2 sm:col-span-1 ${
                    netVal === 0
                      ? 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6]'
                      : netVal > 0
                        ? 'bg-[#7c5cf0]/10 border-[#7c5cf0]/30 text-[#1a1d33] dark:text-[#e8eaf6]'
                        : 'bg-rose-50/60 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between opacity-80 mb-1">
                    <span className="text-[11px] font-bold font-sans">Net Discrepancy</span>
                    <Calculator className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-xl font-extrabold font-mono tabular-nums">
                    {netVal >= 0 ? `+${currency} ${netVal.toLocaleString()}` : `-${currency} ${Math.abs(netVal).toLocaleString()}`}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {stocktakeActiveMode === 'sheet' && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] p-4 shadow-xs space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1">
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-[#686f94] dark:text-[#9ea5cc] uppercase mb-1">Stocktake Session ID</label>
                    <input type="text" value={sheetSessionId} onChange={(e) => setSheetSessionId(e.target.value)} className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]" placeholder="STK-2026-08" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-[#686f94] dark:text-[#9ea5cc] uppercase mb-1">Auditor / Staff In-Charge</label>
                    <input type="text" value={sheetAuditor} onChange={(e) => setSheetAuditor(e.target.value)} className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-medium focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]" placeholder="Chief Pharmacist Chisomo" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-[#686f94] dark:text-[#9ea5cc] uppercase mb-1">Default Count Reason</label>
                    <select value={sheetDefaultReason} onChange={(e) => setSheetDefaultReason(e.target.value)} className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-medium focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]">
                      <option value="Routine Periodic Stocktake">Routine Periodic Stocktake</option>
                      <option value="Monthly Bulk Store Audit">Monthly Bulk Store Audit</option>
                      <option value="Quarterly Physical Reconciliation">Quarterly Physical Reconciliation</option>
                      <option value="Annual Financial Year Audit">Annual Financial Year Audit</option>
                      <option value="Discrepancy Investigation">Discrepancy Investigation</option>
                      <option value="Emergency Stock Count">Emergency Stock Count</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 pt-1 lg:pt-0">
                  <button type="button" onClick={handleAutoFillAllStock} className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/80 text-emerald-700 dark:text-emerald-300 font-bold text-xs rounded-xl border border-emerald-200 dark:border-emerald-800 transition-all cursor-pointer flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>⚡ Fill All with Current Stock</span>
                  </button>
                  <button type="button" onClick={handleClearAllSheet} className="px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:border-[#7c5cf0] text-[#686f94] dark:text-[#9ea5cc] font-bold text-xs rounded-xl border border-[#d9dcee] dark:border-[#2c3262] transition-all cursor-pointer flex items-center gap-1">
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Clear Counts</span>
                  </button>
                  <button type="button" onClick={handleSaveBatchStocktake} className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e5] text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5 tabular-nums">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Save &amp; Reconcile Batch ({sheetCountedCount} Items)</span>
                  </button>
                </div>
              </div>

              {sheetBatchSuccessMsg && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-emerald-900 dark:text-emerald-200 animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold">{sheetBatchSuccessMsg}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button type="button" onClick={() => setIsStocktakeReportModalOpen(true)} className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg shadow-2xs cursor-pointer flex items-center gap-1">
                      <Printer className="w-3 h-3" />
                      <span>View &amp; Print Audit Report</span>
                    </button>
                    <button type="button" onClick={() => setStocktakeActiveMode('history')} className="px-3 py-1 bg-white dark:bg-[#151a33] hover:bg-[#f4f5fb] text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-[11px] rounded-lg border border-[#d9dcee] dark:border-[#2c3262] cursor-pointer flex items-center gap-1">
                      <span>View Audit History</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <input type="text" placeholder="Search available stock by name, code, category..." value={sheetSearch} onChange={(e) => setSheetSearch(e.target.value)} className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] font-medium" />
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-[#686f94] dark:text-[#9ea5cc]" />
                  </div>

                  <select value={sheetCategoryFilter} onChange={(e) => setSheetCategoryFilter(e.target.value)} className="px-3 py-1.5 text-xs rounded-xl border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-medium focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]">
                    <option value="all">All Categories</option>
                    <option value="Antibiotic">Antibiotic</option>
                    <option value="Analgesic">Analgesic</option>
                    <option value="Antihypertensive">Antihypertensive</option>
                    <option value="Antidiabetic">Antidiabetic</option>
                    <option value="Antihistamine">Antihistamine</option>
                    <option value="Supplies">Supplies</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="flex bg-[#f4f5fb] dark:bg-[#0b0e1f] p-1 rounded-xl border border-[#d9dcee] dark:border-[#2c3262] gap-1 text-[11px] font-bold overflow-x-auto scrollbar-none">
                  {[
                    { id: 'all' as const, label: `All (${inventory.length})`, active: 'bg-[#7c5cf0] text-white shadow-2xs' },
                    { id: 'variances' as const, label: `Variances Only (${sheetShortageList.length + sheetSurplusList.length})`, active: 'bg-[#7c5cf0] text-white shadow-2xs' },
                    { id: 'shortages' as const, label: `Shortages (${sheetShortageList.length})`, active: 'bg-rose-500 text-white shadow-2xs' },
                    { id: 'surpluses' as const, label: `Surpluses (${sheetSurplusList.length})`, active: 'bg-amber-500 text-white shadow-2xs' },
                    { id: 'balanced' as const, label: `Balanced (${sheetBalancedList.length})`, active: 'bg-emerald-600 text-white shadow-2xs' },
                    { id: 'uncounted' as const, label: `Pending (${inventory.length - sheetCountedCount})`, active: 'bg-slate-700 text-white shadow-2xs' },
                  ].map(b => (
                    <button key={b.id} type="button" onClick={() => setSheetStatusFilter(b.id)} className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer whitespace-nowrap tabular-nums ${sheetStatusFilter === b.id ? b.active : 'text-[#686f94] dark:text-[#9ea5cc] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'}`}>
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#d9dcee] dark:divide-[#2c3262] text-xs text-left">
                  <thead className="bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[10px] uppercase font-mono font-bold text-[#686f94] dark:text-[#9ea5cc]">
                    <tr>
                      <th className="px-3.5 py-3 w-12 text-center">#</th>
                      <th className="px-3.5 py-3 min-w-[200px]">Item Code &amp; Name</th>
                      <th className="px-3.5 py-3">Category</th>
                      <th className="px-3.5 py-3 text-right">Unit Cost</th>
                      <th className="px-3.5 py-3 text-center bg-[#eceefa] dark:bg-[#10142a] font-bold">Current System Qty (Ledger)</th>
                      <th className="px-3.5 py-3 text-center bg-[#7c5cf0]/10 font-bold text-[#7c5cf0] dark:text-[#a894ff] min-w-[220px]">Physical Stock (Shelf Count)</th>
                      <th className="px-3.5 py-3 text-center min-w-[190px]">Variation (Qty &amp; Valuation)</th>
                      <th className="px-3.5 py-3 min-w-[200px]">Discrepancy Reason / Remarks</th>
                      <th className="px-3.5 py-3 text-center w-24">Quick Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d9dcee]/70 dark:divide-[#2c3262]/80 text-[#1a1d33] dark:text-[#e8eaf6] font-sans">
                    {sheetFilteredItems.map((item, idx) => {
                      const rawCount = sheetPhysicalCounts[item.id];
                      const isCounted = rawCount !== undefined && rawCount !== '';
                      const physical = isCounted ? (typeof rawCount === 'string' ? parseInt(rawCount, 10) || 0 : Number(rawCount)) : null;
                      const varianceQty = physical !== null ? physical - item.bulkStock : null;
                      const varianceValue = varianceQty !== null ? varianceQty * item.costPrice : null;

                      return (
                        <tr
                          key={item.id}
                          className={`transition-colors ${
                            isCounted
                              ? varianceQty === 0
                                ? 'bg-emerald-50/20 dark:bg-emerald-950/10 hover:bg-emerald-50/40'
                                : varianceQty! < 0
                                  ? 'bg-rose-50/20 dark:bg-rose-950/10 hover:bg-rose-50/40'
                                  : 'bg-amber-50/20 dark:bg-amber-950/10 hover:bg-amber-50/40'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <td className="px-3.5 py-3 text-center font-mono text-[11px] text-slate-400">{idx + 1}</td>
                          <td className="px-3.5 py-3">
                            <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                              <span>{item.name}</span>
                              <span className="text-[10px] font-normal text-slate-400">({item.unit})</span>
                            </div>
                            <span className="text-[10px] font-mono text-slate-500 bg-slate-100 dark:bg-slate-900 px-1.5 py-0.5 rounded mt-0.5 inline-block">{item.code}</span>
                          </td>
                          <td className="px-3.5 py-3 text-slate-500 dark:text-slate-400">
                            <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-md text-[11px]">{item.category}</span>
                          </td>
                          <td className="px-3.5 py-3 text-right font-mono text-slate-600 dark:text-slate-400">{currency} {item.costPrice.toLocaleString()}</td>
                          <td className="px-3.5 py-3 text-center font-mono font-bold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-900/30">
                            <span className="text-sm">{item.bulkStock.toLocaleString()}</span> <span className="text-[10px] font-sans font-normal text-slate-400">{item.unit}</span>
                          </td>
                          <td className="px-3.5 py-3 bg-blue-50/20 dark:bg-blue-950/20">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                placeholder="Enter count..."
                                value={rawCount ?? ''}
                                onChange={(e) => handleSheetCountChange(item.id, e.target.value)}
                                className={`w-full px-2.5 py-1.5 text-xs font-mono font-extrabold rounded-xl border text-center transition-all ${
                                  isCounted
                                    ? varianceQty === 0
                                      ? 'border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                                      : varianceQty! < 0
                                        ? 'border-rose-400 bg-rose-50/50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                                        : 'border-amber-400 bg-amber-50/50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:border-blue-500'
                                }`}
                              />
                              <button type="button" onClick={() => handleMatchSystemStock(item.id)} className="px-2 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-slate-700 dark:text-slate-300 font-bold text-[10px] rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer whitespace-nowrap">Match</button>
                              <button type="button" onClick={() => handleSheetCountChange(item.id, 0)} className="px-1.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-600 dark:text-slate-400 font-mono text-[10px] rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer">0</button>
                            </div>
                          </td>
                          <td className="px-3.5 py-3 text-center">
                            {!isCounted ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded-md"><Clock className="w-3 h-3" /><span>Pending Count</span></span>
                            ) : varianceQty === 0 ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"><Check className="w-3 h-3" /><span>0 (Balanced Match)</span></span>
                            ) : varianceQty! < 0 ? (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 font-mono"><ArrowDownRight className="w-3 h-3" /><span>{varianceQty} {item.unit}</span></span>
                                <div className="text-[10px] font-mono font-bold text-rose-600 dark:text-rose-400">-{currency} {Math.abs(varianceValue!).toLocaleString()}</div>
                              </div>
                            ) : (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 font-mono"><ArrowUpRight className="w-3 h-3" /><span>+{varianceQty} {item.unit}</span></span>
                                <div className="text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400">+{currency} {varianceValue!.toLocaleString()}</div>
                              </div>
                            )}
                          </td>
                          <td className="px-3.5 py-3">
                            {isCounted && varianceQty !== 0 ? (
                              <div className="space-y-1">
                                <select value={sheetReasons[item.id] || sheetDefaultReason} onChange={(e) => setSheetReasons(prev => ({ ...prev, [item.id]: e.target.value }))} className="w-full px-2 py-1 text-[11px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-200">
                                  <option value="Routine Periodic Stocktake">Routine Periodic Stocktake</option>
                                  <option value="Damaged / Broken in Warehouse">Damaged / Broken in Warehouse</option>
                                  <option value="Expired / Discarded Stock">Expired / Discarded Stock</option>
                                  <option value="Direct Supplier Bonus / Sample">Direct Supplier Bonus / Sample</option>
                                  <option value="Data Entry Ledger Discrepancy">Data Entry Ledger Discrepancy</option>
                                  <option value="Shrinkage / Unaccounted Loss">Shrinkage / Unaccounted Loss</option>
                                  <option value="Ward Return Unrecorded">Ward Return Unrecorded</option>
                                </select>
                                <input type="text" placeholder="Optional note / batch ref..." value={sheetNotes[item.id] || ''} onChange={(e) => setSheetNotes(prev => ({ ...prev, [item.id]: e.target.value }))} className="w-full px-2 py-0.5 text-[10px] rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300" />
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400 italic">{isCounted ? 'Verified in good order' : 'Awaiting physical count'}</span>
                            )}
                          </td>
                          <td className="px-3.5 py-3 text-center">
                            {isCounted ? (
                              <button type="button" onClick={() => setSheetPhysicalCounts(prev => { const c = { ...prev }; delete c[item.id]; return c; })} className="text-[10px] text-slate-400 hover:text-rose-500 font-semibold underline cursor-pointer">Reset</button>
                            ) : (
                              <button type="button" onClick={() => handleMatchSystemStock(item.id)} className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[10px] rounded-md cursor-pointer dark:bg-blue-950/60">Count</button>
                            )}
                          </td>
                        </tr>
                      );
                    })}

                    {sheetFilteredItems.length === 0 && (
                      <tr>
                        <td colSpan={9} className="text-center py-12 text-slate-400">
                          <ClipboardCheck className="w-10 h-10 mx-auto stroke-1 mb-2 text-slate-300 dark:text-slate-600" />
                          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">No stock items match your filter.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-t border-[#d9dcee] dark:border-[#2c3262] flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs text-[#686f94] dark:text-[#9ea5cc] flex flex-wrap items-center gap-3 tabular-nums">
                  <span><strong>{sheetCountedCount}</strong> of <strong>{sheetTotalItemsCount}</strong> items counted</span>
                  <span>•</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">{sheetBalancedList.length} Balanced</span>
                  <span>•</span>
                  <span className="text-rose-600 dark:text-rose-400 font-bold">{sheetShortageList.length} Shortages (-{currency} {sheetTotalShortageValue.toLocaleString()})</span>
                  <span>•</span>
                  <span className="text-amber-600 dark:text-amber-400 font-bold">{sheetSurplusList.length} Surpluses (+{currency} {sheetTotalSurplusValue.toLocaleString()})</span>
                </div>

                <div className="flex items-center gap-2">
                  <button type="button" onClick={handleAutoFillAllStock} className="px-3 py-1.5 bg-white dark:bg-[#151a33] hover:border-[#7c5cf0] text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-xs rounded-xl border border-[#d9dcee] dark:border-[#2c3262] cursor-pointer">Auto-Fill All</button>
                  <button type="button" onClick={handleSaveBatchStocktake} className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e5] text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 tabular-nums">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Save &amp; Reconcile All Counted Items ({sheetCountedCount})</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {stocktakeActiveMode === 'history' && (
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] p-4 shadow-xs space-y-3">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
              <div className="flex flex-1 flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <input type="text" placeholder="Search by drug name, code, auditor, reason, session..." value={stocktakeSearch} onChange={(e) => { setStocktakeSearch(e.target.value); setStocktakePage(1); }} className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] font-medium" />
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-[#686f94] dark:text-[#9ea5cc]" />
                </div>

                <select value={stocktakeCategoryFilter} onChange={(e) => { setStocktakeCategoryFilter(e.target.value); setStocktakePage(1); }} className="px-3 py-1.5 text-xs rounded-xl border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-medium focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]">
                  <option value="all">All Categories</option>
                  <option value="Antibiotic">Antibiotic</option>
                  <option value="Analgesic">Analgesic</option>
                  <option value="Antihypertensive">Antihypertensive</option>
                  <option value="Antidiabetic">Antidiabetic</option>
                  <option value="Antihistamine">Antihistamine</option>
                  <option value="Supplies">Supplies</option>
                  <option value="Other">Other</option>
                </select>

                <div className="flex bg-[#f4f5fb] dark:bg-[#0b0e1f] p-1 rounded-xl border border-[#d9dcee] dark:border-[#2c3262] gap-1 text-[11px] font-bold">
                  {[
                    { id: 'all' as const, label: `All (${stocktakes.length})`, active: 'bg-[#7c5cf0] text-white shadow-2xs' },
                    { id: 'discrepancies_only' as const, label: `Variances (${historyShortages.length + historySurpluses.length})`, active: 'bg-[#7c5cf0] text-white shadow-2xs' },
                    { id: 'shortages_only' as const, label: `Shortages (${historyShortages.length})`, active: 'bg-rose-500 text-white shadow-2xs' },
                    { id: 'surpluses_only' as const, label: `Surpluses (${historySurpluses.length})`, active: 'bg-amber-500 text-white shadow-2xs' },
                    { id: 'balanced_only' as const, label: `Balanced (${historyBalancedCount})`, active: 'bg-emerald-600 text-white shadow-2xs' },
                  ].map(b => (
                    <button key={b.id} type="button" onClick={() => { setStocktakeDiscrepancyFilter(b.id); setStocktakePage(1); }} className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer tabular-nums ${stocktakeDiscrepancyFilter === b.id ? b.active : 'text-[#686f94] dark:text-[#9ea5cc] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'}`}>
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto pt-1 rounded-xl border border-[#d9dcee] dark:border-[#2c3262]">
              <table className="min-w-full divide-y divide-[#d9dcee] dark:divide-[#2c3262] text-xs text-left">
                <thead className="bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[10px] uppercase font-mono font-bold text-[#686f94] dark:text-[#9ea5cc]">
                  <tr>
                    <th className="px-3.5 py-3">Audit ID / Date</th>
                    <th className="px-3.5 py-3">Item Code &amp; Name</th>
                    <th className="px-3.5 py-3">Category</th>
                    <th className="px-3.5 py-3 text-center">System Ledger</th>
                    <th className="px-3.5 py-3 text-center font-bold bg-[#7c5cf0]/10 text-[#7c5cf0] dark:text-[#a894ff]">Physical Count</th>
                    <th className="px-3.5 py-3 text-center">Variance</th>
                    <th className="px-3.5 py-3 text-right">Valuation Impact</th>
                    <th className="px-3.5 py-3">Reason / Auditor</th>
                    <th className="px-3.5 py-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9dcee]/70 dark:divide-[#2c3262]/80 text-[#1a1d33] dark:text-[#e8eaf6] font-sans">
                  {currentStocktakeRecords.map((rec) => {
                    const dateObj = new Date(rec.timestamp);
                    const matchedItem = inventory.find(i => i.id === rec.itemId || i.code === rec.itemCode);

                    return (
                      <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                        <td className="px-3.5 py-3">
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400 block">{rec.id}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{dateObj.toLocaleDateString('en-GB')} {dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </td>
                        <td className="px-3.5 py-3">
                          <div className="font-bold text-slate-900 dark:text-slate-100">{rec.itemName}</div>
                          <span className="text-[10px] font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">{rec.itemCode}</span>
                        </td>
                        <td className="px-3.5 py-3 text-slate-500 dark:text-slate-400">{rec.category}</td>
                        <td className="px-3.5 py-3 text-center font-mono font-medium text-slate-600 dark:text-slate-300">{rec.systemStock.toLocaleString()} {rec.unit}</td>
                        <td className="px-3.5 py-3 text-center font-mono font-bold text-blue-700 dark:text-blue-300 bg-blue-50/20 dark:bg-blue-950/20">{rec.physicalCount.toLocaleString()} {rec.unit}</td>
                        <td className="px-3.5 py-3 text-center">
                          {rec.status === 'balanced' && <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"><Check className="w-3 h-3" /><span>0 (Balanced)</span></span>}
                          {rec.status === 'shortage' && <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 font-mono"><ArrowDownRight className="w-3 h-3" /><span>{rec.varianceQty} {rec.unit}</span></span>}
                          {rec.status === 'surplus' && <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 font-mono"><ArrowUpRight className="w-3 h-3" /><span>+{rec.varianceQty} {rec.unit}</span></span>}
                        </td>
                        <td className="px-3.5 py-3 text-right font-mono font-bold">
                          {rec.varianceValue === 0 ? <span className="text-slate-400 text-xs">--</span> : rec.varianceValue > 0 ? <span className="text-amber-700 dark:text-amber-300">+{currency} {rec.varianceValue.toLocaleString()}</span> : <span className="text-rose-600 dark:text-rose-400">-{currency} {Math.abs(rec.varianceValue).toLocaleString()}</span>}
                        </td>
                        <td className="px-3.5 py-3">
                          <div className="font-semibold text-slate-800 dark:text-slate-200 text-xs truncate max-w-[200px]" title={rec.reason}>{rec.reason}</div>
                          <div className="text-[10px] text-slate-500 flex items-center gap-1">
                            <span>By: {rec.conductedBy}</span>
                            {rec.notes && <span className="text-purple-600 font-medium" title={rec.notes}>• Notes</span>}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 text-center">
                          <button type="button" onClick={() => handleOpenStocktake(matchedItem)} className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-[11px] rounded-lg cursor-pointer flex items-center gap-1 mx-auto">
                            <RefreshCw className="w-3 h-3 text-slate-500" />
                            <span>Recount</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {totalStocktakeRecords === 0 && (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-slate-400">
                        <ClipboardCheck className="w-10 h-10 mx-auto stroke-1 mb-2 text-slate-300 dark:text-slate-600" />
                        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">No stocktake audit records found.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <ListPagination
              totalItems={totalStocktakeRecords}
              currentPage={stocktakePage}
              onPageChange={setStocktakePage}
              itemsPerPage={stocktakePerPage}
              onItemsPerPageChange={setStocktakePerPage}
              sortOrder={stocktakeSortOrder}
              onSortOrderChange={setStocktakeSortOrder}
              onPrint={() => setIsStocktakeReportModalOpen(true)}
              itemLabel="stocktake records"
            />
          </div>
        )}
      </div>

      {isStocktakeModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-3xl w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible p-4 sm:p-5 space-y-3 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 bg-[#ede9fe] dark:bg-[#2a1f5c] rounded-[10px] text-[#5b3fd0] dark:text-[#c4b5fd] shrink-0">
                  <ClipboardCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-[#1a1d33] dark:text-white leading-tight">Stock Taking &amp; Reconciliation</h3>
                  <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] truncate">Verify physical shelf stock against system ledger and record discrepancy audit.</p>
                </div>
              </div>
              <button type="button" onClick={() => setIsStocktakeModalOpen(false)} className="p-1.5 text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white rounded-[8px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>

            {stocktakeSuccessMsg && (
              <div className="px-3 py-2 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-xs border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 font-semibold shadow-2xs">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{stocktakeSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveStocktake} className="space-y-3">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
                {/* Left Column: Item, Physical Count, Session, Auditor */}
                <div className="lg:col-span-7 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-8">
                      <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Stock Item for Physical Count</label>
                      <select
                        value={stocktakeItem?.id || ''}
                        onChange={(e) => {
                          const match = inventory.find(i => i.id === e.target.value);
                          if (match) { setStocktakeItem(match); setStocktakePhysicalCount(match.bulkStock); }
                        }}
                        className="w-full h-9 px-2.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] font-medium"
                      >
                        {inventory.map(i => (
                          <option key={i.id} value={i.id}>{i.code} - {i.name} [Bulk: {i.bulkStock} {i.unit}]</option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-xs font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] mb-1">Physical Count ({stocktakeItem?.unit || 'Units'})</label>
                      <input type="number" min={0} value={stocktakePhysicalCount} onChange={(e) => setStocktakePhysicalCount(e.target.value)} className="w-full h-9 px-2.5 text-sm font-mono tabular-nums font-bold rounded-[10px] border-2 border-[#7c5cf0] bg-[#ede9fe]/40 dark:bg-[#2a1f5c]/40 text-[#1a1d33] dark:text-white focus:outline-none" required />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Stocktake Session ID</label>
                      <input type="text" value={stocktakeActiveSessionId} onChange={(e) => setStocktakeActiveSessionId(e.target.value)} placeholder="e.g. STK-2026-08" className="w-full h-9 px-2.5 text-xs font-mono font-bold rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]" required />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Discrepancy / Count Reason</label>
                      <select value={stocktakeReason} onChange={(e) => setStocktakeReason(e.target.value)} className="w-full h-9 px-2.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] font-medium">
                        <option value="Routine Periodic Stocktake">Routine Periodic Stocktake</option>
                        <option value="Damaged / Broken Shelf Items">Damaged / Broken Shelf Items Discard</option>
                        <option value="Expired Medication Discard">Expired Medication Discard</option>
                        <option value="Physical Shrinkage / Unaccounted Deficit">Physical Shrinkage / Unaccounted Deficit</option>
                        <option value="Supplier Uninvoiced Over-delivery">Supplier Uninvoiced Over-delivery</option>
                        <option value="Data Entry Discrepancy Correction">Data Entry Discrepancy Correction</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Auditor / Conducted By</label>
                      <input type="text" value={stocktakeAuditor} onChange={(e) => setStocktakeAuditor(e.target.value)} placeholder="e.g. Chief Pharmacist Chisomo" className="w-full h-9 px-2.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]" required />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Observation Notes (Optional)</label>
                      <input type="text" placeholder="e.g. Torn seal on shelf B2" value={stocktakeNotes} onChange={(e) => setStocktakeNotes(e.target.value)} className="w-full h-9 px-2.5 text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]" />
                    </div>
                  </div>
                </div>

                {/* Right Column: Live Reconciliation Summary */}
                <div className="lg:col-span-5">
                  {stocktakeItem && (() => {
                    const physicalCount = typeof stocktakePhysicalCount === 'string' ? parseInt(stocktakePhysicalCount, 10) || 0 : stocktakePhysicalCount;
                    const systemStock = stocktakeItem.bulkStock;
                    const variance = physicalCount - systemStock;
                    const varianceVal = variance * stocktakeItem.costPrice;

                    return (
                      <div className="h-full p-3.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] flex flex-col justify-between gap-2.5">
                        <div className="text-xs font-semibold text-[#1a1d33] dark:text-white">
                          Reconciliation Preview
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs tabular-nums">
                          <div className="p-2 bg-white dark:bg-[#151a33] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
                            <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] block font-sans">Ledger</span>
                            <span className="font-bold text-[#1a1d33] dark:text-white text-sm">{systemStock.toLocaleString()}</span>
                          </div>
                          <div className="p-2 bg-white dark:bg-[#151a33] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
                            <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] block font-sans">Count</span>
                            <span className="font-bold text-[#5b3fd0] dark:text-[#c4b5fd] text-sm">{physicalCount.toLocaleString()}</span>
                          </div>
                          <div className={`p-2 rounded-[10px] border font-bold ${variance === 0 ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300' : variance > 0 ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300' : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'}`}>
                            <span className="text-[10px] block font-sans opacity-80">Variance</span>
                            <span className="text-sm">{variance === 0 ? '0' : variance > 0 ? `+${variance}` : `${variance}`}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs pt-2 border-t border-[#d9dcee] dark:border-[#2c3262] font-mono tabular-nums">
                          <span className="text-[#4a5072] dark:text-[#b4bad6] font-sans">Impact (@ {currency} {stocktakeItem.costPrice}):</span>
                          <span className={`font-bold ${varianceVal === 0 ? 'text-[#4a5072] dark:text-[#b4bad6]' : varianceVal > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'}`}>
                            {varianceVal === 0 ? `${currency} 0.00 (Balanced)` : varianceVal > 0 ? `+${currency} ${varianceVal.toLocaleString()} (Surplus)` : `-${currency} ${Math.abs(varianceVal).toLocaleString()} (Shortage)`}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button type="button" onClick={() => setIsStocktakeModalOpen(false)} className="px-3.5 py-2 border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-xs rounded-[10px] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-semibold text-xs rounded-[10px] cursor-pointer shadow-xs flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4" />
                  <span>Reconcile Ledger &amp; Save Audit</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <StocktakeReportModal
        isOpen={isStocktakeReportModalOpen}
        onClose={() => setIsStocktakeReportModalOpen(false)}
        stocktakes={stocktakes}
        currency={currency}
        clinicSettings={clinicSettings ?? null}
        onExportCSV={handleExportStocktakeReportCSV}
      />
    </>
  );
};
