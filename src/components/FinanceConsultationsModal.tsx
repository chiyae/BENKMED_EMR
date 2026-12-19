import React, { useState, useMemo } from 'react';
import { Consultation, Patient, Invoice, FinancialTransaction } from '../types';
import { 
  X, 
  Search, 
  Stethoscope, 
  Calendar, 
  User, 
  FileText, 
  DollarSign, 
  Clock, 
  ChevronDown, 
  ChevronUp, 
  Filter, 
  Printer, 
  Activity, 
  CheckCircle2, 
  AlertCircle,
  FlaskConical,
  Pill,
  Download,
  Phone
} from 'lucide-react';

interface FinanceConsultationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  consultations: Consultation[];
  patients: Patient[];
  invoices?: Invoice[];
  transactions?: FinancialTransaction[];
  selectedPeriod: 'this_month' | 'last_month' | 'ytd' | 'all';
  onChangePeriod?: (period: 'this_month' | 'last_month' | 'ytd' | 'all') => void;
  currency?: string;
  clinicName?: string;
}

export default function FinanceConsultationsModal({
  isOpen,
  onClose,
  consultations = [],
  patients = [],
  invoices = [],
  transactions = [],
  selectedPeriod,
  onChangePeriod,
  currency = 'MWK',
  clinicName = 'MediCore OPD'
}: FinanceConsultationsModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState<string>('all');
  const [expandedConsultId, setExpandedConsultId] = useState<string | null>(null);
  const [internalPeriod, setInternalPeriod] = useState<'this_month' | 'last_month' | 'ytd' | 'all'>(selectedPeriod);

  // Sync internal period when parent period changes
  React.useEffect(() => {
    setInternalPeriod(selectedPeriod);
  }, [selectedPeriod]);

  const activePeriod = internalPeriod;

  const handlePeriodChange = (p: 'this_month' | 'last_month' | 'ytd' | 'all') => {
    setInternalPeriod(p);
    if (onChangePeriod) {
      onChangePeriod(p);
    }
  };

  // Filter consultations based on selected date period
  const periodConsultations = useMemo(() => {
    const today = new Date();
    return consultations.filter(c => {
      if (!c.consultedAt) return false;
      const cDate = new Date(c.consultedAt);
      if (isNaN(cDate.getTime())) return false;

      if (activePeriod === 'this_month') {
        return cDate.getMonth() === today.getMonth() && cDate.getFullYear() === today.getFullYear();
      }
      if (activePeriod === 'last_month') {
        const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        return cDate.getMonth() === lastMonth.getMonth() && cDate.getFullYear() === lastMonth.getFullYear();
      }
      if (activePeriod === 'ytd') {
        return cDate.getFullYear() === today.getFullYear();
      }
      return true; // 'all'
    });
  }, [consultations, activePeriod]);

  // Extract unique doctors
  const doctorsList = useMemo(() => {
    const docs = new Set<string>();
    consultations.forEach(c => {
      if (c.consultedBy) docs.add(c.consultedBy);
    });
    return Array.from(docs);
  }, [consultations]);

  // Filter by search and doctor
  const filteredConsultations = useMemo(() => {
    return periodConsultations.filter(c => {
      const patient = patients.find(p => p.id === c.patientId);
      const patientName = patient?.name || '';
      const patientPhone = patient?.phone || '';
      const patientId = c.patientId || '';
      const docName = c.consultedBy || '';
      const diag = c.diagnosis || '';
      const symptoms = c.symptoms || '';
      const notes = c.notes || '';

      const matchesSearch = 
        patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        patientId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        patientPhone.toLowerCase().includes(searchQuery.toLowerCase()) ||
        docName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        diag.toLowerCase().includes(searchQuery.toLowerCase()) ||
        symptoms.toLowerCase().includes(searchQuery.toLowerCase()) ||
        notes.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.id.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDoctor = selectedDoctor === 'all' || docName === selectedDoctor;

      return matchesSearch && matchesDoctor;
    }).sort((a, b) => new Date(b.consultedAt).getTime() - new Date(a.consultedAt).getTime());
  }, [periodConsultations, patients, searchQuery, selectedDoctor]);

  // Financial calculations for the filtered period
  const totalBilledPeriod = useMemo(() => {
    return periodConsultations.reduce((sum, c) => sum + (c.price || 0), 0);
  }, [periodConsultations]);

  const uniquePatientsCount = useMemo(() => {
    return new Set(periodConsultations.map(c => c.patientId)).size;
  }, [periodConsultations]);

  const avgFee = periodConsultations.length > 0 ? totalBilledPeriod / periodConsultations.length : 0;

  // Period label helper
  const getPeriodLabel = (p: 'this_month' | 'last_month' | 'ytd' | 'all') => {
    const today = new Date();
    if (p === 'this_month') {
      return `This Month (${today.toLocaleString('default', { month: 'long', year: 'numeric' })})`;
    }
    if (p === 'last_month') {
      const lm = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      return `Last Month (${lm.toLocaleString('default', { month: 'long', year: 'numeric' })})`;
    }
    if (p === 'ytd') {
      return `Year to Date (${today.getFullYear()})`;
    }
    return 'All-Time Cumulative';
  };

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-[#0b0e1f]/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#151a33] w-full max-w-5xl rounded-[14px] shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">

        {/* Modal Header */}
        <div className="px-5 py-3 bg-white dark:bg-[#151a33] border-b border-[#d9dcee] dark:border-[#2c3262] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] rounded-[10px]">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold tracking-tight text-[#1a1d33] dark:text-white">Doctor Consultations Log</h3>
                <span className="px-2 py-0.5 rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] text-xs font-mono font-bold">
                  {filteredConsultations.length} {filteredConsultations.length === 1 ? 'Record' : 'Records'}
                </span>
              </div>
              <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] flex items-center gap-1.5 mt-0.5">
                <Calendar className="w-3 h-3" />
                <span>Active Period: <strong className="text-[#1a1d33] dark:text-[#e8eaf6]">{getPeriodLabel(activePeriod)}</strong></span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] text-xs font-semibold rounded-[10px] flex items-center gap-1.5 transition-colors cursor-pointer border border-[#b9bfdc] dark:border-[#3a4180]"
              title="Print consultation list"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Print List</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] rounded-[10px] transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Period Selector & Quick Metrics Header */}
        <div className="px-5 py-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] space-y-2.5 shrink-0">

          {/* Period Filter Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 bg-white dark:bg-[#151a33] p-1 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
              <span className="text-[11px] font-bold text-[#4a5072] dark:text-[#b4bad6] px-2 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Period:
              </span>
              {(['this_month', 'last_month', 'ytd', 'all'] as const).map((periodKey) => (
                <button
                  key={periodKey}
                  type="button"
                  onClick={() => handlePeriodChange(periodKey)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-[8px] transition-all cursor-pointer ${
                    activePeriod === periodKey
                      ? 'bg-[#7c5cf0] text-white font-bold'
                      : 'text-[#4a5072] dark:text-[#b4bad6] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
                  }`}
                >
                  {periodKey === 'this_month' ? 'This Month' : periodKey === 'last_month' ? 'Last Month' : periodKey === 'ytd' ? 'YTD' : 'All Time'}
                </button>
              ))}
            </div>

            {/* Doctor Filter */}
            {doctorsList.length > 0 && (
              <div className="flex items-center gap-2">
                <label className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-medium">Physician:</label>
                <select
                  value={selectedDoctor}
                  onChange={(e) => setSelectedDoctor(e.target.value)}
                  className="text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 text-[#1a1d33] dark:text-[#e8eaf6] font-medium focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30"
                >
                  <option value="all">All Doctors ({doctorsList.length})</option>
                  {doctorsList.map(doc => (
                    <option key={doc} value={doc}>{doc}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-white dark:bg-[#151a33] px-3 py-2 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
              <span className="text-[11px] font-semibold text-[#4a5072] dark:text-[#b4bad6] block">Total Consultations</span>
              <p className="text-lg font-bold font-mono tabular-nums text-[#5b3fd0] dark:text-[#c4b5fd]">
                {periodConsultations.length}
              </p>
            </div>

            <div className="bg-white dark:bg-[#151a33] px-3 py-2 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
              <span className="text-[11px] font-semibold text-[#4a5072] dark:text-[#b4bad6] block">Total Billed Revenue</span>
              <p className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {currency} {totalBilledPeriod.toLocaleString()}
              </p>
            </div>

            <div className="bg-white dark:bg-[#151a33] px-3 py-2 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
              <span className="text-[11px] font-semibold text-[#4a5072] dark:text-[#b4bad6] block">Patients Attended</span>
              <p className="text-lg font-bold font-mono tabular-nums text-[#1a1d33] dark:text-white">
                {uniquePatientsCount}
              </p>
            </div>

            <div className="bg-white dark:bg-[#151a33] px-3 py-2 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
              <span className="text-[11px] font-semibold text-[#4a5072] dark:text-[#b4bad6] block">Average Visit Fee</span>
              <p className="text-lg font-bold font-mono tabular-nums text-[#5b3fd0] dark:text-[#c4b5fd]">
                {currency} {Math.round(avgFee).toLocaleString()}
              </p>
            </div>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#4a5072] dark:text-[#b4bad6] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Patient Name, ID, Phone, Doctor, Diagnosis, or Symptoms..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-12 py-2 bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] text-xs text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]/30 placeholder-[#4a5072]/60 dark:placeholder-[#b4bad6]/60"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white text-xs cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Consultations List / Table Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {filteredConsultations.length === 0 ? (
            <div className="text-center py-12 px-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-dashed border-[#d9dcee] dark:border-[#2c3262]">
              <Stethoscope className="w-12 h-12 text-[#b9bfdc] dark:text-[#3a4180] mx-auto mb-3" />
              <h4 className="font-bold text-[#1a1d33] dark:text-white text-sm">No Consultations Found</h4>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] max-w-sm mx-auto mt-1">
                {searchQuery
                  ? `No consultation records matched "${searchQuery}" in ${getPeriodLabel(activePeriod)}.`
                  : `No doctor consultations were recorded during ${getPeriodLabel(activePeriod)}.`}
              </p>
              {activePeriod !== 'all' && (
                <button
                  type="button"
                  onClick={() => handlePeriodChange('all')}
                  className="mt-3 px-4 py-1.5 bg-[#ede9fe] hover:bg-[#ddd6fe] dark:bg-[#2a1f5c] dark:hover:bg-[#362875] text-[#5b3fd0] dark:text-[#c4b5fd] text-xs font-bold rounded-[8px] transition-colors cursor-pointer"
                >
                  View All-Time Consultations ({consultations.length})
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredConsultations.map((consult) => {
                const patient = patients.find(p => p.id === consult.patientId);
                const isExpanded = expandedConsultId === consult.id;

                const consultDate = new Date(consult.consultedAt);
                const formattedDate = !isNaN(consultDate.getTime())
                  ? consultDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                  : consult.consultedAt;
                const formattedTime = !isNaN(consultDate.getTime())
                  ? consultDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : '';

                const matchingInvoice = invoices.find(inv => inv.patientId === consult.patientId);

                return (
                  <div
                    key={consult.id}
                    className="bg-white dark:bg-[#151a33] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] hover:border-[#7c5cf0] transition-all overflow-hidden"
                  >
                    {/* Main Row Header */}
                    <div
                      onClick={() => setExpandedConsultId(isExpanded ? null : consult.id)}
                      className="p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] transition-colors"
                    >
                      {/* Left: Patient and Doctor Info */}
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] border border-[#c4b5fd] dark:border-[#4c3a94] flex items-center justify-center text-[#5b3fd0] dark:text-[#c4b5fd] font-bold text-sm shrink-0">
                          {patient?.name ? patient.name.charAt(0).toUpperCase() : 'P'}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-[#1a1d33] dark:text-white text-sm">
                              {patient?.name || 'Walk-in Patient'}
                            </span>
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-[4px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6]">
                              {consult.patientId}
                            </span>
                            {patient && (
                              <span className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
                                ({patient.age}y, {patient.gender})
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4a5072] dark:text-[#b4bad6]">
                            <span className="flex items-center gap-1">
                              <Stethoscope className="w-3.5 h-3.5 text-[#7c5cf0]" />
                              <strong className="text-[#1a1d33] dark:text-[#e8eaf6]">{consult.consultedBy || 'Attending Physician'}</strong>
                            </span>
                            <span className="text-[#d9dcee] dark:text-[#2c3262] hidden sm:inline">•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {formattedDate} {formattedTime && `at ${formattedTime}`}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Diagnosis & Fee */}
                      <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[#d9dcee] dark:border-[#2c3262]">
                        <div className="text-left md:text-right space-y-0.5">
                          <span className="inline-block px-2.5 py-0.5 rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] border border-[#c4b5fd] dark:border-[#4c3a94] text-[#5b3fd0] dark:text-[#c4b5fd] text-xs font-semibold truncate max-w-[200px] sm:max-w-xs">
                            {consult.diagnosis || 'General Assessment'}
                          </span>
                          <div className="flex items-center md:justify-end gap-2 text-xs">
                            <span className="font-mono tabular-nums font-bold text-[#1a1d33] dark:text-white">
                              {currency} {(consult.price || 0).toLocaleString()}
                            </span>
                            {matchingInvoice && (
                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-[4px] capitalize ${
                                matchingInvoice.status === 'paid'
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                  : matchingInvoice.status === 'partial'
                                  ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                                  : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                              }`}>
                                {matchingInvoice.status}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          className="p-1 rounded-[8px] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#4a5072] dark:text-[#b4bad6] transition-colors"
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Expanded Clinical Breakdown */}
                    {isExpanded && (
                      <div className="px-4 pb-4 pt-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-t border-[#d9dcee] dark:border-[#2c3262] text-xs space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {/* Presenting Symptoms */}
                          <div className="p-3 bg-white dark:bg-[#151a33] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-1">
                            <span className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] flex items-center gap-1.5">
                              <Activity className="w-3.5 h-3.5 text-amber-500" />
                              Presenting Symptoms & History
                            </span>
                            <p className="text-[#4a5072] dark:text-[#b4bad6] leading-relaxed font-sans">
                              {consult.symptoms || 'No specific symptoms entered.'}
                            </p>
                          </div>

                          {/* Physician Notes & Instructions */}
                          <div className="p-3 bg-white dark:bg-[#151a33] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-1">
                            <span className="font-bold text-[#1a1d33] dark:text-[#e8eaf6] flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-[#7c5cf0]" />
                              Clinical Notes & Follow-up
                            </span>
                            <p className="text-[#4a5072] dark:text-[#b4bad6] leading-relaxed font-sans">
                              {consult.notes || 'Routine consultation completed without special instructions.'}
                            </p>
                          </div>
                        </div>

                        {/* Associated Lab Orders or Prescriptions Linked */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#d9dcee] dark:border-[#2c3262] text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-mono">
                          <div className="flex items-center gap-3">
                            <span className="flex items-center gap-1">
                              <FlaskConical className="w-3.5 h-3.5 text-[#7c5cf0]" />
                              Labs Linked: <strong className="text-[#1a1d33] dark:text-white">{consult.labTestIds?.length || 0} ordered</strong>
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Pill className="w-3.5 h-3.5 text-emerald-500" />
                              Prescription Ref: <strong className="text-[#1a1d33] dark:text-white">{consult.prescriptionId || 'None'}</strong>
                            </span>
                          </div>

                          {patient?.phone && (
                            <span className="flex items-center gap-1 font-sans">
                              <Phone className="w-3 h-3" />
                              Contact: {patient.phone}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-t border-[#d9dcee] dark:border-[#2c3262] flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
            Showing <strong className="text-[#1a1d33] dark:text-white">{filteredConsultations.length}</strong> of{' '}
            <strong className="text-[#1a1d33] dark:text-white">{periodConsultations.length}</strong> consultations in {getPeriodLabel(activePeriod)}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white dark:bg-[#151a33] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] font-bold text-xs rounded-[10px] transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
