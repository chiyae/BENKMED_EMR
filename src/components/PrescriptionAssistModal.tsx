import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  FlaskConical,
  Pill,
  Search,
  ShieldAlert,
  Stethoscope,
  X,
} from 'lucide-react';
import { InventoryItem } from '../types';

export interface AllergyConflictResult {
  allergyLabel: string;
  detail: string;
}

interface PrescriptionAssistModalProps {
  isOpen: boolean;
  onClose: () => void;
  inventory: InventoryItem[];
  initialDrugId?: string;
  patientCurrentMeds: string[];
  checkAllergyConflict: (item: InventoryItem) => AllergyConflictResult | null;
  onSelectDrug: (item: InventoryItem) => void;
}

export const PrescriptionAssistModal: React.FC<PrescriptionAssistModalProps> = ({
  isOpen,
  onClose,
  inventory,
  initialDrugId,
  patientCurrentMeds,
  checkAllergyConflict,
  onSelectDrug,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(initialDrugId || '');

  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery('');
    if (initialDrugId && inventory.some((i) => i.id === initialDrugId)) {
      setSelectedId(initialDrugId);
    } else if (inventory.length > 0) {
      const firstWithInfo = inventory.find(
        (i) => i.indication || i.dosageGuide || i.composition || i.interactions
      );
      setSelectedId((firstWithInfo || inventory[0]).id);
    } else {
      setSelectedId('');
    }
  }, [isOpen, initialDrugId, inventory]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return inventory;
    return inventory.filter((item) => {
      const haystack = [
        item.name,
        item.genericName,
        item.category,
        item.indication,
        item.composition,
        item.dosageGuide,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [inventory, searchQuery]);

  const selectedItem = useMemo(
    () =>
      filteredItems.find((i) => i.id === selectedId) ||
      filteredItems[0] ||
      null,
    [filteredItems, selectedId]
  );

  const allergyAlert = useMemo(() => {
    if (!selectedItem) return null;
    return checkAllergyConflict(selectedItem);
  }, [selectedItem, checkAllergyConflict]);

  const interactionMatches = useMemo(() => {
    if (!selectedItem?.interactions || patientCurrentMeds.length === 0) return [];
    const interactionsLower = selectedItem.interactions.toLowerCase();
    const matched: string[] = [];
    for (const med of patientCurrentMeds) {
      const tokens = med
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 4 && !['tabs', 'caps', 'syrup', 'daily', 'twice'].includes(t));
      if (tokens.some((tok) => interactionsLower.includes(tok))) {
        matched.push(med);
      }
    }
    return matched;
  }, [selectedItem, patientCurrentMeds]);

  if (!isOpen) return null;

  const hasClinicalInfo = Boolean(
    selectedItem &&
      (selectedItem.indication ||
        selectedItem.dosageGuide ||
        selectedItem.composition ||
        selectedItem.interactions)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rx-assist-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-[16px] border border-[#d9dcee] dark:border-[#2c3262] bg-white dark:bg-[#151a33] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#d9dcee] dark:border-[#2c3262] bg-[#f8f9fe] dark:bg-[#11152b]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="rx-assist-title"
                className="text-[15px] font-bold text-[#1a1d33] dark:text-white truncate"
              >
                Prescription Assist
              </h2>
              <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] truncate">
                Search clinic medicines by name, generic, composition, or indication
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Prescription Assist"
            className="w-8 h-8 rounded-[8px] border border-[#d9dcee] dark:border-[#2c3262] bg-white dark:bg-[#1b2141] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search bar */}
        <div className="px-4 py-2.5 border-b border-[#d9dcee] dark:border-[#2c3262] bg-white dark:bg-[#151a33]">
          <div className="relative">
            <Search className="w-4 h-4 text-[#686f94] dark:text-[#9ea5cc] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search e.g. Amoxicillin, hypertension, TDF/3TC/DTG, pain..."
              className="w-full h-10 pl-9 pr-3 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f8f9fe] dark:bg-[#0f1328] text-[13px] text-[#1a1d33] dark:text-white placeholder:text-[#686f94] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left: Medicine List */}
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-[#d9dcee] dark:border-[#2c3262] overflow-y-auto max-h-[220px] md:max-h-none divide-y divide-[#eef0f8] dark:divide-[#232952]">
            {filteredItems.length === 0 ? (
              <div className="p-5 text-center text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
                No prescribable medicines match "{searchQuery}".
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSelected = selectedItem?.id === item.id;
                const hasRef = Boolean(
                  item.indication || item.dosageGuide || item.composition || item.interactions
                );
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer flex items-start justify-between gap-2 border-0 ${
                      isSelected
                        ? 'bg-[#ede9fe]/70 dark:bg-[#2a1f5c]/70'
                        : 'bg-transparent hover:bg-[#f5f6fc] dark:hover:bg-[#1b2141]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-bold text-[#1a1d33] dark:text-white truncate">
                          {item.name}
                        </span>
                        {hasRef && (
                          <span
                            title="Clinical reference available"
                            className="w-1.5 h-1.5 rounded-full bg-[#7c5cf0] shrink-0"
                          />
                        )}
                      </div>
                      <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] truncate">
                        {item.genericName ? `${item.genericName} · ` : ''}
                        {item.category}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                        item.dispensaryStock > 0
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      }`}
                    >
                      {item.dispensaryStock > 0 ? `${item.dispensaryStock} in stock` : 'Out'}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Right: Detail Panel */}
          <div className="md:col-span-7 overflow-y-auto p-4 space-y-3 bg-[#fcfcff] dark:bg-[#13172e]">
            {!selectedItem ? (
              <div className="h-full flex items-center justify-center text-[13px] text-[#4a5072] dark:text-[#b4bad6]">
                Select a medicine from the list to view clinical details.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-[#d9dcee] dark:border-[#2c3262]">
                  <div>
                    <h3 className="text-[16px] font-bold text-[#1a1d33] dark:text-white">
                      {selectedItem.name}
                    </h3>
                    <p className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
                      {selectedItem.genericName || 'Generic not specified'}
                      {selectedItem.dosageForm ? ` · ${selectedItem.dosageForm}` : ''}
                      {selectedItem.strengthValue && selectedItem.strengthUnit
                        ? ` · ${selectedItem.strengthValue}${selectedItem.strengthUnit}`
                        : ''}
                      {selectedItem.route ? ` · ${selectedItem.route}` : ''}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full tabular-nums ${
                      selectedItem.dispensaryStock > 0
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {selectedItem.dispensaryStock > 0
                      ? `${selectedItem.dispensaryStock} ${selectedItem.dispensingUnit || selectedItem.unit} in dispensary`
                      : 'Out of stock in dispensary'}
                  </span>
                </div>

                {/* Patient-specific Safety Alerts */}
                {allergyAlert && (
                  <div className="p-2.5 rounded-[10px] border border-[#be123c] bg-rose-50 dark:bg-rose-950/40 text-[#be123c] dark:text-[#fb7185] text-[12px] font-semibold flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      Allergy Alert ({allergyAlert.allergyLabel}): {allergyAlert.detail}
                    </div>
                  </div>
                )}

                {interactionMatches.length > 0 && (
                  <div className="p-2.5 rounded-[10px] border border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-[12px] font-semibold flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <div>
                      Potential interaction with patient&apos;s current/prescribed medication:{' '}
                      <span className="underline">{interactionMatches.join(', ')}</span>. Review
                      interactions below.
                    </div>
                  </div>
                )}

                {!hasClinicalInfo ? (
                  <div className="p-4 rounded-[10px] border border-dashed border-[#b9bfdc] dark:border-[#3a4180] text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
                    No clinical reference details (indication, dosage, composition, or interactions)
                    have been recorded for this medicine yet. Pharmacy or Admin can add them when
                    registering stock or via Bulk CSV.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="p-3 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] bg-white dark:bg-[#151a33]">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[#5b3fd0] dark:text-[#c4b5fd] mb-1">
                        <Stethoscope className="w-3.5 h-3.5" />
                        Indication
                      </div>
                      <p className="text-[13px] text-[#1a1d33] dark:text-[#e8eaf6] whitespace-pre-line">
                        {selectedItem.indication || 'Not specified'}
                      </p>
                    </div>

                    <div className="p-3 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] bg-white dark:bg-[#151a33]">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[#5b3fd0] dark:text-[#c4b5fd] mb-1">
                        <Pill className="w-3.5 h-3.5" />
                        Standard Dosage
                      </div>
                      <p className="text-[13px] text-[#1a1d33] dark:text-[#e8eaf6] whitespace-pre-line">
                        {selectedItem.dosageGuide || 'Not specified'}
                      </p>
                    </div>

                    <div className="p-3 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] bg-white dark:bg-[#151a33]">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[#5b3fd0] dark:text-[#c4b5fd] mb-1">
                        <FlaskConical className="w-3.5 h-3.5" />
                        Composition
                      </div>
                      <p className="text-[13px] text-[#1a1d33] dark:text-[#e8eaf6] whitespace-pre-line">
                        {selectedItem.composition || selectedItem.genericName || 'Not specified'}
                      </p>
                    </div>

                    <div className="p-3 rounded-[10px] border border-amber-200 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/20">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.04em] text-amber-800 dark:text-amber-300 mb-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Possible Interactions
                      </div>
                      <p className="text-[13px] text-[#1a1d33] dark:text-[#e8eaf6] whitespace-pre-line">
                        {selectedItem.interactions || 'None recorded'}
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-[#d9dcee] dark:border-[#2c3262] bg-[#f8f9fe] dark:bg-[#11152b]">
          <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
            Clinic formulary reference only — verify against patient context and clinical guidelines.
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[36px] px-3.5 rounded-[9px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] font-semibold cursor-pointer"
            >
              Close
            </button>
            {selectedItem && (
              <button
                type="button"
                onClick={() => {
                  onSelectDrug(selectedItem);
                  onClose();
                }}
                className="min-h-[36px] px-4 rounded-[9px] border-0 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Check className="w-4 h-4" />
                Use in Prescription
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
