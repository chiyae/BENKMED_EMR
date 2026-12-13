import React, { useState, useMemo } from 'react';
import { 
  Invoice, 
  Patient, 
  FinancialTransaction, 
  InvoiceItem, 
  InventoryItem, 
  StaffMember, 
  RecurringExpense, 
  ClinicSettings, 
  Consultation, 
  InsuranceProvider,
  PaymentMethodConfig,
  DEFAULT_PAYMENT_METHODS
} from '../types';
import { PrintHeader } from './ClinicLogo';
import FinanceConsultationsModal from './FinanceConsultationsModal';
import StaffManagementPayroll from './StaffManagementPayroll';
import InsuranceClaimsDesk from './InsuranceClaimsDesk';
import PaymentReceiptModal from './PaymentReceiptModal';
import { Button } from './ui';
import { 
  DollarSign, 
  CheckCircle, 
  Clock, 
  CreditCard, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight, 
  PlusCircle, 
  Printer, 
  Percent,
  Ban,
  Calendar,
  AlertCircle,
  History,
  UserCheck,
  ShieldAlert,
  ShieldCheck,
  X,
  FileText,
  Pill,
  ShoppingCart,
  Edit,
  Trash2,
  Plus,
  Minus,
  Search,
  Users,
  UserPlus,
  Briefcase,
  CalendarClock,
  Download,
  Building2,
  Sparkles,
  Calculator,
  Wallet,
  RotateCcw,
  BadgePercent,
  Check,
  Layers,
  Settings,
  Filter,
  Zap,
  ChevronRight,
  Eye,
  Receipt,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';

interface BillingFinanceProps {
  invoices: Invoice[];
  patients: Patient[];
  transactions: FinancialTransaction[];
  inventory?: InventoryItem[];
  staffMembers?: StaffMember[];
  recurringExpenses?: RecurringExpense[];
  consultations?: Consultation[];
  insuranceProviders?: InsuranceProvider[];
  paymentMethods?: PaymentMethodConfig[];
  onPayInvoice: (invoiceId: string, amountPaid: number, discountAmount?: number, paymentMethod?: string) => void;
  onDeferInvoice?: (invoiceId: string, dueDate: string, guarantorName: string, guarantorPhone: string, deferredNotes: string) => void;
  onVoidInvoice?: (invoiceId: string, voidReason: string) => void;
  onVoidTransaction?: (transactionId: string, voidReason: string) => void;
  onAddTransaction: (transaction: Omit<FinancialTransaction, 'id' | 'date'>) => void;
  onUpdateInvoiceItems?: (invoiceId: string, updatedItems: InvoiceItem[]) => void;
  onUpdateInvoiceInsurance?: (invoiceId: string, providerId: string, policyNumber?: string) => void;
  onUpdateInvoiceClaimStatus?: (
    invoiceId: string, 
    claimStatus: 'pending' | 'submitted' | 'approved' | 'rejected' | 'settled' | 'not_applicable', 
    claimReferenceNumber?: string, 
    claimSettledAmount?: number, 
    claimSettledDate?: string, 
    notes?: string
  ) => void;
  onBatchSubmitClaims?: (providerId: string, invoiceIds: string[], batchReference: string) => void;
  onCreateDirectMedicineSale?: (
    patientId: string,
    patientName: string,
    items: { drugId: string; drugName: string; qty: number; unitPrice: number }[],
    isInstantPayment: boolean,
    paymentMethod?: string
  ) => void;
  onAddStaffMember?: (newStaff: Omit<StaffMember, 'id'>) => void;
  onUpdateStaffMember?: (updatedStaff: StaffMember) => void;
  onAddRecurringExpense?: (newExp: Omit<RecurringExpense, 'id'>) => void;
  onUpdateRecurringExpense?: (updatedExp: RecurringExpense) => void;
  onDeleteRecurringExpense?: (id: string) => void;
  currency?: string;
  clinicName?: string;
  clinicSettings?: ClinicSettings;
}

export default function BillingFinance({
  invoices,
  patients,
  transactions,
  inventory = [],
  staffMembers = [],
  recurringExpenses = [],
  consultations = [],
  insuranceProviders = [],
  paymentMethods,
  clinicSettings,
  onPayInvoice,
  onDeferInvoice,
  onVoidInvoice,
  onVoidTransaction,
  onAddTransaction,
  onUpdateInvoiceItems,
  onUpdateInvoiceInsurance,
  onUpdateInvoiceClaimStatus,
  onBatchSubmitClaims,
  onCreateDirectMedicineSale,
  onAddStaffMember,
  onUpdateStaffMember,
  onAddRecurringExpense,
  onUpdateRecurringExpense,
  onDeleteRecurringExpense,
  currency = 'MWK',
  clinicName = 'MediCore OPD'
}: BillingFinanceProps) {
  const [activeTab, setActiveTab] = useState<'pending_bills' | 'insurance_claims' | 'deferred_bills' | 'reports' | 'payroll' | 'recurring' | 'expenses'>('pending_bills');
  const [creditLedgerSubTab, setCreditLedgerSubTab] = useState<'insurance_claims' | 'patient_credit' | 'aging_summary'>('insurance_claims');
  const [patientCreditSearch, setPatientCreditSearch] = useState('');
  const [patientCreditFilter, setPatientCreditFilter] = useState<'all' | 'overdue' | 'current'>('all');
  const [queueDeptFilter, setQueueDeptFilter] = useState<'all' | 'opd' | 'art' | 'fp' | 'otc'>('all');
  const [queueSearchQuery, setQueueSearchQuery] = useState('');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);

  // Consolidated Reports state
  const [reportPeriod, setReportPeriod] = useState<'this_month' | 'last_month' | 'ytd' | 'all'>('this_month');
  const [isPrintReportOpen, setIsPrintReportOpen] = useState(false);
  const [isConsultationsModalOpen, setIsConsultationsModalOpen] = useState(false);

  // Payment Receipt Print Modal state
  const [printReceiptInvoice, setPrintReceiptInvoice] = useState<Invoice | null>(null);
  const [printReceiptPaymentMethod, setPrintReceiptPaymentMethod] = useState<string>('Cash');
  const [printReceiptIsDeferred, setPrintReceiptIsDeferred] = useState(false);

  // Staff Payroll states
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('Clinical Officer');
  const [newStaffType, setNewStaffType] = useState<'monthly' | 'locum_daily'>('monthly');
  const [newStaffBaseRate, setNewStaffBaseRate] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffDept, setNewStaffDept] = useState('Outpatient Department');

  const [locumModal, setLocumModal] = useState<{
    isOpen: boolean;
    staff: StaffMember | null;
    daysWorked: string;
    customRate: string;
    notes: string;
    updateDefaultRate: boolean;
  }>({
    isOpen: false,
    staff: null,
    daysWorked: '1',
    customRate: '',
    notes: '',
    updateDefaultRate: false
  });

  const [monthlySalaryModal, setMonthlySalaryModal] = useState<{
    isOpen: boolean;
    staff: StaffMember | null;
    customAmount: string;
    monthRef: string;
    updateDefaultRate: boolean;
  }>({
    isOpen: false,
    staff: null,
    customAmount: '',
    monthRef: new Date().toLocaleString('default', { month: 'long', year: 'numeric' }),
    updateDefaultRate: false
  });

  const [editStaffModal, setEditStaffModal] = useState<{
    isOpen: boolean;
    staff: StaffMember | null;
    name: string;
    role: string;
    type: 'monthly' | 'locum_daily';
    baseRate: string;
    phone: string;
    department: string;
  }>({
    isOpen: false,
    staff: null,
    name: '',
    role: '',
    type: 'monthly',
    baseRate: '',
    phone: '',
    department: ''
  });

  // Recurring Expenses states
  const [isAddRecOpen, setIsAddRecOpen] = useState(false);
  const [newRecName, setNewRecName] = useState('');
  const [newRecCat, setNewRecCat] = useState<'utilities' | 'rent' | 'services' | 'supplies' | 'other'>('utilities');
  const [newRecFreq, setNewRecFreq] = useState<'monthly' | 'quarterly' | 'weekly' | 'annual'>('monthly');
  const [newRecAmount, setNewRecAmount] = useState('');
  const [newRecDueDay, setNewRecDueDay] = useState('1');
  const [newRecDesc, setNewRecDesc] = useState('');

  // Detailed Recurring Bill inspection, edit amount & history modal state
  const [selectedBillForDetail, setSelectedBillForDetail] = useState<RecurringExpense | null>(null);
  const [billDetailTab, setBillDetailTab] = useState<'edit' | 'history' | 'pay'>('edit');
  const [editBillAmount, setEditBillAmount] = useState('');
  const [editBillName, setEditBillName] = useState('');
  const [editBillCategory, setEditBillCategory] = useState<'utilities' | 'rent' | 'services' | 'supplies' | 'other'>('utilities');
  const [editBillFrequency, setEditBillFrequency] = useState<'monthly' | 'quarterly' | 'weekly' | 'annual'>('monthly');
  const [editBillDueDay, setEditBillDueDay] = useState('1');
  const [editBillDesc, setEditBillDesc] = useState('');
  const [billActionFeedback, setBillActionFeedback] = useState<string | null>(null);

  // Settle bill from inside detail modal
  const [settleAmount, setSettleAmount] = useState('');
  const [settleMethod, setSettleMethod] = useState<'Cash' | 'Airtel Money' | 'TNM Mpamba' | 'Bank Transfer' | 'Card' | 'Cheque' | 'Microfinance Insurance'>('Bank Transfer');
  const [settleRef, setSettleRef] = useState('');
  const [settleNotes, setSettleNotes] = useState('');

  // Search & Filter for Scheduled Operational Bills list
  const [billSearchQuery, setBillSearchQuery] = useState('');
  const [billCategoryFilter, setBillCategoryFilter] = useState<'all' | 'rent' | 'utilities' | 'services' | 'supplies' | 'other'>('all');

  const [payRecModal, setPayRecModal] = useState<{ isOpen: boolean; item: RecurringExpense | null; amount: string; notes: string }>({
    isOpen: false,
    item: null,
    amount: '',
    notes: ''
  });

  // Dynamic Payment Methods configuration
  const availablePaymentMethods = useMemo(() => {
    const list = paymentMethods && paymentMethods.length > 0
      ? paymentMethods
      : clinicSettings?.paymentMethods && clinicSettings.paymentMethods.length > 0
      ? clinicSettings.paymentMethods
      : DEFAULT_PAYMENT_METHODS;
    const active = list.filter(p => p.status === 'active');
    return active.length > 0 ? active : list;
  }, [paymentMethods, clinicSettings?.paymentMethods]);

  const defaultMethodName = useMemo(() => {
    return availablePaymentMethods.find(p => p.isDefault)?.name || availablePaymentMethods[0]?.name || 'Cash';
  }, [availablePaymentMethods]);

  // Payment form state
  const [payAmount, setPayAmount] = useState('');

  // Robust checkout states
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [discountValue, setDiscountValue] = useState('');
  const [amountTendered, setAmountTendered] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>(() => defaultMethodName);
  const [paymentReferenceCode, setPaymentReferenceCode] = useState('');

  // Manual expense form state
  const [expCategory, setExpCategory] = useState<'salary' | 'utilities' | 'supplies' | 'other'>('supplies');
  const [expAmount, setExpAmount] = useState('');
  const [expDesc, setExpDesc] = useState('');
  const [expMsg, setExpMsg] = useState('');

  // Modal States
  // 1. Void Invoice Modal
  const [isVoidInvoiceModalOpen, setIsVoidInvoiceModalOpen] = useState(false);
  const [voidInvoiceReason, setVoidInvoiceReason] = useState('');

  // 2. Pay Later / Defer Bill Modal
  const [isDeferModalOpen, setIsDeferModalOpen] = useState(false);
  const [deferDueDate, setDeferDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14); // default 14 days credit
    return d.toISOString().slice(0, 10);
  });
  const [deferGuarantorName, setDeferGuarantorName] = useState('');
  const [deferGuarantorPhone, setDeferGuarantorPhone] = useState('');
  const [deferNotes, setDeferNotes] = useState('');

  // 3. Void Transaction Modal
  const [voidingTxId, setVoidingTxId] = useState<string | null>(null);
  const [voidTxReason, setVoidTxReason] = useState('');

  // 4. Invoice Item Editing State (Altering Drug/Medicine Quantities for Pay Later / Adjustments)
  const [isEditingItems, setIsEditingItems] = useState(false);
  const [editingItems, setEditingItems] = useState<InvoiceItem[]>([]);

  // 5. Direct OTC Medicine Purchase Modal State (Purchasing Medicines without Consultation)
  const [isOtcModalOpen, setIsOtcModalOpen] = useState(false);
  const [otcPatientType, setOtcPatientType] = useState<'walkin' | 'existing'>('walkin');
  const [otcSelectedPatientId, setOtcSelectedPatientId] = useState('');
  const [otcWalkinName, setOtcWalkinName] = useState('OTC Walk-in Customer');
  const [otcWalkinPhone, setOtcWalkinPhone] = useState('');
  const [otcCart, setOtcCart] = useState<{ drugId: string; drugName: string; qty: number; unitPrice: number; dispensaryStock: number }[]>([]);
  const [otcSearchQuery, setOtcSearchQuery] = useState('');
  const [otcIsInstantPayment, setOtcIsInstantPayment] = useState(true);
  const [otcPaymentMethod, setOtcPaymentMethod] = useState<string>(() => defaultMethodName);
  const [otcSuccessMsg, setOtcSuccessMsg] = useState('');

  const handleOtcSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otcCart.length === 0) {
      alert("Please select at least one medicine item to purchase.");
      return;
    }

    let pId = '';
    let pName = '';

    if (otcPatientType === 'existing') {
      if (!otcSelectedPatientId) {
        alert("Please select a registered patient.");
        return;
      }
      const p = patients.find(pat => pat.id === otcSelectedPatientId);
      pId = otcSelectedPatientId;
      pName = p ? p.name : 'Registered Patient';
    } else {
      if (!otcWalkinName.trim()) {
        alert("Please enter the walk-in customer's name.");
        return;
      }
      pName = otcWalkinName.trim();
    }

    if (onCreateDirectMedicineSale) {
      onCreateDirectMedicineSale(
        pId,
        pName,
        otcCart.map(c => ({
          drugId: c.drugId,
          drugName: c.drugName,
          qty: c.qty,
          unitPrice: c.unitPrice
        })),
        otcIsInstantPayment,
        otcPaymentMethod
      );
    }

    setOtcSuccessMsg(`OTC Medicine Sale billed for ${pName}! Prescription routed to Pharmacy counter for dispensation.`);
    setTimeout(() => setOtcSuccessMsg(''), 4000);

    setIsOtcModalOpen(false);
    setOtcCart([]);
    setOtcSearchQuery('');
    setOtcWalkinName('OTC Walk-in Customer');
  };

  // Invoices list filters
  const pendingInvoices = invoices.filter(i => i.status === 'unpaid' || i.status === 'partial');
  const deferredInvoices = invoices.filter(i => i.status === 'deferred');

  // Credit Ledger receivables and metrics
  const insuranceInvoicesList = useMemo(() => {
    return invoices.filter(inv => {
      const isConfiguredInsurance = insuranceProviders.some(p => p.id === inv.insuranceProviderId && p.id !== 'INS-CASH');
      const hasInsurance = isConfiguredInsurance ||
        (inv.insuranceClaimAmount && inv.insuranceClaimAmount > 0 && inv.insuranceProviderId && inv.insuranceProviderId !== 'INS-CASH');
      return hasInsurance && inv.status !== 'voided';
    });
  }, [invoices, insuranceProviders]);

  const totalPatientCreditReceivables = useMemo(() => {
    return deferredInvoices.reduce((sum, inv) => sum + Math.max(0, inv.totalAmount - inv.paidAmount), 0);
  }, [deferredInvoices]);

  const totalInsuranceReceivables = useMemo(() => {
    return insuranceInvoicesList.reduce((sum, inv) => {
      if (inv.claimStatus === 'settled' || inv.claimStatus === 'rejected') return sum;
      const claimAmt = inv.insuranceClaimAmount || Math.max(0, inv.totalAmount - (inv.patientCopayAmount || 0));
      const settled = inv.claimSettledAmount || 0;
      return sum + Math.max(0, claimAmt - settled);
    }, 0);
  }, [insuranceInvoicesList]);

  const totalCombinedCreditReceivables = totalPatientCreditReceivables + totalInsuranceReceivables;

  const overdueDeferredInvoices = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return deferredInvoices.filter(inv => inv.dueDate && inv.dueDate < today);
  }, [deferredInvoices]);

  // Filtered patient credit list for Credit Ledger
  const filteredPatientCreditInvoices = useMemo(() => {
    return deferredInvoices.filter(inv => {
      const matchQuery = !patientCreditSearch.trim() ||
        inv.patientName.toLowerCase().includes(patientCreditSearch.toLowerCase()) ||
        inv.id.toLowerCase().includes(patientCreditSearch.toLowerCase()) ||
        inv.patientId.toLowerCase().includes(patientCreditSearch.toLowerCase()) ||
        (inv.guarantorName && inv.guarantorName.toLowerCase().includes(patientCreditSearch.toLowerCase())) ||
        (inv.guarantorPhone && inv.guarantorPhone.includes(patientCreditSearch));

      if (!matchQuery) return false;

      const today = new Date().toISOString().slice(0, 10);
      const isOverdue = inv.dueDate && inv.dueDate < today;

      if (patientCreditFilter === 'overdue') return isOverdue;
      if (patientCreditFilter === 'current') return !isOverdue;
      return true;
    });
  }, [deferredInvoices, patientCreditSearch, patientCreditFilter]);

  // Clinic-selected active insurance providers for billing (excluding generic cash)
  const activeInsuranceProviders = useMemo(() => {
    return insuranceProviders.filter(p => p.status === 'active' && p.id !== 'INS-CASH');
  }, [insuranceProviders]);

  // Compute non-voided financial metrics
  const activeIncomeTrxs = transactions.filter(t => t.type === 'income' && !t.isVoided);
  const activeExpenseTrxs = transactions.filter(t => t.type === 'expense' && !t.isVoided);

  const totalIncome = activeIncomeTrxs.reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = activeExpenseTrxs.reduce((sum, t) => sum + t.amount, 0);
  const netSurplus = totalIncome - totalExpense;

  // Revenue by categories (excluding voided)
  const categoryBreakdown = activeIncomeTrxs.reduce((acc, t) => {
    const cat = t.category;
    acc[cat] = (acc[cat] || 0) + t.amount;
    return acc;
  }, {} as Record<string, number>);

  const handleInvoicePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoiceId) return;

    const invoice = invoices.find(i => i.id === selectedInvoiceId);
    if (!invoice) return;

    const remainingToPay = invoice.totalAmount - invoice.paidAmount;

    // Calculate discount amount
    let discountAmt = 0;
    if (discountValue) {
      const val = parseFloat(discountValue) || 0;
      if (discountType === 'percent') {
        discountAmt = Math.round((val / 100) * remainingToPay);
      } else {
        discountAmt = val;
      }
    }
    discountAmt = Math.min(remainingToPay, Math.max(0, discountAmt));

    const netPayable = Math.max(0, remainingToPay - discountAmt);
    const amt = payAmount === '' ? netPayable : (parseFloat(payAmount) || 0);

    if (amt <= 0) {
      alert("Please enter a valid positive payment amount.");
      return;
    }

    if (amt > netPayable) {
      alert(`The maximum payment remaining after discount is ${currency} ${netPayable.toLocaleString()}.`);
      return;
    }

    const isPartial = amt < netPayable;
    const refText = paymentReferenceCode.trim() ? ` [Ref: ${paymentReferenceCode.trim()}]` : '';

    onPayInvoice(selectedInvoiceId, amt, discountAmt, paymentMethod);
    
    // Log the transaction
    const patientName = invoice.patientName;
    onAddTransaction({
      type: 'income',
      category: invoice.items[0]?.type || 'consultation',
      amount: amt,
      description: `${isPartial ? 'Part Payment' : 'Full Payment'} via ${paymentMethod}${refText} for Invoice ${invoice.id} - ${patientName}${discountAmt > 0 ? ` (with ${currency} ${discountAmt} waiver)` : ''}`
    });

    // Open print receipt automatically after payment
    const updatedInvoice: Invoice = {
      ...invoice,
      paidAmount: (invoice.paidAmount || 0) + amt,
      discountAmount: (invoice.discountAmount || 0) + discountAmt
    };
    setPrintReceiptInvoice(updatedInvoice);
    setPrintReceiptPaymentMethod(paymentMethod);
    setPrintReceiptIsDeferred(false);

    setPayAmount('');
    setDiscountValue('');
    setAmountTendered('');
    setPaymentReferenceCode('');
    setPaymentMethod(defaultMethodName);
    setSelectedInvoiceId(null);
  };

  const handleConfirmVoidInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoiceId || !voidInvoiceReason.trim()) return;

    const inv = invoices.find(i => i.id === selectedInvoiceId);
    if (!inv) return;

    if (onVoidInvoice) {
      onVoidInvoice(selectedInvoiceId, voidInvoiceReason.trim());
    }

    // Log transaction record for void audit
    onAddTransaction({
      type: 'expense',
      category: 'other',
      amount: 0,
      description: `[VOID AUDIT] Invoice ${inv.id} (${inv.patientName}) voided by cashier. Reason: ${voidInvoiceReason}`
    });

    setIsVoidInvoiceModalOpen(false);
    setVoidInvoiceReason('');
    setSelectedInvoiceId(null);
  };

  const handleConfirmDeferInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoiceId) return;

    if (onDeferInvoice) {
      onDeferInvoice(
        selectedInvoiceId,
        deferDueDate,
        deferGuarantorName.trim(),
        deferGuarantorPhone.trim(),
        deferNotes.trim()
      );
    }

    setIsDeferModalOpen(false);
    setDeferGuarantorName('');
    setDeferGuarantorPhone('');
    setDeferNotes('');
    setSelectedInvoiceId(null);
  };

  const handleConfirmVoidTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidingTxId || !voidTxReason.trim()) return;

    if (onVoidTransaction) {
      onVoidTransaction(voidingTxId, voidTxReason.trim());
    }

    setVoidingTxId(null);
    setVoidTxReason('');
  };

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(expAmount) || 0;
    if (amt <= 0 || !expDesc) {
      setExpMsg('Please enter a valid amount and description.');
      return;
    }

    onAddTransaction({
      type: 'expense',
      category: expCategory,
      amount: amt,
      description: expDesc
    });

    setExpCategory('supplies');
    setExpAmount('');
    setExpDesc('');
    setExpMsg('Clinic expense logged successfully!');
    setTimeout(() => setExpMsg(''), 4000);
  };

  // Staff Handlers
  const handleAddStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim() || !newStaffBaseRate) return;
    if (onAddStaffMember) {
      onAddStaffMember({
        name: newStaffName.trim(),
        role: newStaffRole,
        type: newStaffType,
        baseRate: parseFloat(newStaffBaseRate) || 0,
        phone: newStaffPhone.trim(),
        department: newStaffDept,
        status: 'active'
      });
    }
    setIsAddStaffOpen(false);
    setNewStaffName('');
    setNewStaffBaseRate('');
    setNewStaffPhone('');
  };

  const handleLocumPayoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!locumModal.staff) return;
    const days = parseInt(locumModal.daysWorked) || 1;
    const rate = parseFloat(locumModal.customRate) || locumModal.staff.baseRate;
    const totalAmount = days * rate;

    onAddTransaction({
      type: 'expense',
      category: 'salary',
      amount: totalAmount,
      description: `Locum Shift Payout: ${locumModal.staff.name} (${days} Days @ ${currency} ${rate.toLocaleString()}/day)${locumModal.notes ? ` - ${locumModal.notes}` : ''}`,
      staffId: locumModal.staff.id,
      staffName: locumModal.staff.name,
      salaryType: 'locum_daily',
      daysWorked: days
    });

    if (locumModal.updateDefaultRate && onUpdateStaffMember) {
      onUpdateStaffMember({
        ...locumModal.staff,
        baseRate: rate
      });
    }

    setLocumModal({ isOpen: false, staff: null, daysWorked: '1', customRate: '', notes: '', updateDefaultRate: false });
  };

  const handleMonthlySalarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!monthlySalaryModal.staff) return;
    const totalAmount = parseFloat(monthlySalaryModal.customAmount) || monthlySalaryModal.staff.baseRate;

    onAddTransaction({
      type: 'expense',
      category: 'salary',
      amount: totalAmount,
      description: `Monthly Salary: ${monthlySalaryModal.staff.name} (${monthlySalaryModal.staff.role} - ${monthlySalaryModal.monthRef})`,
      staffId: monthlySalaryModal.staff.id,
      staffName: monthlySalaryModal.staff.name,
      salaryType: 'monthly'
    });

    if (monthlySalaryModal.updateDefaultRate && onUpdateStaffMember) {
      onUpdateStaffMember({
        ...monthlySalaryModal.staff,
        baseRate: totalAmount
      });
    }

    setMonthlySalaryModal({ isOpen: false, staff: null, customAmount: '', monthRef: '', updateDefaultRate: false });
  };

  const handleEditStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editStaffModal.staff || !onUpdateStaffMember) return;
    onUpdateStaffMember({
      ...editStaffModal.staff,
      name: editStaffModal.name.trim(),
      role: editStaffModal.role,
      type: editStaffModal.type,
      baseRate: parseFloat(editStaffModal.baseRate) || 0,
      phone: editStaffModal.phone.trim(),
      department: editStaffModal.department.trim()
    });
    setEditStaffModal({ isOpen: false, staff: null, name: '', role: '', type: 'monthly', baseRate: '', phone: '', department: '' });
  };

  // Recurring Expenses Handlers
  const handleAddRecurringSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecName.trim() || !newRecAmount) return;
    if (onAddRecurringExpense) {
      onAddRecurringExpense({
        name: newRecName.trim(),
        category: newRecCat,
        frequency: newRecFreq,
        estimatedAmount: parseFloat(newRecAmount) || 0,
        dueDayOfMonth: parseInt(newRecDueDay) || 1,
        description: newRecDesc.trim()
      });
    }
    setIsAddRecOpen(false);
    setNewRecName('');
    setNewRecAmount('');
    setNewRecDesc('');
  };

  const handlePayRecurringSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payRecModal.item) return;
    const amt = parseFloat(payRecModal.amount) || payRecModal.item.estimatedAmount;

    onAddTransaction({
      type: 'expense',
      category: payRecModal.item.category as any,
      amount: amt,
      description: `Recurring Bill Settlement: ${payRecModal.item.name}${payRecModal.notes ? ` - ${payRecModal.notes}` : ''}`
    });

    if (onUpdateRecurringExpense && payRecModal.item) {
      onUpdateRecurringExpense({
        ...payRecModal.item,
        lastPaidDate: new Date().toISOString().slice(0, 10)
      });
    }

    setPayRecModal({ isOpen: false, item: null, amount: '', notes: '' });
  };

  // Helper to get payment history transactions for a specific recurring bill
  const getBillHistory = (bill: RecurringExpense) => {
    return transactions.filter(t => {
      if (t.isVoided || t.type !== 'expense') return false;
      if (t.referenceId && (t.referenceId === bill.id || t.referenceId === bill.name)) return true;
      const desc = (t.description || '').toLowerCase();
      const name = bill.name.toLowerCase();
      return desc.includes(name) || desc.includes(bill.id.toLowerCase());
    });
  };

  const handleOpenBillDetails = (bill: RecurringExpense, initialTab: 'edit' | 'history' | 'pay' = 'edit') => {
    setSelectedBillForDetail(bill);
    setBillDetailTab(initialTab);
    setEditBillName(bill.name);
    setEditBillAmount(bill.estimatedAmount.toString());
    setEditBillCategory(bill.category);
    setEditBillFrequency(bill.frequency);
    setEditBillDueDay(bill.dueDayOfMonth ? bill.dueDayOfMonth.toString() : '1');
    setEditBillDesc(bill.description || '');
    setSettleAmount(bill.estimatedAmount.toString());
    setSettleRef('');
    setSettleNotes('');
    setBillActionFeedback(null);
  };

  const handleSaveBillEdits = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBillForDetail) return;
    const updated: RecurringExpense = {
      ...selectedBillForDetail,
      name: editBillName.trim() || selectedBillForDetail.name,
      estimatedAmount: parseFloat(editBillAmount) || selectedBillForDetail.estimatedAmount,
      category: editBillCategory,
      frequency: editBillFrequency,
      dueDayOfMonth: parseInt(editBillDueDay) || 1,
      description: editBillDesc.trim()
    };
    if (onUpdateRecurringExpense) {
      onUpdateRecurringExpense(updated);
    }
    setSelectedBillForDetail(updated);
    setBillActionFeedback('Scheduled bill amount and settings updated successfully!');
    setTimeout(() => setBillActionFeedback(null), 3000);
  };

  const handleSettleFromDetail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBillForDetail) return;
    const amt = parseFloat(settleAmount) || selectedBillForDetail.estimatedAmount;
    const today = new Date().toISOString().slice(0, 10);

    onAddTransaction({
      type: 'expense',
      category: selectedBillForDetail.category as any,
      amount: amt,
      description: `Overhead Settlement: ${selectedBillForDetail.name} (${selectedBillForDetail.frequency})${settleNotes ? ` - ${settleNotes}` : ''}`,
      paymentMethod: settleMethod,
      referenceId: selectedBillForDetail.id
    });

    const updated: RecurringExpense = {
      ...selectedBillForDetail,
      lastPaidDate: today
    };

    if (onUpdateRecurringExpense) {
      onUpdateRecurringExpense(updated);
    }
    setSelectedBillForDetail(updated);
    setBillDetailTab('history');
    setBillActionFeedback(`Payment of ${currency} ${amt.toLocaleString()} recorded in ledger and history updated!`);
    setTimeout(() => setBillActionFeedback(null), 3500);
  };

  const handleDeleteBill = () => {
    if (!selectedBillForDetail) return;
    if (window.confirm(`Are you sure you want to remove "${selectedBillForDetail.name}" from scheduled operational bills?`)) {
      if (onDeleteRecurringExpense) {
        onDeleteRecurringExpense(selectedBillForDetail.id);
      }
      setSelectedBillForDetail(null);
    }
  };

  // Filtered operational bills for list view
  const filteredRecurringBills = useMemo(() => {
    return recurringExpenses.filter(rec => {
      if (billCategoryFilter !== 'all' && rec.category !== billCategoryFilter) {
        return false;
      }
      if (billSearchQuery.trim()) {
        const q = billSearchQuery.toLowerCase();
        const matchesName = rec.name.toLowerCase().includes(q);
        const matchesDesc = (rec.description || '').toLowerCase().includes(q);
        const matchesCat = rec.category.toLowerCase().includes(q);
        if (!matchesName && !matchesDesc && !matchesCat) return false;
      }
      return true;
    });
  }, [recurringExpenses, billCategoryFilter, billSearchQuery]);

  const totalMonthlyScheduledBudget = useMemo(() => {
    return recurringExpenses.reduce((sum, rec) => sum + rec.estimatedAmount, 0);
  }, [recurringExpenses]);

  // Consolidated Report calculations
  const filteredTransactions = transactions.filter(t => {
    if (t.isVoided) return false;
    if (reportPeriod === 'all') return true;
    const today = new Date();
    const tDate = new Date(t.date);
    if (reportPeriod === 'this_month') {
      return tDate.getMonth() === today.getMonth() && tDate.getFullYear() === today.getFullYear();
    }
    if (reportPeriod === 'last_month') {
      const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      return tDate.getMonth() === lastMonth.getMonth() && tDate.getFullYear() === lastMonth.getFullYear();
    }
    if (reportPeriod === 'ytd') {
      return tDate.getFullYear() === today.getFullYear();
    }
    return true;
  });

  const repTotalIncome = filteredTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const repTotalExpense = filteredTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const repNetSurplus = repTotalIncome - repTotalExpense;

  const salaryExpenses = filteredTransactions.filter(t => t.type === 'expense' && t.category === 'salary');
  const monthlySalaryTotal = salaryExpenses.filter(t => t.salaryType === 'monthly').reduce((sum, t) => sum + t.amount, 0);
  const locumSalaryTotal = salaryExpenses.filter(t => t.salaryType === 'locum_daily').reduce((sum, t) => sum + t.amount, 0);
  const totalSalaryExpenses = monthlySalaryTotal + locumSalaryTotal;

  const rentExpenses = filteredTransactions.filter(t => t.type === 'expense' && t.category === 'rent').reduce((sum, t) => sum + t.amount, 0);
  const utilityExpenses = filteredTransactions.filter(t => t.type === 'expense' && t.category === 'utilities').reduce((sum, t) => sum + t.amount, 0);
  const supplyExpenses = filteredTransactions.filter(t => t.type === 'expense' && t.category === 'supplies').reduce((sum, t) => sum + t.amount, 0);
  const otherExpenses = filteredTransactions.filter(t => t.type === 'expense' && (t.category === 'other' || t.category === 'registration')).reduce((sum, t) => sum + t.amount, 0);

  // Helper to detect invoice department category
  const getInvoiceDept = (inv: Invoice): 'art' | 'fp' | 'otc' | 'opd' => {
    const idUpper = inv.id.toUpperCase();
    if (idUpper.includes('ART')) return 'art';
    if (idUpper.includes('FP')) return 'fp';
    if (idUpper.includes('OTC')) return 'otc';
    
    for (const item of inv.items) {
      const desc = item.description.toLowerCase();
      if (desc.includes('art ') || desc.includes('antiretroviral') || desc.includes('tld') || desc.includes('regimen') || desc.includes('viral')) return 'art';
      if (desc.includes('family planning') || desc.includes('depo') || desc.includes('sayana') || desc.includes('microgynon') || desc.includes('jadelle') || desc.includes('contraceptive')) return 'fp';
      if (desc.includes('otc')) return 'otc';
    }
    return 'opd';
  };

  // Filtered pending invoices for cashier waitlist
  const filteredPendingInvoices = useMemo(() => {
    return pendingInvoices.filter(inv => {
      const dept = getInvoiceDept(inv);
      if (queueDeptFilter !== 'all' && dept !== queueDeptFilter) return false;

      if (queueSearchQuery.trim()) {
        const q = queueSearchQuery.toLowerCase();
        const matchName = inv.patientName.toLowerCase().includes(q);
        const matchId = inv.id.toLowerCase().includes(q);
        const matchPatId = inv.patientId.toLowerCase().includes(q);
        const matchDesc = inv.items.some(i => i.description.toLowerCase().includes(q));
        if (!matchName && !matchId && !matchPatId && !matchDesc) return false;
      }
      return true;
    });
  }, [pendingInvoices, queueDeptFilter, queueSearchQuery]);

  const insuranceInvoicesCount = useMemo(() => {
    return invoices.filter(inv => {
      const hasInsurance = (inv.insuranceProviderId && inv.insuranceProviderId !== 'INS-CASH') ||
        (inv.insuranceClaimAmount && inv.insuranceClaimAmount > 0) ||
        (inv.claimStatus && inv.claimStatus !== 'not_applicable');
      return hasInsurance && inv.status !== 'voided';
    }).length;
  }, [invoices]);

  const currentInvoice = invoices.find(i => i.id === selectedInvoiceId);
  const invoicePatient = currentInvoice ? (
    patients.find(p => p.id === currentInvoice.patientId) || {
      id: currentInvoice.patientId || 'N/A',
      name: currentInvoice.patientName || 'Client',
      age: 0,
      gender: 'Other' as const,
      phone: 'N/A',
      address: '',
      registeredAt: currentInvoice.createdAt,
      status: 'waiting_billing'
    }
  ) : null;

  // Real-time payment calculation definitions
  const invoiceBalance = currentInvoice ? (currentInvoice.totalAmount - currentInvoice.paidAmount) : 0;
  const currentDiscountVal = parseFloat(discountValue) || 0;
  const computedDiscountAmt = discountType === 'percent' 
    ? Math.round((currentDiscountVal / 100) * invoiceBalance) 
    : currentDiscountVal;
  const activeDiscountAmt = Math.min(invoiceBalance, Math.max(0, computedDiscountAmt));
  const activeNetPayable = Math.max(0, invoiceBalance - activeDiscountAmt);

  const activeAmountPaidToProcess = payAmount === '' ? activeNetPayable : (parseFloat(payAmount) || 0);
  const activeTendered = parseFloat(amountTendered) || 0;
  const activeChangeDue = Math.max(0, activeTendered - activeAmountPaidToProcess);
  const activeHasShortfall = activeTendered > 0 && activeTendered < activeAmountPaidToProcess;

  return (
    <div className="space-y-6">
      {/* Minimalist Cards Navigation Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          onClick={() => { setActiveTab('pending_bills'); }}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
            activeTab === 'pending_bills'
              ? '/  dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs font-bold'
              : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-600 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <CreditCard className="w-5 h-5 opacity-80 text-emerald-700 dark:text-emerald-400" />
            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
              activeTab === 'pending_bills' ? 'bg-emerald-200 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-200 font-extrabold' : 'bg-emerald-100/80 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
            }`}>
              {pendingInvoices.length} Bills
            </span>
          </div>
          <div>
            <h4 className="text-sm font-bold leading-tight">Billing & POS</h4>
            <p className={`text-xs mt-0.5 ${activeTab === 'pending_bills' ? 'text-emerald-800 dark:text-emerald-300 font-medium' : 'text-slate-500 dark:text-slate-400'}`}>Settle consultation, lab, & drug bills</p>
          </div>
        </button>

        <button
          onClick={() => { setActiveTab('deferred_bills'); setSelectedInvoiceId(null); }}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
            activeTab === 'deferred_bills' || activeTab === 'insurance_claims'
              ? '/  dark:bg-blue-950/40 text-blue-950 dark:text-blue-100 border-blue-500 ring-2 ring-blue-500/20 shadow-xs font-bold'
              : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-5 h-5 opacity-80 text-blue-700 dark:text-blue-400" />
              <ShieldCheck className="w-4 h-4 opacity-80 text-purple-700 dark:text-purple-400" />
            </div>
            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
              activeTab === 'deferred_bills' || activeTab === 'insurance_claims' ? 'bg-blue-200 text-blue-950 dark:bg-blue-900 dark:text-blue-200 font-extrabold' : 'bg-blue-100/80 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300'
            }`}>
              {insuranceInvoicesCount} Claims • {deferredInvoices.length} Credit
            </span>
          </div>
          <div>
            <h4 className="text-sm font-bold leading-tight">Credit Ledger</h4>
            <p className={`text-xs mt-0.5 ${activeTab === 'deferred_bills' || activeTab === 'insurance_claims' ? 'text-blue-800 dark:text-blue-300 font-medium' : 'text-slate-500 dark:text-slate-400'}`}>Patient credit & insurance claims desk</p>
          </div>
        </button>

        <button
          onClick={() => { setActiveTab('expenses'); setSelectedInvoiceId(null); }}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
            activeTab === 'expenses'
              ? '/  dark:bg-rose-950/40 text-rose-950 dark:text-rose-100 border-rose-500 ring-2 ring-rose-500/20 shadow-xs font-bold'
              : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-600 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <DollarSign className="w-5 h-5 opacity-80 text-rose-700 dark:text-rose-400" />
            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
              activeTab === 'expenses' ? 'bg-rose-200 text-rose-950 dark:bg-rose-900 dark:text-rose-200 font-extrabold' : 'bg-rose-100/80 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300'
            }`}>
              {recurringExpenses.length} Scheduled
            </span>
          </div>
          <div>
            <h4 className="text-sm font-bold leading-tight">Overhead Expenses</h4>
            <p className={`text-xs mt-0.5 ${activeTab === 'expenses' ? 'text-rose-800 dark:text-rose-300 font-medium' : 'text-slate-500 dark:text-slate-400'}`}>Recurring bills & petty cash entry</p>
          </div>
        </button>

        <button
          onClick={() => { setActiveTab('reports'); setSelectedInvoiceId(null); }}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
            activeTab === 'reports'
              ? 'bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-100 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs font-bold'
              : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-600 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-5 h-5 opacity-80 text-indigo-700 dark:text-indigo-400" />
            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
              activeTab === 'reports' ? 'bg-indigo-200 text-indigo-950 dark:bg-indigo-900 dark:text-indigo-200 font-extrabold' : 'bg-indigo-100/80 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300'
            }`}>
              P&L / Statement
            </span>
          </div>
          <div>
            <h4 className="text-sm font-bold leading-tight">Financial Reports</h4>
            <p className={`text-xs mt-0.5 ${activeTab === 'reports' ? 'text-indigo-800 dark:text-indigo-300 font-medium' : 'text-slate-500 dark:text-slate-400'}`}>Income, expenses & statement</p>
          </div>
        </button>
      </div>

      {/* TAB 1: Main Bill Payment & Part Payment Workspace */}
      {activeTab === 'pending_bills' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* PRIMARY DESK: Billing & Receipt Desk (2/3 width) */}
          <div className="lg:col-span-2 space-y-4 order-1 lg:order-2">
            <div className="bg-white dark:bg-slate-800/90 rounded-2xl border border-gray-200 dark:border-slate-700/80 shadow-xs p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between border-b border-gray-100 dark:border-slate-700 pb-4 gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 flex items-center justify-center font-bold">
                    <Printer className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Billing</h3>
                    <p className="text-xs text-gray-500 dark:text-slate-400">Cashier Terminal • Full / Part Payment Settlement & Credit Waiver</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsOtcModalOpen(true);
                      setOtcCart([]);
                      setOtcSearchQuery('');
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pill className="w-3.5 h-3.5 text-emerald-200" />
                    <span>+ Direct OTC Medicine Sale</span>
                  </button>

                  {selectedInvoiceId && currentInvoice && (
                    <>
                      <button
                        type="button"
                        onClick={() => setIsDeferModalOpen(true)}
                        className="px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-blue-700 dark:text-blue-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5 text-blue-600" />
                        Pay Later
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsVoidInvoiceModalOpen(true)}
                        className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5 text-rose-600" />
                        Void Invoice
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 hover:bg-slate-50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-gray-500 dark:text-slate-400" />
                        Print Receipt
                      </button>
                    </>
                  )}
                </div>
              </div>

              {selectedInvoiceId && currentInvoice && invoicePatient ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Left Column inside Desk: Visual Printable Receipt Card & Installments History */}
                  <div className="space-y-4">
                    <div className="border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 / dark:bg-slate-900/80 space-y-4 font-mono text-xs text-slate-700 dark:text-slate-200 shadow-2xs">
                      <div className="text-center pb-3 border-b border-slate-200 dark:border-slate-700">
                        <p className="font-bold text-slate-900 dark:text-slate-100 font-sans text-base tracking-tight">{clinicName}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono uppercase tracking-wider mt-0.5">Billing & Official Receipt Desk</p>
                      </div>

                      <div className="flex justify-between font-bold border-b border-dashed border-slate-200 dark:border-slate-700 pb-2.5 text-xs text-slate-800 dark:text-slate-200">
                        <span>INVOICE REF:</span>
                        <span className="text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 border dark:border-emerald-800/60 px-2 py-0.5 rounded font-mono">{currentInvoice.id}</span>
                      </div>

                      <div className="space-y-1 font-sans">
                        <p className="font-bold text-slate-900 dark:text-slate-100 text-sm">{currentInvoice.patientName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Patient Reg ID: <strong className="text-slate-800 dark:text-slate-200">{invoicePatient.id}</strong></p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Contact Phone: {invoicePatient.phone || 'N/A'}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Age / Gender: {invoicePatient.age} yrs / {invoicePatient.gender}</p>
                      </div>

                      {/* Attached Insurance Scheme & Tariff */}
                      <div className="/ dark:bg-purple-950/40 p-2.5 rounded-xl border border-purple-200 dark:border-purple-800/60 space-y-1.5 font-sans">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold font-mono text-purple-900 dark:text-purple-300 uppercase flex items-center gap-1">
                            <Layers className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                            Insurance / Scheme
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 font-bold">
                            {(() => {
                              const found = currentInvoice.insuranceProviderId && currentInvoice.insuranceProviderId !== 'INS-CASH'
                                ? insuranceProviders.find(p => p.id === currentInvoice.insuranceProviderId)
                                : null;
                              return found ? found.name : 'Cash / Self-Pay';
                            })()}
                          </span>
                        </div>

                        {onUpdateInvoiceInsurance && (
                          <div className="pt-1 border-t border-purple-100 dark:border-purple-900/60 flex items-center gap-2">
                            <select
                              value={currentInvoice.insuranceProviderId || 'INS-CASH'}
                              onChange={(e) => {
                                onUpdateInvoiceInsurance(currentInvoice.id, e.target.value, currentInvoice.insurancePolicyNumber);
                              }}
                              className="text-xs font-bold border border-purple-200 dark:border-purple-800 rounded-lg p-1.5 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 flex-1 focus:outline-purple-500 cursor-pointer"
                            >
                              <option value="INS-CASH">💵 Cash / Standard Self-Pay (No Insurance)</option>
                              {activeInsuranceProviders
                                .filter(p => p.id !== 'INS-CASH')
                                .map(p => (
                                  <option key={p.id} value={p.id}>
                                    {p.name} ({p.code}) — {p.copayPercent}% Copay
                                  </option>
                                ))}
                            </select>
                          </div>
                        )}
                        {currentInvoice.insurancePolicyNumber && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                            Policy No: <strong className="text-slate-800 dark:text-slate-200">{currentInvoice.insurancePolicyNumber}</strong>
                          </p>
                        )}
                      </div>

                      {/* Itemized Line Items */}
                      <div className="border-t border-b border-dashed border-slate-200 dark:border-slate-700 py-3 space-y-2">
                        <div className="flex justify-between items-center">
                          <p className="text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Itemized Services & Medication</p>
                          {onUpdateInvoiceItems && currentInvoice.status !== 'voided' && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingItems(currentInvoice.items.map(i => ({ ...i })));
                                setIsEditingItems(!isEditingItems);
                              }}
                              className="text-[10px] font-bold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 px-2 py-0.5 rounded-md flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <Edit className="w-3 h-3 text-emerald-700 dark:text-emerald-300" />
                              {isEditingItems ? 'Close Editor' : 'Alter Quantities'}
                            </button>
                          )}
                        </div>

                        {!isEditingItems ? (
                          <div className="space-y-1.5">
                            {currentInvoice.items.map((it, idx) => (
                              <div key={`${it.id}-${idx}`} className="flex justify-between items-center text-xs">
                                <span className="truncate max-w-[180px] font-sans text-slate-800 dark:text-slate-200">{it.description} (x{it.qty})</span>
                                <span className="font-bold font-mono text-slate-900 dark:text-slate-100">{currency} {(it.price * it.qty).toLocaleString()}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-emerald-300 dark:border-emerald-800 space-y-3 font-sans shadow-xs">
                            <div className="flex justify-between items-center text-xs font-bold text-slate-800 dark:text-slate-200 pb-1 border-b border-gray-100 dark:border-slate-800">
                              <span>Editing Item Quantities</span>
                              <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-mono font-bold bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded">Live Recalculation</span>
                            </div>

                            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                              {editingItems.map((it, idx) => (
                                <div key={`${it.id}-${idx}`} className="flex flex-wrap items-center justify-between gap-1.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs">
                                  <div className="flex-1 min-w-[120px]">
                                    <p className="font-bold text-slate-800 dark:text-slate-100 text-[11px] truncate">{it.description}</p>
                                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">{currency} {it.price.toLocaleString()} / unit</span>
                                  </div>

                                  <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-0.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const newQty = Math.max(1, it.qty - 1);
                                        setEditingItems(prev => prev.map((item, i) => i === idx ? { ...item, qty: newQty } : item));
                                      }}
                                      className="w-5 h-5 flex items-center justify-center bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-800 dark:text-slate-100 font-bold cursor-pointer"
                                    >
                                      -
                                    </button>
                                    <input
                                      type="number"
                                      min="1"
                                      value={it.qty}
                                      onChange={(e) => {
                                        const val = parseInt(e.target.value) || 1;
                                        setEditingItems(prev => prev.map((item, i) => i === idx ? { ...item, qty: Math.max(1, val) } : item));
                                      }}
                                      className="w-8 text-center font-bold text-xs border-0 focus:ring-0 p-0 text-slate-900 dark:text-slate-100 bg-transparent font-mono"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingItems(prev => prev.map((item, i) => i === idx ? { ...item, qty: it.qty + 1 } : item));
                                      }}
                                      className="w-5 h-5 flex items-center justify-center bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-800 dark:text-slate-100 font-bold cursor-pointer"
                                    >
                                      +
                                    </button>
                                  </div>

                                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-xs w-16 text-right shrink-0">
                                    {(it.price * it.qty).toLocaleString()}
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingItems(prev => prev.filter((_, i) => i !== idx));
                                    }}
                                    className="text-rose-500 hover:text-rose-700 dark:text-rose-300 p-1 cursor-pointer shrink-0"
                                    title="Remove Item"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>

                            {/* Option to add medicine from dispensary inventory */}
                            {inventory && inventory.length > 0 && (
                              <div className="pt-2 border-t border-slate-100 dark:border-slate-700">
                                <label className="block text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">+ Add Medicine Item</label>
                                <select
                                  onChange={(e) => {
                                    const drugId = e.target.value;
                                    if (!drugId) return;
                                    const found = inventory.find(i => i.id === drugId);
                                    if (found) {
                                      setEditingItems(prev => [
                                        ...prev,
                                        {
                                          id: `ITEM-ADD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                                          description: `${found.name} (Added)`,
                                          type: 'pharmacy',
                                          price: found.unitPrice,
                                          qty: 1
                                        }
                                      ]);
                                    }
                                    e.target.value = '';
                                  }}
                                  defaultValue=""
                                  className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 bg-slate-50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-200 font-sans cursor-pointer focus:outline-emerald-500"
                                >
                                  <option value="" disabled>Select drug to add to bill...</option>
                                  {inventory.map(item => (
                                    <option key={item.id} value={item.id}>
                                      {item.name} — {currency} {item.unitPrice.toLocaleString()} (Stock: {item.dispensaryStock})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            <div className="flex gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingItems.length === 0) {
                                    alert("Invoice must have at least one item.");
                                    return;
                                  }
                                  if (onUpdateInvoiceItems) {
                                    onUpdateInvoiceItems(currentInvoice.id, editingItems);
                                  }
                                  setIsEditingItems(false);
                                }}
                                className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
                              >
                                Save Changes
                              </button>
                              <button
                                type="button"
                                onClick={() => setIsEditingItems(false)}
                                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-lg transition-colors cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Financial Summary Totals */}
                      <div className="space-y-1.5 font-bold text-xs text-slate-800 dark:text-slate-200 pt-1">
                        <div className="flex justify-between">
                          <span className="text-slate-500 dark:text-slate-400">SUBTOTAL BILL:</span>
                          <span>{currency} {currentInvoice.totalAmount.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-emerald-700 dark:text-emerald-300">
                          <span>PAID TO DATE:</span>
                          <span>{currency} {currentInvoice.paidAmount.toLocaleString()}</span>
                        </div>
                        {activeDiscountAmt > 0 && (
                          <div className="flex justify-between text-blue-600">
                            <span>APPLIED WAIVER:</span>
                            <span>- {currency} {activeDiscountAmt.toLocaleString()}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-rose-700 dark:text-rose-300 border-t border-slate-300 dark:border-slate-600 pt-2 text-sm font-mono">
                          <span>REMAINING DUE:</span>
                          <span className="text-base">{currency} {activeNetPayable.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>

                    {/* Part Payment / Installment History Log */}
                    {currentInvoice.paymentHistory && currentInvoice.paymentHistory.length > 0 && (
                      <div className="/ rounded-2xl border border-emerald-100 dark:border-emerald-800/50 p-4 space-y-2">
                        <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs font-mono">
                          <History className="w-4 h-4 text-emerald-600" />
                          <span>Part Payment Installment Audit Trail</span>
                        </div>
                        <div className="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
                          {currentInvoice.paymentHistory.map((inst, idx) => (
                            <div key={inst.id} className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border / text-[11px] flex items-center justify-between font-mono">
                              <div>
                                <span className="font-bold text-slate-800 dark:text-slate-200">Installment #{idx + 1}</span>
                                <p className="text-[10px] text-slate-500 dark:text-slate-400">{inst.date.slice(0, 10)} via {inst.method}</p>
                              </div>
                              <span className="font-bold text-emerald-700 dark:text-emerald-300">+{currency} {inst.amount.toLocaleString()}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column inside Desk: Cashier Settlement Form */}
                  <form onSubmit={handleInvoicePayment} className="space-y-4">
                    
                    {/* Discount Input Area */}
                    <div className="bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="block text-[11px] font-mono font-bold text-gray-700 dark:text-slate-300 uppercase">1. Waiver / Discount</label>
                        <span className="text-[10px] text-gray-400 dark:text-slate-500 font-mono">Optional</span>
                      </div>
                      <div className="flex gap-2 items-center">
                        <div className="relative w-32">
                          <input
                            type="number"
                            placeholder={discountType === 'percent' ? "10" : "500"}
                            value={discountValue}
                            onChange={(e) => setDiscountValue(e.target.value)}
                            className="w-full h-8 text-xs border border-gray-200 dark:border-slate-700 rounded-lg px-2.5 py-1 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-200 focus:outline-purple-500 font-mono font-bold text-center"
                            min="0"
                            max={discountType === 'percent' ? "100" : undefined}
                          />
                          {discountType === 'percent' && (
                            <span className="absolute right-2.5 top-2 text-xs text-gray-400 dark:text-slate-500 font-mono">%</span>
                          )}
                        </div>
                        <div className="flex bg-slate-200/60 rounded-lg p-0.5 border border-slate-300 dark:border-slate-600 shrink-0 h-8">
                          <button
                            type="button"
                            onClick={() => setDiscountType('fixed')}
                            className={`px-2.5 text-xs font-bold rounded-md transition-all cursor-pointer ${discountType === 'fixed' ? 'bg-white dark:bg-slate-800 shadow-xs text-purple-700 dark:text-purple-300' : 'text-gray-500 dark:text-slate-400'}`}
                          >
                            {currency}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDiscountType('percent')}
                            className={`px-2.5 text-xs font-bold rounded-md transition-all cursor-pointer ${discountType === 'percent' ? 'bg-white dark:bg-slate-800 shadow-xs text-purple-700 dark:text-purple-300' : 'text-gray-500 dark:text-slate-400'}`}
                          >
                            %
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Payment Method Selector */}
                    <div>
                      <label className="block text-[11px] font-mono font-bold text-gray-700 dark:text-slate-300 uppercase mb-1.5">2. Payment Method</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="w-full text-xs font-bold border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-emerald-500 cursor-pointer font-sans"
                      >
                        {availablePaymentMethods.map((pm) => (
                          <option key={pm.id} value={pm.name}>
                            {pm.category === 'cash' ? '💵 ' : pm.category === 'mobile_money' ? '📱 ' : pm.category === 'card' ? '💳 ' : pm.category === 'bank_transfer' ? '🏦 ' : pm.category === 'insurance_copay' ? '🛡️ ' : pm.category === 'cheque' ? '📑 ' : '💳 '}
                            {pm.name} {pm.accountNumberOrPhone ? `• ${pm.accountNumberOrPhone}` : ''} {pm.isDefault ? '★ (Default)' : ''}
                          </option>
                        ))}
                      </select>

                      {/* Selected Payment Method Info Card */}
                      {(() => {
                        const selectedPm = availablePaymentMethods.find(p => p.name === paymentMethod);
                        if (!selectedPm) return null;
                        return (
                          <div className="mt-1.5 p-2 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-700/80 text-[11px] space-y-1">
                            {selectedPm.accountNumberOrPhone && (
                              <div className="flex items-center justify-between text-slate-700 dark:text-slate-200 font-mono">
                                <span className="font-semibold text-slate-500 dark:text-slate-400">Account / Merchant:</span>
                                <span className="font-bold bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 select-all">{selectedPm.accountNumberOrPhone}</span>
                              </div>
                            )}
                            {selectedPm.instructions && (
                              <p className="text-slate-500 dark:text-slate-400 italic text-[10px] leading-tight">
                                {selectedPm.instructions}
                              </p>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Reference Code input if required or non-cash */}
                    {(() => {
                      const selectedPm = availablePaymentMethods.find(p => p.name === paymentMethod);
                      const isNonCash = selectedPm ? selectedPm.category !== 'cash' : paymentMethod !== 'Cash';
                      if (isNonCash || selectedPm?.requiresReference) {
                        return (
                          <div>
                            <label className="block text-[11px] font-mono font-bold text-gray-700 dark:text-slate-300 uppercase mb-1">
                              Transaction Reference / Slip # {selectedPm?.requiresReference ? '<span className="text-rose-500">*</span>' : '(Optional)'}
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. MP-84920492 / Slip ID / Auth Code"
                              value={paymentReferenceCode}
                              onChange={(e) => setPaymentReferenceCode(e.target.value)}
                              className="w-full text-xs font-mono font-bold border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-emerald-500"
                            />
                          </div>
                        );
                      }
                      return null;
                    })()}

                    {/* Amount to Pay & Part Payment Toggle */}
                    <div>
                      <label className="block text-[11px] font-mono font-bold text-gray-700 dark:text-slate-300 uppercase mb-1">
                        3. Amount to Pay ({currency})
                      </label>
                      <input
                        type="number"
                        placeholder={`e.g. ${activeNetPayable}`}
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        className="w-full text-sm font-mono font-bold border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-200 focus:outline-emerald-500"
                        min="1"
                        max={activeNetPayable}
                      />
                      {payAmount !== '' && parseFloat(payAmount) < activeNetPayable && (
                        <p className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-300 mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          Processing Part Payment. Remaining balance: {currency} {(activeNetPayable - parseFloat(payAmount)).toLocaleString()}
                        </p>
                      )}
                    </div>

                    {/* Cash Tendered */}
                    <div>
                      <label className="block text-[11px] font-mono font-bold text-gray-700 dark:text-slate-300 uppercase mb-1">4. Cash Tendered / Received ({currency})</label>
                      <input
                        type="number"
                        placeholder="e.g. 5000"
                        value={amountTendered}
                        onChange={(e) => setAmountTendered(e.target.value)}
                        className="w-full text-xs font-mono border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-200 focus:outline-emerald-500"
                        min="0"
                      />
                      
                      {/* Live calculation displays */}
                      {amountTendered && (
                        <div className="mt-2.5 p-3 rounded-xl border text-xs font-mono /">
                          {activeHasShortfall ? (
                            <div className="text-rose-600 flex justify-between font-bold">
                              <span>Cash Shortfall:</span>
                              <span>{currency} {(activeAmountPaidToProcess - activeTendered).toLocaleString()}</span>
                            </div>
                          ) : (
                            <div className="text-emerald-700 dark:text-emerald-300 flex justify-between font-bold">
                              <span>Change Due Back:</span>
                              <span className="text-sm">{currency} {activeChangeDue.toLocaleString()}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={activeHasShortfall}
                      className={`w-full py-3 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        activeHasShortfall 
                          ? 'bg-slate-300 shadow-none cursor-not-allowed' 
                          : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
                      }`}
                    >
                      <CreditCard className="w-4 h-4" />
                      {activeHasShortfall ? 'Cannot Process (Cash Shortfall)' : `Process Settlement (${currency} ${activeAmountPaidToProcess.toLocaleString()})`}
                    </button>
                  </form>
                </div>
              ) : (
                <div className="text-center py-16 / rounded-2xl border border-dashed border-gray-200 dark:border-slate-700 p-8 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 dark:text-emerald-300 mx-auto flex items-center justify-center">
                    <Printer className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-800 dark:text-slate-200 text-sm">Select an Invoice to Process</h4>
                    <p className="text-xs text-gray-500 dark:text-slate-400 max-w-md mx-auto mt-1">
                      Choose an invoice from the waitlist queue to view line items, apply waivers, record full or part payment, convert to Pay Later, or void erroneous entries.
                    </p>
                  </div>
                  {pendingInvoices.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedInvoiceId(pendingInvoices[0].id)}
                      className="mt-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer inline-flex items-center gap-2"
                    >
                      Process First Invoice ({pendingInvoices[0].patientName})
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* SECONDARY QUEUE: Outstanding Patient Bills Waitlist (1/3 width) */}
          <div className="space-y-4 order-2 lg:order-1">
            <div className="bg-white dark:bg-slate-800/90 rounded-2xl border border-gray-200 dark:border-slate-700/80 shadow-xs overflow-hidden">
              <div className="p-4 / dark:bg-emerald-950/60 border-b border-emerald-100 dark:border-emerald-900/60 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-emerald-900 dark:text-emerald-200 font-bold text-xs uppercase font-mono flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Outstanding Waitlist Queue
                  </span>
                  <span className="text-[11px] font-mono font-bold bg-white dark:bg-slate-800 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 shadow-2xs">
                    {pendingInvoices.length} Waiting
                  </span>
                </div>

                {/* Queue Search Box */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" />
                  <input
                    type="text"
                    value={queueSearchQuery}
                    onChange={(e) => setQueueSearchQuery(e.target.value)}
                    placeholder="Search by patient, ID, or service..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  {queueSearchQuery && (
                    <button
                      onClick={() => setQueueSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300 text-xs"
                    >
                      ×
                    </button>
                  )}
                </div>

                {/* Department Filter Chips */}
                <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-thin">
                  <button
                    type="button"
                    onClick={() => setQueueDeptFilter('all')}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                      queueDeptFilter === 'all'
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'bg-white dark:bg-slate-800/80 text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-slate-700 hover:bg-emerald-50 dark:bg-emerald-950/60'
                    }`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setQueueDeptFilter('art')}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                      queueDeptFilter === 'art'
                        ? 'bg-purple-600 text-white shadow-2xs'
                        : 'bg-white dark:bg-slate-800/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 hover:bg-purple-50 dark:bg-purple-950/60'
                    }`}
                  >
                    💜 ART
                  </button>
                  <button
                    type="button"
                    onClick={() => setQueueDeptFilter('fp')}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                      queueDeptFilter === 'fp'
                        ? 'bg-pink-600 text-white shadow-2xs'
                        : 'bg-white dark:bg-slate-800/80 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800 hover:bg-pink-50'
                    }`}
                  >
                    🌸 FP
                  </button>
                  <button
                    type="button"
                    onClick={() => setQueueDeptFilter('opd')}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                      queueDeptFilter === 'opd'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'bg-white dark:bg-slate-800/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:bg-blue-950/60'
                    }`}
                  >
                    🏥 OPD
                  </button>
                </div>
              </div>

              {filteredPendingInvoices.length === 0 ? (
                <div className="p-8 text-center text-gray-400 dark:text-slate-400">
                  <CheckCircle className="w-8 h-8 mx-auto stroke-1 mb-2 text-emerald-500" />
                  <p className="text-xs font-sans">
                    {pendingInvoices.length === 0 ? 'No pending bills waiting settlement.' : 'No invoices match the selected filter.'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-slate-700 max-h-[600px] overflow-y-auto">
                  {filteredPendingInvoices.map((invoice) => {
                    const isSelected = selectedInvoiceId === invoice.id;
                    const pendingAmt = invoice.totalAmount - invoice.paidAmount;
                    const patObj = patients.find(p => p.id === invoice.patientId);
                    const isWaitingAtCashier = patObj?.status === 'waiting_billing';
                    const dept = getInvoiceDept(invoice);

                    return (
                      <div 
                        key={invoice.id} 
                        onClick={() => setSelectedInvoiceId(invoice.id)}
                        className={`p-3.5 transition-all cursor-pointer flex items-center justify-between hover:/  dark:hover:bg-slate-700/60 ${
                          isSelected ? '/  dark:bg-emerald-950/50 border-l-4 border-emerald-600 dark:border-emerald-400 pl-3 shadow-2xs' : ''
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-bold text-xs text-gray-900 dark:text-slate-100">{invoice.patientName}</h4>
                            <span className="text-[9px] bg-slate-100 dark:bg-slate-700 text-gray-600 dark:text-slate-300 px-1.5 py-0.2 rounded font-mono font-bold">
                              {invoice.id}
                            </span>
                            {dept === 'art' && (
                              <span className="text-[8px] bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 px-1.5 py-0.2 rounded font-bold">
                                💜 ART CLINIC
                              </span>
                            )}
                            {dept === 'fp' && (
                              <span className="text-[8px] bg-pink-100 dark:bg-pink-950/80 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800 px-1.5 py-0.2 rounded font-bold">
                                🌸 FAMILY PLANNING
                              </span>
                            )}
                            {dept === 'otc' && (
                              <span className="text-[8px] bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 px-1.5 py-0.2 rounded font-bold">
                                💊 OTC DIRECT
                              </span>
                            )}
                            {invoice.status === 'partial' && (
                              <span className="text-[8px] bg-amber-500 text-white px-1.5 py-0.2 rounded font-bold">
                                PART-PAID
                              </span>
                            )}
                            {isWaitingAtCashier && (
                              <span className="text-[8px] bg-emerald-600 text-white px-1.5 py-0.2 rounded-full font-bold">
                                CASHIER QUEUE
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-gray-500 dark:text-slate-400">
                            Reg ID: <strong className="text-gray-700 dark:text-slate-200">{invoice.patientId}</strong>
                          </p>
                          <p className="text-[10px] text-gray-400 dark:text-slate-400 font-mono">
                            Bill: {currency} {invoice.totalAmount.toLocaleString()} • Paid: {currency} {invoice.paidAmount.toLocaleString()}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="block text-xs font-bold font-mono text-emerald-700 dark:text-emerald-300">
                            {currency} {pendingAmt.toLocaleString()}
                          </span>
                          <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-lg mt-1 transition-all ${
                            isSelected 
                              ? 'bg-emerald-600 text-white' 
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-100 hover:text-emerald-800'
                          }`}>
                            {isSelected ? 'Active' : 'Select'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: Unified Credit Ledger (Insurance Claims Desk + Patient Deferred Credit Accounts) */}
      {(activeTab === 'deferred_bills' || activeTab === 'insurance_claims') && (
        <div className="space-y-6">
          {/* Credit Ledger Top KPI Summary */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700/80 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-700/80 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 flex items-center justify-center font-bold shadow-2xs">
                  <Calendar className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-gray-900 dark:text-slate-100 text-lg leading-tight">Credit Ledger</h3>
                    <span className="text-[11px] font-mono font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-300 px-2.5 py-0.5 rounded-md">
                      Accounts Receivable Hub
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                    Centralized credit desk managing insurance scheme claims, remittances, and patient deferred credit terms (Pay Later).
                  </p>
                </div>
              </div>

              {/* Sub-Tab Navigation Pill Bar */}
              <div className="flex flex-wrap items-center bg-slate-100 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setCreditLedgerSubTab('insurance_claims')}
                  className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                    creditLedgerSubTab === 'insurance_claims'
                      ? 'bg-purple-600 text-white shadow-xs font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Insurance Claims Desk</span>
                  <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    creditLedgerSubTab === 'insurance_claims' ? 'bg-purple-700 text-purple-100' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}>
                    {insuranceInvoicesCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setCreditLedgerSubTab('patient_credit')}
                  className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                    creditLedgerSubTab === 'patient_credit'
                      ? 'bg-blue-600 text-white shadow-xs font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Patient Credit (Pay Later)</span>
                  <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    creditLedgerSubTab === 'patient_credit' ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}>
                    {deferredInvoices.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setCreditLedgerSubTab('aging_summary')}
                  className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                    creditLedgerSubTab === 'aging_summary'
                      ? 'bg-indigo-600 text-white shadow-xs font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Credit Aging & Summary</span>
                </button>
              </div>
            </div>

            {/* High-Level Credit Receivables KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 / dark:bg-slate-900/60">
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-400 block tracking-wider">
                  Total Receivables Exposure
                </span>
                <p className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 mt-1">
                  {currency} {totalCombinedCreditReceivables.toLocaleString()}
                </p>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                  Insurance claims + Patient credit
                </span>
              </div>

              <div className="p-3.5 rounded-xl border border-purple-200 dark:border-purple-900/50 / dark:bg-purple-950/30">
                <span className="text-[10px] uppercase font-bold text-purple-700 dark:text-purple-400 block tracking-wider">
                  Insurance Claims Portfolio
                </span>
                <p className="text-xl font-bold font-mono text-purple-950 dark:text-purple-200 mt-1">
                  {currency} {totalInsuranceReceivables.toLocaleString()}
                </p>
                <span className="text-[10px] text-purple-700 dark:text-purple-300 mt-0.5 block">
                  {insuranceInvoicesList.filter(i => i.claimStatus !== 'settled' && i.claimStatus !== 'rejected').length} pending & submitted claims
                </span>
              </div>

              <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/50 / dark:bg-blue-950/30">
                <span className="text-[10px] uppercase font-bold text-blue-700 dark:text-blue-400 block tracking-wider">
                  Patient Deferred Credit
                </span>
                <p className="text-xl font-bold font-mono text-blue-950 dark:text-blue-200 mt-1">
                  {currency} {totalPatientCreditReceivables.toLocaleString()}
                </p>
                <span className="text-[10px] text-blue-700 dark:text-blue-300 mt-0.5 block">
                  {deferredInvoices.length} active guarantor accounts
                </span>
              </div>

              <div className={`p-3.5 rounded-xl border ${
                overdueDeferredInvoices.length > 0
                  ? 'border-rose-300 dark:border-rose-900/60 /  dark:bg-rose-950/30 text-rose-950 dark:text-rose-100'
                  : 'border-emerald-200 dark:border-emerald-900/50 /  dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100'
              }`}>
                <span className={`text-[10px] uppercase font-bold block tracking-wider ${
                  overdueDeferredInvoices.length > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
                }`}>
                  Overdue Patient Accounts
                </span>
                <p className="text-xl font-bold font-mono mt-1">
                  {overdueDeferredInvoices.length} Overdue
                </p>
                <span className={`text-[10px] mt-0.5 block ${
                  overdueDeferredInvoices.length > 0 ? 'text-rose-700 dark:text-rose-300 font-semibold' : 'text-emerald-700 dark:text-emerald-300'
                }`}>
                  {overdueDeferredInvoices.length > 0 
                    ? `${currency} ${overdueDeferredInvoices.reduce((s, i) => s + (i.totalAmount - i.paidAmount), 0).toLocaleString()} past due date` 
                    : 'All patient credit accounts are on schedule'}
                </span>
              </div>
            </div>
          </div>

          {/* SUB-VIEW 1: Insurance Claims Desk */}
          {creditLedgerSubTab === 'insurance_claims' && (
            <InsuranceClaimsDesk
              invoices={invoices}
              patients={patients}
              transactions={transactions}
              insuranceProviders={insuranceProviders}
              currency={currency}
              clinicName={clinicName}
              onUpdateInvoiceClaimStatus={onUpdateInvoiceClaimStatus}
              onBatchSubmitClaims={onBatchSubmitClaims}
              onAddTransaction={onAddTransaction}
            />
          )}

          {/* SUB-VIEW 2: Patient Credit Accounts (Pay Later) */}
          {creditLedgerSubTab === 'patient_credit' && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700/80 p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-700/80 pb-4">
                <div>
                  <h4 className="font-bold text-gray-900 dark:text-slate-100 text-base">Patient Credit Ledger (Pay Later)</h4>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                    Track client credit terms, due dates, guarantor agreements, and post-treatment balance settlements.
                  </p>
                </div>

                {/* Filters and Search */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" />
                    <input
                      type="text"
                      placeholder="Search patient, ID, guarantor..."
                      value={patientCreditSearch}
                      onChange={(e) => setPatientCreditSearch(e.target.value)}
                      className="pl-8 pr-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-gray-800 dark:text-slate-200 focus:outline-hidden focus:ring-1 focus:ring-blue-500 w-56"
                    />
                    {patientCreditSearch && (
                      <button
                        type="button"
                        onClick={() => setPatientCreditSearch('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300 text-xs"
                      >
                        ×
                      </button>
                    )}
                  </div>

                  <div className="flex items-center bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                    <button
                      type="button"
                      onClick={() => setPatientCreditFilter('all')}
                      className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                        patientCreditFilter === 'all'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setPatientCreditFilter('overdue')}
                      className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                        patientCreditFilter === 'overdue'
                          ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-900 dark:text-rose-200 font-bold shadow-2xs'
                          : 'text-rose-600 dark:text-rose-400 hover:text-rose-800'
                      }`}
                    >
                      Overdue
                    </button>
                    <button
                      type="button"
                      onClick={() => setPatientCreditFilter('current')}
                      className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                        patientCreditFilter === 'current'
                          ? 'bg-white dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 font-bold shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      Current
                    </button>
                  </div>
                </div>
              </div>

              {filteredPatientCreditInvoices.length === 0 ? (
                <div className="p-12 text-center text-gray-400 dark:text-slate-500 / dark:bg-slate-900/40 rounded-2xl border border-dashed border-gray-200 dark:border-slate-700">
                  <CheckCircle className="w-10 h-10 mx-auto text-emerald-500 stroke-1 mb-2" />
                  <p className="text-xs font-sans text-gray-600 dark:text-slate-400">
                    {patientCreditSearch 
                      ? 'No deferred patient credit accounts matched your search filters.' 
                      : 'No active patient credit accounts currently registered. All patients are settled or on immediate payment terms.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredPatientCreditInvoices.map((inv) => {
                    const balance = inv.totalAmount - inv.paidAmount;
                    const today = new Date().toISOString().slice(0, 10);
                    const isOverdue = inv.dueDate && inv.dueDate < today;

                    return (
                      <div 
                        key={inv.id} 
                        className={`/  dark:bg-slate-900/60 border rounded-2xl p-5 space-y-3 font-sans relative transition-all ${
                          isOverdue 
                            ? 'border-rose-200 dark:border-rose-900/50 hover:border-rose-400' 
                            : 'border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-gray-900 dark:text-slate-100 text-sm">{inv.patientName}</h4>
                              <span className="text-[10px] bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 px-2 py-0.5 rounded font-mono font-bold">
                                {inv.id}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 dark:text-slate-400 font-mono mt-0.5">
                              Reg ID: {inv.patientId} • Created: {new Date(inv.createdAt).toLocaleDateString('en-GB')}
                            </p>
                          </div>
                          <span className={`text-xs font-bold font-mono px-2.5 py-1 rounded-lg ${
                            isOverdue 
                              ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800' 
                              : 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300'
                          }`}>
                            {isOverdue ? '⚠️ OVERDUE' : 'PAY LATER'}
                          </span>
                        </div>

                        <div className="border-t border-b border-slate-200 dark:border-slate-700/80 py-2.5 grid grid-cols-2 gap-2 text-xs font-mono">
                          <div>
                            <span className="text-slate-400 dark:text-slate-400 text-[10px] uppercase block">Total Bill</span>
                            <strong className="text-slate-800 dark:text-slate-200">{currency} {inv.totalAmount.toLocaleString()}</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 dark:text-slate-400 text-[10px] uppercase block">Balance Due</span>
                            <strong className="text-rose-700 dark:text-rose-400 text-sm">{currency} {balance.toLocaleString()}</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 dark:text-slate-400 text-[10px] uppercase block">Due Date</span>
                            <strong className={isOverdue ? 'text-rose-700 dark:text-rose-400 font-bold' : 'text-slate-800 dark:text-slate-200'}>
                              {inv.dueDate || 'N/A'}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-400 dark:text-slate-400 text-[10px] uppercase block">Guarantor Contact</span>
                            <strong className="text-slate-800 dark:text-slate-200 truncate block">
                              {inv.guarantorName || 'Self'} ({inv.guarantorPhone || 'N/A'})
                            </strong>
                          </div>
                        </div>

                        {inv.deferredNotes && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 italic">
                            "{inv.deferredNotes}"
                          </p>
                        )}

                        <div className="flex justify-between items-center pt-1">
                          <span className="text-[11px] text-slate-400 dark:text-slate-400">
                            Paid so far: <strong className="text-slate-700 dark:text-slate-300">{currency} {inv.paidAmount.toLocaleString()}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedInvoiceId(inv.id);
                              setActiveTab('pending_bills');
                            }}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 transition-all"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            Settle Credit Balance
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SUB-VIEW 3: Credit Aging & Receivables Analysis */}
          {creditLedgerSubTab === 'aging_summary' && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700/80 p-6 shadow-xs space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-700/80 pb-4">
                <div>
                  <h4 className="font-bold text-gray-900 dark:text-slate-100 text-base flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    Receivables Aging & Scheme Performance Analysis
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                    Credit duration buckets and insurance partner claims reconciliation schedule.
                  </p>
                </div>
              </div>

              {/* Aging Schedule Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl / dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 block">Current (0 - 30 Days)</span>
                  <p className="text-lg font-mono font-bold text-emerald-950 dark:text-emerald-100 mt-1">
                    {currency} {
                      (
                        deferredInvoices.filter(i => {
                          const days = Math.floor((new Date().getTime() - new Date(i.createdAt).getTime()) / (1000 * 60 * 60 * 24));
                          return days <= 30;
                        }).reduce((s, i) => s + (i.totalAmount - i.paidAmount), 0) +
                        insuranceInvoicesList.filter(i => {
                          if (i.claimStatus === 'settled' || i.claimStatus === 'rejected') return false;
                          const days = Math.floor((new Date().getTime() - new Date(i.createdAt).getTime()) / (1000 * 60 * 60 * 24));
                          return days <= 30;
                        }).reduce((s, i) => s + ((i.insuranceClaimAmount || i.totalAmount) - (i.claimSettledAmount || 0)), 0)
                      ).toLocaleString()
                    }
                  </p>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-1 block">Low default risk</span>
                </div>

                <div className="p-4 rounded-xl / dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50">
                  <span className="text-xs font-bold text-blue-800 dark:text-blue-300 block">31 - 60 Days</span>
                  <p className="text-lg font-mono font-bold text-blue-950 dark:text-blue-100 mt-1">
                    {currency} {
                      (
                        deferredInvoices.filter(i => {
                          const days = Math.floor((new Date().getTime() - new Date(i.createdAt).getTime()) / (1000 * 60 * 60 * 24));
                          return days > 30 && days <= 60;
                        }).reduce((s, i) => s + (i.totalAmount - i.paidAmount), 0) +
                        insuranceInvoicesList.filter(i => {
                          if (i.claimStatus === 'settled' || i.claimStatus === 'rejected') return false;
                          const days = Math.floor((new Date().getTime() - new Date(i.createdAt).getTime()) / (1000 * 60 * 60 * 24));
                          return days > 30 && days <= 60;
                        }).reduce((s, i) => s + ((i.insuranceClaimAmount || i.totalAmount) - (i.claimSettledAmount || 0)), 0)
                      ).toLocaleString()
                    }
                  </p>
                  <span className="text-[10px] text-blue-700 dark:text-blue-400 mt-1 block">Remittance follow-up due</span>
                </div>

                <div className="p-4 rounded-xl / dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50">
                  <span className="text-xs font-bold text-amber-800 dark:text-amber-300 block">61 - 90 Days</span>
                  <p className="text-lg font-mono font-bold text-amber-950 dark:text-amber-100 mt-1">
                    {currency} {
                      (
                        deferredInvoices.filter(i => {
                          const days = Math.floor((new Date().getTime() - new Date(i.createdAt).getTime()) / (1000 * 60 * 60 * 24));
                          return days > 60 && days <= 90;
                        }).reduce((s, i) => s + (i.totalAmount - i.paidAmount), 0) +
                        insuranceInvoicesList.filter(i => {
                          if (i.claimStatus === 'settled' || i.claimStatus === 'rejected') return false;
                          const days = Math.floor((new Date().getTime() - new Date(i.createdAt).getTime()) / (1000 * 60 * 60 * 24));
                          return days > 60 && days <= 90;
                        }).reduce((s, i) => s + ((i.insuranceClaimAmount || i.totalAmount) - (i.claimSettledAmount || 0)), 0)
                      ).toLocaleString()
                    }
                  </p>
                  <span className="text-[10px] text-amber-700 dark:text-amber-400 mt-1 block">Escalation required</span>
                </div>

                <div className="p-4 rounded-xl / dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50">
                  <span className="text-xs font-bold text-rose-800 dark:text-rose-300 block">Over 90 Days</span>
                  <p className="text-lg font-mono font-bold text-rose-950 dark:text-rose-100 mt-1">
                    {currency} {
                      (
                        deferredInvoices.filter(i => {
                          const days = Math.floor((new Date().getTime() - new Date(i.createdAt).getTime()) / (1000 * 60 * 60 * 24));
                          return days > 90;
                        }).reduce((s, i) => s + (i.totalAmount - i.paidAmount), 0) +
                        insuranceInvoicesList.filter(i => {
                          if (i.claimStatus === 'settled' || i.claimStatus === 'rejected') return false;
                          const days = Math.floor((new Date().getTime() - new Date(i.createdAt).getTime()) / (1000 * 60 * 60 * 24));
                          return days > 90;
                        }).reduce((s, i) => s + ((i.insuranceClaimAmount || i.totalAmount) - (i.claimSettledAmount || 0)), 0)
                      ).toLocaleString()
                    }
                  </p>
                  <span className="text-[10px] text-rose-700 dark:text-rose-400 mt-1 block">High recovery risk</span>
                </div>
              </div>

              {/* Insurance Providers Reconciliation Table */}
              <div className="space-y-3">
                <h5 className="font-bold text-sm text-gray-800 dark:text-slate-200">
                  Insurance Schemes & Microfinance Provider Portfolio
                </h5>

                <div className="overflow-x-auto border border-gray-200 dark:border-slate-700 rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-900/80 text-gray-600 dark:text-slate-300 font-bold border-b border-gray-200 dark:border-slate-700">
                      <tr>
                        <th className="px-4 py-3">Provider Name</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3 text-center">Total Claims</th>
                        <th className="px-4 py-3 text-right">Total Claimed</th>
                        <th className="px-4 py-3 text-right">Settled Amount</th>
                        <th className="px-4 py-3 text-right">Outstanding Balance</th>
                        <th className="px-4 py-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                      {insuranceProviders.filter(p => p.id !== 'INS-CASH').map(prov => {
                        const provInvoices = insuranceInvoicesList.filter(inv => inv.insuranceProviderId === prov.id);
                        const totalClaimed = provInvoices.reduce((s, inv) => s + (inv.insuranceClaimAmount || inv.totalAmount), 0);
                        const totalSettled = provInvoices.reduce((s, inv) => s + (inv.claimSettledAmount || 0), 0);
                        const outstanding = Math.max(0, totalClaimed - totalSettled);

                        return (
                          <tr key={prov.id} className="hover:/ dark:hover:bg-slate-700/50">
                            <td className="px-4 py-3 font-semibold text-gray-900 dark:text-slate-100">
                              <div className="flex items-center gap-2">
                                <Building2 className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                                <div>
                                  <p>{prov.name}</p>
                                  <p className="text-[10px] text-gray-400 dark:text-slate-500 font-mono">{prov.code}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 capitalize text-gray-600 dark:text-slate-300">
                              {prov.type || 'Insurance'}
                            </td>
                            <td className="px-4 py-3 text-center font-mono font-bold">
                              {provInvoices.length}
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-semibold">
                              {currency} {totalClaimed.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                              {currency} {totalSettled.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-purple-800 dark:text-purple-300 font-bold">
                              {currency} {outstanding.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                                prov.status === 'active' 
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}>
                                {prov.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                      {insuranceProviders.filter(p => p.id !== 'INS-CASH').length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-gray-400 dark:text-slate-500">
                            No external insurance providers configured. Add insurance partners in Clinic Setup.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Consolidated Reports View */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          {/* Header Controls */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700/80 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-600" />
                Consolidated Financial Statement & P&L
              </h3>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                Comprehensive income and expenditure analysis including staff salaries (monthly & locums), recurring overheads, and clinical revenue.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold">
                {(['this_month', 'last_month', 'ytd', 'all'] as const).map((pd) => (
                  <button
                    key={pd}
                    onClick={() => setReportPeriod(pd)}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      reportPeriod === pd ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {pd === 'this_month' ? 'This Month' : pd === 'last_month' ? 'Last Month' : pd === 'ytd' ? 'YTD' : 'All Time'}
                  </button>
                ))}
              </div>

              <Button
                type="button"
                variant="primary"
                onClick={() => setIsPrintReportOpen(true)}
                className="rounded-xl"
              >
                <Download className="w-4 h-4" />
                Print Statement
              </Button>
            </div>
          </div>

          {/* Consolidated Financial Summary Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-gray-200 dark:border-slate-700/80 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold font-mono text-gray-400 dark:text-slate-500 uppercase tracking-wider">Gross Income</span>
                <span className="p-1 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600"><ArrowUpRight className="w-4 h-4" /></span>
              </div>
              <h3 className="font-mono font-bold text-gray-900 dark:text-slate-100 text-2xl">{currency} {repTotalIncome.toLocaleString()}</h3>
              <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">Total revenue collected ({filteredTransactions.filter(t => t.type === 'income').length} transactions)</p>
            </div>

            <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-gray-200 dark:border-slate-700/80 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold font-mono text-gray-400 dark:text-slate-500 uppercase tracking-wider">Gross Overhead & Expenses</span>
                <span className="p-1 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600"><ArrowDownRight className="w-4 h-4" /></span>
              </div>
              <h3 className="font-mono font-bold text-gray-900 dark:text-slate-100 text-2xl">{currency} {repTotalExpense.toLocaleString()}</h3>
              <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">Salaries, utilities, rent & supplies</p>
            </div>

            <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-gray-200 dark:border-slate-700/80 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold font-mono text-gray-400 dark:text-slate-500 uppercase tracking-wider">Net Operating Surplus</span>
                <span className="p-1 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600"><Percent className="w-4 h-4" /></span>
              </div>
              <h3 className={`font-mono font-bold text-2xl ${repNetSurplus >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {currency} {repNetSurplus.toLocaleString()}
              </h3>
              <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">Net profit after all operating expenses</p>
            </div>

            <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-gray-200 dark:border-slate-700/80 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold font-mono text-gray-400 dark:text-slate-500 uppercase tracking-wider">Operating Margin</span>
                <span className="p-1 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-600"><Sparkles className="w-4 h-4" /></span>
              </div>
              <h3 className="font-mono font-bold text-gray-900 dark:text-slate-100 text-2xl">
                {repTotalIncome > 0 && !isNaN(repNetSurplus) ? `${((repNetSurplus / repTotalIncome) * 100).toFixed(1)}%` : '0%'}
              </h3>
              <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">Profitability efficiency percentage</p>
            </div>
          </div>

          {/* Detailed Expense Breakdown vs Revenue Stream */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue Streams */}
            <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-gray-200 dark:border-slate-700/80 shadow-xs space-y-4">
              <h4 className="font-bold text-gray-800 dark:text-slate-200 text-xs uppercase tracking-wider font-mono flex items-center justify-between">
                <span>Revenue Categories Breakdown</span>
                <span className="text-emerald-700 dark:text-emerald-300">{currency} {repTotalIncome.toLocaleString()}</span>
              </h4>

              <div className="space-y-3">
                {[
                  { 
                    label: 'Doctor Consultations', 
                    key: 'consultation', 
                    color: 'bg-blue-600',
                    isClickable: true,
                    actionText: 'View Consultations List'
                  },
                  { label: 'Laboratory Diagnostic Inquiries', key: 'lab', color: 'bg-purple-600' },
                  { label: 'Pharmacy & Drug Sales (Medicines)', key: 'pharmacy', color: 'bg-amber-500' },
                  { label: 'Procedures & Minor Surgeries', key: 'procedures', color: 'bg-rose-500' },
                  { label: 'OPD Registration & Vitals', key: 'registration', color: 'bg-teal-500' },
                  { label: 'Other Clinical Services', key: 'other', color: 'bg-indigo-500' }
                ].map((item) => {
                  const amt = filteredTransactions.filter(t => t.type === 'income' && t.category === item.key).reduce((sum, t) => sum + (t.amount || 0), 0);
                  const rawPct = repTotalIncome > 0 ? (amt / repTotalIncome) * 100 : 0;
                  const pct = isNaN(rawPct) ? 0 : rawPct;
                  
                  if (item.isClickable) {
                    return (
                      <div 
                        key={item.key} 
                        onClick={() => setIsConsultationsModalOpen(true)}
                        className="p-2.5 -mx-2 rounded-xl hover:/ border border-transparent hover:border-blue-200 transition-all cursor-pointer space-y-1.5 group"
                        title="Click to view full list of consultations for this period"
                      >
                        <div className="flex justify-between items-center text-xs font-medium">
                          <div className="flex items-center gap-1.5">
                            <span className="text-blue-900 font-bold group-hover:text-blue-700 dark:text-blue-300">{item.label}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 dark:text-blue-300 font-semibold group-hover:bg-blue-600 group-hover:text-white transition-colors">
                              View List ↗
                            </span>
                          </div>
                          <span className="font-mono font-bold text-gray-900 dark:text-slate-100">{currency} {amt.toLocaleString()} ({pct.toFixed(1)}%)</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                          <div className={`h-full ${item.color} group-hover:bg-blue-700 transition-colors`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={item.key} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-gray-700 dark:text-slate-300">{item.label}</span>
                        <span className="font-mono font-bold text-gray-800 dark:text-slate-200">{currency} {amt.toLocaleString()} ({pct.toFixed(1)}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className={`h-full ${item.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Expense Categories */}
            <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-gray-200 dark:border-slate-700/80 shadow-xs space-y-4">
              <h4 className="font-bold text-gray-800 dark:text-slate-200 text-xs uppercase tracking-wider font-mono flex items-center justify-between">
                <span>Expenditure Categories Breakdown</span>
                <span className="text-rose-700 dark:text-rose-300">{currency} {repTotalExpense.toLocaleString()}</span>
              </h4>

              <div className="space-y-3">
                {[
                  { label: `Staff Salaries (${currency} ${monthlySalaryTotal.toLocaleString()} Monthly / ${currency} ${locumSalaryTotal.toLocaleString()} Locums)`, amt: totalSalaryExpenses, color: 'bg-purple-600' },
                  { label: 'Rent & Facility Lease', amt: rentExpenses, color: 'bg-indigo-600' },
                  { label: 'Utilities (Electricity, Water, Internet)', amt: utilityExpenses, color: 'bg-amber-600' },
                  { label: 'Medical Supplies & Drugs Procurement', amt: supplyExpenses, color: 'bg-emerald-600' },
                  { label: 'Other Operational Expenses & Voids', amt: otherExpenses, color: 'bg-gray-500' }
                ].map((item, idx) => {
                  const rawPct = repTotalExpense > 0 ? (item.amt / repTotalExpense) * 100 : 0;
                  const pct = isNaN(rawPct) ? 0 : rawPct;
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-gray-700 dark:text-slate-300">{item.label}</span>
                        <span className="font-mono font-bold text-gray-800 dark:text-slate-100">{currency} {item.amt.toLocaleString()} ({pct.toFixed(1)}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className={`h-full ${item.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Filtered Financial Audit Ledger Table */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700/80 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-b border-gray-200 dark:border-slate-700 flex justify-between items-center">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-slate-300 font-mono">
                Financial Transaction Ledger ({filteredTransactions.length} records)
              </span>
              <span className="text-[10px] text-gray-500 dark:text-slate-400 font-mono">
                Audit Log for Period
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/70 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-mono uppercase text-[10px]">
                    <th className="p-3 font-bold">Date</th>
                    <th className="p-3 font-bold">Type</th>
                    <th className="p-3 font-bold">Category</th>
                    <th className="p-3 font-bold">Method</th>
                    <th className="p-3 font-bold">Description</th>
                    <th className="p-3 font-bold text-right">Amount</th>
                    <th className="p-3 font-bold text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-700 font-sans">
                  {filteredTransactions.slice().reverse().map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-700/40">
                      <td className="p-3 font-mono text-gray-600 dark:text-slate-400 whitespace-nowrap">{t.date}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase ${
                          t.type === 'income' ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300'
                        }`}>
                          {t.type}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-gray-700 dark:text-slate-300 font-medium capitalize">{t.category}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 whitespace-nowrap">
                          {t.paymentMethod || 'Cash'}
                        </span>
                      </td>
                      <td className="p-3 text-gray-900 dark:text-slate-100 font-medium max-w-md">{t.description}</td>
                      <td className={`p-3 font-mono font-bold text-right whitespace-nowrap ${
                        t.type === 'income' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                      }`}>
                        {t.type === 'income' ? '+' : '-'} {currency} {t.amount.toLocaleString()}
                      </td>
                      <td className="p-3 text-center">
                        <button
                          type="button"
                          onClick={() => setVoidingTxId(t.id)}
                          className="px-2 py-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded border border-rose-200 dark:border-rose-800 cursor-pointer"
                        >
                          Void
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Staff Management and Payroll */}
      {activeTab === 'payroll' && (
        <StaffManagementPayroll
          staffMembers={staffMembers}
          transactions={transactions}
          currency={currency}
          clinicSettings={clinicSettings}
          onAddStaffMember={onAddStaffMember}
          onUpdateStaffMember={onUpdateStaffMember}
          onAddTransaction={onAddTransaction}
        />
      )}

      {/* TAB 3: Overhead Expenses & Recurring Bills Workspace */}
      {activeTab === 'expenses' && (
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700/80 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                Overhead & Recurring Operational Expenses
              </h3>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                Track and disburse scheduled facility overheads (rent, ESCOM electricity, water, internet, security) and log petty cash expenses.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsAddRecOpen(true)}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Recurring Bill
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Scheduled Recurring Bills List */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-gray-900 dark:text-slate-100 text-xs uppercase tracking-wider font-mono flex items-center gap-1.5">
                    <CalendarClock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    Scheduled Operational Bills ({filteredRecurringBills.length})
                  </h4>
                  <p className="text-[11px] text-gray-500 dark:text-slate-400 mt-0.5">
                    Click any bill item to edit the amount, view payment history, or disburse funds.
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-gray-400 dark:text-slate-400 uppercase font-mono block">Cycle Budget</span>
                  <span className="text-xs font-black text-amber-900 dark:text-amber-300 font-mono bg-amber-50 dark:bg-amber-950/80 px-2 py-0.5 rounded border border-amber-200/60 dark:border-amber-900/60">
                    {currency} {totalMonthlyScheduledBudget.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Search & Category Filter Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search scheduled bills by name or notes..."
                    value={billSearchQuery}
                    onChange={(e) => setBillSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-gray-900 dark:text-slate-100 focus:outline-amber-500"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {(['all', 'rent', 'utilities', 'services', 'supplies', 'other'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setBillCategoryFilter(cat)}
                      className={`px-2.5 py-1 text-[11px] rounded-lg font-bold capitalize transition-all cursor-pointer ${
                        billCategoryFilter === cat
                          ? 'bg-amber-600 text-white shadow-2xs'
                          : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* The List of Scheduled Bills */}
              {filteredRecurringBills.length === 0 ? (
                <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-2xl border border-dashed border-gray-200 dark:border-slate-700 text-gray-400 dark:text-slate-500 text-xs font-mono">
                  {billSearchQuery || billCategoryFilter !== 'all' ? (
                    <div>
                      <p>No operational bills match your search criteria.</p>
                      <button
                        type="button"
                        onClick={() => { setBillSearchQuery(''); setBillCategoryFilter('all'); }}
                        className="mt-2 text-xs font-bold text-amber-600 hover:underline cursor-pointer"
                      >
                        Reset search filters
                      </button>
                    </div>
                  ) : (
                    <div>
                      <p>No recurring bills registered yet.</p>
                      <button
                        type="button"
                        onClick={() => setIsAddRecOpen(true)}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-amber-600 hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Register First Recurring Bill
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700/80 shadow-2xs overflow-hidden divide-y divide-gray-100 dark:divide-slate-700">
                  {filteredRecurringBills.map((rec) => {
                    const billHistory = getBillHistory(rec);
                    const isRent = rec.category === 'rent';
                    const isUtilities = rec.category === 'utilities';
                    const isServices = rec.category === 'services';
                    const isSupplies = rec.category === 'supplies';

                    const iconColor = isRent 
                      ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                      : isUtilities 
                      ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                      : isServices 
                      ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                      : isSupplies
                      ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';

                    return (
                      <div
                        key={rec.id}
                        onClick={() => handleOpenBillDetails(rec, 'edit')}
                        className="p-4 hover:bg-amber-50/40 dark:hover:bg-slate-700/40 transition-colors cursor-pointer group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-sans"
                      >
                        {/* Left: Icon & Info */}
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${iconColor}`}>
                            {isRent && <Building2 className="w-5 h-5" />}
                            {isUtilities && <Zap className="w-5 h-5" />}
                            {isServices && <ShieldAlert className="w-5 h-5" />}
                            {isSupplies && <Layers className="w-5 h-5" />}
                            {!isRent && !isUtilities && !isServices && !isSupplies && <Receipt className="w-5 h-5" />}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-bold text-gray-900 dark:text-slate-100 text-sm group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
                                {rec.name}
                              </h4>
                              <span className="text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded capitalize">
                                {rec.category}
                              </span>
                              <span className="text-[10px] font-mono font-semibold bg-amber-100/70 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded capitalize">
                                {rec.frequency}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-gray-500 dark:text-slate-400">
                              <span className="font-mono">
                                Due: <strong>Day {rec.dueDayOfMonth || 1}</strong> of cycle
                              </span>
                              {rec.description && (
                                <span className="truncate max-w-[280px] italic">
                                  • {rec.description}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Middle & Right: Amount, History Count & Quick Actions */}
                        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-3 w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 dark:border-slate-700">
                          {/* Financials & Status */}
                          <div className="text-left sm:text-right">
                            <div className="text-sm font-black text-gray-900 dark:text-slate-100 font-mono">
                              {currency} {rec.estimatedAmount.toLocaleString()}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {rec.lastPaidDate ? (
                                <span className="text-[10px] font-mono font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 px-1.5 py-0.5 rounded flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> Paid: {rec.lastPaidDate}
                                </span>
                              ) : (
                                <span className="text-[10px] font-mono font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/70 px-1.5 py-0.5 rounded">
                                  Due / Unpaid
                                </span>
                              )}
                              <span className="text-[10px] text-gray-400 font-mono hidden sm:inline">
                                ({billHistory.length} paid)
                              </span>
                            </div>
                          </div>

                          {/* Quick Actions */}
                          <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => handleOpenBillDetails(rec, 'history')}
                              title="View Payment History & Receipts"
                              className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                            >
                              <History className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300" />
                              <span className="hidden md:inline">History</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenBillDetails(rec, 'edit')}
                              title="Edit Bill Amount & Settings"
                              className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 text-xs font-bold rounded-xl border border-amber-200 dark:border-amber-800 transition-all flex items-center gap-1 cursor-pointer"
                            >
                              <Edit className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                              <span>Edit Amount</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenBillDetails(rec, 'pay')}
                              title="Settle / Pay Bill Now"
                              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-2xs cursor-pointer flex items-center gap-1 transition-all"
                            >
                              <Wallet className="w-3.5 h-3.5" />
                              <span>Pay</span>
                            </button>

                            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-amber-600 dark:group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all ml-1" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Col: Quick Log Operational Petty Cash Expense */}
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700/80 shadow-xs p-5 space-y-4">
                <div className="flex items-center gap-2 border-b border-gray-100 dark:border-slate-700 pb-3">
                  <DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-slate-100 text-sm">Quick Log Petty Cash</h4>
                    <p className="text-[11px] text-gray-500 dark:text-slate-400">Direct cashier cash disbursement</p>
                  </div>
                </div>

                {expMsg && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 text-xs border border-emerald-100 dark:border-emerald-800 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    {expMsg}
                  </div>
                )}

                <form onSubmit={handleExpenseSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider mb-1 font-mono">Expense Category</label>
                    <select
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value as any)}
                      className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono"
                    >
                      <option value="supplies">Supplies & Clinical Reagents</option>
                      <option value="salary">Staff Allowances / Incidentals</option>
                      <option value="utilities">Utilities & Power</option>
                      <option value="rent">Facility Rent / Premises</option>
                      <option value="services">Security / Waste / Services</option>
                      <option value="other">Other Incidentals</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider mb-1 font-mono">Amount ({currency})</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 15000"
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider mb-1 font-mono">Description / Payee Reference</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Purchased generator fuel / cleaning soap"
                      value={expDesc}
                      onChange={(e) => setExpDesc(e.target.value)}
                      className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center justify-center gap-2 transition-all"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Log Expense Entry
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Recent Overhead & Petty Cash Disbursements Ledger */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700/80 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-b border-gray-200 dark:border-slate-700 flex justify-between items-center">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-slate-300 font-mono flex items-center gap-2">
                <FileText className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                Recent Expense Disbursements & Payments Ledger
              </span>
              <span className="text-[10px] text-gray-500 dark:text-slate-400 font-mono">
                {transactions.filter(t => t.type === 'expense' && !t.isVoided).length} Entries Recorded
              </span>
            </div>

            <div className="divide-y divide-gray-100 dark:divide-slate-700 max-h-[350px] overflow-y-auto">
              {transactions.filter(t => t.type === 'expense' && !t.isVoided).length === 0 ? (
                <div className="p-8 text-center text-gray-400 dark:text-slate-500 text-xs font-mono">
                  No expense disbursements recorded yet.
                </div>
              ) : (
                transactions
                  .filter(t => t.type === 'expense' && !t.isVoided)
                  .slice()
                  .reverse()
                  .map((t) => (
                    <div key={t.id} className="p-3.5 text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/50 font-sans transition-colors">
                      <div className="min-w-0 pr-3">
                        <p className="font-bold text-gray-900 dark:text-slate-100 truncate">{t.description}</p>
                        <p className="text-[10px] text-gray-400 dark:text-slate-400 font-mono mt-0.5">
                          Date: {t.date} • Category: <span className="uppercase font-semibold text-slate-600 dark:text-slate-300">{t.category}</span>
                          {t.referenceId && ` • Ref: ${t.referenceId}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono font-bold text-rose-700 dark:text-rose-400 text-sm">
                          - {currency} {t.amount.toLocaleString()}
                        </span>
                        {onVoidTransaction && (
                          <button
                            type="button"
                            onClick={() => setVoidingTxId(t.id)}
                            title="Void Expense Entry"
                            className="p-1 text-slate-300 hover:text-rose-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: Void Invoice Dialog */}
      {isVoidInvoiceModalOpen && currentInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-100 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2.5 text-rose-600">
                <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-100 dark:border-rose-800">
                  <Ban className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-sm">Void Invoice {currentInvoice.id}</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">Cancel invoice and remove from billing queue</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsVoidInvoiceModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmVoidInvoice} className="space-y-4">
              <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                <p><strong>Patient Name:</strong> {currentInvoice.patientName}</p>
                <p><strong>Total Bill:</strong> {currency} {currentInvoice.totalAmount.toLocaleString()}</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1 font-mono">
                  Reason for Voiding Invoice *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g. Duplicate registration entry, patient departed before service..."
                  value={voidInvoiceReason}
                  onChange={(e) => setVoidInvoiceReason(e.target.value)}
                  className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-rose-500 font-sans"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsVoidInvoiceModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50 dark:bg-slate-900/50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Confirm Void Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Pay Later / Defer Bill Dialog */}
      {isDeferModalOpen && currentInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-100 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2.5 text-blue-600">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-800">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-sm">Convert to Pay Later / Credit</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">Authorize deferred credit payment terms for {currentInvoice.patientName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDeferModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmDeferInvoice} className="space-y-3.5">
              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 dark:border-blue-800 text-xs text-slate-700 dark:text-slate-300 font-mono">
                <p>Outstanding Balance: <strong className="text-blue-800 text-sm">{currency} {(currentInvoice.totalAmount - currentInvoice.paidAmount).toLocaleString()}</strong></p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1 font-mono">
                  Credit Settlement Due Date *
                </label>
                <input
                  type="date"
                  required
                  value={deferDueDate}
                  onChange={(e) => setDeferDueDate(e.target.value)}
                  className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1 font-mono">
                  Guarantor / Employer / Next of Kin Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. John Banda (Employer / Relative)"
                  value={deferGuarantorName}
                  onChange={(e) => setDeferGuarantorName(e.target.value)}
                  className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500 font-sans"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1 font-mono">
                  Guarantor Contact Phone Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. +265 999 123 456"
                  value={deferGuarantorPhone}
                  onChange={(e) => setDeferGuarantorPhone(e.target.value)}
                  className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1 font-mono">
                  Credit Terms & Administrative Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Authorized by Clinic Manager for salary deduction"
                  value={deferNotes}
                  onChange={(e) => setDeferNotes(e.target.value)}
                  className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500 font-sans"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDeferModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50 dark:bg-slate-900/50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  Save Credit Terms
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Void Financial Transaction Dialog */}
      {voidingTxId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-100 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2.5 text-rose-600">
                <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-100 dark:border-rose-800">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-sm">Void Transaction Entry</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">Reverse cash flow log entry and record audit note</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVoidingTxId(null)}
                className="text-gray-400 hover:text-gray-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmVoidTransaction} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1 font-mono">
                  Reason for Voiding Transaction *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g. Cashier computation error, refund issued to patient..."
                  value={voidTxReason}
                  onChange={(e) => setVoidTxReason(e.target.value)}
                  className="w-full text-xs border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-rose-500 font-sans"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVoidingTxId(null)}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50 dark:bg-slate-900/50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Confirm Void Transaction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Direct OTC Medicine Purchase Dialog (No Doctor Consultation) */}
      {isOtcModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl border border-slate-100 dark:border-slate-700 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2.5 text-emerald-700">
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-800">
                  <Pill className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Direct OTC Medicine Purchase</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">Walk-in or Over-The-Counter Sale — No Doctor Consultation Needed</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOtcModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:text-slate-300 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleOtcSubmit} className="space-y-4">
              {/* Patient Type Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Customer / Patient Type</label>
                  <div className="flex bg-white dark:bg-slate-900 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setOtcPatientType('walkin')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                        otcPatientType === 'walkin' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Walk-in Customer
                    </button>
                    <button
                      type="button"
                      onClick={() => setOtcPatientType('existing')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                        otcPatientType === 'existing' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Registered Patient
                    </button>
                  </div>
                </div>

                {otcPatientType === 'walkin' ? (
                  <div>
                    <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Customer Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mary Banda (OTC)"
                      value={otcWalkinName}
                      onChange={(e) => setOtcWalkinName(e.target.value)}
                      className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-emerald-500 font-sans"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Select Patient *</label>
                    <select
                      required
                      value={otcSelectedPatientId}
                      onChange={(e) => setOtcSelectedPatientId(e.target.value)}
                      className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-emerald-500 cursor-pointer font-sans"
                    >
                      <option value="">Choose registered patient...</option>
                      {patients.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.id}) — {p.gender}, {p.age} yrs
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Medicine Selector */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider font-mono">1. Select Medicines from Inventory</label>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{inventory.length} items available in stock</span>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search medicines by name or category..."
                    value={otcSearchQuery}
                    onChange={(e) => setOtcSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 focus:bg-white dark:bg-slate-900 focus:outline-emerald-500 font-sans"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[160px] overflow-y-auto pr-1">
                  {inventory
                    .filter(item => 
                      item.name.toLowerCase().includes(otcSearchQuery.toLowerCase()) ||
                      item.category.toLowerCase().includes(otcSearchQuery.toLowerCase())
                    )
                    .map(item => {
                      const inCart = otcCart.find(c => c.drugId === item.id);
                      return (
                        <div key={item.id} className="p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-300 transition-all flex items-center justify-between text-xs">
                          <div className="min-w-0 pr-2">
                            <p className="font-bold text-slate-800 dark:text-slate-200 truncate">{item.name}</p>
                            <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                              <span>{currency} {item.unitPrice.toLocaleString()}</span>
                              <span>•</span>
                              <span className={item.dispensaryStock > 0 ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-bold'}>
                                Stock: {item.dispensaryStock} {item.unit}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (inCart) {
                                setOtcCart(prev => prev.map(c => c.drugId === item.id ? { ...c, qty: c.qty + 1 } : c));
                              } else {
                                setOtcCart(prev => [
                                  ...prev,
                                  {
                                    drugId: item.id,
                                    drugName: item.name,
                                    qty: 1,
                                    unitPrice: item.unitPrice,
                                    dispensaryStock: item.dispensaryStock
                                  }
                                ]);
                              }
                            }}
                            className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            {inCart ? `Add (${inCart.qty})` : 'Add'}
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* OTC Selected Cart List */}
              <div className="space-y-2 border-t border-slate-100 dark:border-slate-700 pt-3">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider font-mono">2. Selected Medicine Order Cart</label>
                  <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
                    Total: {currency} {otcCart.reduce((sum, c) => sum + c.qty * c.unitPrice, 0).toLocaleString()}
                  </span>
                </div>

                {otcCart.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-400 font-mono">
                    No medicine items added yet. Click "+ Add" on items above.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
                    {otcCart.map((cartItem, idx) => {
                      const isOverStock = cartItem.qty > cartItem.dispensaryStock;
                      return (
                        <div key={`otc-${cartItem.drugId}-${idx}`} className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                          isOverStock ? 'bg-rose-50/70 border-rose-200' : 'bg-slate-50/70 border-slate-200 dark:border-slate-700'
                        }`}>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-slate-800 dark:text-slate-200 truncate">{cartItem.drugName}</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                              Unit Price: {currency} {cartItem.unitPrice.toLocaleString()} • Dispensary Stock: {cartItem.dispensaryStock}
                            </p>
                            {isOverStock && (
                              <span className="text-[10px] text-rose-700 font-bold block mt-0.5">
                                ⚠ Exceeds dispensary stock ({cartItem.dispensaryStock} available)
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-300 rounded-lg p-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const newQty = cartItem.qty - 1;
                                  if (newQty <= 0) {
                                    setOtcCart(prev => prev.filter(c => c.drugId !== cartItem.drugId));
                                  } else {
                                    setOtcCart(prev => prev.map(c => c.drugId === cartItem.drugId ? { ...c, qty: newQty } : c));
                                  }
                                }}
                                className="w-5 h-5 flex items-center justify-center bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded text-slate-800 dark:text-slate-200 font-bold cursor-pointer"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min="1"
                                value={cartItem.qty}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value) || 1;
                                  setOtcCart(prev => prev.map(c => c.drugId === cartItem.drugId ? { ...c, qty: Math.max(1, val) } : c));
                                }}
                                className="w-8 text-center font-bold text-xs border-0 focus:ring-0 p-0 font-mono text-slate-900 dark:text-slate-100"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setOtcCart(prev => prev.map(c => c.drugId === cartItem.drugId ? { ...c, qty: cartItem.qty + 1 } : c));
                                }}
                                className="w-5 h-5 flex items-center justify-center bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded text-slate-800 dark:text-slate-200 font-bold cursor-pointer"
                              >
                                +
                              </button>
                            </div>

                            <span className="font-mono font-bold text-slate-900 dark:text-slate-100 w-16 text-right">
                              {currency} {(cartItem.qty * cartItem.unitPrice).toLocaleString()}
                            </span>

                            <button
                              type="button"
                              onClick={() => setOtcCart(prev => prev.filter(c => c.drugId !== cartItem.drugId))}
                              className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Settlement Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-700">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Settlement Mode</label>
                  <div className="flex bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setOtcIsInstantPayment(true)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                        otcIsInstantPayment ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Instant Pay & Checkout
                    </button>
                    <button
                      type="button"
                      onClick={() => setOtcIsInstantPayment(false)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                        !otcIsInstantPayment ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Pay Later / Deferred
                    </button>
                  </div>
                </div>

                {otcIsInstantPayment && (
                  <div>
                    <label className="block text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Payment Channel</label>
                    <select
                      value={otcPaymentMethod}
                      onChange={(e) => setOtcPaymentMethod(e.target.value)}
                      className="w-full text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-emerald-500 cursor-pointer font-sans"
                    >
                      {availablePaymentMethods.map((pm) => (
                        <option key={pm.id} value={pm.name}>
                          {pm.category === 'cash' ? '💵 ' : pm.category === 'mobile_money' ? '📱 ' : pm.category === 'card' ? '💳 ' : pm.category === 'bank_transfer' ? '🏦 ' : pm.category === 'insurance_copay' ? '🛡️ ' : pm.category === 'cheque' ? '📑 ' : '💳 '}
                          {pm.name} {pm.accountNumberOrPhone ? `(${pm.accountNumberOrPhone})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsOtcModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50 dark:bg-slate-900/50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={otcCart.length === 0}
                  className={`px-5 py-2 rounded-xl text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                    otcCart.length > 0 
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Complete OTC Purchase ({currency} {otcCart.reduce((sum, c) => sum + c.qty * c.unitPrice, 0).toLocaleString()})</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: Register New Staff Member */}
      {isAddStaffOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-100 dark:border-slate-700">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2 text-purple-700">
                <UserPlus className="w-5 h-5" />
                <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Register Staff Member</h3>
              </div>
              <button type="button" onClick={() => setIsAddStaffOpen(false)} className="text-gray-400 hover:text-gray-600 dark:text-slate-300">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddStaffSubmit} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Arthur Pendelton / Nurse Brenda"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Designation / Role</label>
                  <select
                    value={newStaffRole}
                    onChange={(e) => setNewStaffRole(e.target.value)}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                  >
                    <option value="Clinical Officer">Clinical Officer</option>
                    <option value="Medical Doctor">Medical Doctor</option>
                    <option value="Registered Nurse">Registered Nurse</option>
                    <option value="Lab Technician">Lab Technician</option>
                    <option value="Pharmacy Technician">Pharmacy Technician</option>
                    <option value="Cashier">Cashier / Receptionist</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Department</label>
                  <input
                    type="text"
                    value={newStaffDept}
                    onChange={(e) => setNewStaffDept(e.target.value)}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Compensation Type *</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setNewStaffType('monthly')}
                    className={`flex-1 py-2 rounded-xl font-bold border transition-all cursor-pointer ${
                      newStaffType === 'monthly' ? 'bg-purple-600 text-white border-purple-600' : 'bg-slate-50 dark:bg-slate-900/50 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    💼 Monthly Salaried
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewStaffType('locum_daily')}
                    className={`flex-1 py-2 rounded-xl font-bold border transition-all cursor-pointer ${
                      newStaffType === 'locum_daily' ? 'bg-amber-600 text-white border-amber-600' : 'bg-slate-50 dark:bg-slate-900/50 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    ⏱️ Locum Daily Rate
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">
                    {newStaffType === 'monthly' ? 'Base Monthly Salary *' : 'Daily Locum Shift Rate *'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-400 font-mono font-bold text-xs">{currency}</span>
                    <input
                      type="number"
                      required
                      placeholder={newStaffType === 'monthly' ? '350000' : '20000'}
                      value={newStaffBaseRate}
                      onChange={(e) => setNewStaffBaseRate(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl pl-12 p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+265..."
                    value={newStaffPhone}
                    onChange={(e) => setNewStaffPhone(e.target.value)}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsAddStaffOpen(false)}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs"
                >
                  Save Staff Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: Process Locum Shift Payout */}
      {locumModal.isOpen && locumModal.staff && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-100 dark:border-slate-700">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2 text-amber-700">
                <Clock className="w-5 h-5" />
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Process Locum Shift Payout</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">{locumModal.staff.name} ({locumModal.staff.role})</p>
                </div>
              </div>
              <button type="button" onClick={() => setLocumModal({ isOpen: false, staff: null, daysWorked: '1', customRate: '', notes: '', updateDefaultRate: false })} className="text-gray-400 hover:text-gray-600 dark:text-slate-300">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLocumPayoutSubmit} className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-12 gap-3 items-end">
                <div className="col-span-7">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono text-[11px]">Daily Locum Rate ({currency}) *</label>
                  <input
                    type="number"
                    required
                    value={locumModal.customRate}
                    onChange={(e) => setLocumModal({ ...locumModal, customRate: e.target.value })}
                    className="w-full h-8 text-xs border border-gray-200 dark:border-slate-700 rounded-lg px-2.5 py-1 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold focus:outline-purple-500"
                  />
                </div>

                <div className="col-span-5">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono text-[11px]">Shifts/Days (1-31) *</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    required
                    value={locumModal.daysWorked}
                    onChange={(e) => setLocumModal({ ...locumModal, daysWorked: e.target.value })}
                    className="w-full h-8 text-xs border border-gray-200 dark:border-slate-700 rounded-lg px-2 py-1 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold text-center focus:outline-purple-500"
                  />
                </div>
              </div>

              <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 text-slate-800 dark:text-slate-200 rounded-xl font-mono flex justify-between items-center">
                <span className="text-emerald-900 font-medium">Total Calculated Payout:</span>
                <strong className="text-emerald-700 text-lg font-bold">
                  {currency} {(() => {
                    const days = parseInt(locumModal.daysWorked) || 0;
                    const rate = parseFloat(locumModal.customRate) || 0;
                    const tot = days * rate;
                    return (isNaN(tot) ? 0 : tot).toLocaleString();
                  })()}
                </strong>
              </div>

              <div className="flex items-center gap-2 bg-amber-50/60 p-2.5 rounded-xl border border-amber-200/80">
                <input
                  type="checkbox"
                  id="updateDefaultLocumRate"
                  checked={locumModal.updateDefaultRate}
                  onChange={(e) => setLocumModal({ ...locumModal, updateDefaultRate: e.target.checked })}
                  className="rounded text-amber-600 focus:ring-amber-500 cursor-pointer w-4 h-4"
                />
                <label htmlFor="updateDefaultLocumRate" className="text-xs text-amber-900 font-medium cursor-pointer">
                  Save {currency} {parseFloat(locumModal.customRate) || 0} as {locumModal.staff.name}'s default rate
                </label>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Shift Notes / Duty Period</label>
                <input
                  type="text"
                  placeholder="e.g. Weekend night shifts coverage (July 24-26)"
                  value={locumModal.notes}
                  onChange={(e) => setLocumModal({ ...locumModal, notes: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setLocumModal({ isOpen: false, staff: null, daysWorked: '1', customRate: '', notes: '', updateDefaultRate: false })}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  Disburse & Record Payout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 7: Disburse Monthly Salary */}
      {monthlySalaryModal.isOpen && monthlySalaryModal.staff && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-100 dark:border-slate-700">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2 text-purple-700">
                <Wallet className="w-5 h-5" />
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Disburse Monthly Salary</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">{monthlySalaryModal.staff.name} ({monthlySalaryModal.staff.role})</p>
                </div>
              </div>
              <button type="button" onClick={() => setMonthlySalaryModal({ isOpen: false, staff: null, customAmount: '', monthRef: '', updateDefaultRate: false })} className="text-gray-400 hover:text-gray-600 dark:text-slate-300">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleMonthlySalarySubmit} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Monthly Salary Amount ({currency}) *</label>
                <input
                  type="number"
                  required
                  value={monthlySalaryModal.customAmount}
                  onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, customAmount: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold text-base focus:outline-purple-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Salary Period / Month Reference *</label>
                <input
                  type="text"
                  required
                  value={monthlySalaryModal.monthRef}
                  onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, monthRef: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold"
                />
              </div>

              <div className="flex items-center gap-2 bg-purple-50/60 p-2.5 rounded-xl border border-purple-200/80">
                <input
                  type="checkbox"
                  id="updateDefaultMonthlyRate"
                  checked={monthlySalaryModal.updateDefaultRate}
                  onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, updateDefaultRate: e.target.checked })}
                  className="rounded text-purple-600 focus:ring-purple-500 cursor-pointer w-4 h-4"
                />
                <label htmlFor="updateDefaultMonthlyRate" className="text-xs text-purple-900 font-medium cursor-pointer">
                  Update default monthly contract rate for {monthlySalaryModal.staff.name}
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setMonthlySalaryModal({ isOpen: false, staff: null, customAmount: '', monthRef: '', updateDefaultRate: false })}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  Confirm Payout ({currency} {(parseFloat(monthlySalaryModal.customAmount) || 0).toLocaleString()})
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6B: Edit Staff Member & Rates */}
      {editStaffModal.isOpen && editStaffModal.staff && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-100 dark:border-slate-700">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
                <Edit className="w-5 h-5 text-purple-600" />
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Edit Staff Member & Rates</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">{editStaffModal.staff.id}</p>
                </div>
              </div>
              <button type="button" onClick={() => setEditStaffModal({ isOpen: false, staff: null, name: '', role: '', type: 'monthly', baseRate: '', phone: '', department: '' })} className="text-gray-400 hover:text-gray-600 dark:text-slate-300">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditStaffSubmit} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Full Name *</label>
                <input
                  type="text"
                  required
                  value={editStaffModal.name}
                  onChange={(e) => setEditStaffModal({ ...editStaffModal, name: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Designation / Role</label>
                  <input
                    type="text"
                    required
                    value={editStaffModal.role}
                    onChange={(e) => setEditStaffModal({ ...editStaffModal, role: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Department</label>
                  <input
                    type="text"
                    value={editStaffModal.department}
                    onChange={(e) => setEditStaffModal({ ...editStaffModal, department: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Compensation Type *</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditStaffModal({ ...editStaffModal, type: 'monthly' })}
                    className={`flex-1 py-2 rounded-xl font-bold border transition-all cursor-pointer ${
                      editStaffModal.type === 'monthly' ? 'bg-purple-600 text-white border-purple-600' : 'bg-slate-50 dark:bg-slate-900/50 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    💼 Monthly Salaried
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditStaffModal({ ...editStaffModal, type: 'locum_daily' })}
                    className={`flex-1 py-2 rounded-xl font-bold border transition-all cursor-pointer ${
                      editStaffModal.type === 'locum_daily' ? 'bg-amber-600 text-white border-amber-600' : 'bg-slate-50 dark:bg-slate-900/50 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    ⏱️ Locum Daily Rate
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">
                    {editStaffModal.type === 'monthly' ? 'Base Monthly Salary *' : 'Daily Locum Rate *'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-400 font-mono font-bold text-xs">{currency}</span>
                    <input
                      type="number"
                      required
                      value={editStaffModal.baseRate}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, baseRate: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl pl-12 p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Phone Number</label>
                  <input
                    type="text"
                    value={editStaffModal.phone}
                    onChange={(e) => setEditStaffModal({ ...editStaffModal, phone: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditStaffModal({ isOpen: false, staff: null, name: '', role: '', type: 'monthly', baseRate: '', phone: '', department: '' })}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <Button
                  type="submit"
                  variant="primary"
                  className="rounded-xl"
                >
                  Update Staff Record
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 8: Register Recurring Overhead Expense */}
      {isAddRecOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-200 dark:border-slate-700">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                <CalendarClock className="w-5 h-5" />
                <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Register Recurring Expense</h3>
              </div>
              <button type="button" onClick={() => setIsAddRecOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddRecurringSubmit} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Obligation Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ESCOM Electricity Bill / Facility Rent"
                  value={newRecName}
                  onChange={(e) => setNewRecName(e.target.value)}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Category</label>
                  <select
                    value={newRecCat}
                    onChange={(e: any) => setNewRecCat(e.target.value)}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                  >
                    <option value="rent">Facility Rent</option>
                    <option value="utilities">ESCOM / Utilities</option>
                    <option value="services">Security / Services</option>
                    <option value="supplies">Supplies / Gas</option>
                    <option value="other">Other Overhead</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Frequency</label>
                  <select
                    value={newRecFreq}
                    onChange={(e: any) => setNewRecFreq(e.target.value)}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="weekly">Weekly</option>
                    <option value="annual">Annual</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Estimated Amount *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-400 font-mono font-bold text-xs">{currency}</span>
                    <input
                      type="number"
                      required
                      placeholder="150000"
                      value={newRecAmount}
                      onChange={(e) => setNewRecAmount(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl pl-12 p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Due Day of Month</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={newRecDueDay}
                    onChange={(e) => setNewRecDueDay(e.target.value)}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Vendor / Account Reference</label>
                <input
                  type="text"
                  placeholder="e.g. Account # 10928374 / Meter # 3719"
                  value={newRecDesc}
                  onChange={(e) => setNewRecDesc(e.target.value)}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsAddRecOpen(false)}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  Save Recurring Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 9: Scheduled Operational Bill Dossier (Edit Amount, View History, Settle) */}
      {selectedBillForDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl border border-gray-200 dark:border-slate-700 my-6 font-sans">
            {/* Header */}
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                  <CalendarClock className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">{selectedBillForDetail.name}</h3>
                    <span className="text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded">
                      {selectedBillForDetail.id}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-slate-400 capitalize">
                    {selectedBillForDetail.category} • {selectedBillForDetail.frequency} • Due Day {selectedBillForDetail.dueDayOfMonth || 1}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setSelectedBillForDetail(null); setBillActionFeedback(null); }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick KPI Bar */}
            {(() => {
              const history = getBillHistory(selectedBillForDetail);
              const totalDisbursed = history.reduce((sum, t) => sum + t.amount, 0);
              return (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-100 dark:border-slate-700 text-xs font-mono">
                  <div>
                    <span className="text-[10px] text-gray-400 dark:text-slate-400 block uppercase">Scheduled Budget</span>
                    <strong className="text-amber-900 dark:text-amber-300 text-sm font-bold">
                      {currency} {selectedBillForDetail.estimatedAmount.toLocaleString()}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 dark:text-slate-400 block uppercase">Total Disbursed</span>
                    <strong className="text-gray-900 dark:text-slate-100 text-sm font-bold">
                      {currency} {totalDisbursed.toLocaleString()}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 dark:text-slate-400 block uppercase">Disbursements</span>
                    <strong className="text-gray-900 dark:text-slate-100 text-sm font-bold">
                      {history.length} settlements
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 dark:text-slate-400 block uppercase">Last Settlement</span>
                    <span className="text-emerald-700 dark:text-emerald-300 font-semibold text-xs block truncate">
                      {selectedBillForDetail.lastPaidDate || 'Not yet recorded'}
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Feedback Alert if any */}
            {billActionFeedback && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-200 text-xs border border-emerald-200 dark:border-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="font-medium">{billActionFeedback}</span>
              </div>
            )}

            {/* Tabs Navigation */}
            <div className="flex border-b border-gray-200 dark:border-slate-700 gap-2">
              <button
                type="button"
                onClick={() => setBillDetailTab('edit')}
                className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                  billDetailTab === 'edit'
                    ? 'border-amber-600 text-amber-700 dark:text-amber-400'
                    : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'
                }`}
              >
                <Edit className="w-3.5 h-3.5" />
                Edit Amount & Details
              </button>

              <button
                type="button"
                onClick={() => setBillDetailTab('history')}
                className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                  billDetailTab === 'history'
                    ? 'border-amber-600 text-amber-700 dark:text-amber-400'
                    : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                Disbursement History ({getBillHistory(selectedBillForDetail).length})
              </button>

              <button
                type="button"
                onClick={() => setBillDetailTab('pay')}
                className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                  billDetailTab === 'pay'
                    ? 'border-amber-600 text-amber-700 dark:text-amber-400'
                    : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                Pay & Settle Bill
              </button>
            </div>

            {/* TAB CONTENT 1: EDIT AMOUNT & DETAILS */}
            {billDetailTab === 'edit' && (
              <form onSubmit={handleSaveBillEdits} className="space-y-4 text-xs font-sans">
                {/* Primary: Budget / Estimated Amount Focus */}
                <div className="p-3.5 bg-amber-50/70 dark:bg-amber-950/40 rounded-xl border border-amber-200/80 dark:border-amber-900/60 space-y-1.5">
                  <label className="block font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider font-mono text-[11px]">
                    Scheduled / Estimated Amount ({currency}) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-amber-700 dark:text-amber-400 font-mono font-bold text-sm">
                      {currency}
                    </span>
                    <input
                      type="number"
                      required
                      value={editBillAmount}
                      onChange={(e) => setEditBillAmount(e.target.value)}
                      placeholder="e.g. 350000"
                      className="w-full border border-amber-300 dark:border-amber-700 rounded-xl pl-16 pr-3 py-2.5 bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 font-mono font-bold text-lg focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>
                  <p className="text-[10px] text-amber-800 dark:text-amber-400 italic">
                    This amount is the default recurring charge expected every {selectedBillForDetail.frequency} billing cycle.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 dark:text-slate-300 uppercase mb-1 font-mono text-[11px]">
                      Bill Obligation Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={editBillName}
                      onChange={(e) => setEditBillName(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 dark:text-slate-300 uppercase mb-1 font-mono text-[11px]">
                      Category
                    </label>
                    <select
                      value={editBillCategory}
                      onChange={(e: any) => setEditBillCategory(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 capitalize"
                    >
                      <option value="rent">Facility Rent / Lease</option>
                      <option value="utilities">ESCOM Electricity / Water Utilities</option>
                      <option value="services">Security / Waste / Services</option>
                      <option value="supplies">Supplies / Gas / Reagents</option>
                      <option value="other">Other Overhead</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 dark:text-slate-300 uppercase mb-1 font-mono text-[11px]">
                      Payment Frequency
                    </label>
                    <select
                      value={editBillFrequency}
                      onChange={(e: any) => setEditBillFrequency(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 capitalize"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="weekly">Weekly</option>
                      <option value="annual">Annual</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 dark:text-slate-300 uppercase mb-1 font-mono text-[11px]">
                      Scheduled Due Day of Month
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={editBillDueDay}
                      onChange={(e) => setEditBillDueDay(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 dark:text-slate-300 uppercase mb-1 font-mono text-[11px]">
                    Vendor / Account / Meter Reference Notes
                  </label>
                  <input
                    type="text"
                    value={editBillDesc}
                    onChange={(e) => setEditBillDesc(e.target.value)}
                    placeholder="e.g. Landlord Account # 9812-4819 / ESCOM Meter # 839210"
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                  />
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={handleDeleteBill}
                    className="px-3 py-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl font-bold flex items-center gap-1.5 transition-all text-xs cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Bill
                  </button>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedBillForDetail(null)}
                      className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl font-bold hover:bg-gray-50 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      Save Changes
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* TAB CONTENT 2: PAYMENT & DISBURSEMENT HISTORY */}
            {billDetailTab === 'history' && (
              <div className="space-y-4">
                {(() => {
                  const history = getBillHistory(selectedBillForDetail);
                  const totalSpent = history.reduce((sum, t) => sum + t.amount, 0);

                  if (history.length === 0) {
                    return (
                      <div className="p-8 text-center bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-dashed border-gray-200 dark:border-slate-700 space-y-3">
                        <History className="w-8 h-8 text-gray-400 mx-auto" />
                        <div>
                          <h4 className="font-bold text-gray-800 dark:text-slate-200 text-sm">No Payment Records Found</h4>
                          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                            No expense disbursements have been logged for "{selectedBillForDetail.name}" yet.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setBillDetailTab('pay')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          Record First Settlement
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs font-mono p-3 bg-amber-50/60 dark:bg-amber-950/40 rounded-xl border border-amber-200/60 dark:border-amber-900/60">
                        <span className="text-amber-950 dark:text-amber-200 font-bold">
                          {history.length} Payment Settlements Logged
                        </span>
                        <span className="text-amber-900 dark:text-amber-300 font-black">
                          Total Paid: {currency} {totalSpent.toLocaleString()}
                        </span>
                      </div>

                      <div className="max-h-[300px] overflow-y-auto divide-y divide-gray-100 dark:divide-slate-700 border border-gray-200 dark:border-slate-700 rounded-xl">
                        {history.slice().reverse().map((t) => (
                          <div key={t.id} className="p-3 text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                            <div className="min-w-0 pr-3">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-gray-900 dark:text-slate-100">{t.description}</span>
                                <span className="text-[10px] font-mono font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.5 rounded">
                                  Completed
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 mt-0.5 text-[10px] text-gray-500 dark:text-slate-400 font-mono">
                                <span>Date: <strong>{t.date}</strong></span>
                                {t.paymentMethod && <span>• Method: <strong>{t.paymentMethod}</strong></span>}
                                {t.referenceId && <span>• Ref: <strong>{t.referenceId}</strong></span>}
                              </div>
                            </div>

                            <div className="text-right shrink-0 font-mono">
                              <span className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                                {currency} {t.amount.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-end pt-2">
                        <button
                          type="button"
                          onClick={() => setBillDetailTab('pay')}
                          className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          Record Another Settlement
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* TAB CONTENT 3: PAY & SETTLE BILL */}
            {billDetailTab === 'pay' && (
              <form onSubmit={handleSettleFromDetail} className="space-y-4 text-xs font-sans">
                <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-100 dark:border-slate-700 text-xs">
                  <p className="text-gray-600 dark:text-slate-300">
                    Recording a settlement will disburse the specified amount from cash/bank reserves, log the expense in the general financial ledger, and record this date in the bill's payment history.
                  </p>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 dark:text-slate-300 uppercase mb-1 font-mono text-[11px]">
                    Actual Settlement Amount ({currency}) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-gray-400 font-mono font-bold text-sm">
                      {currency}
                    </span>
                    <input
                      type="number"
                      required
                      value={settleAmount}
                      onChange={(e) => setSettleAmount(e.target.value)}
                      placeholder={selectedBillForDetail.estimatedAmount.toString()}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl pl-16 pr-3 py-2.5 bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 font-mono font-bold text-lg focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 dark:text-slate-300 uppercase mb-1 font-mono text-[11px]">
                      Payment Method
                    </label>
                    <select
                      value={settleMethod}
                      onChange={(e: any) => setSettleMethod(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                    >
                      <option value="Bank Transfer">Bank Transfer / EFT</option>
                      <option value="Cash">Cash (Petty Cash)</option>
                      <option value="Airtel Money">Airtel Money</option>
                      <option value="TNM Mpamba">TNM Mpamba</option>
                      <option value="Card">Debit / Credit Card</option>
                      <option value="Microfinance Insurance">Microfinance Insurance / Direct Claim</option>
                      <option value="Cheque">Cheque</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 dark:text-slate-300 uppercase mb-1 font-mono text-[11px]">
                      Bank / Receipt / Meter Reference #
                    </label>
                    <input
                      type="text"
                      value={settleRef}
                      onChange={(e) => setSettleRef(e.target.value)}
                      placeholder="e.g. BT-928374 / Meter Token # 1029"
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 dark:text-slate-300 uppercase mb-1 font-mono text-[11px]">
                    Settlement Remarks / Payee Details
                  </label>
                  <input
                    type="text"
                    value={settleNotes}
                    onChange={(e) => setSettleNotes(e.target.value)}
                    placeholder="e.g. Paid August monthly building rent to landlord"
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setSelectedBillForDetail(null)}
                    className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl font-bold hover:bg-gray-50 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Wallet className="w-4 h-4" />
                    Disburse & Record Payment
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL 9b: Pay Recurring Bill (Quick Action) */}
      {payRecModal.isOpen && payRecModal.item && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-200 dark:border-slate-700">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                <Wallet className="w-5 h-5" />
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Pay & Settle Recurring Bill</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">{payRecModal.item.name}</p>
                </div>
              </div>
              <button type="button" onClick={() => setPayRecModal({ isOpen: false, item: null, amount: '', notes: '' })} className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePayRecurringSubmit} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Actual Settlement Amount ({currency}) *</label>
                <input
                  type="number"
                  required
                  value={payRecModal.amount}
                  onChange={(e) => setPayRecModal({ ...payRecModal, amount: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold text-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1 font-mono">Receipt / Payment Reference</label>
                <input
                  type="text"
                  placeholder="e.g. Paid via Bank Transfer Ref: BT92837"
                  value={payRecModal.notes}
                  onChange={(e) => setPayRecModal({ ...payRecModal, notes: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setPayRecModal({ isOpen: false, item: null, amount: '', notes: '' })}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  Record Settlement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 10: Print Consolidated Financial Statement */}
      {isPrintReportOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full p-8 space-y-6 shadow-2xl border border-slate-200 dark:border-slate-700 my-8">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <PrintHeader
                  settings={clinicSettings}
                  documentTitle="CONSOLIDATED FINANCIAL STATEMENT"
                  docNumber={`REP-${new Date().getFullYear()}-${reportPeriod.toUpperCase()}`}
                  docDate={new Date().toLocaleDateString('en-GB')}
                />
              </div>
              <button type="button" onClick={() => setIsPrintReportOpen(false)} className="text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300 ml-4">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 p-4 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-mono">
              <div>
                <span className="text-gray-400 dark:text-slate-500 block uppercase">Total Gross Income</span>
                <strong className="text-emerald-700 dark:text-emerald-400 text-base">{currency} {repTotalIncome.toLocaleString()}</strong>
              </div>
              <div>
                <span className="text-gray-400 dark:text-slate-500 block uppercase">Total Operating Expenses</span>
                <strong className="text-rose-700 dark:text-rose-400 text-base">{currency} {repTotalExpense.toLocaleString()}</strong>
              </div>
              <div>
                <span className="text-gray-400 dark:text-slate-500 block uppercase">Net Operating Surplus</span>
                <strong className={`text-base ${repNetSurplus >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                  {currency} {repNetSurplus.toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="space-y-3 text-xs font-sans">
              <h4 className="font-bold text-gray-800 dark:text-slate-200 uppercase tracking-wider font-mono border-b border-gray-100 dark:border-slate-700 pb-1">
                Income & Revenue Stream Breakdown
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono">
                {[
                  { label: 'Doctor Consultations:', key: 'consultation' },
                  { label: 'Laboratory Diagnostics:', key: 'lab' },
                  { label: 'Pharmacy & Medicines:', key: 'pharmacy' },
                  { label: 'Procedures & Surgeries:', key: 'procedures' },
                  { label: 'OPD Registration & Vitals:', key: 'registration' },
                  { label: 'Other Clinical Revenue:', key: 'other' }
                ].map(item => {
                  const amt = filteredTransactions.filter(t => t.type === 'income' && t.category === item.key).reduce((sum, t) => sum + (t.amount || 0), 0);
                  return (
                    <div key={item.key} className="flex justify-between p-2 bg-slate-50 dark:bg-slate-900/50 rounded">
                      <span className="text-gray-600 dark:text-slate-400">{item.label}</span>
                      <strong className="text-emerald-700 dark:text-emerald-400">{currency} {amt.toLocaleString()}</strong>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 text-xs font-sans">
              <h4 className="font-bold text-gray-800 dark:text-slate-200 uppercase tracking-wider font-mono border-b border-gray-100 dark:border-slate-700 pb-1">
                Expenditure Summary
              </h4>
              <div className="grid grid-cols-2 gap-2 font-mono">
                <div className="flex justify-between p-2 bg-slate-50 dark:bg-slate-900/50 rounded">
                  <span className="text-gray-700 dark:text-slate-300">Monthly Salaried Staff:</span>
                  <strong className="text-gray-900 dark:text-slate-100">{currency} {monthlySalaryTotal.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between p-2 bg-slate-50 dark:bg-slate-900/50 rounded">
                  <span className="text-gray-700 dark:text-slate-300">Locum Daily Shift Payments:</span>
                  <strong className="text-gray-900 dark:text-slate-100">{currency} {locumSalaryTotal.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between p-2 bg-slate-50 dark:bg-slate-900/50 rounded">
                  <span className="text-gray-700 dark:text-slate-300">Facility Rent & Leases:</span>
                  <strong className="text-gray-900 dark:text-slate-100">{currency} {rentExpenses.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between p-2 bg-slate-50 dark:bg-slate-900/50 rounded">
                  <span className="text-gray-700 dark:text-slate-300">Utilities (ESCOM/Water/Net):</span>
                  <strong className="text-gray-900 dark:text-slate-100">{currency} {utilityExpenses.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between p-2 bg-slate-50 dark:bg-slate-900/50 rounded">
                  <span className="text-gray-700 dark:text-slate-300">Medical Supplies Procurement:</span>
                  <strong className="text-gray-900 dark:text-slate-100">{currency} {supplyExpenses.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between p-2 bg-slate-50 dark:bg-slate-900/50 rounded">
                  <span className="text-gray-700 dark:text-slate-300">Incidentals & Other Expenses:</span>
                  <strong className="text-gray-900 dark:text-slate-100">{currency} {otherExpenses.toLocaleString()}</strong>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setIsPrintReportOpen(false)}
                className="px-4 py-2 border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl text-xs font-bold transition-all"
              >
                Close Preview
              </button>
              <Button
                type="button"
                variant="primary"
                onClick={() => window.print()}
                className="rounded-xl"
              >
                <Download className="w-4 h-4" />
                Print / Save PDF
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Finance Consultations in Selected Period Modal */}
      <FinanceConsultationsModal
        isOpen={isConsultationsModalOpen}
        onClose={() => setIsConsultationsModalOpen(false)}
        consultations={consultations}
        patients={patients}
        invoices={invoices}
        transactions={transactions}
        selectedPeriod={reportPeriod}
        onChangePeriod={(p) => setReportPeriod(p)}
        currency={currency}
        clinicName={clinicName}
      />

      {/* Payment Receipt Print Modal (auto-opens after payment) */}
      <PaymentReceiptModal
        isOpen={printReceiptInvoice !== null}
        onClose={() => {
          setPrintReceiptInvoice(null);
          setPrintReceiptIsDeferred(false);
        }}
        invoice={printReceiptInvoice}
        patient={printReceiptInvoice ? patients.find(p => p.id === printReceiptInvoice.patientId) || null : null}
        clinicSettings={clinicSettings}
        currency={currency}
        paymentMethod={printReceiptPaymentMethod}
        isDeferredAgreement={printReceiptIsDeferred}
      />

    </div>
  );
}
