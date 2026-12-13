import React, { useState, useEffect } from 'react';
import {
  ClinicSettings,
  StaffUser,
  UserRole,
  InventoryItem,
  InsuranceProvider,
  InsuranceProviderType,
  PaymentMethodConfig,
  PaymentMethodCategory,
  DEFAULT_PAYMENT_METHODS,
  ClinicalServiceItem
} from '../types';
import { PrintHeader } from './ClinicLogo';
import { SecurityAuditPanel } from './settings/SecurityAuditPanel';
import { AddClinicalServiceModal, EditTariffRateModal } from './settings/ServiceTariffModals';
import {
  Building2,
  Coins,
  Hash,
  CheckCircle,
  Save,
  Sliders,
  Users,
  UserPlus,
  ShieldCheck,
  Mail,
  Phone,
  Stethoscope,
  HeartPulse,
  TestTube,
  Pill,
  UserCheck,
  Plus,
  Trash2,
  FileText,
  FileSpreadsheet,
  Download,
  Activity,
  Upload,
  Image as ImageIcon,
  Printer,
  ShieldAlert,
  MapPin,
  Tag,
  X,
  KeyRound,
  Eye,
  EyeOff,
  Info,
  Search,
  Edit,
  Scissors,
  CheckCircle2,
  CreditCard,
  Wallet,
  Landmark,
  Smartphone,
  Receipt,
  Check,
  ToggleLeft,
  ToggleRight,
  AlertCircle
} from 'lucide-react';

export type ClinicSettingsTab = 'general' | 'prices' | 'users' | 'catalogues' | 'definitions' | 'insurance' | 'payments';

interface ClinicSettingsViewProps {
  settings: ClinicSettings;
  onSaveSettings: (newSettings: ClinicSettings) => void;
  staffUsers: StaffUser[];
  onAddStaffUser: (newUser: Omit<StaffUser, 'id' | 'joinedDate'>) => void;
  onToggleStaffStatus: (userId: string) => void;
  onResetStaffPassword?: (userId: string, newPassword: string) => void;
  symptomsList?: string[];
  onUpdateSymptomsList?: (newList: string[]) => void;
  diagnosesList?: string[];
  onUpdateDiagnosesList?: (newList: string[]) => void;
  patientIdPrefix: string;
  onUpdatePrefix: (prefix: string) => void;
  inventory?: InventoryItem[];
  onUpdateInventoryItem?: (item: InventoryItem) => void;
  onAddNewItem?: (item: InventoryItem) => void;
  onBulkAddItems?: (items: Omit<InventoryItem, 'id'>[]) => void;
  currency?: string;
  insuranceProviders?: InsuranceProvider[];
  onUpdateInsuranceProviders?: (providers: InsuranceProvider[]) => void;
  paymentMethods?: PaymentMethodConfig[];
  onUpdatePaymentMethods?: (methods: PaymentMethodConfig[]) => void;
  activeSubTab?: ClinicSettingsTab;
  onSubTabChange?: (tab: ClinicSettingsTab) => void;
  onResetClinic?: () => void;
}

const COMMON_CURRENCIES = [
  { code: 'MWK', label: 'MWK (MK)' },
  { code: 'USD', label: 'USD ($)' },
  { code: 'TZS', label: 'TZS' },
];

export const DEFAULT_CONSULTATION_SERVICES: ClinicalServiceItem[] = [];

export const DEFAULT_CLINICAL_PROCEDURES: ClinicalServiceItem[] = [];

const ROLE_LABELS: Record<UserRole, { label: string; bg: string; text: string }> = {
  doctor: { label: 'Medical Doctor', bg: 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800', text: 'text-emerald-700 dark:text-emerald-300' },
  nurse: { label: 'Nurse Triage', bg: 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800', text: 'text-blue-700 dark:text-blue-300' },
  lab_tech: { label: 'Lab Technician', bg: 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800', text: 'text-amber-700 dark:text-amber-300' },
  pharmacist: { label: 'Pharmacist', bg: 'bg-purple-50 dark:bg-purple-950/60 border-purple-200 dark:border-purple-800', text: 'text-purple-700 dark:text-purple-300' },
  billing: { label: 'Billing Cashier', bg: 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800', text: 'text-indigo-700 dark:text-indigo-300' },
  admin: { label: 'Administrator', bg: 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700', text: 'text-slate-800 dark:text-slate-200' }
};

export default function ClinicSettingsView({
  settings,
  onSaveSettings,
  staffUsers,
  onAddStaffUser,
  onToggleStaffStatus,
  onResetStaffPassword,
  symptomsList = [],
  onUpdateSymptomsList,
  diagnosesList = [],
  onUpdateDiagnosesList,
  patientIdPrefix: currentPrefix,
  onUpdatePrefix,
  inventory = [],
  onUpdateInventoryItem,
  onAddNewItem,
  onBulkAddItems,
  currency: activeCurrency = 'MWK',
  insuranceProviders: initialInsuranceProviders = [],
  onUpdateInsuranceProviders,
  paymentMethods: initialPaymentMethods = DEFAULT_PAYMENT_METHODS,
  onUpdatePaymentMethods,
  activeSubTab,
  onSubTabChange,
  onResetClinic
}: ClinicSettingsViewProps) {
  const [internalActiveTab, setInternalActiveTab] = useState<ClinicSettingsTab>('general');
  const rawActiveTab = activeSubTab !== undefined ? activeSubTab : internalActiveTab;
  const activeTab: ClinicSettingsTab = rawActiveTab;

  const setActiveTab = (tab: ClinicSettingsTab) => {
    setInternalActiveTab(tab);
    if (onSubTabChange) {
      onSubTabChange(tab);
    }
  };

  // General Settings state
  const [clinicName, setClinicName] = useState(settings.clinicName || 'MediCore OPD Clinic');
  const [currency, setCurrency] = useState(settings.currency || activeCurrency || 'MWK');
  const [customCurrency, setCustomCurrency] = useState('');
  const [prefixInput, setPrefixInput] = useState(currentPrefix || 'P');
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl || '');
  const [logoPlaceholderType, setLogoPlaceholderType] = useState<'heart' | 'cross' | 'caduceus' | 'shield' | 'hospital'>(
    settings.logoPlaceholderType || 'heart'
  );
  const [clinicAddress, setClinicAddress] = useState(settings.clinicAddress || 'P.O. Box 30201, Capital City, Lilongwe, Malawi');
  const [clinicPhone, setClinicPhone] = useState(settings.clinicPhone || '+265 1 772 000 / +265 999 123 456');
  const [clinicEmail, setClinicEmail] = useState(settings.clinicEmail || 'info@clinic.mw');
  const [clinicTagline, setClinicTagline] = useState(settings.clinicTagline || 'Outpatient & Emergency Medical Center');
  const [consultationFee, setConsultationFee] = useState<string>(
    settings.defaultConsultationFee !== undefined ? settings.defaultConsultationFee.toString() : '1500'
  );
  const [registrationFee, setRegistrationFee] = useState<string>(
    settings.defaultRegistrationFee !== undefined ? settings.defaultRegistrationFee.toString() : '0'
  );

  useEffect(() => {
    if (settings.defaultConsultationFee !== undefined) {
      setConsultationFee(settings.defaultConsultationFee.toString());
    }
    if (settings.defaultRegistrationFee !== undefined) {
      setRegistrationFee(settings.defaultRegistrationFee.toString());
    }
  }, [settings.defaultConsultationFee, settings.defaultRegistrationFee]);


  const [isCustomCurrencyMode, setIsCustomCurrencyMode] = useState(() => {
    return !COMMON_CURRENCIES.some(c => c.code === settings.currency);
  });
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');

  // --- INSURANCE PROVIDERS & TARIFF SCHEMES STATE ---
  const [insuranceProviders, setInsuranceProviders] = useState<InsuranceProvider[]>(() => {
    if (initialInsuranceProviders && initialInsuranceProviders.length > 0) {
      return initialInsuranceProviders;
    }
    return settings.insuranceProviders && settings.insuranceProviders.length > 0
      ? settings.insuranceProviders
      : [];
  });

  useEffect(() => {
    if (initialInsuranceProviders) {
      setInsuranceProviders(initialInsuranceProviders);
    }
  }, [initialInsuranceProviders]);

  
  // Add / Edit Provider Modal State
  const [isProviderModalOpen, setIsProviderModalOpen] = useState(false);
  const [editingProviderId, setEditingProviderId] = useState<string | null>(null);
  const [provName, setProvName] = useState('');
  const [provCode, setProvCode] = useState('');
  const [provType, setProvType] = useState<InsuranceProviderType>('private_insurance');
  const [provMarkup, setProvMarkup] = useState<string>('15');
  const [provCopay, setProvCopay] = useState<string>('10');
  const [provEmail, setProvEmail] = useState('');
  const [provPhone, setProvPhone] = useState('');
  const [provPortal, setProvPortal] = useState('');
  const [provNotes, setProvNotes] = useState('');
  const [provStatus, setProvStatus] = useState<'active' | 'inactive'>('active');


  // ==========================================
  // PRICE CATALOGUES TAB STATE
  // ==========================================
  const [priceSubTab, setPriceSubTab] = useState<'consultations' | 'procedures' | 'labs' | 'inventory'>('consultations');
  const [consultationSearchQuery, setConsultationSearchQuery] = useState('');
  const [procedureSearchQuery, setProcedureSearchQuery] = useState('');
  const [labSearchQuery, setLabSearchQuery] = useState('');
  const [inventorySearchQuery, setInventorySearchQuery] = useState('');
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState<string>('all');

  // Bulk CSV Importer Modal State in Price Catalogues -> Medicines
  const [isBulkCsvModalOpen, setIsBulkCsvModalOpen] = useState(false);
  const [bulkCsvText, setBulkCsvText] = useState('');
  const [bulkCsvItems, setBulkCsvItems] = useState<{
    item: Omit<InventoryItem, 'id'>;
    isValid: boolean;
    errors: string[];
  }[]>([]);
  const [bulkImportSuccessMsg, setBulkImportSuccessMsg] = useState('');

  // Drug code generator helper
  const generateSettingDrugCode = (name: string, category: string, indexOffset: number = 0): string => {
    const cleanName = name.trim().toUpperCase().replace(/[^A-Z0-9\s]/g, '');
    let prefix = 'DRG';
    if (cleanName.length > 0) {
      const words = cleanName.split(/\s+/);
      if (words.length >= 2) {
        prefix = (words[0].slice(0, 2) + words[1].slice(0, 1)).toUpperCase();
      } else if (cleanName.length >= 3) {
        const consonants = cleanName.replace(/[AEIOU]/g, '');
        prefix = (consonants.length >= 3 ? consonants.slice(0, 3) : cleanName.slice(0, 3)).toUpperCase();
      } else {
        prefix = cleanName.slice(0, 3).toUpperCase();
      }
    } else if (category) {
      prefix = category.slice(0, 3).toUpperCase();
    }
    const numMatch = name.match(/\d+/);
    const numPart = numMatch ? numMatch[0] : String(inventory.length + indexOffset + 1).padStart(3, '0');
    return `${prefix}-${numPart}`;
  };

  const handleDownloadMedicinesTemplate = () => {
    const headers = "Category,Drug Name,Generic Name,Dosage Form,Strength Value,Strength Unit,Concentration (mg/mL),Units per Pack,Container Size (mL),Dispensing UoM,Route,Current Stock Qty,Dispensary Stock,Reorder Level,Unit Cost,Selling Price,Supplier,Batch No,Expiry Date,Prescribable\n";
    const sampleRows = [
      "Antibiotic,Amoxil 500mg Caps,Amoxicillin,Capsule,500,mg,,100,,Capsules,Oral,2000,200,50,35,80,Medical Stores,BT-2026-A1,2027-12-31,Y",
      "Analgesic,Panadol Paediatric Syrup 120mg/5mL,Paracetamol,Syrup,120,mg,24,1,100,Bottles,Oral,500,50,30,800,1800,GlaxoSmithKline,BT-2026-B9,2027-08-31,Y",
      "Antihypertensive,Amlodipine 5mg Tabs,Amlodipine Besylate,Tablet,5,mg,,30,,Tablets,Oral,1200,100,30,25,60,Laborex,BT-2025-C4,2028-01-31,Y",
      "Antidiabetic,Metformin 500mg Tabs,Metformin Hydrochloride,Tablet,500,mg,,100,,Tablets,Oral,1500,150,40,20,50,PharmaPlus,BT-2026-D2,2027-11-30,Y",
      "Antihistamine,Cetirizine 10mg Tabs,Cetirizine Hydrochloride,Tablet,10,mg,,100,,Tablets,Oral,800,80,20,15,40,Medisales,BT-2026-E5,2028-06-30,Y",
      "Supplies,Surgical Latex Gloves 7.5,,Gloves,,,,50,,Pairs,Topical,500,100,50,150,350,SurgiCare,BT-2026-F1,2029-05-31,N"
    ].join("\n");

    const blob = new Blob([headers + sampleRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'medicines_catalogue_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const parseMedicinesCsv = (text: string) => {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length < 2) {
      setBulkCsvItems([]);
      return;
    }

    const headerCols = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
    const results: { item: Omit<InventoryItem, 'id'>; isValid: boolean; errors: string[] }[] = [];

    const allowedCategories: InventoryItem['category'][] = [
      'Antibiotic', 'Analgesic', 'Antihypertensive', 'Antidiabetic',
      'Antihistamine', 'Antimalarial', 'Antiretroviral', 'Contraceptive',
      'Gastrointestinal', 'IV Fluid', 'Supplies', 'Other'
    ];

    for (let i = 1; i < lines.length; i++) {
      const rawLine = lines[i];
      if (!rawLine) continue;

      const cols = rawLine.split(',').map(c => c.trim().replace(/^["']|["']$/g, ''));
      if (cols.length === 0 || cols.every(c => c === '')) continue;

      const errors: string[] = [];

      let category: InventoryItem['category'] = 'Other';
      let name = '';
      let genericName = '';
      let dosageForm = 'Tablet';
      let strengthVal = '';
      let strengthUnit = 'mg';
      let concentrationVal = '';
      let unitsPerPackVal = '';
      let containerSizeVal = '';
      let dispensingUoM = 'Tablets';
      let route = 'Oral';
      let bulkStock = 1000;
      let dispensaryStock = 100;
      let minThreshold = 50;
      let unitCostVal = 0;
      let unitPriceVal = 0;
      let supplier = '';
      let batchNo = '';
      let expiryDate = '';
      let prescribable = true;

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

      name = getCol(['drugname', 'itemname', 'name'], 1);
      genericName = getCol(['genericname', 'generic', 'activeingredient'], 2);

      const catVal = getCol(['category'], 0);
      if (catVal) {
        const matched = allowedCategories.find(c => c.toLowerCase() === catVal.toLowerCase());
        if (matched) category = matched;
        else if (catVal.toLowerCase().includes('antibio')) category = 'Antibiotic';
        else if (catVal.toLowerCase().includes('analg') || catVal.toLowerCase().includes('pain')) category = 'Analgesic';
        else if (catVal.toLowerCase().includes('hyper')) category = 'Antihypertensive';
        else if (catVal.toLowerCase().includes('diab')) category = 'Antidiabetic';
        else if (catVal.toLowerCase().includes('histam') || catVal.toLowerCase().includes('allergy')) category = 'Antihistamine';
        else if (catVal.toLowerCase().includes('malaria')) category = 'Antimalarial';
        else if (catVal.toLowerCase().includes('supply') || catVal.toLowerCase().includes('consumable')) category = 'Supplies';
      }

      dosageForm = getCol(['dosageform', 'form'], 3) || 'Tablet';
      strengthVal = getCol(['strengthvalue', 'strengthval', 'strength'], 4);
      strengthUnit = getCol(['strengthunit'], 5) || 'mg';
      concentrationVal = getCol(['concentration', 'concentrationmgml'], 6);
      unitsPerPackVal = getCol(['unitsperpack', 'packsize'], 7);
      containerSizeVal = getCol(['containersize', 'containersizeml', 'size'], 8);
      dispensingUoM = getCol(['dispensinguom', 'dispensingunit', 'uom', 'unit'], 9) || 'Tablets';
      route = getCol(['route'], 10) || 'Oral';

      const bulkStr = getCol(['currentstockqty', 'bulkstock', 'currentstock'], 11);
      if (bulkStr) bulkStock = parseFloat(bulkStr) || 0;

      const dispStr = getCol(['dispensarystock', 'dispstock'], 12);
      if (dispStr) dispensaryStock = parseFloat(dispStr) || 0;

      const minStr = getCol(['reorderlevel', 'minthreshold', 'threshold'], 13);
      if (minStr) minThreshold = parseFloat(minStr) || 50;

      const costStr = getCol(['unitcost', 'costprice', 'cost'], 14);
      if (costStr) unitCostVal = parseFloat(costStr) || 0;

      const priceStr = getCol(['sellingprice', 'unitprice', 'price'], 15);
      if (priceStr) unitPriceVal = parseFloat(priceStr) || 0;

      supplier = getCol(['supplier', 'vendor'], 16);
      batchNo = getCol(['batchno', 'batchnumber', 'batch'], 17);
      expiryDate = getCol(['expirydate', 'expiry', 'expdate'], 18);

      const prescStr = getCol(['prescribable'], 19);
      if (prescStr) {
        prescribable = !['n', 'no', 'false', '0'].includes(prescStr.toLowerCase());
      }

      if (!name.trim()) {
        errors.push("Drug Name is required");
      }

      // Auto-generate item code to avoid manual errors and collisions
      const autoCode = generateSettingDrugCode(name, category, results.length);

      results.push({
        item: {
          name: name.trim(),
          code: autoCode,
          genericName: genericName.trim() || undefined,
          category,
          dosageForm: dosageForm.trim() || undefined,
          strengthValue: strengthVal.trim() || undefined,
          strengthUnit: strengthUnit.trim() || undefined,
          concentration: concentrationVal ? parseFloat(concentrationVal) || concentrationVal : undefined,
          unitsPerPack: unitsPerPackVal ? parseInt(unitsPerPackVal, 10) || undefined : undefined,
          containerSize: containerSizeVal ? parseFloat(containerSizeVal) || undefined : undefined,
          dispensingUnit: dispensingUoM.trim() || 'Tablets',
          route: route.trim() || 'Oral',
          unit: dispensingUoM.trim() || 'Tablets',
          bulkStock,
          dispensaryStock,
          minThreshold,
          costPrice: unitCostVal,
          unitPrice: unitPriceVal,
          supplier: supplier.trim() || undefined,
          batchNumber: batchNo.trim() || undefined,
          expiryDate: expiryDate.trim() || undefined,
          prescribable
        },
        isValid: errors.length === 0,
        errors
      });
    }

    setBulkCsvItems(results);
  };

  const handleCommitBulkMedicines = () => {
    const validItems = bulkCsvItems.filter(p => p.isValid).map(p => p.item);
    if (validItems.length === 0) return;

    if (onBulkAddItems) {
      onBulkAddItems(validItems);
    } else if (onAddNewItem) {
      validItems.forEach((it, idx) => {
        const fullItem: InventoryItem = {
          ...it,
          id: `M-${Date.now().toString().slice(-4)}-${idx}`
        };
        onAddNewItem(fullItem);
      });
    }

    setBulkImportSuccessMsg(`Successfully imported and auto-coded ${validItems.length} medicines into the catalogue!`);
    setBulkCsvItems([]);
    setBulkCsvText('');
    setTimeout(() => {
      setBulkImportSuccessMsg('');
      setIsBulkCsvModalOpen(false);
    }, 2500);
  };

  // Custom Consultations List State — starts EMPTY until user adds items
  const [consultationServices, setConsultationServices] = useState<ClinicalServiceItem[]>(() => {
    if (settings.customConsultationServices && settings.customConsultationServices.length > 0) {
      return settings.customConsultationServices;
    }
    return [];
  });

  // Custom Clinical Procedures List State — starts EMPTY until user adds items
  const [clinicalProcedures, setClinicalProcedures] = useState<ClinicalServiceItem[]>(() => {
    if (settings.customProcedures && settings.customProcedures.length > 0) {
      return settings.customProcedures;
    }
    return [];
  });

  useEffect(() => {
    setConsultationServices(settings.customConsultationServices ?? []);
  }, [settings.customConsultationServices]);

  useEffect(() => {
    setClinicalProcedures(settings.customProcedures ?? []);
  }, [settings.customProcedures]);

  // Modals for Consultation Tariffs
  const [editingConsultationItem, setEditingConsultationItem] = useState<ClinicalServiceItem | null>(null);
  const [editingConsultationPrice, setEditingConsultationPrice] = useState('1500');
  const [editingConsultationTariffs, setEditingConsultationTariffs] = useState<Record<string, string>>({});

  const [isAddConsultationModalOpen, setIsAddConsultationModalOpen] = useState(false);
  const [newConsultName, setNewConsultName] = useState('');
  const [newConsultCode, setNewConsultCode] = useState('');
  const [newConsultPrice, setNewConsultPrice] = useState('1500');
  const [newConsultDesc, setNewConsultDesc] = useState('');

  // Modals for Procedure Tariffs
  const [editingProcedureItem, setEditingProcedureItem] = useState<ClinicalServiceItem | null>(null);
  const [editingProcedurePrice, setEditingProcedurePrice] = useState('1000');
  const [editingProcedureTariffs, setEditingProcedureTariffs] = useState<Record<string, string>>({});

  const [isAddProcedureModalOpen, setIsAddProcedureModalOpen] = useState(false);
  const [newProcName, setNewProcName] = useState('');
  const [newProcCode, setNewProcCode] = useState('');
  const [newProcPrice, setNewProcPrice] = useState('1000');
  const [newProcDesc, setNewProcDesc] = useState('');

  // Single Item Medicine Pricing & Insurance Tariff Editor Modal State
  const [editingMedicationTariffItem, setEditingMedicationTariffItem] = useState<InventoryItem | null>(null);
  const [editingMedName, setEditingMedName] = useState('');
  const [editingMedPrice, setEditingMedPrice] = useState('0');
  const [editingMedCost, setEditingMedCost] = useState('0');
  const [editingMedCategory, setEditingMedCategory] = useState<InventoryItem['category']>('Antibiotic');
  const [editingMedGenericName, setEditingMedGenericName] = useState('');
  const [editingMedDosageForm, setEditingMedDosageForm] = useState('Tablet');
  const [editingMedStrengthValue, setEditingMedStrengthValue] = useState('');
  const [editingMedStrengthUnit, setEditingMedStrengthUnit] = useState('mg');
  const [editingMedDispensingUnit, setEditingMedDispensingUnit] = useState('Tablets');
  const [editingMedRoute, setEditingMedRoute] = useState('Oral');
  const [editingMedSupplier, setEditingMedSupplier] = useState('');
  const [editingMedBatchNumber, setEditingMedBatchNumber] = useState('');
  const [editingMedExpiryDate, setEditingMedExpiryDate] = useState('');
  const [editingMedPrescribable, setEditingMedPrescribable] = useState(true);
  const [editingMedUnit, setEditingMedUnit] = useState('Tablets');
  const [editingMedThreshold, setEditingMedThreshold] = useState('50');
  const [editingMedTariffs, setEditingMedTariffs] = useState<Record<string, string>>({});

  // Single Lab Test Pricing & Insurance Tariff Editor Modal State
  const [editingLabTariffItem, setEditingLabTariffItem] = useState<{ name: string; price: number } | null>(null);
  const [editingLabPrice, setEditingLabPrice] = useState('1000');
  const [editingLabTariffs, setEditingLabTariffs] = useState<Record<string, string>>({});

  // Add New Medicine With Full Tariffs Modal State
  const [isAddMedicineModalOpen, setIsAddMedicineModalOpen] = useState(false);
  const [newMedName, setNewMedName] = useState('');
  const [newMedGenericName, setNewMedGenericName] = useState('');
  const [newMedCode, setNewMedCode] = useState('');
  const [newMedCategory, setNewMedCategory] = useState<InventoryItem['category']>('Antibiotic');
  const [newMedDosageForm, setNewMedDosageForm] = useState('Tablet');
  const [newMedStrengthValue, setNewMedStrengthValue] = useState('');
  const [newMedStrengthUnit, setNewMedStrengthUnit] = useState('mg');
  const [newMedDispensingUnit, setNewMedDispensingUnit] = useState('Tablets');
  const [newMedRoute, setNewMedRoute] = useState('Oral');
  const [newMedSupplier, setNewMedSupplier] = useState('');
  const [newMedBatchNumber, setNewMedBatchNumber] = useState('');
  const [newMedExpiryDate, setNewMedExpiryDate] = useState('');
  const [newMedPrescribable, setNewMedPrescribable] = useState(true);
  const [newMedUnit, setNewMedUnit] = useState('Tablets');
  const [newMedCost, setNewMedCost] = useState('10');
  const [newMedPrice, setNewMedPrice] = useState('25');
  const [newMedBulkStock, setNewMedBulkStock] = useState('500');
  const [newMedThreshold, setNewMedThreshold] = useState('50');
  const [newMedTariffs, setNewMedTariffs] = useState<Record<string, string>>({});

  // --- PAYMENT METHODS SETTINGS STATE ---
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>(() => {
    if (initialPaymentMethods && initialPaymentMethods.length > 0) {
      return initialPaymentMethods;
    }
    if (settings.paymentMethods && settings.paymentMethods.length > 0) {
      return settings.paymentMethods;
    }
    return DEFAULT_PAYMENT_METHODS;
  });

  // Payment Methods Quick Add
  const [quickPmName, setQuickPmName] = useState('');
  const [quickPmAccount, setQuickPmAccount] = useState('');

  // Edit Payment Method Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [pmName, setPmName] = useState('');
  const [pmAccount, setPmAccount] = useState('');
  const [pmInstructions, setPmInstructions] = useState('');
  const [pmStatus, setPmStatus] = useState<'active' | 'inactive'>('active');

  const handleQuickAddMethod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPmName.trim()) return;

    const name = quickPmName.trim();
    const code = name.slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'PM';
    
    let category: PaymentMethodCategory = 'other';
    const lower = name.toLowerCase();
    if (lower.includes('cash')) category = 'cash';
    else if (lower.includes('airtel') || lower.includes('mpamba') || lower.includes('mobile') || lower.includes('wallet') || lower.includes('momo') || lower.includes('mpesa')) category = 'mobile_money';
    else if (lower.includes('card') || lower.includes('visa') || lower.includes('mastercard') || lower.includes('pos')) category = 'card';
    else if (lower.includes('bank') || lower.includes('transfer') || lower.includes('eft')) category = 'bank_transfer';
    else if (lower.includes('insurance') || lower.includes('copay') || lower.includes('claim')) category = 'insurance_copay';
    else if (lower.includes('cheque') || lower.includes('check')) category = 'cheque';

    const newMethod: PaymentMethodConfig = {
      id: `PM-${Date.now().toString(36).toUpperCase()}`,
      name,
      code,
      category,
      accountNumberOrPhone: quickPmAccount.trim() || undefined,
      requiresReference: category === 'mobile_money' || category === 'card' || category === 'bank_transfer',
      status: 'active',
      isDefault: false,
      isSystemDefault: false
    };

    const updated = [...paymentMethods, newMethod];
    setPaymentMethods(updated);
    if (onUpdatePaymentMethods) {
      onUpdatePaymentMethods(updated);
    }
    onSaveSettings({ ...settings, paymentMethods: updated });
    setQuickPmName('');
    setQuickPmAccount('');
    setSaveSuccessMsg(`Added "${name}" to accepted payment methods!`);
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  const handleTogglePaymentStatus = (id: string) => {
    const updated = paymentMethods.map(pm => {
      if (pm.id === id) {
        if (pm.isDefault) return pm;
        return { ...pm, status: (pm.status === 'active' ? 'inactive' : 'active') as 'active' | 'inactive' };
      }
      return pm;
    });
    setPaymentMethods(updated);
    if (onUpdatePaymentMethods) {
      onUpdatePaymentMethods(updated);
    }
    onSaveSettings({ ...settings, paymentMethods: updated });
  };

  const handleSetDefaultPaymentMethod = (id: string) => {
    const updated = paymentMethods.map(pm => ({
      ...pm,
      isDefault: pm.id === id
    }));
    setPaymentMethods(updated);
    if (onUpdatePaymentMethods) {
      onUpdatePaymentMethods(updated);
    }
    onSaveSettings({ ...settings, paymentMethods: updated });
    setSaveSuccessMsg('Default payment method updated!');
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  const handleOpenEditPaymentModal = (pm: PaymentMethodConfig) => {
    setEditingPaymentId(pm.id);
    setPmName(pm.name);
    setPmAccount(pm.accountNumberOrPhone || '');
    setPmInstructions(pm.instructions || '');
    setPmStatus(pm.status);
    setIsPaymentModalOpen(true);
  };

  const handleSavePaymentModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPaymentId || !pmName.trim()) return;

    const updated = paymentMethods.map(pm => {
      if (pm.id === editingPaymentId) {
        return {
          ...pm,
          name: pmName.trim(),
          accountNumberOrPhone: pmAccount.trim() || undefined,
          instructions: pmInstructions.trim() || undefined,
          status: pmStatus
        };
      }
      return pm;
    });

    setPaymentMethods(updated);
    if (onUpdatePaymentMethods) {
      onUpdatePaymentMethods(updated);
    }
    onSaveSettings({ ...settings, paymentMethods: updated });
    setIsPaymentModalOpen(false);
    setEditingPaymentId(null);
    setSaveSuccessMsg(`Payment method "${pmName.trim()}" updated successfully!`);
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  const handleDeletePaymentMethod = (id: string) => {
    const pm = paymentMethods.find(p => p.id === id);
    if (!pm) return;
    if (pm.isSystemDefault) {
      alert('Standard system default methods (e.g. Cash) cannot be deleted. You may disable them if needed.');
      return;
    }
    if (pm.isDefault) {
      alert('Cannot delete the primary active default payment method. Please set another method as default first.');
      return;
    }

    const updated = paymentMethods.filter(p => p.id !== id);
    setPaymentMethods(updated);
    if (onUpdatePaymentMethods) {
      onUpdatePaymentMethods(updated);
    }
    onSaveSettings({ ...settings, paymentMethods: updated });
    setSaveSuccessMsg(`Removed payment method "${pm.name}".`);
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  // --- INSURANCE SCHEMES HANDLERS ---

  const handleDeleteProvider = (id: string) => {
    const prov = insuranceProviders.find(p => p.id === id);
    if (!prov) return;
    if (prov.id === 'INS-CASH' || prov.type === 'cash') {
      alert('Direct cash billing profile cannot be deleted.');
      return;
    }
    if (!confirm(`Are you sure you want to remove insurance scheme "${prov.name}"?`)) {
      return;
    }

    const updated = insuranceProviders.filter(p => p.id !== id);
    setInsuranceProviders(updated);
    if (onUpdateInsuranceProviders) {
      onUpdateInsuranceProviders(updated);
    }
    onSaveSettings({ ...settings, insuranceProviders: updated });
    setSaveSuccessMsg(`Removed insurance scheme "${prov.name}".`);
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  const handleOpenAddProviderModal = () => {
    setEditingProviderId(null);
    setProvName('');
    setProvCode('');
    setProvType('private_insurance');
    setProvMarkup('15');
    setProvCopay('10');
    setProvEmail('');
    setProvPhone('');
    setProvPortal('');
    setProvNotes('');
    setProvStatus('active');
    setIsProviderModalOpen(true);
  };

  const handleOpenEditProviderModal = (prov: InsuranceProvider) => {
    setEditingProviderId(prov.id);
    setProvName(prov.name);
    setProvCode(prov.code);
    setProvType(prov.type);
    setProvMarkup(prov.defaultMarkupPercent.toString());
    setProvCopay((prov.copayPercent ?? 10).toString());
    setProvEmail(prov.claimSubmissionEmail || '');
    setProvPhone(prov.claimSubmissionPhone || '');
    setProvPortal(prov.portalUrl || '');
    setProvNotes(prov.notes || '');
    setProvStatus(prov.status);
    setIsProviderModalOpen(true);
  };

  const handleSaveProviderModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!provName.trim() || !provCode.trim()) return;

    const parsedMarkup = parseFloat(provMarkup) || 0;
    const parsedCopay = Math.max(0, Math.min(100, parseFloat(provCopay) || 0));

    let updatedList: InsuranceProvider[];

    if (editingProviderId) {
      updatedList = insuranceProviders.map(p => {
        if (p.id === editingProviderId) {
          return {
            ...p,
            name: provName.trim(),
            code: provCode.trim().toUpperCase(),
            type: provType,
            defaultMarkupPercent: parsedMarkup,
            copayPercent: parsedCopay,
            claimSubmissionEmail: provEmail.trim() || undefined,
            claimSubmissionPhone: provPhone.trim() || undefined,
            portalUrl: provPortal.trim() || undefined,
            notes: provNotes.trim() || undefined,
            status: provStatus
          };
        }
        return p;
      });
    } else {
      const newProv: InsuranceProvider = {
        id: `INS-${Date.now().toString(36).toUpperCase()}`,
        name: provName.trim(),
        code: provCode.trim().toUpperCase(),
        type: provType,
        defaultMarkupPercent: parsedMarkup,
        copayPercent: parsedCopay,
        claimSubmissionEmail: provEmail.trim() || undefined,
        claimSubmissionPhone: provPhone.trim() || undefined,
        portalUrl: provPortal.trim() || undefined,
        notes: provNotes.trim() || undefined,
        status: provStatus,
        customTariffs: {}
      };
      updatedList = [...insuranceProviders, newProv];
    }

    setInsuranceProviders(updatedList);
    onSaveSettings({
      ...settings,
      insuranceProviders: updatedList
    });
    if (onUpdateInsuranceProviders) {
      onUpdateInsuranceProviders(updatedList);
    }
    setIsProviderModalOpen(false);
    setEditingProviderId(null);
    setSaveSuccessMsg(`Insurance scheme "${provName}" saved successfully!`);
    setTimeout(() => setSaveSuccessMsg(''), 3500);
  };


  // --- CONSULTATION TARIFFS HANDLERS ---
  const handleOpenConsultationTariff = (service: ClinicalServiceItem) => {
    setEditingConsultationItem(service);
    setEditingConsultationPrice(service.basePrice.toString());

    const tariffsMap: Record<string, string> = {};
    insuranceProviders.forEach(p => {
      const key = service.code || service.id;
      if (p.customTariffs && p.customTariffs[key] !== undefined) {
        tariffsMap[p.id] = p.customTariffs[key].toString();
      } else if (service.customTariffs && service.customTariffs[p.id] !== undefined) {
        tariffsMap[p.id] = service.customTariffs[p.id].toString();
      }
    });
    setEditingConsultationTariffs(tariffsMap);
  };

  const handleSaveConsultationTariff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingConsultationItem) return;

    const parsedPrice = parseFloat(editingConsultationPrice) || editingConsultationItem.basePrice;
    const itemKey = editingConsultationItem.code || editingConsultationItem.id;

    // 1. Update consultation services list
    const updatedServices = consultationServices.map(s => {
      if (s.id === editingConsultationItem.id) {
        const newCustomTariffs: Record<string, number> = {};
        insuranceProviders.forEach(p => {
          const val = editingConsultationTariffs[p.id];
          if (val !== undefined && val !== '' && !isNaN(parseFloat(val))) {
            newCustomTariffs[p.id] = parseFloat(val);
          }
        });
        return {
          ...s,
          basePrice: parsedPrice,
          customTariffs: newCustomTariffs
        };
      }
      return s;
    });

    setConsultationServices(updatedServices);

    // 2. Update defaultConsultationFee / defaultRegistrationFee if standard services were edited
    let newDefaultConsultFee = settings.defaultConsultationFee;
    let newDefaultRegFee = settings.defaultRegistrationFee;
    if (editingConsultationItem.id === 'CONS-OPD-01') {
      newDefaultConsultFee = parsedPrice;
      setConsultationFee(parsedPrice.toString());
    }
    if (editingConsultationItem.id === 'REG-OPD-01') {
      newDefaultRegFee = parsedPrice;
      setRegistrationFee(parsedPrice.toString());
    }

    // 3. Update insurance providers' customTariffs
    const updatedProviders = insuranceProviders.map(prov => {
      const customPriceStr = editingConsultationTariffs[prov.id];
      const newCustomTariffs = { ...(prov.customTariffs || {}) };

      if (customPriceStr !== undefined && customPriceStr !== '' && !isNaN(parseFloat(customPriceStr))) {
        newCustomTariffs[itemKey] = parseFloat(customPriceStr);
      } else {
        delete newCustomTariffs[itemKey];
      }

      return {
        ...prov,
        customTariffs: newCustomTariffs
      };
    });

    setInsuranceProviders(updatedProviders);
    onSaveSettings({
      ...settings,
      customConsultationServices: updatedServices,
      insuranceProviders: updatedProviders,
      defaultConsultationFee: newDefaultConsultFee,
      defaultRegistrationFee: newDefaultRegFee
    });
    if (onUpdateInsuranceProviders) {
      onUpdateInsuranceProviders(updatedProviders);
    }

    setEditingConsultationItem(null);
    setSaveSuccessMsg(`Price & Insurance Tariffs for "${editingConsultationItem.name}" updated successfully!`);
    setTimeout(() => setSaveSuccessMsg(''), 3500);
  };

  const handleSaveNewConsultation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newConsultName.trim()) return;

    const parsedPrice = parseFloat(newConsultPrice) || 1500;
    const finalCode = newConsultCode.trim().toUpperCase() || `CONS-${Date.now().toString().slice(-4)}`;
    const newId = `CONS-${Date.now().toString().slice(-4)}`;


    const newService: ClinicalServiceItem = {
      id: newId,
      code: finalCode,
      name: newConsultName.trim(),
      category: 'consultation',
      basePrice: parsedPrice,
      description: newConsultDesc.trim() || undefined,
      customTariffs: {}
    };

    const updatedServices = [...consultationServices, newService];
    setConsultationServices(updatedServices);

    onSaveSettings({
      ...settings,
      customConsultationServices: updatedServices
    });

    setIsAddConsultationModalOpen(false);
    setNewConsultName('');
    setNewConsultCode('');
    setNewConsultPrice('1500');
    setNewConsultDesc('');
    setSaveSuccessMsg(`Consultation service "${newService.name}" registered successfully!`);
    setTimeout(() => setSaveSuccessMsg(''), 3500);
  };


  // --- PROCEDURE TARIFFS HANDLERS ---
  const handleOpenProcedureTariff = (proc: ClinicalServiceItem) => {
    setEditingProcedureItem(proc);
    setEditingProcedurePrice(proc.basePrice.toString());

    const tariffsMap: Record<string, string> = {};
    insuranceProviders.forEach(p => {
      const key = proc.code || proc.id;
      if (p.customTariffs && p.customTariffs[key] !== undefined) {
        tariffsMap[p.id] = p.customTariffs[key].toString();
      } else if (proc.customTariffs && proc.customTariffs[p.id] !== undefined) {
        tariffsMap[p.id] = proc.customTariffs[p.id].toString();
      }
    });
    setEditingProcedureTariffs(tariffsMap);
  };

  const handleSaveProcedureTariff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProcedureItem) return;

    const parsedPrice = parseFloat(editingProcedurePrice) || editingProcedureItem.basePrice;
    const itemKey = editingProcedureItem.code || editingProcedureItem.id;

    const updatedProcedures = clinicalProcedures.map(p => {
      if (p.id === editingProcedureItem.id) {
        const newCustomTariffs: Record<string, number> = {};
        insuranceProviders.forEach(prov => {
          const val = editingProcedureTariffs[prov.id];
          if (val !== undefined && val !== '' && !isNaN(parseFloat(val))) {
            newCustomTariffs[prov.id] = parseFloat(val);
          }
        });
        return {
          ...p,
          basePrice: parsedPrice,
          customTariffs: newCustomTariffs
        };
      }
      return p;
    });

    setClinicalProcedures(updatedProcedures);

    const updatedProviders = insuranceProviders.map(prov => {
      const customPriceStr = editingProcedureTariffs[prov.id];
      const newCustomTariffs = { ...(prov.customTariffs || {}) };

      if (customPriceStr !== undefined && customPriceStr !== '' && !isNaN(parseFloat(customPriceStr))) {
        newCustomTariffs[itemKey] = parseFloat(customPriceStr);
      } else {
        delete newCustomTariffs[itemKey];
      }

      return {
        ...prov,
        customTariffs: newCustomTariffs
      };
    });

    setInsuranceProviders(updatedProviders);
    onSaveSettings({
      ...settings,
      customProcedures: updatedProcedures,
      insuranceProviders: updatedProviders
    });
    if (onUpdateInsuranceProviders) {
      onUpdateInsuranceProviders(updatedProviders);
    }

    setEditingProcedureItem(null);
    setSaveSuccessMsg(`Price & Insurance Tariffs for procedure "${editingProcedureItem.name}" updated successfully!`);
    setTimeout(() => setSaveSuccessMsg(''), 3500);
  };

  const handleSaveNewProcedure = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProcName.trim()) return;

    const parsedPrice = parseFloat(newProcPrice) || 1000;
    const finalCode = newProcCode.trim().toUpperCase() || `PROC-${Date.now().toString().slice(-4)}`;
    const newId = `PROC-${Date.now().toString().slice(-4)}`;


    const newProcedure: ClinicalServiceItem = {
      id: newId,
      code: finalCode,
      name: newProcName.trim(),
      category: 'procedure',
      basePrice: parsedPrice,
      description: newProcDesc.trim() || undefined,
      customTariffs: {}
    };

    const updated = [...clinicalProcedures, newProcedure];
    setClinicalProcedures(updated);

    onSaveSettings({
      ...settings,
      customProcedures: updated
    });

    setIsAddProcedureModalOpen(false);
    setNewProcName('');
    setNewProcCode('');
    setNewProcPrice('1000');
    setNewProcDesc('');
    setSaveSuccessMsg(`Procedure "${newProcedure.name}" added successfully!`);
    setTimeout(() => setSaveSuccessMsg(''), 3500);
  };

  const handleDeleteProcedure = (procId: string) => {
    const proc = clinicalProcedures.find(p => p.id === procId);
    if (!proc) return;
    if (!confirm(`Are you sure you want to remove procedure "${proc.name}"?`)) return;

    const updated = clinicalProcedures.filter(p => p.id !== procId);
    setClinicalProcedures(updated);
    onSaveSettings({
      ...settings,
      customProcedures: updated
    });
    setSaveSuccessMsg(`Removed procedure "${proc.name}".`);
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  // --- Handlers for Medicine & Lab Tariffs Management ---
  const handleOpenMedicationTariff = (med: InventoryItem) => {
    setEditingMedicationTariffItem(med);
    setEditingMedName(med.name);
    setEditingMedGenericName(med.genericName || '');
    setEditingMedPrice(med.unitPrice.toString());
    setEditingMedCost((med.costPrice || 0).toString());
    setEditingMedCategory(med.category);
    setEditingMedDosageForm(med.dosageForm || 'Tablet');
    setEditingMedStrengthValue(med.strengthValue ? med.strengthValue.toString() : '');
    setEditingMedStrengthUnit(med.strengthUnit || 'mg');
    setEditingMedDispensingUnit(med.dispensingUnit || med.unit || 'Tablets');
    setEditingMedRoute(med.route || 'Oral');
    setEditingMedSupplier(med.supplier || '');
    setEditingMedBatchNumber(med.batchNumber || '');
    setEditingMedExpiryDate(med.expiryDate || '');
    setEditingMedPrescribable(med.prescribable !== false);
    setEditingMedUnit(med.unit || 'Tablets');
    setEditingMedThreshold((med.minThreshold || 50).toString());

    const tariffsMap: Record<string, string> = {};
    insuranceProviders.forEach(p => {
      if (p.customTariffs && p.customTariffs[med.id] !== undefined) {
        tariffsMap[p.id] = p.customTariffs[med.id].toString();
      }
    });
    setEditingMedTariffs(tariffsMap);
  };

  const handleSaveMedicationTariff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMedicationTariffItem) return;

    const parsedPrice = parseFloat(editingMedPrice) || editingMedicationTariffItem.unitPrice;
    const parsedCost = parseFloat(editingMedCost) || (editingMedicationTariffItem.costPrice || 0);
    const parsedThreshold = parseInt(editingMedThreshold, 10) || editingMedicationTariffItem.minThreshold;
    const finalDispensingUnit = editingMedDispensingUnit.trim() || editingMedUnit.trim() || 'Tablets';

    const updatedItem: InventoryItem = {
      ...editingMedicationTariffItem,
      name: editingMedName.trim() || editingMedicationTariffItem.name,
      genericName: editingMedGenericName.trim() || undefined,
      unitPrice: parsedPrice,
      costPrice: parsedCost,
      category: editingMedCategory,
      dosageForm: editingMedDosageForm.trim() || undefined,
      strengthValue: editingMedStrengthValue.trim() || undefined,
      strengthUnit: editingMedStrengthUnit.trim() || undefined,
      dispensingUnit: finalDispensingUnit,
      route: editingMedRoute.trim() || 'Oral',
      supplier: editingMedSupplier.trim() || undefined,
      batchNumber: editingMedBatchNumber.trim() || undefined,
      expiryDate: editingMedExpiryDate.trim() || undefined,
      prescribable: editingMedPrescribable,
      unit: finalDispensingUnit,
      minThreshold: parsedThreshold
    };

    if (onUpdateInventoryItem) {
      onUpdateInventoryItem(updatedItem);
    }

    const updatedProviders = insuranceProviders.map(prov => {
      const customPriceStr = editingMedTariffs[prov.id];
      const newCustomTariffs = { ...(prov.customTariffs || {}) };

      if (customPriceStr !== undefined && customPriceStr !== '' && !isNaN(parseFloat(customPriceStr))) {
        newCustomTariffs[editingMedicationTariffItem.id] = parseFloat(customPriceStr);
      } else {
        delete newCustomTariffs[editingMedicationTariffItem.id];
      }

      return {
        ...prov,
        customTariffs: newCustomTariffs
      };
    });

    setInsuranceProviders(updatedProviders);
    onSaveSettings({
      ...settings,
      insuranceProviders: updatedProviders
    });
    if (onUpdateInsuranceProviders) {
      onUpdateInsuranceProviders(updatedProviders);
    }

    setEditingMedicationTariffItem(null);
    setSaveSuccessMsg(`Medication "${updatedItem.name}" updated successfully!`);
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  const handleOpenLabTariff = (lab: { name: string; price: number }) => {
    setEditingLabTariffItem(lab);
    setEditingLabPrice(lab.price.toString());

    const tariffsMap: Record<string, string> = {};
    insuranceProviders.forEach(p => {
      if (p.customTariffs && p.customTariffs[lab.name] !== undefined) {
        tariffsMap[p.id] = p.customTariffs[lab.name].toString();
      }
    });
    setEditingLabTariffs(tariffsMap);
  };

  const handleSaveLabTariff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLabTariffItem) return;

    const parsedPrice = parseFloat(editingLabPrice) || editingLabTariffItem.price;

    setCustomLabsList(prev => prev.map(l => l.name === editingLabTariffItem.name ? { ...l, price: parsedPrice } : l));

    const updatedProviders = insuranceProviders.map(prov => {
      const customPriceStr = editingLabTariffs[prov.id];
      const newCustomTariffs = { ...(prov.customTariffs || {}) };

      if (customPriceStr !== undefined && customPriceStr !== '' && !isNaN(parseFloat(customPriceStr))) {
        newCustomTariffs[editingLabTariffItem.name] = parseFloat(customPriceStr);
      } else {
        delete newCustomTariffs[editingLabTariffItem.name];
      }

      return {
        ...prov,
        customTariffs: newCustomTariffs
      };
    });

    setInsuranceProviders(updatedProviders);
    onSaveSettings({
      ...settings,
      insuranceProviders: updatedProviders
    });
    if (onUpdateInsuranceProviders) {
      onUpdateInsuranceProviders(updatedProviders);
    }

    setEditingLabTariffItem(null);
    setSaveSuccessMsg(`Standard Fee & Insurance Tariffs for "${editingLabTariffItem.name}" updated successfully!`);
    setTimeout(() => setSaveSuccessMsg(''), 3500);
  };

  const handleOpenAddMedicineWithTariffs = () => {
    const nextNum = inventory.length + 1;
    setNewMedName('');
    setNewMedGenericName('');
    setNewMedCode(`MED-${String(nextNum).padStart(3, '0')}`);
    setNewMedCategory('Antibiotic');
    setNewMedDosageForm('Tablet');
    setNewMedStrengthValue('');
    setNewMedStrengthUnit('mg');
    setNewMedDispensingUnit('Tablets');
    setNewMedRoute('Oral');
    setNewMedSupplier('');
    setNewMedBatchNumber('');
    setNewMedExpiryDate('');
    setNewMedPrescribable(true);
    setNewMedUnit('Tablets');
    setNewMedCost('10');
    setNewMedPrice('25');
    setNewMedBulkStock('500');
    setNewMedThreshold('50');
    setNewMedTariffs({});
    setIsAddMedicineModalOpen(true);
  };

  const handleSaveNewMedicineWithTariffs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMedName.trim()) return;

    const parsedPrice = parseFloat(newMedPrice) || 25;
    const parsedCost = parseFloat(newMedCost) || 10;
    const parsedBulk = parseInt(newMedBulkStock, 10) || 0;
    const parsedThreshold = parseInt(newMedThreshold, 10) || 50;
    const finalCode = newMedCode.trim().toUpperCase() || `MED-${Date.now().toString().slice(-4)}`;
    const newId = `M-${Date.now().toString().slice(-4)}`;
    const finalDispensingUnit = newMedDispensingUnit.trim() || newMedUnit.trim() || 'Tablets';

    const newItem: InventoryItem = {
      id: newId,
      name: newMedName.trim(),
      genericName: newMedGenericName.trim() || undefined,
      code: finalCode,
      category: newMedCategory,
      dosageForm: newMedDosageForm.trim() || undefined,
      strengthValue: newMedStrengthValue.trim() || undefined,
      strengthUnit: newMedStrengthUnit.trim() || undefined,
      dispensingUnit: finalDispensingUnit,
      route: newMedRoute.trim() || 'Oral',
      supplier: newMedSupplier.trim() || undefined,
      batchNumber: newMedBatchNumber.trim() || undefined,
      expiryDate: newMedExpiryDate.trim() || undefined,
      prescribable: newMedPrescribable,
      unit: finalDispensingUnit,
      bulkStock: parsedBulk,
      dispensaryStock: 0,
      minThreshold: parsedThreshold,
      unitPrice: parsedPrice,
      costPrice: parsedCost
    };

    if (onAddNewItem) {
      onAddNewItem(newItem);
    }

    const updatedProviders = insuranceProviders.map(prov => {
      const customPriceStr = newMedTariffs[prov.id];
      if (customPriceStr !== undefined && customPriceStr !== '' && !isNaN(parseFloat(customPriceStr))) {
        return {
          ...prov,
          customTariffs: {
            ...(prov.customTariffs || {}),
            [newId]: parseFloat(customPriceStr)
          }
        };
      }
      return prov;
    });

    setInsuranceProviders(updatedProviders);
    onSaveSettings({
      ...settings,
      insuranceProviders: updatedProviders
    });
    if (onUpdateInsuranceProviders) {
      onUpdateInsuranceProviders(updatedProviders);
    }

    setIsAddMedicineModalOpen(false);
    setSaveSuccessMsg(`Registered "${newItem.name}" into pharmacy inventory with custom insurance tariffs!`);
    setTimeout(() => setSaveSuccessMsg(''), 3500);
  };

  // Add User state
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffUsername, setNewStaffUsername] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<UserRole>('doctor');
  const [showNewPasswordVisible, setShowNewPasswordVisible] = useState(false);

  // Reset Password Modal State
  const [resetTargetUser, setResetTargetUser] = useState<StaffUser | null>(null);
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [showResetPasswordVisible, setShowResetPasswordVisible] = useState(false);

  // Definitions state
  const [catalogSubTab, setCatalogSubTab] = useState<'symptoms' | 'diagnoses'>('symptoms');
  const [newSymptom, setNewSymptom] = useState('');
  const [newDiagnosis, setNewDiagnosis] = useState('');
  
  // Custom Labs List
  const [customLabsList, setCustomLabsList] = useState<{ name: string; price: number }[]>([]);
  const [newLabName, setNewLabName] = useState('');
  const [newLabPrice, setNewLabPrice] = useState('1000');

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = clinicName.trim() || 'MediCore OPD Clinic';
    const finalCurrency = isCustomCurrencyMode 
      ? (customCurrency.trim().toUpperCase() || 'MWK') 
      : currency;
    const finalPrefix = prefixInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || 'P';

    const parsedConsultFee = consultationFee.trim() !== '' ? Math.max(0, parseFloat(consultationFee) || 0) : 1500;
    const parsedRegFee = registrationFee.trim() !== '' ? Math.max(0, parseFloat(registrationFee) || 0) : 500;

    onSaveSettings({
      ...settings,
      clinicName: finalName,
      currency: finalCurrency,
      patientIdPrefix: finalPrefix,
      logoUrl: logoUrl.trim() || undefined,
      logoPlaceholderType,
      clinicAddress: clinicAddress.trim() || undefined,
      clinicPhone: clinicPhone.trim() || undefined,
      clinicEmail: clinicEmail.trim() || undefined,
      clinicTagline: clinicTagline.trim() || undefined,
      defaultConsultationFee: parsedConsultFee,
      defaultRegistrationFee: parsedRegFee,
      customConsultationServices: consultationServices,
      customProcedures: clinicalProcedures
    });

    if (onUpdatePrefix && finalPrefix !== currentPrefix) {
      onUpdatePrefix(finalPrefix);
    }

    setSaveSuccessMsg('Clinic setup and branding updated successfully!');
    setTimeout(() => {
      setSaveSuccessMsg('');
    }, 3000);
  };

  const handleCreateUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim()) return;

    const finalUsername = newStaffUsername.trim() || newStaffName.toLowerCase().trim().replace(/[^a-z0-9]/g, '.');
    const finalPassword = newStaffPassword.trim();
    if (finalPassword.length < 8 || !/[A-Za-z]/.test(finalPassword) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(finalPassword)) {
      alert('Initial password must be at least 8 characters and include a letter plus a number or special character.');
      return;
    }

    onAddStaffUser({
      name: newStaffName.trim(),
      username: finalUsername,
      password: finalPassword,
      email: `${finalUsername}@clinic.internal`,
      phone: '',
      role: newStaffRole,
      status: 'active',
      mustChangePassword: true
    });

    setNewStaffName('');
    setNewStaffUsername('');
    setNewStaffPassword('');
    setIsAddingUser(false);
    setSaveSuccessMsg(`Staff user "${finalUsername}" created successfully!`);
    setTimeout(() => {
      setSaveSuccessMsg('');
    }, 3000);
  };

  const handleAddSymptom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSymptom.trim() || !onUpdateSymptomsList) return;
    if (symptomsList.includes(newSymptom.trim())) return;
    onUpdateSymptomsList([...symptomsList, newSymptom.trim()]);
    setNewSymptom('');
  };

  const handleRemoveSymptom = (sym: string) => {
    if (!onUpdateSymptomsList) return;
    onUpdateSymptomsList(symptomsList.filter(s => s !== sym));
  };

  const handleAddDiagnosis = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDiagnosis.trim() || !onUpdateDiagnosesList) return;
    if (diagnosesList.includes(newDiagnosis.trim())) return;
    onUpdateDiagnosesList([...diagnosesList, newDiagnosis.trim()]);
    setNewDiagnosis('');
  };

  const handleRemoveDiagnosis = (diag: string) => {
    if (!onUpdateDiagnosesList) return;
    onUpdateDiagnosesList(diagnosesList.filter(d => d !== diag));
  };

  const handleAddLabTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabName.trim()) return;
    const priceNum = parseFloat(newLabPrice) || 1000;
    if (customLabsList.some(l => l.name.toLowerCase() === newLabName.trim().toLowerCase())) return;
    setCustomLabsList(prev => [...prev, { name: newLabName.trim(), price: priceNum }]);
    setNewLabName('');
    setNewLabPrice('1000');
    setSaveSuccessMsg(`Added "${newLabName.trim()}" to lab fee catalog!`);
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  const handleRemoveLabTest = (name: string) => {
    setCustomLabsList(prev => prev.filter(l => l.name !== name));
  };

  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert('Logo image file exceeds 2MB limit. Please upload a smaller image.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setLogoUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner Header - Only shown if not embedded in main layout */}
      {activeSubTab === undefined && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-900/60 border border-purple-200 dark:border-purple-800 flex items-center justify-center text-[#8D4BD5] dark:text-purple-300 shrink-0">
              <Sliders className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-headline">Clinic Setup</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Configure clinic branding, service price catalogues, clinical definitions, users, and insurance schemes.</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex bg-slate-100 dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 gap-1 overflow-x-auto self-start md:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('general')}
              className={`px-3.5 py-2 rounded-lg font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'general'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Branding & Info</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('prices')}
              className={`px-3.5 py-2 rounded-lg font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'prices'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Tag className="w-4 h-4" />
              <span>Price Catalogues</span>
            </button>
            
            <button
              type="button"
              onClick={() => setActiveTab('definitions')}
              className={`px-3.5 py-2 rounded-lg font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'definitions' || activeTab === 'catalogues'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Definitions</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`px-3.5 py-2 rounded-lg font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'users'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Users</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('payments')}
              className={`px-3.5 py-2 rounded-lg font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'payments'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>Payment Methods</span>
            </button>
          </div>
        </div>
      )}

      {saveSuccessMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 text-xs border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 font-medium animate-fade-in shadow-xs">
          <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: CLINIC BRANDING & INFO */}
      {/* ========================================================================= */}
      {activeTab === 'general' && (
        <div className="space-y-6">
        <form onSubmit={handleSaveGeneral} className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-6">
          
          {/* Top row: Clinic Name, Currency, and Patient ID Prefix */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            
            {/* 1. Clinic Name */}
            <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 border-t-4 border-t-[#8D4BD5] space-y-2 shadow-2xs flex flex-col justify-between">
              <label className="block text-xs font-mono font-bold text-foreground dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-[#8D4BD5] dark:text-purple-400" />
                1. Clinic Name
              </label>
              <input
                type="text"
                required
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                placeholder="e.g. Lilongwe OPD Community Clinic"
                className="w-full text-sm font-semibold border border-purple-200 dark:border-purple-800 rounded-xl px-3.5 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-[#8D4BD5] transition-all"
              />
            </div>

            {/* 2. Currency */}
            <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 border-t-4 border-t-emerald-500 space-y-2 shadow-2xs flex flex-col justify-between">
              <label className="block text-xs font-mono font-bold text-foreground dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                2. System Currency
              </label>

              <div className="flex items-center gap-1.5 flex-wrap">
                {COMMON_CURRENCIES.map((c) => {
                  const isSelected = !isCustomCurrencyMode && currency === c.code;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => {
                        setIsCustomCurrencyMode(false);
                        setCurrency(c.code);
                      }}
                      className={`py-1.5 px-3 rounded-xl text-xs font-bold font-mono transition-all border cursor-pointer text-center ${
                        isSelected 
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs ring-2 ring-emerald-200 dark:ring-emerald-800' 
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomCurrencyMode(!isCustomCurrencyMode);
                    if (!isCustomCurrencyMode) {
                      setCustomCurrency(currency);
                    }
                  }}
                  className="text-[11px] font-mono font-bold text-[#8D4BD5] dark:text-purple-300 hover:underline cursor-pointer flex items-center gap-1"
                >
                  {isCustomCurrencyMode ? '← Choose predefined' : '+ Custom currency'}
                </button>

                {isCustomCurrencyMode && (
                  <div className="mt-1.5">
                    <input
                      type="text"
                      value={customCurrency}
                      onChange={(e) => setCustomCurrency(e.target.value)}
                      placeholder="e.g. MWK, USD"
                      className="w-full text-xs font-mono font-bold border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-emerald-600 uppercase"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* 3. Patient ID Prefix */}
            <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 border-t-4 border-t-[#A663CC] space-y-2 shadow-2xs flex flex-col justify-between">
              <label className="block text-xs font-mono font-bold text-foreground dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Hash className="w-4 h-4 text-[#A663CC]" />
                3. Patient ID Prefix
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={prefixInput}
                  onChange={(e) => setPrefixInput(e.target.value)}
                  placeholder="e.g. P, OPD"
                  maxLength={6}
                  className="w-24 text-sm font-mono font-bold border border-purple-200 dark:border-purple-800 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-[#A663CC] uppercase"
                />
                <span className="text-xs text-purple-900 dark:text-purple-300 font-mono">
                  Sample: <strong className="text-purple-950 dark:text-purple-100 bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-purple-200 dark:border-purple-800">{prefixInput.trim().toUpperCase() || 'P'}-001</strong>
                </span>
              </div>
            </div>

          </div>

          {/* 4. Standard Quick Fees Card */}
          <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 border-t-4 border-t-indigo-500 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-mono font-bold text-foreground dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Stethoscope className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  4. Baseline Consultation & Triage Fees (Cash)
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-sans mt-0.5">
                  Standard baseline cash rates. (For multi-scheme insurance tariffs & procedures, see the <strong className="text-purple-600 dark:text-purple-400 cursor-pointer" onClick={() => setActiveTab('prices')}>Price Catalogues</strong> tab).
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 px-2.5 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
                Base Currency: <strong className="text-slate-800 dark:text-slate-200">{isCustomCurrencyMode ? (customCurrency.trim().toUpperCase() || 'MWK') : currency}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="p-3.5 bg-slate-50/70 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Stethoscope className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    Doctor Consultation Fee (Cash)
                  </label>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    Per Visit
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0 min-w-[40px]">
                    {isCustomCurrencyMode ? (customCurrency.trim().toUpperCase() || 'MWK') : currency}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(e.target.value)}
                    placeholder="e.g. 1500 (or 0 for free)"
                    className="w-full text-sm font-mono font-bold border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-indigo-600"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Applied to patient invoice upon clinician completing consultation.
                </p>
              </div>

              <div className="p-3.5 bg-slate-50/70 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    OPD Registration & Triage Fee (Cash)
                  </label>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    Per Check-in
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0 min-w-[40px]">
                    {isCustomCurrencyMode ? (customCurrency.trim().toUpperCase() || 'MWK') : currency}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={registrationFee}
                    onChange={(e) => setRegistrationFee(e.target.value)}
                    placeholder="e.g. 500 (or 0 for free)"
                    className="w-full text-sm font-mono font-bold border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-emerald-600"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Set to <strong>0</strong> for free registration (recommended). If set above 0, a fee will be automatically added to the patient invoice at check-in. This is the single control point for registration charges — change it here and it applies everywhere.
                </p>
              </div>
            </div>
          </div>

          {/* 5. Logo & Official Header Card */}
          <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 border-t-4 border-t-[#B8D0EB] space-y-4 shadow-2xs">
            <label className="block text-xs font-mono font-bold text-foreground dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              5. Clinic Logo & Official Document Header
            </label>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-blue-100 dark:border-blue-900/60 space-y-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h5 className="text-xs font-bold text-slate-900 dark:text-slate-100">Clinic Branding Logo</h5>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">Upload your clinic's graphic logo or choose a medical symbol placeholder.</p>
                </div>
                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoUrl('')}
                    className="px-2.5 py-1 text-[11px] font-mono font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove Logo
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-900 text-center hover:border-blue-500 transition-colors">
                  <input 
                    type="file" 
                    accept="image/*" 
                    id="logo-file-input" 
                    onChange={handleLogoFileUpload} 
                    className="hidden" 
                  />
                  <label htmlFor="logo-file-input" className="cursor-pointer flex flex-col items-center justify-center space-y-1">
                    <Upload className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Upload Image File</span>
                    <span className="text-[10px] text-slate-400">PNG, JPG, SVG or WEBP (Max 2MB)</span>
                  </label>
                </div>

                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase block">Logo Icon Style (When no image uploaded)</span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(['heart', 'cross', 'caduceus', 'shield', 'hospital'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setLogoPlaceholderType(type)}
                        className={`p-1.5 rounded-lg border text-xs font-mono capitalize transition-all cursor-pointer flex items-center gap-1 ${
                          logoPlaceholderType === type
                            ? 'bg-blue-600 text-white border-blue-600 shadow-2xs font-bold'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        {type === 'heart' && <HeartPulse className="w-3.5 h-3.5" />}
                        {type === 'cross' && <Plus className="w-3.5 h-3.5 stroke-[3]" />}
                        {type === 'caduceus' && <Stethoscope className="w-3.5 h-3.5" />}
                        {type === 'shield' && <ShieldAlert className="w-3.5 h-3.5" />}
                        {type === 'hospital' && <Building2 className="w-3.5 h-3.5" />}
                        <span>{type}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                  Or Enter Image Web URL
                </label>
                <input
                  type="url"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://example.com/images/clinic-logo.png"
                  className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  Facility Subtitle / Tagline
                </label>
                <input
                  type="text"
                  value={clinicTagline}
                  onChange={(e) => setClinicTagline(e.target.value)}
                  placeholder="Outpatient & Emergency Medical Center"
                  className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl p-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  Clinic Physical Address
                </label>
                <input
                  type="text"
                  value={clinicAddress}
                  onChange={(e) => setClinicAddress(e.target.value)}
                  placeholder="P.O. Box 30201, Capital City, Lilongwe, Malawi"
                  className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl p-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  Official Phone Number(s)
                </label>
                <input
                  type="text"
                  value={clinicPhone}
                  onChange={(e) => setClinicPhone(e.target.value)}
                  placeholder="+265 1 772 000 / +265 999 123 456"
                  className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-xl p-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  Official Email Address
                </label>
                <input
                  type="email"
                  value={clinicEmail}
                  onChange={(e) => setClinicEmail(e.target.value)}
                  placeholder="info@clinic.mw"
                  className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-xl p-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="space-y-1.5 pt-2">
              <span className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                <Printer className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
                Live Print Letterhead Header Preview
              </span>
              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl shadow-xs">
                <PrintHeader
                  settings={{
                    clinicName: clinicName || 'Lilongwe OPD Community Clinic',
                    currency: isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency,
                    patientIdPrefix: prefixInput,
                    logoUrl: logoUrl,
                    logoPlaceholderType: logoPlaceholderType,
                    clinicAddress: clinicAddress,
                    clinicPhone: clinicPhone,
                    clinicEmail: clinicEmail,
                    clinicTagline: clinicTagline
                  }}
                  documentTitle="SAMPLE PRINT OUT"
                  docNumber="INV-2026-0089"
                />
                <p className="text-[10px] text-slate-400 italic text-center -mt-2">
                  This logo header will automatically print on all Invoices, Receipts, Prescriptions, Lab Reports, and LPOs.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Clinic Setup & Branding</span>
            </button>
          </div>
        </form>
        {onResetClinic && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-rose-200 dark:border-rose-900/60 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-headline font-bold text-sm text-rose-700 dark:text-rose-300">Factory Reset Clinic Data</h4>
                <p className="text-xs text-muted-foreground font-body mt-0.5">
                  Permanently wipe operational clinic records and reset settings. Protected by administrator password verification.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onResetClinic}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset Clinic Data</span>
            </button>
          </div>
        )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: PRICE CATALOGUES (CONSULTATIONS, PROCEDURES, LABS, MEDICINES, MATRIX) */}
      {/* ========================================================================= */}
      {activeTab === 'prices' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-6">
          
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-purple-50/80 via-white to-indigo-50/80 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-5 rounded-2xl border border-purple-200 dark:border-purple-900/60 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-purple-600 text-white shadow-xs">
                  <Tag className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-headline">
                    Service & Price Catalogues
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Configure standard non-insured cash rates and insurance scheme custom agreed tariffs.
                  </p>
                </div>
              </div>
            </div>

            {/* Price Catalogue Sub-navigation Tabs */}
            <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700 gap-1 overflow-x-auto shrink-0">
              <button
                type="button"
                onClick={() => setPriceSubTab('consultations')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  priceSubTab === 'consultations'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                <span>1. Consultations</span>
              </button>

              <button
                type="button"
                onClick={() => setPriceSubTab('procedures')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  priceSubTab === 'procedures'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>2. Procedures</span>
              </button>

              <button
                type="button"
                onClick={() => setPriceSubTab('labs')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  priceSubTab === 'labs'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <TestTube className="w-3.5 h-3.5" />
                <span>3. Lab Tests</span>
              </button>

              <button
                type="button"
                onClick={() => setPriceSubTab('inventory')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  priceSubTab === 'inventory'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Pill className="w-3.5 h-3.5" />
                <span>4. Medicines</span>
              </button>
            </div>
          </div>

          {/* ========================================================= */}
          {/* SUBTAB 1: CONSULTATIONS & TRIAGE CATALOGUE */}
          {/* ========================================================= */}
          {priceSubTab === 'consultations' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search consultations & triage services..."
                    value={consultationSearchQuery}
                    onChange={(e) => setConsultationSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-purple-600"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400 px-2 py-1 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    Currency: <strong>{isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNewConsultName('');
                      setNewConsultCode(`CONS-${Date.now().toString().slice(-4)}`);
                      setNewConsultPrice('1500');
                      setNewConsultDesc('');
                      setIsAddConsultationModalOpen(true);
                    }}
                    className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Add Custom Consultation Service</span>
                  </button>
                </div>
              </div>

              {/* Consultations Table or Empty State */}
              {consultationServices.length === 0 ? (
                <div className="flex items-center justify-center py-12 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
                  <div className="text-center space-y-2">
                    <p className="font-bold text-slate-700 dark:text-slate-300 text-lg">No Consultation Services</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Click "+ Add Custom Consultation Service" above to create your own consultation items and set pricing.</p>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-mono">
                      <tr>
                        <th className="p-3">Service Code</th>
                        <th className="p-3">Consultation / Service Name</th>
                        <th className="p-3 text-right">Standard Cash Rate</th>
                        <th className="p-3">Insurance Scheme Tariffs</th>
                        <th className="p-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 bg-white dark:bg-slate-800">
                      {consultationServices
                        .filter(s => 
                          s.name.toLowerCase().includes(consultationSearchQuery.toLowerCase()) ||
                          (s.code && s.code.toLowerCase().includes(consultationSearchQuery.toLowerCase()))
                        )
                        .map((service) => {
                          const itemKey = service.code || service.id;
                          return (
                            <tr key={service.id} className="hover:bg-purple-50/40 dark:hover:bg-slate-700/30 transition-colors">
                              <td className="p-3 font-mono font-bold text-purple-700 dark:text-purple-300">
                                {service.code || service.id}
                              </td>
                              <td className="p-3">
                                <p className="font-bold text-slate-900 dark:text-slate-100">{service.name}</p>
                                {service.description && (
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-sans mt-0.5">{service.description}</p>
                                )}
                              </td>
                              <td className="p-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                                {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {service.basePrice.toLocaleString()}
                              </td>
                              <td className="p-3">
                                <div className="flex flex-wrap gap-1.5 max-w-md">
                                  {insuranceProviders.filter(p => p.status === 'active' && p.id !== 'INS-CASH').length === 0 ? (
                                    <span className="text-[10px] text-slate-400 italic">No insurance schemes active</span>
                                  ) : (
                                    insuranceProviders
                                      .filter(p => p.status === 'active' && p.id !== 'INS-CASH')
                                      .map(p => {
                                        const hasOverride = p.customTariffs && p.customTariffs[itemKey] !== undefined;
                                        const finalPrice = hasOverride 
                                          ? p.customTariffs![itemKey]
                                          : Math.round(service.basePrice * (1 + (p.defaultMarkupPercent / 100)));

                                        return (
                                          <span 
                                            key={p.id}
                                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                                              hasOverride 
                                                ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700' 
                                                : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                                            }`}
                                            title={hasOverride ? `${p.name}: Custom agreed tariff override` : `${p.name}: Auto ${p.defaultMarkupPercent}% markup`}
                                          >
                                            {p.code}: {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {finalPrice.toLocaleString()}
                                            {hasOverride && <span className="ml-1 text-purple-600 dark:text-purple-400 font-black">★</span>}
                                          </span>
                                        );
                                      })
                                  )}
                                </div>
                              </td>
                              <td className="p-3 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenConsultationTariff(service)}
                                    className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900/80 text-purple-700 dark:text-purple-300 font-bold text-[11px] rounded-lg border border-purple-200 dark:border-purple-800 cursor-pointer flex items-center gap-1"
                                    title="Edit Cash Price & Scheme Tariffs"
                                  >
                                    <Edit className="w-3 h-3" />
                                    <span>Edit Tariffs</span>
                                  </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

          {/* ========================================================= */}
          {/* SUBTAB 2: CLINICAL PROCEDURES CATALOGUE */}
          {/* ========================================================= */}
          {priceSubTab === 'procedures' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search minor surgeries & clinical procedures..."
                    value={procedureSearchQuery}
                    onChange={(e) => setProcedureSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-rose-600"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400 px-2 py-1 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    Currency: <strong>{isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNewProcName('');
                      setNewProcCode(`PROC-${Date.now().toString().slice(-4)}`);
                      setNewProcPrice('1000');
                      setNewProcDesc('');
                      setIsAddProcedureModalOpen(true);
                    }}
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Add Clinical Procedure</span>
                  </button>
                </div>
              </div>

              {/* Procedures Table */}
              {clinicalProcedures.length === 0 ? (
  <div className="bg-white dark:bg-slate-800 p-6 rounded-xl text-center space-y-4">
    <p className="text-slate-600 dark:text-slate-300">No procedures added yet.</p>
    <button
      type="button"
      className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg"
      onClick={() => {
        setNewProcName('');
        setNewProcCode(`PROC-${Date.now().toString().slice(-4)}`);
        setNewProcPrice('1000');
        setNewProcDesc('');
        setIsAddProcedureModalOpen(true);
      }}
    >
      Add Procedure
    </button>
  </div>
) : (
  <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
    <table className="w-full text-left text-xs">
      <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-mono">
        <tr>
          <th className="p-3">Code</th>
          <th className="p-3">Procedure / Minor Surgery Description</th>
          <th className="p-3 text-right">Standard Cash Rate</th>
          <th className="p-3">Insurance Scheme Tariffs</th>
          <th className="p-3 text-center">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 bg-white dark:bg-slate-800">
        {clinicalProcedures
          .filter(p =>
            p.name.toLowerCase().includes(procedureSearchQuery.toLowerCase()) ||
            (p.code && p.code.toLowerCase().includes(procedureSearchQuery.toLowerCase()))
          )
          .map((proc) => {
            const itemKey = proc.code || proc.id;
            return (
              <tr key={proc.id} className="hover:bg-rose-50/40 dark:hover:bg-slate-700/30 transition-colors">
                <td className="p-3 font-mono font-bold text-rose-700 dark:text-rose-400">
                  {proc.code || proc.id}
                </td>
                <td className="p-3">
                  <p className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                    {proc.name}
                  </p>
                  {proc.description && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-sans mt-0.5">
                      {proc.description}
                    </p>
                  )}
                </td>
                <td className="p-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                  {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {proc.basePrice.toLocaleString()}
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1.5 max-w-md">
                    {insuranceProviders.filter(p => p.status === 'active' && p.id !== 'INS-CASH').length === 0 ? (
                      <span className="text-[10px] text-slate-400 italic">No insurance schemes active</span>
                    ) : (
                      insuranceProviders
                        .filter(p => p.status === 'active' && p.id !== 'INS-CASH')
                        .map(p => {
                          const hasOverride = p.customTariffs && p.customTariffs[itemKey] !== undefined;
                          const finalPrice = hasOverride
                            ? p.customTariffs![itemKey]
                            : Math.round(proc.basePrice * (1 + p.defaultMarkupPercent / 100));
                          return (
                            <span
                              key={p.id}
                              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                                hasOverride
                                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700'
                                  : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                              }`}
                              title={hasOverride ? `${p.name}: Custom agreed tariff override` : `${p.name}: Auto ${p.defaultMarkupPercent}% markup`}
                            >
                              {p.code}: {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {finalPrice.toLocaleString()}
                              {hasOverride && <span className="ml-1 text-rose-600 dark:text-rose-400 font-black">★</span>}
                            </span>
                          );
                        })
                    )}
                  </div>
                </td>
                <td className="p-3 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenProcedureTariff(proc)}
                      className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/80 text-rose-700 dark:text-rose-300 font-bold text-[11px] rounded-lg border border-rose-200 dark:border-rose-800 cursor-pointer flex items-center gap-1"
                      title="Edit Cash Rate & Insurance Tariffs"
                    >
                      <Edit className="w-3 h-3" />
                      <span>Edit Tariffs</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProcedure(proc.id)}
                      className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                      title="Delete Procedure"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
      </tbody>
    </table>
  </div>
)}
            </div>
          )}

          {/* ========================================================= */}
          {/* SUBTAB 3: LAB TESTS & FEES CATALOGUE */}
          {/* ========================================================= */}
          {priceSubTab === 'labs' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search laboratory diagnostic tests..."
                    value={labSearchQuery}
                    onChange={(e) => setLabSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-purple-600"
                  />
                </div>

                <form onSubmit={handleAddLabTest} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="New Test Name"
                    value={newLabName}
                    onChange={(e) => setNewLabName(e.target.value)}
                    className="w-48 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Cash Fee"
                    value={newLabPrice}
                    onChange={(e) => setNewLabPrice(e.target.value)}
                    className="w-24 text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Test</span>
                  </button>
                </form>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-mono">
                    <tr>
                      <th className="p-3">Investigation Name</th>
                      <th className="p-3 text-right">Standard Cash Fee</th>
                      <th className="p-3">Insurance Tariffs Summary</th>
                      <th className="p-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 bg-white dark:bg-slate-800">
                    {customLabsList
                      .filter(l => l.name.toLowerCase().includes(labSearchQuery.toLowerCase()))
                      .map((lab) => (
                        <tr key={lab.name} className="hover:bg-purple-50/40 dark:hover:bg-slate-700/30 transition-colors">
                          <td className="p-3 font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                            <TestTube className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                            <span>{lab.name}</span>
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                            {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {lab.price.toLocaleString()}
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1.5 max-w-md">
                              {insuranceProviders.filter(p => p.status === 'active' && p.id !== 'INS-CASH').length === 0 ? (
                                <span className="text-[10px] text-slate-400 italic">No insurance schemes active</span>
                              ) : (
                                insuranceProviders
                                  .filter(p => p.status === 'active' && p.id !== 'INS-CASH')
                                  .map(p => {
                                    const hasOverride = p.customTariffs && p.customTariffs[lab.name] !== undefined;
                                    const finalPrice = hasOverride 
                                      ? p.customTariffs![lab.name]
                                      : Math.round(lab.price * (1 + (p.defaultMarkupPercent / 100)));

                                    return (
                                      <span 
                                        key={p.id}
                                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                                          hasOverride 
                                            ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700' 
                                            : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                                        }`}
                                      >
                                        {p.code}: {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {finalPrice.toLocaleString()}
                                        {hasOverride && <span className="ml-1 text-purple-600 dark:text-purple-400 font-black">★</span>}
                                      </span>
                                    );
                                  })
                              )}
                            </div>
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenLabTariff(lab)}
                                className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900/80 text-purple-700 dark:text-purple-300 font-bold text-[11px] rounded-lg border border-purple-200 dark:border-purple-800 cursor-pointer flex items-center gap-1"
                              >
                                <Edit className="w-3 h-3" />
                                <span>Edit Tariffs</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveLabTest(lab.name)}
                                className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* SUBTAB 4: MEDICINES & SUPPLIES CATALOGUE */}
          {/* ========================================================= */}
          {priceSubTab === 'inventory' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2 flex-1 max-w-lg">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search medicines by name or code..."
                      value={inventorySearchQuery}
                      onChange={(e) => setInventorySearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-emerald-600"
                    />
                  </div>

                  <select
                    value={inventoryCategoryFilter}
                    onChange={(e) => setInventoryCategoryFilter(e.target.value)}
                    className="text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-emerald-600"
                  >
                    <option value="all">All Categories</option>
                    <option value="Antibiotic">Antibiotic</option>
                    <option value="Analgesic">Analgesic</option>
                    <option value="Antimalarial">Antimalarial</option>
                    <option value="Antihypertensive">Antihypertensive</option>
                    <option value="Antidiabetic">Antidiabetic</option>
                    <option value="Antihistamine">Antihistamine</option>
                    <option value="Gastrointestinal">Gastrointestinal</option>
                    <option value="IV Fluid">IV Fluid</option>
                    <option value="Medical Supply">Medical Supply</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsBulkCsvModalOpen(true)}
                    className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/80 text-emerald-700 dark:text-emerald-300 font-bold text-xs rounded-xl border border-emerald-200 dark:border-emerald-800 transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                    title="Bulk upload medicines catalogue via CSV spreadsheet with auto-generated drug codes"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>📥 Bulk CSV Importer</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenAddMedicineWithTariffs}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Register New Medicine & Set Tariffs</span>
                  </button>
                </div>
              </div>

              {/* Medicines Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs max-h-[600px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-mono sticky top-0 z-10">
                    <tr>
                      <th className="p-3">Medicine / Item</th>
                      <th className="p-3">Category</th>
                      <th className="p-3 text-right">Cost Price</th>
                      <th className="p-3 text-right">Cash Selling Price</th>
                      <th className="p-3">Insurance Tariffs Overview</th>
                      <th className="p-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 bg-white dark:bg-slate-800">
                    {inventory
                      .filter(item => {
                        const matchQuery = item.name.toLowerCase().includes(inventorySearchQuery.toLowerCase()) ||
                          (item.code && item.code.toLowerCase().includes(inventorySearchQuery.toLowerCase()));
                        const matchCat = inventoryCategoryFilter === 'all' || item.category === inventoryCategoryFilter;
                        return matchQuery && matchCat;
                      })
                      .map((item) => (
                        <tr key={item.id} className="hover:bg-emerald-50/40 dark:hover:bg-slate-700/30 transition-colors">
                          <td className="p-3">
                            <p className="font-bold text-slate-900 dark:text-slate-100">{item.name}</p>
                            {item.genericName && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 italic font-mono">
                                Generic: {item.genericName}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                              <span>Code: {item.code || item.id}</span>
                              <span>• UoM: {item.dispensingUnit || item.unit}</span>
                              {item.dosageForm && <span>• {item.dosageForm}</span>}
                              <span>• Stock: {item.bulkStock + item.dispensaryStock}</span>
                              {item.prescribable === false && (
                                <span className="px-1 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 font-bold">
                                  Non-Prescribable
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                              {item.category}
                            </span>
                          </td>
                          <td className="p-3 text-right font-mono text-slate-500 dark:text-slate-400">
                            {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {(item.costPrice || 0).toLocaleString()}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                            {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {item.unitPrice.toLocaleString()}
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1.5 max-w-sm">
                              {insuranceProviders.filter(p => p.status === 'active' && p.id !== 'INS-CASH').length === 0 ? (
                                <span className="text-[10px] text-slate-400 italic">No insurance schemes active</span>
                              ) : (
                                insuranceProviders
                                  .filter(p => p.status === 'active' && p.id !== 'INS-CASH')
                                  .map(p => {
                                    const hasOverride = p.customTariffs && p.customTariffs[item.id] !== undefined;
                                    const finalPrice = hasOverride 
                                      ? p.customTariffs![item.id]
                                      : Math.round(item.unitPrice * (1 + (p.defaultMarkupPercent / 100)));

                                    return (
                                      <span 
                                        key={p.id}
                                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                                          hasOverride 
                                            ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700' 
                                            : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                                        }`}
                                      >
                                        {p.code}: {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {finalPrice.toLocaleString()}
                                        {hasOverride && <span className="ml-1 text-purple-600 dark:text-purple-400 font-black">★</span>}
                                      </span>
                                    );
                                  })
                              )}
                            </div>
                          </td>
                          <td className="p-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleOpenMedicationTariff(item)}
                              className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/80 text-blue-700 dark:text-blue-300 font-bold text-[11px] rounded-lg border border-blue-200 dark:border-blue-800 cursor-pointer flex items-center gap-1 mx-auto"
                            >
                              <Edit className="w-3 h-3" />
                              <span>Edit Tariffs</span>
                            </button>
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

      {/* ========================================================================= */}
      {/* TAB 3: DEFINITIONS (PRESENTING COMPLAINTS & DIAGNOSES ONLY) */}
      {/* ========================================================================= */}
      {(activeTab === 'definitions' || activeTab === 'catalogues') && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-6">
          
          <div className="bg-purple-50/70 dark:bg-purple-950/40 p-5 rounded-2xl border border-purple-200 dark:border-purple-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div>
              <h4 className="font-bold text-base text-purple-950 dark:text-purple-200 flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#8D4BD5] dark:text-purple-400" />
                Clinical Definitions Catalog
              </h4>
              <p className="text-xs text-purple-800 dark:text-purple-300 font-sans mt-0.5">
                Manage presenting complaints and clinical diagnoses used by clinicians during consultations. (For fee catalogues, see <strong className="text-purple-700 dark:text-purple-300 cursor-pointer underline" onClick={() => setActiveTab('prices')}>Price Catalogues</strong>).
              </p>
            </div>

            <div className="flex bg-white dark:bg-slate-900 p-1 rounded-xl border border-purple-200 dark:border-purple-800 gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setCatalogSubTab('symptoms')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  catalogSubTab === 'symptoms'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <HeartPulse className="w-3.5 h-3.5" />
                <span>Complaints</span>
              </button>

              <button
                type="button"
                onClick={() => setCatalogSubTab('diagnoses')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  catalogSubTab === 'diagnoses'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Diagnoses</span>
              </button>
            </div>
          </div>

          {/* Complaints Subtab */}
          {catalogSubTab === 'symptoms' && (
            <div className="space-y-4">
              <form onSubmit={handleAddSymptom} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter presenting complaint / symptom name (e.g. Cough, High Grade Fever)..."
                  value={newSymptom}
                  onChange={(e) => setNewSymptom(e.target.value)}
                  className="flex-1 text-xs font-semibold border border-purple-200 dark:border-purple-800 rounded-xl px-3.5 py-2.5 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-[#8D4BD5]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Complaint</span>
                </button>
              </form>

              <div className="flex flex-wrap gap-2.5 p-4 border border-slate-200 dark:border-slate-700 rounded-2xl bg-slate-50/50 dark:bg-slate-900/50 min-h-[160px]">
                {symptomsList.map((sym, idx) => (
                  <div key={`${sym}-${idx}`} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-purple-300 rounded-xl px-3.5 py-2 flex items-center gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 shadow-2xs group transition-all">
                    <span>{sym}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSymptom(sym)}
                      className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-0.5 rounded transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Diagnoses Subtab */}
          {catalogSubTab === 'diagnoses' && (
            <div className="space-y-4">
              <form onSubmit={handleAddDiagnosis} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter clinical diagnosis / ICD code (e.g. Malaria (Uncomplicated), Acute Bronchitis)..."
                  value={newDiagnosis}
                  onChange={(e) => setNewDiagnosis(e.target.value)}
                  className="flex-1 text-xs font-semibold border border-purple-200 dark:border-purple-800 rounded-xl px-3.5 py-2.5 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-[#8D4BD5]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Diagnosis</span>
                </button>
              </form>

              <div className="flex flex-wrap gap-2.5 p-4 border border-slate-200 dark:border-slate-700 rounded-2xl bg-slate-50/50 dark:bg-slate-900/50 min-h-[160px]">
                {diagnosesList.map((diag, idx) => (
                  <div key={`${diag}-${idx}`} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-purple-300 rounded-xl px-3.5 py-2 flex items-center gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 shadow-2xs group transition-all">
                    <span>{diag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveDiagnosis(diag)}
                      className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-0.5 rounded transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB: INSURANCE PROVIDERS */}
      {/* ========================================================================= */}
      {activeTab === 'insurance' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-6">

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-700">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-headline flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                Insurance Providers & Health Schemes
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
                Register the insurance companies and medical aid schemes your clinic accepts. Once added, they will automatically appear in the <strong className="text-purple-700 dark:text-purple-300 cursor-pointer underline" onClick={() => setActiveTab('prices')}>Price Catalogues</strong> tab, where you can set agreed tariff prices per provider for every consultation, procedure, lab test, and medicine.
              </p>
              <div className="flex items-start gap-2 mt-2 p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl">
                <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <p className="text-[11px] text-blue-800 dark:text-blue-200">
                  <strong>How it works:</strong> After you register a provider here (e.g. "MASM"), go to <em>Price Catalogues → Consultations</em> and click <em>Edit Tariffs</em> on any service. You will see a field to enter the specific agreed price for "MASM". Repeat for Procedures, Lab Tests, and Medicines.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenAddProviderModal}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 self-start"
            >
              <Plus className="w-4 h-4" />
              <span>+ Register Insurance Provider</span>
            </button>
          </div>

          {/* Providers List */}
          {insuranceProviders.filter(p => p.id !== 'INS-CASH').length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-2xl bg-purple-50 dark:bg-purple-950/40 flex items-center justify-center">
                  <ShieldCheck className="w-8 h-8 text-purple-400 dark:text-purple-500" />
                </div>
              </div>
              <div>
                <p className="font-bold text-slate-700 dark:text-slate-300 text-sm">No Insurance Providers Registered Yet</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  Click <strong>"+ Register Insurance Provider"</strong> above to add your first insurance company or medical aid scheme (e.g. MASM, MedHealth, Blue Cross, Liberty Health).
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenAddProviderModal}
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer mx-auto"
              >
                <Plus className="w-4 h-4" />
                <span>+ Register First Insurance Provider</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {insuranceProviders.filter(p => p.id !== 'INS-CASH').map((prov) => (
                <div
                  key={prov.id}
                  className={`p-4 rounded-2xl border shadow-2xs space-y-3 flex flex-col justify-between transition-all ${
                    prov.status === 'active'
                      ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 opacity-70'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-800 shrink-0">
                            {prov.code}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            prov.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-slate-100 text-slate-500 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                          }`}>
                            {prov.status === 'active' ? '● Active' : '○ Inactive'}
                          </span>
                        </div>
                        <h5 className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-1 truncate">{prov.name}</h5>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                          {prov.type?.replace(/_/g, ' ') || 'Insurance Scheme'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
                      <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                        <span className="text-[10px] text-slate-400 uppercase block mb-0.5">Default Markup</span>
                        <span className="font-bold text-purple-700 dark:text-purple-300">
                          {prov.defaultMarkupPercent > 0 ? '+' : ''}{prov.defaultMarkupPercent}%
                        </span>
                        <span className="text-[10px] text-slate-400 block">of cash price</span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                        <span className="text-[10px] text-slate-400 uppercase block mb-0.5">Patient Copay</span>
                        <span className="font-bold text-indigo-700 dark:text-indigo-300">{prov.copayPercent ?? 10}%</span>
                        <span className="text-[10px] text-slate-400 block">of invoice</span>
                      </div>
                    </div>

                    {(prov.claimSubmissionEmail || prov.claimSubmissionPhone) && (
                      <div className="space-y-1">
                        {prov.claimSubmissionPhone && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Phone className="w-3 h-3 shrink-0" />
                            {prov.claimSubmissionPhone}
                          </p>
                        )}
                        {prov.claimSubmissionEmail && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Mail className="w-3 h-3 shrink-0" />
                            {prov.claimSubmissionEmail}
                          </p>
                        )}
                      </div>
                    )}

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                      Custom tariff overrides: <strong className="text-purple-600 dark:text-purple-400">{Object.keys(prov.customTariffs || {}).length} items</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => handleOpenEditProviderModal(prov)}
                      className="flex-1 py-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-[11px] rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer flex items-center justify-center gap-1"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = insuranceProviders.map(p =>
                          p.id === prov.id ? { ...p, status: p.status === 'active' ? 'inactive' as const : 'active' as const } : p
                        );
                        setInsuranceProviders(updated);
                        onSaveSettings({ ...settings, insuranceProviders: updated });
                        if (onUpdateInsuranceProviders) onUpdateInsuranceProviders(updated);
                      }}
                      className={`flex-1 py-1.5 font-bold text-[11px] rounded-xl border cursor-pointer flex items-center justify-center gap-1 transition-all ${
                        prov.status === 'active'
                          ? 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                          : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                      }`}
                    >
                      {prov.status === 'active' ? <ToggleLeft className="w-3.5 h-3.5" /> : <ToggleRight className="w-3.5 h-3.5" />}
                      <span>{prov.status === 'active' ? 'Deactivate' : 'Activate'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProvider(prov.id)}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl cursor-pointer"
                      title="Remove Insurance Provider"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: USERS & ROLES */}
      {/* ========================================================================= */}
      {activeTab === 'users' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-700 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-headline">
                Clinic Staff Accounts & Access Roles
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage operational user accounts and permissions for Doctors, Nurses, Lab Techs, Pharmacists, and Cashiers.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsAddingUser(!isAddingUser)}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isAddingUser ? 'Cancel New User' : '+ Add Staff User'}</span>
            </button>
          </div>

          {isAddingUser && (
            <form onSubmit={handleCreateUserSubmit} className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-purple-200 dark:border-purple-800/80 space-y-4 animate-fade-in">
              <h4 className="font-bold text-xs uppercase tracking-wider text-purple-900 dark:text-purple-300 font-mono flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-purple-600" />
                Register New Staff User
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Full Staff Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newStaffName}
                    onChange={(e) => setNewStaffName(e.target.value)}
                    placeholder="e.g. Dr. Joyce Banda"
                    className="w-full text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl p-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Username / Login ID
                  </label>
                  <input
                    type="text"
                    value={newStaffUsername}
                    onChange={(e) => setNewStaffUsername(e.target.value)}
                    placeholder="e.g. joyce.banda"
                    className="w-full text-xs font-mono font-bold border border-slate-200 dark:border-slate-700 rounded-xl p-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Initial Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPasswordVisible ? "text" : "password"}
                      required
                      minLength={8}
                      value={newStaffPassword}
                      onChange={(e) => setNewStaffPassword(e.target.value)}
                      placeholder="Min 8 chars (letter + number)"
                      className="w-full text-xs font-mono font-bold border border-slate-200 dark:border-slate-700 rounded-xl pl-2.5 pr-8 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPasswordVisible(!showNewPasswordVisible)}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showNewPasswordVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    System Access Role *
                  </label>
                  <select
                    value={newStaffRole}
                    onChange={(e) => setNewStaffRole(e.target.value as UserRole)}
                    className="w-full text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-xl p-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  >
                    <option value="doctor">Medical Doctor</option>
                    <option value="nurse">Nurse Triage</option>
                    <option value="lab_tech">Lab Technician</option>
                    <option value="pharmacist">Pharmacist</option>
                    <option value="billing">Billing Cashier</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingUser(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Create User Account</span>
                </button>
              </div>
            </form>
          )}

          {/* Users Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-mono">
                <tr>
                  <th className="p-3">Staff Name</th>
                  <th className="p-3">Username</th>
                  <th className="p-3">Access Role</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 bg-white dark:bg-slate-800">
                {staffUsers.map((user) => {
                  const roleMeta = ROLE_LABELS[user.role] || { label: user.role, bg: 'bg-slate-100', text: 'text-slate-800' };
                  return (
                    <tr key={user.id} className="hover:bg-purple-50/40 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="p-3 font-bold text-slate-900 dark:text-slate-100">
                        {user.name}
                      </td>
                      <td className="p-3 font-mono text-slate-600 dark:text-slate-400">
                        @{user.username || user.name.toLowerCase().replace(/[^a-z0-9]/g, '.')}
                      </td>
                      <td className="p-3">
                        <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold border ${roleMeta.bg} ${roleMeta.text}`}>
                          {roleMeta.label}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          user.status === 'active' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300' 
                            : 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950 dark:text-rose-300'
                        }`}>
                          {user.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleStaffStatus(user.id)}
                            className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                          >
                            {user.status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetTargetUser(user);
                              setResetNewPassword('');
                              setShowResetPasswordVisible(false);
                            }}
                            className="px-2.5 py-1 text-[11px] font-bold bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 rounded-lg border border-purple-200 dark:border-purple-800 cursor-pointer flex items-center gap-1"
                          >
                            <KeyRound className="w-3 h-3" />
                            <span>Reset Pass</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <SecurityAuditPanel />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: PAYMENT METHODS */}
      {/* ========================================================================= */}
      {activeTab === 'payments' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-700 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-headline">
                Accepted Payment Channels & Merchant Accounts
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configure payment options available at the cashier billing desk for patient settlement.
              </p>
            </div>
          </div>

          <form onSubmit={handleQuickAddMethod} className="flex gap-2">
            <input
              type="text"
              required
              placeholder="Payment Method Name (e.g. TNM Mpamba, Airtel Money, National Bank POS)..."
              value={quickPmName}
              onChange={(e) => setQuickPmName(e.target.value)}
              className="flex-1 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-purple-600"
            />
            <input
              type="text"
              placeholder="Account / Till / Phone No."
              value={quickPmAccount}
              onChange={(e) => setQuickPmAccount(e.target.value)}
              className="w-56 text-xs font-mono font-bold border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-purple-600"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add Method</span>
            </button>
          </form>

          {/* Payment Methods Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {paymentMethods.map((pm) => (
              <div
                key={pm.id}
                className={`p-4 rounded-2xl border transition-all ${
                  pm.isDefault 
                    ? 'border-purple-400 bg-purple-50/40 dark:bg-purple-950/20 shadow-xs' 
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xs'
                } flex flex-col justify-between space-y-3`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                        {pm.category === 'cash' && <Coins className="w-4 h-4" />}
                        {pm.category === 'mobile_money' && <Smartphone className="w-4 h-4" />}
                        {pm.category === 'card' && <CreditCard className="w-4 h-4" />}
                        {pm.category === 'bank_transfer' && <Landmark className="w-4 h-4" />}
                        {pm.category === 'insurance_copay' && <ShieldCheck className="w-4 h-4" />}
                        {pm.category === 'cheque' && <Receipt className="w-4 h-4" />}
                        {pm.category === 'other' && <Wallet className="w-4 h-4" />}
                      </span>
                      <div>
                        <h5 className="font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          {pm.name}
                          {pm.isDefault && (
                            <span className="bg-purple-600 text-white text-[9px] font-mono font-black px-1.5 py-0.5 rounded">
                              DEFAULT
                            </span>
                          )}
                        </h5>
                        <span className="text-[10px] font-mono text-slate-400 uppercase">
                          {pm.category.replace('_', ' ')} • Code: {pm.code}
                        </span>
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      pm.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-400'
                    }`}>
                      {pm.status.toUpperCase()}
                    </span>
                  </div>

                  {pm.accountNumberOrPhone && (
                    <div className="mt-2.5 p-2 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-100 dark:border-slate-700 text-xs font-mono">
                      <span className="text-[10px] text-slate-400 block uppercase">Account / Till / Phone</span>
                      <strong className="text-slate-800 dark:text-slate-200">{pm.accountNumberOrPhone}</strong>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-700 text-xs">
                  <div className="flex items-center gap-1.5">
                    {!pm.isDefault && pm.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => handleSetDefaultPaymentMethod(pm.id)}
                        className="text-[11px] font-bold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleTogglePaymentStatus(pm.id)}
                      className="text-[11px] font-bold text-slate-500 hover:underline cursor-pointer"
                    >
                      {pm.status === 'active' ? 'Disable' : 'Enable'}
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEditPaymentModal(pm)}
                      className="p-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
                      title="Edit Details"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    {!pm.isSystemDefault && !pm.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleDeletePaymentMethod(pm.id)}
                        className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                        title="Delete Method"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODALS */}
      {/* ========================================================================= */}

      <EditTariffRateModal
        kind="consultation"
        isOpen={Boolean(editingConsultationItem)}
        subtitle={editingConsultationItem ? `${editingConsultationItem.name} (${editingConsultationItem.code || editingConsultationItem.id})` : ''}
        currencyLabel={isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency}
        price={editingConsultationPrice}
        onPriceChange={setEditingConsultationPrice}
        tariffs={editingConsultationTariffs}
        onTariffsChange={setEditingConsultationTariffs}
        insuranceProviders={insuranceProviders}
        onClose={() => setEditingConsultationItem(null)}
        onSubmit={handleSaveConsultationTariff}
      />

      <AddClinicalServiceModal
        kind="consultation"
        isOpen={isAddConsultationModalOpen}
        currencyLabel={isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency}
        name={newConsultName}
        onNameChange={setNewConsultName}
        code={newConsultCode}
        onCodeChange={setNewConsultCode}
        price={newConsultPrice}
        onPriceChange={setNewConsultPrice}
        desc={newConsultDesc}
        onDescChange={setNewConsultDesc}
        onClose={() => setIsAddConsultationModalOpen(false)}
        onSubmit={handleSaveNewConsultation}
      />

      <EditTariffRateModal
        kind="procedure"
        isOpen={Boolean(editingProcedureItem)}
        subtitle={editingProcedureItem ? `${editingProcedureItem.name} (${editingProcedureItem.code || editingProcedureItem.id})` : ''}
        currencyLabel={isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency}
        price={editingProcedurePrice}
        onPriceChange={setEditingProcedurePrice}
        tariffs={editingProcedureTariffs}
        onTariffsChange={setEditingProcedureTariffs}
        insuranceProviders={insuranceProviders}
        onClose={() => setEditingProcedureItem(null)}
        onSubmit={handleSaveProcedureTariff}
      />

      <AddClinicalServiceModal
        kind="procedure"
        isOpen={isAddProcedureModalOpen}
        currencyLabel={isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency}
        name={newProcName}
        onNameChange={setNewProcName}
        code={newProcCode}
        onCodeChange={setNewProcCode}
        price={newProcPrice}
        onPriceChange={setNewProcPrice}
        desc={newProcDesc}
        onDescChange={setNewProcDesc}
        onClose={() => setIsAddProcedureModalOpen(false)}
        onSubmit={handleSaveNewProcedure}
      />

      {/* MODAL 5: EDIT PAYMENT METHOD */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 space-y-4 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-headline font-bold text-base text-slate-900 dark:text-slate-100">
                Edit Payment Method
              </h3>
              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePaymentModal} className="space-y-3">
              <div>
                <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Method Name *
                </label>
                <input
                  type="text"
                  required
                  value={pmName}
                  onChange={(e) => setPmName(e.target.value)}
                  className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Account Number / Till / Phone
                </label>
                <input
                  type="text"
                  value={pmAccount}
                  onChange={(e) => setPmAccount(e.target.value)}
                  className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Cashier Instructions
                </label>
                <textarea
                  rows={2}
                  value={pmInstructions}
                  onChange={(e) => setPmInstructions(e.target.value)}
                  className="w-full text-xs border border-slate-300 dark:border-slate-700 rounded-xl p-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: REGISTER / EDIT INSURANCE SCHEME */}
      {isProviderModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                <h3 className="font-headline font-bold text-base text-slate-900 dark:text-slate-100">
                  {editingProviderId ? 'Edit Insurance Scheme' : 'Register New Insurance Scheme'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsProviderModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProviderModal} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Scheme Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MASM, MedHealth, Blue Cross"
                    value={provName}
                    onChange={(e) => setProvName(e.target.value)}
                    className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-purple-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Scheme Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MASM, MEDH"
                    value={provCode}
                    onChange={(e) => setProvCode(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-purple-600 uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Scheme Type
                  </label>
                  <select
                    value={provType}
                    onChange={(e) => setProvType(e.target.value as InsuranceProviderType)}
                    className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-purple-600"
                  >
                    <option value="private_insurance">Private Insurance</option>
                    <option value="corporate">Corporate / Employer</option>
                    <option value="schemes">Government / Social</option>
                    <option value="ngo">NGO / Development</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-purple-700 dark:text-purple-300 uppercase mb-1">
                    Default Markup %
                  </label>
                  <input
                    type="number"
                    step="any"
                    placeholder="15"
                    value={provMarkup}
                    onChange={(e) => setProvMarkup(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-purple-300 dark:border-purple-700 rounded-xl px-3 py-2 bg-purple-50/50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200 focus:outline-purple-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-indigo-700 dark:text-indigo-300 uppercase mb-1">
                    Patient Copay %
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    max="100"
                    placeholder="10"
                    value={provCopay}
                    onChange={(e) => setProvCopay(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-indigo-300 dark:border-indigo-700 rounded-xl px-3 py-2 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 focus:outline-purple-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Claims Contact Email
                  </label>
                  <input
                    type="email"
                    placeholder="claims@insurer.com"
                    value={provEmail}
                    onChange={(e) => setProvEmail(e.target.value)}
                    className="w-full text-xs border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Helpline Phone
                  </label>
                  <input
                    type="text"
                    placeholder="+265 1 234 567"
                    value={provPhone}
                    onChange={(e) => setProvPhone(e.target.value)}
                    className="w-full text-xs border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsProviderModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Insurance Scheme</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* MODAL 8: EDIT MEDICINE CASH PRICE & INSURANCE TARIFFS */}
      {editingMedicationTariffItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 space-y-5 animate-scale-up max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                  <Pill className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-headline font-bold text-base text-slate-900 dark:text-slate-100">
                    Edit Medicine Pricing & Insurance Tariffs
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    {editingMedicationTariffItem.code || editingMedicationTariffItem.id} • {editingMedicationTariffItem.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingMedicationTariffItem(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMedicationTariff} className="space-y-4 overflow-y-auto pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Medicine / Supply Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingMedName}
                    onChange={(e) => setEditingMedName(e.target.value)}
                    className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Generic Name (Active Ingredient)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Amoxicillin"
                    value={editingMedGenericName}
                    onChange={(e) => setEditingMedGenericName(e.target.value)}
                    className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Therapeutic Category *
                  </label>
                  <select
                    value={editingMedCategory}
                    onChange={(e) => setEditingMedCategory(e.target.value as InventoryItem['category'])}
                    className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-blue-600"
                  >
                    <option value="Antibiotic">Antibiotic</option>
                    <option value="Analgesic">Analgesic / Pain Relief</option>
                    <option value="Antimalarial">Antimalarial</option>
                    <option value="Antihypertensive">Antihypertensive</option>
                    <option value="Antidiabetic">Antidiabetic</option>
                    <option value="Antihistamine">Antihistamine</option>
                    <option value="Gastrointestinal">Gastrointestinal</option>
                    <option value="IV Fluid">IV Fluids & Electrolytes</option>
                    <option value="Medical Supply">Medical Supplies & Consumables</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Dosage Form
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Tablet, Capsule, Syrup, Injection"
                    value={editingMedDosageForm}
                    onChange={(e) => setEditingMedDosageForm(e.target.value)}
                    className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Strength (Value & Unit)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="e.g. 500"
                      value={editingMedStrengthValue}
                      onChange={(e) => setEditingMedStrengthValue(e.target.value)}
                      className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-blue-600"
                    />
                    <input
                      type="text"
                      placeholder="e.g. mg, g, mL"
                      value={editingMedStrengthUnit}
                      onChange={(e) => setEditingMedStrengthUnit(e.target.value)}
                      className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Dispensing Unit of Measure (UoM) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tablets, Capsules, Bottles, Vials"
                    value={editingMedDispensingUnit}
                    onChange={(e) => {
                      setEditingMedDispensingUnit(e.target.value);
                      setEditingMedUnit(e.target.value);
                    }}
                    className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-blue-600 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Route
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Oral, IV, IM, Topical"
                    value={editingMedRoute}
                    onChange={(e) => setEditingMedRoute(e.target.value)}
                    className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Batch / Lot Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BT-2026-X"
                    value={editingMedBatchNumber}
                    onChange={(e) => setEditingMedBatchNumber(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    value={editingMedExpiryDate}
                    onChange={(e) => setEditingMedExpiryDate(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-blue-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                    <input
                      type="checkbox"
                      checked={editingMedPrescribable}
                      onChange={(e) => setEditingMedPrescribable(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span>Prescribable by Clinicians (Visible in Prescriptions dropdown)</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Procurement Cost Price ({isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={editingMedCost}
                    onChange={(e) => setEditingMedCost(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-blue-600"
                  />
                </div>

                <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800/80 space-y-1">
                  <label className="block text-xs font-mono font-bold text-emerald-900 dark:text-emerald-200 uppercase">
                    Selling Cash Price ({isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency}) *
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={editingMedPrice}
                    onChange={(e) => setEditingMedPrice(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-emerald-300 dark:border-emerald-700 rounded-xl px-3 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-emerald-600"
                  />
                </div>
              </div>

              {/* Insurance Tariffs for this medication */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-purple-600" />
                    Insurance Scheme Selling Prices
                  </h4>
                  <span className="text-[10px] text-slate-400">Leave blank for auto provider markup</span>
                </div>

                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {insuranceProviders.filter(p => p.status === 'active' && p.id !== 'INS-CASH').map((prov) => {
                    const customVal = editingMedTariffs[prov.id];
                    const autoTariff = Math.round((parseFloat(editingMedPrice) || 0) * (1 + (prov.defaultMarkupPercent / 100)));
                    const isCustom = customVal !== undefined && customVal !== '';

                    return (
                      <div key={prov.id} className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-200">{prov.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            Auto (+{prov.defaultMarkupPercent}%): {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {autoTariff.toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            step="any"
                            min="0"
                            placeholder={autoTariff.toString()}
                            value={customVal || ''}
                            onChange={(e) => setEditingMedTariffs(prev => ({ ...prev, [prov.id]: e.target.value }))}
                            className={`w-32 text-xs font-mono font-bold text-right border rounded-xl px-2.5 py-1.5 focus:outline-blue-600 ${
                              isCustom 
                                ? 'border-purple-400 bg-purple-50 dark:bg-purple-950 text-purple-900 dark:text-purple-200' 
                                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200'
                            }`}
                          />
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() => {
                                const copy = { ...editingMedTariffs };
                                delete copy[prov.id];
                                setEditingMedTariffs(copy);
                              }}
                              className="text-[10px] text-purple-600 hover:underline cursor-pointer"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingMedicationTariffItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Pricing & Tariffs</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <EditTariffRateModal
        kind="lab"
        isOpen={Boolean(editingLabTariffItem)}
        subtitle={editingLabTariffItem?.name || ''}
        currencyLabel={isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency}
        price={editingLabPrice}
        onPriceChange={setEditingLabPrice}
        tariffs={editingLabTariffs}
        onTariffsChange={setEditingLabTariffs}
        insuranceProviders={insuranceProviders}
        onClose={() => setEditingLabTariffItem(null)}
        onSubmit={handleSaveLabTariff}
      />

      {/* MODAL 10: ADD NEW MEDICINE / SUPPLY */}
      {isAddMedicineModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 space-y-5 animate-scale-up max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-headline font-bold text-base text-slate-900 dark:text-slate-100">
                    Register New Medicine / Supply
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Define inventory catalog item, non-insured cash price, and insurance tariffs.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddMedicineModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewMedicineWithTariffs} className="space-y-4 overflow-y-auto pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Medicine / Item Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Amoxicillin 500mg"
                    value={newMedName}
                    onChange={(e) => setNewMedName(e.target.value)}
                    className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-emerald-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Generic Name (Active Ingredient)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Amoxicillin"
                    value={newMedGenericName}
                    onChange={(e) => setNewMedGenericName(e.target.value)}
                    className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-emerald-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Therapeutic Category *
                  </label>
                  <select
                    value={newMedCategory}
                    onChange={(e) => setNewMedCategory(e.target.value as InventoryItem['category'])}
                    className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-emerald-600"
                  >
                    <option value="Antibiotic">Antibiotic</option>
                    <option value="Analgesic">Analgesic / Pain Relief</option>
                    <option value="Antimalarial">Antimalarial</option>
                    <option value="Antihypertensive">Antihypertensive</option>
                    <option value="Antidiabetic">Antidiabetic</option>
                    <option value="Antihistamine">Antihistamine</option>
                    <option value="Gastrointestinal">Gastrointestinal</option>
                    <option value="IV Fluid">IV Fluids & Electrolytes</option>
                    <option value="Medical Supply">Medical Supplies & Consumables</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Dosage Form
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Tablet, Capsule, Syrup, Injection"
                    value={newMedDosageForm}
                    onChange={(e) => setNewMedDosageForm(e.target.value)}
                    className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-emerald-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Strength (Value & Unit)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="e.g. 500"
                      value={newMedStrengthValue}
                      onChange={(e) => setNewMedStrengthValue(e.target.value)}
                      className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-emerald-600"
                    />
                    <input
                      type="text"
                      placeholder="e.g. mg, g, mL"
                      value={newMedStrengthUnit}
                      onChange={(e) => setNewMedStrengthUnit(e.target.value)}
                      className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-emerald-600"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Dispensing Unit of Measure (UoM) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tablets, Capsules, Bottles, Vials"
                    value={newMedDispensingUnit}
                    onChange={(e) => {
                      setNewMedDispensingUnit(e.target.value);
                      setNewMedUnit(e.target.value);
                    }}
                    className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-emerald-600 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Administration Route
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Oral, IV, IM, Topical"
                    value={newMedRoute}
                    onChange={(e) => setNewMedRoute(e.target.value)}
                    className="w-full text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-emerald-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Batch / Lot Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BT-2026-001"
                    value={newMedBatchNumber}
                    onChange={(e) => setNewMedBatchNumber(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-emerald-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    value={newMedExpiryDate}
                    onChange={(e) => setNewMedExpiryDate(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-emerald-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Inventory SKU Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. AMX-500"
                    value={newMedCode}
                    onChange={(e) => setNewMedCode(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 uppercase"
                  />
                </div>

                <div className="space-y-1 flex items-end">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 w-full">
                    <input
                      type="checkbox"
                      checked={newMedPrescribable}
                      onChange={(e) => setNewMedPrescribable(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span>Prescribable by Clinicians</span>
                  </label>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-purple-600" />
                    Agreed Insurance Scheme Rates
                  </h4>
                  <span className="text-[10px] text-slate-400">Leave blank for auto markup</span>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {insuranceProviders.filter(p => p.status === 'active' && p.id !== 'INS-CASH').map((prov) => {
                    const customVal = newMedTariffs[prov.id];
                    const autoTariff = Math.round((parseFloat(newMedPrice) || 0) * (1 + (prov.defaultMarkupPercent / 100)));

                    return (
                      <div key={prov.id} className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-200">{prov.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            Auto (+{prov.defaultMarkupPercent}%): {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {autoTariff.toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            step="any"
                            min="0"
                            placeholder={autoTariff.toString()}
                            value={customVal || ''}
                            onChange={(e) => setNewMedTariffs(prev => ({ ...prev, [prov.id]: e.target.value }))}
                            className="w-32 text-xs font-mono font-bold text-right border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-emerald-600"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddMedicineModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Register Into Catalog</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BULK MEDICINES CSV IMPORTER */}
      {isBulkCsvModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-4xl w-full p-6 space-y-5 animate-scale-up max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-headline font-bold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <span>Medicines Catalogue Bulk CSV Importer</span>
                    <span className="text-[11px] font-mono font-bold bg-emerald-100 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full">
                      Auto Item Code Enabled
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Import pharmaceutical items in bulk. Item codes are automatically formatted to avoid mistakes and duplicates.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsBulkCsvModalOpen(false);
                  setBulkCsvItems([]);
                  setBulkCsvText('');
                }}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto pr-1 flex-1">
              {/* Step 1: Download Specification Template Banner */}
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-1 text-xs">
                  <p className="font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                    <Download className="w-4 h-4 text-emerald-600" />
                    Medicines Catalogue Spreadsheet Format
                  </p>
                  <p className="text-emerald-800 dark:text-emerald-300 text-[11px]">
                    Includes all pharmaceutical attributes: Category, Drug Name, Generic Name, Form, Strength, Dispensing UoM, Stock, Prices, Expiry Date & Prescribable.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadMedicinesTemplate}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Template CSV</span>
                </button>
              </div>

              {bulkImportSuccessMsg && (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-xs border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 font-bold shadow-2xs">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  {bulkImportSuccessMsg}
                </div>
              )}

              {/* Step 2: Upload or Paste */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-emerald-500 rounded-2xl p-5 text-center flex flex-col items-center justify-center space-y-2 bg-slate-50 dark:bg-slate-800/40 transition-colors">
                  <div className="p-3 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-2xl">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Upload Medicines CSV
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Upload your clinic medicines CSV file
                    </p>
                  </div>
                  <label className="px-4 py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold rounded-xl shadow-2xs cursor-pointer hover:bg-slate-800 transition-all inline-block mt-1">
                    <span>Browse CSV File</span>
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          const text = event.target?.result as string;
                          if (text) {
                            setBulkCsvText(text);
                            parseMedicinesCsv(text);
                          }
                        };
                        reader.readAsText(file);
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="space-y-1.5 flex flex-col">
                  <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Or Paste CSV Data
                  </label>
                  <textarea
                    rows={5}
                    placeholder="Category,Drug Name,Generic Name,Dosage Form,Strength Value,Strength Unit,Concentration (mg/mL),Units per Pack,Container Size (mL),Dispensing UoM,Route,Current Stock Qty,Dispensary Stock,Reorder Level,Unit Cost,Selling Price,Supplier,Batch No,Expiry Date,Prescribable&#10;Antibiotic,Amoxil 500mg Caps,Amoxicillin,Capsule,500,mg,,100,,Capsules,Oral,2000,200,50,35,80,Medical Stores,BT-2026-A1,2027-12-31,Y"
                    value={bulkCsvText}
                    onChange={(e) => {
                      setBulkCsvText(e.target.value);
                      parseMedicinesCsv(e.target.value);
                    }}
                    className="w-full text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-emerald-500 flex-1"
                  />
                </div>
              </div>

              {/* Step 3: Validation & Auto-code Preview */}
              {bulkCsvItems.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100">
                        CSV Preview ({bulkCsvItems.filter(p => p.isValid).length} Valid / {bulkCsvItems.length} Total)
                      </h4>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      Item codes are automatically generated
                    </span>
                  </div>

                  <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs max-h-[280px] overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase sticky top-0 z-10">
                        <tr>
                          <th className="p-2.5">Status</th>
                          <th className="p-2.5">Auto Item Code</th>
                          <th className="p-2.5">Drug Name</th>
                          <th className="p-2.5">Generic Name</th>
                          <th className="p-2.5">Category</th>
                          <th className="p-2.5">Form / Strength</th>
                          <th className="p-2.5">Dispense UoM</th>
                          <th className="p-2.5 text-right">Cost Price</th>
                          <th className="p-2.5 text-right">Cash Selling Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {bulkCsvItems.map((row, idx) => (
                          <tr key={idx} className={row.isValid ? 'hover:bg-slate-50/50 dark:hover:bg-slate-800/40' : 'bg-rose-50/50 dark:bg-rose-950/20'}>
                            <td className="p-2.5">
                              {row.isValid ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                  <Check className="w-3 h-3" /> Valid
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300" title={row.errors.join(', ')}>
                                  <AlertCircle className="w-3 h-3" /> Error
                                </span>
                              )}
                            </td>
                            <td className="p-2.5 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                              <span className="bg-emerald-50 dark:bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                                {row.item.code}
                              </span>
                            </td>
                            <td className="p-2.5 font-semibold text-slate-900 dark:text-slate-100">
                              {row.item.name}
                            </td>
                            <td className="p-2.5 italic text-slate-500 dark:text-slate-400 text-[11px]">
                              {row.item.genericName || '—'}
                            </td>
                            <td className="p-2.5">
                              <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded text-[10px] font-bold">
                                {row.item.category}
                              </span>
                            </td>
                            <td className="p-2.5 text-[11px]">
                              {row.item.dosageForm} {row.item.strengthValue ? `(${row.item.strengthValue}${row.item.strengthUnit || 'mg'})` : ''}
                            </td>
                            <td className="p-2.5 font-mono text-[11px]">
                              {row.item.dispensingUnit}
                            </td>
                            <td className="p-2.5 text-right font-mono text-slate-500 dark:text-slate-400">
                              {(row.item.costPrice || 0).toLocaleString()}
                            </td>
                            <td className="p-2.5 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                              {row.item.unitPrice.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsBulkCsvModalOpen(false);
                  setBulkCsvItems([]);
                  setBulkCsvText('');
                }}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={bulkCsvItems.filter(p => p.isValid).length === 0}
                onClick={handleCommitBulkMedicines}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition-all cursor-pointer flex items-center gap-2 ${
                  bulkCsvItems.filter(p => p.isValid).length > 0
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>Commit {bulkCsvItems.filter(p => p.isValid).length} Medicines to Catalogue</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 11: RESET USER PASSWORD */}
      {resetTargetUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 space-y-4 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-purple-700 dark:text-purple-300">
                <KeyRound className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                <h3 className="font-headline font-bold text-base text-slate-900 dark:text-slate-100">
                  Reset Account Password
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setResetTargetUser(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 bg-purple-50/70 dark:bg-purple-950/40 rounded-2xl border border-purple-200/80 dark:border-purple-800/80 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-600 text-white font-bold text-xs flex items-center justify-center uppercase shrink-0">
                {resetTargetUser.name.slice(0, 2)}
              </div>
              <div>
                <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{resetTargetUser.name}</p>
                <p className="text-xs text-purple-800 dark:text-purple-300 font-mono">
                  @{resetTargetUser.username || resetTargetUser.name.toLowerCase().replace(/[^a-z0-9]/g, '.')} • {resetTargetUser.role.toUpperCase()}
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!resetNewPassword.trim()) return;
                if (onResetStaffPassword) {
                  onResetStaffPassword(resetTargetUser.id, resetNewPassword.trim());
                } else if (resetTargetUser) {
                  resetTargetUser.password = resetNewPassword.trim();
                }
                setSaveSuccessMsg(`Password for user "${resetTargetUser.name}" reset successfully!`);
                setResetTargetUser(null);
                setResetNewPassword('');
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 flex items-center justify-between">
                  <span>New Password *</span>
                  <button
                    type="button"
                    onClick={() => {
                      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$';
                      let gen = '';
                      for (let i = 0; i < 10; i++) gen += chars.charAt(Math.floor(Math.random() * chars.length));
                      setResetNewPassword(gen);
                      setShowResetPasswordVisible(true);
                    }}
                    className="text-[10px] text-purple-600 dark:text-purple-400 hover:underline font-normal cursor-pointer"
                  >
                    ⚡ Auto-Generate
                  </button>
                </label>

                <div className="relative">
                  <input
                    type={showResetPasswordVisible ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder="Enter new password (min 6 chars)"
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 rounded-xl pl-3 pr-8 py-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-purple-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPasswordVisible(!showResetPasswordVisible)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showResetPasswordVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                <p className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                  Password Recovery Workflow:
                </p>
                <p>
                  Setting a new password updates the user's login access immediately. The user will be required to authenticate with this new password on their next sign-in.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setResetTargetUser(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer flex items-center gap-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Update Password</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

