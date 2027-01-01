import React, { useState, useMemo, useEffect } from 'react';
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
  CashierShift,
  StaffUser,
  DEFAULT_PAYMENT_METHODS
} from '../types';
import { PrintHeader } from './ClinicLogo';
import FinanceConsultationsModal from './FinanceConsultationsModal';
import StaffManagementPayroll from './StaffManagementPayroll';
import InsuranceClaimsDesk from './InsuranceClaimsDesk';
import PaymentReceiptModal from './PaymentReceiptModal';
import { Button } from './ui';
import { mergeLabCatalog } from '../utils/labCatalog';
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
  ArrowRight,
  FlaskConical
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
  cashierShifts?: CashierShift[];
  currentUser?: StaffUser | null;
  onOpenCashierShift?: (openingFloat: number, notes?: string) => void;
  onCloseCashierShift?: (
    shiftId: string,
    reconciliation: {
      countedCash: number;
      expectedCash: number;
      cashSalesTotal: number;
      mobileMoneyTotal: number;
      cardTotal: number;
      insuranceTotal: number;
      otherTotal: number;
      paymentsCount: number;
      notes?: string;
    }
  ) => void;
  onPayInvoice: (invoiceId: string, amountPaid: number, discountAmount?: number, paymentMethod?: string, waiverReason?: string) => void;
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
  onCreateDirectOtcOrder?: (
    patientId: string,
    patientName: string,
    medicineItems: { drugId: string; drugName: string; qty: number; unitPrice: number }[],
    labItems: { testName: string; unitPrice: number }[],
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
  cashierShifts = [],
  currentUser,
  clinicSettings,
  onOpenCashierShift,
  onCloseCashierShift,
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
  onCreateDirectOtcOrder,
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
  const [queueMode, setQueueMode] = useState<'waiting' | 'receipts'>('waiting');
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
  const [showPartPaymentBox, setShowPartPaymentBox] = useState(false);

  // Robust checkout states
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [discountValue, setDiscountValue] = useState('');
  const [waiverReason, setWaiverReason] = useState('');
  const [amountTendered, setAmountTendered] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>(() => defaultMethodName);
  const [paymentReferenceCode, setPaymentReferenceCode] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [itemEditError, setItemEditError] = useState('');

  // Cashier Shift Reconciliation modal state
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [shiftOpeningFloat, setShiftOpeningFloat] = useState('0');
  const [shiftCountedCash, setShiftCountedCash] = useState('');
  const [shiftNotes, setShiftNotes] = useState('');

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

  // 5. Direct OTC Medicine & Lab Order Modal State (No Consultation Required)
  const [isOtcModalOpen, setIsOtcModalOpen] = useState(false);
  const [otcCatalogTab, setOtcCatalogTab] = useState<'medicines' | 'labs'>('medicines');
  const [otcPatientType, setOtcPatientType] = useState<'walkin' | 'existing'>('walkin');
  const [otcSelectedPatientId, setOtcSelectedPatientId] = useState('');
  const [otcWalkinName, setOtcWalkinName] = useState('OTC Walk-in Customer');
  const [otcWalkinPhone, setOtcWalkinPhone] = useState('');
  const [otcCart, setOtcCart] = useState<{ drugId: string; drugName: string; qty: number; unitPrice: number; dispensaryStock: number }[]>([]);
  const [otcLabCart, setOtcLabCart] = useState<{ testName: string; unitPrice: number }[]>([]);
  const [otcSearchQuery, setOtcSearchQuery] = useState('');
  const [otcIsInstantPayment, setOtcIsInstantPayment] = useState(true);
  const [otcPaymentMethod, setOtcPaymentMethod] = useState<string>(() => defaultMethodName);
  const [otcSuccessMsg, setOtcSuccessMsg] = useState('');
  const [otcError, setOtcError] = useState('');

  const availableOtcLabs = useMemo(() => {
    return mergeLabCatalog(clinicSettings?.customLabTests).map((test) => ({
      name: test.name,
      price: test.price,
    }));
  }, [clinicSettings?.customLabTests]);

  const otcOrderTotal = useMemo(() => {
    const medsSum = otcCart.reduce((sum, c) => sum + c.qty * c.unitPrice, 0);
    const labsSum = otcLabCart.reduce((sum, l) => sum + l.unitPrice, 0);
    return medsSum + labsSum;
  }, [otcCart, otcLabCart]);

  const handleOtcSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOtcError('');
    if (otcCart.length === 0 && otcLabCart.length === 0) {
      setOtcError('Please add at least one medicine or laboratory test to the OTC order.');
      return;
    }

    let pId = '';
    let pName = '';

    if (otcPatientType === 'existing') {
      if (!otcSelectedPatientId) {
        setOtcError('Please select a registered patient.');
        return;
      }
      const p = patients.find(pat => pat.id === otcSelectedPatientId);
      pId = otcSelectedPatientId;
      pName = p ? p.name : 'Registered Patient';
    } else {
      if (!otcWalkinName.trim()) {
        setOtcError('Please enter the walk-in customer name.');
        return;
      }
      pName = otcWalkinName.trim();
    }

    const medItemsPayload = otcCart.map(c => ({
      drugId: c.drugId,
      drugName: c.drugName,
      qty: c.qty,
      unitPrice: c.unitPrice
    }));

    if (onCreateDirectOtcOrder) {
      onCreateDirectOtcOrder(
        pId,
        pName,
        medItemsPayload,
        otcLabCart,
        otcIsInstantPayment,
        otcPaymentMethod
      );
    } else if (onCreateDirectMedicineSale && medItemsPayload.length > 0) {
      onCreateDirectMedicineSale(
        pId,
        pName,
        medItemsPayload,
        otcIsInstantPayment,
        otcPaymentMethod
      );
    }

    const successText =
      otcCart.length > 0 && otcLabCart.length > 0
        ? `OTC order billed for ${pName}. Lab tests sent to laboratory and medicines queued at pharmacy.`
        : otcLabCart.length > 0
        ? `OTC lab order billed for ${pName}. Sent directly to laboratory (no consultation).`
        : `OTC medicine sale billed for ${pName}. Sent to pharmacy for dispensation.`;

    setOtcSuccessMsg(successText);
    setTimeout(() => setOtcSuccessMsg(''), 4000);

    setIsOtcModalOpen(false);
    setOtcCart([]);
    setOtcLabCart([]);
    setOtcSearchQuery('');
    setOtcWalkinName('OTC Walk-in Customer');
  };

  // Invoices list filters
  const pendingInvoices = invoices.filter(
    invoice => (invoice.status === 'unpaid' || invoice.status === 'partial') && invoice.billingReady !== false
  );
  const collectingConsolidatedBills = invoices.filter(
    invoice => invoice.billingReady === false && invoice.status !== 'voided' && invoice.status !== 'paid'
  ).length;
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

  const processSettlement = (mode: 'full' | 'partial') => {
    setCheckoutError('');
    if (!selectedInvoiceId) return;

    const invoice = invoices.find(i => i.id === selectedInvoiceId);
    if (!invoice) return;

    const remainingToPay = Math.max(0, invoice.totalAmount - invoice.paidAmount);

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

    if (discountAmt > 0 && !waiverReason.trim()) {
      setCheckoutError('Please enter a reason for the waiver before recording payment.');
      return;
    }

    const selectedPm = availablePaymentMethods.find(p => p.name === paymentMethod);
    if (selectedPm?.requiresReference && !paymentReferenceCode.trim()) {
      setCheckoutError(`Please enter the transaction reference or slip number for ${paymentMethod}.`);
      return;
    }

    const netPayable = Math.max(0, remainingToPay - discountAmt);
    const amt = mode === 'full' ? netPayable : (parseFloat(payAmount) || 0);

    if (netPayable > 0 && amt <= 0) {
      setCheckoutError('Please enter a positive payment amount.');
      return;
    }

    if (amt > netPayable) {
      setCheckoutError(`Maximum remaining payment after waiver is ${currency} ${netPayable.toLocaleString()}.`);
      return;
    }

    const isPartial = amt < netPayable;
    const refText = paymentReferenceCode.trim() ? ` [Ref: ${paymentReferenceCode.trim()}]` : '';

    onPayInvoice(selectedInvoiceId, amt, discountAmt, paymentMethod, discountAmt > 0 ? waiverReason.trim() : undefined);

    onAddTransaction({
      type: 'income',
      category: invoice.items[0]?.type || 'consultation',
      amount: amt,
      paymentMethod,
      referenceId: invoice.id,
      description: `${isPartial ? 'Part Payment' : 'Full Payment'} via ${paymentMethod}${refText} for Invoice ${invoice.id} - ${invoice.patientName}${discountAmt > 0 ? ` (with ${currency} ${discountAmt.toLocaleString()} waiver: ${waiverReason.trim()})` : ''}`
    });

    const updatedInvoice: Invoice = {
      ...invoice,
      paidAmount: (invoice.paidAmount || 0) + amt,
      discountAmount: (invoice.discountAmount || 0) + discountAmt,
      waiverReason: discountAmt > 0 ? waiverReason.trim() : invoice.waiverReason
    };
    setPrintReceiptInvoice(updatedInvoice);
    setPrintReceiptPaymentMethod(paymentMethod);
    setPrintReceiptIsDeferred(false);

    setPayAmount('');
    setShowPartPaymentBox(false);
    setDiscountValue('');
    setWaiverReason('');
    setAmountTendered('');
    setPaymentReferenceCode('');
    setPaymentMethod(defaultMethodName);
    setSelectedInvoiceId(null);
  };

  const handleInvoicePayment = (e: React.FormEvent) => {
    e.preventDefault();
    processSettlement(showPartPaymentBox && payAmount !== '' ? 'partial' : 'full');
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
    if (inv.department && ['art', 'fp', 'otc', 'opd'].includes(inv.department)) {
      return inv.department;
    }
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

  const getDeptLabel = (dept: 'art' | 'fp' | 'otc' | 'opd') => {
    if (dept === 'art') return 'ART';
    if (dept === 'fp') return 'Family planning';
    if (dept === 'otc') return 'OTC';
    return 'OPD';
  };

  const formatElapsed = (iso?: string) => {
    if (!iso) return 'Just now';
    const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ${mins % 60}m ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };

  // Sort waiting queue oldest first (matches Improved Billing queue policy)
  const sortedPendingInvoices = useMemo(() => {
    return [...pendingInvoices].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [pendingInvoices]);

  const todayIso = new Date().toISOString().slice(0, 10);

  // Today's settled receipts for fallback view when waitlist is empty or toggled
  const todayReceiptsInvoices = useMemo(() => {
    return invoices
      .filter(inv => {
        if (inv.status === 'voided' || inv.paidAmount <= 0) return false;
        const paidDate = (inv.paidAt || inv.paymentHistory?.[inv.paymentHistory.length - 1]?.date || inv.createdAt || '').slice(0, 10);
        return paidDate === todayIso || inv.status === 'paid';
      })
      .sort((a, b) => new Date(b.paidAt || b.createdAt).getTime() - new Date(a.paidAt || a.createdAt).getTime());
  }, [invoices, todayIso]);

  const isShowingReceipts = queueMode === 'receipts' || sortedPendingInvoices.length === 0;
  const baseQueueList = isShowingReceipts ? todayReceiptsInvoices : sortedPendingInvoices;

  const deptCounts = useMemo(() => {
    const counts = { all: baseQueueList.length, art: 0, fp: 0, opd: 0, otc: 0 };
    for (const inv of baseQueueList) {
      counts[getInvoiceDept(inv)] += 1;
    }
    return counts;
  }, [baseQueueList]);

  const filteredQueueInvoices = useMemo(() => {
    return baseQueueList.filter(inv => {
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
  }, [baseQueueList, queueDeptFilter, queueSearchQuery]);

  // Auto-select oldest waiting invoice (or first receipt when queue is empty)
  useEffect(() => {
    if (activeTab !== 'pending_bills') return;
    if (selectedInvoiceId && invoices.some(i => i.id === selectedInvoiceId && i.status !== 'voided')) {
      return;
    }
    if (sortedPendingInvoices.length > 0) {
      setSelectedInvoiceId(sortedPendingInvoices[0].id);
    } else if (todayReceiptsInvoices.length > 0) {
      setSelectedInvoiceId(todayReceiptsInvoices[0].id);
    }
  }, [activeTab, selectedInvoiceId, invoices, sortedPendingInvoices, todayReceiptsInvoices]);

  const selectInvoice = (id: string) => {
    setSelectedInvoiceId(id);
    setPayAmount('');
    setShowPartPaymentBox(false);
    setDiscountValue('');
    setWaiverReason('');
    setAmountTendered('');
    setPaymentReferenceCode('');
    setCheckoutError('');
    setItemEditError('');
    setIsEditingItems(false);
  };

  // Top KPI live metrics
  const todayIncomeMetrics = useMemo(() => {
    const todayTrxs = activeIncomeTrxs.filter(t => (t.date || '').slice(0, 10) === todayIso);
    const total = todayTrxs.reduce((s, t) => s + t.amount, 0);
    let cashTotal = 0;
    let mobileTotal = 0;
    let cardTotal = 0;
    let otherTotal = 0;
    for (const t of todayTrxs) {
      const methodRaw = (t.paymentMethod || t.description || '').toLowerCase();
      if (methodRaw.includes('airtel') || methodRaw.includes('mpamba') || methodRaw.includes('mobile')) {
        mobileTotal += t.amount;
      } else if (methodRaw.includes('card') || methodRaw.includes('pos')) {
        cardTotal += t.amount;
      } else if (methodRaw.includes('bank') || methodRaw.includes('cheque') || methodRaw.includes('insurance') || methodRaw.includes('copay')) {
        otherTotal += t.amount;
      } else {
        cashTotal += t.amount;
      }
    }
    const parts: string[] = [];
    if (cashTotal > 0) parts.push(`Cash ${currency} ${cashTotal.toLocaleString()}`);
    if (mobileTotal > 0) parts.push(`Mobile ${currency} ${mobileTotal.toLocaleString()}`);
    if (cardTotal > 0) parts.push(`Card ${currency} ${cardTotal.toLocaleString()}`);
    if (otherTotal > 0) parts.push(`Other ${currency} ${otherTotal.toLocaleString()}`);
    return {
      total,
      count: todayTrxs.length,
      summary: todayTrxs.length === 0
        ? 'No collections recorded yet today'
        : `${todayTrxs.length} ${todayTrxs.length === 1 ? 'payment' : 'payments'}${parts.length > 0 ? ` · ${parts.slice(0, 2).join(' · ')}` : ''}`
    };
  }, [activeIncomeTrxs, todayIso, currency]);

  const totalPendingOutstanding = useMemo(() => {
    return pendingInvoices.reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
  }, [pendingInvoices]);

  const creditMeta = useMemo(() => {
    const openInsurance = insuranceInvoicesList.filter(i => i.claimStatus !== 'settled' && i.claimStatus !== 'rejected');
    const allCredit = [...deferredInvoices, ...openInsurance];
    let oldestDays = 0;
    for (const inv of allCredit) {
      const days = Math.max(0, Math.floor((Date.now() - new Date(inv.createdAt).getTime()) / (1000 * 60 * 60 * 24)));
      if (days > oldestDays) oldestDays = days;
    }
    return {
      accountsCount: allCredit.length,
      oldestDays
    };
  }, [deferredInvoices, insuranceInvoicesList]);

  const activeShift = useMemo(() => {
    return cashierShifts.find(s => s.status === 'open') || null;
  }, [cashierShifts]);

  const activeShiftLiveStats = useMemo(() => {
    if (!activeShift) {
      return {
        cashSalesTotal: 0,
        mobileMoneyTotal: 0,
        cardTotal: 0,
        insuranceTotal: 0,
        otherTotal: 0,
        paymentsCount: 0,
        expectedCash: 0
      };
    }
    const openedTime = new Date(activeShift.openedAt).getTime();
    let cashSalesTotal = 0;
    let mobileMoneyTotal = 0;
    let cardTotal = 0;
    let insuranceTotal = 0;
    let otherTotal = 0;
    let paymentsCount = 0;

    for (const inv of invoices) {
      if (inv.status === 'voided' || !inv.paymentHistory) continue;
      for (const ph of inv.paymentHistory) {
        if (new Date(ph.date).getTime() >= openedTime) {
          paymentsCount += 1;
          const m = (ph.method || 'Cash').toLowerCase();
          if (m.includes('airtel') || m.includes('mpamba') || m.includes('mobile')) {
            mobileMoneyTotal += ph.amount;
          } else if (m.includes('card') || m.includes('pos')) {
            cardTotal += ph.amount;
          } else if (m.includes('insurance') || m.includes('copay')) {
            insuranceTotal += ph.amount;
          } else if (m.includes('bank') || m.includes('cheque')) {
            otherTotal += ph.amount;
          } else {
            cashSalesTotal += ph.amount;
          }
        }
      }
    }

    return {
      cashSalesTotal,
      mobileMoneyTotal,
      cardTotal,
      insuranceTotal,
      otherTotal,
      paymentsCount,
      expectedCash: Number(activeShift.openingFloat || 0) + cashSalesTotal
    };
  }, [activeShift, invoices]);

  const insuranceInvoicesCount = useMemo(() => {
    return invoices.filter(inv => {
      const hasInsurance = (inv.insuranceProviderId && inv.insuranceProviderId !== 'INS-CASH') ||
        (inv.insuranceClaimAmount && inv.insuranceClaimAmount > 0) ||
        (inv.claimStatus && inv.claimStatus !== 'not_applicable');
      return hasInsurance && inv.status !== 'voided';
    }).length;
  }, [invoices]);

  const currentInvoice = invoices.find(i => i.id === selectedInvoiceId) || null;
  const invoicePatient = currentInvoice ? (
    patients.find(p => p.id === currentInvoice.patientId) || {
      id: currentInvoice.patientId || 'N/A',
      name: currentInvoice.patientName || 'Client',
      age: 0,
      gender: 'Other' as const,
      phone: 'N/A',
      address: '',
      registeredAt: currentInvoice.createdAt,
      status: 'waiting_billing' as const
    }
  ) : null;

  // Real-time payment calculation definitions
  const invoiceBalance = currentInvoice ? Math.max(0, currentInvoice.totalAmount - currentInvoice.paidAmount) : 0;
  const currentDiscountVal = parseFloat(discountValue) || 0;
  const computedDiscountAmt = discountType === 'percent'
    ? Math.round((currentDiscountVal / 100) * invoiceBalance)
    : currentDiscountVal;
  const activeDiscountAmt = Math.min(invoiceBalance, Math.max(0, computedDiscountAmt));
  const activeNetPayable = Math.max(0, invoiceBalance - activeDiscountAmt);

  const activeAmountPaidToProcess = showPartPaymentBox && payAmount !== ''
    ? Math.max(0, parseFloat(payAmount) || 0)
    : activeNetPayable;
  const activeTendered = parseFloat(amountTendered) || 0;
  const activeChangeDue = Math.max(0, activeTendered - activeAmountPaidToProcess);
  const activeHasShortfall = activeTendered > 0 && activeTendered < activeAmountPaidToProcess;

  const isCreditLedgerActive = activeTab === 'deferred_bills' || activeTab === 'insurance_claims';
  const isExpensesActive = activeTab === 'expenses' || activeTab === 'recurring';

  return (
    <div className="space-y-5 text-[#1a1d33] dark:text-[#e8eaf6]">
      {/* Sub-navigation bar matching Improved Billing template */}
      <div className="flex items-center justify-between gap-3 flex-wrap border-b border-[#d9dcee] dark:border-[#2c3262]">
        <div className="flex items-center gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('pending_bills')}
            className={`min-h-[44px] px-4 py-2.5 text-[13.5px] font-semibold border-b-2 -mb-px whitespace-nowrap transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'pending_bills'
                ? 'border-[#5b3fd0] dark:border-[#c4b5fd] text-[#1a1d33] dark:text-[#e8eaf6]'
                : 'border-transparent text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
            }`}
          >
            <span>Billing &amp; POS</span>
            <span className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums border ${
              activeTab === 'pending_bills'
                ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-[#c4b5fd] border-[#c4b5fd]/50 dark:border-[#5b3fd0]'
                : 'bg-[#f0f2fa] dark:bg-[#1b2141] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'
            }`}>
              {pendingInvoices.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('deferred_bills'); setSelectedInvoiceId(null); }}
            className={`min-h-[44px] px-4 py-2.5 text-[13.5px] font-semibold border-b-2 -mb-px whitespace-nowrap transition-colors cursor-pointer flex items-center gap-2 ${
              isCreditLedgerActive
                ? 'border-[#5b3fd0] dark:border-[#c4b5fd] text-[#1a1d33] dark:text-[#e8eaf6]'
                : 'border-transparent text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
            }`}
          >
            <span>Credit Ledger</span>
            <span className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums border ${
              isCreditLedgerActive
                ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-[#c4b5fd] border-[#c4b5fd]/50 dark:border-[#5b3fd0]'
                : 'bg-[#f0f2fa] dark:bg-[#1b2141] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'
            }`}>
              {insuranceInvoicesCount + deferredInvoices.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('expenses'); setSelectedInvoiceId(null); }}
            className={`min-h-[44px] px-4 py-2.5 text-[13.5px] font-semibold border-b-2 -mb-px whitespace-nowrap transition-colors cursor-pointer flex items-center gap-2 ${
              isExpensesActive
                ? 'border-[#5b3fd0] dark:border-[#c4b5fd] text-[#1a1d33] dark:text-[#e8eaf6]'
                : 'border-transparent text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
            }`}
          >
            <span>Overhead Expenses</span>
            <span className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums border ${
              isExpensesActive
                ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-[#c4b5fd] border-[#c4b5fd]/50 dark:border-[#5b3fd0]'
                : 'bg-[#f0f2fa] dark:bg-[#1b2141] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'
            }`}>
              {recurringExpenses.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('reports'); setSelectedInvoiceId(null); }}
            className={`min-h-[44px] px-4 py-2.5 text-[13.5px] font-semibold border-b-2 -mb-px whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'reports'
                ? 'border-[#5b3fd0] dark:border-[#c4b5fd] text-[#1a1d33] dark:text-[#e8eaf6]'
                : 'border-transparent text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
            }`}
          >
            Financial Reports
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('payroll'); setSelectedInvoiceId(null); }}
            className={`min-h-[44px] px-4 py-2.5 text-[13.5px] font-semibold border-b-2 -mb-px whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'payroll'
                ? 'border-[#5b3fd0] dark:border-[#c4b5fd] text-[#1a1d33] dark:text-[#e8eaf6]'
                : 'border-transparent text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-[#e8eaf6]'
            }`}
          >
            Staff &amp; Payroll
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsOtcModalOpen(true);
            setOtcError('');
            setOtcCart([]);
            setOtcLabCart([]);
            setOtcCatalogTab('medicines');
            setOtcSearchQuery('');
          }}
          className="bg-[#7c5cf0] hover:bg-[#6a48e6] text-white font-bold text-[13.5px] min-h-[44px] px-[18px] rounded-[10px] mb-2 cursor-pointer flex items-center gap-2 shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Direct OTC sale &amp; lab</span>
        </button>
      </div>

      {collectingConsolidatedBills > 0 && (
        <div className="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-slate-800 px-3 py-2 text-xs text-amber-900 dark:text-amber-200" role="status">
          {collectingConsolidatedBills} consolidated {collectingConsolidatedBills === 1 ? 'bill is' : 'bills are'} still collecting station charges and cannot be settled yet.
        </div>
      )}

      {otcSuccessMsg && (
        <div className="p-3 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-medium flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            {otcSuccessMsg}
          </span>
          <button type="button" onClick={() => setOtcSuccessMsg('')} className="text-emerald-700 dark:text-emerald-300 hover:underline text-xs font-semibold cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* 4 Top KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-xl px-4 py-3.5">
          <div className="text-[11.5px] text-[#4a5072] dark:text-[#b4bad6]">Collected today</div>
          <div className="text-[22px] font-bold text-[#1a1d33] dark:text-[#e8eaf6] mt-1 tabular-nums">
            {currency} {todayIncomeMetrics.total.toLocaleString()}
          </div>
          <div className="text-[11.5px] text-[#4a5072] dark:text-[#b4bad6] mt-1 tabular-nums truncate">
            {todayIncomeMetrics.summary}
          </div>
        </div>

        <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-xl px-4 py-3.5">
          <div className="text-[11.5px] text-[#4a5072] dark:text-[#b4bad6]">Waiting to pay</div>
          <div className="text-[22px] font-bold text-[#1a1d33] dark:text-[#e8eaf6] mt-1 tabular-nums">
            {pendingInvoices.length} {pendingInvoices.length === 1 ? 'bill' : 'bills'}
          </div>
          <div className="text-[11.5px] text-[#4a5072] dark:text-[#b4bad6] mt-1 tabular-nums">
            {currency} {totalPendingOutstanding.toLocaleString()} outstanding
          </div>
        </div>

        <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-xl px-4 py-3.5">
          <div className="text-[11.5px] text-[#4a5072] dark:text-[#b4bad6]">Credit owed</div>
          <div className="text-[22px] font-bold text-[#1a1d33] dark:text-[#e8eaf6] mt-1 tabular-nums">
            {currency} {totalCombinedCreditReceivables.toLocaleString()}
          </div>
          <div className="text-[11.5px] text-[#4a5072] dark:text-[#b4bad6] mt-1 tabular-nums">
            {creditMeta.accountsCount} {creditMeta.accountsCount === 1 ? 'account' : 'accounts'} ·{' '}
            {creditMeta.accountsCount === 0 ? 'none overdue' : `oldest ${creditMeta.oldestDays} ${creditMeta.oldestDays === 1 ? 'day' : 'days'}`}
          </div>
        </div>

        <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-xl px-4 py-3.5">
          <div className="text-[11.5px] text-[#4a5072] dark:text-[#b4bad6]">Cashier shift</div>
          <div className="text-[22px] font-bold text-[#1a1d33] dark:text-[#e8eaf6] mt-1 tabular-nums">
            {activeShift
              ? `Open since ${new Date(activeShift.openedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
              : 'No open shift'}
          </div>
          <div className="text-[11.5px] mt-1">
            <button
              type="button"
              onClick={() => {
                setShiftCountedCash(activeShift ? String(activeShiftLiveStats.expectedCash) : '');
                setShiftNotes('');
                setIsShiftModalOpen(true);
              }}
              className="text-[#5b3fd0] dark:text-[#c4b5fd] font-semibold hover:underline cursor-pointer"
            >
              {activeShift ? 'Close shift & reconcile' : 'Open cashier shift'}
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: Main 2-Column Billing & POS Split */}
      {activeTab === 'pending_bills' && (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)] gap-5 items-start">
          {/* LEFT PANEL: Waiting to pay / Today's receipts */}
          <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-xl overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[#d9dcee] dark:border-[#2c3262] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
                  {isShowingReceipts ? "Today's receipts" : 'Waiting to pay'}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
                    {baseQueueList.length} {isShowingReceipts ? 'receipts' : 'waiting'}
                  </span>
                  {sortedPendingInvoices.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setQueueMode(queueMode === 'waiting' ? 'receipts' : 'waiting')}
                      className="text-[11.5px] font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer"
                    >
                      {queueMode === 'waiting' ? 'Receipts' : 'Waitlist'}
                    </button>
                  )}
                </div>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#4a5072] dark:text-[#b4bad6] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={queueSearchQuery}
                  onChange={(e) => setQueueSearchQuery(e.target.value)}
                  placeholder="Search by patient, ID or service"
                  className="w-full min-h-[38px] pl-8 pr-7 py-1.5 text-[13px] rounded-lg border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] placeholder:text-[#4a5072] dark:placeholder:text-[#b4bad6]/70 focus:outline-none focus:border-[#5b3fd0] dark:focus:border-[#c4b5fd]"
                />
                {queueSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setQueueSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {([
                  { key: 'all', label: `All ${deptCounts.all}` },
                  { key: 'art', label: `ART ${deptCounts.art}` },
                  { key: 'fp', label: `Family planning ${deptCounts.fp}` },
                  { key: 'opd', label: `OPD ${deptCounts.opd}` },
                  ...(deptCounts.otc > 0 ? [{ key: 'otc' as const, label: `OTC ${deptCounts.otc}` }] : [])
                ] satisfies Array<{ key: 'all' | 'art' | 'fp' | 'opd' | 'otc'; label: string }>).map(f => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setQueueDeptFilter(f.key)}
                    className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[12px] font-semibold border transition-colors cursor-pointer tabular-nums ${
                      queueDeptFilter === f.key
                        ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white border-[#5b3fd0] dark:border-[#c4b5fd]'
                        : 'bg-white dark:bg-[#151a33] text-[#4a5072] dark:text-[#b4bad6] border-[#b9bfdc] dark:border-[#3a4180] hover:text-[#1a1d33] dark:hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredQueueInvoices.length === 0 ? (
              <div className="p-8 text-center text-[#4a5072] dark:text-[#b4bad6] text-[13px] space-y-2">
                <CheckCircle className="w-7 h-7 mx-auto text-[#5b3fd0] dark:text-[#c4b5fd] opacity-80" />
                <p>
                  {baseQueueList.length === 0
                    ? 'No unpaid bills or receipts recorded today.'
                    : 'No bills match your filter.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#d9dcee] dark:divide-[#2c3262] max-h-[560px] overflow-y-auto">
                {filteredQueueInvoices.map((invoice) => {
                  const isSelected = selectedInvoiceId === invoice.id;
                  const dueAmt = Math.max(0, invoice.totalAmount - invoice.paidAmount);
                  const displayAmt = invoice.status === 'paid' ? invoice.paidAmount : dueAmt;
                  const dept = getInvoiceDept(invoice);
                  const statusText = invoice.status === 'paid' ? 'Paid' : invoice.status === 'partial' ? 'Part paid' : invoice.status === 'deferred' ? 'Credit' : 'Unpaid';

                  return (
                    <button
                      key={invoice.id}
                      type="button"
                      onClick={() => selectInvoice(invoice.id)}
                      className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                          : 'bg-white dark:bg-[#151a33] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[14px] font-bold truncate">
                          {invoice.patientName}
                        </div>
                        <div className={`text-[12px] mt-0.5 tabular-nums truncate ${
                          isSelected ? 'text-[#3b1fa8]/80 dark:text-white/80' : 'text-[#4a5072] dark:text-[#b4bad6]'
                        }`}>
                          {getDeptLabel(dept)} · {invoice.id} · {formatElapsed(invoice.createdAt)}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-[14px] font-bold tabular-nums">
                          {currency} {displayAmt.toLocaleString()}
                        </div>
                        <div className={`text-[11px] font-medium mt-0.5 ${
                          isSelected
                            ? 'text-[#3b1fa8]/85 dark:text-white/85'
                            : invoice.status === 'partial'
                            ? 'text-[#a15c00] dark:text-[#fbbf24]'
                            : invoice.status === 'paid'
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-[#4a5072] dark:text-[#b4bad6]'
                        }`}>
                          {statusText}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="px-4 py-2.5 border-t border-[#d9dcee] dark:border-[#2c3262] bg-[#f0f2fa] dark:bg-[#1b2141] text-[11.5px] text-[#4a5072] dark:text-[#b4bad6]">
              Oldest first. When the queue is empty this panel shows today&apos;s receipts instead.
            </div>
          </div>

          {/* RIGHT PANEL: Active Checkout / Receipt Card */}
          <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-xl overflow-hidden">
            {currentInvoice && invoicePatient ? (
              <>
                <div className="px-5 py-4 border-b border-[#d9dcee] dark:border-[#2c3262] flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <h2 className="text-[18px] font-bold text-[#1a1d33] dark:text-[#e8eaf6] tabular-nums">
                      {currentInvoice.id} · {currentInvoice.patientName}
                    </h2>
                    <div className="text-[12.5px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5 tabular-nums">
                      {getDeptLabel(getInvoiceDept(currentInvoice))} · Seen {new Date(currentInvoice.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} · Reg {invoicePatient.id}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {onUpdateInvoiceInsurance && currentInvoice.status !== 'voided' && (
                      <select
                        value={currentInvoice.insuranceProviderId || 'INS-CASH'}
                        onChange={(e) => onUpdateInvoiceInsurance(currentInvoice.id, e.target.value, currentInvoice.insurancePolicyNumber)}
                        className="min-h-[34px] px-2.5 py-1 text-[12px] font-semibold rounded-md border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f0f2fa] dark:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer focus:outline-none focus:border-[#5b3fd0]"
                        title="Insurance / Payment Scheme"
                      >
                        <option value="INS-CASH">Self-pay (Cash)</option>
                        {activeInsuranceProviders.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.copayPercent}% copay)
                          </option>
                        ))}
                      </select>
                    )}

                    {onUpdateInvoiceItems && currentInvoice.status !== 'paid' && currentInvoice.status !== 'voided' && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingItems(currentInvoice.items.map(i => ({ ...i })));
                          setItemEditError('');
                          setIsEditingItems(!isEditingItems);
                        }}
                        className="min-h-[34px] px-3 py-1 rounded-md border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#1b2141] text-[12px] font-semibold text-[#1a1d33] dark:text-[#e8eaf6] hover:border-[#5b3fd0] dark:hover:border-[#c4b5fd] cursor-pointer flex items-center gap-1.5"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>{isEditingItems ? 'Close editor' : 'Alter items'}</span>
                      </button>
                    )}

                    <span className={`px-2.5 py-1 rounded-md border text-[12px] font-semibold ${
                      currentInvoice.status === 'paid'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                        : currentInvoice.status === 'partial'
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-[#a15c00]/30 dark:border-[#fbbf24]/40 text-[#a15c00] dark:text-[#fbbf24]'
                        : currentInvoice.status === 'deferred'
                        ? 'bg-blue-50 dark:bg-blue-950/40 border-[#1d4ed8]/30 dark:border-[#93c5fd]/40 text-[#1d4ed8] dark:text-[#93c5fd]'
                        : 'bg-amber-50 dark:bg-[#1b2141] border-[#a15c00]/30 dark:border-[#fbbf24]/40 text-[#a15c00] dark:text-[#fbbf24]'
                    }`}>
                      {currentInvoice.status === 'paid'
                        ? 'Settled receipt'
                        : currentInvoice.status === 'partial'
                        ? 'Part paid'
                        : currentInvoice.status === 'deferred'
                        ? 'Deferred credit'
                        : 'Waiting for payment'}
                    </span>
                  </div>
                </div>

                <form onSubmit={handleInvoicePayment} className="p-5 space-y-5">
                  {/* Line Items 4-Column Table OR Inline Editor */}
                  {!isEditingItems ? (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-[13.5px]">
                        <thead>
                          <tr className="text-left text-[12px] text-[#4a5072] dark:text-[#b4bad6] border-b border-[#d9dcee] dark:border-[#2c3262]">
                            <th className="py-2 pr-3 font-semibold">Item</th>
                            <th className="py-2 px-3 font-semibold text-right w-16">Qty</th>
                            <th className="py-2 px-3 font-semibold text-right w-24">Price</th>
                            <th className="py-2 pl-3 font-semibold text-right w-28">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#d9dcee] dark:divide-[#2c3262]">
                          {currentInvoice.items.map((it, idx) => (
                            <tr key={`${it.id}-${idx}`}>
                              <td className="py-2.5 pr-3 font-medium text-[#1a1d33] dark:text-[#e8eaf6]">
                                <div>{it.description}</div>
                                {it.type === 'pharmacy' && it.insuranceCoverageStatus && (
                                  <span className={`mt-1 inline-flex rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${
                                    it.insuranceCoverageStatus === 'excluded'
                                      ? 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                                      : it.insuranceCoverageStatus === 'covered'
                                      ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                                      : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                                  }`}>
                                    {it.insuranceCoverageStatus === 'excluded'
                                      ? 'Not covered · patient pays'
                                      : it.insuranceCoverageStatus === 'covered'
                                      ? 'Covered by insurer'
                                      : 'Provider default · not configured'}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#4a5072] dark:text-[#b4bad6]">{it.qty}</td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#4a5072] dark:text-[#b4bad6]">{currency} {it.price.toLocaleString()}</td>
                              <td className="py-2.5 pl-3 text-right font-semibold tabular-nums text-[#1a1d33] dark:text-[#e8eaf6]">
                                {currency} {(it.price * it.qty).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-[10px] border border-[#5b3fd0]/40 dark:border-[#c4b5fd]/40 bg-[#f0f2fa] dark:bg-[#1b2141] space-y-3">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>Edit invoice items &amp; quantities</span>
                        <span className="text-[#5b3fd0] dark:text-[#c4b5fd] tabular-nums">
                          New subtotal: {currency} {editingItems.reduce((s, i) => s + i.price * i.qty, 0).toLocaleString()}
                        </span>
                      </div>
                      {itemEditError && (
                        <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-[#be123c] dark:text-[#fb7185] text-xs font-medium">
                          {itemEditError}
                        </div>
                      )}
                      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                        {editingItems.map((it, idx) => (
                          <div key={`${it.id}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] text-xs">
                            <div className="flex-1 min-w-[140px]">
                              <div className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">{it.description}</div>
                              <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] tabular-nums">{currency} {it.price.toLocaleString()} / unit</div>
                            </div>
                            <div className="flex items-center gap-1 border border-[#b9bfdc] dark:border-[#3a4180] rounded-lg px-1 py-0.5">
                              <button
                                type="button"
                                onClick={() => setEditingItems(prev => prev.map((item, i) => i === idx ? { ...item, qty: Math.max(1, item.qty - 1) } : item))}
                                className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] font-bold cursor-pointer"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min="1"
                                value={it.qty}
                                onChange={(e) => {
                                  const val = Math.max(1, parseInt(e.target.value) || 1);
                                  setEditingItems(prev => prev.map((item, i) => i === idx ? { ...item, qty: val } : item));
                                }}
                                className="w-10 text-center font-bold bg-transparent focus:outline-none tabular-nums"
                              />
                              <button
                                type="button"
                                onClick={() => setEditingItems(prev => prev.map((item, i) => i === idx ? { ...item, qty: item.qty + 1 } : item))}
                                className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] font-bold cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                            <span className="font-bold tabular-nums w-20 text-right">{currency} {(it.price * it.qty).toLocaleString()}</span>
                            <button
                              type="button"
                              onClick={() => setEditingItems(prev => prev.filter((_, i) => i !== idx))}
                              className="p-1 text-[#be123c] dark:text-[#fb7185] hover:opacity-80 cursor-pointer"
                              title="Remove item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                      {inventory.length > 0 && (
                        <div>
                          <select
                            defaultValue=""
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
                            className="w-full min-h-[36px] text-xs rounded-lg border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] px-2.5 py-1.5 cursor-pointer"
                          >
                            <option value="" disabled>+ Add medicine from dispensary...</option>
                            {inventory.map(item => (
                              <option key={item.id} value={item.id}>
                                {item.name} — {currency} {item.unitPrice.toLocaleString()} (Stock: {item.dispensaryStock})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setIsEditingItems(false)}
                          className="min-h-[36px] px-3 rounded-lg border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingItems.length === 0) {
                              setItemEditError('Invoice must keep at least one item.');
                              return;
                            }
                            onUpdateInvoiceItems?.(currentInvoice.id, editingItems);
                            setIsEditingItems(false);
                          }}
                          className="min-h-[36px] px-4 rounded-lg bg-[#7c5cf0] hover:bg-[#6a48e6] text-white text-xs font-bold cursor-pointer"
                        >
                          Save item changes
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Totals Footer */}
                  <div className="flex flex-col items-end gap-2 pt-3 border-t border-[#d9dcee] dark:border-[#2c3262]">
                    <div className="flex justify-between items-center min-w-[260px] text-[13.5px] text-[#4a5072] dark:text-[#b4bad6]">
                      <span>Subtotal</span>
                      <span className="tabular-nums font-medium">{currency} {currentInvoice.totalAmount.toLocaleString()}</span>
                    </div>

                    {currentInvoice.paidAmount > 0 && (
                      <div className="flex justify-between items-center min-w-[260px] text-[13.5px] text-emerald-700 dark:text-emerald-300">
                        <span>Paid so far</span>
                        <span className="tabular-nums font-medium">- {currency} {currentInvoice.paidAmount.toLocaleString()}</span>
                      </div>
                    )}

                    {currentInvoice.status !== 'paid' && (
                      <div className="flex flex-wrap items-center justify-end gap-2 text-[13px] text-[#4a5072] dark:text-[#b4bad6]">
                        <span>Waiver</span>
                        <input
                          type="number"
                          min="0"
                          max={discountType === 'percent' ? '100' : undefined}
                          placeholder={discountType === 'percent' ? '0' : '0'}
                          value={discountValue}
                          onChange={(e) => setDiscountValue(e.target.value)}
                          className="w-24 min-h-[34px] px-2.5 py-1 rounded-lg border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] text-right font-semibold tabular-nums focus:outline-none focus:border-[#5b3fd0]"
                        />
                        <div className="inline-flex rounded-lg border border-[#b9bfdc] dark:border-[#3a4180] overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setDiscountType('fixed')}
                            className={`px-2 py-1 text-xs font-semibold cursor-pointer ${discountType === 'fixed' ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white' : 'bg-white dark:bg-[#151a33]'}`}
                          >
                            {currency}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDiscountType('percent')}
                            className={`px-2 py-1 text-xs font-semibold cursor-pointer ${discountType === 'percent' ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white' : 'bg-white dark:bg-[#151a33]'}`}
                          >
                            %
                          </button>
                        </div>
                      </div>
                    )}

                    {currentInvoice.status !== 'paid' && activeDiscountAmt > 0 && (
                      <div className="flex flex-wrap items-center justify-end gap-2 w-full sm:w-auto">
                        <input
                          type="text"
                          value={waiverReason}
                          onChange={(e) => setWaiverReason(e.target.value)}
                          placeholder="Reason for waiver (required)"
                          className="w-full sm:w-64 min-h-[36px] px-3 py-1.5 text-[12.5px] rounded-lg border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:border-[#5b3fd0]"
                        />
                        <span className="text-[12px] font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] tabular-nums">
                          - {currency} {activeDiscountAmt.toLocaleString()}
                        </span>
                      </div>
                    )}

                    {currentInvoice.status === 'paid' && (currentInvoice.discountAmount || 0) > 0 && (
                      <div className="flex justify-between items-center min-w-[260px] text-[13px] text-[#5b3fd0] dark:text-[#c4b5fd]">
                        <span>Waiver{currentInvoice.waiverReason ? ` (${currentInvoice.waiverReason})` : ''}</span>
                        <span className="tabular-nums">- {currency} {(currentInvoice.discountAmount || 0).toLocaleString()}</span>
                      </div>
                    )}

                    <div className="flex justify-between items-center min-w-[260px] pt-1.5 text-[20px] font-bold text-[#1a1d33] dark:text-[#e8eaf6] tabular-nums">
                      <span>{currentInvoice.status === 'paid' ? 'Total settled' : 'To pay'}</span>
                      <span>
                        {currency} {(currentInvoice.status === 'paid' ? currentInvoice.paidAmount : activeNetPayable).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Active Unpaid / Partial Checkout Controls */}
                  {currentInvoice.status !== 'paid' && currentInvoice.status !== 'voided' ? (
                    <>
                      {checkoutError && (
                        <div className="p-3 rounded-[10px] border border-[#be123c]/30 dark:border-[#fb7185]/40 bg-rose-50 dark:bg-rose-950/40 text-[#be123c] dark:text-[#fb7185] text-[13px] font-semibold flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{checkoutError}</span>
                        </div>
                      )}

                      {/* Payment Method Clickable Button Group */}
                      <div className="space-y-2">
                        <label className="block text-[12px] font-semibold text-[#4a5072] dark:text-[#b4bad6]">
                          Payment method
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {availablePaymentMethods.map((pm) => {
                            const selected = paymentMethod === pm.name;
                            return (
                              <button
                                key={pm.id}
                                type="button"
                                onClick={() => setPaymentMethod(pm.name)}
                                className={`min-h-[44px] px-3.5 py-2.5 rounded-[10px] text-[13.5px] font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                                  selected
                                    ? 'border-2 border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                                    : 'border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] hover:border-[#5b3fd0]/60'
                                }`}
                              >
                                {selected && <Check className="w-4 h-4 shrink-0" />}
                                <span>{pm.name}</span>
                              </button>
                            );
                          })}
                        </div>

                        {(() => {
                          const selectedPm = availablePaymentMethods.find(p => p.name === paymentMethod);
                          const needsRef = selectedPm ? selectedPm.category !== 'cash' || !!selectedPm.requiresReference : paymentMethod !== 'Cash';
                          if (!selectedPm?.accountNumberOrPhone && !selectedPm?.instructions && !needsRef) return null;
                          return (
                            <div className="p-3 rounded-[10px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] space-y-2 text-[12.5px]">
                              {(selectedPm?.accountNumberOrPhone || selectedPm?.instructions) && (
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[#4a5072] dark:text-[#b4bad6]">
                                  <span>{selectedPm.instructions}</span>
                                  {selectedPm.accountNumberOrPhone && (
                                    <span className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6] tabular-nums select-all">
                                      {selectedPm.accountNumberOrPhone}
                                    </span>
                                  )}
                                </div>
                              )}
                              {needsRef && (
                                <div className="flex flex-wrap items-center gap-2">
                                  <label className="text-[12px] font-semibold text-[#4a5072] dark:text-[#b4bad6] shrink-0">
                                    Reference / Slip # {selectedPm?.requiresReference ? '(required)' : '(optional)'}
                                  </label>
                                  <input
                                    type="text"
                                    value={paymentReferenceCode}
                                    onChange={(e) => setPaymentReferenceCode(e.target.value)}
                                    placeholder="e.g. MP-84920492 or slip ID"
                                    className="flex-1 min-w-[180px] min-h-[36px] px-3 py-1 rounded-lg border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] tabular-nums focus:outline-none focus:border-[#5b3fd0]"
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>

                      {/* Optional Part Payment Amount Field */}
                      {showPartPaymentBox && (
                        <div className="bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#5b3fd0]/40 dark:border-[#c4b5fd]/40 rounded-[10px] px-4 py-3 flex items-center justify-between flex-wrap gap-3">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <label className="text-[13px] font-semibold text-[#4a5072] dark:text-[#b4bad6]">
                              Part payment amount ({currency})
                            </label>
                            <input
                              type="number"
                              min="1"
                              max={activeNetPayable}
                              value={payAmount}
                              onChange={(e) => setPayAmount(e.target.value)}
                              placeholder={`Up to ${activeNetPayable.toLocaleString()}`}
                              className="w-36 min-h-[40px] px-3 py-1.5 rounded-lg border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] text-[15px] font-bold tabular-nums focus:outline-none focus:border-[#5b3fd0]"
                            />
                          </div>
                          <div className="text-[13px] text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
                            Balance remaining:{' '}
                            <strong className="text-[#1a1d33] dark:text-[#e8eaf6]">
                              {currency} {Math.max(0, activeNetPayable - (parseFloat(payAmount) || 0)).toLocaleString()}
                            </strong>
                          </div>
                        </div>
                      )}

                      {/* Amount Received & Live Change Due */}
                      <div className="bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] px-4 py-3 flex items-center justify-between flex-wrap gap-3">
                        <div className="flex items-center gap-2.5">
                          <label className="text-[13px] font-semibold text-[#4a5072] dark:text-[#b4bad6]">
                            Amount received
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={amountTendered}
                            onChange={(e) => setAmountTendered(e.target.value)}
                            placeholder={String(activeAmountPaidToProcess)}
                            className="w-36 min-h-[40px] px-3 py-1.5 rounded-lg border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] text-[15px] font-bold tabular-nums focus:outline-none focus:border-[#5b3fd0]"
                          />
                        </div>

                        <div className="text-[14px] tabular-nums">
                          {activeHasShortfall ? (
                            <span className="text-[#be123c] dark:text-[#fb7185] font-semibold">
                              Shortfall: {currency} {(activeAmountPaidToProcess - activeTendered).toLocaleString()}
                            </span>
                          ) : (
                            <span className="text-[#4a5072] dark:text-[#b4bad6]">
                              Change due{' '}
                              <strong className="text-[#1a1d33] dark:text-[#e8eaf6] text-[18px]">
                                {currency} {activeChangeDue.toLocaleString()}
                              </strong>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Primary Action Bar */}
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          disabled={activeHasShortfall}
                          onClick={() => processSettlement(showPartPaymentBox && payAmount !== '' ? 'partial' : 'full')}
                          className={`min-h-[48px] px-5 rounded-[10px] text-[14px] font-bold transition-colors flex items-center gap-2 ${
                            activeHasShortfall
                              ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
                              : 'bg-[#7c5cf0] hover:bg-[#6a48e6] text-white cursor-pointer'
                          }`}
                        >
                          <CreditCard className="w-4 h-4" />
                          <span>
                            {showPartPaymentBox && payAmount !== ''
                              ? `Confirm part payment (${currency} ${activeAmountPaidToProcess.toLocaleString()})`
                              : 'Record full payment'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (!showPartPaymentBox) {
                              setShowPartPaymentBox(true);
                              if (!payAmount && activeNetPayable > 0) {
                                setPayAmount(String(Math.round(activeNetPayable / 2)));
                              }
                            } else {
                              setShowPartPaymentBox(false);
                              setPayAmount('');
                            }
                          }}
                          className="min-h-[48px] px-4 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[13.5px] font-semibold text-[#1a1d33] dark:text-[#e8eaf6] hover:border-[#5b3fd0] dark:hover:border-[#c4b5fd] cursor-pointer"
                        >
                          {showPartPaymentBox ? 'Cancel part payment' : 'Part payment'}
                        </button>

                        {onDeferInvoice && (
                          <button
                            type="button"
                            onClick={() => setIsDeferModalOpen(true)}
                            className="min-h-[48px] px-4 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[13.5px] font-semibold text-[#1a1d33] dark:text-[#e8eaf6] hover:border-[#5b3fd0] dark:hover:border-[#c4b5fd] cursor-pointer"
                          >
                            Pay later (credit)
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setPrintReceiptInvoice(currentInvoice);
                            setPrintReceiptPaymentMethod(currentInvoice.paymentMethod || paymentMethod);
                            setPrintReceiptIsDeferred(currentInvoice.status === 'deferred');
                          }}
                          className="min-h-[48px] px-4 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[13.5px] font-semibold text-[#1a1d33] dark:text-[#e8eaf6] hover:border-[#5b3fd0] dark:hover:border-[#c4b5fd] cursor-pointer flex items-center gap-1.5"
                        >
                          <Printer className="w-4 h-4" />
                          <span>Print receipt</span>
                        </button>

                        {onVoidInvoice && (
                          <button
                            type="button"
                            onClick={() => setIsVoidInvoiceModalOpen(true)}
                            className="ml-auto min-h-[44px] px-2 text-[13px] font-semibold text-[#be123c] dark:text-[#fb7185] hover:underline cursor-pointer"
                          >
                            Void invoice…
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    /* Settled Receipt View */
                    <div className="space-y-4">
                      <div className="p-4 rounded-[10px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] flex flex-wrap items-center justify-between gap-3 text-[13px]">
                        <div>
                          <div className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">
                            Settled via {currentInvoice.paymentMethod || 'Cash'}
                          </div>
                          <div className="text-[#4a5072] dark:text-[#b4bad6] mt-0.5 tabular-nums">
                            {currentInvoice.paidAt
                              ? `Paid ${new Date(currentInvoice.paidAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`
                              : `Invoice created ${new Date(currentInvoice.createdAt).toLocaleDateString('en-GB')}`}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setPrintReceiptInvoice(currentInvoice);
                            setPrintReceiptPaymentMethod(currentInvoice.paymentMethod || 'Cash');
                            setPrintReceiptIsDeferred(false);
                          }}
                          className="min-h-[44px] px-5 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e6] text-white font-bold text-[13.5px] flex items-center gap-2 cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          <span>Print official receipt</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Installment History (if part-paid or settled across installments) */}
                  {currentInvoice.paymentHistory && currentInvoice.paymentHistory.length > 0 && (
                    <div className="pt-3 border-t border-[#d9dcee] dark:border-[#2c3262] space-y-2">
                      <div className="text-[12px] font-semibold text-[#4a5072] dark:text-[#b4bad6] flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5" />
                        <span>Payment installments</span>
                      </div>
                      <div className="space-y-1.5 max-h-[160px] overflow-y-auto">
                        {currentInvoice.paymentHistory.map((inst, idx) => (
                          <div key={inst.id} className="px-3 py-2 rounded-lg bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[12.5px] flex items-center justify-between tabular-nums">
                            <div>
                              <span className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">Payment #{idx + 1}</span>
                              <span className="text-[#4a5072] dark:text-[#b4bad6] ml-2">
                                {inst.date.slice(0, 10)} · {inst.method}
                              </span>
                            </div>
                            <span className="font-bold text-emerald-700 dark:text-emerald-300">
                              +{currency} {inst.amount.toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </form>
              </>
            ) : (
              <div className="text-center py-16 px-8 space-y-3">
                <div className="w-12 h-12 rounded-xl bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] mx-auto flex items-center justify-center">
                  <Receipt className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-[15px]">No bill selected</h4>
                  <p className="text-[13px] text-[#4a5072] dark:text-[#b4bad6] max-w-md mx-auto mt-1">
                    Select a bill from the waitlist on the left or record a direct OTC medicine sale.
                  </p>
                </div>
              </div>
            )}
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

              <div className="flex flex-wrap items-center bg-slate-100 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setCreditLedgerSubTab('insurance_claims')}
                  className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                    creditLedgerSubTab === 'insurance_claims'
                      ? 'bg-[#7c5cf0] text-white shadow-xs font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Insurance Claims Desk</span>
                  <span className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-md ${
                    creditLedgerSubTab === 'insurance_claims' ? 'bg-[#5b3fd0] text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}>
                    {insuranceInvoicesCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setCreditLedgerSubTab('patient_credit')}
                  className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                    creditLedgerSubTab === 'patient_credit'
                      ? 'bg-[#7c5cf0] text-white shadow-xs font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Patient Credit (Pay Later)</span>
                  <span className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-md ${
                    creditLedgerSubTab === 'patient_credit' ? 'bg-[#5b3fd0] text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}>
                    {deferredInvoices.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setCreditLedgerSubTab('aging_summary')}
                  className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                    creditLedgerSubTab === 'aging_summary'
                      ? 'bg-[#7c5cf0] text-white shadow-xs font-bold'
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
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block tracking-wider">
                  Total Receivables Exposure
                </span>
                <p className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                  {currency} {totalCombinedCreditReceivables.toLocaleString()}
                </p>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                  Insurance claims + Patient credit
                </span>
              </div>

              <div className="p-3.5 rounded-xl border border-purple-200 dark:border-purple-900/50 bg-purple-50/60 dark:bg-purple-950/30">
                <span className="text-[10px] uppercase font-bold text-purple-700 dark:text-purple-400 block tracking-wider">
                  Insurance Claims Portfolio
                </span>
                <p className="text-xl font-bold font-mono text-purple-950 dark:text-purple-200 mt-1 tabular-nums">
                  {currency} {totalInsuranceReceivables.toLocaleString()}
                </p>
                <span className="text-[10px] text-purple-700 dark:text-purple-300 mt-0.5 block">
                  {insuranceInvoicesList.filter(i => i.claimStatus !== 'settled' && i.claimStatus !== 'rejected').length} pending & submitted claims
                </span>
              </div>

              <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/60 dark:bg-blue-950/30">
                <span className="text-[10px] uppercase font-bold text-blue-700 dark:text-blue-400 block tracking-wider">
                  Patient Deferred Credit
                </span>
                <p className="text-xl font-bold font-mono text-blue-950 dark:text-blue-200 mt-1 tabular-nums">
                  {currency} {totalPatientCreditReceivables.toLocaleString()}
                </p>
                <span className="text-[10px] text-blue-700 dark:text-blue-300 mt-0.5 block">
                  {deferredInvoices.length} active guarantor accounts
                </span>
              </div>

              <div className={`p-3.5 rounded-xl border ${
                overdueDeferredInvoices.length > 0
                  ? 'border-rose-300 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-950 dark:text-rose-100'
                  : 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100'
              }`}>
                <span className={`text-[10px] uppercase font-bold block tracking-wider ${
                  overdueDeferredInvoices.length > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
                }`}>
                  Overdue Patient Accounts
                </span>
                <p className="text-xl font-bold font-mono mt-1 tabular-nums">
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
                <div className="p-12 text-center text-gray-400 dark:text-slate-500 bg-slate-50/70 dark:bg-slate-900/40 rounded-2xl border border-dashed border-gray-200 dark:border-slate-700">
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
                        className={`bg-slate-50/60 dark:bg-slate-900/60 border rounded-2xl p-5 space-y-3 font-sans relative transition-all ${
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
                <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 block">Current (0 - 30 Days)</span>
                  <p className="text-lg font-mono font-bold text-emerald-950 dark:text-emerald-100 mt-1 tabular-nums">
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

                <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50">
                  <span className="text-xs font-bold text-blue-800 dark:text-blue-300 block">31 - 60 Days</span>
                  <p className="text-lg font-mono font-bold text-blue-950 dark:text-blue-100 mt-1 tabular-nums">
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

                <div className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50">
                  <span className="text-xs font-bold text-amber-800 dark:text-amber-300 block">61 - 90 Days</span>
                  <p className="text-lg font-mono font-bold text-amber-950 dark:text-amber-100 mt-1 tabular-nums">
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

                <div className="p-4 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50">
                  <span className="text-xs font-bold text-rose-800 dark:text-rose-300 block">Over 90 Days</span>
                  <p className="text-lg font-mono font-bold text-rose-950 dark:text-rose-100 mt-1 tabular-nums">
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
                          <tr key={prov.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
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
                              <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase ${
                                prov.status === 'active' 
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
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
                        className="p-2.5 -mx-2 rounded-xl hover:bg-blue-50/70 dark:hover:bg-blue-950/30 border border-transparent hover:border-blue-200 dark:hover:border-blue-800 transition-all cursor-pointer space-y-1.5 group"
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
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-md w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible p-4 sm:p-5 space-y-3 shadow-xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2.5 text-rose-600">
                <div className="p-2 rounded-[10px] bg-rose-50 dark:bg-rose-950/60 border border-rose-100 dark:border-rose-800">
                  <Ban className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-white text-sm">Void Invoice {currentInvoice.id}</h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">Cancel invoice and remove from billing queue</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsVoidInvoiceModalOpen(false)}
                className="text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmVoidInvoice} className="space-y-3 text-xs">
              <div className="p-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] text-xs text-[#1a1d33] dark:text-[#e8eaf6] flex justify-between items-center">
                <span><strong>Patient:</strong> {currentInvoice.patientName}</span>
                <span className="font-mono tabular-nums font-bold">{currency} {currentInvoice.totalAmount.toLocaleString()}</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                  Reason for Voiding Invoice *
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. Duplicate registration entry, patient departed before service..."
                  value={voidInvoiceReason}
                  onChange={(e) => setVoidInvoiceReason(e.target.value)}
                  className="w-full text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-2.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-rose-500 font-sans"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setIsVoidInvoiceModalOpen(false)}
                  className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-[10px] text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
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
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-lg w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible p-4 sm:p-5 space-y-3 shadow-xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2.5 text-[#5b3fd0] dark:text-[#c4b5fd]">
                <div className="p-2 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] border border-[#c4b5fd]/40 dark:border-[#3a4180]">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-white text-sm">Convert to Pay Later / Credit</h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">Authorize deferred credit payment terms for {currentInvoice.patientName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDeferModalOpen(false)}
                className="text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmDeferInvoice} className="space-y-3 text-xs">
              <div className="px-3 py-2 bg-[#ede9fe]/60 dark:bg-[#2a1f5c]/60 rounded-[10px] border border-[#d9dcee] dark:border-[#3a4180] text-xs font-mono flex justify-between items-center">
                <span className="text-[#4a5072] dark:text-[#b4bad6] font-sans font-semibold">Outstanding Balance</span>
                <strong className="text-[#5b3fd0] dark:text-[#c4b5fd] text-sm tabular-nums">{currency} {(currentInvoice.totalAmount - currentInvoice.paidAmount).toLocaleString()}</strong>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                    Credit Settlement Due Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={deferDueDate}
                    onChange={(e) => setDeferDueDate(e.target.value)}
                    className="w-full text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-[#7c5cf0] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                    Guarantor Phone Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. +265 999 123 456"
                    value={deferGuarantorPhone}
                    onChange={(e) => setDeferGuarantorPhone(e.target.value)}
                    className="w-full text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-[#7c5cf0] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                  Guarantor / Employer / Next of Kin Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. John Banda (Employer / Relative)"
                  value={deferGuarantorName}
                  onChange={(e) => setDeferGuarantorName(e.target.value)}
                  className="w-full text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-[#7c5cf0] font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                  Credit Terms &amp; Administrative Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Authorized by Clinic Manager for salary deduction"
                  value={deferNotes}
                  onChange={(e) => setDeferNotes(e.target.value)}
                  className="w-full text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-[#7c5cf0] font-sans"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setIsDeferModalOpen(false)}
                  className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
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
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-md w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible p-4 sm:p-5 space-y-3 shadow-xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2.5 text-rose-600">
                <div className="p-2 rounded-[10px] bg-rose-50 dark:bg-rose-950/60 border border-rose-100 dark:border-rose-800">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-white text-sm">Void Transaction Entry</h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">Reverse cash flow log entry and record audit note</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVoidingTxId(null)}
                className="text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmVoidTransaction} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                  Reason for Voiding Transaction *
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. Cashier computation error, refund issued to patient..."
                  value={voidTxReason}
                  onChange={(e) => setVoidTxReason(e.target.value)}
                  className="w-full text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] p-2.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-rose-500 font-sans"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setVoidingTxId(null)}
                  className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-[10px] text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Confirm Void Transaction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Direct OTC Purchase & Lab Orders Dialog (No Doctor Consultation) */}
      {isOtcModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-4xl w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible p-4 sm:p-5 space-y-3 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
                <div className="p-2 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800">
                  {otcCatalogTab === 'labs' ? <FlaskConical className="w-4 h-4" /> : <Pill className="w-4 h-4" />}
                </div>
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-white text-sm sm:text-base">Direct OTC Purchase &amp; Lab Orders</h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">Walk-in Medicines or Lab Tests — No Doctor Consultation Needed</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOtcModalOpen(false)}
                className="text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleOtcSubmit} className="space-y-3 text-xs">
              {otcError && (
                <div className="px-3 py-2 rounded-[10px] bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-[#be123c] dark:text-[#fb7185] text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{otcError}</span>
                </div>
              )}

              {/* Patient Type Selector + Customer Input */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] p-3 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
                <div>
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Customer / Patient Type</label>
                  <div className="flex bg-white dark:bg-[#151a33] rounded-[10px] p-0.5 border border-[#d9dcee] dark:border-[#2c3262]">
                    <button
                      type="button"
                      onClick={() => setOtcPatientType('walkin')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-[8px] transition-all cursor-pointer ${
                        otcPatientType === 'walkin' ? 'bg-emerald-600 text-white shadow-xs' : 'text-[#4a5072] dark:text-[#b4bad6]'
                      }`}
                    >
                      Walk-in Customer
                    </button>
                    <button
                      type="button"
                      onClick={() => setOtcPatientType('existing')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-[8px] transition-all cursor-pointer ${
                        otcPatientType === 'existing' ? 'bg-emerald-600 text-white shadow-xs' : 'text-[#4a5072] dark:text-[#b4bad6]'
                      }`}
                    >
                      Registered Patient
                    </button>
                  </div>
                </div>

                {otcPatientType === 'walkin' ? (
                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Customer Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mary Banda (OTC)"
                      value={otcWalkinName}
                      onChange={(e) => setOtcWalkinName(e.target.value)}
                      className="w-full text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-emerald-500 font-sans"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Select Patient *</label>
                    <select
                      required
                      value={otcSelectedPatientId}
                      onChange={(e) => setOtcSelectedPatientId(e.target.value)}
                      className="w-full text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-emerald-500 cursor-pointer font-sans"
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

              {/* 2-Column Catalog & Order Cart Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-stretch">
                {/* Left Column: Medicines / Lab Tests Switcher + List */}
                <div className="p-3 rounded-[12px] bg-[#f4f5fb]/70 dark:bg-[#0b0e1f]/60 border border-[#d9dcee] dark:border-[#2c3262] space-y-2 flex flex-col">
                  <div className="flex justify-between items-center gap-2">
                    <div className="flex bg-white dark:bg-[#151a33] rounded-[9px] p-0.5 border border-[#d9dcee] dark:border-[#2c3262]">
                      <button
                        type="button"
                        onClick={() => {
                          setOtcCatalogTab('medicines');
                          setOtcSearchQuery('');
                        }}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-[7px] flex items-center gap-1 cursor-pointer transition-colors ${
                          otcCatalogTab === 'medicines'
                            ? 'bg-emerald-600 text-white'
                            : 'text-[#4a5072] dark:text-[#b4bad6]'
                        }`}
                      >
                        <Pill className="w-3 h-3" />
                        Medicines ({inventory.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOtcCatalogTab('labs');
                          setOtcSearchQuery('');
                        }}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-[7px] flex items-center gap-1 cursor-pointer transition-colors ${
                          otcCatalogTab === 'labs'
                            ? 'bg-[#7c5cf0] text-white'
                            : 'text-[#4a5072] dark:text-[#b4bad6]'
                        }`}
                      >
                        <FlaskConical className="w-3 h-3" />
                        Lab Tests ({availableOtcLabs.length})
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#4a5072] absolute left-2.5 top-2" />
                    <input
                      type="text"
                      placeholder={
                        otcCatalogTab === 'labs'
                          ? 'Search lab tests (e.g. Malaria, CBC, RBS)...'
                          : 'Search medicines by name or category...'
                      }
                      value={otcSearchQuery}
                      onChange={(e) => setOtcSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-white dark:bg-[#151a33] focus:outline-emerald-500 font-sans"
                    />
                  </div>

                  {otcCatalogTab === 'medicines' ? (
                    <div className="space-y-1.5 h-[190px] overflow-y-auto pr-1">
                      {inventory
                        .filter(item =>
                          item.name.toLowerCase().includes(otcSearchQuery.toLowerCase()) ||
                          item.category.toLowerCase().includes(otcSearchQuery.toLowerCase())
                        )
                        .map(item => {
                          const inCart = otcCart.find(c => c.drugId === item.id);
                          return (
                            <div key={item.id} className="p-2 bg-white dark:bg-[#151a33] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] hover:border-emerald-400 transition-all flex items-center justify-between text-xs">
                              <div className="min-w-0 pr-2">
                                <p className="font-bold text-[#1a1d33] dark:text-white truncate">{item.name}</p>
                                <div className="flex items-center gap-2 text-[10px] text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums">
                                  <span>{currency} {item.unitPrice.toLocaleString()}</span>
                                  <span>•</span>
                                  <span className={item.dispensaryStock > 0 ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-rose-600 font-bold'}>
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
                                className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-[8px] text-xs font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                {inCart ? `Add (${inCart.qty})` : 'Add'}
                              </button>
                            </div>
                          );
                        })}
                    </div>
                  ) : (
                    <div className="space-y-1.5 h-[190px] overflow-y-auto pr-1">
                      {availableOtcLabs
                        .filter(lab => lab.name.toLowerCase().includes(otcSearchQuery.toLowerCase()))
                        .map(lab => {
                          const alreadyAdded = otcLabCart.some(l => l.testName === lab.name);
                          return (
                            <div key={lab.name} className="p-2 bg-white dark:bg-[#151a33] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] hover:border-[#7c5cf0] transition-all flex items-center justify-between text-xs">
                              <div className="min-w-0 pr-2">
                                <p className="font-bold text-[#1a1d33] dark:text-white truncate">{lab.name}</p>
                                <div className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums">
                                  {currency} {lab.price.toLocaleString()} • Direct Lab (No Consult)
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  if (alreadyAdded) {
                                    setOtcLabCart(prev => prev.filter(l => l.testName !== lab.name));
                                  } else {
                                    setOtcLabCart(prev => [...prev, { testName: lab.name, unitPrice: lab.price }]);
                                  }
                                }}
                                className={`px-2.5 py-1 rounded-[8px] text-xs font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer border ${
                                  alreadyAdded
                                    ? 'bg-[#7c5cf0] text-white border-[#7c5cf0]'
                                    : 'bg-[#ede9fe] dark:bg-[#2a1f5c] hover:bg-[#ddd6fe] text-[#5b3fd0] dark:text-[#c4b5fd] border-[#c4b5fd] dark:border-[#4c3fa3]'
                                }`}
                              >
                                {alreadyAdded ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                                {alreadyAdded ? 'Added' : 'Order'}
                              </button>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>

                {/* Right Column: OTC Selected Cart List (Medicines + Lab Tests) */}
                <div className="p-3 rounded-[12px] bg-[#f4f5fb]/70 dark:bg-[#0b0e1f]/60 border border-[#d9dcee] dark:border-[#2c3262] space-y-2 flex flex-col">
                  <div className="flex justify-between items-center">
                    <label className="block text-xs font-bold text-[#1a1d33] dark:text-white">
                      2. Selected OTC Order ({otcCart.length + otcLabCart.length})
                    </label>
                    <span className="text-xs font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-[6px]">
                      Total: {currency} {otcOrderTotal.toLocaleString()}
                    </span>
                  </div>

                  {otcCart.length === 0 && otcLabCart.length === 0 ? (
                    <div className="flex-1 min-h-[222px] rounded-[10px] border border-dashed border-[#b9bfdc] dark:border-[#3a4180] flex items-center justify-center p-4 text-center text-xs text-[#4a5072] dark:text-[#b4bad6] font-mono">
                      No medicines or lab tests added yet. Select items on the left.
                    </div>
                  ) : (
                    <div className="space-y-1.5 h-[222px] overflow-y-auto pr-1">
                      {otcLabCart.map((labItem) => (
                        <div key={`otc-lab-${labItem.testName}`} className="p-2 rounded-[10px] border border-[#c4b5fd] dark:border-[#4c3fa3] bg-white dark:bg-[#151a33] text-xs flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]">
                                Lab
                              </span>
                              <p className="font-bold text-[#1a1d33] dark:text-white truncate">{labItem.testName}</p>
                            </div>
                            <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums mt-0.5">
                              {currency} {labItem.unitPrice.toLocaleString()} • Direct to Lab Queue
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-mono tabular-nums font-bold text-[#1a1d33] dark:text-white w-16 text-right">
                              {currency} {labItem.unitPrice.toLocaleString()}
                            </span>
                            <button
                              type="button"
                              onClick={() => setOtcLabCart(prev => prev.filter(l => l.testName !== labItem.testName))}
                              className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}

                      {otcCart.map((cartItem, idx) => {
                        const isOverStock = cartItem.qty > cartItem.dispensaryStock;
                        return (
                          <div key={`otc-${cartItem.drugId}-${idx}`} className={`p-2 rounded-[10px] border text-xs flex items-center justify-between gap-2 ${
                            isOverStock ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800' : 'bg-white dark:bg-[#151a33] border-[#d9dcee] dark:border-[#2c3262]'
                          }`}>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                                  Med
                                </span>
                                <p className="font-bold text-[#1a1d33] dark:text-white truncate">{cartItem.drugName}</p>
                              </div>
                              <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums mt-0.5">
                                {currency} {cartItem.unitPrice.toLocaleString()} • Stock: {cartItem.dispensaryStock}
                              </p>
                              {isOverStock && (
                                <span className="text-[10px] text-rose-700 dark:text-rose-400 font-bold block">
                                  Exceeds dispensary stock ({cartItem.dispensaryStock} available)
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <div className="flex items-center bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] p-0.5">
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
                                  className="w-5 h-5 flex items-center justify-center bg-white dark:bg-[#151a33] hover:bg-[#ede9fe] rounded text-[#1a1d33] dark:text-white font-bold cursor-pointer"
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
                                  className="w-8 text-center font-bold text-xs border-0 focus:ring-0 p-0 font-mono bg-transparent text-[#1a1d33] dark:text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOtcCart(prev => prev.map(c => c.drugId === cartItem.drugId ? { ...c, qty: cartItem.qty + 1 } : c));
                                  }}
                                  className="w-5 h-5 flex items-center justify-center bg-white dark:bg-[#151a33] hover:bg-[#ede9fe] rounded text-[#1a1d33] dark:text-white font-bold cursor-pointer"
                                >
                                  +
                                </button>
                              </div>

                              <span className="font-mono tabular-nums font-bold text-[#1a1d33] dark:text-white w-16 text-right">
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
              </div>

              {/* Settlement Options & Footer */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262] items-end">
                <div>
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Settlement Mode</label>
                  <div className="flex bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] p-0.5 border border-[#d9dcee] dark:border-[#2c3262]">
                    <button
                      type="button"
                      onClick={() => setOtcIsInstantPayment(true)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-[8px] transition-all cursor-pointer ${
                        otcIsInstantPayment ? 'bg-emerald-600 text-white shadow-xs' : 'text-[#4a5072] dark:text-[#b4bad6]'
                      }`}
                    >
                      Instant Pay &amp; Checkout
                    </button>
                    <button
                      type="button"
                      onClick={() => setOtcIsInstantPayment(false)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-[8px] transition-all cursor-pointer ${
                        !otcIsInstantPayment ? 'bg-[#7c5cf0] text-white shadow-xs' : 'text-[#4a5072] dark:text-[#b4bad6]'
                      }`}
                    >
                      Pay Later / Deferred
                    </button>
                  </div>
                </div>

                {otcIsInstantPayment ? (
                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Payment Channel</label>
                    <select
                      value={otcPaymentMethod}
                      onChange={(e) => setOtcPaymentMethod(e.target.value)}
                      className="w-full text-xs font-semibold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-emerald-500 cursor-pointer font-sans"
                    >
                      {availablePaymentMethods.map((pm) => (
                        <option key={pm.id} value={pm.name}>
                          {pm.name} {pm.accountNumberOrPhone ? `(${pm.accountNumberOrPhone})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] py-1.5">
                    Creates an unpaid credit invoice in the deferred billing queue.
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setIsOtcModalOpen(false)}
                  className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={otcCart.length === 0 && otcLabCart.length === 0}
                  className={`px-5 py-2 rounded-[10px] text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                    otcCart.length > 0 || otcLabCart.length > 0
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Complete OTC Order ({currency} {otcOrderTotal.toLocaleString()})</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: Register New Staff Member */}
      {isAddStaffOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible">
            <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2 text-[#7c5cf0]">
                <UserPlus className="w-4 h-4" />
                <h3 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-[15px]">Register Staff Member</h3>
              </div>
              <button type="button" onClick={() => setIsAddStaffOpen(false)} className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddStaffSubmit} className="space-y-3 text-xs font-sans">
              <div>
                <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Arthur Pendelton / Nurse Brenda"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:border-[#7c5cf0]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Designation / Role</label>
                  <select
                    value={newStaffRole}
                    onChange={(e) => setNewStaffRole(e.target.value)}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6]"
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
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Department</label>
                  <input
                    type="text"
                    value={newStaffDept}
                    onChange={(e) => setNewStaffDept(e.target.value)}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Compensation Type *</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setNewStaffType('monthly')}
                    className={`flex-1 py-1.5 rounded-[10px] font-bold border transition-all cursor-pointer ${
                      newStaffType === 'monthly' ? 'bg-[#7c5cf0] text-white border-[#7c5cf0]' : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'
                    }`}
                  >
                    Monthly Salaried
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewStaffType('locum_daily')}
                    className={`flex-1 py-1.5 rounded-[10px] font-bold border transition-all cursor-pointer ${
                      newStaffType === 'locum_daily' ? 'bg-amber-600 text-white border-amber-600' : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'
                    }`}
                  >
                    Locum Daily Rate
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    {newStaffType === 'monthly' ? 'Base Monthly Salary *' : 'Daily Locum Shift Rate *'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1.5 text-[#4a5072] dark:text-[#b4bad6] font-bold text-xs">{currency}</span>
                    <input
                      type="number"
                      required
                      placeholder={newStaffType === 'monthly' ? '350000' : '20000'}
                      value={newStaffBaseRate}
                      onChange={(e) => setNewStaffBaseRate(e.target.value)}
                      className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] pl-11 pr-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-bold tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+265..."
                    value={newStaffPhone}
                    onChange={(e) => setNewStaffPhone(e.target.value)}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] tabular-nums"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setIsAddStaffOpen(false)}
                  className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e6] text-white font-bold rounded-[10px] shadow-xs cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible">
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <Clock className="w-4 h-4 shrink-0" />
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-[15px]">Process Locum Shift Payout</h3>
                  <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">{locumModal.staff.name} ({locumModal.staff.role})</p>
                </div>
              </div>
              <button type="button" onClick={() => setLocumModal({ isOpen: false, staff: null, daysWorked: '1', customRate: '', notes: '', updateDefaultRate: false })} className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLocumPayoutSubmit} className="space-y-3 text-xs font-sans">
              <div className="grid grid-cols-12 gap-2.5 items-end">
                <div className="col-span-7">
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Daily Locum Rate ({currency}) *</label>
                  <input
                    type="number"
                    required
                    value={locumModal.customRate}
                    onChange={(e) => setLocumModal({ ...locumModal, customRate: e.target.value })}
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-bold tabular-nums focus:outline-none focus:border-[#7c5cf0]"
                  />
                </div>

                <div className="col-span-5">
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Shifts/Days (1-31) *</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    required
                    value={locumModal.daysWorked}
                    onChange={(e) => setLocumModal({ ...locumModal, daysWorked: e.target.value })}
                    className="w-full h-9 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-center tabular-nums focus:outline-none focus:border-[#7c5cf0]"
                  />
                </div>
              </div>

              <div className="px-3 py-2.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 rounded-[10px] flex justify-between items-center tabular-nums">
                <span className="text-emerald-900 dark:text-emerald-200 font-medium">Total Calculated Payout:</span>
                <strong className="text-emerald-700 dark:text-emerald-300 text-base font-bold">
                  {currency} {(() => {
                    const days = parseInt(locumModal.daysWorked) || 0;
                    const rate = parseFloat(locumModal.customRate) || 0;
                    const tot = days * rate;
                    return (isNaN(tot) ? 0 : tot).toLocaleString();
                  })()}
                </strong>
              </div>

              <div className="flex items-center gap-2 bg-amber-50/70 dark:bg-amber-950/30 p-2 rounded-[10px] border border-amber-200/80 dark:border-amber-800/50">
                <input
                  type="checkbox"
                  id="updateDefaultLocumRate"
                  checked={locumModal.updateDefaultRate}
                  onChange={(e) => setLocumModal({ ...locumModal, updateDefaultRate: e.target.checked })}
                  className="rounded text-amber-600 focus:ring-amber-500 cursor-pointer w-4 h-4 shrink-0"
                />
                <label htmlFor="updateDefaultLocumRate" className="text-xs text-amber-900 dark:text-amber-200 font-medium cursor-pointer">
                  Save {currency} {parseFloat(locumModal.customRate) || 0} as {locumModal.staff.name}'s default rate
                </label>
              </div>

              <div>
                <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Shift Notes / Duty Period</label>
                <input
                  type="text"
                  placeholder="e.g. Weekend night shifts coverage (July 24-26)"
                  value={locumModal.notes}
                  onChange={(e) => setLocumModal({ ...locumModal, notes: e.target.value })}
                  className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setLocumModal({ isOpen: false, staff: null, daysWorked: '1', customRate: '', notes: '', updateDefaultRate: false })}
                  className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-[10px] shadow-xs cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible">
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2 text-[#7c5cf0]">
                <Wallet className="w-4 h-4 shrink-0" />
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-[15px]">Disburse Monthly Salary</h3>
                  <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">{monthlySalaryModal.staff.name} ({monthlySalaryModal.staff.role})</p>
                </div>
              </div>
              <button type="button" onClick={() => setMonthlySalaryModal({ isOpen: false, staff: null, customAmount: '', monthRef: '', updateDefaultRate: false })} className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleMonthlySalarySubmit} className="space-y-3 text-xs font-sans">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Monthly Salary ({currency}) *</label>
                  <input
                    type="number"
                    required
                    value={monthlySalaryModal.customAmount}
                    onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, customAmount: e.target.value })}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-sm tabular-nums focus:outline-none focus:border-[#7c5cf0]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Month Reference *</label>
                  <input
                    type="text"
                    required
                    value={monthlySalaryModal.monthRef}
                    onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, monthRef: e.target.value })}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-bold"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 bg-[#f4f5fb] dark:bg-[#1b2141] p-2 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
                <input
                  type="checkbox"
                  id="updateDefaultMonthlyRate"
                  checked={monthlySalaryModal.updateDefaultRate}
                  onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, updateDefaultRate: e.target.checked })}
                  className="rounded text-[#7c5cf0] focus:ring-[#7c5cf0] cursor-pointer w-4 h-4 shrink-0"
                />
                <label htmlFor="updateDefaultMonthlyRate" className="text-xs text-[#1a1d33] dark:text-[#e8eaf6] font-medium cursor-pointer">
                  Update default monthly contract rate for {monthlySalaryModal.staff.name}
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setMonthlySalaryModal({ isOpen: false, staff: null, customAmount: '', monthRef: '', updateDefaultRate: false })}
                  className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e6] text-white font-bold rounded-[10px] shadow-xs cursor-pointer tabular-nums"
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
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible">
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2">
                <Edit className="w-4 h-4 text-[#7c5cf0] shrink-0" />
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-[15px]">Edit Staff Member & Rates</h3>
                  <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] tabular-nums">{editStaffModal.staff.id}</p>
                </div>
              </div>
              <button type="button" onClick={() => setEditStaffModal({ isOpen: false, staff: null, name: '', role: '', type: 'monthly', baseRate: '', phone: '', department: '' })} className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditStaffSubmit} className="space-y-3 text-xs font-sans">
              <div>
                <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={editStaffModal.name}
                  onChange={(e) => setEditStaffModal({ ...editStaffModal, name: e.target.value })}
                  className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Designation / Role</label>
                  <input
                    type="text"
                    required
                    value={editStaffModal.role}
                    onChange={(e) => setEditStaffModal({ ...editStaffModal, role: e.target.value })}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Department</label>
                  <input
                    type="text"
                    value={editStaffModal.department}
                    onChange={(e) => setEditStaffModal({ ...editStaffModal, department: e.target.value })}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Compensation Type *</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditStaffModal({ ...editStaffModal, type: 'monthly' })}
                    className={`flex-1 py-1.5 rounded-[10px] font-bold border transition-all cursor-pointer ${
                      editStaffModal.type === 'monthly' ? 'bg-[#7c5cf0] text-white border-[#7c5cf0]' : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'
                    }`}
                  >
                    Monthly Salaried
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditStaffModal({ ...editStaffModal, type: 'locum_daily' })}
                    className={`flex-1 py-1.5 rounded-[10px] font-bold border transition-all cursor-pointer ${
                      editStaffModal.type === 'locum_daily' ? 'bg-amber-600 text-white border-amber-600' : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] border-[#d9dcee] dark:border-[#2c3262]'
                    }`}
                  >
                    Locum Daily Rate
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    {editStaffModal.type === 'monthly' ? 'Base Monthly Salary *' : 'Daily Locum Rate *'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1.5 text-[#4a5072] dark:text-[#b4bad6] font-bold text-xs">{currency}</span>
                    <input
                      type="number"
                      required
                      value={editStaffModal.baseRate}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, baseRate: e.target.value })}
                      className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] pl-11 pr-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-bold tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={editStaffModal.phone}
                    onChange={(e) => setEditStaffModal({ ...editStaffModal, phone: e.target.value })}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] tabular-nums"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setEditStaffModal({ isOpen: false, staff: null, name: '', role: '', type: 'monthly', baseRate: '', phone: '', department: '' })}
                  className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <Button
                  type="submit"
                  variant="primary"
                  className="rounded-[10px]"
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
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible">
            <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <CalendarClock className="w-4 h-4" />
                <h3 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-[15px]">Register Recurring Expense</h3>
              </div>
              <button type="button" onClick={() => setIsAddRecOpen(false)} className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddRecurringSubmit} className="space-y-3 text-xs font-sans">
              <div>
                <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Obligation Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ESCOM Electricity Bill / Facility Rent"
                  value={newRecName}
                  onChange={(e) => setNewRecName(e.target.value)}
                  className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Category</label>
                  <select
                    value={newRecCat}
                    onChange={(e: any) => setNewRecCat(e.target.value)}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6]"
                  >
                    <option value="rent">Facility Rent</option>
                    <option value="utilities">ESCOM / Utilities</option>
                    <option value="services">Security / Services</option>
                    <option value="supplies">Supplies / Gas</option>
                    <option value="other">Other Overhead</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Frequency</label>
                  <select
                    value={newRecFreq}
                    onChange={(e: any) => setNewRecFreq(e.target.value)}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6]"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="weekly">Weekly</option>
                    <option value="annual">Annual</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Estimated Amount *</label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1.5 text-[#4a5072] dark:text-[#b4bad6] font-bold text-xs">{currency}</span>
                    <input
                      type="number"
                      required
                      placeholder="150000"
                      value={newRecAmount}
                      onChange={(e) => setNewRecAmount(e.target.value)}
                      className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] pl-11 pr-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-bold tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Due Day of Month</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={newRecDueDay}
                    onChange={(e) => setNewRecDueDay(e.target.value)}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Vendor / Account Reference</label>
                <input
                  type="text"
                  placeholder="e.g. Account # 10928374 / Meter # 3719"
                  value={newRecDesc}
                  onChange={(e) => setNewRecDesc(e.target.value)}
                  className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setIsAddRecOpen(false)}
                  className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-[10px] shadow-xs cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-2xl max-w-3xl w-full p-5 space-y-3 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] font-sans max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-[10px] bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <CalendarClock className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-[15px]">{selectedBillForDetail.name}</h3>
                    <span className="text-[11px] font-semibold bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] px-2 py-0.5 rounded-[8px] border border-[#d9dcee] dark:border-[#2c3262] tabular-nums">
                      {selectedBillForDetail.id}
                    </span>
                  </div>
                  <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] capitalize">
                    {selectedBillForDetail.category} • {selectedBillForDetail.frequency} • Due Day {selectedBillForDetail.dueDayOfMonth || 1}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setSelectedBillForDetail(null); setBillActionFeedback(null); }}
                className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick KPI Bar */}
            {(() => {
              const history = getBillHistory(selectedBillForDetail);
              const totalDisbursed = history.reduce((sum, t) => sum + t.amount, 0);
              return (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-3 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] text-xs tabular-nums shrink-0">
                  <div>
                    <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] block">Scheduled Budget</span>
                    <strong className="text-amber-800 dark:text-amber-300 text-sm font-bold">
                      {currency} {selectedBillForDetail.estimatedAmount.toLocaleString()}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] block">Total Disbursed</span>
                    <strong className="text-[#1a1d33] dark:text-[#e8eaf6] text-sm font-bold">
                      {currency} {totalDisbursed.toLocaleString()}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] block">Disbursements</span>
                    <strong className="text-[#1a1d33] dark:text-[#e8eaf6] text-sm font-bold">
                      {history.length} settlements
                    </strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] block">Last Settlement</span>
                    <span className="text-emerald-700 dark:text-emerald-300 font-semibold text-xs block truncate">
                      {selectedBillForDetail.lastPaidDate || 'Not yet recorded'}
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Feedback Alert if any */}
            {billActionFeedback && (
              <div className="p-2.5 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 text-xs border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 shrink-0">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="font-medium">{billActionFeedback}</span>
              </div>
            )}

            {/* Tabs Navigation */}
            <div className="flex border-b border-[#d9dcee] dark:border-[#2c3262] gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setBillDetailTab('edit')}
                className={`pb-2 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                  billDetailTab === 'edit'
                    ? 'border-amber-600 text-amber-700 dark:text-amber-400'
                    : 'border-transparent text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
                }`}
              >
                <Edit className="w-3.5 h-3.5" />
                Edit Amount & Details
              </button>

              <button
                type="button"
                onClick={() => setBillDetailTab('history')}
                className={`pb-2 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                  billDetailTab === 'history'
                    ? 'border-amber-600 text-amber-700 dark:text-amber-400'
                    : 'border-transparent text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                Disbursement History ({getBillHistory(selectedBillForDetail).length})
              </button>

              <button
                type="button"
                onClick={() => setBillDetailTab('pay')}
                className={`pb-2 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                  billDetailTab === 'pay'
                    ? 'border-amber-600 text-amber-700 dark:text-amber-400'
                    : 'border-transparent text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                Pay & Settle Bill
              </button>
            </div>

            {/* TAB CONTENT 1: EDIT AMOUNT & DETAILS */}
            {billDetailTab === 'edit' && (
              <form onSubmit={handleSaveBillEdits} className="space-y-3 text-xs font-sans">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-5 p-2.5 bg-amber-50/70 dark:bg-amber-950/30 rounded-[10px] border border-amber-200/80 dark:border-amber-900/60">
                    <label className="block font-semibold text-amber-900 dark:text-amber-300 mb-1">
                      Scheduled Amount ({currency}) *
                    </label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1.5 text-amber-700 dark:text-amber-400 font-bold text-xs">
                        {currency}
                      </span>
                      <input
                        type="number"
                        required
                        value={editBillAmount}
                        onChange={(e) => setEditBillAmount(e.target.value)}
                        placeholder="e.g. 350000"
                        className="w-full border border-amber-300 dark:border-amber-700 rounded-[10px] pl-11 pr-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-sm tabular-nums focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-7">
                    <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Bill Obligation Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={editBillName}
                      onChange={(e) => setEditBillName(e.target.value)}
                      className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Category</label>
                    <select
                      value={editBillCategory}
                      onChange={(e: any) => setEditBillCategory(e.target.value)}
                      className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] capitalize"
                    >
                      <option value="rent">Facility Rent / Lease</option>
                      <option value="utilities">ESCOM Electricity / Water Utilities</option>
                      <option value="services">Security / Waste / Services</option>
                      <option value="supplies">Supplies / Gas / Reagents</option>
                      <option value="other">Other Overhead</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Payment Frequency</label>
                    <select
                      value={editBillFrequency}
                      onChange={(e: any) => setEditBillFrequency(e.target.value)}
                      className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] capitalize"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="weekly">Weekly</option>
                      <option value="annual">Annual</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Due Day of Month</label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={editBillDueDay}
                      onChange={(e) => setEditBillDueDay(e.target.value)}
                      className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Vendor / Account / Meter Reference Notes
                  </label>
                  <input
                    type="text"
                    value={editBillDesc}
                    onChange={(e) => setEditBillDesc(e.target.value)}
                    placeholder="e.g. Landlord Account # 9812-4819 / ESCOM Meter # 839210"
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6]"
                  />
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                  <button
                    type="button"
                    onClick={handleDeleteBill}
                    className="px-3 py-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-[10px] font-bold flex items-center gap-1.5 transition-all text-xs cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Bill
                  </button>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedBillForDetail(null)}
                      className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-[10px] shadow-xs flex items-center gap-1.5 cursor-pointer"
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
              <div className="space-y-3 overflow-y-auto flex-1 min-h-0 pr-0.5">
                {(() => {
                  const history = getBillHistory(selectedBillForDetail);
                  const totalSpent = history.reduce((sum, t) => sum + t.amount, 0);

                  if (history.length === 0) {
                    return (
                      <div className="p-6 text-center bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-dashed border-[#d9dcee] dark:border-[#2c3262] space-y-2.5">
                        <History className="w-7 h-7 text-[#4a5072] dark:text-[#b4bad6] mx-auto" />
                        <div>
                          <h4 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-sm">No Payment Records Found</h4>
                          <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-1 max-w-sm mx-auto">
                            No expense disbursements have been logged for "{selectedBillForDetail.name}" yet.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setBillDetailTab('pay')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-[10px] shadow-xs cursor-pointer"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          Record First Settlement
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs px-3 py-2 bg-amber-50/60 dark:bg-amber-950/30 rounded-[10px] border border-amber-200/60 dark:border-amber-900/60 tabular-nums">
                        <span className="text-amber-950 dark:text-amber-200 font-bold">
                          {history.length} Payment Settlements Logged
                        </span>
                        <span className="text-amber-900 dark:text-amber-300 font-bold">
                          Total Paid: {currency} {totalSpent.toLocaleString()}
                        </span>
                      </div>

                      <div className="max-h-[240px] overflow-y-auto divide-y divide-[#d9dcee] dark:divide-[#2c3262] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px]">
                        {history.slice().reverse().map((t) => (
                          <div key={t.id} className="px-3 py-2 text-xs flex items-center justify-between hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] transition-colors">
                            <div className="min-w-0 pr-3">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[#1a1d33] dark:text-[#e8eaf6]">{t.description}</span>
                                <span className="text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.5 rounded">
                                  Completed
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 mt-0.5 text-[11px] text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
                                <span>Date: <strong>{t.date}</strong></span>
                                {t.paymentMethod && <span>• Method: <strong>{t.paymentMethod}</strong></span>}
                                {t.referenceId && <span>• Ref: <strong>{t.referenceId}</strong></span>}
                              </div>
                            </div>

                            <div className="text-right shrink-0 tabular-nums">
                              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                {currency} {t.amount.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => setBillDetailTab('pay')}
                          className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-[10px] shadow-xs flex items-center gap-1.5 cursor-pointer"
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
              <form onSubmit={handleSettleFromDetail} className="space-y-3 text-xs font-sans">
                <div className="px-3 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] text-xs">
                  <p className="text-[#4a5072] dark:text-[#b4bad6]">
                    Recording a settlement disburses funds from reserves, logs the expense in the ledger, and updates payment history.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Settlement Amount ({currency}) *
                    </label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1.5 text-[#4a5072] dark:text-[#b4bad6] font-bold text-xs">
                        {currency}
                      </span>
                      <input
                        type="number"
                        required
                        value={settleAmount}
                        onChange={(e) => setSettleAmount(e.target.value)}
                        placeholder={selectedBillForDetail.estimatedAmount.toString()}
                        className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] pl-11 pr-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-sm tabular-nums focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Payment Method
                    </label>
                    <select
                      value={settleMethod}
                      onChange={(e: any) => setSettleMethod(e.target.value)}
                      className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6]"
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
                    <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Bank / Receipt / Meter Ref #
                    </label>
                    <input
                      type="text"
                      value={settleRef}
                      onChange={(e) => setSettleRef(e.target.value)}
                      placeholder="e.g. BT-928374"
                      className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Settlement Remarks / Payee Details
                  </label>
                  <input
                    type="text"
                    value={settleNotes}
                    onChange={(e) => setSettleNotes(e.target.value)}
                    placeholder="e.g. Paid August monthly building rent to landlord"
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                  <button
                    type="button"
                    onClick={() => setSelectedBillForDetail(null)}
                    className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-[10px] shadow-xs flex items-center gap-1.5 cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible">
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <Wallet className="w-4 h-4 shrink-0" />
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-[15px]">Pay & Settle Recurring Bill</h3>
                  <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">{payRecModal.item.name}</p>
                </div>
              </div>
              <button type="button" onClick={() => setPayRecModal({ isOpen: false, item: null, amount: '', notes: '' })} className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePayRecurringSubmit} className="space-y-3 text-xs font-sans">
              <div>
                <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Actual Settlement Amount ({currency}) *</label>
                <input
                  type="number"
                  required
                  value={payRecModal.amount}
                  onChange={(e) => setPayRecModal({ ...payRecModal, amount: e.target.value })}
                  className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-base tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">Receipt / Payment Reference</label>
                <input
                  type="text"
                  placeholder="e.g. Paid via Bank Transfer Ref: BT92837"
                  value={payRecModal.notes}
                  onChange={(e) => setPayRecModal({ ...payRecModal, notes: e.target.value })}
                  className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setPayRecModal({ isOpen: false, item: null, amount: '', notes: '' })}
                  className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-[10px] shadow-xs cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-2xl max-w-3xl w-full p-5 space-y-3.5 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <PrintHeader
                  settings={clinicSettings}
                  documentTitle="CONSOLIDATED FINANCIAL STATEMENT"
                  docNumber={`REP-${new Date().getFullYear()}-${reportPeriod.toUpperCase()}`}
                  docDate={new Date().toLocaleDateString('en-GB')}
                />
              </div>
              <button type="button" onClick={() => setIsPrintReportOpen(false)} className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white ml-4 cursor-pointer no-print">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] text-xs tabular-nums">
              <div>
                <span className="text-[#4a5072] dark:text-[#b4bad6] block text-[11px]">Total Gross Income</span>
                <strong className="text-emerald-700 dark:text-emerald-400 text-sm">{currency} {repTotalIncome.toLocaleString()}</strong>
              </div>
              <div>
                <span className="text-[#4a5072] dark:text-[#b4bad6] block text-[11px]">Total Operating Expenses</span>
                <strong className="text-rose-700 dark:text-rose-400 text-sm">{currency} {repTotalExpense.toLocaleString()}</strong>
              </div>
              <div>
                <span className="text-[#4a5072] dark:text-[#b4bad6] block text-[11px]">Net Operating Surplus</span>
                <strong className={`text-sm ${repNetSurplus >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                  {currency} {repNetSurplus.toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="space-y-1.5 text-xs font-sans">
              <h4 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] border-b border-[#d9dcee] dark:border-[#2c3262] pb-1">
                Income & Revenue Stream Breakdown
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 tabular-nums">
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
                    <div key={item.key} className="flex justify-between px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[8px] border border-[#d9dcee]/60 dark:border-[#2c3262]/60">
                      <span className="text-[#4a5072] dark:text-[#b4bad6] truncate pr-1">{item.label}</span>
                      <strong className="text-emerald-700 dark:text-emerald-400 shrink-0">{currency} {amt.toLocaleString()}</strong>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 text-xs font-sans">
              <h4 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] border-b border-[#d9dcee] dark:border-[#2c3262] pb-1">
                Expenditure Summary
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 tabular-nums">
                <div className="flex justify-between px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[8px] border border-[#d9dcee]/60 dark:border-[#2c3262]/60">
                  <span className="text-[#4a5072] dark:text-[#b4bad6] truncate pr-1">Monthly Salaries:</span>
                  <strong className="text-[#1a1d33] dark:text-[#e8eaf6] shrink-0">{currency} {monthlySalaryTotal.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[8px] border border-[#d9dcee]/60 dark:border-[#2c3262]/60">
                  <span className="text-[#4a5072] dark:text-[#b4bad6] truncate pr-1">Locum Shifts:</span>
                  <strong className="text-[#1a1d33] dark:text-[#e8eaf6] shrink-0">{currency} {locumSalaryTotal.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[8px] border border-[#d9dcee]/60 dark:border-[#2c3262]/60">
                  <span className="text-[#4a5072] dark:text-[#b4bad6] truncate pr-1">Facility Rent:</span>
                  <strong className="text-[#1a1d33] dark:text-[#e8eaf6] shrink-0">{currency} {rentExpenses.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[8px] border border-[#d9dcee]/60 dark:border-[#2c3262]/60">
                  <span className="text-[#4a5072] dark:text-[#b4bad6] truncate pr-1">Utilities:</span>
                  <strong className="text-[#1a1d33] dark:text-[#e8eaf6] shrink-0">{currency} {utilityExpenses.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[8px] border border-[#d9dcee]/60 dark:border-[#2c3262]/60">
                  <span className="text-[#4a5072] dark:text-[#b4bad6] truncate pr-1">Supplies Procurement:</span>
                  <strong className="text-[#1a1d33] dark:text-[#e8eaf6] shrink-0">{currency} {supplyExpenses.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between px-2.5 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[8px] border border-[#d9dcee]/60 dark:border-[#2c3262]/60">
                  <span className="text-[#4a5072] dark:text-[#b4bad6] truncate pr-1">Other Expenses:</span>
                  <strong className="text-[#1a1d33] dark:text-[#e8eaf6] shrink-0">{currency} {otherExpenses.toLocaleString()}</strong>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262] no-print">
              <button
                type="button"
                onClick={() => setIsPrintReportOpen(false)}
                className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] rounded-[10px] text-xs font-bold transition-all cursor-pointer"
              >
                Close Preview
              </button>
              <Button
                type="button"
                variant="primary"
                onClick={() => window.print()}
                className="rounded-[10px]"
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

      {/* MODAL 11: Cashier Shift Open / Close & Reconcile */}
      {isShiftModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-2xl max-w-lg w-full p-5 space-y-3.5 shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible">
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div>
                <h3 className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] text-[15px]">
                  {activeShift ? 'Close shift & reconcile till' : 'Open cashier shift'}
                </h3>
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
                  {activeShift
                    ? `${activeShift.cashierName} · Opened ${new Date(activeShift.openedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
                    : `Cashier: ${currentUser?.name || 'Not recorded'}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsShiftModalOpen(false)}
                className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeShift ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const counted = parseFloat(shiftCountedCash) || 0;
                  onCloseCashierShift?.(activeShift.id, {
                    countedCash: counted,
                    expectedCash: activeShiftLiveStats.expectedCash,
                    cashSalesTotal: activeShiftLiveStats.cashSalesTotal,
                    mobileMoneyTotal: activeShiftLiveStats.mobileMoneyTotal,
                    cardTotal: activeShiftLiveStats.cardTotal,
                    insuranceTotal: activeShiftLiveStats.insuranceTotal,
                    otherTotal: activeShiftLiveStats.otherTotal,
                    paymentsCount: activeShiftLiveStats.paymentsCount,
                    notes: shiftNotes.trim() || undefined
                  });
                  setIsShiftModalOpen(false);
                }}
                className="space-y-3 text-[13px]"
              >
                <div className="grid grid-cols-2 gap-2 p-3 rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] tabular-nums">
                  <div>
                    <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">Opening float</div>
                    <div className="font-bold">{currency} {Number(activeShift.openingFloat || 0).toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">Cash collected</div>
                    <div className="font-bold">{currency} {activeShiftLiveStats.cashSalesTotal.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">Mobile money</div>
                    <div className="font-bold">{currency} {activeShiftLiveStats.mobileMoneyTotal.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">Card &amp; other</div>
                    <div className="font-bold">
                      {currency} {(activeShiftLiveStats.cardTotal + activeShiftLiveStats.insuranceTotal + activeShiftLiveStats.otherTotal).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between px-3 py-2 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white font-bold tabular-nums">
                  <span>Expected cash in drawer</span>
                  <span className="text-[15px]">{currency} {activeShiftLiveStats.expectedCash.toLocaleString()}</span>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Counted physical cash ({currency})
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={shiftCountedCash}
                    onChange={(e) => setShiftCountedCash(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] font-bold text-sm tabular-nums focus:outline-none focus:border-[#7c5cf0]"
                  />
                  {shiftCountedCash !== '' && (
                    <div className="text-[12px] mt-1 font-semibold tabular-nums">
                      {(() => {
                        const variance = (parseFloat(shiftCountedCash) || 0) - activeShiftLiveStats.expectedCash;
                        if (variance === 0) return <span className="text-emerald-700 dark:text-emerald-300">Drawer balances exactly (0 variance)</span>;
                        if (variance > 0) return <span className="text-[#1d4ed8] dark:text-[#93c5fd]">Overage: +{currency} {variance.toLocaleString()}</span>;
                        return <span className="text-[#be123c] dark:text-[#fb7185]">Shortage: {currency} {variance.toLocaleString()}</span>;
                      })()}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    Reconciliation notes (optional)
                  </label>
                  <input
                    type="text"
                    value={shiftNotes}
                    onChange={(e) => setShiftNotes(e.target.value)}
                    placeholder="e.g. Verified cash handover to supervisor"
                    className="w-full px-3 py-1.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[13px] focus:outline-none focus:border-[#7c5cf0]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262]">
                  <button
                    type="button"
                    onClick={() => setIsShiftModalOpen(false)}
                    className="px-4 py-2 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] font-semibold cursor-pointer text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e6] text-white font-bold cursor-pointer text-xs"
                  >
                    Close &amp; save shift
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onOpenCashierShift?.(parseFloat(shiftOpeningFloat) || 0, shiftNotes.trim() || undefined);
                  setIsShiftModalOpen(false);
                }}
                className="space-y-3 text-[13px]"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[12px] font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Opening cash float ({currency})
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={shiftOpeningFloat}
                      onChange={(e) => setShiftOpeningFloat(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] font-bold text-sm tabular-nums focus:outline-none focus:border-[#7c5cf0]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Shift notes (optional)
                    </label>
                    <input
                      type="text"
                      value={shiftNotes}
                      onChange={(e) => setShiftNotes(e.target.value)}
                      placeholder="e.g. Morning counter drawer"
                      className="w-full px-3 py-1.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] text-[13px] focus:outline-none focus:border-[#7c5cf0]"
                    />
                  </div>
                </div>

                {cashierShifts.filter(s => s.status === 'closed').length > 0 && (
                  <div className="pt-2 border-t border-[#d9dcee] dark:border-[#2c3262] space-y-1.5">
                    <div className="text-[11.5px] font-semibold text-[#4a5072] dark:text-[#b4bad6]">Recent closed shifts</div>
                    <div className="space-y-1 max-h-[110px] overflow-y-auto">
                      {cashierShifts.filter(s => s.status === 'closed').slice(0, 4).map(s => (
                        <div key={s.id} className="flex justify-between text-[12px] px-2.5 py-1.5 rounded-lg bg-[#f4f5fb] dark:bg-[#0b0e1f] tabular-nums">
                          <span>{s.cashierName} · {(s.closedAt || s.openedAt).slice(0, 10)}</span>
                          <span className="font-semibold">
                            Counted {currency} {(s.countedCash || 0).toLocaleString()} (var {(s.variance || 0) >= 0 ? '+' : ''}{(s.variance || 0).toLocaleString()})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262]">
                  <button
                    type="button"
                    onClick={() => setIsShiftModalOpen(false)}
                    className="px-4 py-2 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] font-semibold cursor-pointer text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e6] text-white font-bold cursor-pointer text-xs"
                  >
                    Open cashier shift
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
