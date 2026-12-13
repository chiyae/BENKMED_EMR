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
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200/80 dark:border-slate-700 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-700 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5 text-purple-700 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Insurance & Microfinance Claims Management</h3>
              <p className="text-xs text-gray-500 dark:text-slate-400">Manage health insurer claims, microfinance cover, tiered billing submissions, and reimbursement settlements.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedInvoiceIds.length > 0 && (
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(true)}
                className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Batch ({selectedInvoiceIds.length} Claims)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>Print Summary</span>
            </button>
          </div>
        </div>

        {/* Metric Cards Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="p-3.5 rounded-xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/60">
            <span className="text-[10px] font-mono uppercase font-bold text-purple-700 dark:text-purple-300 block">Total Claims Billed</span>
            <p className="text-base sm:text-lg font-bold font-mono text-purple-950 dark:text-purple-100 mt-0.5">
              {currency} {stats.totalClaimBilled.toLocaleString()}
            </p>
            <span className="text-[10px] text-purple-600 dark:text-purple-400">{stats.totalClaimsCount} total claims</span>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/60">
            <span className="text-[10px] font-mono uppercase font-bold text-amber-700 dark:text-amber-300 block">Pending Submission</span>
            <p className="text-base sm:text-lg font-bold font-mono text-amber-950 dark:text-amber-100 mt-0.5">
              {currency} {stats.pendingAmount.toLocaleString()}
            </p>
            <span className="text-[10px] text-amber-600 dark:text-amber-400">{stats.pendingCount} claims unsubmitted</span>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60">
            <span className="text-[10px] font-mono uppercase font-bold text-blue-700 dark:text-blue-300 block">Submitted & In Review</span>
            <p className="text-base sm:text-lg font-bold font-mono text-blue-950 dark:text-blue-100 mt-0.5">
              {currency} {(stats.submittedAmount + stats.approvedAmount).toLocaleString()}
            </p>
            <span className="text-[10px] text-blue-600 dark:text-blue-400">{stats.submittedCount + stats.approvedCount} claims awaiting payout</span>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/60">
            <span className="text-[10px] font-mono uppercase font-bold text-emerald-700 dark:text-emerald-300 block">Settled Reimbursements</span>
            <p className="text-base sm:text-lg font-bold font-mono text-emerald-950 dark:text-emerald-100 mt-0.5">
              {currency} {stats.settledAmount.toLocaleString()}
            </p>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400">{stats.settledCount} claims reimbursed</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-100/80 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 col-span-2 sm:col-span-1">
            <span className="text-[10px] font-mono uppercase font-bold text-slate-600 dark:text-slate-400 block">Patient Copays Collected</span>
            <p className="text-base sm:text-lg font-bold font-mono text-slate-900 dark:text-slate-100 mt-0.5">
              {currency} {stats.totalCopaysCollected.toLocaleString()}
            </p>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">of {currency} {stats.totalCopaysRequired.toLocaleString()} copay liability</span>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2">
          {/* Search Box */}
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by patient, policy #, invoice ID, or claim ref..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-purple-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Provider Filter */}
          <div className="sm:col-span-4">
            <select
              value={selectedProviderFilter}
              onChange={(e) => setSelectedProviderFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs font-bold border border-gray-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-purple-500 cursor-pointer"
            >
              <option value="all">🏢 All Insurance & Microfinance Schemes ({insuranceInvoices.length})</option>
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
              className="w-full py-2 px-3 text-xs font-bold border border-gray-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-purple-500 cursor-pointer"
            >
              <option value="all">📊 All Claim Statuses</option>
              <option value="pending">⏳ Pending Submission ({stats.pendingCount})</option>
              <option value="submitted">📤 Submitted to Insurer ({stats.submittedCount})</option>
              <option value="approved">✅ Approved / Authorized ({stats.approvedCount})</option>
              <option value="settled">💰 Settled & Paid ({stats.settledCount})</option>
              <option value="rejected">❌ Rejected / Queried</option>
            </select>
          </div>
        </div>
      </div>

      {/* Claims List Table / Cards */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200/80 dark:border-slate-700 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50/80 dark:bg-slate-900/80 border-b border-gray-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="selectAllClaims"
              checked={selectedInvoiceIds.length > 0 && selectedInvoiceIds.length === filteredClaims.length}
              onChange={handleSelectAll}
              className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 cursor-pointer"
            />
            <label htmlFor="selectAllClaims" className="text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer">
              Select All Shown ({filteredClaims.length} Claims)
            </label>
          </div>

          <span className="text-xs font-mono font-medium text-slate-500 dark:text-slate-400">
            Showing {filteredClaims.length} of {insuranceInvoices.length} total scheme claims
          </span>
        </div>

        {filteredClaims.length === 0 ? (
          <div className="p-12 text-center text-slate-400 dark:text-slate-500 space-y-2">
            <ShieldCheck className="w-12 h-12 mx-auto stroke-1 text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No insurance claims match the active filters.</p>
            <p className="text-xs text-slate-400">Register insured patients during triage or adjust your search filter above.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-slate-700">
            {filteredClaims.map((inv) => {
              const patient = patients.find(p => p.id === inv.patientId);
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
                  className={`p-4 transition-all hover:bg-slate-50/80 dark:hover:bg-slate-700/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    isSelected ? 'bg-purple-50/40 dark:bg-purple-950/20' : ''
                  }`}
                >
                  {/* Left Col: Checkbox, Patient, Provider & Policy */}
                  <div className="flex items-start gap-3 flex-1 min-w-[260px]">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggleSelectInvoice(inv.id)}
                      className="mt-1 w-4 h-4 rounded text-purple-600 focus:ring-purple-500 cursor-pointer shrink-0"
                    />

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-sm text-gray-900 dark:text-slate-100">{inv.patientName}</h4>
                        <span className="text-[10px] font-mono bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded font-bold">
                          {inv.id}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          Reg: {inv.patientId}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${provStyle.bg} ${provStyle.text} ${provStyle.border} flex items-center gap-1`}>
                          <ShieldCheck className="w-3 h-3" />
                          <span>{insuranceProviders.find(p => p.id === inv.insuranceProviderId)?.name || 'Insurance Scheme'}</span>
                        </span>

                        <span className="text-xs font-mono text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-700/70 px-2 py-0.5 rounded">
                          Policy #: <strong className="text-slate-900 dark:text-slate-100">{inv.insurancePolicyNumber || 'N/A'}</strong>
                        </span>

                        {inv.claimReference && (
                          <span className="text-[11px] font-mono bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded border border-blue-100 dark:border-blue-900">
                            Ref: {inv.claimReference}
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                        Services: {inv.items.map(it => it.description).join(', ').slice(0, 75)}
                        {inv.items.map(it => it.description).join(', ').length > 75 ? '...' : ''}
                      </p>
                    </div>
                  </div>

                  {/* Middle Col: Financial Breakdown (Claim vs Copay) */}
                  <div className="grid grid-cols-3 gap-3 text-xs font-mono p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700 shrink-0 min-w-[320px]">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase block font-sans">Total Tariff</span>
                      <strong className="text-slate-800 dark:text-slate-200">{currency} {inv.totalAmount.toLocaleString()}</strong>
                    </div>

                    <div>
                      <span className="text-[10px] text-purple-600 dark:text-purple-400 uppercase block font-sans font-bold">Insurer Claim</span>
                      <strong className="text-purple-700 dark:text-purple-300 text-sm font-bold">{currency} {claimAmt.toLocaleString()}</strong>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 uppercase block font-sans">Patient Copay</span>
                      <div className="flex items-center gap-1">
                        <strong className="text-slate-800 dark:text-slate-200">{currency} {copayAmt.toLocaleString()}</strong>
                        {isCopayCleared ? (
                          <span className="text-[9px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-1 py-0.2 rounded">PAID</span>
                        ) : (
                          <span className="text-[9px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 px-1 py-0.2 rounded">DUE</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Col: Status Badge & Interactive Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 justify-end shrink-0">
                    {/* Status Badge */}
                    <div className="mr-1">
                      {status === 'pending' && (
                        <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>Pending Subm.</span>
                        </span>
                      )}
                      {status === 'submitted' && (
                        <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-center gap-1">
                          <Send className="w-3 h-3" />
                          <span>Submitted</span>
                        </span>
                      )}
                      {status === 'approved' && (
                        <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-lg bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          <span>Approved</span>
                        </span>
                      )}
                      {status === 'settled' && (
                        <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Settled / Paid</span>
                        </span>
                      )}
                      {status === 'rejected' && (
                        <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800 flex items-center gap-1">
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
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer flex items-center gap-1 transition-all"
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
                        className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950 dark:hover:bg-blue-900 dark:text-blue-300 font-bold text-xs rounded-xl border border-blue-200 dark:border-blue-800 cursor-pointer flex items-center gap-1 transition-all"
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
                        className="px-2.5 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 dark:bg-teal-950 dark:hover:bg-teal-900 dark:text-teal-300 font-bold text-xs rounded-xl border border-teal-200 dark:border-teal-800 cursor-pointer flex items-center gap-1 transition-all"
                        title="Mark claim as approved by insurer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Approve</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setViewingClaimInvoice(inv)}
                      className="p-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg cursor-pointer transition-all"
                      title="View & Print Claim Sheet"
                    >
                      <FileText className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEditClaim(inv)}
                      className="p-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg cursor-pointer transition-all"
                      title="Edit Claim Reference & Pre-auth code"
                    >
                      <Edit className="w-4 h-4 text-slate-600 dark:text-slate-300" />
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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-2xl max-w-lg w-full p-6 space-y-5 animate-in fade-in zoom-in duration-150">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center font-bold">
                  <CreditCard className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Record Insurer Claim Settlement</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">
                    Reconcile reimbursement payout from {insuranceProviders.find(p => p.id === settlingInvoice.insuranceProviderId)?.name || 'Insurance Scheme'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettlingInvoice(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmSettleClaim} className="space-y-4">
              <div className="p-3 bg-purple-50/60 dark:bg-purple-950/40 rounded-xl border border-purple-100 dark:border-purple-900/60 text-xs space-y-1 font-mono">
                <div className="flex justify-between font-sans">
                  <span className="text-slate-500 dark:text-slate-400">Patient / Invoice:</span>
                  <strong className="text-slate-800 dark:text-slate-200">{settlingInvoice.patientName} ({settlingInvoice.id})</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Policy Number:</span>
                  <strong className="text-slate-800 dark:text-slate-200">{settlingInvoice.insurancePolicyNumber || 'N/A'}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Claim Liability Amount:</span>
                  <strong className="text-purple-700 dark:text-purple-300">{currency} {(settlingInvoice.insuranceClaimAmount || 0).toLocaleString()}</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                    Reimbursed Amount ({currency}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={settleAmount}
                    onChange={(e) => setSettleAmount(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-bold font-mono border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                    Payment / Settlement Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={settleDate}
                    onChange={(e) => setSettleDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                    Remittance Channel *
                  </label>
                  <select
                    value={settleMethod}
                    onChange={(e) => setSettleMethod(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-emerald-500 cursor-pointer"
                  >
                    <option value="Bank Transfer">🏦 Electronic Bank Transfer / EFT</option>
                    <option value="Cheque">📜 Corporate Insurer Cheque</option>
                    <option value="Airtel Money">📱 Airtel Money Merchant</option>
                    <option value="TNM Mpamba">📱 TNM Mpamba Merchant</option>
                    <option value="Cash">💵 Cash Settlement</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                    Remittance / Bank Reference #
                  </label>
                  <input
                    type="text"
                    value={settleRefNumber}
                    onChange={(e) => setSettleRefNumber(e.target.value)}
                    placeholder="e.g. MASM-EFT-9902"
                    className="w-full px-3 py-2 text-xs font-mono border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Settlement & Reconciliation Notes
                </label>
                <textarea
                  rows={2}
                  value={settleNotes}
                  onChange={(e) => setSettleNotes(e.target.value)}
                  placeholder="Optional notes regarding deduction, tax withholding or batch payment..."
                  className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setSettlingInvoice(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Confirm Settlement & Post to Ledger</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Batch Claims Submission */}
      {isBatchModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in duration-150">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 flex items-center justify-center font-bold">
                  <Send className="w-5 h-5 text-purple-700 dark:text-purple-400" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Generate Claims Batch Remittance</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">Submit {selectedInvoiceIds.length} claims simultaneously to insurer</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteBatchSubmission} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Batch Remittance Reference Number *
                </label>
                <input
                  type="text"
                  required
                  value={batchRefInput}
                  onChange={(e) => setBatchRefInput(e.target.value)}
                  placeholder="e.g. BATCH-MASM-2026-08"
                  className="w-full px-3 py-2 text-sm font-bold font-mono border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-purple-500"
                />
              </div>

              <div className="p-3 bg-purple-50 dark:bg-purple-950/40 rounded-xl border border-purple-100 dark:border-purple-900/60 text-xs space-y-1">
                <p className="text-purple-900 dark:text-purple-200 font-bold">Batch Summary:</p>
                <p className="text-slate-600 dark:text-slate-400">Total Claims: <strong className="text-slate-900 dark:text-slate-100">{selectedInvoiceIds.length}</strong></p>
                <p className="text-slate-600 dark:text-slate-400">
                  Total Claim Value: <strong className="text-purple-700 dark:text-purple-300 font-mono">
                    {currency} {insuranceInvoices.filter(i => selectedInvoiceIds.includes(i.id)).reduce((sum, i) => sum + (i.insuranceClaimAmount || 0), 0).toLocaleString()}
                  </strong>
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsBatchModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-2xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-150">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3 no-print">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 flex items-center justify-center font-bold">
                  <FileText className="w-5 h-5 text-purple-700 dark:text-purple-400" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Insurance Claim Voucher & Summary</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">
                    Formal claim remittance advice for {insuranceProviders.find(p => p.id === viewingClaimInvoice.insuranceProviderId)?.name || 'Insurance Scheme'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Slip</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewingClaimInvoice(null)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 p-1 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Claim Slip Body */}
            <div className="p-6 bg-slate-50/70 dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-5 font-mono text-xs text-slate-800 dark:text-slate-200">
              <div className="text-center border-b border-slate-200 dark:border-slate-700 pb-4">
                <p className="font-sans font-bold text-lg text-slate-900 dark:text-slate-100">{clinicName}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider">Outpatient Medical Provider • Official Insurance Claim Slip</p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs font-sans">
                <div>
                  <p className="text-[10px] font-mono text-slate-400 uppercase">Patient Information</p>
                  <p className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-0.5">{viewingClaimInvoice.patientName}</p>
                  <p className="text-slate-500 dark:text-slate-400 text-xs">Patient ID: {viewingClaimInvoice.patientId}</p>
                </div>
                <div>
                  <p className="text-[10px] font-mono text-slate-400 uppercase">Insurer & Policy</p>
                  <p className="font-bold text-purple-700 dark:text-purple-300 text-sm mt-0.5">
                    {insuranceProviders.find(p => p.id === viewingClaimInvoice.insuranceProviderId)?.name || 'Insurance Scheme'}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 text-xs">Policy #: {viewingClaimInvoice.insurancePolicyNumber || 'Direct Cover'}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-b border-slate-200 dark:border-slate-700 py-2.5 text-[11px] font-mono">
                <div>
                  <span className="text-slate-400 uppercase text-[9px] block">Invoice Ref</span>
                  <strong className="text-slate-800 dark:text-slate-200">{viewingClaimInvoice.id}</strong>
                </div>
                <div>
                  <span className="text-slate-400 uppercase text-[9px] block">Claim Status</span>
                  <strong className="text-purple-700 dark:text-purple-300 uppercase">{(viewingClaimInvoice.claimStatus || 'pending').replace('_', ' ')}</strong>
                </div>
                <div>
                  <span className="text-slate-400 uppercase text-[9px] block">Claim Ref / Batch</span>
                  <strong className="text-slate-800 dark:text-slate-200">{viewingClaimInvoice.claimReference || viewingClaimInvoice.claimBatchReference || 'N/A'}</strong>
                </div>
              </div>

              {/* Line Items */}
              <div className="space-y-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Itemized Billed Services</p>
                <div className="divide-y divide-slate-200 dark:divide-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
                  {viewingClaimInvoice.items.map((it, idx) => (
                    <div key={idx} className="p-2.5 flex justify-between items-center text-xs">
                      <div>
                        <span className="font-sans font-semibold text-slate-800 dark:text-slate-200">{it.description}</span>
                        <span className="text-[10px] text-slate-400 font-mono ml-2">Qty: {it.qty}</span>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-slate-100">{currency} {(it.price * it.qty).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals Summary */}
              <div className="pt-2 border-t border-dashed border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Gross Tariff Total:</span>
                  <strong className="text-slate-900 dark:text-slate-100">{currency} {viewingClaimInvoice.totalAmount.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Patient Copay Portion:</span>
                  <span>- {currency} {(viewingClaimInvoice.patientCopayAmount || 0).toLocaleString()} (Paid: {currency} {(viewingClaimInvoice.copayPaidAmount || 0).toLocaleString()})</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-purple-700 dark:text-purple-300 border-t border-slate-200 dark:border-slate-700 pt-1.5">
                  <span>Total Insurer Claim Payable:</span>
                  <span>{currency} {(viewingClaimInvoice.insuranceClaimAmount || (viewingClaimInvoice.totalAmount - (viewingClaimInvoice.patientCopayAmount || 0))).toLocaleString()}</span>
                </div>
                {viewingClaimInvoice.claimSettledAmount && (
                  <div className="flex justify-between text-xs text-emerald-700 dark:text-emerald-300 pt-1">
                    <span>Reimbursed to Clinic:</span>
                    <span className="font-bold">{currency} {viewingClaimInvoice.claimSettledAmount.toLocaleString()} on {viewingClaimInvoice.claimSettledDate || 'Recorded'}</span>
                  </div>
                )}
              </div>

              <div className="pt-6 grid grid-cols-2 gap-6 text-[10px] text-slate-400 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <p className="border-b border-slate-300 dark:border-slate-600 pb-8"></p>
                  <p className="mt-1 font-sans">Cashier / Billing Officer Signature</p>
                </div>
                <div>
                  <p className="border-b border-slate-300 dark:border-slate-600 pb-8"></p>
                  <p className="mt-1 font-sans">Patient / Insured Member Signature</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Edit Claim Ref / Pre-Auth Code */}
      {editingClaimInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in duration-150">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 flex items-center justify-center font-bold">
                  <Edit className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Edit Claim Details</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">Update pre-authorization or claim tracking numbers</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingClaimInvoice(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveClaimDetails} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Insurer Pre-Authorization Code
                </label>
                <input
                  type="text"
                  value={editPreAuthCode}
                  onChange={(e) => setEditPreAuthCode(e.target.value)}
                  placeholder="e.g. AUTH-MASM-7788"
                  className="w-full px-3 py-2 text-sm font-mono border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Claim Reference / Voucher Number
                </label>
                <input
                  type="text"
                  value={editClaimRef}
                  onChange={(e) => setEditClaimRef(e.target.value)}
                  placeholder="e.g. CLM-2026-908"
                  className="w-full px-3 py-2 text-sm font-mono border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditingClaimInvoice(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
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
