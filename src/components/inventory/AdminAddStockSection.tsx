import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Button, Input, Select } from '../ui';
import { InventoryItem, InsuranceProvider, Vendor } from '../../types';
import { generateDrugSerialCode } from '../../utils/drugCode';
import {
  Edit3,
  PlusCircle,
  X,
  FileSpreadsheet,
  CheckCircle,
  RefreshCw,
  ShieldCheck,
  Check,
  Copy,
  RotateCcw,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface AdminAddStockSectionProps {
  inventory: InventoryItem[];
  vendors: Vendor[];
  activeInsuranceProviders: InsuranceProvider[];
  currency: string;
  editingItem: InventoryItem | null;
  initialSubMode?: 'single' | 'bulk';
  onAddNewItem: (item: Omit<InventoryItem, 'id'>) => void;
  onBulkAddItems?: (items: Omit<InventoryItem, 'id'>[]) => void;
  onUpdateInventoryItem?: (updatedItem: InventoryItem) => void;
  onCancelEdit: () => void;
  onItemUpdated: (bannerMessage: string) => void;
}

const SOLID_DOSAGE_FORMS = ['Tablet', 'Capsule', 'Sachet', 'Suppository'];
const LIQUID_DOSAGE_FORMS = ['Syrup', 'Suspension', 'Injection', 'Drops', 'Infusion'];
const DOSAGE_FORM_UOM: Record<string, string> = {
  Tablet: 'Tablets',
  Capsule: 'Capsules',
  Sachet: 'Sachets',
  Syrup: 'Bottles',
  Suspension: 'Bottles',
  Injection: 'Vials',
  Drops: 'Bottles',
  'Cream / ointment': 'Tubes',
  Infusion: 'Bags',
  Inhaler: 'Inhalers',
  Suppository: 'Suppositories',
  Other: 'Packs'
};

export default function AdminAddStockSection({
  inventory,
  vendors,
  activeInsuranceProviders,
  currency,
  editingItem,
  initialSubMode = 'single',
  onAddNewItem,
  onBulkAddItems,
  onUpdateInventoryItem,
  onCancelEdit,
  onItemUpdated
}: AdminAddStockSectionProps) {
  const itemNameInputRef = useRef<HTMLInputElement | null>(null);
  const addItemFormTopRef = useRef<HTMLDivElement | null>(null);

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemGenericName, setItemGenericName] = useState('');
  const [itemCode, setItemCode] = useState('');
  const [isCodeUserEdited, setIsCodeUserEdited] = useState(false);
  const [isUomUserEdited, setIsUomUserEdited] = useState(false);
  const [itemCategory, setItemCategory] = useState<InventoryItem['category']>('Other');
  const [itemDosageForm, setItemDosageForm] = useState('Tablet');
  const [itemStrengthVal, setItemStrengthVal] = useState('');
  const [itemStrengthUnit, setItemStrengthUnit] = useState('mg');
  const [itemConcentration, setItemConcentration] = useState('');
  const [itemUnitsPerPack, setItemUnitsPerPack] = useState('');
  const [itemContainerSize, setItemContainerSize] = useState('');
  const [itemDispensingUnit, setItemDispensingUnit] = useState('Tablets');
  const [itemRoute, setItemRoute] = useState('Oral (PO)');
  const [bulkStock, setBulkStock] = useState('0');
  const [dispensaryStock, setDispensaryStock] = useState('0');
  const [minThreshold, setMinThreshold] = useState('50');
  const [unitCost, setUnitCost] = useState('0');
  const [unitPrice, setUnitPrice] = useState('');
  const [itemSupplier, setItemSupplier] = useState('');
  const [itemBatchNo, setItemBatchNo] = useState('');
  const [itemExpiryDate, setItemExpiryDate] = useState('');
  const [itemPrescribable, setItemPrescribable] = useState(true);
  const [itemIndication, setItemIndication] = useState('');
  const [itemDosageGuide, setItemDosageGuide] = useState('');
  const [itemComposition, setItemComposition] = useState('');
  const [itemInteractions, setItemInteractions] = useState('');
  const [showClinicalRefSection, setShowClinicalRefSection] = useState(false);
  const [schemeMarkups, setSchemeMarkups] = useState<Record<string, string>>({});
  const [bulkSchemeMarkup, setBulkSchemeMarkup] = useState('');
  const [newItemInsuranceTariffs, setNewItemInsuranceTariffs] = useState<Record<string, string | number>>({});
  const [addItemFieldErrors, setAddItemFieldErrors] = useState<Record<string, string>>({});
  const [formMsg, setFormMsg] = useState('');
  const [savedThisSessionCount, setSavedThisSessionCount] = useState(0);
  const [lastSavedItemSnapshot, setLastSavedItemSnapshot] = useState<{
    name: string;
    genericName: string;
    category: InventoryItem['category'];
    route: string;
    dosageForm: string;
    strengthUnit: string;
    dispensingUnit: string;
    supplier: string;
    costPrice: string;
    unitPrice: string;
    minThreshold: string;
    prescribable: boolean;
    schemeMarkups: Record<string, string>;
    code: string;
  } | null>(null);

  // Bulk Stock CSV Registration states
  const [registerSubMode, setRegisterSubMode] = useState<'single' | 'bulk'>(initialSubMode);
  useEffect(() => {
    if (!editingItem && initialSubMode) {
      setRegisterSubMode(initialSubMode);
    }
  }, [initialSubMode, editingItem]);
  const [csvInputText, setCsvInputText] = useState('');
  const [parsedCsvItems, setParsedCsvItems] = useState<{
    item: Omit<InventoryItem, 'id'>;
    isValid: boolean;
    errors: string[];
  }[]>([]);
  const [bulkSuccessMsg, setBulkSuccessMsg] = useState('');

  const resetAddItemForm = (focusName: boolean = true) => {
    setItemName('');
    setItemGenericName('');
    setItemCode('');
    setIsCodeUserEdited(false);
    setIsUomUserEdited(false);
    setItemCategory('Other');
    setItemDosageForm('Tablet');
    setItemStrengthVal('');
    setItemStrengthUnit('mg');
    setItemConcentration('');
    setItemUnitsPerPack('');
    setItemContainerSize('');
    setItemDispensingUnit('Tablets');
    setItemRoute('Oral (PO)');
    setBulkStock('0');
    setDispensaryStock('0');
    setMinThreshold('50');
    setUnitCost('0');
    setUnitPrice('');
    setItemSupplier('');
    setItemBatchNo('');
    setItemExpiryDate('');
    setItemPrescribable(true);
    setItemIndication('');
    setItemDosageGuide('');
    setItemComposition('');
    setItemInteractions('');
    setSchemeMarkups({});
    setBulkSchemeMarkup('');
    setNewItemInsuranceTariffs({});
    setAddItemFieldErrors({});
    setEditingItemId(null);
    if (focusName) {
      setTimeout(() => itemNameInputRef.current?.focus(), 0);
    }
  };

  useEffect(() => {
    if (!editingItem) {
      setEditingItemId(null);
      return;
    }
    setEditingItemId(editingItem.id);
    setItemName(editingItem.name || '');
    setItemGenericName(editingItem.genericName || '');
    setItemCode(editingItem.code || '');
    setIsCodeUserEdited(true);
    setItemCategory(editingItem.category || 'Other');
    setItemDosageForm(editingItem.dosageForm || 'Tablet');
    setItemStrengthVal(editingItem.strengthValue !== undefined ? String(editingItem.strengthValue) : '');
    setItemStrengthUnit(editingItem.strengthUnit || 'mg');
    setItemConcentration(editingItem.concentration !== undefined ? String(editingItem.concentration) : '');
    setItemUnitsPerPack(editingItem.unitsPerPack !== undefined ? String(editingItem.unitsPerPack) : '');
    setItemContainerSize(editingItem.containerSize !== undefined ? String(editingItem.containerSize) : '');
    const resolvedUom = editingItem.dispensingUnit || editingItem.unit || 'Tablets';
    setItemDispensingUnit(resolvedUom);
    setIsUomUserEdited(true);
    setItemRoute(editingItem.route === 'Oral' ? 'Oral (PO)' : (editingItem.route || 'Oral (PO)'));
    setBulkStock(String(editingItem.bulkStock ?? 0));
    setDispensaryStock(String(editingItem.dispensaryStock ?? 0));
    setMinThreshold(String(editingItem.minThreshold ?? 50));
    setUnitCost(String(editingItem.costPrice ?? 0));
    setUnitPrice(editingItem.unitPrice !== undefined ? String(editingItem.unitPrice) : '');
    setItemSupplier(editingItem.supplier || '');
    setItemBatchNo(editingItem.batchNumber || '');
    setItemExpiryDate(editingItem.expiryDate || '');
    setItemPrescribable(editingItem.prescribable !== false);
    setItemIndication(editingItem.indication || '');
    setItemDosageGuide(editingItem.dosageGuide || '');
    setItemComposition(editingItem.composition || '');
    setItemInteractions(editingItem.interactions || '');
    if (editingItem.indication || editingItem.dosageGuide || editingItem.composition || editingItem.interactions) {
      setShowClinicalRefSection(true);
    }

    const existingOverrides: Record<string, string | number> = {};
    if (editingItem.insuranceTariffs) {
      Object.entries(editingItem.insuranceTariffs).forEach(([provId, priceVal]) => {
        if (priceVal !== undefined && priceVal !== null) {
          existingOverrides[provId] = String(priceVal);
        }
      });
    }
    setNewItemInsuranceTariffs(existingOverrides);
    setSchemeMarkups({});
    setBulkSchemeMarkup('');
    setAddItemFieldErrors({});
    setFormMsg('');
    setRegisterSubMode('single');
    setTimeout(() => {
      addItemFormTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      itemNameInputRef.current?.focus();
    }, 50);
  }, [editingItem]);

  const generateDrugCode = (
    name: string,
    category: string,
    _strength: string = '',
    currentCode: string = ''
  ): string => {
    const existingCodes = inventory
      .filter(item => item.id !== editingItemId)
      .map(item => item.code);
    const currentSuffix = currentCode.includes('-') ? currentCode.split('-')[1] : undefined;
    return generateDrugSerialCode(name, category, existingCodes, currentSuffix);
  };

  const handleItemNameChange = (newName: string) => {
    setItemName(newName);
    if (addItemFieldErrors.name) {
      setAddItemFieldErrors(prev => ({ ...prev, name: '' }));
    }
    if (!isCodeUserEdited || !itemCode.trim()) {
      if (!newName.trim()) {
        setItemCode('');
      } else {
        setItemCode(generateDrugCode(newName, itemCategory, itemStrengthVal, itemCode));
      }
    }
  };

  const handleCategoryChange = (newCategory: InventoryItem['category']) => {
    setItemCategory(newCategory);
    if ((!isCodeUserEdited || !itemCode.trim()) && itemName.trim().replace(/[^a-zA-Z]/g, '').length < 3) {
      if (itemName.trim()) {
        setItemCode(generateDrugCode(itemName, newCategory, itemStrengthVal, itemCode));
      }
    }
  };

  const handleDosageFormChange = (newForm: string) => {
    setItemDosageForm(newForm);
    if (!isUomUserEdited) {
      setItemDispensingUnit(DOSAGE_FORM_UOM[newForm] || 'Packs');
    }
    if (newForm === 'Injection' && itemRoute === 'Oral (PO)') {
      setItemRoute('Intramuscular (IM)');
    } else if (newForm === 'Cream / ointment') {
      setItemRoute('Topical');
    } else if (newForm === 'Drops' && itemRoute === 'Oral (PO)') {
      setItemRoute('Ophthalmic');
    } else if (SOLID_DOSAGE_FORMS.includes(newForm) && (itemRoute === 'Intramuscular (IM)' || itemRoute === 'Intravenous (IV)')) {
      setItemRoute('Oral (PO)');
    }
  };

  const handleRegenerateCode = () => {
    setIsCodeUserEdited(false);
    setItemCode(generateDrugCode(itemName, itemCategory));
    setAddItemFieldErrors(prev => ({ ...prev, code: '' }));
  };

  const genericSuggestions = useMemo(() => {
    const defaults = [
      'Amoxicillin', 'Paracetamol', 'Ibuprofen', 'Artemether/Lumefantrine',
      'Cotrimoxazole', 'Metformin', 'Amlodipine', 'Ciprofloxacin', 'Metronidazole'
    ];
    const fromInv = inventory.map(i => i.genericName).filter(Boolean) as string[];
    return Array.from(new Set([...fromInv, ...defaults]));
  }, [inventory]);

  const supplierSuggestions = useMemo(() => {
    const defaults = ['Medical Stores', 'Laborex', 'Pharmanova'];
    const fromVendors = vendors.map(v => v.name).filter(Boolean);
    const fromInv = inventory.map(i => i.supplier).filter(Boolean) as string[];
    return Array.from(new Set([...fromVendors, ...fromInv, ...defaults]));
  }, [vendors, inventory]);

  const expiryStatus = useMemo(() => {
    if (!itemExpiryDate) return null;
    const todayStart = new Date(new Date().toDateString());
    const expDate = new Date(itemExpiryDate);
    if (isNaN(expDate.getTime())) return null;
    const days = Math.round((expDate.getTime() - todayStart.getTime()) / 86400000);
    if (days < 0) {
      return { type: 'error' as const, text: 'This date has passed. Expired stock cannot be added.' };
    }
    if (days < 183) {
      return { type: 'warning' as const, text: `Expires in ${days} days. Check with the supplier before accepting.` };
    }
    return null;
  }, [itemExpiryDate]);

  const marginSummary = useMemo(() => {
    const rawCost = parseFloat(unitCost);
    const rawPrice = parseFloat(unitPrice);
    const cost = !isNaN(rawCost) && rawCost >= 0 ? rawCost : 0;
    const price = !isNaN(rawPrice) && rawPrice >= 0 ? rawPrice : 0;
    const hasZeroPriceExplicit = unitPrice.trim() === '0' || (unitPrice.trim() === '' && unitCost.trim() === '0');
    if (price === 0) {
      return {
        pctText: hasZeroPriceExplicit || cost === 0 ? 'Bundled' : 'No charge',
        tone: 'info' as const,
        text: cost === 0
          ? 'No separate cost or charge (bundled / program supply).'
          : 'Cash price is 0 (bundled / no separate patient charge).'
      };
    }
    if (cost <= 0) return { pctText: '–', tone: 'info' as const, text: 'No unit cost recorded (or add cost to calculate margin).' };
    const pct = ((price - cost) / cost) * 100;
    const diff = Math.round(Math.abs(price - cost)).toLocaleString('en-US');
    if (price < cost) {
      return {
        pctText: `${pct.toFixed(0)}%`,
        tone: 'error' as const,
        text: `Selling below cost. You lose ${currency} ${diff} per unit.`
      };
    }
    return {
      pctText: `${pct.toFixed(0)}%`,
      tone: 'ok' as const,
      text: `${currency} ${diff} profit per unit`
    };
  }, [unitCost, unitPrice, currency]);

  const handleDownloadCsvTemplate = () => {
    const schemeCols = activeInsuranceProviders.map(p => `Tariff: ${p.code}`);
    const headers = [
      'Item Code', 'Category', 'Drug Name', 'Generic Name', 'Dosage Form',
      'Strength Value', 'Strength Unit', 'Concentration (mg/mL)', 'Units per Pack',
      'Container Size (mL)', 'Dispensing Unit', 'Route', 'Bulk Room Qty',
      'Dispensary Qty', 'Reorder Level', 'Unit Cost', 'Cash Price',
      'Supplier', 'Batch No', 'Expiry Date', 'Prescribable',
      'Indication', 'Standard Dosage', 'Composition', 'Possible Interactions',
      ...schemeCols
    ].join(',') + '\n';

    const makeSampleSchemes = (cashPrice: number) =>
      activeInsuranceProviders.map(p => String(Math.round(cashPrice * (1 + p.defaultMarkupPercent / 100))));

    const sampleRows = [
      ['AMX-500', 'Antibiotics', 'Amoxil 500mg Caps', 'Amoxicillin', 'Capsule', '500', 'mg', '', '100', '', 'Capsules', 'Oral (PO)', '2000', '200', '50', '35', '80', 'Medical Stores', 'BT-2026-A1', '2027-12-31', 'Y', '"Bacterial respiratory, ENT, and urinary tract infections"', '"Adults: 500mg TDS for 5-7 days; Paeds: 20-40mg/kg/day in 3 divided doses"', '"Amoxicillin trihydrate eq. to 500mg Amoxicillin"', '"Warfarin (increased INR), Methotrexate, Oral contraceptives"', ...makeSampleSchemes(80)].join(','),
      ['PCM-120', 'Analgesics', 'Panadol Paediatric Syrup 120mg/5mL', 'Paracetamol', 'Syrup', '120', 'mg/5ml', '24', '', '100', 'Bottles', 'Oral (PO)', '500', '50', '30', '800', '1800', 'Pharmanova', 'BT-2026-B9', '2027-08-31', 'Y', '"Mild-to-moderate pain and fever in children"', '"10-15mg/kg every 4-6 hours (max 4 doses/24h)"', '"Paracetamol 120mg per 5mL suspension"', '"Warfarin (with prolonged high-dose use), Alcohol/hepatotoxic drugs"', ...makeSampleSchemes(1800)].join(','),
      ['AML-005', 'Antihypertensives', 'Amlodipine 5mg Tabs', 'Amlodipine', 'Tablet', '5', 'mg', '', '30', '', 'Tablets', 'Oral (PO)', '1200', '100', '30', '25', '60', 'Laborex', 'BT-2026-C4', '2028-01-31', 'Y', '"Hypertension and chronic stable angina"', '"Adults: 5mg OD initially, max 10mg OD"', '"Amlodipine besylate eq. to 5mg Amlodipine"', '"Simvastatin (limit simvastatin to 20mg), CYP3A4 inhibitors"', ...makeSampleSchemes(60)].join(','),
      ['MET-500', 'Antidiabetics', 'Metformin 500mg Tabs', 'Metformin', 'Tablet', '500', 'mg', '', '100', '', 'Tablets', 'Oral (PO)', '1500', '150', '40', '20', '50', 'Medical Stores', 'BT-2026-D2', '2027-11-30', 'Y', '"Type 2 diabetes mellitus"', '"500mg OD-BD with meals, titrate up to max 2g/day"', '"Metformin hydrochloride 500mg"', '"Iodinated contrast media (lactic acidosis risk), Alcohol, Cimetidine"', ...makeSampleSchemes(50)].join(','),
      ['VIT-001', 'Vitamins and supplements', 'Multivitamin Tablets', 'Multivitamin', 'Tablet', '', 'mg', '', '100', '', 'Tablets', 'Oral (PO)', '800', '80', '50', '15', '40', 'Laborex', 'BT-2026-E5', '2028-06-30', 'Y', '"Vitamin deficiency prophylaxis and nutritional support"', '"Adults: 1 tablet OD"', '"Vitamins A, B-complex, C, D3, E"', '"Levodopa (if high-dose pyridoxine), Tetracyclines (if minerals present)"', ...makeSampleSchemes(40)].join(','),
      ['ARV-TLD', 'Antiretrovirals', 'TDF/3TC/DTG 300/300/50mg', 'Tenofovir/Lamivudine/Dolutegravir', 'Tablet', '300', 'mg', '', '30', '', 'Tablets', 'Oral (PO)', '900', '180', '60', '0', '0', 'Central Medical Stores', 'BT-2026-ARV', '2028-12-31', 'Y', '"First-line HIV-1 antiretroviral therapy"', '"Adults & adolescents >=30kg: 1 tablet OD"', '"Tenofovir DF 300mg + Lamivudine 300mg + Dolutegravir 50mg"', '"Polyvalent cations (Ca/Fe/Mg/Al antacids separate by 2h before or 6h after), Metformin, Rifampicin (double DTG)"', ...makeSampleSchemes(0)].join(','),
      ['GLV-750', 'Supplies', 'Surgical Latex Gloves 7.5', '', 'Other', '', '', '', '', '', 'Packs', 'Topical', '500', '100', '50', '150', '350', 'Medical Stores', 'BT-2026-F1', '2029-05-31', 'N', '', '', '', '', ...makeSampleSchemes(350)].join(',')
    ].join('\n');

    const blob = new Blob([headers + sampleRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'medicines_catalogue_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const splitCsvLine = (line: string): string[] => {
    const out: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    out.push(current.trim());
    return out;
  };

  const parseRawCsvContent = (text: string) => {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length < 2) {
      setParsedCsvItems([]);
      return;
    }

    const headerCols = splitCsvLine(lines[0]).map(h => h.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
    const results: {
      item: Omit<InventoryItem, 'id'>;
      isValid: boolean;
      errors: string[];
    }[] = [];

    const allowedCategories: InventoryItem['category'][] = [
      'Antibiotic', 'Analgesic', 'Antihypertensive', 'Antidiabetic',
      'Antihistamine', 'Antimalarial', 'Antiretroviral', 'TB medicines', 'Contraceptive',
      'Gastrointestinal', 'IV Fluid', 'Vitamins and supplements', 'Topicals', 'Supplies', 'Other'
    ];

    const usedCodesInBatch = new Set<string>(inventory.map(i => i.code.toLowerCase()));
    const todayStart = new Date(new Date().toDateString());

    const mapCategory = (catVal: string): InventoryItem['category'] => {
      if (!catVal) return 'Other';
      const lower = catVal.trim().toLowerCase();
      const exact = allowedCategories.find(c => c.toLowerCase() === lower);
      if (exact) return exact;
      if (lower.includes('antibio')) return 'Antibiotic';
      if (lower.includes('analg') || lower.includes('pain')) return 'Analgesic';
      if (lower.includes('hyper')) return 'Antihypertensive';
      if (lower.includes('diab')) return 'Antidiabetic';
      if (lower.includes('histam') || lower.includes('allergy')) return 'Antihistamine';
      if (lower.includes('malaria')) return 'Antimalarial';
      if (lower.includes('retrovir') || lower === 'art' || lower === 'arv') return 'Antiretroviral';
      if (lower.includes('tb') || lower.includes('tubercul')) return 'TB medicines';
      if (lower.includes('contracep') || lower.includes('family plan')) return 'Contraceptive';
      if (lower.includes('gastro') || lower.includes('antacid')) return 'Gastrointestinal';
      if (lower.includes('fluid') || lower.includes('electrolyte')) return 'IV Fluid';
      if (lower.includes('vitamin') || lower.includes('supplem')) return 'Vitamins and supplements';
      if (lower.includes('topical') || lower.includes('cream') || lower.includes('ointment')) return 'Topicals';
      if (lower.includes('supply') || lower.includes('supplies') || lower.includes('consumable')) return 'Supplies';
      return 'Other';
    };

    for (let i = 1; i < lines.length; i++) {
      const rawLine = lines[i];
      if (!rawLine) continue;

      const cols = splitCsvLine(rawLine).map(c => c.trim().replace(/^["']|["']$/g, ''));
      if (cols.length === 0 || cols.every(c => c === '')) continue;

      const errors: string[] = [];

      const getCol = (keyCandidates: string[], fallbackIdx?: number): string => {
        for (const cand of keyCandidates) {
          const idx = headerCols.findIndex(h => h === cand || h.includes(cand));
          if (idx !== -1 && cols[idx] !== undefined) return cols[idx].trim();
        }
        if (fallbackIdx !== undefined && cols[fallbackIdx] !== undefined) {
          return cols[fallbackIdx].trim();
        }
        return '';
      };

      const name = getCol(['drugname', 'itemname', 'name'], 2);
      const rawCode = getCol(['itemcode', 'drugcode', 'code'], 0);
      const genericName = getCol(['genericname', 'generic', 'activeingredient'], 3);
      const category = mapCategory(getCol(['category'], 1));
      const dosageForm = getCol(['dosageform', 'form'], 4) || 'Tablet';
      const strengthVal = getCol(['strengthvalue', 'strengthval', 'strength'], 5);
      const strengthUnit = getCol(['strengthunit'], 6) || 'mg';
      const concentrationVal = getCol(['concentration', 'concentrationmgml', 'concmgml'], 7);
      const unitsPerPackVal = getCol(['unitsperpack', 'packsize'], 8);
      const containerSizeVal = getCol(['containersize', 'containersizeml', 'containerml', 'size'], 9);
      const rawUom = getCol(['dispensinguom', 'dispensingunit', 'uom', 'unit'], 10);
      const dispensingUoM = rawUom || DOSAGE_FORM_UOM[dosageForm] || 'Tablets';
      const route = getCol(['route'], 11) || 'Oral (PO)';

      const bulkStr = getCol(['bulkroomqty', 'currentstockqty', 'bulkstock', 'bulkroom', 'currentstock'], 12);
      const bulkParsed = bulkStr !== '' ? parseFloat(bulkStr) : 0;
      const bulkStockVal = !isNaN(bulkParsed) && bulkParsed >= 0 ? bulkParsed : 0;

      const dispStr = getCol(['dispensaryqty', 'dispensarystock', 'dispstock', 'dispensary'], 13);
      const dispParsed = dispStr !== '' ? parseFloat(dispStr) : 0;
      const dispensaryStockVal = !isNaN(dispParsed) && dispParsed >= 0 ? dispParsed : 0;

      const minStr = getCol(['reorderat', 'reorderlevel', 'minthreshold', 'threshold'], 14);
      const minParsed = minStr !== '' ? parseFloat(minStr) : 50;
      const minThresholdVal = !isNaN(minParsed) && minParsed >= 0 ? minParsed : 50;

      const costStr = getCol(['unitcost', 'costprice', 'cost'], 15);
      const costParsed = costStr !== '' ? parseFloat(costStr) : 0;
      const unitCostVal = !isNaN(costParsed) && costParsed >= 0 ? costParsed : 0;

      const priceStr = getCol(['cashprice', 'sellingprice', 'unitprice', 'price'], 16);
      const priceParsed = priceStr !== '' ? parseFloat(priceStr) : 0;
      const unitPriceVal = !isNaN(priceParsed) && priceParsed >= 0 ? priceParsed : 0;

      const supplier = getCol(['supplier', 'vendor'], 17);
      const batchNo = getCol(['batchlot', 'batchno', 'batchnumber', 'batch'], 18);
      const expiryDate = getCol(['expirydate', 'expiry', 'expdate'], 19);

      const prescStr = getCol(['prescribable'], 20);
      const prescribable = prescStr ? !['n', 'no', 'false', '0'].includes(prescStr.toLowerCase()) : true;

      const indication = getCol(['indication', 'indications'], 21);
      const dosageGuide = getCol(['standarddosage', 'dosageguide', 'dosagereference', 'dosage'], 22);
      const composition = getCol(['composition', 'activeingredients', 'ingredients'], 23);
      const interactions = getCol(['possibleinteractions', 'interactions', 'druginteractions'], 24);

      const insuranceTariffs: Record<string, number> = {};
      activeInsuranceProviders.forEach(provider => {
        const pCode = provider.code.toLowerCase().replace(/[^a-z0-9]/g, '');
        const pName = provider.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        const tariffStr = getCol([
          `tariff${pCode}`,
          `${pCode}price`,
          `scheme${pCode}`,
          pCode,
          `tariff${pName}`,
          `${pName}price`
        ]);
        if (tariffStr !== '') {
          const parsedTariff = parseFloat(tariffStr);
          if (!isNaN(parsedTariff) && parsedTariff >= 0) {
            insuranceTariffs[provider.id] = Math.round(parsedTariff);
          }
        }
      });

      if (!name.trim()) {
        errors.push('Drug name is required');
      }
      if (costStr !== '' && (isNaN(costParsed) || costParsed < 0)) {
        errors.push('Unit cost cannot be negative');
      }
      if (priceStr !== '' && (isNaN(priceParsed) || priceParsed < 0)) {
        errors.push('Cash price cannot be negative');
      }
      if (!dispensingUoM.trim()) {
        errors.push('Dispensing unit is required');
      }
      if (expiryDate) {
        const expDate = new Date(expiryDate);
        if (!isNaN(expDate.getTime()) && expDate < todayStart) {
          errors.push(`Expired (${expiryDate})`);
        }
      }

      let code = rawCode.trim();
      if (code) {
        if (usedCodesInBatch.has(code.toLowerCase())) {
          errors.push(`Duplicate item code "${code}"`);
        } else {
          usedCodesInBatch.add(code.toLowerCase());
        }
      } else {
        code = generateDrugSerialCode(name, category, usedCodesInBatch);
        usedCodesInBatch.add(code.toLowerCase());
      }

      results.push({
        item: {
          name: name.trim(),
          code,
          genericName: genericName.trim() || undefined,
          category,
          dosageForm: dosageForm.trim() || undefined,
          strengthValue: strengthVal.trim() || undefined,
          strengthUnit: strengthUnit.trim() || undefined,
          concentration: concentrationVal ? parseFloat(concentrationVal) || concentrationVal : undefined,
          unitsPerPack: unitsPerPackVal ? parseInt(unitsPerPackVal, 10) || undefined : undefined,
          containerSize: containerSizeVal ? parseFloat(containerSizeVal) || undefined : undefined,
          dispensingUnit: dispensingUoM.trim(),
          route: route.trim() || 'Oral (PO)',
          unit: dispensingUoM.trim(),
          bulkStock: bulkStockVal,
          dispensaryStock: dispensaryStockVal,
          minThreshold: minThresholdVal,
          costPrice: unitCostVal,
          unitPrice: unitPriceVal,
          supplier: supplier.trim() || undefined,
          batchNumber: batchNo.trim() || undefined,
          expiryDate: expiryDate.trim() || undefined,
          prescribable,
          indication: indication.trim() || undefined,
          dosageGuide: dosageGuide.trim() || undefined,
          composition: composition.trim() || undefined,
          interactions: interactions.trim() || undefined,
          insuranceTariffs: Object.keys(insuranceTariffs).length > 0 ? insuranceTariffs : undefined
        },
        isValid: errors.length === 0,
        errors
      });
    }

    setParsedCsvItems(results);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        setCsvInputText(text);
        parseRawCsvContent(text);
      }
    };
    reader.readAsText(file);
  };

  const handleCommitBulkRegistration = () => {
    const validItems = parsedCsvItems.filter(p => p.isValid).map(p => p.item);
    if (validItems.length === 0) return;

    if (onBulkAddItems) {
      onBulkAddItems(validItems);
    } else {
      validItems.forEach(item => onAddNewItem(item));
    }

    setBulkSuccessMsg(`Successfully registered ${validItems.length} items in bulk into the stock database!`);
    setParsedCsvItems([]);
    setCsvInputText('');
    setTimeout(() => setBulkSuccessMsg(''), 5000);
  };

  const handleCancelEditItem = () => {
    resetAddItemForm(false);
    setFormMsg('');
    onCancelEdit();
  };

  const handleDuplicateLastItem = () => {
    if (!lastSavedItemSnapshot) return;
    resetAddItemForm(false);
    setItemName(lastSavedItemSnapshot.name);
    setItemGenericName(lastSavedItemSnapshot.genericName);
    setItemCategory(lastSavedItemSnapshot.category);
    setItemRoute(lastSavedItemSnapshot.route);
    setItemDosageForm(lastSavedItemSnapshot.dosageForm);
    setItemStrengthUnit(lastSavedItemSnapshot.strengthUnit);
    setIsUomUserEdited(true);
    setItemDispensingUnit(lastSavedItemSnapshot.dispensingUnit);
    setItemSupplier(lastSavedItemSnapshot.supplier);
    setUnitCost(lastSavedItemSnapshot.costPrice);
    setUnitPrice(lastSavedItemSnapshot.unitPrice);
    setMinThreshold(lastSavedItemSnapshot.minThreshold);
    setItemPrescribable(lastSavedItemSnapshot.prescribable);
    setSchemeMarkups(lastSavedItemSnapshot.schemeMarkups);
    setItemCode(generateDrugCode(lastSavedItemSnapshot.name, lastSavedItemSnapshot.category, ''));
    setFormMsg(`Copied from ${lastSavedItemSnapshot.code}. Change the name, strength and stock.`);
    setTimeout(() => {
      itemNameInputRef.current?.focus();
      itemNameInputRef.current?.select();
    }, 0);
  };

  const handleSaveAddItem = (addAnother: boolean) => {
    const errors: Record<string, string> = {};
    const trimmedName = itemName.trim();
    const finalCode = (itemCode.trim() || generateDrugCode(itemName, itemCategory, itemStrengthVal)).trim();
    const finalDispensingUnit = itemDispensingUnit.trim();
    const rawPrice = unitPrice.trim() === '' ? 0 : parseFloat(unitPrice);
    const rawCost = unitCost.trim() === '' ? 0 : parseFloat(unitCost);
    const rawThreshold = minThreshold.trim() === '' ? 50 : parseFloat(minThreshold);
    const parsedPrice = !isNaN(rawPrice) && rawPrice >= 0 ? rawPrice : 0;
    const parsedCost = !isNaN(rawCost) && rawCost >= 0 ? rawCost : 0;
    const parsedThreshold = !isNaN(rawThreshold) && rawThreshold >= 0 ? rawThreshold : 50;

    if (!trimmedName) errors.name = 'Enter the drug name.';
    if (!finalCode) {
      errors.code = 'Enter an item code, or add a name to generate one.';
    } else if (inventory.some(i => i.id !== editingItemId && i.code.toLowerCase() === finalCode.toLowerCase())) {
      errors.code = 'This code is already used. Press Regenerate for a new one.';
    }
    if (!finalDispensingUnit) errors.uom = 'Enter the unit you dispense in.';
    if (unitPrice.trim() !== '' && (isNaN(rawPrice) || rawPrice < 0)) {
      errors.price = 'Cash price cannot be negative (use 0 for bundled items).';
    }
    if (unitCost.trim() !== '' && (isNaN(rawCost) || rawCost < 0)) {
      errors.cost = 'Unit cost cannot be negative.';
    }
    if (expiryStatus?.type === 'error') errors.expiry = 'Fix the expiry date.';

    setAddItemFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      if (errors.name) itemNameInputRef.current?.focus();
      return;
    }

    const cleanedNewTariffs: Record<string, number> = {};
    activeInsuranceProviders.forEach(provider => {
      const ovRaw = newItemInsuranceTariffs[provider.id];
      const hasOverride = ovRaw !== undefined && ovRaw !== '' && !isNaN(Number(ovRaw));
      const markupRaw = schemeMarkups[provider.id];
      const markupPct = markupRaw !== undefined && markupRaw !== '' && !isNaN(Number(markupRaw))
        ? Number(markupRaw)
        : provider.defaultMarkupPercent;

      if (hasOverride) {
        cleanedNewTariffs[provider.id] = Math.max(0, Math.round(Number(ovRaw)));
      } else if (parsedPrice > 0 && markupPct !== provider.defaultMarkupPercent) {
        cleanedNewTariffs[provider.id] = Math.round(parsedPrice * (1 + markupPct / 100));
      }
    });

    const itemPayload: Omit<InventoryItem, 'id'> = {
      name: trimmedName,
      code: finalCode,
      genericName: itemGenericName.trim() || undefined,
      category: itemCategory,
      dosageForm: itemDosageForm.trim() || undefined,
      strengthValue: itemStrengthVal.trim() || undefined,
      strengthUnit: itemStrengthUnit.trim() || undefined,
      concentration: itemConcentration ? parseFloat(itemConcentration) || itemConcentration : undefined,
      unitsPerPack: itemUnitsPerPack ? parseInt(itemUnitsPerPack, 10) || undefined : undefined,
      containerSize: itemContainerSize ? parseFloat(itemContainerSize) || undefined : undefined,
      dispensingUnit: finalDispensingUnit,
      route: itemRoute.trim() || 'Oral (PO)',
      unit: finalDispensingUnit,
      bulkStock: Math.max(0, parseFloat(bulkStock) || 0),
      dispensaryStock: Math.max(0, parseFloat(dispensaryStock) || 0),
      minThreshold: parsedThreshold,
      costPrice: parsedCost,
      unitPrice: parsedPrice,
      supplier: itemSupplier.trim() || undefined,
      batchNumber: itemBatchNo.trim() || undefined,
      expiryDate: itemExpiryDate.trim() || undefined,
      prescribable: itemPrescribable,
      indication: itemIndication.trim() || undefined,
      dosageGuide: itemDosageGuide.trim() || undefined,
      composition: itemComposition.trim() || undefined,
      interactions: itemInteractions.trim() || undefined,
      insuranceTariffs: Object.keys(cleanedNewTariffs).length > 0 ? cleanedNewTariffs : undefined
    };

    if (editingItemId) {
      const existing = inventory.find(i => i.id === editingItemId);
      if (onUpdateInventoryItem && existing) {
        onUpdateInventoryItem({
          ...existing,
          ...itemPayload,
          id: editingItemId
        });
      }
      resetAddItemForm(false);
      onItemUpdated(`Updated "${trimmedName}" (${finalCode}) successfully.`);
      return;
    }

    onAddNewItem(itemPayload);

    setLastSavedItemSnapshot({
      name: trimmedName,
      genericName: itemGenericName.trim(),
      category: itemCategory,
      route: itemRoute,
      dosageForm: itemDosageForm,
      strengthUnit: itemStrengthUnit,
      dispensingUnit: finalDispensingUnit,
      supplier: itemSupplier.trim(),
      costPrice: unitCost,
      unitPrice,
      minThreshold,
      prescribable: itemPrescribable,
      schemeMarkups: { ...schemeMarkups },
      code: finalCode
    });

    setSavedThisSessionCount(prev => prev + 1);
    setFormMsg(`Saved ${trimmedName} (${finalCode})`);
    resetAddItemForm(true);
    if (!addAnother) {
      addItemFormTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(() => setFormMsg(''), 5000);
  };

  const handleAddItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSaveAddItem(false);
  };

  return (
    <div ref={addItemFormTopRef} className="space-y-3">
      {/* Header and Sub-mode Switcher */}
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            {editingItemId ? (
              <Edit3 className="w-4 h-4 text-[#7c5cf0]" />
            ) : (
              <PlusCircle className="w-4 h-4 text-[#7c5cf0]" />
            )}
            <h3 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-base font-headline">
              {editingItemId ? 'Edit stock item' : 'Add stock item'}
            </h3>
            {editingItemId && (
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#7c5cf0]/10 text-[#7c5cf0] dark:text-[#a894ff] border border-[#7c5cf0]/25">
                {editingItemId}
              </span>
            )}
          </div>
          <p className="text-xs text-[#686f94] dark:text-[#9ea5cc] mt-0.5 font-body">
            {editingItemId
              ? 'Update item details, stock balances, supplier, or insurance scheme tariffs and save changes.'
              : 'Fields change to match the dosage form. Stock entered here is recorded as the opening balance for each location.'}
          </p>
        </div>

        {/* Sub Mode Toggle Pills (or Cancel Edit when editing) */}
        {editingItemId ? (
          <Button type="button" variant="outline" onClick={handleCancelEditItem}>
            <X className="w-3.5 h-3.5 mr-1" />
            Cancel edit
          </Button>
        ) : (
          <div className="flex items-center gap-1.5 p-1 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-xl border border-[#d9dcee] dark:border-[#2c3262] shrink-0">
            <button
              type="button"
              onClick={() => setRegisterSubMode('single')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                registerSubMode === 'single'
                  ? 'bg-[#7c5cf0] text-white shadow-2xs'
                  : 'text-[#686f94] dark:text-[#9ea5cc] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Single Drug Form</span>
            </button>

            <button
              type="button"
              onClick={() => setRegisterSubMode('bulk')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                registerSubMode === 'bulk'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-[#686f94] dark:text-[#9ea5cc] hover:text-emerald-600 dark:hover:text-emerald-400'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Bulk CSV Upload</span>
            </button>
          </div>
        )}
      </div>

      {/* SINGLE MODE FORM */}
      {registerSubMode === 'single' && (
        <div className="space-y-3">
          {formMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-2 font-medium">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{formMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setFormMsg('')}
                className="text-emerald-700 dark:text-emerald-300 hover:opacity-75 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <form onSubmit={handleAddItemSubmit} noValidate className="space-y-3">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
              {/* LEFT COLUMN (Item details + Insurance scheme prices) */}
              <div className="lg:col-span-8 flex flex-col gap-3">
                {/* Card 1: Item details */}
                <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs p-4 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-[#d9dcee] dark:border-[#2c3262]">
                    <span className="text-xs font-bold text-[#1a1d33] dark:text-[#e8eaf6] uppercase tracking-wider font-headline">
                      Item details
                    </span>
                    <span className="text-[11px] text-[#686f94] dark:text-[#9ea5cc] font-body">
                      {SOLID_DOSAGE_FORMS.includes(itemDosageForm)
                        ? 'Showing pack size'
                        : LIQUID_DOSAGE_FORMS.includes(itemDosageForm)
                          ? 'Showing volume and concentration'
                          : ''}
                    </span>
                  </div>

                  <div className="grid grid-cols-12 gap-2.5 items-start">
                    {/* Drug name */}
                    <div className="col-span-12 sm:col-span-5">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Drug name (brand or display) <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        ref={itemNameInputRef}
                        type="text"
                        placeholder="e.g. Amoxil 500mg Capsules"
                        autoComplete="off"
                        value={itemName}
                        onChange={(e) => handleItemNameChange(e.target.value)}
                        className={addItemFieldErrors.name ? 'border-rose-500 focus:ring-rose-500' : ''}
                      />
                      {addItemFieldErrors.name && (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">{addItemFieldErrors.name}</p>
                      )}
                    </div>

                    {/* Generic name */}
                    <div className="col-span-12 sm:col-span-4">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Generic name
                      </label>
                      <Input
                        type="text"
                        list="inventory-generics-datalist"
                        placeholder="e.g. Amoxicillin"
                        autoComplete="off"
                        value={itemGenericName}
                        onChange={(e) => setItemGenericName(e.target.value)}
                      />
                      <datalist id="inventory-generics-datalist">
                        {genericSuggestions.map(g => (
                          <option key={g} value={g} />
                        ))}
                      </datalist>
                    </div>

                    {/* Item code */}
                    <div className="col-span-12 sm:col-span-3">
                      <div className="flex items-center justify-between mb-0.5">
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          Item code <span className="text-rose-500">*</span>
                        </label>
                        <span
                          className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded ${
                            isCodeUserEdited
                              ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                              : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {isCodeUserEdited ? 'Manual' : 'Auto'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Input
                          type="text"
                          placeholder="Auto-generated"
                          value={itemCode}
                          onChange={(e) => {
                            const val = e.target.value;
                            setItemCode(val);
                            setIsCodeUserEdited(val.trim() !== '');
                            if (addItemFieldErrors.code) {
                              setAddItemFieldErrors(prev => ({ ...prev, code: '' }));
                            }
                          }}
                          className={`font-mono font-bold ${addItemFieldErrors.code ? 'border-rose-500 focus:ring-rose-500' : ''}`}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleRegenerateCode}
                          title="Regenerate code"
                          className="px-2 shrink-0"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                      {addItemFieldErrors.code && (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">{addItemFieldErrors.code}</p>
                      )}
                    </div>

                    {/* Category */}
                    <div className="col-span-6 sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Category
                      </label>
                      <Select
                        value={itemCategory}
                        onChange={(e) => handleCategoryChange(e.target.value as InventoryItem['category'])}
                      >
                        <option value="Antibiotic">Antibiotics</option>
                        <option value="Analgesic">Analgesics</option>
                        <option value="Antimalarial">Antimalarials</option>
                        <option value="Antiretroviral">Antiretrovirals</option>
                        <option value="TB medicines">TB medicines</option>
                        <option value="Antihypertensive">Antihypertensives</option>
                        <option value="Antidiabetic">Antidiabetics</option>
                        <option value="Antihistamine">Antihistamines</option>
                        <option value="Contraceptive">Contraceptives</option>
                        <option value="Gastrointestinal">Gastrointestinal</option>
                        <option value="IV Fluid">IV Fluids</option>
                        <option value="Vitamins and supplements">Vitamins and supplements</option>
                        <option value="Topicals">Topicals</option>
                        <option value="Supplies">Consumables / Supplies</option>
                        <option value="Other">Other</option>
                      </Select>
                    </div>

                    {/* Dosage form */}
                    <div className="col-span-6 sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Dosage form
                      </label>
                      <Select
                        value={itemDosageForm}
                        onChange={(e) => handleDosageFormChange(e.target.value)}
                      >
                        <option value="Tablet">Tablet</option>
                        <option value="Capsule">Capsule</option>
                        <option value="Sachet">Sachet</option>
                        <option value="Syrup">Syrup</option>
                        <option value="Suspension">Suspension</option>
                        <option value="Injection">Injection</option>
                        <option value="Drops">Drops</option>
                        <option value="Cream / ointment">Cream / ointment</option>
                        <option value="Infusion">Infusion</option>
                        <option value="Inhaler">Inhaler</option>
                        <option value="Suppository">Suppository</option>
                        <option value="Other">Other</option>
                      </Select>
                    </div>

                    {/* Route */}
                    <div className="col-span-6 sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Route
                      </label>
                      <Select
                        value={itemRoute}
                        onChange={(e) => setItemRoute(e.target.value)}
                      >
                        <option value="Oral (PO)">Oral (PO)</option>
                        <option value="Intravenous (IV)">Intravenous (IV)</option>
                        <option value="Intramuscular (IM)">Intramuscular (IM)</option>
                        <option value="Subcutaneous (SC)">Subcutaneous (SC)</option>
                        <option value="Topical">Topical</option>
                        <option value="Inhaled">Inhaled</option>
                        <option value="Rectal">Rectal</option>
                        <option value="Ophthalmic">Ophthalmic</option>
                        <option value="Otic">Otic</option>
                        <option value="Other">Other</option>
                      </Select>
                    </div>

                    {/* Strength */}
                    <div className="col-span-3 sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Strength
                      </label>
                      <Input
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        placeholder="500"
                        value={itemStrengthVal}
                        onChange={(e) => {
                          setItemStrengthVal(e.target.value);
                        }}
                        className="font-mono tabular-nums"
                      />
                    </div>

                    {/* Strength unit */}
                    <div className="col-span-3 sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Unit
                      </label>
                      <Select
                        value={itemStrengthUnit}
                        onChange={(e) => setItemStrengthUnit(e.target.value)}
                        className="font-mono"
                      >
                        <option value="mg">mg</option>
                        <option value="g">g</option>
                        <option value="mcg">mcg</option>
                        <option value="IU">IU</option>
                        <option value="%">%</option>
                        <option value="mg/5ml">mg/5ml</option>
                        <option value="mg/ml">mg/ml</option>
                        <option value="mL">mL</option>
                      </Select>
                    </div>

                    {/* Conditional Solid: Units per pack */}
                    {SOLID_DOSAGE_FORMS.includes(itemDosageForm) && (
                      <div className="col-span-6 sm:col-span-3">
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                          Units per pack
                        </label>
                        <Input
                          type="number"
                          min="1"
                          inputMode="numeric"
                          placeholder="100"
                          value={itemUnitsPerPack}
                          onChange={(e) => setItemUnitsPerPack(e.target.value)}
                          className="font-mono tabular-nums"
                        />
                      </div>
                    )}

                    {/* Conditional Liquid: Container & Conc */}
                    {LIQUID_DOSAGE_FORMS.includes(itemDosageForm) && (
                      <>
                        <div className="col-span-6 sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                            Container (ml)
                          </label>
                          <Input
                            type="number"
                            min="0"
                            step="any"
                            inputMode="decimal"
                            placeholder="60"
                            value={itemContainerSize}
                            onChange={(e) => setItemContainerSize(e.target.value)}
                            className="font-mono tabular-nums"
                          />
                        </div>
                        <div className="col-span-6 sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                            Conc. (mg/ml)
                          </label>
                          <Input
                            type="number"
                            min="0"
                            step="any"
                            inputMode="decimal"
                            placeholder="25"
                            value={itemConcentration}
                            onChange={(e) => setItemConcentration(e.target.value)}
                            className="font-mono tabular-nums"
                          />
                        </div>
                      </>
                    )}

                    {/* Dispensing unit */}
                    <div className="col-span-6 sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Dispensing unit <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        type="text"
                        list="inventory-uom-datalist"
                        placeholder="Tablets"
                        value={itemDispensingUnit}
                        onChange={(e) => {
                          setIsUomUserEdited(true);
                          setItemDispensingUnit(e.target.value);
                          if (addItemFieldErrors.uom) {
                            setAddItemFieldErrors(prev => ({ ...prev, uom: '' }));
                          }
                        }}
                        className={addItemFieldErrors.uom ? 'border-rose-500 focus:ring-rose-500' : ''}
                      />
                      <datalist id="inventory-uom-datalist">
                        <option value="Tablets" />
                        <option value="Capsules" />
                        <option value="Sachets" />
                        <option value="Bottles" />
                        <option value="Vials" />
                        <option value="Tubes" />
                        <option value="Packs" />
                        <option value="Bags" />
                      </datalist>
                      {addItemFieldErrors.uom && (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">{addItemFieldErrors.uom}</p>
                      )}
                    </div>

                    {/* Prescribable checkbox */}
                    <div className="col-span-6 sm:col-span-3 self-end">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                        <input
                          type="checkbox"
                          checked={itemPrescribable}
                          onChange={(e) => setItemPrescribable(e.target.checked)}
                          className="w-4 h-4 text-purple-600 rounded border-slate-300 dark:border-slate-600 focus:ring-purple-500 cursor-pointer"
                        />
                        <span className="truncate">Prescribable</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Card 2: Insurance scheme prices */}
                <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs p-4 space-y-2.5 flex-1">
                  <div className="flex items-center justify-between pb-2 border-b border-[#d9dcee] dark:border-[#2c3262]">
                    <span className="text-xs font-bold text-[#7c5cf0] dark:text-[#a894ff] uppercase tracking-wider flex items-center gap-1.5 font-headline">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#7c5cf0]" />
                      Insurance scheme prices
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-[#686f94] dark:text-[#9ea5cc]">
                      {activeInsuranceProviders.length} active {activeInsuranceProviders.length === 1 ? 'scheme' : 'schemes'}
                    </span>
                  </div>

                  {activeInsuranceProviders.length === 0 ? (
                    <p className="text-xs text-[#686f94] dark:text-[#9ea5cc] py-2">
                      No active insurance or microfinance schemes configured yet. Configure schemes under Clinic Settings → Insurance &amp; Tariffs.
                    </p>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs border-collapse">
                          <thead>
                            <tr className="text-left text-[11px] font-semibold text-[#686f94] dark:text-[#9ea5cc] border-b border-[#d9dcee] dark:border-[#2c3262]">
                              <th className="py-1 pr-2">Scheme</th>
                              <th className="py-1 px-2">Markup %</th>
                              <th className="py-1 px-2">Auto price</th>
                              <th className="py-1 px-2">Override ({currency})</th>
                              <th className="py-1 pl-2 text-right">Final</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                            {activeInsuranceProviders.map(provider => {
                              const parsedBase = parseFloat(unitPrice);
                              const base = !isNaN(parsedBase) && parsedBase >= 0 ? parsedBase : 0;
                              const markupStr = schemeMarkups[provider.id] ?? String(provider.defaultMarkupPercent);
                              const markupPct = parseFloat(markupStr);
                              const effectiveMarkup = isNaN(markupPct) ? provider.defaultMarkupPercent : markupPct;
                              const autoPrice = base > 0 ? Math.round(base * (1 + effectiveMarkup / 100)) : 0;
                              const ovRaw = newItemInsuranceTariffs[provider.id];
                              const hasOverride = ovRaw !== undefined && ovRaw !== '' && !isNaN(Number(ovRaw));
                              const finalPrice = hasOverride ? Math.max(0, Math.round(Number(ovRaw))) : autoPrice;

                              return (
                                <tr key={provider.id}>
                                  <td className="py-1.5 pr-2 font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                                    {provider.name}
                                    <span className="ml-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold">
                                      {provider.code}
                                    </span>
                                  </td>
                                  <td className="py-1.5 px-2">
                                    <input
                                      type="number"
                                      min={0}
                                      step="any"
                                      value={markupStr}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setSchemeMarkups(prev => ({ ...prev, [provider.id]: val }));
                                      }}
                                      className="w-20 h-7 px-2 text-xs font-mono tabular-nums rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-purple-500"
                                    />
                                  </td>
                                  <td className="py-1.5 px-2 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                                    {base > 0 ? autoPrice.toLocaleString('en-US') : '0'}
                                  </td>
                                  <td className="py-1.5 px-2">
                                    <input
                                      type="number"
                                      min={0}
                                      step="any"
                                      placeholder="Auto"
                                      value={ovRaw ?? ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setNewItemInsuranceTariffs(prev => ({ ...prev, [provider.id]: val }));
                                      }}
                                      className="w-24 h-7 px-2 text-xs font-mono tabular-nums rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-purple-500"
                                    />
                                  </td>
                                  <td className="py-1.5 pl-2 text-right font-mono tabular-nums whitespace-nowrap">
                                    <strong className="text-slate-900 dark:text-slate-100">
                                      {finalPrice.toLocaleString('en-US')}
                                    </strong>
                                    {hasOverride && (
                                      <span className="ml-1 text-[10px] text-amber-600 dark:text-amber-400 font-sans font-semibold">
                                        overridden
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-purple-100 dark:border-purple-900/50 text-xs text-slate-500 dark:text-slate-400">
                        <label htmlFor="bulk-scheme-markup" className="text-xs">
                          One markup for all schemes
                        </label>
                        <input
                          id="bulk-scheme-markup"
                          type="number"
                          min={0}
                          inputMode="decimal"
                          placeholder="%"
                          value={bulkSchemeMarkup}
                          onChange={(e) => setBulkSchemeMarkup(e.target.value)}
                          className="w-16 h-7 px-2 text-xs font-mono tabular-nums rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-purple-500"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (bulkSchemeMarkup === '') return;
                            const next: Record<string, string> = {};
                            activeInsuranceProviders.forEach(p => {
                              next[p.id] = bulkSchemeMarkup;
                            });
                            setSchemeMarkups(next);
                          }}
                        >
                          Apply
                        </Button>
                        <span className="text-[11px]">Leave override empty to use the auto price.</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Card 3: Clinical Reference / Prescription Assist (Optional) */}
                <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setShowClinicalRefSection(prev => !prev)}
                      className="flex items-center gap-1.5 text-xs font-bold text-[#7c5cf0] dark:text-[#a894ff] uppercase tracking-wider font-headline cursor-pointer bg-transparent border-0 p-0"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#7c5cf0]" />
                      <span>Clinical Reference / Prescription Assist (Optional)</span>
                      {showClinicalRefSection ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {(() => {
                      const g = itemGenericName.trim().toLowerCase();
                      const match = g
                        ? inventory.find(
                            i =>
                              i.id !== editingItemId &&
                              (i.genericName || '').trim().toLowerCase() === g &&
                              (i.indication || i.dosageGuide || i.composition || i.interactions)
                          )
                        : undefined;
                      if (!match) return null;
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setItemIndication(match.indication || '');
                            setItemDosageGuide(match.dosageGuide || '');
                            setItemComposition(match.composition || '');
                            setItemInteractions(match.interactions || '');
                            setShowClinicalRefSection(true);
                          }}
                          className="text-[11px] font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer bg-transparent border-0"
                        >
                          Copy from "{match.name}"
                        </button>
                      );
                    })()}
                  </div>

                  {showClinicalRefSection && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262]">
                      <div>
                        <label className="block text-[11px] font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase tracking-[0.04em] mb-1">
                          Indication
                        </label>
                        <textarea
                          rows={2}
                          value={itemIndication}
                          onChange={(e) => setItemIndication(e.target.value)}
                          placeholder="e.g. Bacterial respiratory, ENT, and urinary tract infections"
                          className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-slate-900 dark:text-slate-100 focus:outline-purple-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase tracking-[0.04em] mb-1">
                          Standard Dosage
                        </label>
                        <textarea
                          rows={2}
                          value={itemDosageGuide}
                          onChange={(e) => setItemDosageGuide(e.target.value)}
                          placeholder="e.g. Adults: 500mg TDS for 5-7 days; Paeds: 20-40mg/kg/day"
                          className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-slate-900 dark:text-slate-100 focus:outline-purple-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase tracking-[0.04em] mb-1">
                          Composition
                        </label>
                        <textarea
                          rows={2}
                          value={itemComposition}
                          onChange={(e) => setItemComposition(e.target.value)}
                          placeholder="e.g. Amoxicillin trihydrate eq. to 500mg Amoxicillin"
                          className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-slate-900 dark:text-slate-100 focus:outline-purple-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase tracking-[0.04em] mb-1">
                          Possible Interactions
                        </label>
                        <textarea
                          rows={2}
                          value={itemInteractions}
                          onChange={(e) => setItemInteractions(e.target.value)}
                          placeholder="e.g. Warfarin (increased INR), Methotrexate, Oral contraceptives"
                          className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-slate-900 dark:text-slate-100 focus:outline-purple-500"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN (Opening stock & batch + Pricing & supplier) */}
              <div className="lg:col-span-4 flex flex-col gap-3">
                {/* Card 3: Opening stock and batch */}
                <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs p-4 space-y-2.5">
                  <div className="pb-2 border-b border-[#d9dcee] dark:border-[#2c3262]">
                    <span className="text-xs font-bold text-[#1a1d33] dark:text-[#e8eaf6] uppercase tracking-wider font-headline">
                      Opening stock and batch
                    </span>
                  </div>

                  <div className="grid grid-cols-12 gap-2.5 items-start">
                    <div className="col-span-6">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Bulk room
                      </label>
                      <Input
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={bulkStock}
                        onChange={(e) => setBulkStock(e.target.value)}
                        className="font-mono tabular-nums"
                      />
                    </div>

                    <div className="col-span-6">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Dispensary
                      </label>
                      <Input
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={dispensaryStock}
                        onChange={(e) => setDispensaryStock(e.target.value)}
                        className="font-mono tabular-nums"
                      />
                    </div>

                    <div className="col-span-6 self-end">
                      <div className="h-8 px-2.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400 font-semibold">Total</span>
                        <strong className="font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100">
                          {Math.round((parseFloat(bulkStock) || 0) + (parseFloat(dispensaryStock) || 0)).toLocaleString('en-US')}
                        </strong>
                      </div>
                    </div>

                    <div className="col-span-6">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Reorder at
                      </label>
                      <Input
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={minThreshold}
                        onChange={(e) => setMinThreshold(e.target.value)}
                        className="font-mono tabular-nums"
                      />
                    </div>

                    <div className="col-span-6">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Batch / lot
                      </label>
                      <Input
                        type="text"
                        placeholder="B-2026-A"
                        value={itemBatchNo}
                        onChange={(e) => setItemBatchNo(e.target.value)}
                        className="font-mono"
                      />
                    </div>

                    <div className="col-span-6">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Expiry
                      </label>
                      <Input
                        type="date"
                        value={itemExpiryDate}
                        onChange={(e) => {
                          setItemExpiryDate(e.target.value);
                          if (addItemFieldErrors.expiry) {
                            setAddItemFieldErrors(prev => ({ ...prev, expiry: '' }));
                          }
                        }}
                        className={`font-mono ${expiryStatus?.type === 'error' || addItemFieldErrors.expiry ? 'border-rose-500 focus:ring-rose-500' : ''}`}
                      />
                    </div>
                  </div>

                  {((parseFloat(bulkStock) || 0) + (parseFloat(dispensaryStock) || 0)) > 0 &&
                    ((parseFloat(bulkStock) || 0) + (parseFloat(dispensaryStock) || 0)) <= (parseFloat(minThreshold) || 0) && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Opening stock is already at or below this level.
                    </p>
                  )}

                  {expiryStatus && (
                    <p
                      className={`text-[11px] font-medium ${
                        expiryStatus.type === 'error'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {expiryStatus.text}
                    </p>
                  )}
                </div>

                {/* Card 4: Pricing and supplier */}
                <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs p-4 space-y-2.5 flex-1">
                  <div className="pb-2 border-b border-[#d9dcee] dark:border-[#2c3262]">
                    <span className="text-xs font-bold text-[#7c5cf0] dark:text-[#a894ff] uppercase tracking-wider font-headline">
                      Pricing and supplier
                    </span>
                  </div>

                  <div className="grid grid-cols-12 gap-2.5 items-start">
                    <div className="col-span-6">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Unit cost ({currency})
                      </label>
                      <Input
                        type="number"
                        min={0}
                        step="any"
                        inputMode="decimal"
                        placeholder="0"
                        value={unitCost}
                        onChange={(e) => {
                          setUnitCost(e.target.value);
                          if (addItemFieldErrors.cost) {
                            setAddItemFieldErrors(prev => ({ ...prev, cost: '' }));
                          }
                        }}
                        className={`font-mono tabular-nums ${addItemFieldErrors.cost ? 'border-rose-500 focus:ring-rose-500' : ''}`}
                      />
                      {addItemFieldErrors.cost && (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">{addItemFieldErrors.cost}</p>
                      )}
                    </div>

                    <div className="col-span-6">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Cash price ({currency})
                      </label>
                      <Input
                        type="number"
                        min={0}
                        step="any"
                        inputMode="decimal"
                        placeholder="0 (Bundled)"
                        value={unitPrice}
                        onChange={(e) => {
                          setUnitPrice(e.target.value);
                          if (addItemFieldErrors.price) {
                            setAddItemFieldErrors(prev => ({ ...prev, price: '' }));
                          }
                        }}
                        className={`font-mono tabular-nums ${addItemFieldErrors.price ? 'border-rose-500 focus:ring-rose-500' : ''}`}
                      />
                      {addItemFieldErrors.price && (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">{addItemFieldErrors.price}</p>
                      )}
                    </div>

                    <div className="col-span-12">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                        <input
                          type="checkbox"
                          checked={unitPrice === '0' && (unitCost === '0' || unitCost === '')}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setUnitCost('0');
                              setUnitPrice('0');
                              setAddItemFieldErrors(prev => ({ ...prev, price: '', cost: '' }));
                            } else {
                              setUnitPrice('');
                            }
                          }}
                          className="w-4 h-4 text-purple-600 rounded border-slate-300 dark:border-slate-600 focus:ring-purple-500 cursor-pointer shrink-0"
                        />
                        <span>Bundled / No separate charge (0 {currency}, e.g. ARVs)</span>
                      </label>
                    </div>

                    <div className="col-span-12">
                      <span className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Margin
                      </span>
                      <div className="min-h-8 flex flex-wrap items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">
                        <strong className="font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100">
                          {marginSummary.pctText}
                        </strong>
                        {marginSummary.text && (
                          <span
                            className={
                              marginSummary.tone === 'error'
                                ? 'text-rose-600 dark:text-rose-400 font-medium'
                                : marginSummary.tone === 'ok'
                                  ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                  : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            {marginSummary.text}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="col-span-12">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-0.5">
                        Supplier
                      </label>
                      <Input
                        type="text"
                        list="inventory-suppliers-datalist"
                        placeholder="Choose or type a supplier"
                        autoComplete="off"
                        value={itemSupplier}
                        onChange={(e) => setItemSupplier(e.target.value)}
                      />
                      <datalist id="inventory-suppliers-datalist">
                        {supplierSuggestions.map(s => (
                          <option key={s} value={s} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs text-[#686f94] dark:text-[#9ea5cc] font-body">
                {Object.values(addItemFieldErrors).filter(Boolean).length > 0
                  ? `${Object.values(addItemFieldErrors).filter(Boolean).length} field(s) need attention.`
                  : `${savedThisSessionCount > 0 ? `${savedThisSessionCount} saved this session. ` : ''}Fields marked * are required.`}
              </span>

              <div className="flex flex-wrap items-center gap-2 justify-end">
                {editingItemId ? (
                  <>
                    <Button type="button" variant="outline" onClick={handleCancelEditItem}>
                      <X className="w-3.5 h-3.5 mr-1" />
                      Cancel
                    </Button>
                    <Button type="submit" className="bg-[#7c5cf0] hover:bg-[#6a48e5] text-white">
                      <Check className="w-3.5 h-3.5 mr-1" />
                      Save changes
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!lastSavedItemSnapshot}
                      onClick={handleDuplicateLastItem}
                    >
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      Duplicate last item
                    </Button>

                    <Button type="button" variant="ghost" onClick={() => resetAddItemForm(true)}>
                      <RotateCcw className="w-3.5 h-3.5 mr-1" />
                      Clear form
                    </Button>

                    <Button type="button" variant="outline" onClick={() => handleSaveAddItem(true)}>
                      <PlusCircle className="w-3.5 h-3.5 mr-1" />
                      Save and add another
                    </Button>

                    <Button type="submit" className="bg-[#7c5cf0] hover:bg-[#6a48e5] text-white">
                      <Check className="w-3.5 h-3.5 mr-1" />
                      Save item
                    </Button>
                  </>
                )}
              </div>
            </div>
          </form>
        </div>
      )}

      {/* BULK CSV UPLOAD MODE */}
      {registerSubMode === 'bulk' && (
        <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs p-4 sm:p-5 space-y-5">
          {/* Step 1: Download Specification Template Banner */}
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <h4 className="font-bold text-sm text-emerald-900 dark:text-emerald-200">
                  App Drug Registration CSV Specification
                </h4>
              </div>
              <p className="text-xs text-emerald-800 dark:text-emerald-300">
                Matches all fields on Add Stock Item (plus optional per-scheme <code className="font-mono">Tariff: CODE</code> columns):{' '}
                <code className="font-mono bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 px-1.5 py-0.5 rounded border border-emerald-300 dark:border-slate-700 text-[11px]">
                  Item Code, Category, Drug Name, Generic Name, Dosage Form, Strength Value, Strength Unit, Concentration (mg/mL), Units per Pack, Container Size (mL), Dispensing Unit, Route, Bulk Room Qty, Dispensary Qty, Reorder Level, Unit Cost, Cash Price, Supplier, Batch No, Expiry Date, Prescribable, Indication, Standard Dosage, Composition, Possible Interactions
                </code>
              </p>
            </div>

            <button
              type="button"
              onClick={handleDownloadCsvTemplate}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-2 shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Download Medicines CSV Template</span>
            </button>
          </div>

          {bulkSuccessMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs border border-emerald-200 flex items-center gap-2 font-bold shadow-2xs dark:border-emerald-800 dark:bg-emerald-950/60">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              {bulkSuccessMsg}
            </div>
          )}

          {/* Step 2: CSV File Upload or Paste Box */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* File Dropzone */}
            <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-emerald-500 rounded-2xl p-5 text-center flex flex-col items-center justify-center space-y-2 bg-slate-50 dark:bg-slate-800/40 transition-colors">
              <div className="p-3 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-2xl">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Upload CSV File
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Select a valid medicines .csv file from your computer
                </p>
              </div>
              <label className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer transition-all inline-block mt-2">
                <span>Browse File</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Or Paste CSV Raw Text */}
            <div className="space-y-2 flex flex-col">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Or Paste Raw CSV Data
              </label>
              <textarea
                rows={5}
                placeholder={`Item Code,Category,Drug Name,Generic Name,Dosage Form,Strength Value,Strength Unit,Concentration (mg/mL),Units per Pack,Container Size (mL),Dispensing Unit,Route,Bulk Room Qty,Dispensary Qty,Reorder Level,Unit Cost,Cash Price,Supplier,Batch No,Expiry Date,Prescribable,Indication,Standard Dosage,Composition,Possible Interactions\nAMX-500,Antibiotics,Amoxil 500mg Caps,Amoxicillin,Capsule,500,mg,,100,,Capsules,Oral (PO),2000,200,50,35,80,Medical Stores,BT-2026-A1,2027-12-31,Y,"Bacterial infections","Adults: 500mg TDS 5-7 days","Amoxicillin 500mg","Warfarin, Methotrexate"`}
                value={csvInputText}
                onChange={(e) => {
                  setCsvInputText(e.target.value);
                  parseRawCsvContent(e.target.value);
                }}
                className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-emerald-500 flex-1"
              />
            </div>
          </div>

          {/* Step 3: Parsed Items Preview & Commit */}
          {parsedCsvItems.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 font-sans">
                    CSV Validation Preview ({parsedCsvItems.filter(p => p.isValid).length} Valid / {parsedCsvItems.length} Total)
                  </h4>
                </div>

                <button
                  type="button"
                  disabled={parsedCsvItems.filter(p => p.isValid).length === 0}
                  onClick={handleCommitBulkRegistration}
                  className={`px-5 py-2 rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center gap-2 ${
                    parsedCsvItems.filter(p => p.isValid).length > 0
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Commit {parsedCsvItems.filter(p => p.isValid).length} Valid Items to Stock</span>
                </button>
              </div>

              <div className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-2xs max-h-[350px] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 uppercase">
                      <th className="p-3">Status</th>
                      <th className="p-3">Code</th>
                      <th className="p-3">Drug & Generic Name</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Form & Strength</th>
                      <th className="p-3">Dispense UoM</th>
                      <th className="p-3 text-right">Bulk Qty</th>
                      <th className="p-3 text-right">Disp Qty</th>
                      <th className="p-3 text-right">Cost ({currency})</th>
                      <th className="p-3 text-right">Price ({currency})</th>
                      <th className="p-3">Batch & Expiry</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {parsedCsvItems.map((p, idx) => (
                      <tr key={idx} className={p.isValid ? 'hover:bg-slate-50 dark:hover:bg-slate-800/60' : 'bg-rose-50/50 dark:bg-rose-950/20'}>
                        <td className="p-3">
                          {p.isValid ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              <Check className="w-3 h-3" /> Valid
                            </span>
                          ) : (
                            <div className="space-y-0.5">
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300" title={p.errors.join(', ')}>
                                <AlertCircle className="w-3 h-3" /> Error
                              </span>
                              <div className="text-[10px] text-rose-600 dark:text-rose-400 font-medium leading-tight">
                                {p.errors.join('; ')}
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="p-3 font-mono text-slate-600 dark:text-slate-400 font-bold">{p.item.code}</td>
                        <td className="p-3">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">{p.item.name || <span className="text-rose-500 italic">Missing</span>}</div>
                          {p.item.genericName && (
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 italic">({p.item.genericName})</div>
                          )}
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {p.item.category}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="font-medium text-slate-700 dark:text-slate-300">{p.item.dosageForm || 'Tablet'}</span>
                          {p.item.strengthValue && (
                            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 ml-1">
                              {p.item.strengthValue}{p.item.strengthUnit || 'mg'}
                            </span>
                          )}
                        </td>
                        <td className="p-3 font-mono font-bold text-slate-700 dark:text-slate-300">{p.item.dispensingUnit || p.item.unit}</td>
                        <td className="p-3 text-right font-mono font-bold text-slate-800 dark:text-slate-200">{p.item.bulkStock}</td>
                        <td className="p-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">{p.item.dispensaryStock}</td>
                        <td className="p-3 text-right font-mono text-slate-600 dark:text-slate-400">{p.item.costPrice}</td>
                        <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100">{p.item.unitPrice}</td>
                        <td className="p-3 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                          {p.item.batchNumber && <div>Lot: {p.item.batchNumber}</div>}
                          {p.item.expiryDate && <div>Exp: {p.item.expiryDate}</div>}
                          {!p.item.batchNumber && !p.item.expiryDate && <span className="italic text-slate-400 dark:text-slate-500">-</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
