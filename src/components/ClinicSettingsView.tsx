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
import { DatabaseBackupRestorePanel } from './settings/DatabaseBackupRestorePanel';
import { AddClinicalServiceModal, EditTariffRateModal } from './settings/ServiceTariffModals';
import { generateDrugSerialCode } from '../utils/drugCode';
import { mergeLabCatalog } from '../utils/labCatalog';
import {
  ALL_MODULE_KEYS,
  MODULE_DEFINITIONS,
  getDefaultModulesForRole,
  getModuleLabel,
  getUserAllowedModules,
  hasCustomModules,
} from '../utils/accessControl';
import { toast } from '../lib/toast';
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
  AlertCircle,
  RefreshCw
} from 'lucide-react';

export type ClinicSettingsTab = 'general' | 'prices' | 'users' | 'catalogues' | 'definitions' | 'insurance' | 'payments';

interface ClinicSettingsViewProps {
  settings: ClinicSettings;
  onSaveSettings: (newSettings: ClinicSettings) => void;
  staffUsers: StaffUser[];
  onAddStaffUser: (newUser: Omit<StaffUser, 'id' | 'joinedDate'>) => void;
  onUpdateStaffUser?: (updated: Pick<StaffUser, 'id' | 'name' | 'role' | 'allowedModules'>) => void;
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
  stock_manager: { label: 'Stock Manager', bg: 'bg-cyan-50 dark:bg-cyan-950/60 border-cyan-200 dark:border-cyan-800', text: 'text-cyan-700 dark:text-cyan-300' },
  admin: { label: 'Administrator', bg: 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700', text: 'text-slate-800 dark:text-slate-200' }
};

export default function ClinicSettingsView({
  settings,
  onSaveSettings,
  staffUsers,
  onAddStaffUser,
  onUpdateStaffUser,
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
  const [clinicAddress, setClinicAddress] = useState(settings.clinicAddress || '');
  const [clinicPhone, setClinicPhone] = useState(settings.clinicPhone || '');
  const [clinicEmail, setClinicEmail] = useState(settings.clinicEmail || '');
  const [clinicTagline, setClinicTagline] = useState(settings.clinicTagline || '');
  const [consultationFee, setConsultationFee] = useState<string>(
    settings.defaultConsultationFee !== undefined ? settings.defaultConsultationFee.toString() : '1500'
  );
  const [artAccessFee, setArtAccessFee] = useState<string>(
    (settings.defaultArtAccessFee ?? settings.defaultConsultationFee ?? 1500).toString()
  );

  useEffect(() => {
    setClinicName(settings.clinicName || 'MediCore OPD Clinic');
    setCurrency(settings.currency || activeCurrency || 'MWK');
    setPrefixInput(currentPrefix || settings.patientIdPrefix || 'P');
    setLogoUrl(settings.logoUrl || '');
    setLogoPlaceholderType(settings.logoPlaceholderType || 'heart');
    setClinicAddress(settings.clinicAddress || '');
    setClinicPhone(settings.clinicPhone || '');
    setClinicEmail(settings.clinicEmail || '');
    setClinicTagline(settings.clinicTagline || '');
  }, [
    settings.clinicName,
    settings.currency,
    settings.patientIdPrefix,
    settings.logoUrl,
    settings.logoPlaceholderType,
    settings.clinicAddress,
    settings.clinicPhone,
    settings.clinicEmail,
    settings.clinicTagline,
    activeCurrency,
    currentPrefix
  ]);

  useEffect(() => {
    if (settings.defaultConsultationFee !== undefined) {
      setConsultationFee(settings.defaultConsultationFee.toString());
    }
    setArtAccessFee((settings.defaultArtAccessFee ?? settings.defaultConsultationFee ?? 1500).toString());
  }, [settings.defaultConsultationFee, settings.defaultArtAccessFee]);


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

  // Drug code generator helper (3 first letters of drug + random numbers)
  const generateSettingDrugCode = (name: string, category: string, takenCodes?: Iterable<string>): string => {
    const existing = takenCodes ? takenCodes : inventory.map(i => i.code);
    return generateDrugSerialCode(name, category, existing);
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
    const usedCodesInBatch = new Set<string>(inventory.map(i => i.code.toLowerCase()));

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
      if (bulkStr !== '') {
        const b = parseFloat(bulkStr);
        if (!isNaN(b) && b >= 0) bulkStock = b;
      }

      const dispStr = getCol(['dispensarystock', 'dispstock'], 12);
      if (dispStr !== '') {
        const d = parseFloat(dispStr);
        if (!isNaN(d) && d >= 0) dispensaryStock = d;
      }

      const minStr = getCol(['reorderlevel', 'minthreshold', 'threshold'], 13);
      if (minStr !== '') {
        const m = parseFloat(minStr);
        if (!isNaN(m) && m >= 0) minThreshold = m;
      }

      const costStr = getCol(['unitcost', 'costprice', 'cost'], 14);
      if (costStr !== '') {
        const c = parseFloat(costStr);
        if (!isNaN(c) && c >= 0) unitCostVal = c;
      }

      const priceStr = getCol(['sellingprice', 'unitprice', 'price'], 15);
      if (priceStr !== '') {
        const p = parseFloat(priceStr);
        if (!isNaN(p) && p >= 0) unitPriceVal = p;
      }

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

      // Auto-generate item code (3 first letters + random numbers) to avoid manual errors and collisions
      const autoCode = generateSettingDrugCode(name, category, usedCodesInBatch);
      usedCodesInBatch.add(autoCode.toLowerCase());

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
  const [isNewMedCodeManual, setIsNewMedCodeManual] = useState(false);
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
  const [newMedCost, setNewMedCost] = useState('0');
  const [newMedPrice, setNewMedPrice] = useState('0');
  const [newMedBulkStock, setNewMedBulkStock] = useState('0');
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
      toast.warning('Standard system default methods (e.g. Cash) cannot be deleted. You may disable them if needed.');
      return;
    }
    if (pm.isDefault) {
      toast.warning('Cannot delete the primary active default payment method. Please set another method as default first.');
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
      toast.warning('Direct cash billing profile cannot be deleted.');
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

    // 2. Update the baseline consultation fee if the standard service was edited
    let newDefaultConsultFee = settings.defaultConsultationFee;
    if (editingConsultationItem.id === 'CONS-OPD-01') {
      newDefaultConsultFee = parsedPrice;
      setConsultationFee(parsedPrice.toString());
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
      defaultConsultationFee: newDefaultConsultFee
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
    setEditingMedPrice((med.unitPrice ?? 0).toString());
    setEditingMedCost((med.costPrice ?? 0).toString());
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
    setEditingMedThreshold((med.minThreshold ?? 50).toString());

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

    const rawPrice = editingMedPrice.trim() === '' ? 0 : parseFloat(editingMedPrice);
    const rawCost = editingMedCost.trim() === '' ? 0 : parseFloat(editingMedCost);
    const rawThreshold = editingMedThreshold.trim() === '' ? 50 : parseInt(editingMedThreshold, 10);
    const parsedPrice = !isNaN(rawPrice) && rawPrice >= 0 ? rawPrice : editingMedicationTariffItem.unitPrice;
    const parsedCost = !isNaN(rawCost) && rawCost >= 0 ? rawCost : (editingMedicationTariffItem.costPrice ?? 0);
    const parsedThreshold = !isNaN(rawThreshold) && rawThreshold >= 0 ? rawThreshold : editingMedicationTariffItem.minThreshold;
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

    const rawLabPrice = editingLabPrice.trim() === '' ? 0 : parseFloat(editingLabPrice);
    const parsedPrice = !isNaN(rawLabPrice) && rawLabPrice >= 0 ? rawLabPrice : editingLabTariffItem.price;

    const existingLab = customLabsList.some((lab) => lab.name === editingLabTariffItem.name);
    const updatedLabsList = existingLab
      ? customLabsList.map((lab) =>
          lab.name === editingLabTariffItem.name ? { ...lab, price: parsedPrice } : lab
        )
      : [...customLabsList, { ...editingLabTariffItem, price: parsedPrice }];
    setCustomLabsList(updatedLabsList);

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
      customLabTests: updatedLabsList,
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
    setNewMedName('');
    setNewMedGenericName('');
    setNewMedCode('');
    setIsNewMedCodeManual(false);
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
    setNewMedCost('0');
    setNewMedPrice('0');
    setNewMedBulkStock('0');
    setNewMedThreshold('50');
    setNewMedTariffs({});
    setIsAddMedicineModalOpen(true);
  };

  const handleSaveNewMedicineWithTariffs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMedName.trim()) return;

    const rawPrice = newMedPrice.trim() === '' ? 0 : parseFloat(newMedPrice);
    const rawCost = newMedCost.trim() === '' ? 0 : parseFloat(newMedCost);
    const rawBulk = newMedBulkStock.trim() === '' ? 0 : parseInt(newMedBulkStock, 10);
    const rawThreshold = newMedThreshold.trim() === '' ? 50 : parseInt(newMedThreshold, 10);
    const parsedPrice = !isNaN(rawPrice) && rawPrice >= 0 ? rawPrice : 0;
    const parsedCost = !isNaN(rawCost) && rawCost >= 0 ? rawCost : 0;
    const parsedBulk = !isNaN(rawBulk) && rawBulk >= 0 ? rawBulk : 0;
    const parsedThreshold = !isNaN(rawThreshold) && rawThreshold >= 0 ? rawThreshold : 50;
    const finalCode = newMedCode.trim().toUpperCase() || generateDrugSerialCode(newMedName, newMedCategory, inventory.map(i => i.code));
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
  const [newStaffModules, setNewStaffModules] = useState<UserRole[]>(() => getDefaultModulesForRole('doctor'));
  const [showNewPasswordVisible, setShowNewPasswordVisible] = useState(false);

  // Edit Staff Access Modal State
  const [editingStaffUser, setEditingStaffUser] = useState<StaffUser | null>(null);
  const [editStaffName, setEditStaffName] = useState('');
  const [editStaffRole, setEditStaffRole] = useState<UserRole>('doctor');
  const [editStaffModules, setEditStaffModules] = useState<UserRole[]>([]);

  // Reset Password Modal State
  const [resetTargetUser, setResetTargetUser] = useState<StaffUser | null>(null);
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [showResetPasswordVisible, setShowResetPasswordVisible] = useState(false);

  // Definitions state
  const [catalogSubTab, setCatalogSubTab] = useState<'symptoms' | 'diagnoses'>('symptoms');
  const [newSymptom, setNewSymptom] = useState('');
  const [newDiagnosis, setNewDiagnosis] = useState('');
  
  // Custom Labs List (persisted via ClinicSettings.customLabTests)
  const [customLabsList, setCustomLabsList] = useState<{ name: string; price: number }[]>(
    () => (Array.isArray(settings.customLabTests) ? settings.customLabTests : [])
  );
  const [newLabName, setNewLabName] = useState('');
  const [newLabPrice, setNewLabPrice] = useState('1000');
  const labCatalog = mergeLabCatalog(customLabsList);
  const filteredLabCatalog = labCatalog.filter((lab) => {
    const query = labSearchQuery.trim().toLowerCase();
    return (
      !query ||
      lab.name.toLowerCase().includes(query) ||
      (lab.category || '').toLowerCase().includes(query) ||
      lab.parameters.some((parameter) => parameter.name.toLowerCase().includes(query))
    );
  });

  useEffect(() => {
    if (Array.isArray(settings.customLabTests)) {
      setCustomLabsList(settings.customLabTests);
    }
  }, [settings.customLabTests]);

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = clinicName.trim() || 'MediCore OPD Clinic';
    const finalCurrency = isCustomCurrencyMode 
      ? (customCurrency.trim().toUpperCase() || 'MWK') 
      : currency;
    const finalPrefix = prefixInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || 'P';

    const parsedConsultFee = consultationFee.trim() !== '' ? Math.max(0, parseFloat(consultationFee) || 0) : 1500;
    const parsedArtAccessFee =
      artAccessFee.trim() !== '' ? Math.max(0, parseFloat(artAccessFee) || 0) : (settings.defaultConsultationFee ?? 1500);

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
      defaultRegistrationFee: 0,
      defaultArtAccessFee: parsedArtAccessFee,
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
      toast.warning('Initial password must be at least 8 characters and include a letter plus a number or special character.');
      return;
    }

    const selectedModules = newStaffRole === 'admin'
      ? [...ALL_MODULE_KEYS]
      : (newStaffModules.length > 0 ? newStaffModules : [newStaffRole]);

    onAddStaffUser({
      name: newStaffName.trim(),
      username: finalUsername,
      password: finalPassword,
      email: '',
      phone: '',
      role: newStaffRole,
      status: 'active',
      mustChangePassword: true,
      allowedModules: newStaffRole === 'admin' ? undefined : selectedModules
    });

    setNewStaffName('');
    setNewStaffUsername('');
    setNewStaffPassword('');
    setNewStaffModules(getDefaultModulesForRole(newStaffRole));
    setIsAddingUser(false);
    setSaveSuccessMsg(`Staff user "${finalUsername}" created successfully!`);
    setTimeout(() => {
      setSaveSuccessMsg('');
    }, 3000);
  };

  const openEditStaffModal = (user: StaffUser) => {
    setEditingStaffUser(user);
    setEditStaffName(user.name);
    setEditStaffRole(user.role);
    setEditStaffModules(getUserAllowedModules(user));
  };

  const toggleModuleInList = (list: UserRole[], mod: UserRole): UserRole[] => {
    if (list.includes(mod)) {
      if (list.length === 1) return list;
      return list.filter((m) => m !== mod);
    }
    return [...list, mod];
  };

  const handleSaveEditStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaffUser || !onUpdateStaffUser) return;
    const trimmedName = editStaffName.trim();
    if (!trimmedName) return;

    const finalModules =
      editStaffRole === 'admin'
        ? undefined
        : editStaffModules.length > 0
        ? editStaffModules
        : [editStaffRole];

    onUpdateStaffUser({
      id: editingStaffUser.id,
      name: trimmedName,
      role: editStaffRole,
      allowedModules: finalModules,
    });
    setEditingStaffUser(null);
    setSaveSuccessMsg(`Access permissions for "${trimmedName}" updated successfully!`);
    setTimeout(() => setSaveSuccessMsg(''), 3000);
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
    const nextList = [...customLabsList, { name: newLabName.trim(), price: priceNum }];
    setCustomLabsList(nextList);
    onSaveSettings({ ...settings, customLabTests: nextList });
    setNewLabName('');
    setNewLabPrice('1000');
    setSaveSuccessMsg(`Added "${newLabName.trim()}" to lab fee catalog!`);
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  const handleRemoveLabTest = (name: string) => {
    const nextList = customLabsList.filter(l => l.name !== name);
    setCustomLabsList(nextList);
    onSaveSettings({ ...settings, customLabTests: nextList });
  };

  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.warning('Logo image file exceeds 2MB limit. Please upload a smaller image.');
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
        <div className="bg-white dark:bg-[#151a33] rounded-[14px] p-6 border border-[#d9dcee] dark:border-[#2c3262] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] border border-[#d9dcee] dark:border-[#3a4180] flex items-center justify-center text-[#5b3fd0] dark:text-[#c4b5fd] shrink-0">
              <Sliders className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#1a1d33] dark:text-white font-headline">Clinic Setup</h2>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">Configure clinic branding, service price catalogues, clinical definitions, users, and insurance schemes.</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex bg-[#f4f5fb] dark:bg-[#0b0e1f] p-1.5 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] gap-1 overflow-x-auto self-start md:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('general')}
              className={`px-3.5 py-2 rounded-[8px] font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'general'
                  ? 'bg-[#7c5cf0] text-white shadow-xs'
                  : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Branding & Info</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('prices')}
              className={`px-3.5 py-2 rounded-[8px] font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'prices'
                  ? 'bg-[#7c5cf0] text-white shadow-xs'
                  : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
              }`}
            >
              <Tag className="w-4 h-4" />
              <span>Price Catalogues</span>
            </button>
            
            <button
              type="button"
              onClick={() => setActiveTab('definitions')}
              className={`px-3.5 py-2 rounded-[8px] font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'definitions' || activeTab === 'catalogues'
                  ? 'bg-[#7c5cf0] text-white shadow-xs'
                  : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Definitions</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`px-3.5 py-2 rounded-[8px] font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'users'
                  ? 'bg-[#7c5cf0] text-white shadow-xs'
                  : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Users</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('payments')}
              className={`px-3.5 py-2 rounded-[8px] font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'payments'
                  ? 'bg-[#7c5cf0] text-white shadow-xs'
                  : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>Payment Methods</span>
            </button>
          </div>
        </div>
      )}

      {saveSuccessMsg && (
        <div className="p-3.5 rounded-[12px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 text-xs border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 font-medium animate-fade-in shadow-xs">
          <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: CLINIC BRANDING & INFO */}
      {/* ========================================================================= */}
      {activeTab === 'general' && (
        <div className="space-y-6">
        <form onSubmit={handleSaveGeneral} className="bg-white dark:bg-[#151a33] rounded-[14px] p-6 border border-[#d9dcee] dark:border-[#2c3262] shadow-xs space-y-6">
          
          {/* Top row: Clinic Name, Currency, and Patient ID Prefix */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            
            {/* 1. Clinic Name */}
            <div className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2 flex flex-col justify-between">
              <label className="block text-xs font-mono font-bold text-[#1a1d33] dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                1. Clinic Name
              </label>
              <input
                type="text"
                required
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                placeholder="e.g. Lilongwe OPD Community Clinic"
                className="w-full text-sm font-semibold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3.5 py-2 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] transition-all"
              />
            </div>

            {/* 2. Currency */}
            <div className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2 flex flex-col justify-between">
              <label className="block text-xs font-mono font-bold text-[#1a1d33] dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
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
                      className={`py-1.5 px-3 rounded-[8px] text-xs font-bold font-mono transition-all border cursor-pointer text-center ${
                        isSelected 
                          ? 'bg-[#7c5cf0] text-white border-[#7c5cf0] shadow-xs' 
                          : 'bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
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
                  className="text-[11px] font-mono font-bold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer flex items-center gap-1"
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
                      className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] uppercase"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* 3. Patient ID Prefix */}
            <div className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2 flex flex-col justify-between">
              <label className="block text-xs font-mono font-bold text-[#1a1d33] dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <Hash className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                3. Patient ID Prefix
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={prefixInput}
                  onChange={(e) => setPrefixInput(e.target.value)}
                  placeholder="e.g. P, OPD"
                  maxLength={6}
                  className="w-24 text-sm font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-2 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] uppercase"
                />
                <span className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-mono">
                  Sample: <strong className="text-[#5b3fd0] dark:text-[#c4b5fd] bg-white dark:bg-[#151a33] px-2 py-0.5 rounded-[6px] border border-[#d9dcee] dark:border-[#2c3262]">{prefixInput.trim().toUpperCase() || 'P'}-001</strong>
                </span>
              </div>
            </div>

          </div>

          {/* 4. Standard Quick Fees Card */}
          <div className="p-5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-mono font-bold text-[#1a1d33] dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Stethoscope className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                  4. Baseline Service Fees (Cash)
                </label>
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-sans mt-0.5">
                  Registration is free. Configure service charges below; for procedures, lab tests & medicine tariffs, see the <strong className="text-[#5b3fd0] dark:text-[#c4b5fd] cursor-pointer hover:underline" onClick={() => setActiveTab('prices')}>Price Catalogues</strong> tab.
                </p>
              </div>
              <span className="text-[11px] font-mono text-[#4a5072] dark:text-[#b4bad6] bg-white dark:bg-[#151a33] px-2.5 py-0.5 rounded-[6px] border border-[#d9dcee] dark:border-[#2c3262] self-start sm:self-auto">
                Base Currency: <strong className="text-[#1a1d33] dark:text-white">{isCustomCurrencyMode ? (customCurrency.trim().toUpperCase() || 'MWK') : currency}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="p-4 bg-white dark:bg-slate-800 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#1a1d33] dark:text-white flex items-center gap-1.5">
                    <Stethoscope className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                    Doctor Consultation Fee (Cash)
                  </label>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#d9dcee] dark:border-[#3a4180]">
                    Per Visit
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] shrink-0 min-w-[40px]">
                    {isCustomCurrencyMode ? (customCurrency.trim().toUpperCase() || 'MWK') : currency}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(e.target.value)}
                    placeholder="e.g. 1500 (or 0 for free)"
                    className="w-full text-sm font-mono tabular-nums font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>
                <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                  Applied to patient invoice upon clinician completing consultation.
                </p>
              </div>

              <div className="p-4 bg-white dark:bg-slate-800 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#1a1d33] dark:text-white flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ART Access Fee (Cash)
                  </label>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-[6px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    Per ART Visit
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] shrink-0 min-w-[40px]">
                    {isCustomCurrencyMode ? (customCurrency.trim().toUpperCase() || 'MWK') : currency}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={artAccessFee}
                    onChange={(e) => setArtAccessFee(e.target.value)}
                    placeholder="e.g. 1500 (or 0 for free)"
                    className="w-full text-sm font-mono tabular-nums font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>
                <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                  Charged once for the ART service visit. ARV medicines are not billed; patient registration is always free.
                </p>
              </div>
            </div>
          </div>

          {/* 5. Logo & Official Header Card */}
          <div className="p-5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] space-y-4">
            <label className="block text-xs font-mono font-bold text-[#1a1d33] dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd]" />
              5. Clinic Logo & Official Document Header
            </label>

            <div className="bg-white dark:bg-[#151a33] p-4 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h5 className="text-xs font-bold text-[#1a1d33] dark:text-white">Clinic Branding Logo</h5>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-sans">Upload your clinic's graphic logo or choose a medical symbol placeholder.</p>
                </div>
                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoUrl('')}
                    className="px-2.5 py-1 text-[11px] font-mono font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-[8px] flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove Logo
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="border-2 border-dashed border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-center hover:border-[#7c5cf0] transition-colors">
                  <input 
                    type="file" 
                    accept="image/*" 
                    id="logo-file-input" 
                    onChange={handleLogoFileUpload} 
                    className="hidden" 
                  />
                  <label htmlFor="logo-file-input" className="cursor-pointer flex flex-col items-center justify-center space-y-1">
                    <Upload className="w-5 h-5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                    <span className="text-xs font-bold text-[#1a1d33] dark:text-white">Upload Image File</span>
                    <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6]">PNG, JPG, SVG or WEBP (Max 2MB)</span>
                  </label>
                </div>

                <div className="bg-[#f4f5fb] dark:bg-[#0b0e1f] p-3 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-1.5">
                  <span className="text-[10px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase block">Logo Icon Style (When no image uploaded)</span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(['heart', 'cross', 'caduceus', 'shield', 'hospital'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setLogoPlaceholderType(type)}
                        className={`p-1.5 rounded-[8px] border text-xs font-mono capitalize transition-all cursor-pointer flex items-center gap-1 ${
                          logoPlaceholderType === type
                            ? 'bg-[#7c5cf0] text-white border-[#7c5cf0] shadow-2xs font-bold'
                            : 'bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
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
                <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase mb-1">
                  Or Enter Image Web URL
                </label>
                <input
                  type="url"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://example.com/images/clinic-logo.png"
                  className="w-full text-xs font-mono border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-mono font-bold text-[#1a1d33] dark:text-[#e8eaf6] uppercase mb-1 flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                  Facility Subtitle / Tagline
                </label>
                <input
                  type="text"
                  value={clinicTagline}
                  onChange={(e) => setClinicTagline(e.target.value)}
                  placeholder="Outpatient & Emergency Medical Center"
                  className="w-full text-xs font-medium border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-2.5 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-[#1a1d33] dark:text-[#e8eaf6] uppercase mb-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                  Clinic Physical Address
                </label>
                <input
                  type="text"
                  value={clinicAddress}
                  onChange={(e) => setClinicAddress(e.target.value)}
                  placeholder="P.O. Box 30201, Capital City, Lilongwe, Malawi"
                  className="w-full text-xs font-medium border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-2.5 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-[#1a1d33] dark:text-[#e8eaf6] uppercase mb-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                  Official Phone Number(s)
                </label>
                <input
                  type="tel"
                  value={clinicPhone}
                  onChange={(e) => setClinicPhone(e.target.value)}
                  placeholder="+265 1 772 000 / +265 999 123 456"
                  className="w-full text-xs font-mono border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-2.5 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-[#1a1d33] dark:text-[#e8eaf6] uppercase mb-1 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                  Official Email Address
                </label>
                <input
                  type="email"
                  value={clinicEmail}
                  onChange={(e) => setClinicEmail(e.target.value)}
                  placeholder="info@clinic.mw"
                  className="w-full text-xs font-mono border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-2.5 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                />
              </div>
            </div>

            <div className="space-y-1.5 pt-2">
              <span className="text-[11px] font-mono font-bold text-[#1a1d33] dark:text-[#e8eaf6] uppercase tracking-wider flex items-center gap-1">
                <Printer className="w-3.5 h-3.5 text-[#4a5072] dark:text-[#b4bad6]" />
                Live Print Letterhead Header Preview
              </span>
              <div className="p-4 bg-white dark:bg-[#151a33] print:bg-white border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px]">
                <PrintHeader
                  settings={{
                    clinicName: clinicName.trim() || 'MediCore OPD Clinic',
                    currency: isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency,
                    patientIdPrefix: prefixInput,
                    logoUrl: logoUrl.trim() || undefined,
                    logoPlaceholderType: logoPlaceholderType,
                    clinicAddress: clinicAddress.trim() || undefined,
                    clinicPhone: clinicPhone.trim() || undefined,
                    clinicEmail: clinicEmail.trim() || undefined,
                    clinicTagline: clinicTagline.trim() || undefined
                  }}
                  documentTitle="SAMPLE PRINT OUT"
                  docNumber="INV-2026-0089"
                />
                <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] italic text-center -mt-2">
                  This logo header will automatically print on all Invoices, Receipts, Prescriptions, Lab Reports, and LPOs.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs shadow-xs transition-all flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Clinic Setup & Branding</span>
            </button>
          </div>
        </form>
        <DatabaseBackupRestorePanel />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: PRICE CATALOGUES (CONSULTATIONS, PROCEDURES, LABS, MEDICINES, MATRIX) */}
      {/* ========================================================================= */}
      {activeTab === 'prices' && (
        <div className="bg-white dark:bg-[#151a33] rounded-[14px] p-6 border border-[#d9dcee] dark:border-[#2c3262] shadow-xs space-y-6">
          
          {/* Header Banner */}
          <div className="bg-[#f4f5fb] dark:bg-[#0b0e1f] p-5 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <span className="p-2.5 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#d9dcee] dark:border-[#3a4180]">
                  <Tag className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#1a1d33] dark:text-white font-headline">
                    Service & Price Catalogues
                  </h3>
                  <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
                    Configure standard non-insured cash rates and insurance scheme custom agreed tariffs.
                  </p>
                </div>
              </div>
            </div>

            {/* Price Catalogue Sub-navigation Tabs */}
            <div className="flex bg-white dark:bg-[#151a33] p-1 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] gap-1 overflow-x-auto shrink-0">
              <button
                type="button"
                onClick={() => setPriceSubTab('consultations')}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  priceSubTab === 'consultations'
                    ? 'bg-[#7c5cf0] text-white shadow-xs'
                    : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                <span>1. Consultations</span>
              </button>

              <button
                type="button"
                onClick={() => setPriceSubTab('procedures')}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  priceSubTab === 'procedures'
                    ? 'bg-[#7c5cf0] text-white shadow-xs'
                    : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>2. Procedures</span>
              </button>

              <button
                type="button"
                onClick={() => setPriceSubTab('labs')}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  priceSubTab === 'labs'
                    ? 'bg-[#7c5cf0] text-white shadow-xs'
                    : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
                }`}
              >
                <TestTube className="w-3.5 h-3.5" />
                <span>3. Lab Test Catalog</span>
              </button>

              <button
                type="button"
                onClick={() => setPriceSubTab('inventory')}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  priceSubTab === 'inventory'
                    ? 'bg-[#7c5cf0] text-white shadow-xs'
                    : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
                }`}
              >
                <Pill className="w-3.5 h-3.5" />
                <span>4. Medicines</span>
              </button>
            </div>
          </div>

          {priceSubTab === 'consultations' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <input
                  type="search"
                  aria-label="Search consultations and triage services"
                  placeholder="Search consultations & triage services..."
                  value={consultationSearchQuery}
                  onChange={(event) => setConsultationSearchQuery(event.target.value)}
                  className="w-full sm:max-w-md px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md text-foreground"
                />
                <button
                  type="button"
                  onClick={() => {
                    setNewConsultName('');
                    setNewConsultCode(`CONS-${Date.now().toString().slice(-4)}`);
                    setNewConsultPrice('1500');
                    setNewConsultDesc('');
                    setIsAddConsultationModalOpen(true);
                  }}
                  className="px-3 py-2 bg-primary text-primary-foreground font-bold text-xs rounded-md inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add consultation service
                </button>
              </div>
              <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 dark:border-slate-700 text-muted-foreground">
                    <tr>
                      <th className="p-3">Code</th>
                      <th className="p-3">Consultation / Service</th>
                      <th className="p-3 text-right">Cash rate</th>
                      <th className="p-3">Insurance scheme tariffs</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {consultationServices
                      .filter((service) =>
                        `${service.name} ${service.code || ''}`.toLowerCase().includes(consultationSearchQuery.toLowerCase())
                      )
                      .map((service) => (
                        <tr key={service.id}>
                          <td className="p-3 font-code">{service.code || service.id}</td>
                          <td className="p-3">
                            <span className="font-semibold">{service.name}</span>
                            {service.description && (
                              <span className="block text-muted-foreground">{service.description}</span>
                            )}
                          </td>
                          <td className="p-3 text-right font-code">
                            {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency}{' '}
                            {service.basePrice.toLocaleString()}
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1">
                              {insuranceProviders
                                .filter((provider) => provider.status === 'active' && provider.id !== 'INS-CASH')
                                .map((provider) => {
                                  const tariffKey = service.code || service.id;
                                  const hasOverride = provider.customTariffs?.[tariffKey] !== undefined;
                                  const rate = hasOverride
                                    ? provider.customTariffs![tariffKey]
                                    : Math.round(service.basePrice * (1 + provider.defaultMarkupPercent / 100));
                                  return (
                                    <span key={provider.id} className="rounded border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                                      {provider.code}: {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {rate.toLocaleString()}
                                    </span>
                                  );
                                })}
                            </div>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenConsultationTariff(service)}
                              className="text-primary hover:underline font-semibold"
                            >
                              Edit tariffs
                            </button>
                          </td>
                        </tr>
                      ))}
                    {consultationServices.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-muted-foreground">
                          No consultation services configured.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* SUBTAB 2: CLINICAL PROCEDURES CATALOGUE */}
          {/* ========================================================= */}
          {priceSubTab === 'procedures' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] p-3.5 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#4a5072] dark:text-[#b4bad6]" />
                  <input
                    type="text"
                    placeholder="Search minor surgeries & clinical procedures..."
                    value={procedureSearchQuery}
                    onChange={(e) => setProcedureSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-[#4a5072] dark:text-[#b4bad6] px-2.5 py-1 bg-white dark:bg-[#151a33] rounded-[8px] border border-[#d9dcee] dark:border-[#2c3262]">
                    Currency: <strong className="text-[#1a1d33] dark:text-white">{isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency}</strong>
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
                    className="px-3.5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs rounded-[10px] shadow-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Add Clinical Procedure</span>
                  </button>
                </div>
              </div>

              {/* Procedures Table */}
              {clinicalProcedures.length === 0 ? (
  <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] p-6 rounded-[12px] text-center space-y-4">
    <p className="text-[#4a5072] dark:text-[#b4bad6]">No procedures added yet.</p>
    <button
      type="button"
      className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs rounded-[10px] cursor-pointer"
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
  <div className="overflow-x-auto rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
    <table className="w-full text-left text-xs">
      <thead className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] font-mono">
        <tr>
          <th className="p-3">Code</th>
          <th className="p-3">Procedure / Minor Surgery Description</th>
          <th className="p-3 text-right">Standard Cash Rate</th>
          <th className="p-3">Insurance Scheme Tariffs</th>
          <th className="p-3 text-center">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-[#d9dcee] dark:divide-[#2c3262] bg-white dark:bg-[#151a33]">
        {clinicalProcedures
          .filter(p =>
            p.name.toLowerCase().includes(procedureSearchQuery.toLowerCase()) ||
            (p.code && p.code.toLowerCase().includes(procedureSearchQuery.toLowerCase()))
          )
          .map((proc) => {
            const itemKey = proc.code || proc.id;
            return (
              <tr key={proc.id} className="hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] transition-colors">
                <td className="p-3 font-mono tabular-nums font-bold text-[#5b3fd0] dark:text-[#c4b5fd]">
                  {proc.code || proc.id}
                </td>
                <td className="p-3">
                  <p className="font-bold text-[#1a1d33] dark:text-white flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                    {proc.name}
                  </p>
                  {proc.description && (
                    <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-sans mt-0.5">
                      {proc.description}
                    </p>
                  )}
                </td>
                <td className="p-3 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                  {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {proc.basePrice.toLocaleString()}
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1.5 max-w-md">
                    {insuranceProviders.filter(p => p.status === 'active' && p.id !== 'INS-CASH').length === 0 ? (
                      <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] italic">No insurance schemes active</span>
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
                              className={`px-2 py-0.5 rounded-[6px] text-[10px] font-mono tabular-nums font-bold border ${
                                hasOverride
                                  ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border-[#7c5cf0]/40'
                                  : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'
                              }`}
                              title={hasOverride ? `${p.name}: Custom agreed tariff override` : `${p.name}: Auto ${p.defaultMarkupPercent}% markup`}
                            >
                              {p.code}: {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {finalPrice.toLocaleString()}
                              {hasOverride && <span className="ml-1 text-[#5b3fd0] dark:text-[#c4b5fd] font-black">★</span>}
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
                      className="px-2.5 py-1 bg-[#ede9fe] hover:bg-[#ddd6fe] dark:bg-[#2a1f5c] dark:hover:bg-[#3a2a7a] text-[#5b3fd0] dark:text-[#c4b5fd] font-bold text-[11px] rounded-[8px] border border-[#d9dcee] dark:border-[#3a4180] cursor-pointer flex items-center gap-1"
                      title="Edit Cash Rate & Insurance Tariffs"
                    >
                      <Edit className="w-3 h-3" />
                      <span>Edit Tariffs</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProcedure(proc.id)}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-[8px] cursor-pointer"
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
          {/* SUBTAB 3: LAB TEST CATALOG */}
          {/* ========================================================= */}
          {priceSubTab === 'labs' && (
            <div className="space-y-4">
              <div className="rounded-[10px] border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-slate-800 px-3 py-2.5">
                <h4 className="text-xs font-bold text-foreground">Available lab tests ({labCatalog.length})</h4>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  This catalog lists tests available to order. Completed patient tests and their results are in Laboratory → Completed Tests.
                  Use Laboratory → Test Catalog to edit result parameters.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] p-3.5 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#4a5072] dark:text-[#b4bad6]" />
                  <input
                    type="text"
                    aria-label="Search available lab tests"
                    placeholder="Search test, category, or result parameter..."
                    value={labSearchQuery}
                    onChange={(e) => setLabSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                </div>

                <form onSubmit={handleAddLabTest} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="New Test Name"
                    value={newLabName}
                    onChange={(e) => setNewLabName(e.target.value)}
                    className="w-48 text-xs font-semibold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Cash Fee"
                    value={newLabPrice}
                    onChange={(e) => setNewLabPrice(e.target.value)}
                    className="w-24 text-xs font-mono tabular-nums font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs rounded-[10px] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Test</span>
                  </button>
                </form>
              </div>

              <div className="overflow-x-auto rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] bg-white dark:bg-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] font-mono">
                    <tr>
                      <th className="p-3">Lab Test</th>
                      <th className="p-3">Category & Result Parameters</th>
                      <th className="p-3 text-right">Standard Cash Fee</th>
                      <th className="p-3">Insurance Tariffs Summary</th>
                      <th className="p-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d9dcee] dark:divide-[#2c3262] bg-white dark:bg-slate-800">
                    {filteredLabCatalog.length > 0 ? filteredLabCatalog
                      .map((lab) => (
                        <tr key={lab.name} className="hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] transition-colors">
                          <td className="p-3">
                            <div className="flex items-center gap-2 font-bold text-[#1a1d33] dark:text-white">
                              <TestTube className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd] shrink-0" />
                              <span>{lab.name}</span>
                            </div>
                            <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[9px] font-mono uppercase ${
                              lab.isDefault
                                ? 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                : 'bg-purple-100 dark:bg-purple-900/70 text-purple-700 dark:text-purple-300'
                            }`}>
                              {lab.isDefault ? 'Standard' : 'Custom'}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className="text-[10px] font-semibold text-muted-foreground">{lab.category}</span>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {lab.parameters.map((parameter, index) => (
                                <span
                                  key={`${lab.name}-${parameter.name}-${index}`}
                                  className="rounded border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] text-muted-foreground"
                                >
                                  {parameter.name}: {parameter.range}{parameter.unit ? ` ${parameter.unit}` : ''}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="p-3 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                            {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {lab.price.toLocaleString()}
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1.5 max-w-md">
                              {insuranceProviders.filter(p => p.status === 'active' && p.id !== 'INS-CASH').length === 0 ? (
                                <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] italic">No insurance schemes active</span>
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
                                        className={`px-2 py-0.5 rounded-[6px] text-[10px] font-mono tabular-nums font-bold border ${
                                          hasOverride 
                                            ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border-[#7c5cf0]/40' 
                                            : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'
                                        }`}
                                      >
                                        {p.code}: {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {finalPrice.toLocaleString()}
                                        {hasOverride && <span className="ml-1 text-[#5b3fd0] dark:text-[#c4b5fd] font-black">★</span>}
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
                                aria-label={`Edit tariffs for ${lab.name}`}
                                className="px-2.5 py-1 bg-[#ede9fe] hover:bg-[#ddd6fe] dark:bg-[#2a1f5c] dark:hover:bg-[#3a2a7a] text-[#5b3fd0] dark:text-[#c4b5fd] font-bold text-[11px] rounded-[8px] border border-[#d9dcee] dark:border-[#3a4180] cursor-pointer flex items-center gap-1"
                              >
                                <Edit className="w-3 h-3" />
                                <span>Edit Tariffs</span>
                              </button>
                              {!lab.isDefault && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveLabTest(lab.name)}
                                  aria-label={`Remove custom lab test ${lab.name}`}
                                  className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-[8px] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-muted-foreground">
                            No catalog tests match “{labSearchQuery}”.
                          </td>
                        </tr>
                      )}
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
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] p-3.5 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
                <div className="flex items-center gap-2 flex-1 max-w-lg">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#4a5072] dark:text-[#b4bad6]" />
                    <input
                      type="text"
                      placeholder="Search medicines by name or code..."
                      value={inventorySearchQuery}
                      onChange={(e) => setInventorySearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                    />
                  </div>

                  <select
                    value={inventoryCategoryFilter}
                    onChange={(e) => setInventoryCategoryFilter(e.target.value)}
                    className="text-xs font-semibold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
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
                    className="px-3.5 py-2 bg-white hover:bg-[#f0f2fa] dark:bg-[#151a33] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-xs rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                    title="Bulk upload medicines catalogue via CSV spreadsheet with auto-generated drug codes"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                    <span>Bulk CSV Importer</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenAddMedicineWithTariffs}
                    className="px-3.5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs rounded-[10px] shadow-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Register New Medicine & Set Tariffs</span>
                  </button>
                </div>
              </div>

              {/* Medicines Table */}
              <div className="overflow-x-auto rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] max-h-[600px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] font-mono sticky top-0 z-10">
                    <tr>
                      <th className="p-3">Medicine / Item</th>
                      <th className="p-3">Category</th>
                      <th className="p-3 text-right">Cost Price</th>
                      <th className="p-3 text-right">Cash Selling Price</th>
                      <th className="p-3">Insurance Tariffs Overview</th>
                      <th className="p-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d9dcee] dark:divide-[#2c3262] bg-white dark:bg-[#151a33]">
                    {inventory
                      .filter(item => {
                        const matchQuery = item.name.toLowerCase().includes(inventorySearchQuery.toLowerCase()) ||
                          (item.code && item.code.toLowerCase().includes(inventorySearchQuery.toLowerCase()));
                        const matchCat = inventoryCategoryFilter === 'all' || item.category === inventoryCategoryFilter;
                        return matchQuery && matchCat;
                      })
                      .map((item) => (
                        <tr key={item.id} className="hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] transition-colors">
                          <td className="p-3">
                            <p className="font-bold text-[#1a1d33] dark:text-white">{item.name}</p>
                            {item.genericName && (
                              <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] italic font-mono">
                                Generic: {item.genericName}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px] text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums">
                              <span>Code: {item.code || item.id}</span>
                              <span>• UoM: {item.dispensingUnit || item.unit}</span>
                              {item.dosageForm && <span>• {item.dosageForm}</span>}
                              <span>• Stock: {item.bulkStock + item.dispensaryStock}</span>
                              {item.prescribable === false && (
                                <span className="px-1.5 py-0.5 rounded-[6px] bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 font-bold">
                                  Non-Prescribable
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] px-2 py-0.5 rounded-[6px] text-[#4a5072] dark:text-[#b4bad6] font-medium text-[11px]">
                              {item.category}
                            </span>
                          </td>
                          <td className="p-3 text-right font-mono tabular-nums text-[#4a5072] dark:text-[#b4bad6]">
                            {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {(item.costPrice || 0).toLocaleString()}
                          </td>
                          <td className="p-3 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                            {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {item.unitPrice.toLocaleString()}
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1.5 max-w-sm">
                              {insuranceProviders.filter(p => p.status === 'active' && p.id !== 'INS-CASH').length === 0 ? (
                                <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] italic">No insurance schemes active</span>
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
                                        className={`px-2 py-0.5 rounded-[6px] text-[10px] font-mono tabular-nums font-bold border ${
                                          hasOverride 
                                            ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border-[#7c5cf0]/40' 
                                            : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'
                                        }`}
                                      >
                                        {p.code}: {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {finalPrice.toLocaleString()}
                                        {hasOverride && <span className="ml-1 text-[#5b3fd0] dark:text-[#c4b5fd] font-black">★</span>}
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
                              className="px-2.5 py-1 bg-[#ede9fe] hover:bg-[#ddd6fe] dark:bg-[#2a1f5c] dark:hover:bg-[#3a2a7a] text-[#5b3fd0] dark:text-[#c4b5fd] font-bold text-[11px] rounded-[8px] border border-[#d9dcee] dark:border-[#3a4180] cursor-pointer flex items-center gap-1 mx-auto"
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
        <div className="bg-white dark:bg-[#151a33] rounded-[14px] p-6 border border-[#d9dcee] dark:border-[#2c3262] shadow-xs space-y-6">
          
          <div className="bg-[#f4f5fb] dark:bg-[#0b0e1f] p-5 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-base text-[#1a1d33] dark:text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                Clinical Definitions Catalog
              </h4>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-sans mt-0.5">
                Manage presenting complaints and clinical diagnoses used by clinicians during consultations. (For fee catalogues, see <strong className="text-[#5b3fd0] dark:text-[#c4b5fd] cursor-pointer underline" onClick={() => setActiveTab('prices')}>Price Catalogues</strong>).
              </p>
            </div>

            <div className="flex bg-white dark:bg-[#151a33] p-1 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setCatalogSubTab('symptoms')}
                className={`px-3.5 py-1.5 rounded-[8px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  catalogSubTab === 'symptoms'
                    ? 'bg-[#7c5cf0] text-white shadow-xs'
                    : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
                }`}
              >
                <HeartPulse className="w-3.5 h-3.5" />
                <span>Complaints</span>
              </button>

              <button
                type="button"
                onClick={() => setCatalogSubTab('diagnoses')}
                className={`px-3.5 py-1.5 rounded-[8px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  catalogSubTab === 'diagnoses'
                    ? 'bg-[#7c5cf0] text-white shadow-xs'
                    : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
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
                  className="flex-1 text-xs font-semibold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3.5 py-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs rounded-[10px] transition-all flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Complaint</span>
                </button>
              </form>

              <div className="flex flex-wrap gap-2.5 p-4 border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-[#f4f5fb] dark:bg-[#0b0e1f] min-h-[160px]">
                {symptomsList.map((sym, idx) => (
                  <div key={`${sym}-${idx}`} className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] hover:border-[#7c5cf0] rounded-[8px] px-3.5 py-2 flex items-center gap-2.5 text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] group transition-all">
                    <span>{sym}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSymptom(sym)}
                      className="text-[#4a5072] dark:text-[#b4bad6] hover:text-rose-600 dark:hover:text-rose-400 p-0.5 rounded transition-colors cursor-pointer"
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
                  className="flex-1 text-xs font-semibold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3.5 py-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs rounded-[10px] transition-all flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Diagnosis</span>
                </button>
              </form>

              <div className="flex flex-wrap gap-2.5 p-4 border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-[#f4f5fb] dark:bg-[#0b0e1f] min-h-[160px]">
                {diagnosesList.map((diag, idx) => (
                  <div key={`${diag}-${idx}`} className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] hover:border-[#7c5cf0] rounded-[8px] px-3.5 py-2 flex items-center gap-2.5 text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] group transition-all">
                    <span>{diag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveDiagnosis(diag)}
                      className="text-[#4a5072] dark:text-[#b4bad6] hover:text-rose-600 dark:hover:text-rose-400 p-0.5 rounded transition-colors cursor-pointer"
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
        <div className="bg-white dark:bg-[#151a33] rounded-[14px] p-6 border border-[#d9dcee] dark:border-[#2c3262] shadow-xs space-y-6">

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#d9dcee] dark:border-[#2c3262]">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#1a1d33] dark:text-white font-headline flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                Insurance Providers & Health Schemes
              </h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] max-w-xl">
                Register the insurance companies and medical aid schemes your clinic accepts. Once added, they will automatically appear in the <strong className="text-[#5b3fd0] dark:text-[#c4b5fd] cursor-pointer underline" onClick={() => setActiveTab('prices')}>Price Catalogues</strong> tab, where you can set agreed tariff prices per provider for every procedure, lab test, and medicine.
              </p>
              <div className="flex items-start gap-2 mt-2 p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px]">
                <Info className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd] shrink-0 mt-0.5" />
                <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                  <strong className="text-[#1a1d33] dark:text-white">How it works:</strong> After you register a provider here (e.g. &ldquo;MASM&rdquo;), go to <em>Price Catalogues → Procedures</em> and click <em>Edit Tariffs</em> on any service. You will see a field to enter the specific agreed price for &ldquo;MASM&rdquo;. Repeat for Lab Tests and Medicines.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenAddProviderModal}
              className="px-4 py-2 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 self-start"
            >
              <Plus className="w-4 h-4" />
              <span>+ Register Insurance Provider</span>
            </button>
          </div>

          {/* Providers List */}
          {insuranceProviders.filter(p => p.id !== 'INS-CASH').length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-[12px] bg-[#ede9fe] dark:bg-[#2a1f5c] flex items-center justify-center">
                  <ShieldCheck className="w-8 h-8 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                </div>
              </div>
              <div>
                <p className="font-bold text-[#1a1d33] dark:text-white text-sm">No Insurance Providers Registered Yet</p>
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-1 max-w-sm mx-auto">
                  Click <strong>&ldquo;+ Register Insurance Provider&rdquo;</strong> above to add your first insurance company or medical aid scheme (e.g. MASM, MedHealth, Blue Cross, Liberty Health).
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenAddProviderModal}
                className="px-5 py-2.5 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs rounded-[10px] shadow-xs transition-all flex items-center gap-1.5 cursor-pointer mx-auto"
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
                  className={`p-4 rounded-[12px] border space-y-3 flex flex-col justify-between transition-all ${
                    prov.status === 'active'
                      ? 'bg-white dark:bg-[#151a33] border-[#d9dcee] dark:border-[#2c3262]'
                      : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] opacity-70'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#d9dcee] dark:border-[#3a4180] shrink-0">
                            {prov.code}
                          </span>
                          <span className={`px-2 py-0.5 rounded-[6px] text-[10px] font-bold shrink-0 ${
                            prov.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-[#f4f5fb] text-[#4a5072] border border-[#d9dcee] dark:bg-[#0b0e1f] dark:text-[#b4bad6] dark:border-[#2c3262]'
                          }`}>
                            {prov.status === 'active' ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <h5 className="font-bold text-sm text-[#1a1d33] dark:text-white mt-1 truncate">{prov.name}</h5>
                        <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] capitalize">
                          {prov.type?.replace(/_/g, ' ') || 'Insurance Scheme'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums pt-1">
                      <div className="p-2.5 rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262]">
                        <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] uppercase block mb-0.5">Default Markup</span>
                        <span className="font-bold text-[#5b3fd0] dark:text-[#c4b5fd]">
                          {prov.defaultMarkupPercent > 0 ? '+' : ''}{prov.defaultMarkupPercent}%
                        </span>
                        <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] block">of cash price</span>
                      </div>
                      <div className="p-2.5 rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262]">
                        <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] uppercase block mb-0.5">Patient Copay</span>
                        <span className="font-bold text-[#1a1d33] dark:text-white">{prov.copayPercent ?? 10}%</span>
                        <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] block">of invoice</span>
                      </div>
                    </div>

                    {(prov.claimSubmissionEmail || prov.claimSubmissionPhone) && (
                      <div className="space-y-1">
                        {prov.claimSubmissionPhone && (
                          <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] flex items-center gap-1.5">
                            <Phone className="w-3 h-3 shrink-0" />
                            {prov.claimSubmissionPhone}
                          </p>
                        )}
                        {prov.claimSubmissionEmail && (
                          <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] flex items-center gap-1.5">
                            <Mail className="w-3 h-3 shrink-0" />
                            {prov.claimSubmissionEmail}
                          </p>
                        )}
                      </div>
                    )}

                    <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] pt-1">
                      Custom tariff overrides: <strong className="text-[#5b3fd0] dark:text-[#c4b5fd] font-mono tabular-nums">{Object.keys(prov.customTariffs || {}).length} items</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262]">
                    <button
                      type="button"
                      onClick={() => handleOpenEditProviderModal(prov)}
                      className="flex-1 py-1.5 bg-[#f4f5fb] hover:bg-[#f0f2fa] dark:bg-[#0b0e1f] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-[11px] rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] cursor-pointer flex items-center justify-center gap-1"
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
                      className={`flex-1 py-1.5 font-bold text-[11px] rounded-[8px] border cursor-pointer flex items-center justify-center gap-1 transition-all ${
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
                      className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-[8px] cursor-pointer"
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
        <div className="bg-white dark:bg-[#151a33] rounded-[14px] p-6 border border-[#d9dcee] dark:border-[#2c3262] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#d9dcee] dark:border-[#2c3262] pb-4">
            <div>
              <h3 className="text-base font-bold text-[#1a1d33] dark:text-white font-headline">
                Clinic Staff Accounts & Access Roles
              </h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
                Manage operational user accounts and permissions for Doctors, Nurses, Lab Techs, Pharmacists, and Cashiers.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsAddingUser(!isAddingUser)}
              className="px-4 py-2 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isAddingUser ? 'Cancel New User' : '+ Add Staff User'}</span>
            </button>
          </div>

          {isAddingUser && (
            <form onSubmit={handleCreateUserSubmit} className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] space-y-4 animate-fade-in">
              <h4 className="font-bold text-xs uppercase tracking-wider text-[#5b3fd0] dark:text-[#c4b5fd] font-mono flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-[#7c5cf0]" />
                Register New Staff User
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase mb-1">
                    Full Staff Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newStaffName}
                    onChange={(e) => setNewStaffName(e.target.value)}
                    placeholder="e.g. Dr. Joyce Banda"
                    className="w-full text-xs font-semibold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-2 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase mb-1">
                    Username / Login ID
                  </label>
                  <input
                    type="text"
                    value={newStaffUsername}
                    onChange={(e) => setNewStaffUsername(e.target.value)}
                    placeholder="e.g. joyce.banda"
                    className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-2 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase mb-1">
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
                      className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] pl-2.5 pr-8 py-2 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPasswordVisible(!showNewPasswordVisible)}
                      className="absolute right-2.5 top-2.5 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white cursor-pointer"
                    >
                      {showNewPasswordVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase mb-1">
                    System Access Role *
                  </label>
                  <select
                    value={newStaffRole}
                    onChange={(e) => {
                      const nextRole = e.target.value as UserRole;
                      setNewStaffRole(nextRole);
                      setNewStaffModules(getDefaultModulesForRole(nextRole));
                    }}
                    className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-2 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                  >
                    <option value="doctor">Medical Doctor</option>
                    <option value="nurse">Nurse Triage</option>
                    <option value="lab_tech">Lab Technician</option>
                    <option value="pharmacist">Pharmacist</option>
                    <option value="billing">Billing Cashier</option>
                    <option value="stock_manager">Stock Manager</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              </div>

              {/* Accessible Modules Selector */}
              <div className="pt-2 border-t border-[#d9dcee] dark:border-[#2c3262] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-[11px] font-mono font-bold text-[#1a1d33] dark:text-white uppercase">
                      Accessible Modules
                    </label>
                    <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                      {newStaffRole === 'admin'
                        ? 'Administrators automatically have access to all clinic modules.'
                        : 'Select every module this staff member is allowed to open.'}
                    </p>
                  </div>
                  {newStaffRole !== 'admin' && (
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setNewStaffModules(ALL_MODULE_KEYS.filter((role) => role !== 'admin'))}
                        className="text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer"
                      >
                        Select all
                      </button>
                      <span className="text-[#b9bfdc]">•</span>
                      <button
                        type="button"
                        onClick={() => setNewStaffModules(getDefaultModulesForRole(newStaffRole))}
                        className="text-[#4a5072] dark:text-[#b4bad6] hover:underline cursor-pointer"
                      >
                        Reset defaults
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {MODULE_DEFINITIONS.map((mod) => {
                    const isAdminLocked = newStaffRole === 'admin';
                    const isAdminModule = mod.role === 'admin';
                    const checked = isAdminLocked || (!isAdminModule && newStaffModules.includes(mod.role));
                    return (
                      <label
                        key={mod.role}
                        className={`flex items-start gap-2.5 p-2.5 rounded-[10px] border transition-colors ${
                          checked
                            ? 'bg-white dark:bg-slate-800 border-[#7c5cf0]'
                            : 'bg-white/60 dark:bg-slate-800 border-[#d9dcee] dark:border-[#2c3262]'
                        } ${isAdminLocked ? 'opacity-75 cursor-default' : 'cursor-pointer'}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={isAdminLocked || isAdminModule}
                          onChange={() => setNewStaffModules((prev) => toggleModuleInList(prev, mod.role))}
                          className="mt-0.5 accent-[#7c5cf0]"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1a1d33] dark:text-white leading-tight">
                            {mod.label}
                          </p>
                          <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5 leading-snug">
                            {mod.description}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingUser(false)}
                  className="px-4 py-2 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#4a5072] dark:text-[#b4bad6] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs cursor-pointer flex items-center gap-1.5"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Create User Account</span>
                </button>
              </div>
            </form>
          )}

          {/* Users Table */}
          <div className="overflow-x-auto rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] font-mono text-[11px] uppercase">
                <tr>
                  <th className="p-3">Staff Name</th>
                  <th className="p-3">Username</th>
                  <th className="p-3">Access Role</th>
                  <th className="p-3">Modules</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d9dcee] dark:divide-[#2c3262] bg-white dark:bg-[#151a33]">
                {staffUsers.map((user) => {
                  const roleMeta = ROLE_LABELS[user.role] || { label: user.role, bg: 'bg-[#f4f5fb]', text: 'text-[#1a1d33]' };
                  const allowedModules = getUserAllowedModules(user);
                  const isCustom = hasCustomModules(user);
                  return (
                    <tr key={user.id} className="hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] transition-colors">
                      <td className="p-3 font-bold text-[#1a1d33] dark:text-white">
                        {user.name}
                      </td>
                      <td className="p-3 font-mono text-[#4a5072] dark:text-[#b4bad6]">
                        @{user.username || user.name.toLowerCase().replace(/[^a-z0-9]/g, '.')}
                      </td>
                      <td className="p-3">
                        <span className={`px-2.5 py-0.5 rounded-[6px] text-[10px] font-bold border ${roleMeta.bg} ${roleMeta.text}`}>
                          {roleMeta.label}
                        </span>
                      </td>
                      <td className="p-3">
                        {user.role === 'admin' ? (
                          <span className="text-[10px] font-mono text-[#4a5072] dark:text-[#b4bad6]">
                            All modules
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {allowedModules.map((mod) => (
                              <span
                                key={`${user.id}-${mod}`}
                                className={`px-1.5 py-0.5 rounded-[5px] text-[10px] font-semibold border ${
                                  isCustom
                                    ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border-[#c4b5fd] dark:border-[#4c3a94]'
                                    : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'
                                }`}
                              >
                                {getModuleLabel(mod)}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-[6px] text-[10px] font-bold ${
                          user.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                            : 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                        }`}>
                          {user.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          {onUpdateStaffUser && (
                            <button
                              type="button"
                              onClick={() => openEditStaffModal(user)}
                              className="px-2.5 py-1 text-[11px] font-bold rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer flex items-center gap-1"
                              title="Edit name, role & accessible modules"
                            >
                              <Edit className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onToggleStaffStatus(user.id)}
                            className="px-2.5 py-1 text-[11px] font-bold rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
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
                            className="px-2.5 py-1 text-[11px] font-bold bg-[#ede9fe] hover:bg-[#ddd6fe] dark:bg-[#2a1f5c] dark:hover:bg-[#362875] text-[#5b3fd0] dark:text-[#c4b5fd] rounded-[8px] border border-[#c4b5fd] dark:border-[#4c3a94] cursor-pointer flex items-center gap-1"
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
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-800 rounded-[14px] p-5 border border-[#d9dcee] dark:border-[#2c3262] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#d9dcee] dark:border-[#2c3262] pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground font-headline flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[#7c5cf0]" />
                  <span>Billing Workflow Model</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Choose when patients pay at the cashier during a clinic visit. Active visits keep the model they started with.
                </p>
              </div>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] w-fit">
                {(settings.billingModel || 'one_invoice') === 'per_service' ? 'Per-Service Active' : 'One Invoice Active'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onSaveSettings({ ...settings, billingModel: 'per_service' });
                  setSaveSuccessMsg('Billing model switched to Per-Service Billing (Pay before each service).');
                }}
                className={`text-left p-4 rounded-[12px] border-2 transition-all cursor-pointer ${
                  settings.billingModel === 'per_service'
                    ? 'border-[#7c5cf0] bg-[#ede9fe]/40 dark:bg-[#2a1f5c]/30'
                    : 'border-[#d9dcee] dark:border-[#2c3262] bg-white dark:bg-slate-800 hover:border-[#7c5cf0]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-sm text-foreground font-headline">1. Per-Service Billing</div>
                  {settings.billingModel === 'per_service' && (
                    <CheckCircle2 className="w-4 h-4 text-[#7c5cf0] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Pay before each step: Cashier collects Consultation fee before Doctor sees patient, Lab fee before tests are conducted, and Medicine/Procedure fee before dispensing.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSaveSettings({ ...settings, billingModel: 'one_invoice' });
                  setSaveSuccessMsg('Billing model switched to One Invoice (Consolidated visit billing).');
                }}
                className={`text-left p-4 rounded-[12px] border-2 transition-all cursor-pointer ${
                  (settings.billingModel || 'one_invoice') === 'one_invoice'
                    ? 'border-[#7c5cf0] bg-[#ede9fe]/40 dark:bg-[#2a1f5c]/30'
                    : 'border-[#d9dcee] dark:border-[#2c3262] bg-white dark:bg-slate-800 hover:border-[#7c5cf0]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-sm text-foreground font-headline">2. One Invoice (Consolidated)</div>
                  {(settings.billingModel || 'one_invoice') === 'one_invoice' && (
                    <CheckCircle2 className="w-4 h-4 text-[#7c5cf0] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  All billable items for the visit (Consultation, Labs, Procedures, and Medicines) are combined into one invoice settled together at the end before pharmacy dispensing.
                </p>
              </button>
            </div>

            {settings.billingModel === 'per_service' && (
              <label className="flex items-center justify-between gap-3 p-3 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] bg-slate-50 dark:bg-slate-900/50 cursor-pointer">
                <div>
                  <div className="text-xs font-bold text-foreground">Allow insured patients to proceed without upfront cashier stop</div>
                  <div className="text-[11px] text-muted-foreground">
                    When enabled, patients on active insurance/scheme coverage bypass the consultation and lab payment gates.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.allowInsuredBypassUpfrontPayment !== false}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    onSaveSettings({ ...settings, allowInsuredBypassUpfrontPayment: checked });
                    setSaveSuccessMsg(checked ? 'Insured patients can bypass upfront gates.' : 'Insured patients must pay copay upfront before each service.');
                  }}
                  className="h-4 w-4 accent-[#7c5cf0] rounded cursor-pointer shrink-0"
                />
              </label>
            )}
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-[14px] p-6 border border-[#d9dcee] dark:border-[#2c3262] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#d9dcee] dark:border-[#2c3262] pb-4">
            <div>
              <h3 className="text-base font-bold text-[#1a1d33] dark:text-white font-headline">
                Accepted Payment Channels & Merchant Accounts
              </h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
                Configure payment options available at the cashier billing desk for patient settlement.
              </p>
            </div>
          </div>

          <form onSubmit={handleQuickAddMethod} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              required
              placeholder="Payment Method Name (e.g. TNM Mpamba, Airtel Money, National Bank POS)..."
              value={quickPmName}
              onChange={(e) => setQuickPmName(e.target.value)}
              className="flex-1 text-xs font-semibold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3.5 py-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
            />
            <input
              type="text"
              placeholder="Account / Till / Phone No."
              value={quickPmAccount}
              onChange={(e) => setQuickPmAccount(e.target.value)}
              className="sm:w-56 text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs rounded-[10px] transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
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
                className={`p-4 rounded-[12px] border transition-all ${
                  pm.isDefault
                    ? 'border-[#7c5cf0] bg-[#ede9fe]/40 dark:bg-[#2a1f5c]/30'
                    : 'border-[#d9dcee] dark:border-[#2c3262] bg-white dark:bg-[#151a33]'
                } flex flex-col justify-between space-y-3`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="p-2 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]">
                        {pm.category === 'cash' && <Coins className="w-4 h-4" />}
                        {pm.category === 'mobile_money' && <Smartphone className="w-4 h-4" />}
                        {pm.category === 'card' && <CreditCard className="w-4 h-4" />}
                        {pm.category === 'bank_transfer' && <Landmark className="w-4 h-4" />}
                        {pm.category === 'insurance_copay' && <ShieldCheck className="w-4 h-4" />}
                        {pm.category === 'cheque' && <Receipt className="w-4 h-4" />}
                        {pm.category === 'other' && <Wallet className="w-4 h-4" />}
                      </span>
                      <div>
                        <h5 className="font-bold text-xs text-[#1a1d33] dark:text-white flex items-center gap-1.5">
                          {pm.name}
                          {pm.isDefault && (
                            <span className="bg-[#7c5cf0] text-white text-[9px] font-mono font-black px-1.5 py-0.5 rounded-[4px]">
                              DEFAULT
                            </span>
                          )}
                        </h5>
                        <span className="text-[10px] font-mono text-[#4a5072] dark:text-[#b4bad6] uppercase">
                          {pm.category.replace('_', ' ')} • Code: {pm.code}
                        </span>
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 rounded-[6px] text-[10px] font-bold ${
                      pm.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                        : 'bg-[#f4f5fb] text-[#4a5072] border border-[#d9dcee] dark:bg-[#0b0e1f] dark:text-[#b4bad6] dark:border-[#2c3262]'
                    }`}>
                      {pm.status.toUpperCase()}
                    </span>
                  </div>

                  {pm.accountNumberOrPhone && (
                    <div className="mt-2.5 p-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] text-xs font-mono">
                      <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] block uppercase">Account / Till / Phone</span>
                      <strong className="text-[#1a1d33] dark:text-[#e8eaf6]">{pm.accountNumberOrPhone}</strong>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262] text-xs">
                  <div className="flex items-center gap-2">
                    {!pm.isDefault && pm.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => handleSetDefaultPaymentMethod(pm.id)}
                        className="text-[11px] font-bold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleTogglePaymentStatus(pm.id)}
                      className="text-[11px] font-bold text-[#4a5072] dark:text-[#b4bad6] hover:underline cursor-pointer"
                    >
                      {pm.status === 'active' ? 'Disable' : 'Enable'}
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEditPaymentModal(pm)}
                      className="p-1 text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 animate-fade-in">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-md w-full p-4 sm:p-5 space-y-3 animate-scale-up max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible">
            <div className="flex items-center justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <h3 className="font-headline font-bold text-sm sm:text-base text-[#1a1d33] dark:text-white">
                Edit Payment Method
              </h3>
              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                className="text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePaymentModal} className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                  Method Name *
                </label>
                <input
                  type="text"
                  required
                  value={pmName}
                  onChange={(e) => setPmName(e.target.value)}
                  className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                  Account Number / Till / Phone
                </label>
                <input
                  type="text"
                  value={pmAccount}
                  onChange={(e) => setPmAccount(e.target.value)}
                  className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                  Cashier Instructions
                </label>
                <textarea
                  rows={2}
                  value={pmInstructions}
                  onChange={(e) => setPmInstructions(e.target.value)}
                  className="w-full text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-1.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#4a5072] dark:text-[#b4bad6] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-bold cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 animate-fade-in">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-2xl w-full p-4 sm:p-5 space-y-3 animate-scale-up max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible">
            <div className="flex items-center justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#7c5cf0] dark:text-[#c4b5fd]" />
                <h3 className="font-headline font-bold text-sm sm:text-base text-[#1a1d33] dark:text-white">
                  {editingProviderId ? 'Edit Insurance Scheme' : 'Register New Insurance Scheme'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsProviderModalOpen(false)}
                className="text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProviderModal} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Scheme Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MASM, MedHealth, Blue Cross"
                    value={provName}
                    onChange={(e) => setProvName(e.target.value)}
                    className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Scheme Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MASM, MEDH"
                    value={provCode}
                    onChange={(e) => setProvCode(e.target.value)}
                    className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30 uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Scheme Type
                  </label>
                  <select
                    value={provType}
                    onChange={(e) => setProvType(e.target.value as InsuranceProviderType)}
                    className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                  >
                    <option value="private_insurance">Private Insurance</option>
                    <option value="corporate">Corporate / Employer</option>
                    <option value="schemes">Government / Social</option>
                    <option value="ngo">NGO / Development</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#5b3fd0] dark:text-[#c4b5fd] mb-1">
                    Default Markup %
                  </label>
                  <input
                    type="number"
                    step="any"
                    placeholder="15"
                    value={provMarkup}
                    onChange={(e) => setProvMarkup(e.target.value)}
                    className="w-full text-xs font-mono tabular-nums font-bold border border-[#c4b5fd] dark:border-[#4c3a94] rounded-[10px] px-3 py-1.5 bg-[#ede9fe]/50 dark:bg-[#2a1f5c]/40 text-[#5b3fd0] dark:text-[#c4b5fd] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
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
                    className="w-full text-xs font-mono tabular-nums font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Claims Contact Email
                  </label>
                  <input
                    type="email"
                    placeholder="claims@insurer.com"
                    value={provEmail}
                    onChange={(e) => setProvEmail(e.target.value)}
                    className="w-full text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Helpline Phone
                  </label>
                  <input
                    type="tel"
                    placeholder="+265 1 234 567"
                    value={provPhone}
                    onChange={(e) => setProvPhone(e.target.value)}
                    className="w-full text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setIsProviderModalOpen(false)}
                  className="px-4 py-1.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#4a5072] dark:text-[#b4bad6] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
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
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 animate-fade-in">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-5xl w-full p-4 sm:p-5 space-y-3 animate-scale-up max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible flex flex-col">
            <div className="flex items-center justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]">
                  <Pill className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-headline font-bold text-sm sm:text-base text-[#1a1d33] dark:text-white">
                    Edit Medicine Pricing &amp; Insurance Tariffs
                  </h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-mono">
                    {editingMedicationTariffItem.code || editingMedicationTariffItem.id} • {editingMedicationTariffItem.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingMedicationTariffItem(null)}
                className="text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMedicationTariff} className="space-y-3">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Medicine / Supply Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingMedName}
                      onChange={(e) => setEditingMedName(e.target.value)}
                      className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Generic Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Amoxicillin"
                      value={editingMedGenericName}
                      onChange={(e) => setEditingMedGenericName(e.target.value)}
                      className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Therapeutic Category *
                    </label>
                    <select
                      value={editingMedCategory}
                      onChange={(e) => setEditingMedCategory(e.target.value as InventoryItem['category'])}
                      className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    >
                      <option value="Antibiotic">Antibiotic</option>
                      <option value="Analgesic">Analgesic / Pain Relief</option>
                      <option value="Antimalarial">Antimalarial</option>
                      <option value="Antiretroviral">Antiretroviral (ARVs)</option>
                      <option value="TB medicines">TB medicines</option>
                      <option value="Antihypertensive">Antihypertensive</option>
                      <option value="Antidiabetic">Antidiabetic</option>
                      <option value="Antihistamine">Antihistamine</option>
                      <option value="Contraceptive">Contraceptive</option>
                      <option value="Gastrointestinal">Gastrointestinal</option>
                      <option value="IV Fluid">IV Fluids &amp; Electrolytes</option>
                      <option value="Vitamins and supplements">Vitamins and supplements</option>
                      <option value="Topicals">Topicals</option>
                      <option value="Supplies">Medical Supplies &amp; Consumables</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Dosage Form
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Tablet, Syrup"
                      value={editingMedDosageForm}
                      onChange={(e) => setEditingMedDosageForm(e.target.value)}
                      className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Strength (Value &amp; Unit)
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        placeholder="500"
                        value={editingMedStrengthValue}
                        onChange={(e) => setEditingMedStrengthValue(e.target.value)}
                        className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                      />
                      <input
                        type="text"
                        placeholder="mg"
                        value={editingMedStrengthUnit}
                        onChange={(e) => setEditingMedStrengthUnit(e.target.value)}
                        className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Dispensing UoM *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Tablets, Bottles"
                      value={editingMedDispensingUnit}
                      onChange={(e) => {
                        setEditingMedDispensingUnit(e.target.value);
                        setEditingMedUnit(e.target.value);
                      }}
                      className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Route
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Oral, IV, IM"
                      value={editingMedRoute}
                      onChange={(e) => setEditingMedRoute(e.target.value)}
                      className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Batch / Lot Number
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. BT-2026-X"
                      value={editingMedBatchNumber}
                      onChange={(e) => setEditingMedBatchNumber(e.target.value)}
                      className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Expiry Date
                    </label>
                    <input
                      type="date"
                      value={editingMedExpiryDate}
                      onChange={(e) => setEditingMedExpiryDate(e.target.value)}
                      className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-end">
                    <label className="flex items-center gap-2 text-xs font-bold text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer px-3 py-1.5 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] w-full">
                      <input
                        type="checkbox"
                        checked={editingMedPrescribable}
                        onChange={(e) => setEditingMedPrescribable(e.target.checked)}
                        className="w-4 h-4 accent-[#7c5cf0] rounded border-[#b9bfdc] cursor-pointer"
                      />
                      <span>Prescribable by Clinicians (Visible in Prescriptions)</span>
                    </label>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-1">
                      <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                        Cost Price ({isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency})
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={editingMedCost}
                        onChange={(e) => setEditingMedCost(e.target.value)}
                        className="w-full text-xs font-mono tabular-nums font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                      />
                    </div>

                    <div className="p-2.5 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-[10px] border border-emerald-200 dark:border-emerald-800/80 space-y-1">
                      <label className="block text-[11px] font-mono font-bold text-emerald-900 dark:text-emerald-200">
                        Selling Cash ({isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency})
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        placeholder="0 (Bundled)"
                        value={editingMedPrice}
                        onChange={(e) => setEditingMedPrice(e.target.value)}
                        className="w-full text-xs font-mono tabular-nums font-bold border border-emerald-300 dark:border-emerald-700 rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                      />
                    </div>
                  </div>

                  {/* Insurance Tariffs for this medication */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#7c5cf0]" />
                        Insurance Selling Prices
                      </h4>
                      <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6]">Blank = auto markup</span>
                    </div>

                    <div className="space-y-1.5 max-h-[34vh] overflow-y-auto pr-1">
                      {insuranceProviders.filter(p => p.status === 'active' && p.id !== 'INS-CASH').map((prov) => {
                        const customVal = editingMedTariffs[prov.id];
                        const autoTariff = Math.round((parseFloat(editingMedPrice) || 0) * (1 + (prov.defaultMarkupPercent / 100)));
                        const isCustom = customVal !== undefined && customVal !== '';

                        return (
                          <div key={prov.id} className="flex items-center justify-between px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] text-xs">
                            <div>
                              <p className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] leading-tight">{prov.name}</p>
                              <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums">
                                Auto (+{prov.defaultMarkupPercent}%): {isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency} {autoTariff.toLocaleString()}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                step="any"
                                min="0"
                                placeholder={autoTariff.toString()}
                                value={customVal || ''}
                                onChange={(e) => setEditingMedTariffs(prev => ({ ...prev, [prov.id]: e.target.value }))}
                                className={`w-24 text-xs font-mono tabular-nums font-bold text-right border rounded-[10px] px-2 py-1 focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30 ${
                                  isCustom
                                    ? 'border-[#7c5cf0] bg-[#ede9fe]/60 dark:bg-[#2a1f5c]/60 text-[#5b3fd0] dark:text-[#c4b5fd]'
                                    : 'border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6]'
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
                                  className="text-[10px] font-bold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer"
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
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setEditingMedicationTariffItem(null)}
                  className="px-4 py-1.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#4a5072] dark:text-[#b4bad6] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Pricing &amp; Tariffs</span>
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
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 animate-fade-in">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-5xl w-full p-4 sm:p-5 space-y-3 animate-scale-up max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible flex flex-col">
            <div className="flex items-center justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-headline font-bold text-sm sm:text-base text-[#1a1d33] dark:text-white">
                    Register New Medicine / Supply
                  </h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                    Define inventory catalog item, non-insured cash price, and insurance tariffs.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddMedicineModalOpen(false)}
                className="text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewMedicineWithTariffs} className="space-y-3">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      Medicine / Item Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Amoxicillin 500mg"
                      value={newMedName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setNewMedName(val);
                        if (!isNewMedCodeManual) {
                          if (!val.trim()) {
                            setNewMedCode('');
                          } else {
                            const suffix = newMedCode.includes('-') ? newMedCode.split('-')[1] : undefined;
                            setNewMedCode(generateDrugSerialCode(val, newMedCategory, inventory.map(i => i.code), suffix));
                          }
                        }
                      }}
                      className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      Generic Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Amoxicillin"
                      value={newMedGenericName}
                      onChange={(e) => setNewMedGenericName(e.target.value)}
                      className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      Therapeutic Category *
                    </label>
                    <select
                      value={newMedCategory}
                      onChange={(e) => setNewMedCategory(e.target.value as InventoryItem['category'])}
                      className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    >
                      <option value="Antibiotic">Antibiotic</option>
                      <option value="Analgesic">Analgesic / Pain Relief</option>
                      <option value="Antimalarial">Antimalarial</option>
                      <option value="Antiretroviral">Antiretroviral (ARVs)</option>
                      <option value="TB medicines">TB medicines</option>
                      <option value="Antihypertensive">Antihypertensive</option>
                      <option value="Antidiabetic">Antidiabetic</option>
                      <option value="Antihistamine">Antihistamine</option>
                      <option value="Contraceptive">Contraceptive</option>
                      <option value="Gastrointestinal">Gastrointestinal</option>
                      <option value="IV Fluid">IV Fluids &amp; Electrolytes</option>
                      <option value="Vitamins and supplements">Vitamins and supplements</option>
                      <option value="Topicals">Topicals</option>
                      <option value="Supplies">Medical Supplies &amp; Consumables</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      Dosage Form
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Tablet, Syrup"
                      value={newMedDosageForm}
                      onChange={(e) => setNewMedDosageForm(e.target.value)}
                      className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      Strength (Value &amp; Unit)
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        placeholder="500"
                        value={newMedStrengthValue}
                        onChange={(e) => setNewMedStrengthValue(e.target.value)}
                        className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                      />
                      <input
                        type="text"
                        placeholder="mg"
                        value={newMedStrengthUnit}
                        onChange={(e) => setNewMedStrengthUnit(e.target.value)}
                        className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      Dispensing UoM *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Tablets, Bottles"
                      value={newMedDispensingUnit}
                      onChange={(e) => {
                        setNewMedDispensingUnit(e.target.value);
                        setNewMedUnit(e.target.value);
                      }}
                      className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30 font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      Administration Route
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Oral, IV, IM"
                      value={newMedRoute}
                      onChange={(e) => setNewMedRoute(e.target.value)}
                      className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      Batch / Lot Number
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. BT-2026-001"
                      value={newMedBatchNumber}
                      onChange={(e) => setNewMedBatchNumber(e.target.value)}
                      className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      Expiry Date
                    </label>
                    <input
                      type="date"
                      value={newMedExpiryDate}
                      onChange={(e) => setNewMedExpiryDate(e.target.value)}
                      className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      Inventory SKU Code
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        placeholder="Auto (e.g. AMO-4821)"
                        value={newMedCode}
                        onChange={(e) => {
                          const val = e.target.value;
                          setNewMedCode(val);
                          setIsNewMedCodeManual(val.trim() !== '');
                        }}
                        className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30 uppercase"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewMedCodeManual(false);
                          setNewMedCode(generateDrugSerialCode(newMedName, newMedCategory, inventory.map(i => i.code)));
                        }}
                        title="Generate new serial code"
                        className="p-1.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer shrink-0"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="sm:col-span-2 flex items-end">
                    <label className="flex items-center gap-2 text-xs font-bold text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer px-3 py-1.5 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] w-full">
                      <input
                        type="checkbox"
                        checked={newMedPrescribable}
                        onChange={(e) => setNewMedPrescribable(e.target.checked)}
                        className="w-4 h-4 accent-[#7c5cf0] rounded border-[#b9bfdc] cursor-pointer"
                      />
                      <span>Prescribable by Clinicians</span>
                    </label>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-1">
                      <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                        Cost Price ({isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency})
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        placeholder="0"
                        value={newMedCost}
                        onChange={(e) => setNewMedCost(e.target.value)}
                        className="w-full text-xs font-mono tabular-nums font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                      />
                    </div>

                    <div className="p-2.5 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-[10px] border border-emerald-200 dark:border-emerald-800/80 space-y-1">
                      <label className="block text-[11px] font-mono font-bold text-emerald-900 dark:text-emerald-200">
                        Selling Cash ({isCustomCurrencyMode ? (customCurrency.trim() || 'MWK') : currency})
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        placeholder="0 (Bundled)"
                        value={newMedPrice}
                        onChange={(e) => setNewMedPrice(e.target.value)}
                        className="w-full text-xs font-mono tabular-nums font-bold border border-emerald-300 dark:border-emerald-700 rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#7c5cf0]" />
                      Agreed Insurance Scheme Rates
                    </h4>
                    <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6]">0 = Bundled / Blank = auto</span>
                  </div>

                  <div className="space-y-1.5 max-h-[34vh] overflow-y-auto pr-1">
                    {insuranceProviders.filter(p => p.status === 'active' && p.id !== 'INS-CASH').map((prov) => {
                      const customVal = newMedTariffs[prov.id];
                      const base = !isNaN(parseFloat(newMedPrice)) && parseFloat(newMedPrice) >= 0 ? parseFloat(newMedPrice) : 0;
                      const autoTariff = base > 0 ? Math.round(base * (1 + (prov.defaultMarkupPercent / 100))) : 0;

                      return (
                        <div key={prov.id} className="flex items-center justify-between px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] text-xs">
                          <div>
                            <p className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] leading-tight">{prov.name}</p>
                            <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums">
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
                              className="w-24 text-xs font-mono tabular-nums font-bold text-right border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2 py-1 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setIsAddMedicineModalOpen(false)}
                  className="px-4 py-1.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#4a5072] dark:text-[#b4bad6] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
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
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 animate-fade-in">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-5xl w-full p-4 sm:p-5 space-y-3 animate-scale-up max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#c4b5fd] dark:border-[#4c3a94]">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-headline font-bold text-sm sm:text-base text-[#1a1d33] dark:text-white flex items-center gap-2">
                    <span>Medicines Catalogue Bulk CSV Importer</span>
                    <span className="text-[11px] font-mono font-bold bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] px-2 py-0.5 rounded-[6px]">
                      Auto Item Code Enabled
                    </span>
                  </h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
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
                className="text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 overflow-y-auto pr-1 flex-1 min-h-0">
              {/* Step 1: Download Specification Template Banner */}
              <div className="p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5 text-xs">
                  <p className="font-bold text-[#1a1d33] dark:text-white flex items-center gap-1.5">
                    <Download className="w-4 h-4 text-[#7c5cf0]" />
                    Medicines Catalogue Spreadsheet Format
                  </p>
                  <p className="text-[#4a5072] dark:text-[#b4bad6] text-[11px]">
                    Includes Category, Drug Name, Generic Name, Form, Strength, Dispensing UoM, Stock, Prices, Expiry Date &amp; Prescribable.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadMedicinesTemplate}
                  className="px-3.5 py-1.5 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-bold rounded-[10px] transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Template CSV</span>
                </button>
              </div>

              {bulkImportSuccessMsg && (
                <div className="p-2.5 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 font-bold">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  {bulkImportSuccessMsg}
                </div>
              )}

              {/* Step 2: Upload or Paste */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="border-2 border-dashed border-[#b9bfdc] dark:border-[#3a4180] hover:border-[#7c5cf0] rounded-[12px] p-4 text-center flex flex-col items-center justify-center space-y-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] transition-colors">
                  <div className="p-2 bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] rounded-[10px]">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#1a1d33] dark:text-white">
                      Upload Medicines CSV
                    </p>
                    <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                      Upload your clinic medicines CSV file
                    </p>
                  </div>
                  <label className="px-4 py-1.5 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-bold rounded-[10px] cursor-pointer transition-all inline-block">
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

                <div className="space-y-1 flex flex-col">
                  <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                    Or Paste CSV Data
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Category,Drug Name,Generic Name,Dosage Form,Strength Value,Strength Unit,Concentration (mg/mL),Units per Pack,Container Size (mL),Dispensing UoM,Route,Current Stock Qty,Dispensary Stock,Reorder Level,Unit Cost,Selling Price,Supplier,Batch No,Expiry Date,Prescribable&#10;Antibiotic,Amoxil 500mg Caps,Amoxicillin,Capsule,500,mg,,100,,Capsules,Oral,2000,200,50,35,80,Medical Stores,BT-2026-A1,2027-12-31,Y"
                    value={bulkCsvText}
                    onChange={(e) => {
                      setBulkCsvText(e.target.value);
                      parseMedicinesCsv(e.target.value);
                    }}
                    className="w-full text-xs font-mono border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30 flex-1"
                  />
                </div>
              </div>

              {/* Step 3: Validation & Auto-code Preview */}
              {bulkCsvItems.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <h4 className="font-bold text-xs text-[#1a1d33] dark:text-white">
                        CSV Preview ({bulkCsvItems.filter(p => p.isValid).length} Valid / {bulkCsvItems.length} Total)
                      </h4>
                    </div>
                    <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-mono">
                      Item codes are automatically generated
                    </span>
                  </div>

                  <div className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] overflow-hidden max-h-[200px] overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[10px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase sticky top-0 z-10 border-b border-[#d9dcee] dark:border-[#2c3262]">
                        <tr>
                          <th className="p-2">Status</th>
                          <th className="p-2">Auto Item Code</th>
                          <th className="p-2">Drug Name</th>
                          <th className="p-2">Generic Name</th>
                          <th className="p-2">Category</th>
                          <th className="p-2">Form / Strength</th>
                          <th className="p-2">Dispense UoM</th>
                          <th className="p-2 text-right">Cost Price</th>
                          <th className="p-2 text-right">Cash Selling Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#d9dcee] dark:divide-[#2c3262]">
                        {bulkCsvItems.map((row, idx) => (
                          <tr key={idx} className={row.isValid ? 'hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]' : 'bg-rose-50/50 dark:bg-rose-950/20'}>
                            <td className="p-2">
                              {row.isValid ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded-[6px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                  <Check className="w-3 h-3" /> Valid
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded-[6px] bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300" title={row.errors.join(', ')}>
                                  <AlertCircle className="w-3 h-3" /> Error
                                </span>
                              )}
                            </td>
                            <td className="p-2 font-mono font-bold text-[#5b3fd0] dark:text-[#c4b5fd]">
                              <span className="bg-[#ede9fe] dark:bg-[#2a1f5c] px-1.5 py-0.5 rounded-[6px] border border-[#c4b5fd] dark:border-[#4c3a94]">
                                {row.item.code}
                              </span>
                            </td>
                            <td className="p-2 font-semibold text-[#1a1d33] dark:text-white">
                              {row.item.name}
                            </td>
                            <td className="p-2 italic text-[#4a5072] dark:text-[#b4bad6] text-[11px]">
                              {row.item.genericName || '—'}
                            </td>
                            <td className="p-2">
                              <span className="bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] px-2 py-0.5 rounded-[6px] text-[10px] font-bold border border-[#d9dcee] dark:border-[#2c3262]">
                                {row.item.category}
                              </span>
                            </td>
                            <td className="p-2 text-[11px] text-[#1a1d33] dark:text-[#e8eaf6]">
                              {row.item.dosageForm} {row.item.strengthValue ? `(${row.item.strengthValue}${row.item.strengthUnit || 'mg'})` : ''}
                            </td>
                            <td className="p-2 font-mono text-[11px] text-[#1a1d33] dark:text-[#e8eaf6]">
                              {row.item.dispensingUnit}
                            </td>
                            <td className="p-2 text-right font-mono tabular-nums text-[#4a5072] dark:text-[#b4bad6]">
                              {(row.item.costPrice || 0).toLocaleString()}
                            </td>
                            <td className="p-2 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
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

            <div className="flex items-center justify-between pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262] shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsBulkCsvModalOpen(false);
                  setBulkCsvItems([]);
                  setBulkCsvText('');
                }}
                className="px-4 py-1.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#4a5072] dark:text-[#b4bad6] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={bulkCsvItems.filter(p => p.isValid).length === 0}
                onClick={handleCommitBulkMedicines}
                className={`px-5 py-2 rounded-[10px] text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                  bulkCsvItems.filter(p => p.isValid).length > 0
                    ? 'bg-[#7c5cf0] hover:bg-[#6a48e0] text-white'
                    : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] cursor-not-allowed border border-[#d9dcee] dark:border-[#2c3262]'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>Commit {bulkCsvItems.filter(p => p.isValid).length} Medicines to Catalogue</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 10B: EDIT STAFF USER & ACCESSIBLE MODULES */}
      {editingStaffUser && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 animate-fade-in">
          <form
            onSubmit={handleSaveEditStaff}
            className="bg-white dark:bg-slate-800 rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-xl w-full p-4 sm:p-5 space-y-4 animate-scale-up max-h-[calc(100vh-24px)] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2 text-[#5b3fd0] dark:text-[#c4b5fd]">
                <Edit className="w-4 h-4 text-[#7c5cf0] dark:text-[#c4b5fd]" />
                <h3 className="font-headline font-bold text-sm sm:text-base text-[#1a1d33] dark:text-white">
                  Edit Staff Access: {editingStaffUser.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingStaffUser(null)}
                className="p-1 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase mb-1">
                  Full Staff Name *
                </label>
                <input
                  type="text"
                  required
                  value={editStaffName}
                  onChange={(e) => setEditStaffName(e.target.value)}
                  className="w-full text-xs font-semibold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase mb-1">
                  Primary Role *
                </label>
                <select
                  value={editStaffRole}
                  onChange={(e) => {
                    const nextRole = e.target.value as UserRole;
                    setEditStaffRole(nextRole);
                    setEditStaffModules((prev) =>
                      nextRole === 'admin'
                        ? [...ALL_MODULE_KEYS]
                        : prev.includes(nextRole)
                        ? prev
                        : [...prev, nextRole]
                    );
                  }}
                  className="w-full text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                >
                  <option value="doctor">Medical Doctor</option>
                  <option value="nurse">Nurse Triage</option>
                  <option value="lab_tech">Lab Technician</option>
                  <option value="pharmacist">Pharmacist</option>
                  <option value="billing">Billing Cashier</option>
                  <option value="stock_manager">Stock Manager</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-[#1a1d33] dark:text-white uppercase">
                    Accessible Modules
                  </label>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                    {editStaffRole === 'admin'
                      ? 'Administrators automatically have access to all clinic modules.'
                      : 'Check every module this staff member should be able to access.'}
                  </p>
                </div>
                {editStaffRole !== 'admin' && (
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setEditStaffModules(ALL_MODULE_KEYS.filter((role) => role !== 'admin'))}
                      className="text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer"
                    >
                      Select all
                    </button>
                    <span className="text-[#b9bfdc]">•</span>
                    <button
                      type="button"
                      onClick={() => setEditStaffModules(getDefaultModulesForRole(editStaffRole))}
                      className="text-[#4a5072] dark:text-[#b4bad6] hover:underline cursor-pointer"
                    >
                      Reset defaults
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {MODULE_DEFINITIONS.map((mod) => {
                  const isAdminLocked = editStaffRole === 'admin';
                  const isAdminModule = mod.role === 'admin';
                  const checked = isAdminLocked || (!isAdminModule && editStaffModules.includes(mod.role));
                  return (
                    <label
                      key={mod.role}
                      className={`flex items-start gap-2.5 p-2.5 rounded-[10px] border transition-colors ${
                        checked
                          ? 'bg-white dark:bg-slate-800 border-[#7c5cf0]'
                          : 'bg-white/60 dark:bg-slate-800 border-[#d9dcee] dark:border-[#2c3262]'
                      } ${isAdminLocked ? 'opacity-75 cursor-default' : 'cursor-pointer'}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isAdminLocked || isAdminModule}
                        onChange={() => setEditStaffModules((prev) => toggleModuleInList(prev, mod.role))}
                        className="mt-0.5 accent-[#7c5cf0]"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#1a1d33] dark:text-white leading-tight">
                          {mod.label}
                        </p>
                        <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5 leading-snug">
                          {mod.description}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262]">
              <button
                type="button"
                onClick={() => setEditingStaffUser(null)}
                className="px-4 py-2 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#4a5072] dark:text-[#b4bad6] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs cursor-pointer"
              >
                Save Access Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 11: RESET USER PASSWORD */}
      {resetTargetUser && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 animate-fade-in">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-md w-full p-4 sm:p-5 space-y-3 animate-scale-up max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible">
            <div className="flex items-center justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2 text-[#5b3fd0] dark:text-[#c4b5fd]">
                <KeyRound className="w-4 h-4 text-[#7c5cf0] dark:text-[#c4b5fd]" />
                <h3 className="font-headline font-bold text-sm sm:text-base text-[#1a1d33] dark:text-white">
                  Reset Account Password
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setResetTargetUser(null)}
                className="text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] flex items-center gap-3">
              <div className="w-9 h-9 rounded-[10px] bg-[#7c5cf0] text-white font-bold text-xs flex items-center justify-center uppercase shrink-0">
                {resetTargetUser.name.slice(0, 2)}
              </div>
              <div>
                <p className="font-bold text-xs sm:text-sm text-[#1a1d33] dark:text-white">{resetTargetUser.name}</p>
                <p className="text-[11px] text-[#5b3fd0] dark:text-[#c4b5fd] font-mono">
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
              className="space-y-3"
            >
              <div>
                <label className="block text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1 flex items-center justify-between">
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
                    className="text-[10px] text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline font-normal cursor-pointer"
                  >
                    Auto-Generate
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
                    className="w-full text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] pl-3 pr-8 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPasswordVisible(!showResetPasswordVisible)}
                    className="absolute right-2.5 top-2 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white cursor-pointer"
                  >
                    {showResetPasswordVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="p-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] text-[11px] text-[#4a5072] dark:text-[#b4bad6] space-y-0.5">
                <p className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                  Password Recovery Workflow:
                </p>
                <p>
                  Setting a new password updates the user's login access immediately for their next sign-in.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setResetTargetUser(null)}
                  className="px-4 py-1.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#4a5072] dark:text-[#b4bad6] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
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

