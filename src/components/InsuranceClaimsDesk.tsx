import React, { useState, useMemo } from 'react';
import { Invoice, Patient, FinancialTransaction, InsuranceProvider } from '../types';
import { PrintHeader } from './ClinicLogo';
import { getProviderBadgeStyle } from '../utils/tariffEngine';
import { 
  ShieldCheck, 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  Search, 
  Filter, 
  FileText, 
  FileSpreadsheet,
  DollarSign, 
  Building2, 
  Layers, 
  CheckCircle2, 
  XCircle, 
  Printer, 
  ChevronRight, 
  Send, 
  CreditCard, 
  RotateCcw,
  Sparkles,
  ExternalLink,
  PlusCircle,
  X,
  Check,
  Edit
} from 'lucide-react';

interface InsuranceClaimsDeskProps {
  invoices: Invoice[];
  patients: Patient[];
  transactions: FinancialTransaction[];
  insuranceProviders?: InsuranceProvider[];
  currency?: string;
  clinicName?: string;
  onUpdateInvoiceClaimStatus?: (
    invoiceId: string, 
    claimStatus: 'pending' | 'submitted' | 'approved' | 'rejected' | 'settled' | 'not_applicable', 
    claimReferenceNumber?: string, 
    claimSettledAmount?: number, 
    claimSettledDate?: string, 
    notes?: string
  ) => void;
  onBatchSubmitClaims?: (providerId: string, invoiceIds: string[], batchReference: string) => void;
  onAddTransaction: (transaction: Omit<FinancialTransaction, 'id' | 'date'>) => void;
}

export default function InsuranceClaimsDesk({
  invoices,
  patients,
  transactions,
  insuranceProviders = [],
  currency = 'MWK',
  clinicName = 'MediCore OPD Clinic',
  onUpdateInvoiceClaimStatus,
  onBatchSubmitClaims,
  onAddTransaction
}: InsuranceClaimsDeskProps) {
  // Filter states
  const [selectedProviderFilter, setSelectedProviderFilter] = useState<string>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Selected invoices for batch operations
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<string[]>([]);
  const [isBatchModalOpen, setIsBatchModalOpen] = useState<boolean>(false);
  const [batchRefInput, setBatchRefInput] = useState<string>(() => `BATCH-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`);

  // Settle Claim Modal State
  const [settlingInvoice, setSettlingInvoice] = useState<Invoice | null>(null);
  const [settleAmount, setSettleAmount] = useState<string>('');
  const [settleMethod, setSettleMethod] = useState<string>('Bank Transfer');
  const [settleRefNumber, setSettleRefNumber] = useState<string>('');
  const [settleDate, setSettleDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [settleNotes, setSettleNotes] = useState<string>('');

  // Claim Details / Printable Slip Modal
  const [viewingClaimInvoice, setViewingClaimInvoice] = useState<Invoice | null>(null);

  // Edit Pre-auth / Policy Modal
  const [editingClaimInvoice, setEditingClaimInvoice] = useState<Invoice | null>(null);
  const [editClaimRef, setEditClaimRef] = useState<string>('');
  const [editPreAuthCode, setEditPreAuthCode] = useState<string>('');

  // Filter invoices that belong to insurance / microfinance schemes configured in settings
  const insuranceInvoices = useMemo(() => {
    return invoices.filter(inv => {
      const isConfiguredInsurance = insuranceProviders.some(p => p.id === inv.insuranceProviderId && p.id !== 'INS-CASH');
      const hasInsurance = isConfiguredInsurance ||
        (inv.insuranceClaimAmount && inv.insuranceClaimAmount > 0 && inv.insuranceProviderId && inv.insuranceProviderId !== 'INS-CASH');
      return hasInsurance && inv.status !== 'voided';
    });
  }, [invoices, insuranceProviders]);

  // Filtered claims list
  const filteredClaims = useMemo(() => {
    return insuranceInvoices.filter(inv => {
      if (selectedProviderFilter !== 'all' && inv.insuranceProviderId !== selectedProviderFilter) {
        return false;
      }
      if (selectedStatusFilter !== 'all') {
        const currentStatus = inv.claimStatus || 'pending';
        if (currentStatus !== selectedStatusFilter) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const patient = patients.find(p => p.id === inv.patientId);
        const provName = insuranceProviders.find(p => p.id === inv.insuranceProviderId)?.name || '';
        const matchesName = inv.patientName.toLowerCase().includes(q);
        const matchesInvId = inv.id.toLowerCase().includes(q);
        const matchesPolicy = (inv.insurancePolicyNumber || '').toLowerCase().includes(q);
        const matchesProvider = provName.toLowerCase().includes(q);
        const matchesRef = (inv.claimReference || '').toLowerCase().includes(q);
        const matchesBatch = (inv.claimBatchReference || '').toLowerCase().includes(q);
        const matchesPatientId = (patient?.id || '').toLowerCase().includes(q);
        if (!matchesName && !matchesInvId && !matchesPolicy && !matchesProvider && !matchesRef && !matchesBatch && !matchesPatientId) {
          return false;
        }
      }
      return true;
    });
  }, [insuranceInvoices, selectedProviderFilter, selectedStatusFilter, searchQuery, patients, insuranceProviders]);

  // KPI Calculations
  const stats = useMemo(() => {
    let totalClaimBilled = 0;
    let pendingCount = 0;
    let pendingAmount = 0;
    let submittedCount = 0;
    let submittedAmount = 0;
    let approvedCount = 0;
    let approvedAmount = 0;
    let settledCount = 0;
    let settledAmount = 0;
    let totalCopaysRequired = 0;
    let totalCopaysCollected = 0;

    insuranceInvoices.forEach(inv => {
      const claimAmt = inv.insuranceClaimAmount || (inv.totalAmount - (inv.patientCopayAmount || 0));
      const copayRequired = inv.patientCopayAmount || 0;
      const copayPaid = inv.copayPaidAmount || (inv.status === 'paid' ? copayRequired : Math.min(copayRequired, inv.paidAmount));

      totalClaimBilled += claimAmt;
      totalCopaysRequired += copayRequired;
      totalCopaysCollected += copayPaid;

      const status = inv.claimStatus || 'pending';
      if (status === 'pending') {
        pendingCount++;
        pendingAmount += claimAmt;
      } else if (status === 'submitted') {
        submittedCount++;
        submittedAmount += claimAmt;
      } else if (status === 'approved') {
        approvedCount++;
        approvedAmount += claimAmt;
      } else if (status === 'settled') {
        settledCount++;
        settledAmount += inv.claimSettledAmount || claimAmt;
      }
    });

    const outstandingClaimsAmount = pendingAmount + submittedAmount + approvedAmount;

    return {
      totalClaimBilled,
      outstandingClaimsAmount,
      pendingCount,
      pendingAmount,
      submittedCount,
      submittedAmount,
      approvedCount,
      approvedAmount,
      settledCount,
      settledAmount,
      totalCopaysRequired,
      totalCopaysCollected,
      totalClaimsCount: insuranceInvoices.length
    };
  }, [insuranceInvoices]);

  // Handlers
  const handleOpenSettleModal = (inv: Invoice) => {
    setSettlingInvoice(inv);
    const claimAmt = inv.insuranceClaimAmount || (inv.totalAmount - (inv.patientCopayAmount || 0));
    setSettleAmount(claimAmt.toString());
    setSettleRefNumber(`REMIT-${Date.now().toString().slice(-6)}`);
    setSettleDate(new Date().toISOString().slice(0, 10));
    setSettleNotes(`Insurer remittance payment for invoice ${inv.id}`);
  };

  const handleConfirmSettleClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlingInvoice) return;

    const amt = parseFloat(settleAmount) || (settlingInvoice.insuranceClaimAmount || 0);

    if (onUpdateInvoiceClaimStatus) {
      onUpdateInvoiceClaimStatus(
        settlingInvoice.id,
        'settled',
        settleRefNumber.trim() || undefined,
        amt,
        settleDate,
        settleNotes.trim() || undefined
      );
    }

    // Log the transaction as insurance reimbursement income
    const settlingProv = insuranceProviders.find(p => p.id === settlingInvoice.insuranceProviderId);
    onAddTransaction({
      type: 'income',
      category: settlingInvoice.items[0]?.type || 'consultation',
      amount: amt,
      description: `[INSURANCE REIMBURSEMENT] ${settlingProv?.name || 'Scheme'} payout for Invoice ${settlingInvoice.id} (${settlingInvoice.patientName}) via ${settleMethod} [Ref: ${settleRefNumber}]`,
      paymentMethod: settleMethod,
      referenceId: settlingInvoice.id
    });

    setSettlingInvoice(null);
  };

  const handleOpenEditClaim = (inv: Invoice) => {
    setEditingClaimInvoice(inv);
    setEditClaimRef(inv.claimReference || '');
    setEditPreAuthCode(inv.preAuthCode || '');
  };

  const handleSaveClaimDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClaimInvoice) return;

    if (onUpdateInvoiceClaimStatus) {
      onUpdateInvoiceClaimStatus(
        editingClaimInvoice.id,
        editingClaimInvoice.claimStatus || 'pending',
        editClaimRef.trim() || undefined,
        undefined,
        undefined,
        undefined
      );
    }

    setEditingClaimInvoice(null);
  };

  const handleQuickStatusChange = (inv: Invoice, newStatus: 'pending' | 'submitted' | 'approved' | 'rejected') => {
    if (onUpdateInvoiceClaimStatus) {
      onUpdateInvoiceClaimStatus(
        inv.id,
        newStatus,
        inv.claimReference,
        undefined,
        undefined,
        undefined
      );
    }
  };

  const handleSelectAll = () => {
    if (selectedInvoiceIds.length === filteredClaims.length) {
      setSelectedInvoiceIds([]);
    } else {
      setSelectedInvoiceIds(filteredClaims.map(c => c.id));
    }
  };

  const handleToggleSelectInvoice = (id: string) => {
    setSelectedInvoiceIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleExecuteBatchSubmission = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedInvoiceIds.length === 0) return;

    if (onBatchSubmitClaims) {
      onBatchSubmitClaims(selectedProviderFilter, selectedInvoiceIds, batchRefInput.trim());
    } else if (onUpdateInvoiceClaimStatus) {
      selectedInvoiceIds.forEach(id => {
        onUpdateInvoiceClaimStatus(id, 'submitted', batchRefInput.trim());
      });
    }

    setIsBatchModalOpen(false);
    setSelectedInvoiceIds([]);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Overview */}
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d9dcee] dark:border-[#2c3262] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#1a1d33] dark:text-white text-base">Insurance & Microfinance Claims Management</h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">Manage health insurer claims, microfinance cover, tiered billing submissions, and reimbursement settlements.</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {selectedInvoiceIds.length > 0 && (
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(true)}
                className="px-3.5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-bold rounded-[10px] transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Batch ({selectedInvoiceIds.length} Claims)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const p = encodeURIComponent(selectedProviderFilter || 'all');
                const s = encodeURIComponent(selectedStatusFilter || 'all');
                window.open(`/api/reports/insurer-edi?providerId=${p}&status=${s}&format=csv`, '_blank');
              }}
              className="px-3 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#b9bfdc] dark:border-[#3a4180] text-xs font-bold rounded-[10px] transition-all flex items-center gap-1.5 cursor-pointer"
              title="Export filtered insurer claims as standardized EDI CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#4a5072] dark:text-[#b4bad6]" />
              <span>EDI CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const p = encodeURIComponent(selectedProviderFilter || 'all');
                const s = encodeURIComponent(selectedStatusFilter || 'all');
                window.open(`/api/reports/insurer-edi?providerId=${p}&status=${s}&format=xml`, '_blank');
              }}
              className="px-3 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#b9bfdc] dark:border-[#3a4180] text-xs font-bold rounded-[10px] transition-all flex items-center gap-1.5 cursor-pointer"
              title="Export filtered insurer claims as standardized EDI XML"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#4a5072] dark:text-[#b4bad6]" />
              <span>EDI XML</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#b9bfdc] dark:border-[#3a4180] text-xs font-bold rounded-[10px] transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#4a5072] dark:text-[#b4bad6]" />
              <span>Print Summary</span>
            </button>
          </div>
        </div>

        {/* Metric Cards Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="p-3.5 rounded-[12px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262]">
            <span className="text-[10px] font-mono uppercase font-bold text-[#5b3fd0] dark:text-[#c4b5fd] block">Total Claims Billed</span>
            <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#1a1d33] dark:text-white mt-0.5">
              {currency} {stats.totalClaimBilled.toLocaleString()}
            </p>
            <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6]">{stats.totalClaimsCount} total claims</span>
          </div>

          <div className="p-3.5 rounded-[12px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262]">
            <span className="text-[10px] font-mono uppercase font-bold text-amber-700 dark:text-amber-300 block">Pending Submission</span>
            <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#1a1d33] dark:text-white mt-0.5">
              {currency} {stats.pendingAmount.toLocaleString()}
            </p>
            <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6]">{stats.pendingCount} claims unsubmitted</span>
          </div>

          <div className="p-3.5 rounded-[12px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262]">
            <span className="text-[10px] font-mono uppercase font-bold text-blue-700 dark:text-blue-300 block">Submitted & In Review</span>
            <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#1a1d33] dark:text-white mt-0.5">
              {currency} {(stats.submittedAmount + stats.approvedAmount).toLocaleString()}
            </p>
            <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6]">{stats.submittedCount + stats.approvedCount} claims awaiting payout</span>
          </div>

          <div className="p-3.5 rounded-[12px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262]">
            <span className="text-[10px] font-mono uppercase font-bold text-emerald-700 dark:text-emerald-300 block">Settled Reimbursements</span>
            <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-0.5">
              {currency} {stats.settledAmount.toLocaleString()}
            </p>
            <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6]">{stats.settledCount} claims reimbursed</span>
          </div>

          <div className="p-3.5 rounded-[12px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] col-span-2 sm:col-span-1">
            <span className="text-[10px] font-mono uppercase font-bold text-[#4a5072] dark:text-[#b4bad6] block">Patient Copays Collected</span>
            <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#1a1d33] dark:text-white mt-0.5">
              {currency} {stats.totalCopaysCollected.toLocaleString()}
            </p>
            <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6]">of {currency} {stats.totalCopaysRequired.toLocaleString()} copay liability</span>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2">
          {/* Search Box */}
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-[#4a5072] dark:text-[#b4bad6] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by patient, policy #, invoice ID, or claim ref..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-xs text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Provider Filter */}
          <div className="sm:col-span-4">
            <select
              value={selectedProviderFilter}
              onChange={(e) => setSelectedProviderFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30 cursor-pointer"
            >
              <option value="all">All Insurance & Microfinance Schemes ({insuranceInvoices.length})</option>
              {insuranceProviders.filter(p => p.id !== 'INS-CASH').map(prov => {
                const count = insuranceInvoices.filter(i => i.insuranceProviderId === prov.id).length;
                return (
                  <option key={prov.id} value={prov.id}>
                    {prov.name} ({count} claims)
                  </option>
                );
              })}
            </select>
          </div>

          {/* Status Filter */}
          <div className="sm:col-span-3">
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30 cursor-pointer"
            >
              <option value="all">All Claim Statuses</option>
              <option value="pending">Pending Submission ({stats.pendingCount})</option>
              <option value="submitted">Submitted to Insurer ({stats.submittedCount})</option>
              <option value="approved">Approved / Authorized ({stats.approvedCount})</option>
              <option value="settled">Settled & Paid ({stats.settledCount})</option>
              <option value="rejected">Rejected / Queried</option>
            </select>
          </div>
        </div>
      </div>

      {/* Claims List Table / Cards */}
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] overflow-hidden">
        <div className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="selectAllClaims"
              checked={selectedInvoiceIds.length > 0 && selectedInvoiceIds.length === filteredClaims.length}
              onChange={handleSelectAll}
              className="w-4 h-4 rounded accent-[#7c5cf0] cursor-pointer"
            />
            <label htmlFor="selectAllClaims" className="text-xs font-bold text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer">
              Select All Shown ({filteredClaims.length} Claims)
            </label>
          </div>

          <span className="text-xs font-mono font-medium text-[#4a5072] dark:text-[#b4bad6]">
            Showing {filteredClaims.length} of {insuranceInvoices.length} total scheme claims
          </span>
        </div>

        {filteredClaims.length === 0 ? (
          <div className="p-12 text-center text-[#4a5072] dark:text-[#b4bad6] space-y-2">
            <ShieldCheck className="w-12 h-12 mx-auto stroke-1 text-[#b9bfdc] dark:text-[#3a4180]" />
            <p className="text-sm font-semibold text-[#1a1d33] dark:text-white">No insurance claims match the active filters.</p>
            <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">Register insured patients during triage or adjust your search filter above.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#d9dcee] dark:divide-[#2c3262]">
            {filteredClaims.map((inv) => {
              const isSelected = selectedInvoiceIds.includes(inv.id);
              const claimAmt = inv.insuranceClaimAmount || (inv.totalAmount - (inv.patientCopayAmount || 0));
              const copayAmt = inv.patientCopayAmount || 0;
              const copayPaid = inv.copayPaidAmount || (inv.status === 'paid' ? copayAmt : Math.min(copayAmt, inv.paidAmount));
              const isCopayCleared = copayPaid >= copayAmt;
              const status = inv.claimStatus || 'pending';
              const provStyle = getProviderBadgeStyle(inv.insuranceProviderId);

              return (
                <div
                  key={inv.id}
                  className={`p-4 transition-all hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    isSelected ? 'bg-[#ede9fe]/40 dark:bg-[#2a1f5c]/30' : ''
                  }`}
                >
                  {/* Left Col: Checkbox, Patient, Provider & Policy */}
                  <div className="flex items-start gap-3 flex-1 min-w-[260px]">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggleSelectInvoice(inv.id)}
                      className="mt-1 w-4 h-4 rounded accent-[#7c5cf0] cursor-pointer shrink-0"
                    />

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-sm text-[#1a1d33] dark:text-white">{inv.patientName}</h4>
                        <span className="text-[10px] font-mono bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] px-2 py-0.5 rounded-[6px] font-bold">
                          {inv.id}
                        </span>
                        <span className="text-[10px] font-mono text-[#4a5072] dark:text-[#b4bad6]">
                          Reg: {inv.patientId}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-[6px] border ${provStyle.bg} ${provStyle.text} ${provStyle.border} flex items-center gap-1`}>
                          <ShieldCheck className="w-3 h-3" />
                          <span>{insuranceProviders.find(p => p.id === inv.insuranceProviderId)?.name || 'Insurance Scheme'}</span>
                        </span>

                        <span className="text-xs font-mono text-[#4a5072] dark:text-[#b4bad6] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] px-2 py-0.5 rounded-[6px]">
                          Policy #: <strong className="text-[#1a1d33] dark:text-white">{inv.insurancePolicyNumber || 'N/A'}</strong>
                        </span>

                        {inv.claimReference && (
                          <span className="text-[11px] font-mono bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] px-2 py-0.5 rounded-[6px] border border-[#c4b5fd] dark:border-[#4c3a94]">
                            Ref: {inv.claimReference}
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] pt-0.5">
                        Services: {inv.items.map(it => it.description).join(', ').slice(0, 75)}
                        {inv.items.map(it => it.description).join(', ').length > 75 ? '...' : ''}
                      </p>
                    </div>
                  </div>

                  {/* Middle Col: Financial Breakdown (Claim vs Copay) */}
                  <div className="grid grid-cols-3 gap-3 text-xs font-mono tabular-nums p-3 rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] shrink-0 min-w-[320px]">
                    <div>
                      <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] uppercase block font-sans">Total Tariff</span>
                      <strong className="text-[#1a1d33] dark:text-white">{currency} {inv.totalAmount.toLocaleString()}</strong>
                    </div>

                    <div>
                      <span className="text-[10px] text-[#5b3fd0] dark:text-[#c4b5fd] uppercase block font-sans font-bold">Insurer Claim</span>
                      <strong className="text-[#5b3fd0] dark:text-[#c4b5fd] text-sm font-bold">{currency} {claimAmt.toLocaleString()}</strong>
                    </div>

                    <div>
                      <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] uppercase block font-sans">Patient Copay</span>
                      <div className="flex items-center gap-1">
                        <strong className="text-[#1a1d33] dark:text-white">{currency} {copayAmt.toLocaleString()}</strong>
                        {isCopayCleared ? (
                          <span className="text-[9px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.5 rounded-[4px]">PAID</span>
                        ) : (
                          <span className="text-[9px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded-[4px]">DUE</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Col: Status Badge & Interactive Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 justify-end shrink-0">
                    {/* Status Badge */}
                    <div className="mr-1">
                      {status === 'pending' && (
                        <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-[6px] bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>Pending Subm.</span>
                        </span>
                      )}
                      {status === 'submitted' && (
                        <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-[6px] bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-center gap-1">
                          <Send className="w-3 h-3" />
                          <span>Submitted</span>
                        </span>
                      )}
                      {status === 'approved' && (
                        <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#c4b5fd] dark:border-[#4c3a94] flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          <span>Approved</span>
                        </span>
                      )}
                      {status === 'settled' && (
                        <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-[6px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Settled / Paid</span>
                        </span>
                      )}
                      {status === 'rejected' && (
                        <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-[6px] bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800 flex items-center gap-1">
                          <XCircle className="w-3 h-3" />
                          <span>Rejected</span>
                        </span>
                      )}
                    </div>

                    {/* Action Dropdown / Buttons */}
                    {status !== 'settled' && (
                      <button
                        type="button"
                        onClick={() => handleOpenSettleModal(inv)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-[8px] cursor-pointer flex items-center gap-1 transition-all"
                        title="Record insurer reimbursement payout"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Settle Claim</span>
                      </button>
                    )}

                    {status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleQuickStatusChange(inv, 'submitted')}
                        className="px-2.5 py-1.5 bg-[#ede9fe] hover:bg-[#ddd6fe] text-[#5b3fd0] dark:bg-[#2a1f5c] dark:hover:bg-[#362875] dark:text-[#c4b5fd] font-bold text-xs rounded-[8px] border border-[#c4b5fd] dark:border-[#4c3a94] cursor-pointer flex items-center gap-1 transition-all"
                        title="Mark claim as submitted"
                      >
                        <Send className="w-3 h-3" />
                        <span>Mark Sent</span>
                      </button>
                    )}

                    {status === 'submitted' && (
                      <button
                        type="button"
                        onClick={() => handleQuickStatusChange(inv, 'approved')}
                        className="px-2.5 py-1.5 bg-[#ede9fe] hover:bg-[#ddd6fe] text-[#5b3fd0] dark:bg-[#2a1f5c] dark:hover:bg-[#362875] dark:text-[#c4b5fd] font-bold text-xs rounded-[8px] border border-[#c4b5fd] dark:border-[#4c3a94] cursor-pointer flex items-center gap-1 transition-all"
                        title="Mark claim as approved by insurer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Approve</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setViewingClaimInvoice(inv)}
                      className="p-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#d9dcee] dark:border-[#2c3262] rounded-[8px] cursor-pointer transition-all"
                      title="View & Print Claim Sheet"
                    >
                      <FileText className="w-4 h-4 text-[#4a5072] dark:text-[#b4bad6]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEditClaim(inv)}
                      className="p-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#d9dcee] dark:border-[#2c3262] rounded-[8px] cursor-pointer transition-all"
                      title="Edit Claim Reference & Pre-auth code"
                    >
                      <Edit className="w-4 h-4 text-[#4a5072] dark:text-[#b4bad6]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL 1: Settle Insurance Claim Reimbursement */}
      {settlingInvoice && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-xl w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible p-4 sm:p-5 space-y-3 animate-in fade-in zoom-in duration-150">
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-[10px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold shrink-0">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-white text-sm sm:text-base leading-tight">Record Insurer Claim Settlement</h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                    Reconcile reimbursement payout from {insuranceProviders.find(p => p.id === settlingInvoice.insuranceProviderId)?.name || 'Insurance Scheme'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettlingInvoice(null)}
                className="text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmSettleClaim} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] font-mono">
                <div className="font-sans">
                  <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] block">Patient / Invoice</span>
                  <strong className="text-[#1a1d33] dark:text-white truncate block">{settlingInvoice.patientName} ({settlingInvoice.id})</strong>
                </div>
                <div>
                  <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] font-sans block">Policy Number</span>
                  <strong className="text-[#1a1d33] dark:text-white">{settlingInvoice.insurancePolicyNumber || 'N/A'}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] font-sans block">Claim Liability</span>
                  <strong className="text-[#5b3fd0] dark:text-[#c4b5fd] tabular-nums">{currency} {(settlingInvoice.insuranceClaimAmount || 0).toLocaleString()}</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                    Reimbursed Amount ({currency}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={settleAmount}
                    onChange={(e) => setSettleAmount(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-bold font-mono tabular-nums border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                    Payment / Settlement Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={settleDate}
                    onChange={(e) => setSettleDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                    Remittance Channel *
                  </label>
                  <select
                    value={settleMethod}
                    onChange={(e) => setSettleMethod(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-semibold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30 cursor-pointer"
                  >
                    <option value="Bank Transfer">Electronic Bank Transfer / EFT</option>
                    <option value="Cheque">Corporate Insurer Cheque</option>
                    <option value="Airtel Money">Airtel Money Merchant</option>
                    <option value="TNM Mpamba">TNM Mpamba Merchant</option>
                    <option value="Cash">Cash Settlement</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                    Remittance / Bank Reference #
                  </label>
                  <input
                    type="text"
                    value={settleRefNumber}
                    onChange={(e) => setSettleRefNumber(e.target.value)}
                    placeholder="e.g. MASM-EFT-9902"
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                  Settlement &amp; Reconciliation Notes
                </label>
                <input
                  type="text"
                  value={settleNotes}
                  onChange={(e) => setSettleNotes(e.target.value)}
                  placeholder="Optional notes regarding deduction, tax withholding or batch payment..."
                  className="w-full px-2.5 py-1.5 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setSettlingInvoice(null)}
                  className="px-4 py-2 text-xs font-bold text-[#4a5072] dark:text-[#b4bad6] border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] rounded-[10px] transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-[10px] transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Confirm Settlement &amp; Post to Ledger</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Batch Claims Submission */}
      {isBatchModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-md w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible p-4 sm:p-5 space-y-3 animate-in fade-in zoom-in duration-150">
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center font-bold shrink-0">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-white text-sm sm:text-base">Generate Claims Batch Remittance</h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">Submit {selectedInvoiceIds.length} claims simultaneously to insurer</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                className="text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteBatchSubmission} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                  Batch Remittance Reference Number *
                </label>
                <input
                  type="text"
                  required
                  value={batchRefInput}
                  onChange={(e) => setBatchRefInput(e.target.value)}
                  placeholder="e.g. BATCH-MASM-2026-08"
                  className="w-full px-2.5 py-1.5 text-sm font-bold font-mono border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                />
              </div>

              <div className="p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] text-xs flex justify-between items-center">
                <div>
                  <span className="text-[#5b3fd0] dark:text-[#c4b5fd] font-bold block">Batch Summary</span>
                  <span className="text-[#4a5072] dark:text-[#b4bad6]">Claims Selected: <strong className="text-[#1a1d33] dark:text-white">{selectedInvoiceIds.length}</strong></span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] block">Total Claim Value</span>
                  <strong className="text-sm text-[#5b3fd0] dark:text-[#c4b5fd] font-mono tabular-nums">
                    {currency} {insuranceInvoices.filter(i => selectedInvoiceIds.includes(i.id)).reduce((sum, i) => sum + (i.insuranceClaimAmount || 0), 0).toLocaleString()}
                  </strong>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setIsBatchModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-[#4a5072] dark:text-[#b4bad6] border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] rounded-[10px] transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#7c5cf0] hover:bg-[#6a48e0] rounded-[10px] transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Submit Batch</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: View & Print Claim Slip Sheet */}
      {viewingClaimInvoice && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-150 print:max-h-none print:overflow-visible print:border-none print:shadow-none">
            <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-3 shrink-0 no-print">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center font-bold shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-white text-sm sm:text-base">Insurance Claim Voucher &amp; Summary</h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                    Formal claim remittance advice for {insuranceProviders.find(p => p.id === viewingClaimInvoice.insuranceProviderId)?.name || 'Insurance Scheme'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-bold rounded-[8px] transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Slip</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewingClaimInvoice(null)}
                  className="text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white p-1 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Claim Slip Body */}
            <div className="overflow-y-auto p-4 sm:p-5 print:overflow-visible print:p-0">
              <div className="print-container p-5 bg-[#f4f5fb] dark:bg-[#0b0e1f] print:bg-white print:text-black rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] print:border-slate-300 space-y-4 font-mono text-xs text-[#1a1d33] dark:text-[#e8eaf6]">
                <div className="text-center border-b border-[#d9dcee] dark:border-[#2c3262] print:border-slate-300 pb-3">
                  <p className="font-sans font-bold text-base text-[#1a1d33] dark:text-white print:text-black">{clinicName}</p>
                  <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] print:text-slate-600 uppercase tracking-wider">Outpatient Medical Provider • Official Insurance Claim Slip</p>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs font-sans">
                  <div>
                    <p className="text-[10px] font-mono text-[#4a5072] dark:text-[#b4bad6] print:text-slate-500 uppercase">Patient Information</p>
                    <p className="font-bold text-[#1a1d33] dark:text-white print:text-black text-sm mt-0.5">{viewingClaimInvoice.patientName}</p>
                    <p className="text-[#4a5072] dark:text-[#b4bad6] print:text-slate-600 text-xs">Patient ID: {viewingClaimInvoice.patientId}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-mono text-[#4a5072] dark:text-[#b4bad6] print:text-slate-500 uppercase">Insurer &amp; Policy</p>
                    <p className="font-bold text-[#5b3fd0] dark:text-[#c4b5fd] print:text-black text-sm mt-0.5">
                      {insuranceProviders.find(p => p.id === viewingClaimInvoice.insuranceProviderId)?.name || 'Insurance Scheme'}
                    </p>
                    <p className="text-[#4a5072] dark:text-[#b4bad6] print:text-slate-600 text-xs">Policy #: {viewingClaimInvoice.insurancePolicyNumber || 'Direct Cover'}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-b border-[#d9dcee] dark:border-[#2c3262] print:border-slate-300 py-2 text-[11px] font-mono">
                  <div>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] print:text-slate-500 uppercase text-[9px] block">Invoice Ref</span>
                    <strong className="text-[#1a1d33] dark:text-white print:text-black">{viewingClaimInvoice.id}</strong>
                  </div>
                  <div>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] print:text-slate-500 uppercase text-[9px] block">Claim Status</span>
                    <strong className="text-[#5b3fd0] dark:text-[#c4b5fd] print:text-black uppercase">{(viewingClaimInvoice.claimStatus || 'pending').replace('_', ' ')}</strong>
                  </div>
                  <div>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] print:text-slate-500 uppercase text-[9px] block">Claim Ref / Batch</span>
                    <strong className="text-[#1a1d33] dark:text-white print:text-black">{viewingClaimInvoice.claimReference || viewingClaimInvoice.claimBatchReference || 'N/A'}</strong>
                  </div>
                </div>

                {/* Line Items */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] print:text-slate-500 uppercase tracking-wider">Itemized Billed Services</p>
                  <div className="divide-y divide-[#d9dcee] dark:divide-[#2c3262] print:divide-slate-300 border border-[#d9dcee] dark:border-[#2c3262] print:border-slate-300 rounded-[10px] overflow-hidden bg-white dark:bg-[#151a33] print:bg-white">
                    {viewingClaimInvoice.items.map((it, idx) => (
                      <div key={idx} className="px-3 py-2 flex justify-between items-center text-xs">
                        <div>
                          <span className="font-sans font-semibold text-[#1a1d33] dark:text-[#e8eaf6] print:text-black">{it.description}</span>
                          <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] print:text-slate-600 font-mono ml-2">Qty: {it.qty}</span>
                        </div>
                        <span className="font-bold text-[#1a1d33] dark:text-white print:text-black tabular-nums">{currency} {(it.price * it.qty).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Totals Summary */}
                <div className="pt-2 border-t border-dashed border-[#b9bfdc] dark:border-[#3a4180] print:border-slate-400 space-y-1 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#4a5072] dark:text-[#b4bad6] print:text-slate-600">Gross Tariff Total:</span>
                    <strong className="text-[#1a1d33] dark:text-white print:text-black">{currency} {viewingClaimInvoice.totalAmount.toLocaleString()}</strong>
                  </div>
                  <div className="flex justify-between text-[#4a5072] dark:text-[#b4bad6] print:text-slate-700">
                    <span>Patient Copay Portion:</span>
                    <span>- {currency} {(viewingClaimInvoice.patientCopayAmount || 0).toLocaleString()} (Paid: {currency} {(viewingClaimInvoice.copayPaidAmount || 0).toLocaleString()})</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-[#5b3fd0] dark:text-[#c4b5fd] print:text-black border-t border-[#d9dcee] dark:border-[#2c3262] print:border-slate-300 pt-1.5">
                    <span>Total Insurer Claim Payable:</span>
                    <span>{currency} {(viewingClaimInvoice.insuranceClaimAmount || (viewingClaimInvoice.totalAmount - (viewingClaimInvoice.patientCopayAmount || 0))).toLocaleString()}</span>
                  </div>
                  {viewingClaimInvoice.claimSettledAmount && (
                    <div className="flex justify-between text-xs text-emerald-700 dark:text-emerald-300 print:text-black pt-1">
                      <span>Reimbursed to Clinic:</span>
                      <span className="font-bold">{currency} {viewingClaimInvoice.claimSettledAmount.toLocaleString()} on {viewingClaimInvoice.claimSettledDate || 'Recorded'}</span>
                    </div>
                  )}
                </div>

                <div className="pt-4 grid grid-cols-2 gap-6 text-[10px] text-[#4a5072] dark:text-[#b4bad6] print:text-slate-600 border-t border-[#d9dcee] dark:border-[#2c3262] print:border-slate-300">
                  <div>
                    <p className="border-b border-[#b9bfdc] dark:border-[#3a4180] print:border-slate-400 pb-6"></p>
                    <p className="mt-1 font-sans">Cashier / Billing Officer Signature</p>
                  </div>
                  <div>
                    <p className="border-b border-[#b9bfdc] dark:border-[#3a4180] print:border-slate-400 pb-6"></p>
                    <p className="mt-1 font-sans">Patient / Insured Member Signature</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Edit Claim Ref / Pre-Auth Code */}
      {editingClaimInvoice && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-md w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible p-4 sm:p-5 space-y-3 animate-in fade-in zoom-in duration-150">
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center font-bold shrink-0">
                  <Edit className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-white text-sm sm:text-base">Edit Claim Details</h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">Update pre-authorization or claim tracking numbers</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingClaimInvoice(null)}
                className="text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveClaimDetails} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                  Insurer Pre-Authorization Code
                </label>
                <input
                  type="text"
                  value={editPreAuthCode}
                  onChange={(e) => setEditPreAuthCode(e.target.value)}
                  placeholder="e.g. AUTH-MASM-7788"
                  className="w-full px-2.5 py-1.5 text-sm font-mono border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                  Claim Reference / Voucher Number
                </label>
                <input
                  type="text"
                  value={editClaimRef}
                  onChange={(e) => setEditClaimRef(e.target.value)}
                  placeholder="e.g. CLM-2026-908"
                  className="w-full px-2.5 py-1.5 text-sm font-mono border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setEditingClaimInvoice(null)}
                  className="px-4 py-2 text-xs font-bold text-[#4a5072] dark:text-[#b4bad6] border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] rounded-[10px] transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#7c5cf0] hover:bg-[#6a48e0] rounded-[10px] transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Save Details</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
