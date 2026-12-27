import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Button, Input, Select } from '../ui';
import { ListPagination, sortAlphabetically } from '../ListPagination';
import { computeCheapestVendorAssignments, getNextLpoSequenceStart } from '../../utils/procurementEngine';
import { displayStaffName } from '../../utils/displayStaffName';
import { toast } from '../../lib/toast';
import {
  InventoryItem,
  ClinicSettings,
  Vendor,
  VendorPriceQuote,
  LocalPurchaseOrder,
  LPOItem
} from '../../types';
import {
  ShoppingCart,
  Sparkles,
  FileSpreadsheet,
  Truck,
  CheckCircle2,
  X,
  Edit3,
  Check,
  Plus,
  Search,
  Printer,
  CheckCircle,
  Clock,
  PackageCheck,
  ArrowLeft,
  Users,
  Building2,
  Receipt,
  Eye
} from 'lucide-react';

interface AdminProcurementSectionProps {
  activeTab: 'procurement' | 'lpos' | 'vendors';
  onSetActiveTab: (tab: 'procurement' | 'lpos' | 'vendors') => void;
  inventory: InventoryItem[];
  lowStockItemsCount: number;
  vendors: Vendor[];
  vendorQuotes: VendorPriceQuote[];
  lpos: LocalPurchaseOrder[];
  currency: string;
  clinicSettings?: ClinicSettings;
  currentStaffName?: string;
  onAddVendor?: (vendor: Omit<Vendor, 'id'>) => Vendor | void;
  onUpdateVendor?: (vendor: Vendor) => void;
  onUpdateVendorQuote?: (quote: VendorPriceQuote) => void;
  onRemoveVendorQuote?: (vendorId: string, itemId: string) => void;
  onCreateLPOs?: (lpos: LocalPurchaseOrder[]) => void;
  onUpdateLPOStatus?: (lpoId: string, status: 'issued' | 'received' | 'cancelled') => void;
  onVendorCatalogOpenChange?: (isOpen: boolean) => void;
  initialScope?: 'low_stock' | 'all';
  scopeTrigger?: number;
}

export default function AdminProcurementSection({
  activeTab,
  onSetActiveTab,
  inventory,
  lowStockItemsCount,
  vendors,
  vendorQuotes,
  lpos,
  currency,
  clinicSettings,
  currentStaffName,
  onAddVendor,
  onUpdateVendor,
  onUpdateVendorQuote,
  onRemoveVendorQuote,
  onCreateLPOs,
  onUpdateLPOStatus,
  onVendorCatalogOpenChange,
  initialScope,
  scopeTrigger = 0
}: AdminProcurementSectionProps) {
  const [selectedLpoForModal, setSelectedLpoForModal] = useState<LocalPurchaseOrder | null>(null);
  const [lpoSearchQuery, setLpoSearchQuery] = useState('');
  const [lpoStatusFilter, setLpoStatusFilter] = useState<'all' | 'draft' | 'issued' | 'received' | 'cancelled'>('all');
  const [isAddVendorModalOpen, setIsAddVendorModalOpen] = useState(false);
  const [procurementMsg, setProcurementMsg] = useState('');

  const [vendorForm, setVendorForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    paymentTerms: 'Net 30 Days',
    taxNumber: ''
  });

  const [selectedVendorForCatalog, setSelectedVendorForCatalog] = useState<Vendor | null>(null);
  const [vendorCatalogSearch, setVendorCatalogSearch] = useState('');
  const [editingCatalogPrices, setEditingCatalogPrices] = useState<Record<string, number>>({});

  const [quoteEditModal, setQuoteEditModal] = useState<{
    isOpen: boolean;
    itemId: string;
    itemName: string;
    vendorId: string;
    price: number;
  }>({
    isOpen: false,
    itemId: '',
    itemName: '',
    vendorId: '',
    price: 0
  });

  const [procurementSelections, setProcurementSelections] = useState<Record<string, { vendorId: string; qty: number; selected: boolean; manualOverride?: boolean }>>({});
  const [customProcurementItems, setCustomProcurementItems] = useState<{
    id: string;
    name: string;
    code: string;
    category: string;
    unit: string;
    qty: number;
    unitCost: number;
    vendorId: string;
    selected: boolean;
  }[]>([]);
  const [isAddCustomProcModalOpen, setIsAddCustomProcModalOpen] = useState(false);
  const [customProcForm, setCustomProcForm] = useState({
    name: '',
    code: '',
    category: 'Antibiotic' as 'Antibiotic' | 'Analgesic' | 'Antihypertensive' | 'Antidiabetic' | 'Antihistamine' | 'Supplies' | 'Other',
    unit: 'Tablets',
    qty: 100,
    unitCost: 10,
    vendorId: ''
  });

  const [procurementSearchQuery, setProcurementSearchQuery] = useState('');
  const [procurementCategoryFilter, setProcurementCategoryFilter] = useState<string>('all');
  const [procurementSubTab, setProcurementSubTab] = useState<'compare' | 'vendors'>('compare');
  const [comparedVendorIds, setComparedVendorIds] = useState<string[]>(() => vendors.map(v => v.id));
  const [procurementItemScope, setProcurementItemScope] = useState<'low_stock' | 'all'>(initialScope || 'all');

  useEffect(() => {
    if (initialScope && scopeTrigger > 0) {
      setProcurementItemScope(initialScope);
    }
  }, [initialScope, scopeTrigger]);
  const [lastGeneratedLpos, setLastGeneratedLpos] = useState<LocalPurchaseOrder[]>([]);
  const [printingLpoVendorId, setPrintingLpoVendorId] = useState<string | null>(null);
  const [selectedProfileVendorId, setSelectedProfileVendorId] = useState<string>(() => vendors[0]?.id || '');
  const [vendorProfileDraft, setVendorProfileDraft] = useState<{
    name: string;
    contactPerson: string;
    phone: string;
    email: string;
    address: string;
    paymentTerms: string;
    taxNumber: string;
  }>({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    paymentTerms: 'Net 30 Days',
    taxNumber: ''
  });
  const [vendorPriceSearch, setVendorPriceSearch] = useState('');
  const [newQuoteItemId, setNewQuoteItemId] = useState('');
  const [newQuotePrice, setNewQuotePrice] = useState('');
  const [vendorProfileMsg, setVendorProfileMsg] = useState('');

  const [lpoPage, setLpoPage] = useState(1);
  const [lpoPerPage, setLpoPerPage] = useState(10);
  const [lpoSortOrder, setLpoSortOrder] = useState<'asc' | 'desc'>('asc');

  const [vendorCatalogPage, setVendorCatalogPage] = useState(1);
  const [vendorCatalogPerPage, setVendorCatalogPerPage] = useState(10);
  const [vendorCatalogSortOrder, setVendorCatalogSortOrder] = useState<'asc' | 'desc'>('asc');

  const [vendorListPage, setVendorListPage] = useState(1);
  const [vendorListPerPage, setVendorListPerPage] = useState(10);
  const [vendorListSearch, setVendorListSearch] = useState('');
  const [vendorListSortOrder, setVendorListSortOrder] = useState<'asc' | 'desc'>('asc');

  const knownVendorIdsRef = useRef<Set<string>>(new Set(vendors.map(v => v.id)));
  const hasInitializedComparedRef = useRef(vendors.length > 0);

  useEffect(() => {
    onVendorCatalogOpenChange?.(activeTab === 'vendors' && Boolean(selectedVendorForCatalog));
    return () => onVendorCatalogOpenChange?.(false);
  }, [activeTab, selectedVendorForCatalog, onVendorCatalogOpenChange]);

  useEffect(() => {
    const validIds = new Set(vendors.map(v => v.id));
    setComparedVendorIds(prev => {
      const stillValid = prev.filter(id => validIds.has(id));
      if (!hasInitializedComparedRef.current && vendors.length > 0) {
        hasInitializedComparedRef.current = true;
        knownVendorIdsRef.current = new Set(validIds);
        return vendors.map(v => v.id);
      }
      const newlyCreated = vendors.filter(v => !knownVendorIdsRef.current.has(v.id)).map(v => v.id);
      knownVendorIdsRef.current = new Set(validIds);
      return newlyCreated.length > 0 ? [...stillValid, ...newlyCreated] : stillValid;
    });
  }, [vendors]);

  useEffect(() => {
    if (vendors.length > 0 && !vendors.some(v => v.id === selectedProfileVendorId)) {
      setSelectedProfileVendorId(vendors[0].id);
    }
  }, [vendors, selectedProfileVendorId]);

  useEffect(() => {
    const handleAfterPrint = () => setPrintingLpoVendorId(null);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  const triggerVendorLpoPrint = (vendorId: string | null) => {
    setPrintingLpoVendorId(vendorId);
    setTimeout(() => {
      window.print();
    }, 50);
  };

  const cheapestAssignments = useMemo(
    () => computeCheapestVendorAssignments(inventory, vendorQuotes, vendors, comparedVendorIds),
    [inventory, vendorQuotes, vendors, comparedVendorIds]
  );

  const openLpoByItemMap = useMemo(() => {
    const map: Record<string, string[]> = {};
    lpos.forEach(lpo => {
      if (lpo.status === 'issued' || lpo.status === 'draft') {
        lpo.items.forEach(it => {
          if (!map[it.itemId]) map[it.itemId] = [];
          if (!map[it.itemId].includes(lpo.lpoNumber)) {
            map[it.itemId].push(lpo.lpoNumber);
          }
        });
      }
    });
    return map;
  }, [lpos]);

  const activeProfileVendor = useMemo(
    () => vendors.find(v => v.id === selectedProfileVendorId) || vendors[0] || null,
    [vendors, selectedProfileVendorId]
  );

  useEffect(() => {
    if (activeProfileVendor) {
      setVendorProfileDraft({
        name: activeProfileVendor.name || '',
        contactPerson: activeProfileVendor.contactPerson || '',
        phone: activeProfileVendor.phone || '',
        email: activeProfileVendor.email || '',
        address: activeProfileVendor.address || '',
        paymentTerms: activeProfileVendor.paymentTerms || 'Net 30 Days',
        taxNumber: activeProfileVendor.taxNumber || ''
      });
    }
  }, [activeProfileVendor]);

  useEffect(() => {
    setProcurementSelections(prev => {
      const next: Record<string, { vendorId: string; qty: number; selected: boolean; manualOverride?: boolean }> = {};
      const activeCompareSet = new Set(comparedVendorIds);

      inventory.forEach(item => {
        const existing = prev[item.id];
        const isLow = item.dispensaryStock <= item.minThreshold || item.bulkStock <= (item.minThreshold * 3);
        const totalCurrent = item.bulkStock + item.dispensaryStock;
        const suggestedQty = Math.max(1, (item.minThreshold * 2) - totalCurrent, 50);

        const cheapest = cheapestAssignments[item.id];
        const cheapestVendorId = cheapest?.bestQuote.vendorId || '';

        const keepManualVendor =
          Boolean(existing?.manualOverride) &&
          Boolean(existing?.vendorId) &&
          activeCompareSet.has(existing!.vendorId) &&
          vendorQuotes.some(q => q.itemId === item.id && q.vendorId === existing!.vendorId && q.pricePerUnit > 0);

        next[item.id] = {
          vendorId: keepManualVendor ? existing!.vendorId : cheapestVendorId,
          qty: existing ? existing.qty : suggestedQty,
          selected: existing ? existing.selected : isLow,
          manualOverride: keepManualVendor
        };
      });
      return next;
    });
  }, [inventory, vendorQuotes, comparedVendorIds, cheapestAssignments]);

  const getQuotesForItem = (itemId: string, onlyCompared: boolean = false) => {
    return vendorQuotes.filter(q =>
      q.itemId === itemId &&
      q.pricePerUnit > 0 &&
      (!onlyCompared || comparedVendorIds.includes(q.vendorId))
    );
  };

  const getCheapestQuoteForItem = (itemId: string, onlyCompared: boolean = false) => {
    if (onlyCompared) {
      const entry = cheapestAssignments[itemId];
      if (!entry) return null;
      return {
        quote: entry.bestQuote,
        vendor: entry.vendor,
        isTied: entry.isTied,
        tiedVendorIds: entry.tiedVendorIds,
        sortedQuotes: entry.sortedQuotes
      };
    }
    const itemQuotes = getQuotesForItem(itemId, false);
    if (itemQuotes.length === 0) return null;
    const sortedQuotes = [...itemQuotes].sort((a, b) => a.pricePerUnit - b.pricePerUnit);
    const bestQuote = sortedQuotes[0];
    const minPrice = bestQuote.pricePerUnit;
    const tiedVendorIds = sortedQuotes.filter(q => q.pricePerUnit === minPrice).map(q => q.vendorId);
    const vendor = vendors.find(v => v.id === bestQuote.vendorId);
    return { quote: bestQuote, vendor, isTied: tiedVendorIds.length > 1, tiedVendorIds, sortedQuotes };
  };

  const toggleComparedVendor = (vendorId: string) => {
    setLastGeneratedLpos([]);
    setComparedVendorIds(prev =>
      prev.includes(vendorId) ? prev.filter(id => id !== vendorId) : [...prev, vendorId]
    );
  };

  const handleAutoSelectCheapest = () => {
    const updated: Record<string, { vendorId: string; qty: number; selected: boolean; manualOverride?: boolean }> = { ...procurementSelections };

    inventory.forEach(item => {
      const cheapest = getCheapestQuoteForItem(item.id, true);
      updated[item.id] = {
        ...updated[item.id],
        vendorId: cheapest?.quote.vendorId || '',
        qty: updated[item.id]?.qty || Math.max(1, (item.minThreshold * 2) - (item.bulkStock + item.dispensaryStock), 50),
        selected: updated[item.id]?.selected || item.dispensaryStock <= item.minThreshold || item.bulkStock <= (item.minThreshold * 3),
        manualOverride: false
      };
    });

    setProcurementSelections(updated);
    setLastGeneratedLpos([]);
    setProcurementMsg('Matched cheapest vendors across selected suppliers (ties consolidated by highest winning count).');
    setTimeout(() => setProcurementMsg(''), 4000);
  };

  const handleGenerateLPOs = () => {
    const itemsToOrder = inventory.filter(item => {
      const sel = procurementSelections[item.id];
      if (!sel?.selected) return false;
      const cheapest = getCheapestQuoteForItem(item.id, true);
      const effectiveVendorId = sel.vendorId && comparedVendorIds.includes(sel.vendorId)
        ? sel.vendorId
        : cheapest?.quote.vendorId;
      return Boolean(effectiveVendorId) && (sel.qty || 0) > 0;
    });
    const customItemsToOrder = customProcurementItems.filter(ci => ci.selected && (ci.qty || 0) > 0);

    if (itemsToOrder.length === 0 && customItemsToOrder.length === 0) {
      setProcurementMsg('Select at least one priced item with quantity > 0 to generate an LPO.');
      setTimeout(() => setProcurementMsg(''), 4000);
      return;
    }

    const groupedByVendor: Record<string, LPOItem[]> = {};
    const orderedItemIds = new Set<string>();

    itemsToOrder.forEach(item => {
      const sel = procurementSelections[item.id];
      const cheapest = getCheapestQuoteForItem(item.id, true);
      const effectiveVendorId = sel?.vendorId && comparedVendorIds.includes(sel.vendorId)
        ? sel.vendorId
        : cheapest?.quote.vendorId;
      if (!effectiveVendorId) return;

      const itemQuotes = getQuotesForItem(item.id, true);
      const vendorQuote = itemQuotes.find(q => q.vendorId === effectiveVendorId);
      const unitPrice = vendorQuote ? vendorQuote.pricePerUnit : item.costPrice;
      const requestedQty = sel.qty || 1;

      const lpoItem: LPOItem = {
        itemId: item.id,
        itemName: item.name,
        itemCode: item.code,
        unit: item.unit,
        requestedQty,
        unitPrice,
        totalPrice: unitPrice * requestedQty
      };

      if (!groupedByVendor[effectiveVendorId]) {
        groupedByVendor[effectiveVendorId] = [];
      }
      groupedByVendor[effectiveVendorId].push(lpoItem);
      orderedItemIds.add(item.id);
    });

    const orderedCustomIds = new Set<string>();
    customItemsToOrder.forEach(ci => {
      const vId = ci.vendorId || vendors[0]?.id || '';
      if (!vId) return;
      const requestedQty = ci.qty || 1;
      const unitPrice = ci.unitCost || 0;

      const lpoItem: LPOItem = {
        itemId: ci.id,
        itemName: ci.name,
        itemCode: ci.code || 'CUSTOM',
        unit: ci.unit || 'Units',
        requestedQty,
        unitPrice,
        totalPrice: unitPrice * requestedQty
      };

      if (!groupedByVendor[vId]) {
        groupedByVendor[vId] = [];
      }
      groupedByVendor[vId].push(lpoItem);
      orderedCustomIds.add(ci.id);
    });

    const nowYear = new Date().getFullYear();
    const seqStart = getNextLpoSequenceStart(lpos, nowYear);
    const createdDate = new Date().toISOString();
    const newLpos: LocalPurchaseOrder[] = [];

    Object.entries(groupedByVendor)
      .sort(([vA], [vB]) => {
        const nameA = vendors.find(v => v.id === vA)?.name || vA;
        const nameB = vendors.find(v => v.id === vB)?.name || vB;
        return nameA.localeCompare(nameB);
      })
      .forEach(([vendorId, items], idx) => {
        const vendor = vendors.find(v => v.id === vendorId);
        const vendorName = vendor?.name || 'Unknown Vendor';
        const vendorPhone = vendor?.phone || '';
        const vendorEmail = vendor?.email || '';
        const vendorAddress = vendor?.address || '';
        const paymentTerms = vendor?.paymentTerms || 'Net 30 Days';

        const totalAmount = items.reduce((sum, i) => sum + i.totalPrice, 0);
        const lpoNum = `LPO-${nowYear}-${String(seqStart + idx).padStart(3, '0')}`;

        newLpos.push({
          id: lpoNum,
          lpoNumber: lpoNum,
          vendorId,
          vendorName,
          vendorPhone,
          vendorEmail,
          vendorAddress,
          createdDate,
          expectedDeliveryDate: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(),
          status: 'issued',
          items,
          totalAmount,
          notes: `Auto-generated procurement order based on lowest vendor pricing comparison.`,
          issuedBy: displayStaffName(currentStaffName),
          paymentTerms
        });
      });

    if (onCreateLPOs && newLpos.length > 0) {
      onCreateLPOs(newLpos);
      setLastGeneratedLpos(newLpos);

      setProcurementSelections(prev => {
        const next = { ...prev };
        orderedItemIds.forEach(itemId => {
          if (next[itemId]) {
            next[itemId] = { ...next[itemId], selected: false, manualOverride: false };
          }
        });
        return next;
      });
      if (orderedCustomIds.size > 0) {
        setCustomProcurementItems(prev => prev.filter(ci => !orderedCustomIds.has(ci.id)));
      }

      setProcurementMsg(
        `Generated ${newLpos.length} separate LPO(s) (${newLpos.map(l => l.lpoNumber).join(', ')}) — one per winning vendor — and cleared ordered selections.`
      );
    }
  };

  const handleSaveVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorForm.name.trim()) return;
    if (onAddVendor) {
      const created = onAddVendor(vendorForm);
      if (created && typeof created === 'object' && 'id' in created) {
        setSelectedProfileVendorId(created.id);
        setComparedVendorIds(prev => [...prev, created.id]);
      }
      setVendorForm({
        name: '',
        contactPerson: '',
        phone: '',
        email: '',
        address: '',
        paymentTerms: 'Net 30 Days',
        taxNumber: ''
      });
      setIsAddVendorModalOpen(false);
    }
  };

  const handleSaveActiveVendorProfile = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeProfileVendor || !onUpdateVendor || !vendorProfileDraft.name.trim()) return;
    onUpdateVendor({
      ...activeProfileVendor,
      name: vendorProfileDraft.name.trim(),
      contactPerson: vendorProfileDraft.contactPerson.trim(),
      phone: vendorProfileDraft.phone.trim(),
      email: vendorProfileDraft.email.trim(),
      address: vendorProfileDraft.address.trim(),
      paymentTerms: vendorProfileDraft.paymentTerms.trim() || 'Net 30 Days',
      taxNumber: vendorProfileDraft.taxNumber.trim() || undefined
    });
    setVendorProfileMsg(`Saved profile changes for ${vendorProfileDraft.name.trim()}.`);
    setTimeout(() => setVendorProfileMsg(''), 3500);
  };

  const handleAddQuoteToActiveVendor = () => {
    if (!activeProfileVendor || !onUpdateVendorQuote) return;
    const unpriced = inventory.filter(
      item => !vendorQuotes.some(q => q.vendorId === activeProfileVendor.id && q.itemId === item.id)
    );
    const targetItemId = newQuoteItemId || unpriced[0]?.id || '';
    const parsedPrice = parseFloat(newQuotePrice);
    if (!targetItemId || !(parsedPrice > 0)) return;
    onUpdateVendorQuote({
      vendorId: activeProfileVendor.id,
      itemId: targetItemId,
      pricePerUnit: parsedPrice
    });
    setNewQuoteItemId('');
    setNewQuotePrice('');
    setLastGeneratedLpos([]);
    setVendorProfileMsg('Added item quote and updated cheapest-vendor comparison.');
    setTimeout(() => setVendorProfileMsg(''), 3000);
  };

  const handleSaveQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateVendorQuote && quoteEditModal.itemId && quoteEditModal.vendorId) {
      onUpdateVendorQuote({
        itemId: quoteEditModal.itemId,
        vendorId: quoteEditModal.vendorId,
        pricePerUnit: quoteEditModal.price
      });
      setQuoteEditModal({ isOpen: false, itemId: '', itemName: '', vendorId: '', price: 0 });
    }
  };

  return (
    <div className="space-y-6">
      {/* SHARED PROCUREMENT SUB-MODULE NAVIGATION HEADER */}
      {['procurement', 'lpos'].includes(activeTab) && (
        <div className="bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] p-4 sm:p-5 rounded-[14px] shadow-xs space-y-3.5 border border-[#d9dcee] dark:border-[#2c3262]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-[#7c5cf0]/10 text-[#7c5cf0] dark:text-[#a894ff] rounded-xl border border-[#7c5cf0]/25 shrink-0">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#1a1d33] dark:text-[#e8eaf6]">
                    Procurement &amp; Supplier Management Hub
                  </h2>
                  <span className="text-[10px] font-mono font-bold bg-[#7c5cf0]/10 text-[#7c5cf0] dark:text-[#a894ff] px-2 py-0.5 rounded-md border border-[#7c5cf0]/25 uppercase tracking-wider">
                    Procurement Sub-Modules
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <span className="text-[11px] font-mono font-bold tabular-nums bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] text-[#686f94] dark:text-[#9ea5cc] px-3 py-1.5 rounded-xl">
                {lpos.length} LPOs Issued • {vendors.length} Suppliers Listed
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-[#d9dcee] dark:border-[#2c3262] pt-3 overflow-x-auto">
            <button
              type="button"
              onClick={() => onSetActiveTab('procurement')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'procurement'
                  ? 'bg-[#7c5cf0] text-white shadow-xs'
                  : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#686f94] dark:text-[#9ea5cc] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6] border border-[#d9dcee] dark:border-[#2c3262]'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>1. Price Match &amp; Orders Proposal</span>
              {lowStockItemsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-rose-500 text-white font-mono font-bold tabular-nums">
                  {lowStockItemsCount} Low
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onSetActiveTab('lpos')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'lpos'
                  ? 'bg-[#7c5cf0] text-white shadow-xs'
                  : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#686f94] dark:text-[#9ea5cc] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6] border border-[#d9dcee] dark:border-[#2c3262]'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>2. Local Purchase Orders (LPOs)</span>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold tabular-nums ${
                activeTab === 'lpos'
                  ? 'bg-white/20 text-white'
                  : 'bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#d9dcee] dark:border-[#2c3262]'
              }`}>
                {lpos.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSetActiveTab('vendors')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                (activeTab as string) === 'vendors'
                  ? 'bg-[#7c5cf0] text-white shadow-xs'
                  : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#686f94] dark:text-[#9ea5cc] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6] border border-[#d9dcee] dark:border-[#2c3262]'
              }`}
            >
              <Truck className="w-4 h-4" />
              <span>3. Supplier management</span>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold tabular-nums ${
                (activeTab as string) === 'vendors'
                  ? 'bg-white/20 text-white'
                  : 'bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#d9dcee] dark:border-[#2c3262]'
              }`}>
                {vendors.length}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* TAB: PROCUREMENT ASSISTANT */}
      {activeTab === 'procurement' && (() => {
        const visibleCatalogItems = inventory.filter(item => {
          const isLow = item.dispensaryStock <= item.minThreshold || item.bulkStock <= (item.minThreshold * 3);
          if (procurementItemScope === 'low_stock' && !isLow) return false;
          const q = procurementSearchQuery.trim().toLowerCase();
          const matchesQuery = !q || item.name.toLowerCase().includes(q) || item.code.toLowerCase().includes(q) || (item.genericName || '').toLowerCase().includes(q);
          const matchesCat = procurementCategoryFilter === 'all' || item.category === procurementCategoryFilter;
          return matchesQuery && matchesCat;
        });

        type LpoPreviewLine = { id: string; name: string; unit: string; qty: number; price: number };
        const lpoGroups: Record<string, { vendor: Vendor; lines: LpoPreviewLine[]; sum: number }> = {};
        let missingQuoteCount = 0;
        let estimatedGrandTotal = 0;

        inventory.forEach(item => {
          const sel = procurementSelections[item.id];
          if (!sel?.selected) return;
          const cheapest = getCheapestQuoteForItem(item.id, true);
          const activeQuotes = getQuotesForItem(item.id, true);
          const targetVendorId = sel.vendorId && comparedVendorIds.includes(sel.vendorId) && activeQuotes.some(q => q.vendorId === sel.vendorId)
            ? sel.vendorId
            : cheapest?.quote.vendorId;

          if (!targetVendorId) {
            missingQuoteCount++;
            return;
          }
          const vendorObj = vendors.find(v => v.id === targetVendorId);
          const quoteObj = activeQuotes.find(q => q.vendorId === targetVendorId);
          const qty = Number(sel.qty) || 0;
          if (!vendorObj || !quoteObj || qty <= 0) return;

          if (!lpoGroups[vendorObj.id]) {
            lpoGroups[vendorObj.id] = { vendor: vendorObj, lines: [], sum: 0 };
          }
          lpoGroups[vendorObj.id].lines.push({
            id: item.id,
            name: item.name,
            unit: item.unit,
            qty,
            price: quoteObj.pricePerUnit
          });
          const lineSum = qty * quoteObj.pricePerUnit;
          lpoGroups[vendorObj.id].sum += lineSum;
          estimatedGrandTotal += lineSum;
        });

        customProcurementItems.filter(ci => ci.selected).forEach(ci => {
          const vendorObj = vendors.find(v => v.id === ci.vendorId) || vendors[0];
          const qty = Number(ci.qty) || 0;
          if (!vendorObj || qty <= 0) return;
          if (!lpoGroups[vendorObj.id]) {
            lpoGroups[vendorObj.id] = { vendor: vendorObj, lines: [], sum: 0 };
          }
          lpoGroups[vendorObj.id].lines.push({
            id: ci.id,
            name: `${ci.name} (Manual)`,
            unit: ci.unit || 'Units',
            qty,
            price: ci.unitCost || 0
          });
          const lineSum = qty * (ci.unitCost || 0);
          lpoGroups[vendorObj.id].sum += lineSum;
          estimatedGrandTotal += lineSum;
        });

        const lpoGroupList = Object.values(lpoGroups);
        const activeVendorQuotes = activeProfileVendor
          ? vendorQuotes.filter(q => q.vendorId === activeProfileVendor.id)
          : [];
        const filteredActiveVendorQuotes = activeVendorQuotes.filter(q => {
          const invItem = inventory.find(i => i.id === q.itemId);
          if (!invItem) return false;
          const s = vendorPriceSearch.trim().toLowerCase();
          return !s || invItem.name.toLowerCase().includes(s) || invItem.code.toLowerCase().includes(s);
        });
        const unpricedInventoryForVendor = activeProfileVendor
          ? inventory.filter(i => !activeVendorQuotes.some(q => q.itemId === i.id))
          : [];

        return (
          <div className="space-y-3">
            {/* Top Header Bar */}
            <div className="no-print bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#7c5cf0] dark:text-[#a894ff] font-mono">
                  Stores · Procurement Assistant
                </div>
                <h3 className="font-headline font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-lg leading-tight flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-[#7c5cf0]" />
                  Procurement assistant
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262]">
                  <button
                    type="button"
                    onClick={() => setProcurementSubTab('compare')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      procurementSubTab === 'compare'
                        ? 'bg-[#7c5cf0] text-white shadow-2xs'
                        : 'text-[#686f94] dark:text-[#9ea5cc] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                    }`}
                  >
                    Compare &amp; LPO
                  </button>
                  <button
                    type="button"
                    onClick={() => setProcurementSubTab('vendors')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      procurementSubTab === 'vendors'
                        ? 'bg-[#7c5cf0] text-white shadow-2xs'
                        : 'text-[#686f94] dark:text-[#9ea5cc] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                    }`}
                  >
                    Vendors ({vendors.length})
                  </button>
                </div>

                <Button type="button" variant="outline" size="sm" onClick={() => onSetActiveTab('lpos')}>
                  <FileSpreadsheet className="w-3.5 h-3.5 mr-1 text-[#7c5cf0]" />
                  LPO History ({lpos.length})
                </Button>
              </div>
            </div>

            {procurementMsg && (
              <div className="no-print p-3 rounded-[14px] bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-medium flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{procurementMsg}</span>
                </div>
                <button type="button" onClick={() => setProcurementMsg('')} className="cursor-pointer opacity-70 hover:opacity-100">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* SUB-TAB 1: COMPARE VENDORS & ITEMS + LIVE LPO PREVIEW */}
            {procurementSubTab === 'compare' && (
              <div className="space-y-3">
                <div className="no-print bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs px-4 py-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[#1a1d33] dark:text-[#e8eaf6] uppercase tracking-wider font-headline">
                        Select vendors to compare
                      </div>
                      <p className="text-[11px] text-[#686f94] dark:text-[#9ea5cc]">
                        Toggle which suppliers participate in the cheapest-price comparison below ({comparedVendorIds.length} of {vendors.length} selected).
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setComparedVendorIds(vendors.map(v => v.id));
                          setLastGeneratedLpos([]);
                        }}
                      >
                        Select All
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setComparedVendorIds([]);
                          setLastGeneratedLpos([]);
                        }}
                      >
                        Clear
                      </Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => setProcurementSubTab('vendors')}>
                        <Edit3 className="w-3 h-3 mr-1" />
                        Edit Vendor Prices
                      </Button>
                    </div>
                  </div>

                  {vendors.length === 0 ? (
                    <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2 flex items-center justify-between">
                      <span>No vendors registered yet. Create vendor profiles and enter their inventory prices first.</span>
                      <Button type="button" size="sm" variant="primary" onClick={() => setProcurementSubTab('vendors')}>
                        + Add Vendor
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {vendors.map(v => {
                        const isChecked = comparedVendorIds.includes(v.id);
                        const quoteCount = vendorQuotes.filter(q => q.vendorId === v.id && q.pricePerUnit > 0).length;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => toggleComparedVendor(v.id)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                              isChecked
                                ? 'bg-[#7c5cf0]/10 text-[#1a1d33] dark:text-[#e8eaf6] border-[#7c5cf0] shadow-2xs'
                                : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#686f94] dark:text-[#9ea5cc] border-[#d9dcee] dark:border-[#2c3262] hover:border-[#7c5cf0]/50'
                            }`}
                          >
                            <span className={`w-3.5 h-3.5 rounded flex items-center justify-center border text-[10px] ${
                              isChecked
                                ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white'
                                : 'border-[#d9dcee] dark:border-[#2c3262] bg-white dark:bg-[#151a33]'
                            }`}>
                              {isChecked && <Check className="w-2.5 h-2.5" />}
                            </span>
                            <span>{v.name}</span>
                            <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-white/90 dark:bg-[#151a33] text-[#686f94] dark:text-[#9ea5cc] border border-[#d9dcee]/70 dark:border-[#2c3262]">
                              {quoteCount} priced
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start">
                  {/* LEFT: Select Items to Compare */}
                  <div className="xl:col-span-7 no-print bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs p-3.5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="font-headline font-bold text-sm text-[#1a1d33] dark:text-[#e8eaf6]">
                          Select items to compare
                        </h4>
                        <p className="text-[11px] text-[#686f94] dark:text-[#9ea5cc]">
                          Tick items to order. Each item automatically matches the cheapest price among selected vendors.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleAutoSelectCheapest}
                          title="Match all items to cheapest quote among compared vendors"
                        >
                          <Sparkles className="w-3.5 h-3.5 mr-1 text-[#7c5cf0]" />
                          Match cheapest
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setCustomProcForm({
                              name: '',
                              code: '',
                              category: 'Antibiotic',
                              unit: 'Tablets',
                              qty: 100,
                              unitCost: 10,
                              vendorId: vendors[0]?.id || ''
                            });
                            setIsAddCustomProcModalOpen(true);
                          }}
                        >
                          <Plus className="w-3.5 h-3.5 mr-1 text-[#7c5cf0]" />
                          Manual item
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex rounded-xl border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] p-0.5 text-[11px] font-semibold">
                        <button
                          type="button"
                          onClick={() => setProcurementItemScope('low_stock')}
                          className={`px-2.5 py-1 rounded-lg cursor-pointer transition-all tabular-nums ${
                            procurementItemScope === 'low_stock'
                              ? 'bg-[#7c5cf0] text-white shadow-2xs'
                              : 'text-[#686f94] dark:text-[#9ea5cc]'
                          }`}
                        >
                          Low stock ({lowStockItemsCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => setProcurementItemScope('all')}
                          className={`px-2.5 py-1 rounded-lg cursor-pointer transition-all tabular-nums ${
                            procurementItemScope === 'all'
                              ? 'bg-[#7c5cf0] text-white shadow-2xs'
                              : 'text-[#686f94] dark:text-[#9ea5cc]'
                          }`}
                        >
                          All items ({inventory.length})
                        </button>
                      </div>

                      <div className="relative flex-1 min-w-[180px]">
                        <Search className="w-3.5 h-3.5 text-[#686f94] dark:text-[#9ea5cc] absolute left-2.5 top-2.5" />
                        <Input
                          type="text"
                          placeholder="Search item name or code..."
                          value={procurementSearchQuery}
                          onChange={(e) => setProcurementSearchQuery(e.target.value)}
                          className="pl-8"
                        />
                      </div>

                      <Select
                        value={procurementCategoryFilter}
                        onChange={(e) => setProcurementCategoryFilter(e.target.value)}
                        className="w-auto min-w-[140px]"
                      >
                        <option value="all">All Categories</option>
                        <option value="Antibiotic">Antibiotic</option>
                        <option value="Analgesic">Analgesic</option>
                        <option value="Antimalarial">Antimalarial</option>
                        <option value="Antiretroviral">Antiretroviral</option>
                        <option value="TB medicines">TB medicines</option>
                        <option value="Antihypertensive">Antihypertensive</option>
                        <option value="Antidiabetic">Antidiabetic</option>
                        <option value="Vitamins and supplements">Vitamins &amp; Supplements</option>
                        <option value="Supplies">Supplies</option>
                        <option value="Other">Other</option>
                      </Select>
                    </div>

                    <div className="overflow-x-auto border border-[#d9dcee] dark:border-[#2c3262] rounded-xl max-h-[520px] overflow-y-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="sticky top-0 z-10 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] text-[10px] font-bold uppercase tracking-wider text-[#686f94] dark:text-[#9ea5cc]">
                          <tr>
                            <th className="py-2.5 px-2.5 w-8 text-center">
                              <input
                                type="checkbox"
                                title="Toggle all visible items"
                                checked={visibleCatalogItems.length > 0 && visibleCatalogItems.every(i => procurementSelections[i.id]?.selected)}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setLastGeneratedLpos([]);
                                  setProcurementSelections(prev => {
                                    const next = { ...prev };
                                    visibleCatalogItems.forEach(item => {
                                      next[item.id] = {
                                        vendorId: next[item.id]?.vendorId || getCheapestQuoteForItem(item.id, true)?.quote.vendorId || '',
                                        qty: next[item.id]?.qty || Math.max(1, (item.minThreshold * 2) - (item.bulkStock + item.dispensaryStock), 50),
                                        selected: checked
                                      };
                                    });
                                    return next;
                                  });
                                }}
                                className="w-3.5 h-3.5 rounded accent-[#7c5cf0] cursor-pointer"
                              />
                            </th>
                            <th className="py-2.5 px-2">Item</th>
                            <th className="py-2.5 px-2 whitespace-nowrap">Stock / reorder</th>
                            <th className="py-2.5 px-2 w-24">Order qty</th>
                            <th className="py-2.5 px-2 min-w-[200px]">Cheapest vendor (compared)</th>
                            <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Line total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#d9dcee]/70 dark:divide-[#2c3262]/80">
                          {customProcurementItems.map((cItem) => {
                            const lineTotal = (cItem.unitCost || 0) * (cItem.qty || 0);
                            return (
                              <tr key={cItem.id} className={cItem.selected ? 'bg-amber-50/40 dark:bg-amber-950/30' : ''}>
                                <td className="py-2 px-2.5 text-center">
                                  <input
                                    type="checkbox"
                                    checked={cItem.selected}
                                    onChange={(e) => {
                                      const isChecked = e.target.checked;
                                      setLastGeneratedLpos([]);
                                      setCustomProcurementItems(prev => prev.map(ci => ci.id === cItem.id ? { ...ci, selected: isChecked } : ci));
                                    }}
                                    className="w-3.5 h-3.5 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                                  />
                                </td>
                                <td className="py-2 px-2">
                                  <div className="font-semibold text-slate-900 dark:text-slate-100">{cItem.name}</div>
                                  <div className="text-[10px] text-amber-700 dark:text-amber-300 font-mono">Manual · {cItem.unit}</div>
                                </td>
                                <td className="py-2 px-2 text-slate-400 font-mono text-[11px]">Custom</td>
                                <td className="py-2 px-2">
                                  {cItem.selected ? (
                                    <Input
                                      type="number"
                                      min={1}
                                      value={cItem.qty || ''}
                                      onChange={(e) => {
                                        const val = parseInt(e.target.value, 10) || 0;
                                        setLastGeneratedLpos([]);
                                        setCustomProcurementItems(prev => prev.map(ci => ci.id === cItem.id ? { ...ci, qty: val } : ci));
                                      }}
                                      className="w-20 h-7 text-center font-mono"
                                    />
                                  ) : (
                                    <span className="text-slate-400">–</span>
                                  )}
                                </td>
                                <td className="py-2 px-2">
                                  <div className="flex items-center gap-1">
                                    <Select
                                      value={cItem.vendorId}
                                      onChange={(e) => {
                                        const vId = e.target.value;
                                        setCustomProcurementItems(prev => prev.map(ci => ci.id === cItem.id ? { ...ci, vendorId: vId } : ci));
                                      }}
                                      className="h-7 text-[11px]"
                                    >
                                      {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                                    </Select>
                                    <button
                                      type="button"
                                      onClick={() => setCustomProcurementItems(prev => prev.filter(ci => ci.id !== cItem.id))}
                                      className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 rounded cursor-pointer"
                                      title="Remove"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                                <td className="py-2 px-2.5 text-right font-mono font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                  {cItem.selected ? `${currency} ${lineTotal.toLocaleString('en-US')}` : '–'}
                                </td>
                              </tr>
                            );
                          })}

                          {visibleCatalogItems.map(item => {
                            const totalStock = item.bulkStock + item.dispensaryStock;
                            const isLow = item.dispensaryStock <= item.minThreshold || item.bulkStock <= (item.minThreshold * 3);
                            const openLpoNumbers = openLpoByItemMap[item.id] || [];
                            const sel = procurementSelections[item.id] || { vendorId: '', qty: 50, selected: false };
                            const comparedQuotes = getQuotesForItem(item.id, true);
                            const cheapest = getCheapestQuoteForItem(item.id, true);
                            const activeQuote = comparedQuotes.find(q => q.vendorId === sel.vendorId) || cheapest?.quote;
                            const orderedQuotes = cheapest?.sortedQuotes?.length
                              ? cheapest.sortedQuotes
                              : [...comparedQuotes].sort((a, b) => a.pricePerUnit - b.pricePerUnit);
                            const lineTotal = activeQuote && sel.selected ? (Number(sel.qty) || 0) * activeQuote.pricePerUnit : 0;

                            return (
                              <tr
                                key={item.id}
                                className={sel.selected ? 'bg-[#7c5cf0]/8 dark:bg-[#7c5cf0]/15' : 'hover:bg-[#f4f5fb]/80 dark:hover:bg-[#0b0e1f]/60'}
                              >
                                <td className="py-2 px-2.5 text-center">
                                  <input
                                    type="checkbox"
                                    aria-label={`Select ${item.name}`}
                                    checked={sel.selected}
                                    onChange={(e) => {
                                      const checked = e.target.checked;
                                      setLastGeneratedLpos([]);
                                      setProcurementSelections(prev => ({
                                        ...prev,
                                        [item.id]: {
                                          ...sel,
                                          vendorId: sel.vendorId || cheapest?.quote.vendorId || '',
                                          selected: checked
                                        }
                                      }));
                                    }}
                                    className="w-3.5 h-3.5 rounded accent-[#7c5cf0] cursor-pointer"
                                  />
                                </td>
                                <td className="py-2 px-2">
                                  <div className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6] flex flex-wrap items-center gap-1">
                                    <span>{item.name}</span>
                                    {isLow && (
                                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 uppercase">
                                        Low
                                      </span>
                                    )}
                                    {openLpoNumbers.length > 0 && (
                                      <span
                                        className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#7c5cf0]/15 text-[#7c5cf0] dark:text-[#a894ff] font-mono"
                                        title={`Already included on open LPO(s): ${openLpoNumbers.join(', ')}`}
                                      >
                                        Ordered · {openLpoNumbers[openLpoNumbers.length - 1]}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-[#686f94] dark:text-[#9ea5cc] font-mono">
                                    {item.code} · {item.unit}
                                  </div>
                                </td>
                                <td className={`py-2 px-2 font-mono tabular-nums whitespace-nowrap ${isLow ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-[#686f94] dark:text-[#9ea5cc]'}`}>
                                  {totalStock} / {item.minThreshold}
                                </td>
                                <td className="py-2 px-2">
                                  {sel.selected ? (
                                    <Input
                                      type="number"
                                      min={1}
                                      value={sel.qty || ''}
                                      onChange={(e) => {
                                        const val = parseInt(e.target.value, 10) || 0;
                                        setLastGeneratedLpos([]);
                                        setProcurementSelections(prev => ({
                                          ...prev,
                                          [item.id]: { ...sel, qty: val }
                                        }));
                                      }}
                                      className="w-20 h-7 text-center font-mono tabular-nums"
                                    />
                                  ) : (
                                    <span className="text-[#858bb0]">–</span>
                                  )}
                                </td>
                                <td className="py-2 px-2">
                                  {comparedQuotes.length === 0 ? (
                                    <div className="flex items-center gap-2 text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
                                      <span>No vendor price</span>
                                      <button
                                        type="button"
                                        onClick={() => setQuoteEditModal({
                                          isOpen: true,
                                          itemId: item.id,
                                          itemName: item.name,
                                          vendorId: comparedVendorIds[0] || vendors[0]?.id || '',
                                          price: item.costPrice || 0
                                        })}
                                        className="underline text-[#7c5cf0] dark:text-[#a894ff] cursor-pointer"
                                      >
                                        + Price
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="space-y-1">
                                      <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 font-mono tabular-nums flex flex-wrap items-center gap-1.5">
                                        <span>
                                          {cheapest?.vendor?.name} · {currency} {cheapest?.quote.pricePerUnit.toLocaleString('en-US')}
                                        </span>
                                        {cheapest?.isTied && (
                                          <span
                                            className="px-1 py-0.5 rounded text-[9px] bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-semibold"
                                            title="Multiple vendors quoted the same lowest price; assigned to vendor with most winning items overall."
                                          >
                                            Tie ({cheapest.tiedVendorIds.length}) · Most Wins
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex flex-wrap gap-1">
                                        {orderedQuotes.map(q => {
                                          const v = vendors.find(vend => vend.id === q.vendorId);
                                          const isPicked = (sel.vendorId || cheapest?.quote.vendorId) === q.vendorId;
                                          const isBest = cheapest?.quote.vendorId === q.vendorId;
                                          return (
                                            <button
                                              key={`${item.id}-${q.vendorId}`}
                                              type="button"
                                              onClick={() => {
                                                setLastGeneratedLpos([]);
                                                setProcurementSelections(prev => ({
                                                  ...prev,
                                                  [item.id]: {
                                                    ...sel,
                                                    vendorId: q.vendorId,
                                                    selected: true,
                                                    manualOverride: q.vendorId !== cheapest?.quote.vendorId
                                                  }
                                                }));
                                              }}
                                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums border cursor-pointer transition-all ${
                                                isPicked
                                                  ? 'bg-[#7c5cf0] text-white border-[#7c5cf0] font-bold'
                                                  : isBest
                                                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                                                    : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#686f94] dark:text-[#9ea5cc] border-[#d9dcee] dark:border-[#2c3262]'
                                              }`}
                                              title={`Select ${v?.name} at ${currency} ${q.pricePerUnit.toLocaleString('en-US')}`}
                                            >
                                              {v?.name.split(' ')[0]}: {q.pricePerUnit.toLocaleString('en-US')}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}
                                </td>
                                <td className="py-2 px-2.5 text-right font-mono font-bold tabular-nums text-[#1a1d33] dark:text-[#e8eaf6] whitespace-nowrap">
                                  {sel.selected && activeQuote ? `${currency} ${lineTotal.toLocaleString('en-US')}` : '–'}
                                </td>
                              </tr>
                            );
                          })}

                          {visibleCatalogItems.length === 0 && customProcurementItems.length === 0 && (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-[#686f94] dark:text-[#9ea5cc]">
                                No inventory items match your filter. Switch to <strong>All items</strong> or adjust your search.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="text-xs text-[#686f94] dark:text-[#9ea5cc] flex items-center justify-between pt-1">
                      <span>
                        Estimated internal total (hidden from vendor LPOs):{' '}
                        <strong className="font-mono tabular-nums text-[#1a1d33] dark:text-[#e8eaf6]">
                          {currency} {estimatedGrandTotal.toLocaleString('en-US')}
                        </strong>
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-[#686f94] dark:text-[#9ea5cc]">
                        {lpoGroupList.reduce((acc, g) => acc + g.lines.length, 0)} line(s) → {lpoGroupList.length} vendor LPO(s)
                      </span>
                    </div>
                  </div>

                  {/* RIGHT: Separate Per-Vendor Purchase Orders (LPOs) */}
                  {(() => {
                    const showingGeneratedBatch = lpoGroupList.length === 0 && lastGeneratedLpos.length > 0;
                    const activeVendorDocs = showingGeneratedBatch
                      ? lastGeneratedLpos.map(lpo => ({
                          vendorId: lpo.vendorId,
                          lpoNumber: lpo.lpoNumber,
                          vendorName: lpo.vendorName,
                          contactLine: [lpo.vendorPhone, lpo.vendorEmail].filter(Boolean).join(' · ') || lpo.vendorAddress,
                          statusLabel: 'Issued · Saved',
                          lines: lpo.items.map(it => ({
                            id: it.itemId,
                            name: it.itemName,
                            code: it.itemCode,
                            unit: it.unit,
                            qty: it.requestedQty
                          })),
                          sourceLpo: lpo
                        }))
                      : lpoGroupList.map((group, idx) => ({
                          vendorId: group.vendor.id,
                          lpoNumber: `Draft LPO #${idx + 1}`,
                          vendorName: group.vendor.name,
                          contactLine: [group.vendor.phone, group.vendor.email].filter(Boolean).join(' · ') || group.vendor.address,
                          statusLabel: 'Draft Preview',
                          lines: group.lines.map(l => ({
                            id: l.id,
                            name: l.name,
                            code: '',
                            unit: l.unit,
                            qty: l.qty
                          })),
                          sourceLpo: null as LocalPurchaseOrder | null
                        }));

                    return (
                      <div className="xl:col-span-5 bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs p-4 space-y-3">
                        <div className="no-print space-y-2 border-b border-[#d9dcee] dark:border-[#2c3262] pb-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="font-headline font-bold text-sm text-[#1a1d33] dark:text-[#e8eaf6]">
                                {showingGeneratedBatch
                                  ? `Generated LPOs (${activeVendorDocs.length})`
                                  : `Per-Vendor LPOs (${activeVendorDocs.length})`}
                              </h4>
                              <p className="text-[11px] text-[#686f94] dark:text-[#9ea5cc]">
                                {showingGeneratedBatch
                                  ? 'Each winning vendor has its own separate LPO (quantities only — prices omitted).'
                                  : 'Each winning vendor receives a separate LPO listing only their cheapest items (prices omitted).'}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {!showingGeneratedBatch && (
                              <Button
                                type="button"
                                size="sm"
                                disabled={lpoGroupList.length === 0}
                                onClick={handleGenerateLPOs}
                                className="bg-[#7c5cf0] hover:bg-[#6a48e5] text-white"
                              >
                                <FileSpreadsheet className="w-3.5 h-3.5 mr-1" />
                                Generate {lpoGroupList.length > 0 ? `${lpoGroupList.length} LPO${lpoGroupList.length > 1 ? 's' : ''}` : 'LPOs'}
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={activeVendorDocs.length === 0}
                              onClick={() => triggerVendorLpoPrint(null)}
                            >
                              <Printer className="w-3.5 h-3.5 mr-1" />
                              Print All ({activeVendorDocs.length} {activeVendorDocs.length === 1 ? 'page' : 'pages'})
                            </Button>
                            {(showingGeneratedBatch || lastGeneratedLpos.length > 0) && (
                              <Button type="button" size="sm" variant="ghost" onClick={() => onSetActiveTab('lpos')}>
                                LPO History →
                              </Button>
                            )}
                          </div>
                        </div>

                        {missingQuoteCount > 0 && (
                          <div className="no-print text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-2.5 py-1.5">
                            {missingQuoteCount} selected item(s) have no price quote from the compared vendors and are excluded.
                          </div>
                        )}

                        {activeVendorDocs.length === 0 ? (
                          <p className="text-xs text-[#686f94] dark:text-[#9ea5cc] py-8 text-center">
                            Select items on the left to split them into separate vendor LPOs by lowest quoted price.
                          </p>
                        ) : (
                          <div className="print-container space-y-3 max-h-[600px] print:max-h-none overflow-y-auto print:overflow-visible pr-0.5 print:pr-0">
                            {activeVendorDocs.map((doc) => {
                              const isHiddenInSinglePrint = Boolean(printingLpoVendorId && printingLpoVendorId !== doc.vendorId);
                              const cardPrintClass = isHiddenInSinglePrint
                                ? 'no-print'
                                : printingLpoVendorId
                                  ? ''
                                  : 'print-page-break';

                              return (
                                <div
                                  key={doc.vendorId}
                                  className={`${cardPrintClass} rounded-xl border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb]/75 dark:bg-[#0b0e1f]/65 print:bg-white print:border-slate-300 p-3.5 space-y-2.5`}
                                >
                                  {clinicSettings?.logoUrl && (
                                    <div className="bg-white rounded-md p-1.5 border border-[#d9dcee] flex items-center justify-center">
                                      <img src={clinicSettings.logoUrl} alt={clinicSettings.clinicName || 'Clinic LPO Header'} className="max-h-12 object-contain" />
                                    </div>
                                  )}

                                  <div className="flex items-start justify-between gap-2 border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                                    <div>
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#7c5cf0] dark:text-[#a894ff]">
                                          {doc.lpoNumber}
                                        </span>
                                        <span className={`no-print px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                          doc.sourceLpo
                                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                            : 'bg-white dark:bg-[#151a33] text-[#686f94] dark:text-[#9ea5cc] border border-[#d9dcee] dark:border-[#2c3262]'
                                        }`}>
                                          {doc.statusLabel}
                                        </span>
                                      </div>
                                      <h5 className="font-headline font-bold text-xs text-[#1a1d33] dark:text-[#e8eaf6] mt-0.5">
                                        To: {doc.vendorName}
                                      </h5>
                                      {doc.contactLine && (
                                        <p className="text-[10px] text-[#686f94] dark:text-[#9ea5cc] font-mono">
                                          {doc.contactLine}
                                        </p>
                                      )}
                                    </div>

                                    <div className="text-right shrink-0">
                                      {clinicSettings?.clinicName && (
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                                          {clinicSettings.clinicName}
                                        </div>
                                      )}
                                      <div className="text-[10px] font-mono text-slate-400">
                                        {doc.lines.length} {doc.lines.length === 1 ? 'item' : 'items'}
                                      </div>
                                      <div className="no-print flex items-center justify-end gap-1 mt-1">
                                        <Button
                                          type="button"
                                          size="sm"
                                          variant="outline"
                                          onClick={() => triggerVendorLpoPrint(doc.vendorId)}
                                          className="h-6 px-2 text-[10px]"
                                        >
                                          <Printer className="w-3 h-3 mr-1" />
                                          Print
                                        </Button>
                                        {doc.sourceLpo && (
                                          <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => setSelectedLpoForModal(doc.sourceLpo)}
                                            className="h-6 px-2 text-[10px]"
                                          >
                                            Official View
                                          </Button>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="space-y-1">
                                    <div className="grid grid-cols-4 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200/80 dark:border-slate-700 pb-1">
                                      <span className="col-span-3">Item / Unit</span>
                                      <span className="text-right">Order Qty</span>
                                    </div>
                                    {doc.lines.map(line => (
                                      <div key={line.id} className="grid grid-cols-4 gap-2 text-xs py-0.5">
                                        <span className="col-span-3 text-slate-800 dark:text-slate-200">
                                          {line.name}{' '}
                                          <span className="text-slate-400 font-mono text-[10px]">({line.unit})</span>
                                        </span>
                                        <span className="text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                                          {line.qty}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

            {/* SUB-TAB 2: VENDOR PROFILES & INVENTORY PRICES */}
            {procurementSubTab === 'vendors' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                <div className="lg:col-span-4 bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-headline font-bold text-sm text-[#1a1d33] dark:text-[#e8eaf6]">
                      Vendors
                    </h4>
                    <span className="text-[11px] font-mono tabular-nums text-[#686f94] dark:text-[#9ea5cc]">{vendors.length} total</span>
                  </div>

                  <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
                    {vendors.map(v => {
                      const pricedCount = vendorQuotes.filter(q => q.vendorId === v.id && q.pricePerUnit > 0).length;
                      const isSelected = activeProfileVendor?.id === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedProfileVendorId(v.id)}
                          className={`w-full text-left px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#7c5cf0]/10 border-[#7c5cf0] text-[#1a1d33] dark:text-[#e8eaf6]'
                              : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#686f94] dark:text-[#9ea5cc] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                          }`}
                        >
                          <div className="font-bold text-xs truncate">{v.name}</div>
                          <div className="text-[11px] text-[#686f94] dark:text-[#9ea5cc] font-mono tabular-nums">
                            {pricedCount} items priced
                          </div>
                        </button>
                      );
                    })}
                    {vendors.length === 0 && (
                      <p className="text-xs text-[#686f94] dark:text-[#9ea5cc] py-4 text-center">No vendors added yet.</p>
                    )}
                  </div>

                  <Button type="button" variant="outline" onClick={() => setIsAddVendorModalOpen(true)} className="w-full">
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Add vendor
                  </Button>
                </div>

                <div className="lg:col-span-8 bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs p-4 space-y-4">
                  {vendorProfileMsg && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 shrink-0" />
                      <span>{vendorProfileMsg}</span>
                    </div>
                  )}

                  {!activeProfileVendor ? (
                    <p className="text-xs text-[#686f94] dark:text-[#9ea5cc] py-8 text-center">
                      Click <strong>Add vendor</strong> on the left to create your first vendor profile and price catalog.
                    </p>
                  ) : (
                    <>
                      <form onSubmit={handleSaveActiveVendorProfile} className="space-y-2.5 border-b border-[#d9dcee] dark:border-[#2c3262] pb-4">
                        <div className="flex items-center justify-between">
                          <h4 className="font-headline font-bold text-sm text-[#1a1d33] dark:text-[#e8eaf6]">
                            Vendor profile
                          </h4>
                          <Button type="submit" size="sm" className="bg-[#7c5cf0] hover:bg-[#6a48e5] text-white">
                            <Check className="w-3.5 h-3.5 mr-1" />
                            Save profile
                          </Button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold text-[#686f94] dark:text-[#9ea5cc] mb-0.5">
                              Vendor name
                            </label>
                            <Input
                              type="text"
                              required
                              value={vendorProfileDraft.name}
                              onChange={(e) => setVendorProfileDraft(prev => ({ ...prev, name: e.target.value }))}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-[#686f94] dark:text-[#9ea5cc] mb-0.5">
                              Contact person
                            </label>
                            <Input
                              type="text"
                              value={vendorProfileDraft.contactPerson}
                              onChange={(e) => setVendorProfileDraft(prev => ({ ...prev, contactPerson: e.target.value }))}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-[#686f94] dark:text-[#9ea5cc] mb-0.5">
                              Phone
                            </label>
                            <Input
                              type="text"
                              value={vendorProfileDraft.phone}
                              onChange={(e) => setVendorProfileDraft(prev => ({ ...prev, phone: e.target.value }))}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-[#686f94] dark:text-[#9ea5cc] mb-0.5">
                              Email
                            </label>
                            <Input
                              type="email"
                              value={vendorProfileDraft.email}
                              onChange={(e) => setVendorProfileDraft(prev => ({ ...prev, email: e.target.value }))}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-bold text-[#686f94] dark:text-[#9ea5cc] mb-0.5">
                              Address
                            </label>
                            <Input
                              type="text"
                              value={vendorProfileDraft.address}
                              onChange={(e) => setVendorProfileDraft(prev => ({ ...prev, address: e.target.value }))}
                            />
                          </div>
                        </div>
                      </form>

                      <div className="space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <h4 className="font-headline font-bold text-sm text-[#1a1d33] dark:text-[#e8eaf6]">
                              Available stock and prices ({currency})
                            </h4>
                            <p className="text-[11px] text-[#686f94] dark:text-[#9ea5cc]">
                              Edit a price any time. Changes update the cheapest-vendor match immediately.
                            </p>
                          </div>
                          <div className="relative w-full sm:w-56">
                            <Search className="w-3.5 h-3.5 text-[#686f94] dark:text-[#9ea5cc] absolute left-2.5 top-2.5" />
                            <Input
                              type="text"
                              placeholder="Filter priced items..."
                              value={vendorPriceSearch}
                              onChange={(e) => setVendorPriceSearch(e.target.value)}
                              className="pl-8"
                            />
                          </div>
                        </div>

                        <div className="divide-y divide-[#d9dcee]/70 dark:divide-[#2c3262] border border-[#d9dcee] dark:border-[#2c3262] rounded-xl max-h-[300px] overflow-y-auto">
                          {filteredActiveVendorQuotes.length === 0 ? (
                            <p className="text-xs text-[#686f94] dark:text-[#9ea5cc] py-5 text-center">
                              No inventory items priced for {activeProfileVendor.name} yet. Add an item below.
                            </p>
                          ) : (
                            filteredActiveVendorQuotes.map(quote => {
                              const invItem = inventory.find(i => i.id === quote.itemId);
                              if (!invItem) return null;
                              const cheapest = getCheapestQuoteForItem(invItem.id, false);
                              const isLowest = cheapest?.quote.vendorId === activeProfileVendor.id;

                              return (
                                <div key={`${quote.vendorId}-${quote.itemId}`} className="px-3 py-2 flex items-center justify-between gap-3 text-xs">
                                  <div className="min-w-0 flex-1">
                                    <div className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6] flex items-center gap-1.5 truncate">
                                      <span className="truncate">{invItem.name}</span>
                                      {isLowest && (
                                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 uppercase shrink-0">
                                          Cheapest
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-[#686f94] dark:text-[#9ea5cc] font-mono">
                                      {invItem.code} · {invItem.unit}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <Input
                                      type="number"
                                      min={0}
                                      step="any"
                                      aria-label={`Price for ${invItem.name}`}
                                      value={quote.pricePerUnit}
                                      onChange={(e) => {
                                        const val = parseFloat(e.target.value);
                                        if (!isNaN(val) && val >= 0 && onUpdateVendorQuote) {
                                          onUpdateVendorQuote({
                                            ...quote,
                                            pricePerUnit: val
                                          });
                                        }
                                      }}
                                      className="w-28 h-8 font-mono tabular-nums text-right"
                                    />
                                    <button
                                      type="button"
                                      title="Remove item from vendor price list"
                                      onClick={() => onRemoveVendorQuote && onRemoveVendorQuote(activeProfileVendor.id, invItem.id)}
                                      className="p-1.5 text-[#686f94] hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                          <div className="sm:col-span-6">
                            <Select
                              value={newQuoteItemId || unpricedInventoryForVendor[0]?.id || ''}
                              onChange={(e) => setNewQuoteItemId(e.target.value)}
                              disabled={unpricedInventoryForVendor.length === 0}
                            >
                              {unpricedInventoryForVendor.length === 0 ? (
                                <option value="">All inventory items already priced</option>
                              ) : (
                                unpricedInventoryForVendor.map(i => (
                                  <option key={i.id} value={i.id}>
                                    {i.name} ({i.unit})
                                  </option>
                                ))
                              )}
                            </Select>
                          </div>
                          <div className="sm:col-span-3">
                            <Input
                              type="number"
                              min={0}
                              step="any"
                              placeholder={`Price (${currency})`}
                              value={newQuotePrice}
                              onChange={(e) => setNewQuotePrice(e.target.value)}
                              disabled={unpricedInventoryForVendor.length === 0}
                              className="font-mono tabular-nums"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <Button
                              type="button"
                              onClick={handleAddQuoteToActiveVendor}
                              disabled={unpricedInventoryForVendor.length === 0 || !(parseFloat(newQuotePrice) > 0)}
                              className="w-full bg-[#7c5cf0] hover:bg-[#6a48e5] text-white"
                            >
                              <Plus className="w-3.5 h-3.5 mr-1" />
                              Add item
                            </Button>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* TAB: LOCAL PURCHASE ORDERS (LPOS) LIST */}
      {activeTab === 'lpos' && (() => {
        const filteredLpos = sortAlphabetically(
          lpos.filter(l => {
            const matchesQuery = l.lpoNumber.toLowerCase().includes(lpoSearchQuery.toLowerCase()) ||
              l.vendorName.toLowerCase().includes(lpoSearchQuery.toLowerCase());
            const matchesStatus = lpoStatusFilter === 'all' || l.status === lpoStatusFilter;
            return matchesQuery && matchesStatus;
          }),
          l => l.vendorName,
          lpoSortOrder
        );
        const totalItems = filteredLpos.length;
        const currentLpos = lpoPerPage >= 99999 ? filteredLpos : filteredLpos.slice((lpoPage - 1) * lpoPerPage, lpoPage * lpoPerPage);

        return (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-[#151a33] p-4 sm:p-5 rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xs">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#1a1d33] dark:text-[#e8eaf6] flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-[#7c5cf0]" />
                  Local Purchase Orders (LPOs) Register
                </h3>
                <p className="text-xs text-[#686f94] dark:text-[#9ea5cc]">
                  Track, issue, print, and receive official purchase orders for suppliers.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-[#686f94] dark:text-[#9ea5cc] absolute left-3 top-2" />
                  <input
                    type="text"
                    placeholder="Search LPO # or Vendor..."
                    value={lpoSearchQuery}
                    onChange={(e) => {
                      setLpoSearchQuery(e.target.value);
                      setLpoPage(1);
                    }}
                    className="w-full pl-9 pr-3 py-1.5 text-xs border border-[#d9dcee] dark:border-[#2c3262] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] placeholder:text-[#686f94] dark:placeholder:text-[#9ea5cc] font-medium"
                  />
                </div>

                <select
                  value={lpoStatusFilter}
                  onChange={(e) => {
                    setLpoStatusFilter(e.target.value as any);
                    setLpoPage(1);
                  }}
                  className="text-xs border border-[#d9dcee] dark:border-[#2c3262] rounded-xl px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] font-semibold text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                >
                  <option value="all">All Statuses</option>
                  <option value="issued">Issued / Pending Delivery</option>
                  <option value="received">Received / Fulfilled</option>
                  <option value="cancelled">Cancelled</option>
                </select>

                <button
                  type="button"
                  onClick={() => onSetActiveTab('procurement')}
                  className="px-4 py-1.5 bg-[#7c5cf0] hover:bg-[#6a48e5] text-white text-xs font-bold rounded-xl transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  New LPO
                </button>
              </div>
            </div>

            <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xs overflow-hidden p-4 space-y-3">
              <div className="overflow-x-auto rounded-xl border border-[#d9dcee] dark:border-[#2c3262]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] text-[#686f94] dark:text-[#9ea5cc] font-bold uppercase tracking-wider text-[10px]">
                      <th className="py-3 px-4">LPO Reference</th>
                      <th className="py-3 px-4">Vendor / Supplier</th>
                      <th className="py-3 px-4">Order Date</th>
                      <th className="py-3 px-4 text-center">Line Items</th>
                      <th className="py-3 px-4 text-right">Total Amount</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d9dcee]/70 dark:divide-[#2c3262]/80 text-[#1a1d33] dark:text-[#e8eaf6]">
                    {currentLpos.map((lpo, idx) => (
                      <tr key={`lpo-row-${lpo.id}-${idx}`} className="hover:bg-[#f4f5fb]/80 dark:hover:bg-[#0b0e1f]/60 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-[#7c5cf0] dark:text-[#a894ff]">
                          {lpo.lpoNumber}
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">{lpo.vendorName}</div>
                          <div className="text-[10px] text-[#686f94] dark:text-[#9ea5cc] font-mono">{lpo.vendorPhone}</div>
                        </td>

                        <td className="py-3 px-4 text-[#686f94] dark:text-[#9ea5cc] font-mono tabular-nums text-[11px]">
                          {new Date(lpo.createdDate).toLocaleDateString('en-GB')}
                        </td>

                        <td className="py-3 px-4 text-center font-mono tabular-nums">
                          <span className="bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#d9dcee] dark:border-[#2c3262] font-bold px-2.5 py-0.5 rounded-full">
                            {lpo.items.length} items
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-[#1a1d33] dark:text-[#e8eaf6]">
                          {currency} {lpo.totalAmount.toLocaleString()}
                        </td>

                        <td className="py-3 px-4 text-center">
                          {lpo.status === 'received' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" />
                              Goods Received
                            </span>
                          ) : lpo.status === 'issued' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#7c5cf0]/15 text-[#7c5cf0] dark:text-[#a894ff]">
                              <Clock className="w-3 h-3" />
                              Issued
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#686f94] dark:text-[#9ea5cc]">
                              Cancelled
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedLpoForModal(lpo)}
                            className="px-3 py-1 bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:border-[#7c5cf0] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold rounded-lg text-xs cursor-pointer inline-flex items-center gap-1 transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            View / Print LPO
                          </button>

                          {lpo.status !== 'received' && lpo.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Mark LPO ${lpo.lpoNumber} as Goods Received? This will automatically restock bulk inventory counters!`)) {
                                  if (onUpdateLPOStatus) onUpdateLPOStatus(lpo.id, 'received');
                                }
                              }}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs cursor-pointer inline-flex items-center gap-1"
                            >
                              <PackageCheck className="w-3.5 h-3.5" />
                              Restock Goods
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}

                    {totalItems === 0 && (
                      <tr>
                        <td colSpan={7} className="text-center py-8 text-[#686f94] dark:text-[#9ea5cc]">
                          No purchase orders found matching your filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <ListPagination
                totalItems={totalItems}
                currentPage={lpoPage}
                onPageChange={setLpoPage}
                itemsPerPage={lpoPerPage}
                onItemsPerPageChange={setLpoPerPage}
                sortOrder={lpoSortOrder}
                onSortOrderChange={setLpoSortOrder}
                onPrint={() => window.print()}
                itemLabel="LPOs"
              />
            </div>
          </div>
        );
      })()}

      {/* TAB: VENDORS & SUPPLIER MANAGEMENT */}
      {activeTab === 'vendors' && (
        selectedVendorForCatalog ? (
          <div className="space-y-4">
            <div className="bg-white dark:bg-[#151a33] p-4 rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-3">
                <div className="flex items-center justify-start">
                  <button
                    type="button"
                    onClick={() => setSelectedVendorForCatalog(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7c5cf0] dark:text-[#a894ff] hover:underline transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Supplier Directory
                  </button>
                </div>

                <div className="text-center">
                  <h3 className="text-base sm:text-lg font-bold text-[#1a1d33] dark:text-[#e8eaf6] flex items-center justify-center gap-2">
                    <Truck className="w-5 h-5 text-[#7c5cf0] shrink-0" />
                    <span>{selectedVendorForCatalog.name}</span>
                  </h3>
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (onUpdateVendorQuote) {
                        let count = 0;
                        Object.entries(editingCatalogPrices).forEach(([itemId, rawPrice]) => {
                          const price = Number(rawPrice);
                          if (price > 0) {
                            onUpdateVendorQuote({
                              itemId,
                              vendorId: selectedVendorForCatalog.id,
                              pricePerUnit: price
                            });
                            count++;
                          }
                        });
                        toast.success(`Saved ${count} vendor price quote(s) for ${selectedVendorForCatalog.name}.`);
                      }
                    }}
                    className="px-4 py-1.5 bg-[#7c5cf0] hover:bg-[#6a48e5] text-white text-xs font-bold rounded-xl transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Save All Catalog Prices
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] p-5 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
                    Item Price Quotation Catalog
                  </h4>
                  <p className="text-xs text-[#686f94] dark:text-[#9ea5cc]">
                    Search and update specific item prices quoted by {selectedVendorForCatalog.name}
                  </p>
                </div>

                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-[#686f94] dark:text-[#9ea5cc] absolute left-3.5 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search medicine name or item code..."
                    value={vendorCatalogSearch}
                    onChange={(e) => {
                      setVendorCatalogSearch(e.target.value);
                      setVendorCatalogPage(1);
                    }}
                    className="w-full pl-10 pr-4 py-2 text-xs border border-[#d9dcee] dark:border-[#2c3262] rounded-xl bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>
              </div>

              {(() => {
                const filteredSorted = sortAlphabetically(
                  inventory.filter(item =>
                    item.name.toLowerCase().includes(vendorCatalogSearch.toLowerCase()) ||
                    item.code.toLowerCase().includes(vendorCatalogSearch.toLowerCase())
                  ),
                  item => item.name,
                  vendorCatalogSortOrder
                );
                const totalItems = filteredSorted.length;
                const currentItems = vendorCatalogPerPage >= 99999
                  ? filteredSorted
                  : filteredSorted.slice((vendorCatalogPage - 1) * vendorCatalogPerPage, vendorCatalogPage * vendorCatalogPerPage);

                return (
                  <div className="space-y-4">
                    <div className="overflow-x-auto rounded-xl border border-[#d9dcee] dark:border-[#2c3262]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] text-[#686f94] dark:text-[#9ea5cc] font-bold uppercase tracking-wider text-[10px]">
                            <th className="py-3 px-4">Item Name &amp; Code</th>
                            <th className="py-3 px-4">Category</th>
                            <th className="py-3 px-4 text-right">Base Hospital Cost</th>
                            <th className="py-3 px-4 min-w-[170px] text-center">Supplier Quoted Price ({currency})</th>
                            <th className="py-3 px-4 text-center">Market Status</th>
                            <th className="py-3 px-4 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#d9dcee]/70 dark:divide-[#2c3262]/80">
                          {currentItems.map((item, idx) => {
                            const currentVal = editingCatalogPrices[item.id] !== undefined ? editingCatalogPrices[item.id] : '';
                            const existingQuote = vendorQuotes.find(q => q.vendorId === selectedVendorForCatalog.id && q.itemId === item.id);
                            const cheapestObj = getCheapestQuoteForItem(item.id);
                            const isCheapest = cheapestObj?.quote.vendorId === selectedVendorForCatalog.id;

                            return (
                              <tr key={`vcat-page-${item.id}-${idx}`} className="hover:bg-[#f4f5fb]/80 dark:hover:bg-[#0b0e1f]/60 transition-colors">
                                <td className="py-3 px-4">
                                  <div className="font-bold text-[#1a1d33] dark:text-[#e8eaf6]">{item.name}</div>
                                  <div className="text-[10px] text-[#686f94] dark:text-[#9ea5cc] font-mono">Code: {item.code} • Unit: {item.unit}</div>
                                </td>

                                <td className="py-3 px-4 text-[#686f94] dark:text-[#9ea5cc] font-medium">
                                  {item.category}
                                </td>

                                <td className="py-3 px-4 text-right font-mono tabular-nums text-[#686f94] dark:text-[#9ea5cc] font-medium">
                                  {currency} {item.costPrice.toLocaleString()}
                                </td>

                                <td className="py-3 px-4 text-center">
                                  <div className="inline-flex items-center gap-1.5">
                                    <span className="font-mono text-[#686f94] dark:text-[#9ea5cc] font-bold">{currency}</span>
                                    <input
                                      type="number"
                                      step="0.01"
                                      min="0"
                                      placeholder={item.costPrice.toString()}
                                      value={currentVal}
                                      onChange={(e) => {
                                        const num = parseFloat(e.target.value);
                                        setEditingCatalogPrices(prev => ({
                                          ...prev,
                                          [item.id]: isNaN(num) ? 0 : num
                                        }));
                                      }}
                                      className="w-28 text-xs font-mono tabular-nums font-bold text-[#1a1d33] dark:text-[#e8eaf6] border border-[#7c5cf0]/40 rounded-lg px-2.5 py-1 text-center bg-[#7c5cf0]/5 focus:bg-white dark:focus:bg-[#0b0e1f] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                                    />
                                  </div>
                                </td>

                                <td className="py-3 px-4 text-center">
                                  {isCheapest ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                                      <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                      Lowest Market Price
                                    </span>
                                  ) : existingQuote ? (
                                    <span className="text-[11px] text-[#686f94] dark:text-[#9ea5cc] font-mono font-semibold">Quoted</span>
                                  ) : (
                                    <span className="text-[11px] text-amber-600 dark:text-amber-400 font-mono italic">Not Quoted Yet</span>
                                  )}
                                </td>

                                <td className="py-3 px-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const val = editingCatalogPrices[item.id];
                                      if (val !== undefined && val >= 0 && onUpdateVendorQuote) {
                                        onUpdateVendorQuote({
                                          itemId: item.id,
                                          vendorId: selectedVendorForCatalog.id,
                                          pricePerUnit: val
                                        });
                                      }
                                    }}
                                    className="px-3 py-1.5 bg-[#7c5cf0] hover:bg-[#6a48e5] text-white font-bold text-xs rounded-xl shadow-2xs transition-all cursor-pointer"
                                  >
                                    Save Quote
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                          {totalItems === 0 && (
                            <tr>
                              <td colSpan={6} className="text-center py-8 text-[#686f94] dark:text-[#9ea5cc]">
                                No catalog items found matching "{vendorCatalogSearch}".
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    <ListPagination
                      totalItems={totalItems}
                      currentPage={vendorCatalogPage}
                      onPageChange={setVendorCatalogPage}
                      itemsPerPage={vendorCatalogPerPage}
                      onItemsPerPageChange={setVendorCatalogPerPage}
                      sortOrder={vendorCatalogSortOrder}
                      onSortOrderChange={setVendorCatalogSortOrder}
                      onPrint={() => window.print()}
                      itemLabel="catalog items"
                    />
                  </div>
                );
              })()}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-[#151a33] p-4 sm:p-5 rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xs">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#1a1d33] dark:text-[#e8eaf6] flex items-center gap-2">
                  <Truck className="w-5 h-5 text-[#7c5cf0]" />
                  Supplier management
                </h3>
                <p className="text-xs text-[#686f94] dark:text-[#9ea5cc]">
                  Make sure you have updated supplier prices before starting price comparison
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsAddVendorModalOpen(true)}
                className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e5] text-white text-xs font-bold rounded-xl transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add New Vendor
              </button>
            </div>

            <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] p-4 sm:p-5 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-[#686f94] dark:text-[#9ea5cc] absolute left-3.5 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search suppliers by name, contact, phone, or email..."
                    value={vendorListSearch}
                    onChange={(e) => {
                      setVendorListSearch(e.target.value);
                      setVendorListPage(1);
                    }}
                    className="w-full pl-10 pr-4 py-2 text-xs border border-[#d9dcee] dark:border-[#2c3262] rounded-xl bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>
                <div className="text-xs text-[#686f94] dark:text-[#9ea5cc] font-mono tabular-nums">
                  Total Registered Suppliers: <strong className="text-[#1a1d33] dark:text-[#e8eaf6]">{vendors.length}</strong>
                </div>
              </div>

              {(() => {
                const filteredVendors = sortAlphabetically(
                  vendors.filter(v =>
                    v.name.toLowerCase().includes(vendorListSearch.toLowerCase()) ||
                    v.contactPerson.toLowerCase().includes(vendorListSearch.toLowerCase()) ||
                    v.phone.toLowerCase().includes(vendorListSearch.toLowerCase()) ||
                    v.email.toLowerCase().includes(vendorListSearch.toLowerCase()) ||
                    (v.paymentTerms && v.paymentTerms.toLowerCase().includes(vendorListSearch.toLowerCase()))
                  ),
                  v => v.name,
                  vendorListSortOrder
                );

                const totalVendors = filteredVendors.length;
                const currentVendors = vendorListPerPage >= 99999
                  ? filteredVendors
                  : filteredVendors.slice((vendorListPage - 1) * vendorListPerPage, vendorListPage * vendorListPerPage);

                return (
                  <div className="space-y-4">
                    <div className="overflow-x-auto rounded-xl border border-[#d9dcee] dark:border-[#2c3262]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] text-[#686f94] dark:text-[#9ea5cc] font-bold uppercase tracking-wider text-[10px]">
                            <th className="py-3 px-4">Supplier Name</th>
                            <th className="py-3 px-4">Contact Person</th>
                            <th className="py-3 px-4">Contact Info</th>
                            <th className="py-3 px-4">Payment Terms</th>
                            <th className="py-3 px-4 text-center">Catalog Quotes</th>
                            <th className="py-3 px-4 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#d9dcee]/70 dark:divide-[#2c3262]/80">
                          {currentVendors.map((vendor, idx) => {
                            const vendorItemQuotes = vendorQuotes.filter(q => q.vendorId === vendor.id);

                            return (
                              <tr key={`vend-row-${vendor.id}-${idx}`} className="hover:bg-[#f4f5fb]/80 dark:hover:bg-[#0b0e1f]/60 transition-colors">
                                <td className="py-3 px-4">
                                  <div className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-sm">{vendor.name}</div>
                                  <div className="text-[10px] text-[#686f94] dark:text-[#9ea5cc] font-mono">ID: {vendor.id}</div>
                                </td>

                                <td className="py-3 px-4 font-medium text-[#1a1d33] dark:text-[#e8eaf6]">
                                  <div className="flex items-center gap-1.5">
                                    <Users className="w-3.5 h-3.5 text-[#7c5cf0] shrink-0" />
                                    <span>{vendor.contactPerson}</span>
                                  </div>
                                </td>

                                <td className="py-3 px-4 text-[#686f94] dark:text-[#9ea5cc] space-y-0.5">
                                  <div className="flex items-center gap-1.5 text-[11px]">
                                    <Building2 className="w-3 h-3 text-[#686f94] shrink-0" />
                                    <span>{vendor.phone}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[10px] text-[#686f94] dark:text-[#9ea5cc]">
                                    <Receipt className="w-3 h-3 text-[#686f94] shrink-0" />
                                    <span className="truncate max-w-[160px]">{vendor.email}</span>
                                  </div>
                                </td>

                                <td className="py-3 px-4">
                                  <span className="text-[10px] text-[#7c5cf0] dark:text-[#a894ff] font-mono font-bold bg-[#7c5cf0]/10 px-2.5 py-1 rounded-md border border-[#7c5cf0]/25">
                                    {vendor.paymentTerms || 'Net 30 Days'}
                                  </span>
                                </td>

                                <td className="py-3 px-4 text-center">
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#d9dcee] dark:border-[#2c3262] font-mono tabular-nums">
                                    {vendorItemQuotes.length} items
                                  </span>
                                </td>

                                <td className="py-3 px-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedVendorForCatalog(vendor);
                                      const initialPrices: Record<string, number> = {};
                                      vendorQuotes.filter(q => q.vendorId === vendor.id).forEach(q => {
                                        initialPrices[q.itemId] = q.pricePerUnit;
                                      });
                                      setEditingCatalogPrices(initialPrices);
                                    }}
                                    className="px-3.5 py-1.5 bg-[#7c5cf0] hover:bg-[#6a48e5] text-white font-bold text-xs rounded-xl shadow-2xs transition-all flex items-center gap-1.5 ml-auto cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    View Vendor
                                  </button>
                                </td>
                              </tr>
                            );
                          })}

                          {totalVendors === 0 && (
                            <tr>
                              <td colSpan={6} className="text-center py-8 text-[#686f94] dark:text-[#9ea5cc]">
                                No suppliers found matching "{vendorListSearch}".
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    <ListPagination
                      totalItems={totalVendors}
                      currentPage={vendorListPage}
                      onPageChange={setVendorListPage}
                      itemsPerPage={vendorListPerPage}
                      onItemsPerPageChange={setVendorListPerPage}
                      sortOrder={vendorListSortOrder}
                      onSortOrderChange={setVendorListSortOrder}
                      onPrint={() => window.print()}
                      itemLabel="suppliers"
                    />
                  </div>
                );
              })()}
            </div>
          </div>
        )
      )}

      {/* PRINTABLE LPO DOCUMENT MODAL */}
      {selectedLpoForModal && (
        <div className="fixed inset-0 bg-[#0b0e1f]/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 print:p-0 print:bg-white">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] overflow-hidden print:max-h-none print:border-0 print:shadow-none">
            <div className="px-4 py-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] flex items-center justify-between shrink-0 print:hidden">
              <div className="flex items-center gap-2 text-xs font-mono font-bold">
                <FileSpreadsheet className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                <span>Purchase Order Document · {selectedLpoForModal.lpoNumber}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-semibold rounded-[8px] cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print LPO</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedLpoForModal(null)}
                  aria-label="Close LPO modal"
                  className="p-1.5 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white rounded-[8px] hover:bg-white dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="print-container p-6 space-y-4 text-gray-900 dark:text-slate-100 bg-white dark:bg-[#151a33] overflow-y-auto print:overflow-visible">
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                <div>
                  <h2 className="text-xl font-extrabold uppercase text-slate-900 dark:text-slate-100 tracking-tight">
                    {clinicSettings?.clinicName || 'OPD Community Hospital'}
                  </h2>
                  <p className="text-xs text-gray-600 dark:text-slate-300">Central Medical Stores &amp; Procurement Office</p>
                  {clinicSettings?.clinicAddress && (
                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{clinicSettings.clinicAddress}</p>
                  )}
                  {(clinicSettings?.clinicPhone || clinicSettings?.clinicEmail) && (
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      {[
                        clinicSettings?.clinicPhone ? `Tel: ${clinicSettings.clinicPhone}` : '',
                        clinicSettings?.clinicEmail ? `Email: ${clinicSettings.clinicEmail}` : ''
                      ].filter(Boolean).join(' | ')}
                    </p>
                  )}
                </div>

                <div className="text-right space-y-1">
                  <span className="inline-block px-3 py-1 bg-blue-900 text-white text-xs font-mono font-bold uppercase rounded">
                    LOCAL PURCHASE ORDER
                  </span>
                  <div className="text-lg font-mono font-extrabold text-blue-700 dark:text-blue-400">
                    {selectedLpoForModal.lpoNumber}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-slate-400 font-mono">
                    Date: {new Date(selectedLpoForModal.createdDate).toLocaleDateString('en-GB')}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-900/50 p-3.5 rounded-xl border border-gray-200 dark:border-slate-700 text-xs">
                <div>
                  <h4 className="font-bold text-gray-400 uppercase tracking-wider text-[10px] font-mono mb-1 dark:text-slate-500">
                    Supplier / Vendor
                  </h4>
                  <div className="font-bold text-sm text-gray-900 dark:text-slate-100">{selectedLpoForModal.vendorName}</div>
                  {selectedLpoForModal.vendorPhone && <div>Attn: {selectedLpoForModal.vendorPhone}</div>}
                  {selectedLpoForModal.vendorEmail && <div>Email: {selectedLpoForModal.vendorEmail}</div>}
                  {selectedLpoForModal.vendorAddress && <div>Address: {selectedLpoForModal.vendorAddress}</div>}
                </div>

                <div>
                  <h4 className="font-bold text-gray-400 uppercase tracking-wider text-[10px] font-mono mb-1 dark:text-slate-500">
                    Order Specifications
                  </h4>
                  <div>Payment Terms: <strong>{selectedLpoForModal.paymentTerms || 'Net 30 Days'}</strong></div>
                  <div>Expected Delivery: <strong>{new Date(selectedLpoForModal.expectedDeliveryDate || Date.now()).toLocaleDateString('en-GB')}</strong></div>
                  <div>Issued By: <strong>{displayStaffName(selectedLpoForModal.issuedBy)}</strong></div>
                  <div>Line Items: <strong>{selectedLpoForModal.items.length}</strong></div>
                </div>
              </div>

              <div className="border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-mono uppercase text-[10px] border-b border-slate-200 dark:border-slate-700">
                      <th className="py-2 px-3">#</th>
                      <th className="py-2 px-3">Code</th>
                      <th className="py-2 px-3">Item Description</th>
                      <th className="py-2 px-3 text-center">Unit</th>
                      <th className="py-2 px-3 text-right">Order Qty</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-slate-700 font-mono">
                    {selectedLpoForModal.items.map((it, idx) => (
                      <tr key={`lpo-print-item-${it.itemId}-${idx}`}>
                        <td className="py-2 px-3">{idx + 1}</td>
                        <td className="py-2 px-3 font-bold">{it.itemCode}</td>
                        <td className="py-2 px-3 font-sans font-semibold text-gray-900 dark:text-slate-100">{it.itemName}</td>
                        <td className="py-2 px-3 text-center text-gray-600 dark:text-slate-400">{it.unit}</td>
                        <td className="py-2 px-3 text-right font-bold text-gray-900 dark:text-slate-100">{it.requestedQty}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-4 text-xs text-gray-600 dark:text-slate-300 pt-2 border-t border-gray-200 dark:border-slate-700">
                <div className="bg-yellow-50/70 dark:bg-yellow-950/30 p-3 rounded-lg border border-yellow-200/80 dark:border-yellow-800/60 text-[11px]">
                  <strong>Terms &amp; Conditions:</strong> 1. Please supply items strictly according to the specs and quantities specified above. 2. Send delivery notes and invoices referencing LPO number <strong>{selectedLpoForModal.lpoNumber}</strong>.
                </div>

                <div className="grid grid-cols-2 gap-8 pt-6">
                  <div className="border-t border-gray-400 pt-1 text-center">
                    <p className="font-bold text-gray-900 dark:text-slate-100">Authorized signature</p>
                    <p className="text-[10px] text-gray-400 font-mono dark:text-slate-500">Authorized Signature &amp; Stamp</p>
                  </div>

                  <div className="border-t border-gray-400 pt-1 text-center">
                    <p className="font-bold text-gray-900 dark:text-slate-100">Approval signature</p>
                    <p className="text-[10px] text-gray-400 font-mono dark:text-slate-500">Approval Signature</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD VENDOR MODAL */}
      {isAddVendorModalOpen && (
        <div className="fixed inset-0 bg-[#0b0e1f]/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-2xl w-full shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] p-4 sm:p-5 space-y-3">
            <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]">
                  <Truck className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-[#1a1d33] dark:text-white text-base">
                  Register New Supplier / Vendor
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddVendorModalOpen(false)}
                className="p-1.5 text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white rounded-[8px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveVendor} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Supplier Company Name</label>
                  <input
                    type="text"
                    required
                    value={vendorForm.name}
                    onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
                    placeholder="e.g. AstraMed Distributors Ltd"
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={vendorForm.contactPerson}
                    onChange={(e) => setVendorForm({ ...vendorForm, contactPerson: e.target.value })}
                    placeholder="e.g. David Chiwaya"
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={vendorForm.phone}
                    onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                    placeholder="+265 999 123 456"
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Email Address</label>
                  <input
                    type="email"
                    value={vendorForm.email}
                    onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })}
                    placeholder="orders@astramed.mw"
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Physical Address</label>
                  <input
                    type="text"
                    value={vendorForm.address}
                    onChange={(e) => setVendorForm({ ...vendorForm, address: e.target.value })}
                    placeholder="Plot 14, Industrial Area, Lilongwe"
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Payment Terms</label>
                  <select
                    value={vendorForm.paymentTerms}
                    onChange={(e) => setVendorForm({ ...vendorForm, paymentTerms: e.target.value })}
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  >
                    <option value="Cash on Delivery">Cash on Delivery</option>
                    <option value="Net 14 Days">Net 14 Days</option>
                    <option value="Net 30 Days">Net 30 Days</option>
                    <option value="Net 60 Days">Net 60 Days</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">TPN / Tax ID</label>
                  <input
                    type="text"
                    value={vendorForm.taxNumber}
                    onChange={(e) => setVendorForm({ ...vendorForm, taxNumber: e.target.value })}
                    placeholder="TPN-9988123"
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] font-mono"
                  />
                </div>
              </div>

              <div className="pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddVendorModalOpen(false)}
                  className="px-3.5 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] rounded-[10px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-semibold rounded-[10px] cursor-pointer"
                >
                  Save Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT VENDOR PRICE QUOTE MODAL */}
      {quoteEditModal.isOpen && (
        <div className="fixed inset-0 bg-[#0b0e1f]/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-md w-full shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] p-4 sm:p-5 space-y-3">
            <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <h3 className="font-bold text-[#1a1d33] dark:text-white text-sm">
                Update Vendor Price Quote
              </h3>
              <button
                type="button"
                onClick={() => setQuoteEditModal({ ...quoteEditModal, isOpen: false })}
                className="p-1 text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white rounded-[8px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveQuote} className="space-y-3 text-xs">
              <div className="p-2.5 rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262]">
                <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] block">Item Name</span>
                <p className="font-bold text-[#1a1d33] dark:text-white text-sm">{quoteEditModal.itemName}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Select Supplier</label>
                  <select
                    value={quoteEditModal.vendorId}
                    onChange={(e) => setQuoteEditModal({ ...quoteEditModal, vendorId: e.target.value })}
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  >
                    {vendors.map(v => (
                      <option key={`qopt-${v.id}`} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Quoted Unit Price ({currency})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={quoteEditModal.price || ''}
                    onChange={(e) => setQuoteEditModal({ ...quoteEditModal, price: parseFloat(e.target.value) || 0 })}
                    className="w-full h-9 text-xs font-mono tabular-nums font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>
              </div>

              <div className="pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setQuoteEditModal({ ...quoteEditModal, isOpen: false })}
                  className="px-3.5 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] rounded-[10px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-semibold rounded-[10px] cursor-pointer"
                >
                  Save Quote
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD MANUAL CUSTOM PROCUREMENT ITEM MODAL */}
      {isAddCustomProcModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-2xl w-full p-4 sm:p-5 space-y-3 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div>
                <h3 className="font-bold text-[#1a1d33] dark:text-white text-base">Add Custom Manual Item for Procurement</h3>
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">Manually enter unlisted medications, surgicals, or equipment to generate LPOs.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddCustomProcModalOpen(false)}
                className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer p-1.5 rounded-[8px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!customProcForm.name.trim()) return;

                const newCustomItem = {
                  id: `custom-proc-${Date.now()}`,
                  name: customProcForm.name.trim(),
                  code: customProcForm.code.trim() || `CUST-${Math.floor(100 + Math.random() * 900)}`,
                  category: customProcForm.category,
                  unit: customProcForm.unit,
                  qty: Number(customProcForm.qty) || 100,
                  unitCost: Number(customProcForm.unitCost) || 10,
                  vendorId: customProcForm.vendorId || vendors[0]?.id || '',
                  selected: true
                };

                setCustomProcurementItems(prev => [...prev, newCustomItem]);
                setIsAddCustomProcModalOpen(false);
                setProcurementMsg(`Added custom manual procurement item "${newCustomItem.name}" to order proposal!`);
                setTimeout(() => setProcurementMsg(''), 4000);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-7">
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Item / Medication Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Paracetamol 120mg/5ml Syrup 100ml"
                    value={customProcForm.name}
                    onChange={(e) => setCustomProcForm({ ...customProcForm, name: e.target.value })}
                    className="w-full h-9 border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Item Code / Ref</label>
                  <input
                    type="text"
                    placeholder="e.g. DRG-PARA-SYR"
                    value={customProcForm.code}
                    onChange={(e) => setCustomProcForm({ ...customProcForm, code: e.target.value })}
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-4">
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Category</label>
                  <select
                    value={customProcForm.category}
                    onChange={(e) => setCustomProcForm({ ...customProcForm, category: e.target.value as any })}
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  >
                    <option value="Antibiotic">Antibiotic</option>
                    <option value="Analgesic">Analgesic</option>
                    <option value="Antihypertensive">Antihypertensive</option>
                    <option value="Antidiabetic">Antidiabetic</option>
                    <option value="Antihistamine">Antihistamine</option>
                    <option value="Supplies">Supplies</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Unit</label>
                  <input
                    type="text"
                    required
                    placeholder="Bottles, Tabs"
                    value={customProcForm.unit}
                    onChange={(e) => setCustomProcForm({ ...customProcForm, unit: e.target.value })}
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Qty *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={customProcForm.qty}
                    onChange={(e) => setCustomProcForm({ ...customProcForm, qty: Number(e.target.value) })}
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-mono tabular-nums font-bold text-center focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1 truncate">Unit Cost ({currency}) *</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={customProcForm.unitCost}
                    onChange={(e) => setCustomProcForm({ ...customProcForm, unitCost: Number(e.target.value) })}
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-mono tabular-nums font-bold text-center focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Target Vendor / Supplier *</label>
                <select
                  value={customProcForm.vendorId}
                  onChange={(e) => setCustomProcForm({ ...customProcForm, vendorId: e.target.value })}
                  className="w-full h-9 border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                >
                  {vendors.map(v => (
                    <option key={`opt-modal-v-${v.id}`} value={v.id}>
                      {v.name} — {v.paymentTerms}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setIsAddCustomProcModalOpen(false)}
                  className="px-3.5 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-semibold hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-semibold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add to Procurement Proposal</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
