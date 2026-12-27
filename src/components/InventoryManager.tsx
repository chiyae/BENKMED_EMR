import React, { useState, useEffect, Suspense, lazy } from 'react';
import FinanceConsultationsModal from './FinanceConsultationsModal';
import StaffManagementPayroll from './StaffManagementPayroll';
import { ListPagination, sortAlphabetically } from './ListPagination';
import { resolveItemTariffPrice } from '../utils/tariffEngine';
import { AdminPatientProfileModal } from './inventory/AdminPatientProfileModal';
import {
  StockShortageModal,
  DataAuditModal,
  DatabaseBackupModal,
  AddStockIntakeModal
} from './inventory/AdminOperationsModals';
import { AdminStocktakeSection } from './inventory/AdminStocktakeSection';
import AdminAddStockSection from './inventory/AdminAddStockSection';
import { AdminDashboardHub, getNearExpiryItems } from './inventory/AdminDashboardHub';
import AllPatientsDirectoryPage from './AllPatientsDirectoryPage';
import type { ClinicSettingsTab } from './ClinicSettingsView';
import { toast } from '../lib/toast';

const ClinicSettingsView = lazy(() => import('./ClinicSettingsView'));
const AdminProcurementSection = lazy(() => import('./inventory/AdminProcurementSection'));
const ClinicalReportsView = lazy(() =>
  import('./ClinicalReportsModal').then((m) => ({ default: m.ClinicalReportsView }))
);
import {
  InventoryItem,
  InventoryTransfer,
  ClinicSettings,
  Patient,
  Vitals,
  Consultation,
  Invoice,
  Prescription,
  LabTest,
  FinancialTransaction,
  UserRole,
  Vendor,
  VendorPriceQuote,
  LocalPurchaseOrder,
  StaffMember,
  StaffUser,
  RecurringExpense,
  InsuranceProvider,
  PaymentMethodConfig,
  StocktakeRecord
} from '../types';
import {
  Package,
  RefreshCw,
  PlusCircle,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  X,
  MapPin,
  Building2,
  Users,
  Receipt,
  ShieldCheck,
  FileText,
  Plus,
  ShoppingCart,
  FileSpreadsheet,
  Printer,
  Search,
  Edit3,
  ClipboardCheck,
  CreditCard,
  Wallet,
  Tag,
  UserPlus
} from 'lucide-react';

interface InventoryManagerProps {
  inventory: InventoryItem[];
  transfers: InventoryTransfer[];
  vendors?: Vendor[];
  vendorQuotes?: VendorPriceQuote[];
  lpos?: LocalPurchaseOrder[];
  patients?: Patient[];
  vitals?: Vitals[];
  consultations?: Consultation[];
  invoices?: Invoice[];
  prescriptions?: Prescription[];
  labTests?: LabTest[];
  transactions?: FinancialTransaction[];
  staffMembers?: StaffMember[];
  recurringExpenses?: RecurringExpense[];
  onAddNewItem: (item: Omit<InventoryItem, 'id'>) => void;
  onBulkAddItems?: (items: Omit<InventoryItem, 'id'>[]) => void;
  onUpdateStockQuantity?: (itemId: string, location: 'bulk' | 'dispensary', newQuantity: number, reason?: string) => void;
  onUpdateInventoryItem?: (updatedItem: InventoryItem) => void;
  onApproveTransfer: (transferId: string) => void;
  onCancelTransfer: (transferId: string) => void;
  onAddVendor?: (vendor: Omit<Vendor, 'id'>) => Vendor | void;
  onUpdateVendor?: (vendor: Vendor) => void;
  onUpdateVendorQuote?: (quote: VendorPriceQuote) => void;
  onRemoveVendorQuote?: (vendorId: string, itemId: string) => void;
  onCreateLPOs?: (lpos: LocalPurchaseOrder[]) => void;
  onUpdateLPOStatus?: (lpoId: string, status: 'issued' | 'received' | 'cancelled') => void;
  onAddStaffMember?: (staff: Omit<StaffMember, 'id'>) => void;
  onUpdateStaffMember?: (staff: StaffMember) => void;
  onAddRecurringExpense?: (exp: Omit<RecurringExpense, 'id'>) => void;
  onUpdateRecurringExpense?: (exp: RecurringExpense) => void;
  onAddTransaction?: (tx: Omit<FinancialTransaction, 'id' | 'date'>) => void;
  patientIdPrefix: string;
  onUpdatePrefix: (prefix: string) => void;
  symptomsList?: string[];
  onUpdateSymptomsList?: (newList: string[]) => void;
  diagnosesList?: string[];
  onUpdateDiagnosesList?: (newList: string[]) => void;
  clinicSettings?: ClinicSettings;
  onUpdateSettings?: (newSettings: ClinicSettings) => void;
  currency?: string;
  onNavigateRole?: (role: UserRole) => void;
  staffUsers?: StaffUser[];
  onAddStaffUser?: (newUser: Omit<StaffUser, 'id' | 'joinedDate'>) => void;
  onUpdateStaffUser?: (updated: Pick<StaffUser, 'id' | 'name' | 'role' | 'allowedModules'>) => void;
  onToggleStaffStatus?: (userId: string) => void;
  onResetStaffPassword?: (userId: string, newPassword: string) => void;
  insuranceProviders?: InsuranceProvider[];
  onUpdateInsuranceProviders?: (providers: InsuranceProvider[]) => void;
  paymentMethods?: PaymentMethodConfig[];
  onUpdatePaymentMethods?: (methods: PaymentMethodConfig[]) => void;
  onResetClinic?: () => void;
  onRecordBackup?: () => Promise<void> | void;
  stocktakes?: StocktakeRecord[];
  onSaveStocktakeRecords?: (records: StocktakeRecord[]) => Promise<boolean> | void;
  currentUser?: StaffUser | null;
  initialSearchQuery?: string;
  activeTabProp?: 'dashboard' | 'patients' | 'inventory_list' | 'transfers' | 'procurement' | 'lpos' | 'vendors' | 'stocktake' | 'reports' | 'clinical_reports' | 'payroll' | 'expenses' | 'add_item' | 'settings';
  onActiveTabChange?: (tab: string) => void;
  mode?: 'admin' | 'stock';
  stockFilterModeProp?: 'all' | 'low_stock' | 'near_expiry';
  stockFilterTrigger?: number;
  procurementScopeProp?: 'low_stock' | 'all';
  procurementScopeTrigger?: number;
  onOpenStockTab?: (
    tab: 'inventory_list' | 'transfers' | 'procurement' | 'lpos' | 'vendors' | 'stocktake' | 'add_item',
    options?: { filterMode?: 'all' | 'low_stock' | 'near_expiry'; procurementScope?: 'low_stock' | 'all' }
  ) => void;
}

export default function InventoryManager({
  inventory,
  transfers,
  vendors = [],
  vendorQuotes = [],
  lpos = [],
  patients = [],
  vitals = [],
  consultations = [],
  invoices = [],
  prescriptions = [],
  labTests = [],
  transactions = [],
  staffMembers = [],
  recurringExpenses = [],
  onAddNewItem,
  onBulkAddItems,
  onUpdateStockQuantity,
  onUpdateInventoryItem,
  onApproveTransfer,
  onCancelTransfer,
  onAddVendor,
  onUpdateVendor,
  onUpdateVendorQuote,
  onRemoveVendorQuote,
  onCreateLPOs,
  onUpdateLPOStatus,
  onAddStaffMember,
  onUpdateStaffMember,
  onAddRecurringExpense,
  onUpdateRecurringExpense,
  onAddTransaction,
  patientIdPrefix,
  onUpdatePrefix,
  symptomsList = [],
  onUpdateSymptomsList,
  diagnosesList = [],
  onUpdateDiagnosesList,
  clinicSettings,
  onUpdateSettings,
  currency = 'MWK',
  onNavigateRole,
  staffUsers = [],
  onAddStaffUser,
  onUpdateStaffUser,
  onToggleStaffStatus,
  onResetStaffPassword,
  insuranceProviders = [],
  onUpdateInsuranceProviders,
  paymentMethods,
  onUpdatePaymentMethods,
  onResetClinic,
  onRecordBackup,
  stocktakes,
  onSaveStocktakeRecords,
  currentUser,
  initialSearchQuery,
  activeTabProp,
  onActiveTabChange,
  mode = 'admin',
  stockFilterModeProp,
  stockFilterTrigger,
  procurementScopeProp,
  procurementScopeTrigger,
  onOpenStockTab
}: InventoryManagerProps) {
type AdminTabKey = 'dashboard' | 'patients' | 'inventory_list' | 'transfers' | 'procurement' | 'lpos' | 'vendors' | 'stocktake' | 'reports' | 'clinical_reports' | 'payroll' | 'expenses' | 'add_item' | 'settings';
type StockTabKey = 'inventory_list' | 'transfers' | 'procurement' | 'lpos' | 'vendors' | 'stocktake' | 'add_item';
const isStockMode = mode === 'stock';
const STOCK_TAB_KEYS: StockTabKey[] = ['inventory_list', 'transfers', 'procurement', 'lpos', 'vendors', 'stocktake', 'add_item'];

  const [internalActiveTab, setInternalActiveTab] = useState<AdminTabKey>(
    activeTabProp || (isStockMode ? 'inventory_list' : 'dashboard')
  );
  const rawActiveTab: AdminTabKey = activeTabProp ?? internalActiveTab;
  const activeTab: AdminTabKey = isStockMode && !STOCK_TAB_KEYS.includes(rawActiveTab as StockTabKey)
    ? 'inventory_list'
    : rawActiveTab;

  const setActiveTab = (nextTab: AdminTabKey) => {
    setInternalActiveTab(nextTab);
    onActiveTabChange?.(nextTab);
  };
  const [clinicSettingsSubTab, setClinicSettingsSubTab] = useState<ClinicSettingsTab>('general');
  const [stockFilterMode, setStockFilterMode] = useState<'all' | 'low_stock' | 'near_expiry'>('all');
  const [stockLocationView, setStockLocationView] = useState<'bulk' | 'dispensary'>('bulk');
  const [procurementScopeState, setProcurementScopeState] = useState<{ scope: 'low_stock' | 'all'; trigger: number }>({
    scope: 'all',
    trigger: 0,
  });

  useEffect(() => {
    if (!stockFilterTrigger || !stockFilterModeProp) return;
    setStockFilterMode(stockFilterModeProp);
    setStockListSearch('');
    setStockListPage(1);
  }, [stockFilterModeProp, stockFilterTrigger]);

  useEffect(() => {
    if (!procurementScopeTrigger || !procurementScopeProp) return;
    setProcurementScopeState((prev) => ({ scope: procurementScopeProp, trigger: prev.trigger + 1 }));
  }, [procurementScopeProp, procurementScopeTrigger]);

  useEffect(() => {
    if (!initialSearchQuery) return;
    if (activeTabProp === 'inventory_list') {
      setStockListSearch(initialSearchQuery);
      setStockFilterMode('all');
      setStockListPage(1);
    }
  }, [initialSearchQuery, activeTabProp]);

  // Filter active, non-cash insurance schemes
  const activeInsuranceProviders = insuranceProviders.filter(
    p => p.status === 'active' && p.id !== 'INS-CASH' && p.id !== 'cash' && p.type !== 'cash'
  );

  // Patients Management State
  const [selectedPatientForAdminView, setSelectedPatientForAdminView] = useState<Patient | null>(null);
  // Universal Pagination & Sorting States
  const [stockListPage, setStockListPage] = useState(1);
  const [stockListPerPage, setStockListPerPage] = useState(10);
  const [stockListSearch, setStockListSearch] = useState('');
  const [stockListSortOrder, setStockListSortOrder] = useState<'asc' | 'desc'>('asc');

  // Submodule UI state
  const [isVendorCatalogOpen, setIsVendorCatalogOpen] = useState(false);
  const [editingStockItem, setEditingStockItem] = useState<InventoryItem | null>(null);
  const [addStockSubMode, setAddStockSubMode] = useState<'single' | 'bulk'>('single');
  const [stockEditBanner, setStockEditBanner] = useState('');
  const [isAddStockModalOpen, setIsAddStockModalOpen] = useState(false);
  const [addStockModalInitialItem, setAddStockModalInitialItem] = useState<InventoryItem | null>(null);

  // Staff Management & Payroll Sub-Tab and Modal Controls
  const [staffActiveSubTab, setStaffActiveSubTab] = useState<'list' | 'process' | 'history'>('list');
  const [isStaffAddModalOpen, setIsStaffAddModalOpen] = useState(false);
  const [isStaffProcessModalOpen, setIsStaffProcessModalOpen] = useState(false);

  const handleOpenAddStock = (item?: InventoryItem) => {
    setAddStockModalInitialItem(item || inventory[0] || null);
    setIsAddStockModalOpen(true);
  };

  // Consolidated Reports state
  const [reportPeriod, setReportPeriod] = useState<'this_month' | 'last_month' | 'ytd' | 'all'>('this_month');
  const [isPrintReportOpen, setIsPrintReportOpen] = useState(false);
  const [isFinanceConsultationsModalOpen, setIsFinanceConsultationsModalOpen] = useState(false);

  // Stock Shortage Board Modal state
  const [isStockShortageModalOpen, setIsStockShortageModalOpen] = useState(false);

  // Admin Operations Modals state
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);

  // Consolidated Reports calculations
  const filteredTransactions = transactions.filter(t => {
    if (t.isVoided) return false;
    if (reportPeriod === 'all') return true;
    const tDate = new Date(t.date);
    const now = new Date();
    if (reportPeriod === 'this_month') {
      return tDate.getMonth() === now.getMonth() && tDate.getFullYear() === now.getFullYear();
    }
    if (reportPeriod === 'last_month') {
      const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return tDate.getMonth() === lm.getMonth() && tDate.getFullYear() === lm.getFullYear();
    }
    if (reportPeriod === 'ytd') {
      return tDate.getFullYear() === now.getFullYear();
    }
    return true;
  });

  const repTotalIncome = filteredTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const repTotalExpense = filteredTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const repNetSurplus = repTotalIncome - repTotalExpense;

  const salaryExpenses = filteredTransactions.filter(t => t.type === 'expense' && t.category === 'salary');
  const totalSalaryExpenses = salaryExpenses.reduce((sum, t) => sum + t.amount, 0);

  const rentExpenses = filteredTransactions.filter(t => t.type === 'expense' && t.category === 'utilities' && t.description.toLowerCase().includes('rent')).reduce((sum, t) => sum + t.amount, 0);
  const utilityExpenses = filteredTransactions.filter(t => t.type === 'expense' && t.category === 'utilities' && !t.description.toLowerCase().includes('rent')).reduce((sum, t) => sum + t.amount, 0);
  const supplyExpenses = filteredTransactions.filter(t => t.type === 'expense' && t.category === 'supplies').reduce((sum, t) => sum + t.amount, 0);

  // Transfer metrics
  const pendingTransfers = transfers.filter(t => t.status === 'pending');
  const completedTransfers = transfers.filter(t => t.status === 'completed');

  // Low stock Alerts
  const lowStockItems = inventory.filter(item => 
    item.dispensaryStock <= item.minThreshold || item.bulkStock <= (item.minThreshold * 3)
  );

  const handleOpenEditItem = (item: InventoryItem) => {
    setEditingStockItem(item);
    setAddStockSubMode('single');
    setActiveTab('add_item');
  };

  return (
    <div className="space-y-6">
      {/* PAGE HEADER: DEDICATED SUB-PAGE HEADER WHEN A TAB IS ACTIVE vs EXECUTIVE DASHBOARD HUB WHEN ON DASHBOARD */}
      {isVendorCatalogOpen ? null : activeTab !== 'dashboard' ? (
        /* DEDICATED FULL-PAGE NAVIGATION HEADER (Opens page clean, without stacked dashboard cards) */
        <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] p-4 sm:p-5 shadow-2xs space-y-3.5 animate-fadeIn">
          {/* Top Row: Back Navigation, Page Title, and Contextual Meta */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {!isStockMode && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('dashboard');
                    }}
                    className="px-3 py-1.5 bg-[#f4f5fb] hover:bg-[#e9ebf7] dark:bg-[#0b0e1f] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] transition-all cursor-pointer flex items-center gap-2 text-xs font-bold shrink-0 group"
                    title="Return to Main Admin Dashboard Hub"
                  >
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                    <span>Back to Dashboard</span>
                  </button>

                  <div className="h-6 w-px bg-[#d9dcee] dark:bg-[#2c3262] hidden sm:block" />
                </>
              )}

              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold text-[#1a1d33] dark:text-[#e8eaf6] font-sans tracking-tight">
                    {activeTab === 'inventory_list' && 'Stock Management'}
                    {['procurement', 'lpos', 'vendors'].includes(activeTab) && 'Procurement Hub'}
                    {activeTab === 'transfers' && 'Stock Transfers & Location Sync'}
                    {activeTab === 'add_item' && 'Register Stock'}
                    {activeTab === 'stocktake' && 'Physical Stocktake & Audit'}
                    {activeTab === 'settings' && 'Clinic Setup'}
                    {activeTab === 'reports' && 'Finance'}
                    {activeTab === 'clinical_reports' && 'Clinical & Epidemiological Reports'}
                    {activeTab === 'expenses' && 'Overhead Bills & Recurring Expenses'}
                    {activeTab === 'payroll' && 'Staff Management and Payroll'}
                    {activeTab === 'patients' && 'All Patients'}
                  </h1>
                </div>
                {activeTab !== 'inventory_list' && activeTab !== 'reports' && (
                  <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
                    {activeTab === 'transfers' && 'Track and authorize internal inventory movements between Bulk Store and Dispensary'}
                    {['procurement', 'lpos', 'vendors'].includes(activeTab) && 'Vendor price comparisons, quotations matching, and itemized Local Purchase Orders'}
                    {activeTab === 'add_item' && 'Add new pharmaceutical products, clinical supplies, or consumables'}
                    {activeTab === 'clinical_reports' && 'Disaggregated Patient Attendance, Morbidity (Age & Sex), Lab Positivity & Procedures'}
                    {activeTab === 'stocktake' && 'Conduct physical shelf counts, track inventory variances, and generate audit reports'}
                    {activeTab === 'expenses' && 'Track utility bills, rent, recurring clinic overheads & vendor payouts'}
                    {activeTab === 'payroll' && 'Manage staff directory, salary structures, daily locum rates & process payouts'}
                    {activeTab === 'patients' && 'Search patient records, medical histories, vitals & past visits'}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="text-[11px] font-mono font-bold tabular-nums bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] px-2.5 py-1 rounded-[8px] border border-[#d9dcee] dark:border-[#2c3262]">
                {inventory.length} Stock Items
              </span>
            </div>
          </div>

          {/* Row 2: Dedicated Sub-Navigation Toolbar */}
          {['inventory_list', 'transfers', 'procurement', 'lpos', 'vendors', 'add_item', 'stocktake'].includes(activeTab) && (
            <div className="flex items-center gap-1.5 border-t border-[#d9dcee] dark:border-[#2c3262] pt-3 overflow-x-auto scrollbar-none flex-wrap sm:flex-nowrap">
              <button
                type="button"
                onClick={() => setActiveTab('inventory_list')}
                className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                  activeTab === 'inventory_list'
                    ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white shadow-2xs'
                    : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>Manage Stock</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('transfers')}
                className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                  activeTab === 'transfers'
                    ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white shadow-2xs'
                    : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Stock Transfer</span>
                {pendingTransfers.length > 0 && (
                  <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono tabular-nums ${
                    activeTab === 'transfers'
                      ? 'bg-white/25 text-white'
                      : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                  }`}>
                    {pendingTransfers.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('procurement')}
                className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                  ['procurement', 'lpos', 'vendors'].includes(activeTab)
                    ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white shadow-2xs'
                    : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                }`}
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Procurement</span>
                {lowStockItems.length > 0 && (
                  <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono tabular-nums ${
                    ['procurement', 'lpos', 'vendors'].includes(activeTab)
                      ? 'bg-white/25 text-white'
                      : 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300'
                  }`}>
                    {lowStockItems.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => { setEditingStockItem(null); setAddStockSubMode('single'); setActiveTab('add_item'); }}
                className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                  activeTab === 'add_item'
                    ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white shadow-2xs'
                    : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Register Stock</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('stocktake')}
                className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                  activeTab === 'stocktake'
                    ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white shadow-2xs'
                    : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Stock Taking</span>
              </button>
            </div>
          )}

              {activeTab === 'settings' && (
                <div className="flex items-center gap-1.5 border-t border-[#d9dcee] dark:border-[#2c3262] pt-3 overflow-x-auto scrollbar-none flex-wrap sm:flex-nowrap">
                  <button
                    type="button"
                    onClick={() => setClinicSettingsSubTab('general')}
                    className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                      clinicSettingsSubTab === 'general'
                        ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white shadow-2xs'
                        : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Branding &amp; Info</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setClinicSettingsSubTab('prices')}
                    className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                      clinicSettingsSubTab === 'prices'
                        ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white shadow-2xs'
                        : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                    }`}
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>Price Catalogues</span>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setClinicSettingsSubTab('catalogues')}
                    className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                      clinicSettingsSubTab === 'catalogues'
                        ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white shadow-2xs'
                        : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Definitions</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setClinicSettingsSubTab('insurance')}
                    className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                      clinicSettingsSubTab === 'insurance'
                        ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white shadow-2xs'
                        : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Insurance Providers</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setClinicSettingsSubTab('users')}
                    className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                      clinicSettingsSubTab === 'users'
                        ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white shadow-2xs'
                        : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Users</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setClinicSettingsSubTab('payments')}
                    className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                      clinicSettingsSubTab === 'payments'
                        ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white shadow-2xs'
                        : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Payment Methods</span>
                  </button>
                </div>
              )}

              {activeTab === 'payroll' && (
                <div className="flex items-center gap-1.5 border-t border-[#d9dcee] dark:border-[#2c3262] pt-3 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setStaffActiveSubTab('list')}
                    className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                      staffActiveSubTab === 'list'
                        ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white shadow-2xs'
                        : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Staff List</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsStaffAddModalOpen(true)}
                    className="px-3 py-1.5 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add Staff Member</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStaffActiveSubTab('process');
                      setIsStaffProcessModalOpen(true);
                    }}
                    className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                      staffActiveSubTab === 'process'
                        ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white shadow-2xs'
                        : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                    }`}
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>Process Salaries</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStaffActiveSubTab('history')}
                    className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                      staffActiveSubTab === 'history'
                        ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white shadow-2xs'
                        : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                    }`}
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>Disbursement History</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
        /* MAIN DASHBOARD HUB VIEW (Improved Clinic Admin layout linked to DB) */
        <AdminDashboardHub
          clinicSettings={clinicSettings}
          inventory={inventory}
          lowStockItems={lowStockItems}
          transfers={transfers}
          lpos={lpos}
          patients={patients}
          consultations={consultations}
          labTests={labTests}
          invoices={invoices}
          transactions={transactions}
          staffMembers={staffMembers}
          staffUsers={staffUsers}
          activeInsuranceProviders={activeInsuranceProviders}
          paymentMethods={paymentMethods}
          vendorsCount={vendors.length}
          currency={currency}
          auditRefreshKey={isAuditModalOpen}
          onNavigateTab={(tab) => {
            if (STOCK_TAB_KEYS.includes(tab as StockTabKey) && onOpenStockTab) {
              onOpenStockTab(tab as StockTabKey, tab === 'inventory_list' ? { filterMode: 'all' } : undefined);
              return;
            }
            if (tab === 'inventory_list') {
              setStockFilterMode('all');
            }
            setActiveTab(tab);
          }}
          onNavigateSetupSubTab={(subTab) => {
            setClinicSettingsSubTab(subTab);
            setActiveTab('settings');
          }}
          onCreateLowStockLpo={() => {
            if (onOpenStockTab) {
              onOpenStockTab('procurement', { procurementScope: 'low_stock' });
              return;
            }
            setProcurementScopeState((prev) => ({ scope: 'low_stock', trigger: prev.trigger + 1 }));
            setActiveTab('procurement');
          }}
          onReviewExpiryList={() => {
            if (onOpenStockTab) {
              onOpenStockTab('inventory_list', { filterMode: 'near_expiry' });
              return;
            }
            setStockFilterMode('near_expiry');
            setStockListSearch('');
            setStockListPage(1);
            setActiveTab('inventory_list');
          }}
          onOpenBilling={onNavigateRole ? () => onNavigateRole('billing') : undefined}
          onOpenAuditModal={() => setIsAuditModalOpen(true)}
          onOpenBackupModal={() => setIsBackupModalOpen(true)}
        />
      )}

      {/* Main Content Container for non-dashboard tabs */}
      {activeTab !== 'dashboard' && (
        <div className="w-full space-y-4">

          {!isStockMode && activeTab === 'patients' && (
            <AllPatientsDirectoryPage
              patients={patients}
              clinicSettings={clinicSettings}
              clinicName={clinicSettings?.clinicName || 'MediCore OPD Clinic'}
              onViewProfile={(patient) => setSelectedPatientForAdminView(patient)}
              onNavigateToRegister={() => onNavigateRole && onNavigateRole('nurse')}
              initialSearchQuery={initialSearchQuery}
            />
          )}
          
          {activeTab === 'inventory_list' && (() => {
            const nearExpiryList = getNearExpiryItems(inventory, 90);
            const nearExpiryIdSet = new Set(nearExpiryList.map(e => e.item.id));
            const isLowAtView = (item: InventoryItem) =>
              stockLocationView === 'bulk'
                ? item.bulkStock <= item.minThreshold * 3
                : item.dispensaryStock <= item.minThreshold;
            const isOutAtView = (item: InventoryItem) =>
              stockLocationView === 'bulk' ? item.bulkStock === 0 : item.dispensaryStock === 0;

            const lowHereItems = inventory.filter(isLowAtView);
            const outHereItems = inventory.filter(isOutAtView);
            const lowHereIdSet = new Set(lowHereItems.map(i => i.id));

            const baseItems = inventory.filter(item => {
              if (stockFilterMode === 'near_expiry' && !nearExpiryIdSet.has(item.id)) return false;
              if (stockFilterMode === 'low_stock' && !lowHereIdSet.has(item.id)) return false;
              return (
                item.name.toLowerCase().includes(stockListSearch.toLowerCase()) ||
                item.code.toLowerCase().includes(stockListSearch.toLowerCase()) ||
                item.category.toLowerCase().includes(stockListSearch.toLowerCase())
              );
            });
            const filteredSorted =
              stockFilterMode === 'near_expiry'
                ? [...baseItems].sort(
                    (a, b) =>
                      new Date(a.expiryDate || '9999-12-31').getTime() -
                      new Date(b.expiryDate || '9999-12-31').getTime()
                  )
                : sortAlphabetically(baseItems, item => item.name, stockListSortOrder);
            const totalItems = filteredSorted.length;
            const currentItems = stockListPerPage >= 99999 ? filteredSorted : filteredSorted.slice((stockListPage - 1) * stockListPerPage, stockListPage * stockListPerPage);

            const totalBulkUnits = inventory.reduce((sum, item) => sum + item.bulkStock, 0);
            const totalDispUnits = inventory.reduce((sum, item) => sum + item.dispensaryStock, 0);
            const totalBulkValuation = inventory.reduce((sum, item) => sum + (item.bulkStock * item.costPrice), 0);
            const totalDispValuation = inventory.reduce((sum, item) => sum + (item.dispensaryStock * item.costPrice), 0);
            const activeValuation = stockLocationView === 'bulk' ? totalBulkValuation : totalDispValuation;
            const soonestExpiry = nearExpiryList[0];

            return (
              <div className="space-y-4">
                {/* LOCATION SELECTOR & METRICS HEADER */}
                <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[#1a1d33] dark:text-[#e8eaf6] flex items-center gap-2">
                        <Package className="w-5 h-5 text-[#7c5cf0]" />
                        <span>Storage location &amp; inventory</span>
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStockItem(null);
                          setAddStockSubMode('bulk');
                          setActiveTab('add_item');
                        }}
                        className="px-3.5 py-2 bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#b9bfdc] dark:border-[#3a4180] font-semibold text-xs rounded-[10px] transition-colors cursor-pointer flex items-center gap-1.5"
                        title="Bulk import medicines and stock via CSV"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Bulk CSV importer</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('stocktake')}
                        className="px-3.5 py-2 bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#b9bfdc] dark:border-[#3a4180] font-semibold text-xs rounded-[10px] transition-colors cursor-pointer flex items-center gap-1.5"
                        title="Conduct physical counts and generate audit reports"
                      >
                        <ClipboardCheck className="w-4 h-4 text-[#7c5cf0]" />
                        <span>Stock taking</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenAddStock()}
                        className="px-3.5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs rounded-[10px] transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                        title="Add direct intake or non-LPO purchase stock"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add stock</span>
                      </button>
                    </div>
                  </div>

                  {stockEditBanner && (
                    <div className="p-3 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-2 font-semibold">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{stockEditBanner}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStockEditBanner('')}
                        className="text-emerald-700 dark:text-emerald-300 hover:opacity-75 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* LOCATION CARDS (Bulk Store Room + Read-Only Dispensary View Toggle) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <button
                      type="button"
                      onClick={() => {
                        setStockLocationView('bulk');
                        setStockListPage(1);
                      }}
                      aria-pressed={stockLocationView === 'bulk'}
                      className={`text-left p-4 rounded-[12px] border-2 transition-all cursor-pointer ${
                        stockLocationView === 'bulk'
                          ? 'border-[#7c5cf0] bg-[#f4f1fe] dark:bg-[#231d47]'
                          : 'border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:border-[#b9bfdc] dark:hover:border-[#3a4180]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[#1a1d33] dark:text-[#e8eaf6]">
                          Bulk Store Room
                        </span>
                        <span className="text-[11px] font-mono font-bold text-[#6d4fd6] dark:text-[#c7b9fb]">
                          Primary Warehouse
                        </span>
                      </div>
                      <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5 mb-3">
                        Primary intake warehouse and storage repository
                      </p>
                      <div className="flex flex-wrap items-baseline gap-6 font-mono tabular-nums">
                        <div>
                          <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] block font-sans">Total stock</span>
                          <span className="text-lg font-extrabold text-[#1a1d33] dark:text-[#e8eaf6]">
                            {totalBulkUnits.toLocaleString()} <span className="text-xs font-sans font-normal text-[#4a5072] dark:text-[#b4bad6]">units</span>
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] block font-sans">Cost valuation</span>
                          <span className="text-lg font-extrabold text-[#1a1d33] dark:text-[#e8eaf6]">
                            {currency} {totalBulkValuation.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStockLocationView('dispensary');
                        setStockListPage(1);
                      }}
                      aria-pressed={stockLocationView === 'dispensary'}
                      className={`text-left p-4 rounded-[12px] border-2 transition-all cursor-pointer ${
                        stockLocationView === 'dispensary'
                          ? 'border-[#7c5cf0] bg-[#f4f1fe] dark:bg-[#231d47]'
                          : 'border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:border-[#b9bfdc] dark:hover:border-[#3a4180]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[#1a1d33] dark:text-[#e8eaf6]">
                          Dispensary Room
                        </span>
                        <span className="text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                          Counter View
                        </span>
                      </div>
                      <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5 mb-3">
                        Working stock for the dispensing counter (replenished via transfers)
                      </p>
                      <div className="flex flex-wrap items-baseline gap-6 font-mono tabular-nums">
                        <div>
                          <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] block font-sans">Total stock</span>
                          <span className="text-lg font-extrabold text-[#1a1d33] dark:text-[#e8eaf6]">
                            {totalDispUnits.toLocaleString()} <span className="text-xs font-sans font-normal text-[#4a5072] dark:text-[#b4bad6]">units</span>
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] block font-sans">Cost valuation</span>
                          <span className="text-lg font-extrabold text-[#1a1d33] dark:text-[#e8eaf6]">
                            {currency} {totalDispValuation.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* 3 COMPACT KPI SUMMARY CARDS */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setStockFilterMode('low_stock');
                        setStockListPage(1);
                      }}
                      className="text-left p-3.5 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:border-[#7c5cf0] transition-colors cursor-pointer"
                    >
                      <div className="text-[11px] font-semibold text-[#4a5072] dark:text-[#b4bad6]">
                        Low stock here
                      </div>
                      <div className={`text-lg font-extrabold font-mono tabular-nums mt-0.5 ${
                        lowHereItems.length > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-[#1a1d33] dark:text-[#e8eaf6]'
                      }`}>
                        {lowHereItems.length} item{lowHereItems.length === 1 ? '' : 's'}
                      </div>
                      <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
                        below reorder level, including {outHereItems.length} out of stock
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStockFilterMode('near_expiry');
                        setStockListPage(1);
                      }}
                      className="text-left p-3.5 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:border-[#7c5cf0] transition-colors cursor-pointer"
                    >
                      <div className="text-[11px] font-semibold text-[#4a5072] dark:text-[#b4bad6]">
                        Near expiry (90 days)
                      </div>
                      <div className={`text-lg font-extrabold font-mono tabular-nums mt-0.5 ${
                        nearExpiryList.length > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-[#1a1d33] dark:text-[#e8eaf6]'
                      }`}>
                        {nearExpiryList.length} item{nearExpiryList.length === 1 ? '' : 's'}
                      </div>
                      <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5 truncate">
                        {soonestExpiry
                          ? `soonest: ${soonestExpiry.item.name} (${soonestExpiry.daysRemaining < 0 ? 'expired' : `${soonestExpiry.daysRemaining}d`})`
                          : 'nothing expiring soon'}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStockFilterMode('all');
                        setStockListPage(1);
                      }}
                      className="text-left p-3.5 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:border-[#7c5cf0] transition-colors cursor-pointer"
                    >
                      <div className="text-[11px] font-semibold text-[#4a5072] dark:text-[#b4bad6]">
                        Stock value here
                      </div>
                      <div className="text-lg font-extrabold font-mono tabular-nums mt-0.5 text-[#1a1d33] dark:text-[#e8eaf6]">
                        {currency} {activeValuation.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
                        at cost price ({stockLocationView === 'bulk' ? 'Bulk Store' : 'Dispensary'})
                      </div>
                    </button>
                  </div>
                </div>

                {/* STOCK LIST TABLE CONTAINER */}
                <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] overflow-hidden p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-[#d9dcee] dark:border-[#2c3262]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-sm flex items-center gap-2">
                        <Package className="w-4 h-4 text-[#7c5cf0]" />
                        <span>
                          {stockLocationView === 'bulk' ? 'Bulk Store Room' : 'Dispensary Room'} ledger
                        </span>
                      </span>
                      <div className="flex items-center gap-1">
                        {([
                          { key: 'all', label: `All (${inventory.length})` },
                          { key: 'low_stock', label: `Low (${lowHereItems.length})` },
                          { key: 'near_expiry', label: `Near expiry (${nearExpiryIdSet.size})` },
                        ] as const).map((mode) => (
                          <button
                            key={mode.key}
                            type="button"
                            onClick={() => {
                              setStockFilterMode(mode.key);
                              setStockListPage(1);
                            }}
                            className={`px-2.5 py-1 rounded-[8px] text-[11px] font-bold transition-colors cursor-pointer border ${
                              stockFilterMode === mode.key
                                ? 'bg-[#7c5cf0] border-[#7c5cf0] text-white'
                                : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
                            }`}
                          >
                            {mode.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="relative w-full sm:w-64">
                      <input
                        type="text"
                        placeholder="Search stock by name, code, category..."
                        value={stockListSearch}
                        onChange={(e) => {
                          setStockListSearch(e.target.value);
                          setStockListPage(1);
                        }}
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:border-[#7c5cf0] font-medium"
                      />
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-[#4a5072] dark:text-[#b4bad6]" />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-[#d9dcee] dark:divide-[#2c3262] text-xs text-left">
                      <thead className="bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[10px] uppercase font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                        <tr>
                          <th className="px-3.5 py-3">Code</th>
                          <th className="px-3.5 py-3">Item Name</th>
                          <th className="px-3.5 py-3">Category & Form</th>
                          <th className="px-3.5 py-3">Batch & Expiry</th>
                          <th className="px-3.5 py-3 text-center">
                            <span className="flex items-center justify-center gap-1 text-[#6d4fd6] dark:text-[#c7b9fb]">
                              <MapPin className="w-3 h-3" /> {stockLocationView === 'bulk' ? 'Bulk Stock' : 'Dispensary Stock'}
                            </span>
                          </th>
                          <th className="px-3.5 py-3 text-center">Prescribable</th>
                          <th className="px-3.5 py-3 text-right">Pricing (Cost / Sell)</th>
                          <th className="px-3.5 py-3 text-right">Insurance Tariffs</th>
                          <th className="px-3.5 py-3 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#d9dcee] dark:divide-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] tabular-nums">
                        {currentItems.map((item) => {
                          const qtyHere = stockLocationView === 'bulk' ? item.bulkStock : item.dispensaryStock;
                          const isLowHere = isLowAtView(item);
                          const isPrescribable = item.prescribable !== false;

                          return (
                            <tr key={item.id} className="hover:bg-[#f4f5fb]/70 dark:hover:bg-[#1b2141]/60 transition-colors">
                              <td className="px-3.5 py-3 font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] whitespace-nowrap">
                                {item.code}
                              </td>

                              <td className="px-3.5 py-3 min-w-[180px]">
                                <div className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">{item.name}</div>
                                {item.genericName && (
                                  <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] italic font-mono mt-0.5">
                                    Generic: {item.genericName}
                                  </div>
                                )}
                              </td>

                              <td className="px-3.5 py-3 whitespace-nowrap">
                                <div className="space-y-1">
                                  <span className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6] block text-xs">
                                    {item.category}
                                  </span>
                                  <div className="flex items-center gap-1 text-[10px] font-mono">
                                    {item.dosageForm && (
                                      <span className="px-1.5 py-0.2 rounded bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6]">
                                        {item.dosageForm}
                                      </span>
                                    )}
                                    {item.dispensingUnit && (
                                      <span className="px-1.5 py-0.2 rounded bg-[#f4f1fe] dark:bg-[#231d47] text-[#6d4fd6] dark:text-[#c7b9fb] font-bold">
                                        {item.dispensingUnit}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>

                              <td className="px-3.5 py-3 whitespace-nowrap font-mono text-[11px]">
                                <div className="space-y-1">
                                  <div className="text-[#4a5072] dark:text-[#b4bad6] text-[11px]">
                                    {item.batchNumber ? `Lot: ${item.batchNumber}` : <span className="opacity-60 italic">No Lot</span>}
                                  </div>
                                  {item.expiryDate ? (
                                    <span className={`inline-block px-1.5 py-0.2 rounded font-bold text-[10px] ${
                                      new Date(item.expiryDate) < new Date() 
                                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' 
                                        : nearExpiryIdSet.has(item.id)
                                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                    }`}>
                                      Exp: {item.expiryDate}
                                    </span>
                                  ) : (
                                    <span className="text-[#4a5072] dark:text-[#b4bad6] text-[10px]">--</span>
                                  )}
                                </div>
                              </td>

                              <td className={`px-3.5 py-3 text-center font-mono font-bold whitespace-nowrap ${isLowHere ? 'text-rose-600 dark:text-rose-400' : 'text-[#1a1d33] dark:text-[#e8eaf6]'}`}>
                                <div>{qtyHere.toLocaleString()} {item.dispensingUnit || item.unit}</div>
                                {isLowHere && (
                                  <span className="block text-[9px] font-bold text-rose-600 dark:text-rose-400 font-sans uppercase">
                                    {qtyHere === 0 ? 'OUT OF STOCK' : 'REORDER'}
                                  </span>
                                )}
                              </td>

                              <td className="px-3.5 py-3 text-center whitespace-nowrap">
                                {isPrescribable ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold text-[10px]">
                                    Prescribable
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-bold text-[10px]">
                                    Non-Prescribable
                                  </span>
                                )}
                              </td>

                              <td className="px-3.5 py-3 text-right font-mono whitespace-nowrap">
                                <div className="text-[#4a5072] dark:text-[#b4bad6] text-[11px]">Cost: {currency} {item.costPrice}</div>
                                <div className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-xs">
                                  Sell: {item.unitPrice > 0 ? `${currency} ${item.unitPrice}` : `${currency} 0 (Bundled)`}
                                </div>
                              </td>

                              <td className="px-3.5 py-3 text-right">
                                {activeInsuranceProviders.length === 0 ? (
                                  <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] italic">Cash Only</span>
                                ) : (
                                  <div className="flex flex-wrap items-center justify-end gap-1 max-w-[200px] ml-auto">
                                    {activeInsuranceProviders.map(provider => {
                                      const res = resolveItemTariffPrice(item.unitPrice, item.code, provider, item.insuranceTariffs);
                                      const hasCustom = item.insuranceTariffs && item.insuranceTariffs[provider.id] !== undefined;
                                      return (
                                        <div
                                          key={provider.id}
                                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#f4f1fe] dark:bg-[#231d47] border border-[#d9dcee] dark:border-[#3a4180] text-[10px]"
                                          title={`${provider.name} (${provider.code}): ${res.adjustmentNote}`}
                                        >
                                          <span className="font-bold text-[#6d4fd6] dark:text-[#c7b9fb]">
                                            {provider.code}:
                                          </span>
                                          <span className={`font-mono font-bold ${hasCustom ? 'text-[#5b3ec8] dark:text-[#e1d9fe]' : 'text-[#1a1d33] dark:text-[#e8eaf6]'}`}>
                                            {currency} {res.price.toLocaleString()}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </td>

                              <td className="px-3.5 py-3 text-center whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  {onUpdateInventoryItem && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditItem(item)}
                                      className="px-2.5 py-1 bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-[11px] rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] transition-colors cursor-pointer inline-flex items-center gap-1"
                                      title="Edit item details, pricing, stock, or scheme tariffs"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      <span>Edit</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleOpenAddStock(item)}
                                    className="px-2.5 py-1 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-[11px] rounded-[8px] transition-colors cursor-pointer inline-flex items-center gap-1"
                                    title="Add intake stock to bulk store"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>Add Stock</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {totalItems === 0 && (
                          <tr>
                            <td colSpan={9} className="text-center py-8 text-[#4a5072] dark:text-[#b4bad6]">
                              No matching stock items found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <ListPagination
                    totalItems={totalItems}
                    currentPage={stockListPage}
                    onPageChange={setStockListPage}
                    itemsPerPage={stockListPerPage}
                    onItemsPerPageChange={setStockListPerPage}
                    sortOrder={stockListSortOrder}
                    onSortOrderChange={setStockListSortOrder}
                    onPrint={() => window.print()}
                    itemLabel="stock items"
                  />
                </div>
              </div>
            );
          })()}

          {activeTab === 'stocktake' && (
            <AdminStocktakeSection
              inventory={inventory}
              currency={currency}
              clinicSettings={clinicSettings}
              currentStaffName={currentUser?.name}
              stocktakes={stocktakes}
              onSaveStocktakeRecords={onSaveStocktakeRecords}
              onUpdateStockQuantity={onUpdateStockQuantity}
              onUpdateInventoryItem={onUpdateInventoryItem}
            />
          )}

          {activeTab === 'transfers' && (
            <div className="space-y-4">
              {/* Active/Pending transfers list */}
              <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] overflow-hidden">
                <div className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] flex justify-between items-center">
                  <span className="text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-sm flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-[#7c5cf0]" />
                    Pending Stock Transfer Authorizations
                  </span>
                  <span className="text-xs font-mono tabular-nums bg-white dark:bg-[#151a33] text-[#6d4fd6] dark:text-[#c7b9fb] font-bold px-2.5 py-0.5 rounded-[8px] border border-[#d9dcee] dark:border-[#2c3262]">
                    {pendingTransfers.length} Pending Approval
                  </span>
                </div>

                {pendingTransfers.length === 0 ? (
                  <div className="p-10 text-center text-[#4a5072] dark:text-[#b4bad6]">
                    <CheckCircle className="w-10 h-10 mx-auto stroke-1 opacity-50 mb-2" />
                    <p className="text-sm">No transfer requests waiting authorization.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#d9dcee] dark:divide-[#2c3262]">
                    {pendingTransfers.map((t) => {
                      const item = inventory.find(i => i.id === t.itemId);
                      const isViable = item ? item.bulkStock >= t.qty : false;
                      const bulkAvail = item?.bulkStock || 0;
                      return (
                        <div key={t.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#f4f5fb]/60 dark:hover:bg-[#1b2141]/50 transition-colors tabular-nums">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold text-sm text-[#1a1d33] dark:text-[#e8eaf6]">{t.itemName}</h4>
                              <span className="text-[10px] bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded font-mono font-bold">
                                {t.id}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-2 text-xs font-mono text-[#4a5072] dark:text-[#b4bad6] mt-1.5">
                              <span className={`px-2 py-0.5 rounded border ${
                                bulkAvail === 0
                                  ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                                  : !isViable
                                    ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                                    : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6]'
                              }`}>
                                Bulk Room: <strong>{bulkAvail.toLocaleString()}</strong>
                              </span>
                              <span className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] px-2 py-0.5 rounded text-[#1a1d33] dark:text-[#e8eaf6]">
                                Dispensary: <strong>{(item?.dispensaryStock || 0).toLocaleString()}</strong>
                              </span>
                            </div>
                            <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-mono mt-1">
                              Requested by: {t.transferredBy} · {t.transferredAt.slice(11, 16)}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-xs font-mono font-bold bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] px-2.5 py-1.5 rounded-[8px] flex items-center gap-1.5">
                              Transfer: {t.qty} units
                              <ArrowRight className="w-3 h-3 text-[#7c5cf0]" />
                              Dispensary
                            </span>

                            <div className="flex gap-2">
                              {!isViable && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setProcurementScopeState((prev) => ({ scope: 'low_stock', trigger: prev.trigger + 1 }));
                                    setActiveTab('procurement');
                                  }}
                                  className="px-3 py-1.5 text-xs font-bold rounded-[8px] border border-[#7c5cf0] text-[#6d4fd6] dark:text-[#c7b9fb] hover:bg-[#f4f1fe] dark:hover:bg-[#231d47] cursor-pointer transition-colors"
                                >
                                  Raise LPO
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => isViable ? onApproveTransfer(t.id) : toast.warning('Cannot approve transfer: insufficient Bulk Room stock.')}
                                className={`px-3 py-1.5 text-xs font-bold rounded-[8px] cursor-pointer transition-colors ${
                                  isViable
                                    ? 'bg-[#7c5cf0] hover:bg-[#6a48e0] text-white'
                                    : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => onCancelTransfer(t.id)}
                                className="px-3 py-1.5 text-xs font-bold rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer text-[#4a5072] dark:text-[#b4bad6] transition-colors"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Completed Transfers log */}
              <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] overflow-hidden">
                <div className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262]">
                  <span className="text-xs font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase">
                    Stock Transfer Ledger History Logs
                  </span>
                </div>
                <div className="divide-y divide-[#d9dcee] dark:divide-[#2c3262] max-h-[280px] overflow-y-auto">
                  {completedTransfers.slice().reverse().map((t) => (
                    <div key={t.id} className="p-3.5 text-xs flex items-center justify-between hover:bg-[#f4f5fb]/60 dark:hover:bg-[#1b2141]/50 transition-colors tabular-nums">
                      <div>
                        <p className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">{t.itemName}</p>
                        <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-medium font-sans mt-0.5">
                          Transferred {t.qty} units from Bulk Room to Dispensary Room by {t.transferredBy}
                        </p>
                      </div>
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded font-mono">
                        COMPLETED
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'add_item' && (
            <AdminAddStockSection
              inventory={inventory}
              vendors={vendors}
              activeInsuranceProviders={activeInsuranceProviders}
              currency={currency}
              editingItem={editingStockItem}
              initialSubMode={addStockSubMode}
              onAddNewItem={onAddNewItem}
              onBulkAddItems={onBulkAddItems}
              onUpdateInventoryItem={onUpdateInventoryItem}
              onCancelEdit={() => {
                setEditingStockItem(null);
                setActiveTab('inventory_list');
              }}
              onItemUpdated={(bannerMessage) => {
                setEditingStockItem(null);
                setStockEditBanner(bannerMessage);
                setActiveTab('inventory_list');
                setTimeout(() => setStockEditBanner(''), 5000);
              }}
            />
          )}



          {(['procurement', 'lpos', 'vendors'] as const).includes(activeTab as any) && (
            <Suspense fallback={<div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-8 text-center text-xs text-muted-foreground">Loading procurement hub...</div>}>
              <AdminProcurementSection
                activeTab={activeTab as 'procurement' | 'lpos' | 'vendors'}
                onSetActiveTab={(tab) => setActiveTab(tab)}
                inventory={inventory}
                lowStockItemsCount={lowStockItems.length}
                vendors={vendors}
                vendorQuotes={vendorQuotes}
                lpos={lpos}
                currency={currency}
                clinicSettings={clinicSettings}
                currentStaffName={currentUser?.name}
                onAddVendor={onAddVendor}
                onUpdateVendor={onUpdateVendor}
                onUpdateVendorQuote={onUpdateVendorQuote}
                onRemoveVendorQuote={onRemoveVendorQuote}
                onCreateLPOs={onCreateLPOs}
                onUpdateLPOStatus={onUpdateLPOStatus}
                onVendorCatalogOpenChange={setIsVendorCatalogOpen}
                initialScope={procurementScopeState.scope}
                scopeTrigger={procurementScopeState.trigger}
              />
            </Suspense>
          )}
        </div>
      )}

      {/* TAB: CLINICAL & EPIDEMIOLOGICAL REPORTS (FULL PAGE) */}
      {!isStockMode && activeTab === 'clinical_reports' && (
        <Suspense fallback={<div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-8 text-center text-xs text-muted-foreground">Loading clinical reports...</div>}>
          <ClinicalReportsView
            onBack={() => setActiveTab('dashboard')}
            patients={patients}
            consultations={consultations}
            labTests={labTests}
            invoices={invoices}
            prescriptions={prescriptions}
            vitals={vitals}
            clinicSettings={clinicSettings}
            currency={currency}
          />
        </Suspense>
      )}

      {/* TAB: CONSOLIDATED REPORTS (P&L STATEMENT) */}
      {!isStockMode && activeTab === 'reports' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] p-5 space-y-5">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#d9dcee] dark:border-[#2c3262] pb-4">
              <div>
                <h3 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-base flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#7c5cf0]" />
                  Consolidated Financial &amp; Operational P&amp;L Statement
                </h3>
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
                  Comprehensive audit of income streams, clinical expenses, salaries, and operational net profit
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <select
                  value={reportPeriod}
                  onChange={(e) => setReportPeriod(e.target.value as any)}
                  className="text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-3 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono font-bold focus:outline-[#7c5cf0]"
                >
                  <option value="this_month">This Month</option>
                  <option value="last_month">Last Month</option>
                  <option value="ytd">Year to Date (YTD)</option>
                  <option value="all">All-Time Cumulative</option>
                </select>

                <button
                  type="button"
                  onClick={() => setIsPrintReportOpen(true)}
                  className="px-3.5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs rounded-[10px] flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  Print Statement
                </button>
              </div>
            </div>

            {/* P&L Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] space-y-1">
                <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
                  Gross Revenue Income
                </span>
                <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                  {currency} {repTotalIncome.toLocaleString()}
                </p>
                <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                  Total payments collected from consultations, lab, &amp; pharmacy
                </p>
              </div>

              <div className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] space-y-1">
                <span className="text-[11px] font-mono font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider block">
                  Total Operating Expenses
                </span>
                <p className="text-2xl font-extrabold text-rose-700 dark:text-rose-400 font-mono tabular-nums">
                  {currency} {repTotalExpense.toLocaleString()}
                </p>
                <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                  Combined payroll, utilities, rent, &amp; procurement expenditure
                </p>
              </div>

              <div className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] space-y-1">
                <span className={`text-[11px] font-mono font-bold uppercase tracking-wider block ${repNetSurplus >= 0 ? 'text-[#5b3fd0] dark:text-[#c4b5fd]' : 'text-amber-700 dark:text-amber-400'}`}>
                  Net Clinical Surplus / Profit
                </span>
                <p className={`text-2xl font-extrabold font-mono tabular-nums ${repNetSurplus >= 0 ? 'text-[#5b3fd0] dark:text-[#c4b5fd]' : 'text-amber-700 dark:text-amber-400'}`}>
                  {currency} {repNetSurplus.toLocaleString()}
                </p>
                <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                  {repNetSurplus >= 0 ? 'Positive net clinical cash flow position' : 'Deficit position — expenditure exceeds revenues'}
                </p>
              </div>
            </div>

            {/* Income & Revenue Streams Breakdown */}
            <div className="space-y-3 pt-1">
              <h4 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-xs font-mono uppercase tracking-wider flex items-center justify-between">
                <span>Income Category Breakdown</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-mono tabular-nums text-xs">
                  {currency} {repTotalIncome.toLocaleString()}
                </span>
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs font-mono">
                {[
                  { label: 'Consultations', key: 'consultation', color: 'text-[#5b3fd0] dark:text-[#c4b5fd]', isClickable: true },
                  { label: 'Labs & Diagnostics', key: 'lab', color: 'text-purple-600 dark:text-purple-400' },
                  { label: 'Medicines & Pharmacy', key: 'pharmacy', color: 'text-amber-600 dark:text-amber-400' },
                  { label: 'Procedures & Surgeries', key: 'procedures', color: 'text-rose-600 dark:text-rose-400' },
                  { label: 'OPD Registration', key: 'registration', color: 'text-teal-600 dark:text-teal-400' },
                  { label: 'Other Revenue', key: 'other', color: 'text-indigo-600 dark:text-indigo-400' }
                ].map(item => {
                  const amt = filteredTransactions.filter(t => t.type === 'income' && t.category === item.key).reduce((sum, t) => sum + (t.amount || 0), 0);
                  const pct = repTotalIncome > 0 ? (amt / repTotalIncome) * 100 : 0;
                  
                  if (item.isClickable) {
                    return (
                      <button
                        type="button"
                        key={item.key}
                        onClick={() => setIsFinanceConsultationsModalOpen(true)}
                        className="text-left p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:bg-[#ede9fe]/60 dark:hover:bg-[#1b2141] border border-[#b9bfdc] dark:border-[#3a4180] hover:border-[#7c5cf0] rounded-[10px] space-y-1 transition-colors cursor-pointer group"
                        title="Click to view list of all consultations in this period"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[#5b3fd0] dark:text-[#c4b5fd] text-[10px] uppercase font-bold block truncate">{item.label}</span>
                          <span className="text-[9px] px-1 py-0.5 rounded bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] font-bold">↗ View</span>
                        </div>
                        <p className={`font-bold tabular-nums ${item.color}`}>{currency} {amt.toLocaleString()}</p>
                        <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] font-mono block">({pct.toFixed(1)}%)</span>
                      </button>
                    );
                  }

                  return (
                    <div key={item.key} className="p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] space-y-1">
                      <span className="text-[#4a5072] dark:text-[#b4bad6] text-[10px] uppercase block truncate">{item.label}</span>
                      <p className={`font-bold tabular-nums ${item.color}`}>{currency} {amt.toLocaleString()}</p>
                      <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] font-mono block">({pct.toFixed(1)}%)</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Detailed Expense Breakdown */}
            <div className="space-y-3 pt-1">
              <h4 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-xs font-mono uppercase tracking-wider flex items-center justify-between">
                <span>Operating Expense Categories Breakdown</span>
                <span className="text-rose-700 dark:text-rose-400 font-mono tabular-nums text-xs">
                  {currency} {repTotalExpense.toLocaleString()}
                </span>
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                <div className="p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] space-y-1">
                  <span className="text-[#4a5072] dark:text-[#b4bad6] text-[10px] uppercase">Staff Payroll &amp; Locums</span>
                  <p className="font-bold tabular-nums text-[#1a1d33] dark:text-[#e8eaf6]">{currency} {totalSalaryExpenses.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] space-y-1">
                  <span className="text-[#4a5072] dark:text-[#b4bad6] text-[10px] uppercase">Facility Rent &amp; Lease</span>
                  <p className="font-bold tabular-nums text-[#1a1d33] dark:text-[#e8eaf6]">{currency} {rentExpenses.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] space-y-1">
                  <span className="text-[#4a5072] dark:text-[#b4bad6] text-[10px] uppercase">Utilities &amp; Power</span>
                  <p className="font-bold tabular-nums text-[#1a1d33] dark:text-[#e8eaf6]">{currency} {utilityExpenses.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] space-y-1">
                  <span className="text-[#4a5072] dark:text-[#b4bad6] text-[10px] uppercase">Supplies &amp; Reagents</span>
                  <p className="font-bold tabular-nums text-[#1a1d33] dark:text-[#e8eaf6]">{currency} {supplyExpenses.toLocaleString()}</p>
                </div>
              </div>
            </div>

            {/* Financial Ledger Table */}
            <div className="space-y-3 pt-1">
              <h4 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-xs font-mono uppercase tracking-wider">Transaction Ledger Log</h4>
              <div className="overflow-x-auto border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px]">
                <table className="w-full text-left text-xs font-sans">
                  <thead className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] uppercase font-mono text-[10px]">
                    <tr>
                      <th className="p-3">Ref ID</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Description</th>
                      <th className="p-3 text-right">Amount ({currency})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d9dcee] dark:divide-[#2c3262]">
                    {filteredTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-[#4a5072] dark:text-[#b4bad6] italic">No transaction records match the selected period filter.</td>
                      </tr>
                    ) : (
                      filteredTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141]/60 transition-colors font-mono tabular-nums">
                          <td className="p-3 font-bold text-[#1a1d33] dark:text-[#e8eaf6]">{tx.id}</td>
                          <td className="p-3 text-[#4a5072] dark:text-[#b4bad6]">{tx.date}</td>
                          <td className="p-3 font-bold">
                            <span className={`px-2 py-0.5 rounded-[6px] text-[10px] capitalize ${tx.type === 'income' ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70' : 'bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70'}`}>
                              {tx.type}
                            </span>
                          </td>
                          <td className="p-3 capitalize text-[#4a5072] dark:text-[#b4bad6]">{tx.category}</td>
                          <td className="p-3 font-sans text-[#1a1d33] dark:text-[#e8eaf6]">{tx.description}</td>
                          <td className={`p-3 text-right font-bold ${tx.type === 'income' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                            {tx.type === 'income' ? '+' : '-'}{tx.amount.toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: STAFF MANAGEMENT AND PAYROLL */}
      {!isStockMode && activeTab === 'payroll' && (
        <StaffManagementPayroll
          staffMembers={staffMembers}
          transactions={transactions}
          currency={currency}
          clinicSettings={clinicSettings}
          activeSubTab={staffActiveSubTab}
          onSubTabChange={setStaffActiveSubTab}
          isAddStaffOpen={isStaffAddModalOpen}
          setIsAddStaffOpen={setIsStaffAddModalOpen}
          isProcessSalariesOpen={isStaffProcessModalOpen}
          setIsProcessSalariesOpen={setIsStaffProcessModalOpen}
          hideHeaderCard={true}
          onAddStaffMember={onAddStaffMember}
          onUpdateStaffMember={onUpdateStaffMember}
          onAddTransaction={onAddTransaction}
        />
      )}

      {/* TAB: CLINIC SETTINGS VIEW */}
      {!isStockMode && activeTab === 'settings' && clinicSettings && (
        <Suspense fallback={<div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] p-8 text-center text-xs text-[#4a5072] dark:text-[#b4bad6]">Loading clinic setup...</div>}>
          <ClinicSettingsView
            settings={clinicSettings}
            onSaveSettings={(newSettings) => {
              if (onUpdateSettings) onUpdateSettings(newSettings);
            }}
            staffUsers={staffUsers}
            onAddStaffUser={(newUser) => {
              if (onAddStaffUser) onAddStaffUser(newUser);
            }}
            onUpdateStaffUser={onUpdateStaffUser}
            onToggleStaffStatus={(userId) => {
              if (onToggleStaffStatus) onToggleStaffStatus(userId);
            }}
            onResetStaffPassword={onResetStaffPassword}
            symptomsList={symptomsList}
            onUpdateSymptomsList={onUpdateSymptomsList}
            diagnosesList={diagnosesList}
            onUpdateDiagnosesList={onUpdateDiagnosesList}
            patientIdPrefix={patientIdPrefix}
            onUpdatePrefix={onUpdatePrefix}
            inventory={inventory}
            onUpdateInventoryItem={onUpdateInventoryItem}
            onAddNewItem={(item) => onAddNewItem(item)}
            onBulkAddItems={onBulkAddItems}
            currency={currency}
            insuranceProviders={insuranceProviders}
            onUpdateInsuranceProviders={onUpdateInsuranceProviders}
            paymentMethods={paymentMethods}
            onUpdatePaymentMethods={onUpdatePaymentMethods}
            activeSubTab={clinicSettingsSubTab}
            onSubTabChange={setClinicSettingsSubTab}
            onResetClinic={onResetClinic}
          />
        </Suspense>
      )}

      {/* PRINT REPORT MODAL */}
      {isPrintReportOpen && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-2xl w-full p-4 sm:p-5 space-y-3 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div>
                <h3 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-base">Printable Consolidated Financial Statement</h3>
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-mono">Period: {reportPeriod === 'this_month' ? 'This Month' : reportPeriod === 'last_month' ? 'Last Month' : reportPeriod === 'ytd' ? 'Year-to-Date' : 'All-Time'}</p>
              </div>
              <button type="button" onClick={() => setIsPrintReportOpen(false)} className="p-1.5 rounded-[8px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] space-y-3 font-mono text-xs text-[#1a1d33] dark:text-[#e8eaf6] tabular-nums">
              <div className="flex justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                <span className="font-bold text-[#4a5072] dark:text-[#b4bad6]">Clinic Facility:</span>
                <span>{clinicSettings?.clinicName || 'MediCore OPD Clinic'}</span>
              </div>
              <div className="flex justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                <span className="font-bold text-[#4a5072] dark:text-[#b4bad6]">Gross Revenue Collected:</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">{currency} {repTotalIncome.toLocaleString()}</span>
              </div>

              {/* Income Streams sub-breakdown */}
              <div className="space-y-1.5 py-1 text-[11px] border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                <span className="font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase tracking-wider text-[10px] block">Revenue Breakdown by Stream:</span>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  {[
                    { label: 'Consultations', key: 'consultation' },
                    { label: 'Labs & Diagnostics', key: 'lab' },
                    { label: 'Medicines & Pharmacy', key: 'pharmacy' },
                    { label: 'Procedures & Surgeries', key: 'procedures' },
                    { label: 'OPD Registration & Vitals', key: 'registration' },
                    { label: 'Other Revenue', key: 'other' }
                  ].map(item => {
                    const amt = filteredTransactions.filter(t => t.type === 'income' && t.category === item.key).reduce((sum, t) => sum + (t.amount || 0), 0);
                    return (
                      <div key={item.key} className="flex justify-between text-[#4a5072] dark:text-[#b4bad6]">
                        <span>• {item.label}:</span>
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">{currency} {amt.toLocaleString()}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2">
                <span className="font-bold text-[#4a5072] dark:text-[#b4bad6]">Total Salaries &amp; Overhead Expenses:</span>
                <span className="text-rose-700 dark:text-rose-400 font-bold">{currency} {repTotalExpense.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-2 text-sm">
                <span className="font-bold text-[#1a1d33] dark:text-white">Net Surplus / (Deficit):</span>
                <span className={`font-bold ${repNetSurplus >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                  {currency} {repNetSurplus.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsPrintReportOpen(false)}
                className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  window.print();
                  setIsPrintReportOpen(false);
                }}
                className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors"
              >
                <Printer className="w-4 h-4" />
                Print Document
              </button>
            </div>
          </div>
        </div>
      )}

      {!isStockMode && selectedPatientForAdminView && (
        <AdminPatientProfileModal
          patient={selectedPatientForAdminView}
          vitals={vitals}
          consultations={consultations}
          labTests={labTests}
          prescriptions={prescriptions}
          invoices={invoices}
          currency={currency}
          onClose={() => setSelectedPatientForAdminView(null)}
        />
      )}

      <StockShortageModal
        isOpen={isStockShortageModalOpen}
        lowStockItems={lowStockItems}
        onClose={() => setIsStockShortageModalOpen(false)}
        onNavigateTab={(tab) => setActiveTab(tab)}
      />

      {!isStockMode && (
        <DataAuditModal
          isOpen={isAuditModalOpen}
          patients={patients}
          invoices={invoices}
          transfers={transfers}
          currency={currency}
          onClose={() => setIsAuditModalOpen(false)}
        />
      )}

      {!isStockMode && (
        <DatabaseBackupModal
          isOpen={isBackupModalOpen}
          clinicSettings={clinicSettings}
          patients={patients}
          vitals={vitals}
          consultations={consultations}
          labTests={labTests}
          prescriptions={prescriptions}
          inventory={inventory}
          transfers={transfers}
          invoices={invoices}
          transactions={transactions}
          staffMembers={staffMembers}
          recurringExpenses={recurringExpenses}
          vendors={vendors}
          vendorQuotes={vendorQuotes}
          lpos={lpos}
          onRecordBackup={onRecordBackup}
          onClose={() => setIsBackupModalOpen(false)}
        />
      )}

      <AddStockIntakeModal
        isOpen={isAddStockModalOpen}
        initialItem={addStockModalInitialItem}
        inventory={inventory}
        activeInsuranceProviders={activeInsuranceProviders}
        currency={currency}
        onUpdateInventoryItem={onUpdateInventoryItem}
        onUpdateStockQuantity={onUpdateStockQuantity}
        onAddTransaction={onAddTransaction}
        onClose={() => setIsAddStockModalOpen(false)}
      />

      {/* Finance Consultations in Selected Period Modal */}
      {!isStockMode && (
        <FinanceConsultationsModal
          isOpen={isFinanceConsultationsModalOpen}
          onClose={() => setIsFinanceConsultationsModalOpen(false)}
          consultations={consultations}
          patients={patients}
          invoices={invoices}
          transactions={transactions}
          selectedPeriod={reportPeriod}
          onChangePeriod={(p) => setReportPeriod(p)}
          currency={currency}
          clinicName={clinicSettings?.clinicName || 'MediCore OPD Clinic'}
        />
      )}
    </div>
  );
}
