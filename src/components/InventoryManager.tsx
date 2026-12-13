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
  PaymentMethodConfig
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
  onToggleStaffStatus?: (userId: string) => void;
  onResetStaffPassword?: (userId: string, newPassword: string) => void;
  insuranceProviders?: InsuranceProvider[];
  onUpdateInsuranceProviders?: (providers: InsuranceProvider[]) => void;
  paymentMethods?: PaymentMethodConfig[];
  onUpdatePaymentMethods?: (methods: PaymentMethodConfig[]) => void;
  onResetClinic?: () => void;
  onRecordBackup?: () => Promise<void> | void;
  initialSearchQuery?: string;
  activeTabProp?: 'dashboard' | 'patients' | 'inventory_list' | 'transfers' | 'procurement' | 'lpos' | 'vendors' | 'stocktake' | 'reports' | 'clinical_reports' | 'payroll' | 'expenses' | 'add_item' | 'settings';
  onActiveTabChange?: (tab: string) => void;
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
  onToggleStaffStatus,
  onResetStaffPassword,
  insuranceProviders = [],
  onUpdateInsuranceProviders,
  paymentMethods,
  onUpdatePaymentMethods,
  onResetClinic,
  onRecordBackup,
  initialSearchQuery,
  activeTabProp,
  onActiveTabChange
}: InventoryManagerProps) {
type AdminTabKey = 'dashboard' | 'patients' | 'inventory_list' | 'transfers' | 'procurement' | 'lpos' | 'vendors' | 'stocktake' | 'reports' | 'clinical_reports' | 'payroll' | 'expenses' | 'add_item' | 'settings';

  const [internalActiveTab, setInternalActiveTab] = useState<AdminTabKey>(activeTabProp || 'dashboard');
  const activeTab: AdminTabKey = activeTabProp ?? internalActiveTab;

  const setActiveTab = (nextTab: AdminTabKey) => {
    setInternalActiveTab(nextTab);
    onActiveTabChange?.(nextTab);
  };
  const [clinicSettingsSubTab, setClinicSettingsSubTab] = useState<ClinicSettingsTab>('general');
  const [stockFilterMode, setStockFilterMode] = useState<'all' | 'low_stock' | 'near_expiry'>('all');
  const [procurementScopeState, setProcurementScopeState] = useState<{ scope: 'low_stock' | 'all'; trigger: number }>({
    scope: 'all',
    trigger: 0,
  });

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
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3.5 animate-fadeIn">
          {/* Top Row: Back Navigation, Page Title, and Contextual Meta */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('dashboard');
                }}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl border border-slate-300 dark:border-slate-700 transition-all cursor-pointer flex items-center gap-2 text-xs font-bold shrink-0 shadow-2xs group"
                title="Return to Main Admin Dashboard Hub"
              >
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                <span>← Back to Dashboard</span>
              </button>

              <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />

              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-sans tracking-tight">
                    {activeTab === 'inventory_list' && '📦 Stock Management'}
                    {['procurement', 'lpos', 'vendors'].includes(activeTab) && '🛒 Procurement Hub'}
                    {activeTab === 'transfers' && '🔄 Stock Transfers & Location Sync'}
                    {activeTab === 'add_item' && '➕ Register Stock'}
                    {activeTab === 'stocktake' && '📋 Physical Stocktake & Audit'}
                    {activeTab === 'settings' && '⚙️ Clinic Setup'}
                    {activeTab === 'reports' && '📊 Finance'}
                    {activeTab === 'clinical_reports' && '📑 Clinical & Epidemiological Reports'}
                    {activeTab === 'expenses' && '📅 Overhead Bills & Recurring Expenses'}
                    {activeTab === 'payroll' && '👥 Staff Management and Payroll'}
                    {activeTab === 'patients' && '👥 All Patients'}
                  </h1>
                </div>
                {activeTab !== 'inventory_list' && activeTab !== 'reports' && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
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
              <span className="text-[11px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                {inventory.length} Stock Items
              </span>
            </div>
          </div>

          {/* Row 2: Dedicated Sub-Navigation Toolbar (Prevents any overlap/collision with titles) */}
          {['inventory_list', 'transfers', 'procurement', 'lpos', 'vendors', 'add_item', 'stocktake'].includes(activeTab) && (
            <div className="flex items-center gap-1.5 border-t border-slate-100 dark:border-slate-800 pt-3 overflow-x-auto scrollbar-none flex-wrap sm:flex-nowrap">
              <button
                type="button"
                onClick={() => setActiveTab('inventory_list')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'inventory_list'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>Manage Stock</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('transfers')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'transfers'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Stock Transfer</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('procurement')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  ['procurement', 'lpos', 'vendors'].includes(activeTab)
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700'
                }`}
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Procurement</span>
              </button>

              <button
                type="button"
                onClick={() => { setEditingStockItem(null); setAddStockSubMode('single'); setActiveTab('add_item'); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'add_item'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Register Stock</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('stocktake')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'stocktake'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700'
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Stock Taking</span>
              </button>
            </div>
          )}

              {activeTab === 'settings' && (
                <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 gap-1 overflow-x-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => setClinicSettingsSubTab('general')}
                    className={`px-3.5 py-1.5 rounded-lg font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                      clinicSettingsSubTab === 'general'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Branding & Info</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setClinicSettingsSubTab('prices')}
                    className={`px-3.5 py-1.5 rounded-lg font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                      clinicSettingsSubTab === 'prices'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <Tag className="w-4 h-4" />
                    <span>Price Catalogues</span>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setClinicSettingsSubTab('catalogues')}
                    className={`px-3.5 py-1.5 rounded-lg font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                      clinicSettingsSubTab === 'catalogues'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>Definitions</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setClinicSettingsSubTab('insurance')}
                    className={`px-3.5 py-1.5 rounded-lg font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                      clinicSettingsSubTab === 'insurance'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Insurance Providers</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setClinicSettingsSubTab('users')}
                    className={`px-3.5 py-1.5 rounded-lg font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                      clinicSettingsSubTab === 'users'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Users</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setClinicSettingsSubTab('payments')}
                    className={`px-3.5 py-1.5 rounded-lg font-sans text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                      clinicSettingsSubTab === 'payments'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Payment Methods</span>
                  </button>
                </div>
              )}

              {activeTab === 'payroll' && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {/* Button 1: Staff List */}
                  <button
                    type="button"
                    onClick={() => setStaffActiveSubTab('list')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      staffActiveSubTab === 'list'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Staff List</span>
                  </button>

                  {/* Button 2: Add Staff Member */}
                  <button
                    type="button"
                    onClick={() => setIsStaffAddModalOpen(true)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-2xs"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add Staff Member</span>
                  </button>

                  {/* Button 3: Process Salaries */}
                  <button
                    type="button"
                    onClick={() => {
                      setStaffActiveSubTab('process');
                      setIsStaffProcessModalOpen(true);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      staffActiveSubTab === 'process'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-purple-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>Process Salaries</span>
                  </button>

                  {/* Button 4: Disbursement History */}
                  <button
                    type="button"
                    onClick={() => setStaffActiveSubTab('history')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      staffActiveSubTab === 'history'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-700'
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
          currency={currency}
          auditRefreshKey={isAuditModalOpen}
          onNavigateTab={(tab) => {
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
            setProcurementScopeState((prev) => ({ scope: 'low_stock', trigger: prev.trigger + 1 }));
            setActiveTab('procurement');
          }}
          onReviewExpiryList={() => {
            setStockFilterMode('near_expiry');
            setStockListSearch('');
            setStockListPage(1);
            setActiveTab('inventory_list');
          }}
          onOpenAuditModal={() => setIsAuditModalOpen(true)}
          onOpenBackupModal={() => setIsBackupModalOpen(true)}
        />
      )}

      {/* Main Content Container for non-dashboard tabs */}
      {activeTab !== 'dashboard' && (
        <div className="w-full space-y-4">

          {activeTab === 'patients' && (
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
            const nearExpiryIdSet = new Set(getNearExpiryItems(inventory, 90).map(e => e.item.id));
            const lowStockIdSet = new Set(lowStockItems.map(i => i.id));
            const baseItems = inventory.filter(item => {
              if (stockFilterMode === 'near_expiry' && !nearExpiryIdSet.has(item.id)) return false;
              if (stockFilterMode === 'low_stock' && !lowStockIdSet.has(item.id)) return false;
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

            // Metrics for Bulk Store Room
            const totalBulkValuation = inventory.reduce((sum, item) => sum + (item.bulkStock * item.costPrice), 0);
            const lowBulkCount = inventory.filter(item => item.bulkStock <= (item.minThreshold * 3)).length;

            return (
              <div className="space-y-4">
                {/* LOCATION SELECTOR & METRICS HEADER BANNER */}
                <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-4 shadow-2xs space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <Package className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        Storage Location & Inventory Management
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
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                        title="Bulk import medicines and stock via CSV"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>Bulk CSV Importer</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenAddStock()}
                        className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                        title="Add direct intake or non-LPO purchase stock"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Stock</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('stocktake')}
                        className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/80 text-blue-700 dark:text-blue-300 font-bold text-xs rounded-xl border border-blue-200 dark:border-blue-800 transition-all cursor-pointer flex items-center gap-1.5"
                        title="Conduct physical counts and generate audit reports"
                      >
                        <ClipboardCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <span>Stock Taking</span>
                      </button>
                    </div>
                  </div>

                  {stockEditBanner && (
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-2 font-semibold">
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

                  {/* BULK STORE ROOM LOCATION CARD */}
                  <div className="p-4 rounded-xl border bg-blue-600 text-white border-blue-600 ring-2 ring-blue-500 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-lg bg-blue-500/80 text-white shrink-0">
                        <Package className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider">
                          <span>📦 Bulk Store Room</span>
                          {lowBulkCount > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full font-mono bg-rose-500 text-white">
                              {lowBulkCount} Items Reorder Alert
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-blue-100 font-sans mt-0.5">
                          Primary intake warehouse and storage repository
                        </p>
                      </div>
                    </div>

                    <div className="flex items-baseline gap-5 font-mono sm:text-right">
                      <div>
                        <span className="text-[11px] text-blue-100 block font-sans">Total Stock</span>
                        <span className="text-xl font-extrabold">
                          {inventory.reduce((sum, item) => sum + item.bulkStock, 0).toLocaleString()} <span className="text-xs font-sans font-normal opacity-80">Units</span>
                        </span>
                      </div>
                      <div className="border-l border-blue-400/50 pl-5">
                        <span className="text-[11px] text-blue-100 block font-sans">Total Cost Valuation</span>
                        <span className="text-xl font-extrabold">
                          {currency} {totalBulkValuation.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* STOCK LIST TABLE CONTAINER */}
                <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-xs overflow-hidden p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-slate-700">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-gray-800 dark:text-slate-100 font-semibold text-sm flex items-center gap-2">
                        <Package className="w-4 h-4 text-blue-600" />
                        <span>Bulk Store Room Inventory Ledger</span>
                      </span>
                      <div className="flex items-center gap-1">
                        {([
                          { key: 'all', label: 'All' },
                          { key: 'low_stock', label: `Low (${lowStockItems.length})` },
                          { key: 'near_expiry', label: `Near Expiry (${nearExpiryIdSet.size})` },
                        ] as const).map((mode) => (
                          <button
                            key={mode.key}
                            type="button"
                            onClick={() => {
                              setStockFilterMode(mode.key);
                              setStockListPage(1);
                            }}
                            className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                              stockFilterMode === mode.key
                                ? 'bg-[#6F2DBD] text-white'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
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
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-gray-800 dark:text-slate-200 focus:outline-emerald-600 font-medium"
                      />
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-gray-400 dark:text-slate-500" />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-100 dark:divide-slate-700 text-xs text-left">
                      <thead className="bg-gray-50 dark:bg-slate-900/50 text-[10px] uppercase font-mono font-bold text-gray-500 dark:text-slate-400">
                        <tr>
                          <th className="px-3.5 py-3">Code</th>
                          <th className="px-3.5 py-3">Item Name</th>
                          <th className="px-3.5 py-3">Category & Form</th>
                          <th className="px-3.5 py-3">Batch & Expiry</th>
                          <th className="px-3.5 py-3 text-center bg-blue-50/20 dark:bg-blue-950/30">
                            <span className="flex items-center justify-center gap-1 text-blue-800 dark:text-blue-300">
                              <MapPin className="w-3 h-3 text-blue-500" /> Bulk Stock
                            </span>
                          </th>
                          <th className="px-3.5 py-3 text-center">Prescribable</th>
                          <th className="px-3.5 py-3 text-right">Pricing (Cost / Sell)</th>
                          <th className="px-3.5 py-3 text-right">Insurance Tariffs</th>
                          <th className="px-3.5 py-3 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-slate-700 text-gray-700 dark:text-slate-300">
                        {currentItems.map((item) => {
                          const isLowBulk = item.bulkStock <= (item.minThreshold * 3);
                          const isPrescribable = item.prescribable !== false;

                          return (
                            <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                              <td className="px-3.5 py-3 font-mono font-bold text-gray-500 dark:text-slate-400 whitespace-nowrap">
                                {item.code}
                              </td>

                              <td className="px-3.5 py-3 min-w-[180px]">
                                <div className="font-semibold text-gray-900 dark:text-slate-100">{item.name}</div>
                                {item.genericName && (
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 italic font-mono mt-0.5">
                                    Generic: {item.genericName}
                                  </div>
                                )}
                              </td>

                              <td className="px-3.5 py-3 whitespace-nowrap">
                                <div className="space-y-1">
                                  <span className="font-semibold text-slate-800 dark:text-slate-200 block text-xs">
                                    {item.category}
                                  </span>
                                  <div className="flex items-center gap-1 text-[10px] font-mono">
                                    {item.dosageForm && (
                                      <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                        {item.dosageForm}
                                      </span>
                                    )}
                                    {item.dispensingUnit && (
                                      <span className="px-1.5 py-0.2 rounded bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold">
                                        {item.dispensingUnit}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>

                              <td className="px-3.5 py-3 whitespace-nowrap font-mono text-[11px]">
                                <div className="space-y-1">
                                  <div className="text-slate-600 dark:text-slate-300 text-[11px]">
                                    {item.batchNumber ? `Lot: ${item.batchNumber}` : <span className="text-slate-400 italic">No Lot</span>}
                                  </div>
                                  {item.expiryDate ? (
                                    <span className={`inline-block px-1.5 py-0.2 rounded font-bold text-[10px] ${
                                      new Date(item.expiryDate) < new Date() 
                                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' 
                                        : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                    }`}>
                                      Exp: {item.expiryDate}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400 text-[10px]">--</span>
                                  )}
                                </div>
                              </td>

                              <td className={`px-3.5 py-3 text-center font-mono font-bold bg-blue-50/10 dark:bg-blue-950/20 whitespace-nowrap ${isLowBulk ? 'text-rose-600 dark:text-rose-400' : 'text-gray-800 dark:text-slate-200'}`}>
                                <div>{item.bulkStock} {item.dispensingUnit || item.unit}</div>
                                {isLowBulk && <span className="block text-[8px] font-bold text-rose-500 dark:text-rose-400 font-sans uppercase">REORDER BULK</span>}
                              </td>

                              <td className="px-3.5 py-3 text-center whitespace-nowrap">
                                {isPrescribable ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold text-[10px]">
                                    Prescribable
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-bold text-[10px]">
                                    Non-Prescribable
                                  </span>
                                )}
                              </td>

                              <td className="px-3.5 py-3 text-right font-mono whitespace-nowrap">
                                <div className="text-gray-500 dark:text-slate-400 text-[11px]">Cost: {currency} {item.costPrice}</div>
                                <div className="font-bold text-gray-900 dark:text-slate-100 text-xs">Sell: {currency} {item.unitPrice}</div>
                              </td>

                              <td className="px-3.5 py-3 text-right">
                                {activeInsuranceProviders.length === 0 ? (
                                  <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">Cash Only</span>
                                ) : (
                                  <div className="flex flex-wrap items-center justify-end gap-1 max-w-[200px] ml-auto">
                                    {activeInsuranceProviders.map(provider => {
                                      const res = resolveItemTariffPrice(item.unitPrice, item.code, provider, item.insuranceTariffs);
                                      const hasCustom = item.insuranceTariffs && item.insuranceTariffs[provider.id] !== undefined;
                                      return (
                                        <div
                                          key={provider.id}
                                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-[10px]"
                                          title={`${provider.name} (${provider.code}): ${res.adjustmentNote}`}
                                        >
                                          <span className="font-bold text-purple-700 dark:text-purple-300">
                                            {provider.code}:
                                          </span>
                                          <span className={`font-mono font-bold ${hasCustom ? 'text-purple-800 dark:text-purple-200' : 'text-slate-700 dark:text-slate-300'}`}>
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
                                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-bold text-[11px] rounded-lg border border-slate-200 dark:border-slate-600 transition-all cursor-pointer inline-flex items-center gap-1"
                                      title="Edit item details, pricing, stock, or scheme tariffs"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      <span>Edit</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleOpenAddStock(item)}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1"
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
                            <td colSpan={9} className="text-center py-8 text-gray-400 dark:text-slate-500">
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
              onUpdateStockQuantity={onUpdateStockQuantity}
              onUpdateInventoryItem={onUpdateInventoryItem}
            />
          )}

          {activeTab === 'transfers' && (
            <div className="space-y-4">
              
              {/* Active/Pending transfers list */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-xs overflow-hidden">
                <div className="p-4 bg-amber-50/50 dark:bg-amber-950/40 border-b border-amber-100/50 dark:border-slate-700 flex justify-between items-center">
                  <span className="text-amber-900 dark:text-amber-200 font-semibold text-sm flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-amber-500" />
                    Pending Stock Transfer Authorizations
                  </span>
                  <span className="text-xs font-mono bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 font-bold px-2 py-0.5 rounded border border-amber-100 dark:border-amber-800">
                    {pendingTransfers.length} Pending Approval
                  </span>
                </div>

                {pendingTransfers.length === 0 ? (
                  <div className="p-12 text-center text-gray-400 dark:text-slate-400">
                    <CheckCircle className="w-12 h-12 mx-auto stroke-1 text-gray-300 dark:text-slate-600 mb-3 animate-pulse" />
                    <p className="text-sm">No transfer requests waiting authorization.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100 dark:divide-slate-700">
                    {pendingTransfers.map((t) => {
                      const item = inventory.find(i => i.id === t.itemId);
                      const isViable = item ? item.bulkStock >= t.qty : false;
                      return (
                        <div key={t.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold text-sm text-gray-900 dark:text-slate-100">{t.itemName}</h4>
                              <span className="text-[10px] bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 px-2 py-0.2 rounded font-mono font-bold">
                                {t.id}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-2 text-xs font-mono text-gray-500 dark:text-slate-400 mt-1">
                              <span className="bg-slate-100 dark:bg-slate-700/60 px-1.5 py-0.2 rounded flex items-center gap-1 text-gray-700 dark:text-slate-200">
                                Bulk Room Stock: <strong>{item?.bulkStock || 0}</strong>
                              </span>
                              <span className="bg-slate-100 dark:bg-slate-700/60 px-1.5 py-0.2 rounded flex items-center gap-1 text-gray-700 dark:text-slate-200">
                                Dispensary Stock: <strong>{item?.dispensaryStock || 0}</strong>
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">Requested by: {t.transferredBy} • Time: {t.transferredAt.slice(11, 16)} (Today)</p>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-xs font-mono font-bold bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5">
                              Transfer: {t.qty} units
                              <ArrowRight className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                              Dispensary
                            </span>
                            
                            <div className="flex gap-2">
                              <button
                                onClick={() => isViable ? onApproveTransfer(t.id) : alert("Cannot approve. Insufficient Bulk Room stock!")}
                                className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                                  isViable 
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm' 
                                    : 'bg-slate-200 dark:bg-slate-700 text-gray-400 dark:text-slate-400 cursor-not-allowed'
                                }`}
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => onCancelTransfer(t.id)}
                                className="px-3 py-1.5 text-xs font-bold rounded-lg border border-gray-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer text-gray-600 dark:text-slate-300"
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
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-xs overflow-hidden">
                <div className="p-4 bg-gray-50 dark:bg-slate-900/50 border-b border-gray-100 dark:border-slate-700">
                  <span className="text-xs font-mono font-bold text-gray-700 dark:text-slate-300 uppercase">Stock Transfer Ledger History Logs</span>
                </div>
                <div className="divide-y divide-gray-100 dark:divide-slate-700 max-h-[250px] overflow-y-auto">
                  {completedTransfers.slice().reverse().map((t) => (
                    <div key={t.id} className="p-3 text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-slate-100">{t.itemName}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 font-medium font-sans">Transferred {t.qty} units from Bulk Room to Dispensary Room by {t.transferredBy}</p>
                      </div>
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-50 dark:bg-emerald-950/80 px-2 py-0.5 rounded font-mono">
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
      {activeTab === 'clinical_reports' && (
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
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-xs p-6 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-100 dark:border-slate-700 pb-4">
              <div>
                <h3 className="font-bold text-gray-900 dark:text-slate-100 text-lg flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  Consolidated Financial & Operational P&L Statement
                </h3>
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  Comprehensive audit of income streams, clinical expenses, salaries, and operational net profit
                </p>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={reportPeriod}
                  onChange={(e) => setReportPeriod(e.target.value as any)}
                  className="text-xs border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold focus:outline-indigo-500"
                >
                  <option value="this_month">This Month</option>
                  <option value="last_month">Last Month</option>
                  <option value="ytd">Year to Date (YTD)</option>
                  <option value="all">All-Time Cumulative</option>
                </select>

                <button
                  type="button"
                  onClick={() => setIsPrintReportOpen(true)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-2xs flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Statement
                </button>
              </div>
            </div>

            {/* P&L Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900 rounded-2xl space-y-1">
                <span className="text-[10px] font-mono font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider block">Gross Revenue Income</span>
                <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono">{currency} {repTotalIncome.toLocaleString()}</p>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-300">Total payments collected from consultations, lab, & pharmacy</p>
              </div>

              <div className="p-4 bg-rose-50/50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900 rounded-2xl space-y-1">
                <span className="text-[10px] font-mono font-bold text-rose-800 dark:text-rose-300 uppercase tracking-wider block">Total Operating Expenses</span>
                <p className="text-2xl font-black text-rose-700 dark:text-rose-400 font-mono">{currency} {repTotalExpense.toLocaleString()}</p>
                <p className="text-[11px] text-rose-600 dark:text-rose-300">Combined payroll, utilities, rent, & procurement expenditure</p>
              </div>

              <div className={`p-4 rounded-2xl border space-y-1 ${repNetSurplus >= 0 ? 'bg-indigo-50/50 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-900' : 'bg-amber-50/50 dark:bg-amber-950/40 border-amber-100 dark:border-amber-900'}`}>
                <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${repNetSurplus >= 0 ? 'text-indigo-800 dark:text-indigo-300' : 'text-amber-800 dark:text-amber-300'}`}>
                  Net Clinical Surplus / Profit
                </span>
                <p className={`text-2xl font-black font-mono ${repNetSurplus >= 0 ? 'text-indigo-700 dark:text-indigo-400' : 'text-amber-700 dark:text-amber-400'}`}>
                  {currency} {repNetSurplus.toLocaleString()}
                </p>
                <p className={`text-[11px] ${repNetSurplus >= 0 ? 'text-indigo-600 dark:text-indigo-300' : 'text-amber-600 dark:text-amber-300'}`}>
                  {repNetSurplus >= 0 ? 'Positive net clinical cash flow position' : 'Deficit position — expenditure exceeds revenues'}
                </p>
              </div>
            </div>

            {/* Income & Revenue Streams Breakdown */}
            <div className="space-y-3 pt-2">
              <h4 className="font-bold text-gray-900 dark:text-slate-100 text-sm font-mono uppercase tracking-wider flex items-center justify-between">
                <span>Income Category Breakdown</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-mono text-xs">{currency} {repTotalIncome.toLocaleString()}</span>
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs font-mono">
                {[
                  { 
                    label: 'Consultations', 
                    key: 'consultation', 
                    color: 'text-blue-600 dark:text-blue-400', 
                    border: 'border-blue-200 dark:border-blue-800 hover:border-blue-400 dark:hover:border-blue-600', 
                    bg: 'bg-blue-50/50 dark:bg-blue-950/30 hover:bg-blue-100/60 dark:hover:bg-blue-900/40',
                    isClickable: true
                  },
                  { label: 'Labs & Diagnostics', key: 'lab', color: 'text-purple-600 dark:text-purple-400', border: 'border-purple-200 dark:border-purple-800', bg: 'bg-purple-50/50 dark:bg-purple-950/30' },
                  { label: 'Medicines & Pharmacy', key: 'pharmacy', color: 'text-amber-600 dark:text-amber-400', border: 'border-amber-200 dark:border-amber-800', bg: 'bg-amber-50/50 dark:bg-amber-950/30' },
                  { label: 'Procedures & Surgeries', key: 'procedures', color: 'text-rose-600 dark:text-rose-400', border: 'border-rose-200 dark:border-rose-800', bg: 'bg-rose-50/50 dark:bg-rose-950/30' },
                  { label: 'OPD Registration', key: 'registration', color: 'text-teal-600 dark:text-teal-400', border: 'border-teal-200 dark:border-teal-800', bg: 'bg-teal-50/50 dark:bg-teal-950/30' },
                  { label: 'Other Revenue', key: 'other', color: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-200 dark:border-indigo-800', bg: 'bg-indigo-50/50 dark:bg-indigo-950/30' }
                ].map(item => {
                  const amt = filteredTransactions.filter(t => t.type === 'income' && t.category === item.key).reduce((sum, t) => sum + (t.amount || 0), 0);
                  const pct = repTotalIncome > 0 ? (amt / repTotalIncome) * 100 : 0;
                  
                  if (item.isClickable) {
                    return (
                      <button
                        type="button"
                        key={item.key}
                        onClick={() => setIsFinanceConsultationsModalOpen(true)}
                        className={`text-left p-3 ${item.bg} border ${item.border} rounded-xl space-y-1 transition-all cursor-pointer group shadow-2xs focus:outline-blue-500`}
                        title="Click to view list of all consultations in this period"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-blue-700 dark:text-blue-300 text-[10px] uppercase font-bold block truncate">{item.label}</span>
                          <span className="text-[9px] px-1 py-0.2 rounded bg-blue-200/70 dark:bg-blue-800/60 text-blue-800 dark:text-blue-200 font-bold group-hover:bg-blue-600 group-hover:text-white transition-colors">↗ View</span>
                        </div>
                        <p className={`font-bold ${item.color}`}>{currency} {amt.toLocaleString()}</p>
                        <span className="text-[10px] text-gray-500 dark:text-slate-400 font-mono block">({pct.toFixed(1)}%)</span>
                      </button>
                    );
                  }

                  return (
                    <div key={item.key} className={`p-3 ${item.bg} border ${item.border} rounded-xl space-y-1`}>
                      <span className="text-gray-500 dark:text-slate-400 text-[10px] uppercase block truncate">{item.label}</span>
                      <p className={`font-bold ${item.color}`}>{currency} {amt.toLocaleString()}</p>
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-mono block">({pct.toFixed(1)}%)</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Detailed Expense Breakdown */}
            <div className="space-y-3 pt-2">
              <h4 className="font-bold text-gray-900 dark:text-slate-100 text-sm font-mono uppercase tracking-wider flex items-center justify-between">
                <span>Operating Expense Categories Breakdown</span>
                <span className="text-rose-700 dark:text-rose-400 font-mono text-xs">{currency} {repTotalExpense.toLocaleString()}</span>
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                <div className="p-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                  <span className="text-gray-500 dark:text-slate-400 text-[10px] uppercase">Staff Payroll & Locums</span>
                  <p className="font-bold text-gray-900 dark:text-slate-100">{currency} {totalSalaryExpenses.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                  <span className="text-gray-500 dark:text-slate-400 text-[10px] uppercase">Facility Rent & Lease</span>
                  <p className="font-bold text-gray-900 dark:text-slate-100">{currency} {rentExpenses.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                  <span className="text-gray-500 dark:text-slate-400 text-[10px] uppercase">Utilities & Power</span>
                  <p className="font-bold text-gray-900 dark:text-slate-100">{currency} {utilityExpenses.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                  <span className="text-gray-500 dark:text-slate-400 text-[10px] uppercase">Supplies & Reagents</span>
                  <p className="font-bold text-gray-900 dark:text-slate-100">{currency} {supplyExpenses.toLocaleString()}</p>
                </div>
              </div>
            </div>

            {/* Financial Ledger Table */}
            <div className="space-y-3 pt-2">
              <h4 className="font-bold text-gray-900 dark:text-slate-100 text-sm font-mono uppercase tracking-wider">Transaction Ledger Log</h4>
              <div className="overflow-x-auto border border-gray-200 dark:border-slate-700 rounded-xl">
                <table className="w-full text-left text-xs font-sans">
                  <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 uppercase font-mono text-[10px]">
                    <tr>
                      <th className="p-3">Ref ID</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Description</th>
                      <th className="p-3 text-right">Amount ({currency})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                    {filteredTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-gray-400 dark:text-slate-400 italic">No transaction records match the selected period filter.</td>
                      </tr>
                    ) : (
                      filteredTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors font-mono">
                          <td className="p-3 font-bold text-slate-700 dark:text-slate-300">{tx.id}</td>
                          <td className="p-3 text-gray-500 dark:text-slate-400">{tx.date}</td>
                          <td className="p-3 font-bold">
                            <span className={`px-2 py-0.5 rounded text-[10px] capitalize ${tx.type === 'income' ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300'}`}>
                              {tx.type}
                            </span>
                          </td>
                          <td className="p-3 capitalize text-gray-600 dark:text-slate-300">{tx.category}</td>
                          <td className="p-3 font-sans text-gray-800 dark:text-slate-200">{tx.description}</td>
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
      {activeTab === 'payroll' && (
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
      {activeTab === 'settings' && clinicSettings && (
        <Suspense fallback={<div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-8 text-center text-xs text-muted-foreground">Loading clinic setup...</div>}>
          <ClinicSettingsView
            settings={clinicSettings}
            onSaveSettings={(newSettings) => {
              if (onUpdateSettings) onUpdateSettings(newSettings);
            }}
            staffUsers={staffUsers}
            onAddStaffUser={(newUser) => {
              if (onAddStaffUser) onAddStaffUser(newUser);
            }}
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
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-xl border border-slate-100 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3">
              <div>
                <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Printable Consolidated Financial Statement</h3>
                <p className="text-xs text-gray-500 dark:text-slate-400 font-mono">Period: {reportPeriod === 'this_month' ? 'This Month' : reportPeriod === 'last_month' ? 'Last Month' : reportPeriod === 'ytd' ? 'Year-to-Date' : 'All-Time'}</p>
              </div>
              <button type="button" onClick={() => setIsPrintReportOpen(false)} className="text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-3 font-mono text-xs text-gray-800 dark:text-slate-200">
              <div className="flex justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                <span className="font-bold text-slate-700 dark:text-slate-300">Clinic Facility:</span>
                <span>{clinicSettings?.clinicName || 'MediCore OPD Clinic'}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                <span className="font-bold text-slate-700 dark:text-slate-300">Gross Revenue Collected:</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">{currency} {repTotalIncome.toLocaleString()}</span>
              </div>

              {/* Income Streams sub-breakdown */}
              <div className="space-y-1.5 py-1 text-[11px] border-b border-slate-200 dark:border-slate-700 pb-2">
                <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px] block">Revenue Breakdown by Stream:</span>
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
                      <div key={item.key} className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>• {item.label}:</span>
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">{currency} {amt.toLocaleString()}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                <span className="font-bold text-slate-700 dark:text-slate-300">Total Salaries & Overhead Expenses:</span>
                <span className="text-rose-700 dark:text-rose-400 font-bold">{currency} {repTotalExpense.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 dark:border-slate-700 pb-2 text-sm">
                <span className="font-bold text-slate-900 dark:text-slate-100">Net Surplus / (Deficit):</span>
                <span className={`font-bold ${repNetSurplus >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                  {currency} {repNetSurplus.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsPrintReportOpen(false)}
                className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800/60 dark:hover:bg-slate-700 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  window.print();
                  setIsPrintReportOpen(false);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                Print Document
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedPatientForAdminView && (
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

      <DataAuditModal
        isOpen={isAuditModalOpen}
        patients={patients}
        invoices={invoices}
        transfers={transfers}
        currency={currency}
        onClose={() => setIsAuditModalOpen(false)}
      />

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
    </div>
  );
}
