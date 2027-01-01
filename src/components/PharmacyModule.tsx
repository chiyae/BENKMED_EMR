import React, { useEffect, useMemo, useState } from 'react';
import {
  ClinicSettings,
  InventoryItem,
  InventoryTransfer,
  Invoice,
  LocalPurchaseOrder,
  Patient,
  Prescription,
  PrescriptionItem,
  StaffUser,
  Vendor,
  VendorPriceQuote
} from '../types';
import PharmacyDispensePrintModal from './PharmacyDispensePrintModal';
import { getPrescriptionBillingStatus } from '../utils/prescriptionBilling';
import {
  AlertTriangle,
  ArrowRightLeft,
  Check,
  Printer,
  Search,
  X
} from 'lucide-react';

interface PharmacyModuleProps {
  prescriptions: Prescription[];
  patients: Patient[];
  inventory: InventoryItem[];
  invoices?: Invoice[];
  transfers?: InventoryTransfer[];
  lpos?: LocalPurchaseOrder[];
  vendors?: Vendor[];
  vendorQuotes?: VendorPriceQuote[];
  clinicSettings?: ClinicSettings;
  currentUser?: StaffUser | null;
  onDispensePrescription: (prescriptionId: string, drugId?: string) => void;
  onPartialDispensePrescription: (
    prescriptionId: string,
    allocations: { index: number; drugId: string; qty: number }[]
  ) => void;
  onSubstitutePrescriptionItem: (
    prescriptionId: string,
    itemIndex: number,
    replacementInventoryId: string,
    newDosage?: string,
    newQtyPrescribed?: number
  ) => void;
  onMarkLabelsPrinted: (prescriptionId: string) => void;
  onRequestTransfer: (itemId: string, qty: number) => void;
  onCancelTransfer?: (transferId: string) => void;
  onCreateLPOs?: (lpos: LocalPurchaseOrder[]) => void;
  onUpdateLPOStatus?: (lpoId: string, status: 'issued' | 'received' | 'cancelled') => void;
  currency?: string;
}

type DispensaryTab = 'pending' | 'dispensary_stock' | 'dispensed' | 'replenish';
type ClinicFilter = 'all' | 'art' | 'fp' | 'opd' | 'otc';
type StockFilter = 'all' | 'low' | 'out';
type ActiveActionPanel = 'partial' | 'sub' | 'labels' | null;

const CLINIC_LABELS: Record<ClinicFilter, string> = {
  all: 'All Clinics',
  art: 'ART Clinic',
  fp: 'Family Planning',
  opd: 'General OPD',
  otc: 'OTC (Walk-in)'
};

const CLINIC_SHORT: Record<'art' | 'fp' | 'opd' | 'otc', string> = {
  art: 'ART',
  fp: 'FP',
  opd: 'OPD',
  otc: 'OTC'
};

function parseNumericStrength(raw?: string | number): number | null {
  if (raw === undefined || raw === null) return null;
  const match = String(raw).match(/(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : null;
}

export default function PharmacyModule({
  prescriptions,
  patients,
  inventory,
  invoices = [],
  transfers = [],
  lpos = [],
  vendors = [],
  vendorQuotes = [],
  clinicSettings,
  currentUser,
  onDispensePrescription,
  onPartialDispensePrescription,
  onSubstitutePrescriptionItem,
  onMarkLabelsPrinted,
  onRequestTransfer,
  onCancelTransfer,
  onCreateLPOs,
  onUpdateLPOStatus,
  currency = 'MWK'
}: PharmacyModuleProps) {
  const [activeTab, setActiveTab] = useState<DispensaryTab>('pending');
  const [clinicFilter, setClinicFilter] = useState<ClinicFilter>('all');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRxId, setSelectedRxId] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<ActiveActionPanel>(null);
  const [partialQuantities, setPartialQuantities] = useState<Record<number, number>>({});
  const [flashMessage, setFlashMessage] = useState('');

  // Stock replenishment form state
  const [showTransferForm, setShowTransferForm] = useState(false);
  const [transferItemId, setTransferItemId] = useState('');
  const [transferQty, setTransferQty] = useState('100');
  const [replenishQtyMap, setReplenishQtyMap] = useState<Record<string, number>>({});

  // Print modal state
  const [printState, setPrintState] = useState<{
    rx: Prescription;
    format: 'voucher' | 'labels';
  } | null>(null);

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(id);
  }, []);

  const showFlash = (msg: string) => {
    setFlashMessage(msg);
  };

  const getPrescriptionDept = (rx: Prescription): 'art' | 'fp' | 'opd' | 'otc' => {
    if (rx.department) return rx.department;
    if (rx.id.includes('OTC') || rx.prescribedBy?.toLowerCase().includes('otc')) return 'otc';
    if (rx.id.includes('ART') || rx.prescribedBy?.toLowerCase().includes('art') || rx.regimenCode) return 'art';
    if (rx.id.includes('FP') || rx.prescribedBy?.toLowerCase().includes('family') || rx.fpMethod) return 'fp';
    return 'opd';
  };

  const getWaitMinutes = (iso: string): number => {
    const parsed = Date.parse(iso);
    if (Number.isNaN(parsed)) return 0;
    return Math.max(0, Math.round((nowMs - parsed) / 60000));
  };

  const formatClockTime = (iso?: string): string => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const pendingPrescriptions = useMemo(
    () =>
      prescriptions
        .filter(rx => rx.status === 'pending')
        .sort((a, b) => (Date.parse(a.prescribedAt) || 0) - (Date.parse(b.prescribedAt) || 0)),
    [prescriptions]
  );

  // History includes completed prescriptions plus any pending Rx that has partial dispenses recorded
  const historyPrescriptions = useMemo(() => {
    return prescriptions
      .filter(rx => rx.status === 'dispensed' || rx.medications.some(m => (m.qtyDispensed || 0) > 0))
      .sort((a, b) => {
        const ta = Date.parse(a.dispensedAt || a.prescribedAt) || 0;
        const tb = Date.parse(b.dispensedAt || b.prescribedAt) || 0;
        return tb - ta;
      });
  }, [prescriptions]);

  const todayDispensedCount = useMemo(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    return historyPrescriptions.filter(rx => (rx.dispensedAt || rx.prescribedAt || '').startsWith(todayKey)).length;
  }, [historyPrescriptions]);

  const clinicCounts = useMemo(() => {
    const counts: Record<ClinicFilter, number> = {
      all: pendingPrescriptions.length,
      art: 0,
      fp: 0,
      opd: 0,
      otc: 0
    };
    pendingPrescriptions.forEach(rx => {
      counts[getPrescriptionDept(rx)] += 1;
    });
    return counts;
  }, [pendingPrescriptions]);

  const matchesSearchAndClinic = (rx: Prescription) => {
    const dept = getPrescriptionDept(rx);
    if (clinicFilter !== 'all' && dept !== clinicFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const pat = patients.find(p => p.id === rx.patientId);
    const haystack = [
      rx.id,
      rx.patientId,
      rx.patientName || pat?.name || '',
      CLINIC_LABELS[dept],
      rx.prescribedBy || '',
      rx.regimenCode || '',
      rx.fpMethod || '',
      ...rx.medications.map(m => `${m.drugName} ${m.dosage}`)
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  };

  const filteredPending = useMemo(
    () => pendingPrescriptions.filter(matchesSearchAndClinic),
    [pendingPrescriptions, clinicFilter, searchQuery, patients]
  );

  const filteredHistory = useMemo(
    () => historyPrescriptions.filter(matchesSearchAndClinic),
    [historyPrescriptions, clinicFilter, searchQuery, patients]
  );

  // Keep a valid selected prescription automatically when queue changes
  useEffect(() => {
    if (activeTab !== 'pending') return;
    if (filteredPending.length === 0) {
      if (selectedRxId !== null) setSelectedRxId(null);
      return;
    }
    const stillVisible = filteredPending.some(r => r.id === selectedRxId);
    if (!stillVisible) {
      setSelectedRxId(filteredPending[0].id);
      setActivePanel(null);
    }
  }, [activeTab, filteredPending, selectedRxId]);

  const selectedRx = useMemo(
    () => filteredPending.find(r => r.id === selectedRxId) || null,
    [filteredPending, selectedRxId]
  );

  const selectedPatient = useMemo(
    () => (selectedRx ? patients.find(p => p.id === selectedRx.patientId) || null : null),
    [selectedRx, patients]
  );
  const selectedBillingStatus = useMemo(
    () => selectedRx ? getPrescriptionBillingStatus(selectedRx, invoices) : undefined,
    [selectedRx, invoices]
  );

  const stockStats = useMemo(() => {
    const lowItems = inventory.filter(i => i.dispensaryStock > 0 && i.dispensaryStock <= i.minThreshold);
    const outItems = inventory.filter(i => i.dispensaryStock <= 0);
    return { lowItems, outItems };
  }, [inventory]);

  const oldestWaitMinutes = useMemo(() => {
    if (pendingPrescriptions.length === 0) return 0;
    return Math.max(...pendingPrescriptions.map(r => getWaitMinutes(r.prescribedAt)));
  }, [pendingPrescriptions, nowMs]);

  const filteredStock = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inventory.filter(item => {
      if (stockFilter === 'low' && !(item.dispensaryStock > 0 && item.dispensaryStock <= item.minThreshold)) {
        return false;
      }
      if (stockFilter === 'out' && item.dispensaryStock > 0) {
        return false;
      }
      if (q && activeTab === 'dispensary_stock') {
        return `${item.name} ${item.code} ${item.genericName || ''} ${item.category}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [inventory, stockFilter, searchQuery, activeTab]);

  const pendingIncomingTransfers = useMemo(
    () => transfers.filter(t => t.toLocation === 'dispensary' && t.status === 'pending'),
    [transfers]
  );

  // Items at or below reorder threshold requiring top-up or LPO
  const replenishItems = useMemo(
    () =>
      inventory
        .filter(item => item.dispensaryStock <= item.minThreshold)
        .sort((a, b) => a.dispensaryStock - b.dispensaryStock),
    [inventory]
  );

  const getSuggestedReplenishQty = (item: InventoryItem): number => {
    const targetLevel = Math.max(item.minThreshold * 2, item.minThreshold + 10, 20);
    const needed = Math.max(1, targetLevel - Math.max(0, item.dispensaryStock));
    return item.bulkStock > 0 ? Math.min(item.bulkStock, needed) : needed;
  };

  const getReplenishQty = (item: InventoryItem): number => {
    const custom = replenishQtyMap[item.id];
    if (custom !== undefined) {
      return item.bulkStock > 0 ? Math.min(item.bulkStock, Math.max(1, custom)) : Math.max(1, custom);
    }
    return getSuggestedReplenishQty(item);
  };

  const replenishmentRequests = useMemo(() => {
    type ReplenishmentRow = {
      id: string;
      kind: 'transfer' | 'lpo';
      itemName: string;
      typeLabel: string;
      qtyLabel: string;
      status: string;
      statusTone: 'warn' | 'info' | 'neutral' | 'bad';
      timestamp: number;
      transferId?: string;
      lpoId?: string;
    };

    const rows: ReplenishmentRow[] = [];

    transfers
      .filter(t => t.toLocation === 'dispensary')
      .forEach(t => {
        const invItem = inventory.find(i => i.id === t.itemId);
        const unitLabel = invItem?.unit || 'units';
        rows.push({
          id: `trf-${t.id}`,
          kind: 'transfer',
          itemName: t.itemName,
          typeLabel: `Bulk transfer · ${t.id}`,
          qtyLabel: `${t.qty} ${unitLabel}`,
          status: t.status === 'completed' ? 'Completed' : 'Pending',
          statusTone: t.status === 'completed' ? 'info' : 'warn',
          timestamp: Date.parse(t.transferredAt) || 0,
          transferId: t.id
        });
      });

    lpos
      .filter(lpo => lpo.status !== 'cancelled')
      .forEach(lpo => {
        const isDispensaryRaised = (lpo.notes || '').toLowerCase().includes('dispensary');
        if (!isDispensaryRaised && lpo.status === 'received') return;
        lpo.items.forEach((lpoItem, idx) => {
          rows.push({
            id: `lpo-${lpo.id}-${idx}`,
            kind: 'lpo',
            itemName: lpoItem.itemName,
            typeLabel: `LPO · ${lpo.lpoNumber}`,
            qtyLabel: `${lpoItem.requestedQty} ${lpoItem.unit}`,
            status:
              lpo.status === 'received'
                ? 'Received'
                : lpo.status === 'issued'
                  ? 'Issued'
                  : 'Draft',
            statusTone:
              lpo.status === 'received'
                ? 'info'
                : lpo.status === 'issued'
                  ? 'warn'
                  : 'neutral',
            timestamp: Date.parse(lpo.createdDate) || 0,
            lpoId: lpo.id
          });
        });
      });

    return rows.sort((a, b) => b.timestamp - a.timestamp);
  }, [transfers, lpos, inventory]);

  const selectedItemsState = useMemo(() => {
    if (!selectedRx) return [];
    return selectedRx.medications.map((med, index) => {
      const invItem = inventory.find(i => i.id === med.drugId);
      const remainingQty = Math.max(0, med.qtyPrescribed - (med.qtyDispensed || 0));
      const available = invItem?.dispensaryStock ?? 0;
      const reorderAt = invItem?.minThreshold ?? 0;

      let stockLabel = `In stock · ${available}`;
      let stockTone: 'info' | 'warn' | 'bad' = 'info';

      if (remainingQty === 0) {
        stockLabel = 'Already dispensed';
        stockTone = 'info';
      } else if (available <= 0) {
        stockLabel = 'Out of stock';
        stockTone = 'bad';
      } else if (available < remainingQty) {
        stockLabel = `Short · only ${available} in stock`;
        stockTone = 'warn';
      } else if (available <= reorderAt) {
        stockLabel = `Low · ${available} left`;
        stockTone = 'warn';
      }

      return {
        index,
        med,
        invItem,
        remainingQty,
        available,
        stockLabel,
        stockTone
      };
    });
  }, [selectedRx, inventory]);

  const hasRemainingItems = selectedItemsState.some(s => s.remainingQty > 0);
  const cannotDispenseAll =
    !selectedRx ||
    !hasRemainingItems ||
    !selectedBillingStatus?.canDispense ||
    selectedItemsState.some(s => s.remainingQty > 0 && s.available < s.remainingQty);
  const isBillingBlocked = Boolean(selectedRx && !selectedBillingStatus?.canDispense);

  const totalRemainingItemsCount = selectedItemsState.filter(s => s.remainingQty > 0).length;

  const findAlternatives = (med: PrescriptionItem): Array<{
    item: InventoryItem;
    suggestedDose: string;
    suggestedQty: number;
  }> => {
    const currentItem = inventory.find(i => i.id === med.drugId);
    const currentGeneric = currentItem?.genericName?.trim().toLowerCase() || '';
    const firstWord = med.drugName.trim().split(/[\s(]/)[0]?.toLowerCase() || '';
    const currentStrength =
      parseNumericStrength(currentItem?.strengthValue) ?? parseNumericStrength(med.dosage);
    const remainingQty = Math.max(1, med.qtyPrescribed - (med.qtyDispensed || 0));

    return inventory
      .filter(candidate => {
        if (candidate.id === med.drugId) return false;
        const candGeneric = candidate.genericName?.trim().toLowerCase() || '';
        if (currentGeneric && candGeneric && candGeneric === currentGeneric) return true;
        if (firstWord.length >= 4 && candidate.name.toLowerCase().includes(firstWord)) return true;
        return false;
      })
      .sort((a, b) => b.dispensaryStock - a.dispensaryStock)
      .slice(0, 6)
      .map(candidate => {
        const candStrength = parseNumericStrength(candidate.strengthValue) ?? parseNumericStrength(candidate.name);
        const multiplier =
          currentStrength && candStrength && candStrength > 0 ? currentStrength / candStrength : 1;
        const suggestedQty = Math.max(1, Math.ceil(remainingQty * multiplier));
        const suggestedDose = candidate.strengthValue
          ? `${candidate.strengthValue}${candidate.strengthUnit || ''} (${candidate.dosageForm || candidate.unit})`
          : med.dosage;
        return { item: candidate, suggestedDose, suggestedQty };
      });
  };

  const handleOpenPartialPanel = () => {
    if (!selectedRx || isBillingBlocked) return;
    if (activePanel === 'partial') {
      setActivePanel(null);
      return;
    }
    const initial: Record<number, number> = {};
    selectedItemsState.forEach(({ index, remainingQty, available }) => {
      if (remainingQty > 0) {
        initial[index] = Math.min(remainingQty, available);
      }
    });
    setPartialQuantities(initial);
    setActivePanel('partial');
    setFlashMessage('');
  };

  const handleDispenseAllClick = () => {
    if (!selectedRx || cannotDispenseAll || isBillingBlocked) return;
    const rxId = selectedRx.id;
    onDispensePrescription(rxId);
    setActivePanel(null);
    showFlash(`${rxId} dispensed and dispensary stock updated.`);
  };

  const handleConfirmPartialClick = () => {
    if (!selectedRx || isBillingBlocked) return;
    const allocations = selectedItemsState
      .filter(s => s.remainingQty > 0)
      .map(s => ({
        index: s.index,
        drugId: s.med.drugId,
        qty: partialQuantities[s.index] ?? 0
      }))
      .filter(a => a.qty > 0);

    if (allocations.length === 0) {
      showFlash('Select at least 1 unit to dispense.');
      return;
    }

    const willComplete = selectedItemsState.every(s => {
      if (s.remainingQty === 0) return true;
      const picked = allocations.find(a => a.index === s.index)?.qty || 0;
      return picked >= s.remainingQty;
    });

    onPartialDispensePrescription(selectedRx.id, allocations);
    setActivePanel(null);
    showFlash(
      willComplete
        ? `${selectedRx.id} completed and stock updated.`
        : `Partial dispense recorded. Remaining quantities stay on ${selectedRx.id} as owed.`
    );
  };

  const handleSubstituteClick = (
    itemIndex: number,
    replacement: InventoryItem,
    suggestedDose: string,
    suggestedQty: number,
    previousName: string
  ) => {
    if (!selectedRx || isBillingBlocked) return;
    onSubstitutePrescriptionItem(
      selectedRx.id,
      itemIndex,
      replacement.id,
      suggestedDose,
      suggestedQty
    );
    setActivePanel(null);
    showFlash(`${previousName} replaced with ${replacement.name}. Needs clinician sign-off before hand-over.`);
  };

  const handleTriggerQuickTransfer = (item: InventoryItem, minNeeded = 50) => {
    if (item.bulkStock <= 0) {
      showFlash(`Bulk room also has 0 ${item.unit} of ${item.name}. Escalate procurement to Admin.`);
      return;
    }
    const qty = Math.min(item.bulkStock, Math.max(minNeeded, item.minThreshold * 2 || 50));
    onRequestTransfer(item.id, qty);
    showFlash(`Requested ${qty} ${item.unit} of ${item.name} from Bulk Room.`);
  };

  const handleTransferFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const item = inventory.find(i => i.id === transferItemId);
    const qty = parseInt(transferQty, 10) || 0;
    if (!item || qty <= 0) return;

    if (item.bulkStock < qty) {
      showFlash(`Requested ${qty} ${item.unit}, but Bulk Room only holds ${item.bulkStock} ${item.unit}.`);
      return;
    }

    onRequestTransfer(item.id, qty);
    setTransferItemId('');
    setTransferQty('100');
    setShowTransferForm(false);
    showFlash(`Transfer request for ${qty} ${item.unit} of ${item.name} sent to Clinic Admin.`);
  };

  const handleCreateDispensaryLpoClick = (item: InventoryItem) => {
    if (!onCreateLPOs) {
      showFlash(`Ask Clinic Admin to create an LPO for ${item.name}.`);
      return;
    }

    const requestedQty = getReplenishQty(item);
    const matchingQuotes = vendorQuotes
      .filter(q => q.itemId === item.id)
      .sort((a, b) => a.pricePerUnit - b.pricePerUnit);
    const bestQuote = matchingQuotes[0];

    const preferredVendor =
      (bestQuote && vendors.find(v => v.id === bestQuote.vendorId)) ||
      (item.supplier &&
        vendors.find(v => v.name.toLowerCase() === item.supplier?.trim().toLowerCase())) ||
      vendors[0];

    const nowYear = new Date().getFullYear();
    const prefix = `LPO-${nowYear}-`;
    const maxSeq = lpos.reduce((max, lpo) => {
      const m = new RegExp(`^${prefix}(\\d+)$`, 'i').exec(lpo.lpoNumber || lpo.id || '');
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, lpos.length);
    const lpoNumber = `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
    const unitPrice = bestQuote ? bestQuote.pricePerUnit : (item.costPrice ?? 0);
    const totalPrice = unitPrice * requestedQty;
    const createdDate = new Date().toISOString();

    const newLpo: LocalPurchaseOrder = {
      id: lpoNumber,
      lpoNumber,
      vendorId: preferredVendor?.id || 'VENDOR-PENDING',
      vendorName: preferredVendor?.name || item.supplier || 'Preferred Supplier (To Confirm)',
      vendorPhone: preferredVendor?.phone || '',
      vendorEmail: preferredVendor?.email || '',
      vendorAddress: preferredVendor?.address || '',
      createdDate,
      expectedDeliveryDate: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(),
      status: preferredVendor ? 'issued' : 'draft',
      items: [
        {
          itemId: item.id,
          itemName: item.name,
          itemCode: item.code,
          unit: item.unit,
          requestedQty,
          unitPrice,
          totalPrice
        }
      ],
      totalAmount: totalPrice,
      notes: `Dispensary replenishment request for ${item.name} (Bulk room empty).`,
      issuedBy: currentUser?.name || 'Not recorded',
      paymentTerms: preferredVendor?.paymentTerms || 'Net 30 Days'
    };

    onCreateLPOs([newLpo]);
    showFlash(
      `Created ${lpoNumber} for ${requestedQty} ${item.unit} of ${item.name} (${newLpo.vendorName}).`
    );
  };

  const openPrintForRx = (rx: Prescription, format: 'voucher' | 'labels') => {
    if (rx.status === 'pending' && !getPrescriptionBillingStatus(rx, invoices).canDispense) {
      showFlash('Process this prescription in Billing before printing for hand-over.');
      return;
    }
    if (format === 'labels') {
      onMarkLabelsPrinted(rx.id);
    }
    setPrintState({ rx, format });
  };

  const getModalPatient = (rx: Prescription): Patient => {
    const found = patients.find(p => p.id === rx.patientId);
    if (found) return found;
    return {
      id: rx.patientId,
      name: rx.patientName || rx.patientId,
      age: 0,
      gender: 'Other',
      phone: '',
      address: 'Walk-in',
      registeredAt: rx.prescribedAt,
      status: 'waiting_pharmacy'
    };
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation Tabs */}
      <nav
        aria-label="Dispensary sections"
        className="flex flex-wrap border-b border-[#d9dcee] dark:border-[#2c3262]"
      >
        {(
          [
            { key: 'pending', label: 'Pending Prescriptions', count: pendingPrescriptions.length },
            { key: 'dispensary_stock', label: 'Dispensary Room Stock', count: inventory.length },
            { key: 'dispensed', label: 'Dispensed History', count: historyPrescriptions.length },
            { key: 'replenish', label: 'Replenish Stock', count: replenishItems.length }
          ] satisfies Array<{ key: DispensaryTab; label: string; count: number }>
        ).map(tab => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setActivePanel(null);
              }}
              aria-pressed={isActive}
              className={`min-h-[44px] px-4 py-2.5 flex items-center gap-2 text-[13.5px] font-semibold border-b-2 transition-colors cursor-pointer ${
                isActive
                  ? 'border-[#7c5cf0] text-[#1a1d33] dark:text-[#ffffff]'
                  : 'border-transparent text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[11.5px] font-semibold tabular-nums ${
                  isActive
                    ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-[#e8e0ff]'
                    : 'bg-[#f0f2fa] dark:bg-[#1b2141] text-[#4a5072] dark:text-[#b4bad6]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Inline Status Notice */}
      {flashMessage && (
        <div
          role="status"
          className="px-4 py-3 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-[#e8e0ff] text-[13px] font-semibold flex items-center justify-between gap-3"
        >
          <span>{flashMessage}</span>
          <button
            type="button"
            onClick={() => setFlashMessage('')}
            aria-label="Dismiss notice"
            className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4 Top KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] p-4">
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">Waiting to dispense</div>
          <div
            className={`text-[22px] font-bold mt-1 tabular-nums ${
              pendingPrescriptions.length > 0
                ? 'text-amber-700 dark:text-amber-300'
                : 'text-[#1a1d33] dark:text-[#e8eaf6]'
            }`}
          >
            {pendingPrescriptions.length}{' '}
            {pendingPrescriptions.length === 1 ? 'prescription' : 'prescriptions'}
          </div>
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5 tabular-nums">
            {pendingPrescriptions.length > 0
              ? `Oldest waiting ${oldestWaitMinutes} min`
              : 'Queue is clear'}
          </div>
        </div>

        <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] p-4">
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">Dispensed today</div>
          <div className="text-[22px] font-bold text-[#1a1d33] dark:text-[#e8eaf6] mt-1 tabular-nums">
            {todayDispensedCount}
          </div>
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
            across all clinics
          </div>
        </div>

        <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] p-4">
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">Low in dispensary</div>
          <div
            className={`text-[22px] font-bold mt-1 tabular-nums ${
              stockStats.lowItems.length > 0
                ? 'text-amber-700 dark:text-amber-300'
                : 'text-[#1a1d33] dark:text-[#e8eaf6]'
            }`}
          >
            {stockStats.lowItems.length} {stockStats.lowItems.length === 1 ? 'item' : 'items'}
          </div>
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
            at or below reorder level
          </div>
        </div>

        <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] p-4">
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">Out of stock</div>
          <div
            className={`text-[22px] font-bold mt-1 tabular-nums ${
              stockStats.outItems.length > 0
                ? 'text-rose-700 dark:text-rose-400'
                : 'text-[#1a1d33] dark:text-[#e8eaf6]'
            }`}
          >
            {stockStats.outItems.length} {stockStats.outItems.length === 1 ? 'item' : 'items'}
          </div>
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5 truncate">
            {stockStats.outItems.length > 0
              ? stockStats.outItems.slice(0, 3).map(i => i.name).join(', ')
              : 'Nothing out'}
          </div>
        </div>
      </section>

      {/* Clinic Filter + Search Bar (Pending & History) */}
      {(activeTab === 'pending' || activeTab === 'dispensed') && (
        <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] px-4 py-3 flex flex-wrap items-center gap-2.5">
          <span className="text-[11px] font-bold tracking-[0.08em] uppercase text-[#4a5072] dark:text-[#b4bad6] mr-1">
            Clinic
          </span>
          {(
            ['all', 'art', 'fp', 'opd', 'otc'] satisfies ClinicFilter[]
          ).map(cKey => {
            const isSelected = clinicFilter === cKey;
            const count =
              activeTab === 'pending'
                ? clinicCounts[cKey]
                : historyPrescriptions.filter(r => cKey === 'all' || getPrescriptionDept(r) === cKey).length;
            return (
              <button
                key={cKey}
                type="button"
                onClick={() => setClinicFilter(cKey)}
                aria-pressed={isSelected}
                className={`min-h-[44px] px-3.5 rounded-[10px] text-[13px] font-semibold border transition-colors cursor-pointer tabular-nums ${
                  isSelected
                    ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white border-[#5b3fd0] dark:border-[#c4b5fd]'
                    : 'bg-transparent text-[#4a5072] dark:text-[#b4bad6] border-[#b9bfdc] dark:border-[#3a4180] hover:text-[#1a1d33] dark:hover:text-white'
                }`}
              >
                {CLINIC_LABELS[cKey]} {count}
              </button>
            );
          })}

          <div className="relative ml-auto flex-1 min-w-[220px] max-w-[420px]">
            <Search className="w-4 h-4 text-[#4a5072] dark:text-[#b4bad6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              aria-label="Search prescriptions"
              placeholder="Search patient, ID or medicine"
              className="w-full min-h-[44px] pl-10 pr-8 rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] text-[13.5px] text-[#1a1d33] dark:text-[#e8eaf6] placeholder:text-[#4a5072] dark:placeholder:text-[#b4bad6]/70 focus:outline-none focus:border-[#7c5cf0]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* TAB 1: PENDING PRESCRIPTIONS */}
      {activeTab === 'pending' && (
        <section className="grid grid-cols-1 lg:grid-cols-[minmax(300px,420px)_minmax(0,1fr)] gap-5 items-start">
          {/* LEFT: Waiting for dispensing queue */}
          <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[16px] font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
                Waiting for dispensing
              </h2>
              <span className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
                {filteredPending.length} waiting
              </span>
            </div>

            {filteredPending.length === 0 ? (
              <div className="py-8 px-2 text-center text-[13.5px] text-[#4a5072] dark:text-[#b4bad6]">
                {searchQuery || clinicFilter !== 'all'
                  ? 'No pending prescriptions match your filter.'
                  : 'All prescriptions cleared. Nothing waiting to dispense.'}
              </div>
            ) : (
              <div className="space-y-2 max-h-[620px] overflow-y-auto pr-0.5">
                {filteredPending.map(rx => {
                  const isSelected = rx.id === selectedRx?.id;
                  const dept = getPrescriptionDept(rx);
                  const pat = patients.find(p => p.id === rx.patientId);
                  const patName = rx.patientName || pat?.name || rx.patientId;
                  const waitMin = getWaitMinutes(rx.prescribedAt);
                  const remainingLines = rx.medications.filter(
                    m => (m.qtyDispensed || 0) < m.qtyPrescribed
                  ).length;
                  const hasPartial = rx.medications.some(m => (m.qtyDispensed || 0) > 0);

                  return (
                    <button
                      key={rx.id}
                      type="button"
                      onClick={() => {
                        setSelectedRxId(rx.id);
                        setActivePanel(null);
                        setFlashMessage('');
                      }}
                      aria-pressed={isSelected}
                      className={`w-full text-left px-3.5 py-3 rounded-[10px] border flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                          : 'border-[#d9dcee] dark:border-[#2c3262] bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6]'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block font-semibold text-[14px] truncate">{patName}</span>
                        <span
                          className={`block text-[12px] mt-0.5 tabular-nums truncate ${
                            isSelected
                              ? 'text-[#3b1fa8]/80 dark:text-[#e8e0ff]/85'
                              : 'text-[#4a5072] dark:text-[#b4bad6]'
                          }`}
                        >
                          {CLINIC_SHORT[dept]} · {rx.id} · {remainingLines}{' '}
                          {remainingLines === 1 ? 'item' : 'items'}
                          {hasPartial ? ' · partial' : ''}
                        </span>
                      </span>
                      <span
                        className={`text-[12px] font-semibold whitespace-nowrap tabular-nums ${
                          waitMin > 20
                            ? 'text-amber-700 dark:text-amber-300'
                            : isSelected
                              ? 'text-[#3b1fa8] dark:text-[#e8e0ff]'
                              : 'text-[#4a5072] dark:text-[#b4bad6]'
                        }`}
                      >
                        Waiting {waitMin} min
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT: Selected Prescription */}
          <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] p-5 min-w-0">
            {!selectedRx ? (
              <div className="py-12 px-4 text-center">
                <div className="text-[16px] font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
                  Select a prescription
                </div>
                <div className="text-[13.5px] text-[#4a5072] dark:text-[#b4bad6] mt-1.5">
                  Choose one from the list to check stock and dispense.
                </div>
              </div>
            ) : (
              (() => {
                const dept = getPrescriptionDept(selectedRx);
                const patientDisplay =
                  selectedRx.patientName || selectedPatient?.name || selectedRx.patientId;
                const billingStatus = selectedBillingStatus!;
                const billing = {
                  label:
                    billingStatus.state === 'ready'
                      ? billingStatus.invoice?.status === 'deferred'
                        ? 'Billing: Approved credit'
                        : billingStatus.invoice?.totalAmount === 0
                          ? 'Billing: No charge'
                          : 'Billing: Ready'
                      : billingStatus.state === 'awaiting_copay'
                        ? 'Billing: Copay due'
                        : billingStatus.state === 'awaiting_payment'
                          ? 'Billing: Payment due'
                          : billingStatus.state === 'awaiting_other_services'
                            ? 'Billing: Visit charges still collecting'
                          : 'Billing: Not processed',
                  tone: billingStatus.canDispense
                    ? 'paid'
                    : billingStatus.state === 'not_billed'
                      ? 'bad'
                      : 'warn'
                } as const;
                const prescribedClock = formatClockTime(selectedRx.prescribedAt);
                const metaLine =
                  dept === 'otc'
                    ? `OTC walk-in sale · ${prescribedClock} · no clinician prescription`
                    : `${CLINIC_LABELS[dept]} · Prescribed ${prescribedClock} by ${selectedRx.prescribedBy || 'Clinician'}`;

                return (
                  <div>
                    {/* Card Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#d9dcee] dark:border-[#2c3262]">
                      <div>
                        <div className="text-[18px] font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
                          {selectedRx.id} · {patientDisplay}
                        </div>
                        <div className="text-[13px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
                          {metaLine}
                          {selectedRx.regimenCode ? ` · Regimen ${selectedRx.regimenCode}` : ''}
                          {selectedRx.fpMethod ? ` · Method: ${selectedRx.fpMethod}` : ''}
                        </div>
                      </div>

                      <span
                        className={`px-3 py-1 rounded-md border text-[12px] font-bold ${
                          billing.tone === 'paid'
                            ? 'text-sky-700 dark:text-sky-300 border-sky-500/50 bg-sky-50 dark:bg-sky-950/40'
                            : billing.tone === 'warn'
                              ? 'text-amber-700 dark:text-amber-300 border-amber-500/50 bg-amber-50 dark:bg-amber-950/40'
                              : billing.tone === 'bad'
                                ? 'text-rose-700 dark:text-rose-300 border-rose-500/50 bg-rose-50 dark:bg-rose-950/40'
                                : 'text-[#4a5072] dark:text-[#b4bad6] border-[#b9bfdc] dark:border-[#3a4180]'
                        }`}
                      >
                        {billing.label}
                      </span>
                    </div>

                    {/* Items Table */}
                    <div className="overflow-x-auto">
                      <div className="min-w-[560px]">
                        <div className="grid grid-cols-[minmax(150px,1.2fr)_minmax(170px,1.5fr)_64px_minmax(155px,1fr)] gap-2.5 text-[12px] text-[#4a5072] dark:text-[#b4bad6] pt-3 pb-1.5">
                          <span>Medicine</span>
                          <span>Dose &amp; instructions</span>
                          <span className="text-right">Qty</span>
                          <span>Stock check</span>
                        </div>

                        {selectedItemsState.map(row => {
                          const { index, med, invItem, remainingQty, stockLabel, stockTone } = row;
                          const isShortOrOut =
                            remainingQty > 0 && (!invItem || invItem.dispensaryStock < remainingQty);
                          const doseDesc = [med.dosage, med.frequency, med.duration]
                            .filter(v => v && v !== 'N/A')
                            .join(' · ');

                          return (
                            <div
                              key={`${med.drugId}-${index}`}
                              className="grid grid-cols-[minmax(150px,1.2fr)_minmax(170px,1.5fr)_64px_minmax(155px,1fr)] gap-2.5 py-3 border-t border-[#d9dcee] dark:border-[#2c3262] items-center"
                            >
                              <span className="font-semibold text-[14px] text-[#1a1d33] dark:text-[#e8eaf6]">
                                {med.drugName}
                              </span>

                              <span className="text-[13.5px] text-[#4a5072] dark:text-[#b4bad6]">
                                {doseDesc}
                                {med.instructions && (
                                  <span className="block text-[12px] mt-0.5">{med.instructions}</span>
                                )}
                                {med.substitutedFrom && (
                                  <span className="block text-[12px] font-semibold text-[#5b3fd0] dark:text-[#a78bfa] mt-0.5">
                                    Substituted for {med.substitutedFrom}
                                    {med.requiresClinicianSignOff ? ' · needs clinician sign-off' : ''}
                                  </span>
                                )}
                              </span>

                              <span className="text-right font-semibold tabular-nums text-[14px] text-[#1a1d33] dark:text-[#e8eaf6]">
                                {remainingQty > 0 ? remainingQty : med.qtyPrescribed}
                                {(med.qtyDispensed || 0) > 0 && remainingQty > 0 && (
                                  <span className="block text-[11px] font-normal text-[#4a5072] dark:text-[#b4bad6]">
                                    of {med.qtyPrescribed}
                                  </span>
                                )}
                              </span>

                              <div>
                                <span
                                  className={`block text-[13px] font-semibold tabular-nums ${
                                    stockTone === 'bad'
                                      ? 'text-rose-700 dark:text-rose-400'
                                      : stockTone === 'warn'
                                        ? 'text-amber-700 dark:text-amber-300'
                                        : 'text-sky-700 dark:text-sky-300'
                                  }`}
                                >
                                  {stockLabel}
                                </span>
                                {isShortOrOut && invItem && invItem.bulkStock > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleTriggerQuickTransfer(invItem, remainingQty)}
                                    className="text-[12px] font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline mt-0.5 cursor-pointer"
                                  >
                                    Request bulk ({invItem.bulkStock} ready)
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Allergies & Clinical Notes */}
                    <div className="border-t border-[#d9dcee] dark:border-[#2c3262] pt-3 text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
                      Allergies: None recorded
                      {selectedRx.instructions ? ` · Notes: ${selectedRx.instructions}` : ''}
                    </div>

                    {/* INLINE PANEL 1: PARTIAL DISPENSE */}
                    {activePanel === 'partial' && (
                      <div className="border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] p-4 mt-4">
                        <div className="font-bold text-[14px] text-[#1a1d33] dark:text-[#e8eaf6]">
                          Partial dispense
                        </div>
                        <div className="text-[13px] text-[#4a5072] dark:text-[#b4bad6] mt-1 mb-2">
                          Set how many to hand over now. The rest stays on the prescription as owed.
                        </div>

                        {selectedItemsState
                          .filter(s => s.remainingQty > 0)
                          .map(({ index, med, remainingQty, available }) => {
                            const maxNow = Math.min(remainingQty, available);
                            const currentVal = partialQuantities[index] ?? maxNow;
                            const owedAfter = Math.max(0, remainingQty - currentVal);

                            return (
                              <div
                                key={`${med.drugId}-${index}`}
                                className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]"
                              >
                                <div>
                                  <div className="font-semibold text-[14px] text-[#1a1d33] dark:text-[#e8eaf6]">
                                    {med.drugName}
                                  </div>
                                  <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
                                    Remaining {remainingQty} · in stock {available} · owed after: {owedAfter}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    aria-label={`Decrease ${med.drugName}`}
                                    onClick={() =>
                                      setPartialQuantities(prev => ({
                                        ...prev,
                                        [index]: Math.max(0, currentVal - 1)
                                      }))
                                    }
                                    className="min-h-[44px] min-w-[44px] rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] text-[18px] font-bold cursor-pointer"
                                  >
                                    −
                                  </button>
                                  <span className="min-w-[44px] text-center font-bold tabular-nums text-[15px] text-[#1a1d33] dark:text-[#e8eaf6]">
                                    {currentVal}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Increase ${med.drugName}`}
                                    onClick={() =>
                                      setPartialQuantities(prev => ({
                                        ...prev,
                                        [index]: Math.min(maxNow, currentVal + 1)
                                      }))
                                    }
                                    className="min-h-[44px] min-w-[44px] rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] text-[18px] font-bold cursor-pointer"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                            );
                          })}

                        <div className="flex flex-wrap gap-2.5 mt-3">
                          <button
                            type="button"
                            onClick={handleConfirmPartialClick}
                            className="min-h-[48px] px-5 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6d4fd6] text-white font-bold text-[14px] cursor-pointer transition-colors"
                          >
                            Confirm partial dispense
                          </button>
                          <button
                            type="button"
                            onClick={() => setActivePanel(null)}
                            className="min-h-[48px] px-5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[14px] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* INLINE PANEL 2: SUBSTITUTE ITEM */}
                    {activePanel === 'sub' && (
                      <div className="border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] p-4 mt-4">
                        <div className="font-bold text-[14px] text-[#1a1d33] dark:text-[#e8eaf6]">
                          Substitute an item
                        </div>
                        <div className="text-[13px] text-[#4a5072] dark:text-[#b4bad6] mt-1 mb-2">
                          Same medicine, different strength. The change is recorded and needs clinician sign-off before hand-over.
                        </div>

                        <div className="space-y-3">
                          {selectedItemsState
                            .filter(s => s.remainingQty > 0)
                            .map(({ index, med, remainingQty, available }) => {
                              const alternatives = findAlternatives(med);
                              return (
                                <div key={`${med.drugId}-${index}`}>
                                  <div className="font-semibold text-[13.5px] text-[#1a1d33] dark:text-[#e8eaf6]">
                                    {med.drugName} ·{' '}
                                    {available >= remainingQty
                                      ? `in stock ${available}`
                                      : available === 0
                                        ? 'out of stock'
                                        : `only ${available} in stock`}
                                  </div>

                                  {alternatives.length === 0 ? (
                                    <div className="text-[13px] text-[#4a5072] dark:text-[#b4bad6] py-1">
                                      No same-medicine alternative on file.
                                    </div>
                                  ) : (
                                    <div className="space-y-1.5 mt-1.5">
                                      {alternatives.map(({ item: alt, suggestedDose, suggestedQty }) => (
                                        <button
                                          key={alt.id}
                                          type="button"
                                          disabled={alt.dispensaryStock <= 0}
                                          onClick={() =>
                                            handleSubstituteClick(
                                              index,
                                              alt,
                                              suggestedDose,
                                              suggestedQty,
                                              med.drugName
                                            )
                                          }
                                          className={`w-full text-left min-h-[44px] px-3.5 py-2 rounded-[10px] border text-[13.5px] transition-colors ${
                                            alt.dispensaryStock > 0
                                              ? 'border-[#5b3fd0] dark:border-[#a78bfa] bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#ede9fe] dark:hover:bg-[#2a1f5c] cursor-pointer'
                                              : 'border-[#d9dcee] dark:border-[#2c3262] bg-white/50 dark:bg-[#151a33]/50 text-[#4a5072] dark:text-[#b4bad6] opacity-60 cursor-not-allowed'
                                          }`}
                                        >
                                          Use {alt.name} · {suggestedDose} · qty {suggestedQty} ·{' '}
                                          {alt.dispensaryStock} in stock
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                        </div>

                        <div className="mt-3">
                          <button
                            type="button"
                            onClick={() => setActivePanel(null)}
                            className="min-h-[48px] px-5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[14px] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* INLINE PANEL 3: MEDICINE LABELS */}
                    {activePanel === 'labels' && (
                      <div className="border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] p-4 mt-4">
                        <div className="font-bold text-[14px] text-[#1a1d33] dark:text-[#e8eaf6]">
                          Medicine labels
                        </div>
                        <div className="text-[13px] text-[#4a5072] dark:text-[#b4bad6] mt-1 mb-3">
                          One label per item. Check the patient name and dose before printing.
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {selectedRx.medications.map((med, idx) => (
                            <div
                              key={`${med.drugId}-${idx}`}
                              className="border border-dashed border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] p-3 bg-white dark:bg-[#151a33]"
                            >
                              <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                                {clinicSettings?.clinicName || 'Clinic Dispensary'}
                              </div>
                              <div className="font-bold text-[14px] text-[#1a1d33] dark:text-[#e8eaf6] mt-0.5">
                                {med.drugName}
                              </div>
                              <div className="text-[13px] text-[#1a1d33] dark:text-[#e8eaf6]">
                                {[med.dosage, med.frequency, med.duration]
                                  .filter(v => v && v !== 'N/A')
                                  .join(' · ')}
                              </div>
                              <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] mt-1.5 tabular-nums">
                                {patientDisplay} · {selectedRx.id} · Qty {med.qtyPrescribed}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 mt-3">
                          <button
                            type="button"
                            onClick={() => {
                              openPrintForRx(selectedRx, 'labels');
                              showFlash(`Labels ready for ${selectedRx.id}.`);
                            }}
                            className="min-h-[48px] px-5 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6d4fd6] text-white font-bold text-[14px] cursor-pointer transition-colors"
                          >
                            {selectedRx.labelsPrintedAt
                              ? 'Printed · print again'
                              : `Print ${selectedRx.medications.length} ${
                                  selectedRx.medications.length === 1 ? 'label' : 'labels'
                                }`}
                          </button>
                          <button
                            type="button"
                            onClick={() => setActivePanel(null)}
                            className="min-h-[48px] px-5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[14px] cursor-pointer"
                          >
                            Close
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Bottom Primary & Secondary Actions */}
                    <div className="flex flex-wrap items-center gap-2.5 mt-5">
                      <button
                        type="button"
                        disabled={cannotDispenseAll}
                        onClick={handleDispenseAllClick}
                        className={`min-h-[48px] px-5 rounded-[10px] bg-[#7c5cf0] text-white font-bold text-[14px] transition-opacity ${
                          cannotDispenseAll
                            ? 'opacity-45 cursor-not-allowed'
                            : 'hover:bg-[#6d4fd6] cursor-pointer'
                        }`}
                      >
                        Dispense all {totalRemainingItemsCount || selectedRx.medications.length}{' '}
                        {(totalRemainingItemsCount || selectedRx.medications.length) === 1
                          ? 'item'
                          : 'items'}
                      </button>

                      <button
                        type="button"
                        disabled={isBillingBlocked}
                        onClick={handleOpenPartialPanel}
                        className={`min-h-[48px] px-5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[14px] transition-colors ${
                          isBillingBlocked ? 'opacity-45 cursor-not-allowed' : 'hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer'
                        }`}
                      >
                        Partial dispense
                      </button>

                      <button
                        type="button"
                        disabled={isBillingBlocked}
                        onClick={() => {
                          setActivePanel(activePanel === 'sub' ? null : 'sub');
                          setFlashMessage('');
                        }}
                        className={`min-h-[48px] px-5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[14px] transition-colors ${
                          isBillingBlocked ? 'opacity-45 cursor-not-allowed' : 'hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer'
                        }`}
                      >
                        Substitute item
                      </button>

                      <button
                        type="button"
                        disabled={isBillingBlocked}
                        onClick={() => {
                          setActivePanel(activePanel === 'labels' ? null : 'labels');
                          setFlashMessage('');
                        }}
                        className={`min-h-[48px] px-5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[14px] transition-colors ${
                          isBillingBlocked ? 'opacity-45 cursor-not-allowed' : 'hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer'
                        }`}
                      >
                        Print labels
                      </button>
                    </div>

                    {isBillingBlocked && (
                      <div className="text-[13px] font-semibold text-amber-700 dark:text-amber-300 mt-2.5 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          {billingStatus.state === 'not_billed'
                            ? 'This prescription has not been processed in Billing.'
                            : billingStatus.state === 'awaiting_other_services'
                              ? 'This consolidated visit bill is still collecting charges from other stations. Wait for Billing to finalize it before dispensing.'
                            : `Complete the prescription billing requirement before dispensing${
                                billingStatus.amountDue > 0
                                  ? ` (remaining: ${currency} ${billingStatus.amountDue.toLocaleString()})`
                                  : ''
                              }.`}
                        </span>
                      </div>
                    )}
                    {cannotDispenseAll && hasRemainingItems && !isBillingBlocked && (
                      <div className="text-[13px] font-semibold text-amber-700 dark:text-amber-300 mt-2.5 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          Not enough stock for every item. Use Partial dispense or Substitute item.
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()
            )}
          </div>
        </section>
      )}

      {/* TAB 2: DISPENSARY ROOM STOCK */}
      {activeTab === 'dispensary_stock' && (
        <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[16px] font-bold text-[#1a1d33] dark:text-[#e8eaf6] mr-2">
              Dispensary room stock
            </h2>

            {(
              [
                { key: 'all', label: `All ${inventory.length}` },
                { key: 'low', label: `Low ${stockStats.lowItems.length}` },
                { key: 'out', label: `Out of stock ${stockStats.outItems.length}` }
              ] satisfies Array<{ key: StockFilter; label: string }>
            ).map(f => {
              const isSelected = stockFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStockFilter(f.key)}
                  aria-pressed={isSelected}
                  className={`min-h-[44px] px-3.5 rounded-[10px] text-[13px] font-semibold border transition-colors cursor-pointer tabular-nums ${
                    isSelected
                      ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white border-[#5b3fd0] dark:border-[#c4b5fd]'
                      : 'bg-transparent text-[#4a5072] dark:text-[#b4bad6] border-[#b9bfdc] dark:border-[#3a4180] hover:text-[#1a1d33] dark:hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}

            <div className="relative ml-auto min-w-[200px] sm:w-64">
              <Search className="w-4 h-4 text-[#4a5072] dark:text-[#b4bad6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                aria-label="Filter stock"
                placeholder="Search medicine or code"
                className="w-full min-h-[44px] pl-9 pr-3 rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] text-[13px] text-[#1a1d33] dark:text-[#e8eaf6] placeholder:text-[#4a5072] dark:placeholder:text-[#b4bad6]/70 focus:outline-none focus:border-[#7c5cf0]"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowTransferForm(prev => !prev)}
              className="min-h-[44px] px-4 rounded-[10px] border border-[#5b3fd0] dark:border-[#a78bfa] text-[#5b3fd0] dark:text-[#c4b5fd] hover:bg-[#ede9fe] dark:hover:bg-[#2a1f5c] font-semibold text-[13px] flex items-center gap-2 cursor-pointer transition-colors"
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>Request bulk transfer</span>
            </button>
          </div>

          {showTransferForm && (
            <form
              onSubmit={handleTransferFormSubmit}
              className="border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] p-4 grid grid-cols-1 md:grid-cols-[minmax(220px,1.5fr)_140px_auto_auto] gap-3 items-end"
            >
              <div>
                <label className="block text-[11.5px] font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                  Medicine from Bulk Room
                </label>
                <select
                  required
                  value={transferItemId}
                  onChange={e => setTransferItemId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[13.5px] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:border-[#7c5cf0]"
                >
                  <option value="">Choose item...</option>
                  {inventory.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name} (Bulk: {item.bulkStock} {item.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11.5px] font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                  Transfer quantity
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={transferQty}
                  onChange={e => setTransferQty(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[13.5px] text-[#1a1d33] dark:text-[#e8eaf6] tabular-nums focus:outline-none focus:border-[#7c5cf0]"
                />
              </div>

              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6d4fd6] text-white font-bold text-[13.5px] cursor-pointer"
              >
                Submit request
              </button>

              <button
                type="button"
                onClick={() => setShowTransferForm(false)}
                className="min-h-[44px] px-4 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[13.5px] cursor-pointer"
              >
                Cancel
              </button>
            </form>
          )}

          {pendingIncomingTransfers.length > 0 && (
            <div className="px-3.5 py-2.5 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[12.5px] text-[#4a5072] dark:text-[#b4bad6] flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">
                Pending bulk transfers ({pendingIncomingTransfers.length}):
              </span>
              {pendingIncomingTransfers.slice(0, 4).map(t => (
                <span key={t.id} className="tabular-nums">
                  {t.itemName} ×{t.qty}
                </span>
              ))}
            </div>
          )}

          <div className="overflow-x-auto">
            <div className="min-w-[700px]">
              <div className="grid grid-cols-[minmax(200px,2fr)_95px_95px_110px_110px_135px] gap-2.5 text-[12px] text-[#4a5072] dark:text-[#b4bad6] py-2">
                <span>Medicine</span>
                <span className="text-right">On hand</span>
                <span className="text-right">Reorder at</span>
                <span>Expiry</span>
                <span className="text-right">Bulk room</span>
                <span>Status</span>
              </div>

              {filteredStock.length === 0 ? (
                <div className="py-10 text-center text-[13.5px] text-[#4a5072] dark:text-[#b4bad6] border-t border-[#d9dcee] dark:border-[#2c3262]">
                  No dispensary inventory items match the selected filter.
                </div>
              ) : (
                filteredStock.map(item => {
                  const isOut = item.dispensaryStock <= 0;
                  const isLow = !isOut && item.dispensaryStock <= item.minThreshold;
                  return (
                    <div
                      key={item.id}
                      className="grid grid-cols-[minmax(200px,2fr)_95px_95px_110px_110px_135px] gap-2.5 py-3 border-t border-[#d9dcee] dark:border-[#2c3262] items-center tabular-nums text-[13.5px]"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6] truncate">
                          {item.name}
                        </div>
                        <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
                          {item.code} · {currency} {item.unitPrice.toLocaleString()} / {item.unit}
                        </div>
                      </div>

                      <span className="text-right font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">
                        {item.dispensaryStock}
                      </span>

                      <span className="text-right text-[#4a5072] dark:text-[#b4bad6]">
                        {item.minThreshold}
                      </span>

                      <span className="text-[#4a5072] dark:text-[#b4bad6]">
                        {item.expiryDate || '—'}
                      </span>

                      <span className="text-right text-[#4a5072] dark:text-[#b4bad6]">
                        {item.bulkStock}
                      </span>

                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-bold ${
                            isOut
                              ? 'text-rose-700 dark:text-rose-400'
                              : isLow
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-sky-700 dark:text-sky-300'
                          }`}
                        >
                          {isOut ? 'Out of stock' : isLow ? 'Low' : 'In stock'}
                        </span>
                        {(isOut || isLow) && item.bulkStock > 0 && (
                          <button
                            type="button"
                            onClick={() => handleTriggerQuickTransfer(item)}
                            className="text-[12px] font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer"
                          >
                            Restock
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: DISPENSED HISTORY */}
      {activeTab === 'dispensed' && (
        <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
              Dispensed history
            </h2>
            <span className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
              {filteredHistory.length} {filteredHistory.length === 1 ? 'record' : 'records'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[680px]">
              <div className="grid grid-cols-[75px_minmax(130px,1fr)_110px_minmax(220px,2.4fr)_110px_88px] gap-2.5 text-[12px] text-[#4a5072] dark:text-[#b4bad6] py-2">
                <span>Time</span>
                <span>Patient</span>
                <span>Rx</span>
                <span>Items</span>
                <span>Status</span>
                <span className="text-right">Labels</span>
              </div>

              {filteredHistory.length === 0 ? (
                <div className="py-10 text-center text-[13.5px] text-[#4a5072] dark:text-[#b4bad6] border-t border-[#d9dcee] dark:border-[#2c3262]">
                  No dispensed prescriptions match your filter.
                </div>
              ) : (
                filteredHistory.map(rx => {
                  const pat = patients.find(p => p.id === rx.patientId);
                  const patName = rx.patientName || pat?.name || rx.patientId;
                  const isPartial = rx.status === 'pending';
                  const hasSub = rx.medications.some(m => Boolean(m.substitutedFrom));
                  const statusLabel = isPartial ? 'Partial' : hasSub ? 'Substituted' : 'Dispensed';

                  const summary = rx.medications
                    .map(m => {
                      const handed = m.qtyDispensed || 0;
                      const owed = Math.max(0, m.qtyPrescribed - handed);
                      if (isPartial) {
                        return `${m.drugName} ×${handed}${owed > 0 ? ` (${owed} owed)` : ''}`;
                      }
                      return `${m.drugName} ×${m.qtyPrescribed}`;
                    })
                    .join(' · ');

                  return (
                    <div
                      key={rx.id}
                      className="grid grid-cols-[75px_minmax(130px,1fr)_110px_minmax(220px,2.4fr)_110px_88px] gap-2.5 py-3 border-t border-[#d9dcee] dark:border-[#2c3262] items-center tabular-nums text-[13.5px]"
                    >
                      <span className="text-[#4a5072] dark:text-[#b4bad6]">
                        {formatClockTime(rx.dispensedAt || rx.prescribedAt)}
                      </span>

                      <span className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6] truncate">
                        {patName}
                      </span>

                      <span className="text-[#4a5072] dark:text-[#b4bad6] truncate">{rx.id}</span>

                      <span className="text-[#1a1d33] dark:text-[#e8eaf6]">{summary}</span>

                      <span
                        className={`font-bold flex items-center gap-1 ${
                          isPartial
                            ? 'text-amber-700 dark:text-amber-300'
                            : hasSub
                              ? 'text-[#5b3fd0] dark:text-[#a78bfa]'
                              : 'text-sky-700 dark:text-sky-300'
                        }`}
                      >
                        {!isPartial && <Check className="w-3.5 h-3.5 shrink-0" />}
                        <span>{statusLabel}</span>
                      </span>

                      <div className="text-right">
                        <button
                          type="button"
                          onClick={() => openPrintForRx(rx, 'voucher')}
                          className="min-h-[36px] px-2.5 rounded-lg border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: REPLENISH STOCK */}
      {activeTab === 'replenish' && (
        <div className="space-y-4">
          <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] p-5 space-y-4">
            <div>
              <h2 className="text-[16px] font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
                Replenish dispensary stock
              </h2>
              <p className="text-[13px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
                Items below reorder level. Request a top-up from the Bulk Store Room, or raise an LPO when the bulk room is empty.
              </p>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[740px]">
                <div className="grid grid-cols-[minmax(200px,2fr)_95px_95px_95px_150px_165px] gap-3 text-[12px] text-[#4a5072] dark:text-[#b4bad6] py-2">
                  <span>Medicine</span>
                  <span className="text-right">Dispensary</span>
                  <span className="text-right">Reorder at</span>
                  <span className="text-right">Bulk room</span>
                  <span>Request qty</span>
                  <span>Action</span>
                </div>

                {replenishItems.length === 0 ? (
                  <div className="py-10 text-center text-[13.5px] text-[#4a5072] dark:text-[#b4bad6] border-t border-[#d9dcee] dark:border-[#2c3262]">
                    All dispensary items are above reorder level.
                  </div>
                ) : (
                  replenishItems.map(item => {
                    const isOut = item.dispensaryStock <= 0;
                    const hasBulk = item.bulkStock > 0;
                    const reqQty = getReplenishQty(item);

                    return (
                      <div
                        key={item.id}
                        className="grid grid-cols-[minmax(200px,2fr)_95px_95px_95px_150px_165px] gap-3 py-3.5 border-t border-[#d9dcee] dark:border-[#2c3262] items-center tabular-nums text-[13.5px]"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6] truncate">
                            {item.name}
                          </div>
                          <div
                            className={`text-[12px] font-semibold mt-0.5 ${
                              isOut
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {isOut ? 'Out of stock' : 'Low'}
                          </div>
                        </div>

                        <span className="text-right font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">
                          {item.dispensaryStock}
                        </span>

                        <span className="text-right text-[#4a5072] dark:text-[#b4bad6]">
                          {item.minThreshold}
                        </span>

                        <span className="text-right text-[#4a5072] dark:text-[#b4bad6]">
                          {item.bulkStock}
                        </span>

                        <div>
                          {hasBulk ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                aria-label={`Decrease transfer quantity for ${item.name}`}
                                onClick={() =>
                                  setReplenishQtyMap(prev => ({
                                    ...prev,
                                    [item.id]: Math.max(1, reqQty - 1)
                                  }))
                                }
                                className="min-h-[44px] min-w-[44px] rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] text-[16px] font-bold cursor-pointer"
                              >
                                −
                              </button>
                              <span className="min-w-[36px] text-center font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
                                {reqQty}
                              </span>
                              <button
                                type="button"
                                aria-label={`Increase transfer quantity for ${item.name}`}
                                onClick={() =>
                                  setReplenishQtyMap(prev => ({
                                    ...prev,
                                    [item.id]: Math.min(item.bulkStock, reqQty + 1)
                                  }))
                                }
                                className="min-h-[44px] min-w-[44px] rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] text-[16px] font-bold cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <span className="text-[#4a5072] dark:text-[#b4bad6] font-medium">
                              {reqQty} {item.unit}
                            </span>
                          )}
                        </div>

                        <div>
                          {hasBulk ? (
                            <button
                              type="button"
                              onClick={() => {
                                onRequestTransfer(item.id, reqQty);
                                showFlash(
                                  `Requested transfer of ${reqQty} ${item.unit} of ${item.name} from Bulk Room.`
                                );
                              }}
                              className="min-h-[44px] px-4 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[13.5px] cursor-pointer transition-colors whitespace-nowrap"
                            >
                              Request transfer
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleCreateDispensaryLpoClick(item)}
                              className="min-h-[44px] px-4 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[13.5px] cursor-pointer transition-colors whitespace-nowrap"
                            >
                              Create LPO
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </section>

          <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] p-5 space-y-3">
            <h2 className="text-[16px] font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
              Replenishment requests
            </h2>

            <div className="overflow-x-auto">
              <div className="min-w-[660px]">
                <div className="grid grid-cols-[minmax(190px,2fr)_160px_110px_110px_140px] gap-3 text-[12px] text-[#4a5072] dark:text-[#b4bad6] py-2">
                  <span>Medicine</span>
                  <span>Type</span>
                  <span>Qty</span>
                  <span>Status</span>
                  <span>Action</span>
                </div>

                {replenishmentRequests.length === 0 ? (
                  <div className="py-8 text-center text-[13.5px] text-[#4a5072] dark:text-[#b4bad6] border-t border-[#d9dcee] dark:border-[#2c3262]">
                    No requests yet. Requests you raise above appear here.
                  </div>
                ) : (
                  replenishmentRequests.map(row => (
                    <div
                      key={row.id}
                      className="grid grid-cols-[minmax(190px,2fr)_160px_110px_110px_140px] gap-3 py-3 border-t border-[#d9dcee] dark:border-[#2c3262] items-center tabular-nums text-[13.5px]"
                    >
                      <span className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6] truncate">
                        {row.itemName}
                      </span>

                      <span className="text-[#4a5072] dark:text-[#b4bad6] truncate">
                        {row.typeLabel}
                      </span>

                      <span className="text-[#1a1d33] dark:text-[#e8eaf6]">{row.qtyLabel}</span>

                      <span
                        className={`font-bold ${
                          row.statusTone === 'info'
                            ? 'text-sky-700 dark:text-sky-300'
                            : row.statusTone === 'warn'
                              ? 'text-amber-700 dark:text-amber-300'
                              : row.statusTone === 'bad'
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-[#4a5072] dark:text-[#b4bad6]'
                        }`}
                      >
                        {row.status}
                      </span>

                      <div>
                        {row.kind === 'transfer' &&
                        row.transferId &&
                        row.status === 'Pending' &&
                        onCancelTransfer ? (
                          <button
                            type="button"
                            onClick={() => {
                              onCancelTransfer(row.transferId!);
                              showFlash(`Cancelled transfer request for ${row.itemName}.`);
                            }}
                            className="min-h-[36px] px-3 rounded-lg border border-[#b9bfdc] dark:border-[#3a4180] text-[#4a5072] dark:text-[#b4bad6] hover:text-rose-700 dark:hover:text-rose-400 text-[12px] font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        ) : row.kind === 'lpo' &&
                          row.lpoId &&
                          row.status !== 'Received' &&
                          onUpdateLPOStatus ? (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateLPOStatus(row.lpoId!, 'cancelled');
                              showFlash(`Cancelled ${row.typeLabel}.`);
                            }}
                            className="min-h-[36px] px-3 rounded-lg border border-[#b9bfdc] dark:border-[#3a4180] text-[#4a5072] dark:text-[#b4bad6] hover:text-rose-700 dark:hover:text-rose-400 text-[12px] font-semibold cursor-pointer"
                          >
                            Cancel LPO
                          </button>
                        ) : (
                          <span className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
                            {row.status === 'Completed' || row.status === 'Received'
                              ? 'Done'
                              : 'With Admin'}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Print Slip / Labels Modal */}
      <PharmacyDispensePrintModal
        isOpen={printState !== null}
        onClose={() => setPrintState(null)}
        prescription={printState?.rx || null}
        patient={printState ? getModalPatient(printState.rx) : null}
        clinicSettings={clinicSettings}
        pharmacistName={currentUser?.name || 'Not recorded'}
        currency={currency}
        initialFormat={printState?.format || 'voucher'}
      />
    </div>
  );
}
