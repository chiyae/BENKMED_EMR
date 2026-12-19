import React, { useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Pill,
  Search,
  UserRound,
  X,
  ArrowRight,
} from 'lucide-react';
import { InventoryItem, LocalPurchaseOrder, Patient, UserRole } from '../types';

export interface QuickSearchSelection {
  type: 'patient' | 'inventory' | 'lpo';
  patient?: Patient;
  item?: InventoryItem;
  lpo?: LocalPurchaseOrder;
}

interface GlobalQuickSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  patients: Patient[];
  inventory: InventoryItem[];
  lpos: LocalPurchaseOrder[];
  currentRole: UserRole;
  allowedRoles: UserRole[];
  currency: string;
  onSelect: (selection: QuickSearchSelection) => void;
}

export const GlobalQuickSearchModal: React.FC<GlobalQuickSearchModalProps> = ({
  isOpen,
  onClose,
  patients,
  inventory,
  lpos,
  allowedRoles,
  currency,
  onSelect,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [isOpen]);

  const canAccessAdmin = allowedRoles.includes('admin');
  const canAccessPharmacy = allowedRoles.includes('pharmacist') || canAccessAdmin;

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: Array<{
      id: string;
      group: 'Patient' | 'Drug / Stock' | 'LPO';
      title: string;
      subtitle: string;
      badge: string;
      selection: QuickSearchSelection;
    }> = [];

    const matchedPatients = (q
      ? patients.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.id.toLowerCase().includes(q) ||
            (p.phone || '').toLowerCase().includes(q)
        )
      : patients
    ).slice(0, 5);

    for (const p of matchedPatients) {
      list.push({
        id: `pt-${p.id}`,
        group: 'Patient',
        title: p.name,
        subtitle: `${p.id} · ${p.gender}, ${p.age}y${p.phone ? ` · ${p.phone}` : ''}`,
        badge: p.status.replace(/_/g, ' '),
        selection: { type: 'patient', patient: p },
      });
    }

    if (canAccessPharmacy) {
      const matchedItems = (q
        ? inventory.filter(
            (item) =>
              item.name.toLowerCase().includes(q) ||
              item.code.toLowerCase().includes(q) ||
              (item.genericName || '').toLowerCase().includes(q) ||
              item.category.toLowerCase().includes(q)
          )
        : inventory
      ).slice(0, 5);

      for (const item of matchedItems) {
        const total = item.bulkStock + item.dispensaryStock;
        list.push({
          id: `inv-${item.id}`,
          group: 'Drug / Stock',
          title: item.name,
          subtitle: `${item.code} · ${item.category} · Bulk ${item.bulkStock} / Disp ${item.dispensaryStock} ${item.unit}`,
          badge: total === 0 ? 'Out of stock' : item.dispensaryStock <= item.minThreshold ? 'Low stock' : `${total} in stock`,
          selection: { type: 'inventory', item },
        });
      }
    }

    if (canAccessAdmin) {
      const matchedLpos = (q
        ? lpos.filter(
            (lpo) =>
              lpo.lpoNumber.toLowerCase().includes(q) ||
              lpo.vendorName.toLowerCase().includes(q) ||
              lpo.status.toLowerCase().includes(q)
          )
        : lpos
      ).slice(0, 4);

      for (const lpo of matchedLpos) {
        list.push({
          id: `lpo-${lpo.id}`,
          group: 'LPO',
          title: `${lpo.lpoNumber} — ${lpo.vendorName}`,
          subtitle: `${lpo.items.length} line item(s) · ${currency} ${lpo.totalAmount.toLocaleString()}`,
          badge: lpo.status,
          selection: { type: 'lpo', lpo },
        });
      }
    }

    return list;
  }, [query, patients, inventory, lpos, canAccessAdmin, canAccessPharmacy, currency]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown' && results.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % results.length);
      } else if (e.key === 'ArrowUp' && results.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        onSelect(results[activeIndex].selection);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, results, activeIndex, onSelect, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#d9dcee] dark:border-[#2c3262]">
          <Search className="w-4 h-4 text-[#4a5072] dark:text-[#b4bad6] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patients, drugs, stock codes, or LPO numbers..."
            className="flex-1 bg-transparent text-sm text-[#1a1d33] dark:text-white placeholder:text-[#4a5072] dark:placeholder:text-[#b4bad6] focus:outline-none font-body"
          />
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-code font-bold text-[#4a5072] dark:text-[#b4bad6] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] rounded-[6px]">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white rounded-[8px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#4a5072] dark:text-[#b4bad6]">
              No matching patients, drugs, or purchase orders found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((entry, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onSelect(entry.selection);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-[10px] text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#1a1d33] dark:text-white'
                      : 'hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 border ${
                        entry.group === 'Patient'
                          ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400'
                          : entry.group === 'Drug / Stock'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400'
                          : 'bg-[#ede9fe] dark:bg-[#2a1f5c] border-[#7c5cf0]/30 dark:border-[#7c5cf0]/40 text-[#5b3fd0] dark:text-[#c4b5fd]'
                      }`}
                    >
                      {entry.group === 'Patient' ? (
                        <UserRound className="w-4 h-4" />
                      ) : entry.group === 'Drug / Stock' ? (
                        <Pill className="w-4 h-4" />
                      ) : (
                        <FileSpreadsheet className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold truncate">{entry.title}</span>
                        <span className="text-[10px] font-code px-1.5 py-0.5 rounded-[6px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] shrink-0">
                          {entry.group}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] truncate mt-0.5">{entry.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-code font-bold px-2 py-0.5 rounded-[6px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] capitalize">
                      {entry.badge}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#4a5072] dark:text-[#b4bad6]" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] flex items-center justify-between text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
          <span>Use ↑ ↓ arrows to navigate, Enter to jump</span>
          <span className="font-code font-semibold">Ctrl + K</span>
        </div>
      </div>
    </div>
  );
};
