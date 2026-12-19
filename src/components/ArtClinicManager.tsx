import React, { useEffect, useMemo, useState } from 'react';
import {
  ArtClient,
  ArtVisit,
  ClinicSettings,
  InventoryItem,
  Patient
} from '../types';
import {
  Phone,
  Printer,
  Search,
  Stethoscope,
  X
} from 'lucide-react';
import ArtClientEnrollmentPage from './ArtClientEnrollmentPage';
import ArtRevisitModal from './ArtRevisitModal';
import ArtClientPrintModal from './ArtClientPrintModal';
import { calculateNextAppointment, getAppointmentUrgency } from '../utils/artUtils';

interface ArtClinicManagerProps {
  artClients: ArtClient[];
  artVisits: ArtVisit[];
  patients: Patient[];
  clinicSettings?: ClinicSettings;
  onAddArtClient: (client: Omit<ArtClient, 'id'>) => void;
  onUpdateArtClient: (client: ArtClient) => void;
  onAddArtVisit: (visit: Omit<ArtVisit, 'id'>) => void;
  inventory?: InventoryItem[];
  currency?: string;
}

type SubTabType = 'all' | 'missed' | 'history';
type QuickVisitType = 'Refill' | 'Clinical review' | 'Refill + review';

export default function ArtClinicManager({
  artClients,
  artVisits,
  patients,
  clinicSettings,
  onAddArtClient,
  onUpdateArtClient,
  onAddArtVisit,
  inventory = [],
  currency = 'MWK'
}: ArtClinicManagerProps) {
  const [viewMode, setViewMode] = useState<'cohort' | 'register'>('cohort');
  const [subTab, setSubTab] = useState<SubTabType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [flashMessage, setFlashMessage] = useState('');

  // Inline Quick Log Visit & Billing Bar State
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [quickClientId, setQuickClientId] = useState<string>('');
  const [quickVisitType, setQuickVisitType] = useState<QuickVisitType>('Refill');
  const [quickSupplyDays, setQuickSupplyDays] = useState<number>(30);
  const [quickConsultFee, setQuickConsultFee] = useState<string>(() =>
    String(clinicSettings?.defaultConsultationFee ?? 2000)
  );
  const [quickDispFee, setQuickDispFee] = useState<string>('3000');
  const [quickPaymentMethod, setQuickPaymentMethod] = useState<string>('Cash');
  const [quickPaymentStatus, setQuickPaymentStatus] = useState<'paid' | 'pending' | 'exempted' | 'insurance'>('paid');

  // Modals (Full Clinical Screening Revisit & Master Card Print)
  const [isFullScreeningOpen, setIsFullScreeningOpen] = useState(false);
  const [selectedClientForModal, setSelectedClientForModal] = useState<ArtClient | null>(null);
  const [artPrintClient, setArtPrintClient] = useState<ArtClient | null>(null);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const arvInventory = useMemo(
    () => inventory.filter(item => item.category === 'Antiretroviral'),
    [inventory]
  );

  // Keep selected quick client valid as cohort changes
  useEffect(() => {
    if (artClients.length > 0 && !artClients.some(c => c.id === quickClientId)) {
      setQuickClientId(artClients[0].id);
    }
  }, [artClients, quickClientId]);

  const quickClient = useMemo(
    () => artClients.find(c => c.id === quickClientId) || artClients[0] || null,
    [artClients, quickClientId]
  );

  // Compute urgency for every client
  const clientUrgencyMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getAppointmentUrgency>>();
    artClients.forEach(c => {
      if (!c.nextAppointmentDate || c.nextAppointmentDate === 'Pending Refill' || !c.latestTabletsSupplied) {
        map.set(c.id, {
          status: 'scheduled',
          label: 'First visit due',
          badgeClass: 'text-[#5b3fd0] dark:text-[#c4b5fd] font-bold',
          daysDiff: 0,
          isMissed: false
        });
      } else {
        map.set(c.id, getAppointmentUrgency(c.nextAppointmentDate));
      }
    });
    return map;
  }, [artClients]);

  // Missed appointments sorted by most overdue first
  const missedClients = useMemo(() => {
    return artClients
      .filter(c => {
        const urgency = clientUrgencyMap.get(c.id);
        return urgency?.isMissed || c.status === 'defaulter';
      })
      .sort((a, b) => {
        const da = clientUrgencyMap.get(a.id)?.daysDiff ?? 0;
        const db = clientUrgencyMap.get(b.id)?.daysDiff ?? 0;
        return da - db; // more negative = more overdue first
      });
  }, [artClients, clientUrgencyMap]);

  const oldestOverdueDays = useMemo(() => {
    return missedClients.reduce((max, c) => {
      const diff = clientUrgencyMap.get(c.id)?.daysDiff ?? 0;
      return diff < 0 ? Math.max(max, Math.abs(diff)) : max;
    }, 0);
  }, [missedClients, clientUrgencyMap]);

  // Total billing across all ART visits
  const totalBilling = useMemo(() => {
    return artVisits.reduce((acc, v) => acc + (v.billingAmount ?? v.feeCharged ?? 0), 0);
  }, [artVisits]);

  // Filtered client rows for All Clients / Missed Appointments
  const displayedClients = useMemo(() => {
    const source = subTab === 'missed' ? missedClients : artClients;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return source;
    return source.filter(c =>
      c.patientName.toLowerCase().includes(q) ||
      c.artNumber.toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q) ||
      (c.currentRegimen || '').toLowerCase().includes(q) ||
      (c.regimenCode || '').toLowerCase().includes(q)
    );
  }, [subTab, missedClients, artClients, searchQuery]);

  // Client lookup by ID / patientId for ART No. column in Visits & Billing History
  const clientById = useMemo(() => {
    const map = new Map<string, ArtClient>();
    artClients.forEach(c => {
      map.set(c.id, c);
      if (c.patientId) map.set(c.patientId, c);
    });
    return map;
  }, [artClients]);

  // Filtered visits sorted newest first
  const displayedVisits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return artVisits
      .filter(v => {
        if (!q) return true;
        const linkedClient = clientById.get(v.artClientId) || clientById.get(v.patientId);
        return (
          v.patientName.toLowerCase().includes(q) ||
          (linkedClient?.artNumber || '').toLowerCase().includes(q) ||
          (v.regimenDispensed || '').toLowerCase().includes(q) ||
          (v.visitTypeLabel || v.visitType || '').toLowerCase().includes(q) ||
          (v.paymentStatus || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime());
  }, [artVisits, searchQuery, clientById]);

  // Quick-log real-time pill buffer preview
  const quickCalc = useMemo(() => {
    const rem = quickClient?.latestPillsRemaining ?? 0;
    return calculateNextAppointment(todayIso, rem, quickSupplyDays);
  }, [todayIso, quickClient, quickSupplyDays]);

  const consultNum = quickPaymentStatus === 'exempted' ? 0 : Math.max(0, Number(quickConsultFee) || 0);
  const dispNum = quickPaymentStatus === 'exempted' ? 0 : Math.max(0, Number(quickDispFee) || 0);
  const quickTotal = consultNum + dispNum;

  const openQuickLogForClient = (client?: ArtClient | null) => {
    setFlashMessage('');
    if (client) {
      setQuickClientId(client.id);
    } else if (artClients.length > 0 && !quickClientId) {
      setQuickClientId(artClients[0].id);
    }
    setQuickLogOpen(true);
  };

  const openFullScreeningModal = (client?: ArtClient | null) => {
    setSelectedClientForModal(client || quickClient || artClients[0] || null);
    setIsFullScreeningOpen(true);
  };

  const handleSaveQuickLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickClient) return;

    const rem = quickClient.latestPillsRemaining ?? 0;
    const matchedArv = arvInventory.find(
      r =>
        (r.code && quickClient.regimenCode && r.code.toUpperCase() === quickClient.regimenCode.toUpperCase()) ||
        r.name.toLowerCase() === (quickClient.currentRegimen || '').toLowerCase()
    );

    const newVisit: Omit<ArtVisit, 'id'> = {
      artClientId: quickClient.id,
      patientId: quickClient.patientId,
      patientName: quickClient.patientName,
      visitDate: new Date().toISOString(),
      visitType: quickVisitType,
      visitTypeLabel: quickVisitType,
      weightKg: quickClient.latestWeightKg ?? 0,
      pillCountRemaining: rem,
      tabletsSupplied: quickSupplyDays,
      totalTablets: rem + quickSupplyDays,
      missedDoses: quickClient.latestMissedDoses ?? 0,
      regimenDispensed: matchedArv?.name || quickClient.currentRegimen,
      regimenCode: matchedArv?.code || quickClient.regimenCode || '15A',
      nextAppointmentDate: quickCalc.nextAppointmentDate,
      calculationFormula: quickCalc.formulaDescription,
      consultationFee: consultNum,
      dispensingFee: dispNum,
      feeCharged: quickTotal,
      billingAmount: quickTotal,
      paymentStatus: quickPaymentStatus,
      paymentMethod: quickPaymentStatus === 'exempted' ? 'Exempted' : quickPaymentMethod,
      adherencePercent: quickClient.adherenceRate ?? 100,
      adherenceCategory: quickClient.adherenceStatus ?? 'good',
      monthsDispensed: Math.max(1, Math.round(quickSupplyDays / 30)),
      bottlesDispensed: Math.max(1, Math.round(quickSupplyDays / 30)),
      recordedBy: 'Nurse Emily'
    };

    onAddArtVisit(newVisit);
    setQuickLogOpen(false);
    setFlashMessage(
      `Visit logged for ${quickClient.patientName}. Billed ${currency} ${quickTotal.toLocaleString()}. Next appointment ${quickCalc.nextAppointmentDate}.`
    );
  };

  // Full-page Yellow Card registration view
  if (viewMode === 'register') {
    return (
      <ArtClientEnrollmentPage
        patients={patients}
        artClients={artClients}
        inventory={inventory}
        onSave={newClient => {
          onAddArtClient(newClient);
          setViewMode('cohort');
          setSubTab('all');
          setSearchQuery('');
          setFlashMessage(
            `${newClient.patientName} enrolled as ${newClient.artNumber}. Registration only: log the first visit to dispense ${newClient.currentRegimen}.`
          );
        }}
        onCancel={() => setViewMode('cohort')}
      />
    );
  }

  return (
    <div className="space-y-3 text-[#1a1d33] dark:text-[#e8eaf6]">
      {/* Flash Confirmation Banner */}
      {flashMessage && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-[10px] border border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe]/60 dark:bg-[#2a1f5c]/45 text-[#3b1fa8] dark:text-[#e8eaf6] text-xs font-semibold flex items-center justify-between gap-3"
        >
          <span>{flashMessage}</span>
          <button
            type="button"
            onClick={() => setFlashMessage('')}
            aria-label="Dismiss notification"
            className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Compact Top Module Header */}
      <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="min-w-[260px] flex-1">
          <h2 className="text-[20px] font-bold tracking-tight text-[#0b0e1f] dark:text-white leading-tight">
            ART Clinic
          </h2>
          <p className="text-[13px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
            Visit recording, pill-buffer appointment scheduling, missed-appointment tracking and billing.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => openQuickLogForClient()}
            className="min-h-[40px] px-3.5 rounded-[10px] border border-[#5b3fd0] dark:border-[#c4b5fd] bg-transparent hover:bg-[#ede9fe]/60 dark:hover:bg-[#2a1f5c]/50 text-[#5b3fd0] dark:text-[#c4b5fd] text-[13px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
          >
            Log visit and billing
          </button>

          <button
            type="button"
            onClick={() => {
              setFlashMessage('');
              setViewMode('register');
            }}
            className="min-h-[40px] px-4 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6d4fd6] text-white text-[13px] font-bold cursor-pointer transition-colors whitespace-nowrap"
          >
            Enroll patient
          </button>
        </div>
      </section>

      {/* 4 Compact KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => setSubTab('all')}
          className="text-left bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] hover:border-[#7c5cf0] rounded-[12px] px-3.5 py-2.5 cursor-pointer transition-colors"
        >
          <div className="text-[11px] font-bold tracking-[0.04em] text-[#5b3fd0] dark:text-[#c4b5fd]">
            ACTIVE COHORT
          </div>
          <div className="text-[22px] font-bold text-[#0b0e1f] dark:text-white my-0.5 tabular-nums">
            {artClients.length}
          </div>
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
            Enrolled ART patients
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('missed')}
          className={`text-left bg-white dark:bg-[#151a33] border rounded-[12px] px-3.5 py-2.5 cursor-pointer transition-colors ${
            missedClients.length > 0
              ? 'border-[#be123c]/50 dark:border-[#fb7185]/40 hover:border-[#be123c]'
              : 'border-[#d9dcee] dark:border-[#2c3262] hover:border-[#7c5cf0]'
          }`}
        >
          <div
            className={`text-[11px] font-bold tracking-[0.04em] ${
              missedClients.length > 0
                ? 'text-[#be123c] dark:text-[#fb7185]'
                : 'text-[#1d4ed8] dark:text-[#93c5fd]'
            }`}
          >
            MISSED APPOINTMENTS
          </div>
          <div className="text-[22px] font-bold text-[#0b0e1f] dark:text-white my-0.5 tabular-nums">
            {missedClients.length}
          </div>
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
            {missedClients.length > 0
              ? `Oldest overdue ${oldestOverdueDays} ${oldestOverdueDays === 1 ? 'day' : 'days'}`
              : 'All appointments on track'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('history')}
          className="text-left bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] hover:border-[#7c5cf0] rounded-[12px] px-3.5 py-2.5 cursor-pointer transition-colors"
        >
          <div className="text-[11px] font-bold tracking-[0.04em] text-[#1d4ed8] dark:text-[#93c5fd]">
            VISITS LOGGED
          </div>
          <div className="text-[22px] font-bold text-[#0b0e1f] dark:text-white my-0.5 tabular-nums">
            {artVisits.length}
          </div>
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
            Refills and visits completed
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('history')}
          className="text-left bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] hover:border-[#7c5cf0] rounded-[12px] px-3.5 py-2.5 cursor-pointer transition-colors"
        >
          <div className="text-[11px] font-bold tracking-[0.04em] text-[#5b3fd0] dark:text-[#c4b5fd]">
            TOTAL BILLING
          </div>
          <div className="text-[22px] font-bold text-[#0b0e1f] dark:text-white my-0.5 tabular-nums">
            {currency} {totalBilling.toLocaleString()}
          </div>
          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
            Consultation and dispensing revenue
          </div>
        </button>
      </section>

      {/* Expandable Inline Quick Log Visit & Billing Bar */}
      {quickLogOpen && (
        <section className="bg-white dark:bg-[#151a33] border border-[#5b3fd0] dark:border-[#c4b5fd] rounded-[12px] px-4 py-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h3 className="text-sm font-bold text-[#0b0e1f] dark:text-white">
              Log visit and billing
            </h3>
            <button
              type="button"
              onClick={() => openFullScreeningModal(quickClient)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer"
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>Full clinical screening, weight &amp; pill count</span>
            </button>
          </div>

          {artClients.length === 0 ? (
            <div className="mt-3 flex items-center justify-between gap-3 text-xs text-[#4a5072] dark:text-[#b4bad6]">
              <span>No enrolled ART clients yet. Enroll a patient first before logging a visit.</span>
              <button
                type="button"
                onClick={() => setQuickLogOpen(false)}
                className="min-h-[36px] px-3 rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSaveQuickLog} className="mt-2.5 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
                <div className="lg:col-span-3 min-w-0">
                  <label className="block text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    CLIENT
                  </label>
                  <select
                    value={quickClient?.id || ''}
                    onChange={e => setQuickClientId(e.target.value)}
                    className="w-full min-h-[38px] px-2.5 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] font-medium"
                  >
                    {artClients.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.patientName} · {c.artNumber}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-2 min-w-0">
                  <label className="block text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    VISIT TYPE
                  </label>
                  <select
                    value={quickVisitType}
                    onChange={e => setQuickVisitType(e.target.value as QuickVisitType)}
                    className="w-full min-h-[38px] px-2.5 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] font-medium"
                  >
                    <option value="Refill">Refill</option>
                    <option value="Clinical review">Clinical review</option>
                    <option value="Refill + review">Refill + review</option>
                  </select>
                </div>

                <div className="lg:col-span-2 min-w-0">
                  <label className="block text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    PILL SUPPLY (DAYS)
                  </label>
                  <div className="flex gap-1">
                    {[30, 60, 90].map(days => {
                      const active = quickSupplyDays === days;
                      return (
                        <button
                          key={days}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setQuickSupplyDays(days)}
                          className={`flex-1 min-h-[38px] px-2 rounded-[8px] text-[13px] font-semibold border cursor-pointer tabular-nums transition-colors ${
                            active
                              ? 'border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                              : 'border-[#b9bfdc] dark:border-[#3a4180] bg-[#f0f2fa] dark:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6]'
                          }`}
                        >
                          {days}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-2 min-w-0">
                  <label className="block text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    CONSULTATION ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={quickConsultFee}
                    disabled={quickPaymentStatus === 'exempted'}
                    onChange={e => setQuickConsultFee(e.target.value)}
                    className="w-full min-h-[38px] px-2.5 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] tabular-nums disabled:opacity-50"
                  />
                </div>

                <div className="lg:col-span-2 min-w-0">
                  <label className="block text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    DISPENSING ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={quickDispFee}
                    disabled={quickPaymentStatus === 'exempted'}
                    onChange={e => setQuickDispFee(e.target.value)}
                    className="w-full min-h-[38px] px-2.5 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] tabular-nums disabled:opacity-50"
                  />
                </div>

                <div className="lg:col-span-1 min-w-0">
                  <label className="block text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] mb-1">
                    PAYMENT
                  </label>
                  <select
                    value={quickPaymentStatus}
                    onChange={e => setQuickPaymentStatus(e.target.value as any)}
                    className="w-full min-h-[38px] px-2 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-xs font-medium"
                  >
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="exempted">Exempt</option>
                    <option value="insurance">Claim</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                <div className="text-[13px] text-[#4a5072] dark:text-[#b4bad6] tabular-nums flex items-center gap-2 flex-wrap">
                  <span>
                    Total{' '}
                    <strong className="text-[#0b0e1f] dark:text-white">
                      {currency} {quickTotal.toLocaleString()}
                    </strong>
                    {' · '}
                    next appointment{' '}
                    <strong className="text-[#0b0e1f] dark:text-white">
                      {quickCalc.nextAppointmentDate}
                    </strong>{' '}
                    ({quickCalc.totalTablets} tabs − 3d buffer)
                  </span>
                  {quickPaymentStatus !== 'exempted' && (
                    <select
                      aria-label="Payment method"
                      value={quickPaymentMethod}
                      onChange={e => setQuickPaymentMethod(e.target.value)}
                      className="min-h-[30px] px-2 rounded-md bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-xs text-[#1a1d33] dark:text-[#e8eaf6]"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Airtel Money">Airtel Money</option>
                      <option value="Mpamba">Mpamba</option>
                      <option value="Insurance">Insurance</option>
                    </select>
                  )}
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setQuickLogOpen(false)}
                    className="min-h-[38px] px-3.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[38px] px-4 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6d4fd6] text-white text-[13px] font-bold cursor-pointer"
                  >
                    Log visit
                  </button>
                </div>
              </div>
            </form>
          )}
        </section>
      )}

      {/* Unified Sub-Tabs, Search & Data Table Panel */}
      <section className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] overflow-hidden">
        <div className="px-3.5 py-2 border-b border-[#d9dcee] dark:border-[#2c3262] bg-[#f0f2fa] dark:bg-[#1b2141] flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { key: 'all' as const, label: 'All Clients', count: artClients.length },
              { key: 'missed' as const, label: 'Missed Appointments', count: missedClients.length },
              { key: 'history' as const, label: 'Visits & Billing History', count: 0 }
            ].map(tabItem => {
              const active = subTab === tabItem.key;
              return (
                <button
                  key={tabItem.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSubTab(tabItem.key)}
                  className={`min-h-[36px] px-3 rounded-[8px] text-[13px] font-semibold cursor-pointer transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                    active
                      ? 'bg-[#7c5cf0] text-white'
                      : 'text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-white/70 dark:hover:bg-[#151a33]'
                  }`}
                >
                  <span>{tabItem.label}</span>
                  {tabItem.count > 0 && (
                    <span
                      className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                        active
                          ? 'bg-white/25 text-white'
                          : tabItem.key === 'missed'
                          ? 'bg-[#be123c]/15 text-[#be123c] dark:text-[#fb7185]'
                          : 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                      }`}
                    >
                      {tabItem.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative ml-auto w-full sm:w-auto sm:min-w-[240px] max-w-[320px] flex-1">
            <Search className="w-3.5 h-3.5 text-[#4a5072] dark:text-[#b4bad6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              aria-label="Search ART clients"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search name, ART no., regimen"
              className="w-full min-h-[36px] pl-8 pr-3 rounded-[8px] bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[13px]"
            />
          </div>
        </div>

        {/* All Clients & Missed Appointments Table */}
        {subTab !== 'history' && (
          <div className="overflow-x-auto">
            {displayedClients.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-2">
                <p className="text-sm font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">
                  {subTab === 'missed'
                    ? 'All appointments on track — no overdue ART clients.'
                    : 'No ART clients match your search.'}
                </p>
                {subTab === 'all' && artClients.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setViewMode('register')}
                    className="min-h-[38px] px-4 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6d4fd6] text-white text-xs font-bold cursor-pointer"
                  >
                    Enroll first ART patient
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full min-w-[900px] text-left border-collapse text-[13px] tabular-nums">
                <thead>
                  <tr className="text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] border-b border-[#d9dcee] dark:border-[#2c3262]">
                    <th className="py-2 px-3.5">ART NO.</th>
                    <th className="py-2 px-3">CLIENT</th>
                    <th className="py-2 px-3">REGIMEN</th>
                    <th className="py-2 px-3">STARTED</th>
                    <th className="py-2 px-3">LAST VISIT</th>
                    <th className="py-2 px-3">NEXT APPOINTMENT</th>
                    <th className="py-2 px-3.5 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9dcee] dark:divide-[#2c3262]">
                  {displayedClients.map(client => {
                    const urgency = clientUrgencyMap.get(client.id);
                    const isFirstVisitDue =
                      !client.nextAppointmentDate ||
                      client.nextAppointmentDate === 'Pending Refill' ||
                      !client.latestTabletsSupplied;
                    const phoneValid = client.phone && client.phone !== 'N/A';

                    return (
                      <tr
                        key={client.id}
                        className="hover:bg-[#f0f2fa]/50 dark:hover:bg-[#1b2141]/55 transition-colors"
                      >
                        <td className="py-2.5 px-3.5 font-mono text-xs text-[#4a5072] dark:text-[#b4bad6] whitespace-nowrap">
                          {client.artNumber}
                        </td>

                        <td className="py-2.5 px-3">
                          <div className="font-bold text-[#0b0e1f] dark:text-white">
                            {client.patientName}
                          </div>
                          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] flex items-center gap-1.5 flex-wrap">
                            <span>
                              {client.gender} · {client.age} yrs
                            </span>
                            {phoneValid && (
                              <>
                                <span aria-hidden="true">·</span>
                                <a
                                  href={`tel:${client.phone}`}
                                  className="inline-flex items-center gap-1 text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline"
                                  title={`Call ${client.phone}`}
                                >
                                  {subTab === 'missed' && <Phone className="w-3 h-3" />}
                                  <span>{client.phone}</span>
                                </a>
                              </>
                            )}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 max-w-[240px]">
                          <div className="font-medium text-[#1a1d33] dark:text-[#e8eaf6] truncate" title={client.currentRegimen}>
                            {client.currentRegimen}
                          </div>
                          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
                            {[
                              client.latestWeightKg ? `${client.latestWeightKg} kg` : null,
                              client.latestPillsRemaining !== undefined && client.latestTabletsSupplied
                                ? `${client.latestPillsRemaining} rem · ${client.latestTabletsSupplied} sup`
                                : null,
                              client.latestMissedDoses && client.latestMissedDoses > 0
                                ? `${client.latestMissedDoses} missed`
                                : null
                            ]
                              .filter(Boolean)
                              .join(' · ') || 'No visit dispensed yet'}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 text-[#4a5072] dark:text-[#b4bad6] whitespace-nowrap">
                          {(client.artStartDate || client.enrolledDate || '—').slice(0, 10)}
                        </td>

                        <td className="py-2.5 px-3 text-[#4a5072] dark:text-[#b4bad6] whitespace-nowrap">
                          {client.lastRefillDate ? client.lastRefillDate.slice(0, 10) : '—'}
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className={urgency?.badgeClass || 'font-bold text-[#5b3fd0] dark:text-[#c4b5fd]'}>
                            {urgency?.label || 'First visit due'}
                          </div>
                          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6]">
                            {isFirstVisitDue ? 'Not dispensed yet' : client.nextAppointmentDate}
                          </div>
                        </td>

                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setArtPrintClient(client)}
                              title="View / Print MOH ART Card"
                              className="min-h-[34px] px-2.5 rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Card</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openQuickLogForClient(client)}
                              className="min-h-[34px] px-3 rounded-[8px] border border-[#5b3fd0] dark:border-[#c4b5fd] text-[#5b3fd0] dark:text-[#c4b5fd] hover:bg-[#ede9fe]/60 dark:hover:bg-[#2a1f5c]/50 text-[13px] font-semibold cursor-pointer transition-colors"
                            >
                              Log visit
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Visits & Billing History Table */}
        {subTab === 'history' && (
          <div className="overflow-x-auto">
            {displayedVisits.length === 0 ? (
              <div className="py-10 px-4 text-center text-sm text-[#4a5072] dark:text-[#b4bad6]">
                No ART visit or billing records match your query.
              </div>
            ) : (
              <div>
                <table className="w-full min-w-[840px] text-left border-collapse text-[13px] tabular-nums">
                  <thead>
                    <tr className="text-[11px] font-bold tracking-[0.04em] text-[#4a5072] dark:text-[#b4bad6] border-b border-[#d9dcee] dark:border-[#2c3262]">
                      <th className="py-2 px-3.5">DATE</th>
                      <th className="py-2 px-3">ART NO.</th>
                      <th className="py-2 px-3">CLIENT</th>
                      <th className="py-2 px-3">TYPE / REGIMEN</th>
                      <th className="py-2 px-3 text-right">DAYS</th>
                      <th className="py-2 px-3 text-right">CONSULT</th>
                      <th className="py-2 px-3 text-right">DISPENSING</th>
                      <th className="py-2 px-3.5 text-right">TOTAL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d9dcee] dark:divide-[#2c3262]">
                    {displayedVisits.map(visit => {
                      const linked = clientById.get(visit.artClientId) || clientById.get(visit.patientId);
                      const total = visit.billingAmount ?? visit.feeCharged ?? 0;
                      const consult = visit.consultationFee ?? 0;
                      const disp =
                        visit.dispensingFee !== undefined
                          ? visit.dispensingFee
                          : visit.consultationFee !== undefined
                          ? Math.max(0, total - consult)
                          : total;
                      const typeLabel =
                        visit.visitTypeLabel ||
                        (visit.visitType === 'routine_refill'
                          ? 'Refill'
                          : visit.visitType === 'clinical_review'
                          ? 'Clinical review'
                          : visit.visitType || 'Refill');

                      return (
                        <tr
                          key={visit.id}
                          className="hover:bg-[#f0f2fa]/50 dark:hover:bg-[#1b2141]/55 transition-colors"
                        >
                          <td className="py-2.5 px-3.5 text-[#4a5072] dark:text-[#b4bad6] whitespace-nowrap">
                            {visit.visitDate.slice(0, 10)}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs text-[#4a5072] dark:text-[#b4bad6] whitespace-nowrap">
                            {linked?.artNumber || visit.id}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-[#0b0e1f] dark:text-white">
                            {visit.patientName}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="text-[#1a1d33] dark:text-[#e8eaf6] font-medium">
                              {typeLabel}
                            </div>
                            <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] truncate max-w-[220px]" title={visit.regimenDispensed}>
                              {visit.regimenCode || visit.regimenDispensed} · Next {visit.nextAppointmentDate}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right text-[#1a1d33] dark:text-[#e8eaf6]">
                            {visit.tabletsSupplied}
                          </td>
                          <td className="py-2.5 px-3 text-right text-[#4a5072] dark:text-[#b4bad6]">
                            {consult.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right text-[#4a5072] dark:text-[#b4bad6]">
                            {disp.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3.5 text-right">
                            <div className="font-bold text-[#0b0e1f] dark:text-white">
                              {total.toLocaleString()}
                            </div>
                            <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                              {visit.paymentStatus === 'paid'
                                ? 'Paid'
                                : visit.paymentStatus === 'exempted'
                                ? 'Exempted'
                                : visit.paymentStatus === 'insurance'
                                ? 'Insurance'
                                : 'Pending'}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div className="flex items-center justify-end gap-4 px-4 py-2.5 border-t-2 border-[#b9bfdc] dark:border-[#3a4180] font-bold text-[13px] tabular-nums">
                  <span className="text-[#4a5072] dark:text-[#b4bad6]">Total billing</span>
                  <span className="text-[#0b0e1f] dark:text-white">
                    {currency} {totalBilling.toLocaleString()}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Full Clinical Screening Modal (preserves BP, TB, VL, CPT, missed doses, weight, manual date override) */}
      <ArtRevisitModal
        isOpen={isFullScreeningOpen}
        onClose={() => {
          setIsFullScreeningOpen(false);
          setSelectedClientForModal(null);
        }}
        client={selectedClientForModal}
        artClients={artClients}
        patients={patients}
        inventory={inventory}
        onSelectClient={c => setSelectedClientForModal(c)}
        onAddArtVisit={v => {
          onAddArtVisit(v);
          setQuickLogOpen(false);
          setFlashMessage(
            `Clinical visit logged for ${v.patientName}. Billed ${currency} ${(v.billingAmount ?? v.feeCharged ?? 0).toLocaleString()}. Next appointment ${v.nextAppointmentDate}.`
          );
        }}
        onUpdateArtClient={onUpdateArtClient}
        currency={currency}
      />

      {/* ART Client Master Card / Refill Voucher Print Modal */}
      <ArtClientPrintModal
        isOpen={artPrintClient !== null}
        onClose={() => setArtPrintClient(null)}
        client={artPrintClient}
        visits={artVisits}
        clinicSettings={clinicSettings}
        currency={currency}
      />
    </div>
  );
}
