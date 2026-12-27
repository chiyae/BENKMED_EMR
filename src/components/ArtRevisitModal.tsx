import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArtClient, 
  ArtVisit, 
  Patient, 
  ArtTbScreeningStatus, 
  ArtPregnancyStatus,
  ArtAdherenceStatus,
  InventoryItem 
} from '../types';
import { 
  Pill, 
  X, 
  Activity, 
  Calendar, 
  CheckCircle2, 
  AlertTriangle, 
  User, 
  Scale, 
  Clock,
  ShieldCheck,
  CreditCard,
  Calculator,
  Stethoscope,
  Heart,
  Baby,
  ChevronDown,
  ChevronUp,
  Search,
  Sparkles
} from 'lucide-react';
import { 
  ART_REGIMENS, 
  calculateNextAppointment, 
  calculateAdherence 
} from '../utils/artUtils';

interface ArtRevisitModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: ArtClient | null;
  recordedByName?: string;
  artClients: ArtClient[];
  patients?: Patient[];
  inventory?: InventoryItem[];
  artAccessFee: number;
  onSelectClient?: (client: ArtClient) => void;
  onAddArtVisit: (visit: Omit<ArtVisit, 'id'>) => void;
  onUpdateArtClient: (client: ArtClient) => void;
  onAddArtClient?: (client: Omit<ArtClient, 'id'>) => void;
  currency?: string;
}

export default function ArtRevisitModal({
  isOpen,
  onClose,
  client,
  recordedByName = 'Not recorded',
  artClients,
  patients = [],
  inventory = [],
  artAccessFee,
  onSelectClient,
  onAddArtVisit,
  onUpdateArtClient,
  onAddArtClient,
  currency = 'MWK'
}: ArtRevisitModalProps) {
  // Client selection
  const [selectedClientId, setSelectedClientId] = useState<string>(client?.id || '');
  const [clientSearch, setClientSearch] = useState('');
  const [showPatientPicker, setShowPatientPicker] = useState(false);

  // Active client reference
  const activeClient = useMemo(() => {
    return artClients.find(c => c.id === (selectedClientId || client?.id)) || client;
  }, [artClients, selectedClientId, client]);

  // Visit details
  const [visitDate, setVisitDate] = useState(new Date().toISOString().split('T')[0]);
  
  // 1. Patient Weight
  const [weightKg, setWeightKg] = useState<string>('');
  
  // 2. Number of Pills Remaining
  const [pillsRemaining, setPillsRemaining] = useState<string>('');
  
  // 3. Number of Tablets Supplied
  const [tabletsSupplied, setTabletsSupplied] = useState<string>('');
  
  // 4. Missed Doses
  const [missedDoses, setMissedDoses] = useState<string>('');
  
  // 5. Regimen Supplied
  const [selectedRegimenCode, setSelectedRegimenCode] = useState<string>('15A');
  
  // 6. Next Appointment Date (Calculated)
  const [isManualDateOverride, setIsManualDateOverride] = useState(false);
  const [nextAppointmentDate, setNextAppointmentDate] = useState<string>('');

  // 7. Billing & Financial Record
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'pending' | 'exempted' | 'insurance'>('paid');

  // 8. Quick Clinical Screening (Compact)
  const [showClinicalDetails, setShowClinicalDetails] = useState(false);
  const [bpSystolic, setBpSystolic] = useState<string>('');
  const [bpDiastolic, setBpDiastolic] = useState<string>('');
  const [tbScreening, setTbScreening] = useState<ArtTbScreeningStatus>('not_suspected');
  const [sideEffects, setSideEffects] = useState<boolean>(false);
  const [sideEffectsDetails, setSideEffectsDetails] = useState<string>('');
  const [pregnantOrBreastfeeding, setPregnantOrBreastfeeding] = useState<ArtPregnancyStatus>('no');
  const [cotrimoxazoleQty, setCotrimoxazoleQty] = useState<string>('');
  const [monthsAfterLastVl, setMonthsAfterLastVl] = useState<string>('');
  const [vlDone, setVlDone] = useState<boolean>(false);
  const [vlResult, setVlResult] = useState<string>('');
  const [outcome, setOutcome] = useState<'active' | 'died' | 'defaulter' | 'transfer_out' | 'stop'>('active');
  const [notes, setNotes] = useState<string>('');

  const arvInventory = useMemo(() => {
    return inventory.filter(item => item.category === 'Antiretroviral');
  }, [inventory]);

  // Sync with active client on change
  useEffect(() => {
    if (activeClient) {
      setSelectedClientId(activeClient.id);
      if (activeClient.latestWeightKg) {
        setWeightKg(String(activeClient.latestWeightKg));
      }
      if (activeClient.regimenCode) {
        setSelectedRegimenCode(activeClient.regimenCode);
      } else if (activeClient.currentRegimen) {
        const found = arvInventory.find(r => 
          (r.code && activeClient.currentRegimen.includes(r.code)) ||
          r.name.toLowerCase() === activeClient.currentRegimen.toLowerCase()
        );
        if (found) setSelectedRegimenCode(found.code || found.id);
        else if (arvInventory.length > 0) setSelectedRegimenCode(arvInventory[0].code || arvInventory[0].id);
      } else if (arvInventory.length > 0) {
        setSelectedRegimenCode(arvInventory[0].code || arvInventory[0].id);
      }
      if (activeClient.latestPillsRemaining !== undefined) {
        setPillsRemaining(String(activeClient.latestPillsRemaining));
      }
      if (activeClient.pregnantOrBreastfeeding) {
        setPregnantOrBreastfeeding(activeClient.pregnantOrBreastfeeding);
      }
      if (activeClient.tbScreeningStatus) {
        setTbScreening(activeClient.tbScreeningStatus);
      }
    }
  }, [activeClient, arvInventory]);

  // Real-time calculation: Total Tablets = Remaining + Supplied; Next App = Visit Date + (Total - 3) days
  const calculationResult = useMemo(() => {
    const rem = parseInt(pillsRemaining, 10) || 0;
    const sup = parseInt(tabletsSupplied, 10) || 0;
    return calculateNextAppointment(visitDate, rem, sup);
  }, [visitDate, pillsRemaining, tabletsSupplied]);

  // Update next appointment date whenever calculation changes (unless manually overridden)
  useEffect(() => {
    if (!isManualDateOverride) {
      setNextAppointmentDate(calculationResult.nextAppointmentDate);
    }
  }, [calculationResult, isManualDateOverride]);

  // Adherence evaluation from missed doses
  const adherenceInfo = useMemo(() => {
    const missed = parseInt(missedDoses, 10) || 0;
    const expected = (parseInt(tabletsSupplied, 10) || 30) / 3; // roughly monthly baseline
    return calculateAdherence(missed, Math.max(30, expected));
  }, [missedDoses, tabletsSupplied]);

  // Get full selected regimen inventory item
  const currentRegimenItem = useMemo(() => {
    return arvInventory.find(r => r.code === selectedRegimenCode || r.id === selectedRegimenCode) || (arvInventory.length > 0 ? arvInventory[0] : null);
  }, [arvInventory, selectedRegimenCode]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient) return;

    const remNum = parseInt(pillsRemaining, 10) || 0;
    const supNum = parseInt(tabletsSupplied, 10) || 0;
    const missedNum = parseInt(missedDoses, 10) || 0;
    const weightNum = parseFloat(weightKg) || 0;
    const billNum = paymentStatus === 'exempted' ? 0 : artAccessFee;
    const totalTabs = remNum + supNum;

    const finalNextDate = nextAppointmentDate || calculationResult.nextAppointmentDate;

    // 1. Create the new ART Visit record
    const newVisit: Omit<ArtVisit, 'id'> = {
      artClientId: activeClient.id,
      patientId: activeClient.patientId,
      patientName: activeClient.patientName,
      visitDate: new Date(visitDate).toISOString(),
      visitType: 'routine_refill',
      weightKg: weightNum,
      pillCountRemaining: remNum,
      tabletsSupplied: supNum,
      totalTablets: totalTabs,
      missedDoses: missedNum,
      regimenDispensed: currentRegimenItem ? currentRegimenItem.name : (activeClient.currentRegimen || selectedRegimenCode),
      regimenCode: currentRegimenItem ? (currentRegimenItem.code || currentRegimenItem.id) : selectedRegimenCode,
      nextAppointmentDate: finalNextDate,
      calculationFormula: calculationResult.formulaDescription,
      consultationFee: billNum,
      dispensingFee: 0,
      feeCharged: billNum,
      billingAmount: billNum,
      paymentStatus,
      paymentMethod,
      bpSystolic: bpSystolic ? parseInt(bpSystolic, 10) : undefined,
      bpDiastolic: bpDiastolic ? parseInt(bpDiastolic, 10) : undefined,
      pregnantOrBreastfeeding: activeClient.gender === 'Female' ? pregnantOrBreastfeeding : 'not_applicable',
      tbScreening,
      sideEffects,
      sideEffectsReported: sideEffects && sideEffectsDetails ? [sideEffectsDetails] : ['None reported'],
      monthsAfterLastVl: parseInt(monthsAfterLastVl, 10) || undefined,
      viralLoadSampleTaken: vlDone,
      vlDone,
      viralLoadResult: vlResult.trim() || undefined,
      cptDispensed: parseInt(cotrimoxazoleQty, 10) > 0,
      cotrimoxazoleQty: parseInt(cotrimoxazoleQty, 10) || 0,
      outcome,
      adherencePercent: adherenceInfo.percent,
      adherenceCategory: adherenceInfo.status,
      monthsDispensed: Math.max(1, Math.round(supNum / 30)),
      bottlesDispensed: Math.max(1, Math.round(supNum / 30)),
      recordedBy: recordedByName,
      notes: notes.trim() || undefined
    };

    onAddArtVisit(newVisit);

    // 2. Update the client master record
    const updatedClient: ArtClient = {
      ...activeClient,
      latestWeightKg: weightNum,
      latestPillsRemaining: remNum,
      latestMissedDoses: missedNum,
      latestTabletsSupplied: supNum,
      currentRegimen: currentRegimenItem ? currentRegimenItem.name : (activeClient.currentRegimen || selectedRegimenCode),
      regimenCode: currentRegimenItem ? (currentRegimenItem.code || currentRegimenItem.id) : selectedRegimenCode,
      regimenLine: (currentRegimenItem?.dosageForm?.toLowerCase().includes('paed') ? 'Paediatric' : 'Adult') as any,
      lastRefillDate: visitDate,
      nextAppointmentDate: finalNextDate,
      monthsOfRefill: Math.max(1, Math.round(supNum / 30)),
      adherenceRate: adherenceInfo.percent,
      adherenceStatus: adherenceInfo.status,
      tbScreeningStatus: tbScreening,
      pregnantOrBreastfeeding: activeClient.gender === 'Female' ? pregnantOrBreastfeeding : 'not_applicable',
      cptProphylaxis: parseInt(cotrimoxazoleQty, 10) > 0,
      cotrimoxazoleQty: parseInt(cotrimoxazoleQty, 10) || 0,
      status: outcome === 'active' ? 'active' : outcome
    };

    if (vlDone && vlResult) {
      updatedClient.latestViralLoad = vlResult;
      updatedClient.latestViralLoadDate = visitDate;
      const lowerRes = vlResult.toLowerCase();
      if (lowerRes.includes('suppressed') || lowerRes.includes('<') || lowerRes.includes('target not detected')) {
        updatedClient.viralLoadStatus = 'suppressed';
      } else {
        updatedClient.viralLoadStatus = 'unsuppressed';
      }
    }

    onUpdateArtClient(updatedClient);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="px-4 py-3 bg-[#f0f2fa] dark:bg-[#1b2141] border-b border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[8px] bg-[#7c5cf0] text-white flex items-center justify-center">
              <Pill className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#1a1d33] dark:text-white flex items-center gap-2">
                <span>Log ART Visit &amp; Clinical Screening</span>
                <span className="text-[10px] px-2 py-0.5 rounded-[6px] font-bold text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#5b3fd0]/40 dark:border-[#c4b5fd]/40">
                  Refill &amp; Billing Log
                </span>
              </h3>
              <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
                Log weight, pill count, clinical screening, next appointment date, and billing fee.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white rounded-[8px] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form Content */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-3.5 overflow-y-auto flex-1 space-y-3 text-xs">
            {/* Patient Banner + Visit Date + Weight */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center p-2.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
              <div className="lg:col-span-5 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[8px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] font-bold flex items-center justify-center text-xs shrink-0">
                  {activeClient ? activeClient.patientName[0] : 'P'}
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-[#1a1d33] dark:text-white text-xs flex items-center gap-1.5 truncate">
                    <span className="truncate">{activeClient ? activeClient.patientName : 'Select Patient'}</span>
                    {activeClient && (
                      <span className="font-mono text-[10px] px-1.5 py-0.5 bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] rounded font-bold shrink-0">
                        {activeClient.artNumber}
                      </span>
                    )}
                  </h4>
                  {activeClient && (
                    <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-mono truncate">
                      {activeClient.gender} • {activeClient.age} yrs • {activeClient.phone}
                    </p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-3">
                <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-0.5">Switch Client</label>
                <select
                  value={selectedClientId}
                  onChange={(e) => {
                    setSelectedClientId(e.target.value);
                    const found = artClients.find(c => c.id === e.target.value);
                    if (found && onSelectClient) onSelectClient(found);
                  }}
                  className="w-full text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] px-2 py-1.5 font-medium text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                >
                  {artClients.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.patientName} ({c.artNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-0.5">
                  Visit Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] font-mono text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-0.5">
                  Weight (kg) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="64.5"
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] font-mono font-bold text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                />
              </div>
            </div>

            {/* Two-Column Core Form */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {/* LEFT: Pill Reconciliation & Regimen Supplied */}
              <div className="p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-1.5">
                  <span className="text-xs font-bold text-[#1a1d33] dark:text-white flex items-center gap-1.5">
                    <Pill className="w-3.5 h-3.5 text-[#7c5cf0]" />
                    <span>Pill Reconciliation &amp; Regimen</span>
                  </span>
                  <span className={`text-[11px] font-bold font-mono tabular-nums ${
                    adherenceInfo.status === 'good'
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : adherenceInfo.status === 'fair'
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}>
                    {adherenceInfo.percent}% Adherence ({adherenceInfo.status})
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-0.5">
                      Remaining Pills <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={pillsRemaining}
                      onChange={(e) => setPillsRemaining(e.target.value)}
                      placeholder="0"
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] font-mono font-bold text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-0.5">
                      Supplied Tabs <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={tabletsSupplied}
                      onChange={(e) => setTabletsSupplied(e.target.value)}
                      placeholder="90"
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] font-mono font-bold text-[#5b3fd0] dark:text-[#c4b5fd] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                    />
                    <div className="flex items-center gap-1 mt-1">
                      {[30, 60, 90, 180].map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setTabletsSupplied(String(count))}
                          className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold cursor-pointer transition-colors ${
                            tabletsSupplied === String(count)
                              ? 'bg-[#7c5cf0] text-white'
                              : 'bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6]'
                          }`}
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-0.5">
                      Missed Doses <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={missedDoses}
                      onChange={(e) => setMissedDoses(e.target.value)}
                      placeholder="0"
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] font-mono font-bold text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-0.5">
                    Regimen Supplied (From Inventory) <span className="text-rose-500">*</span>
                  </label>
                  {arvInventory.length === 0 ? (
                    <div className="space-y-1">
                      <select
                        disabled
                        value=""
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[8px] text-[#4a5072] font-bold cursor-not-allowed"
                      >
                        <option value="">-- No Antiretrovirals in Inventory --</option>
                      </select>
                      <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                        No ARVs found in inventory. Please add them under Category: Antiretroviral.
                      </p>
                    </div>
                  ) : (
                    <>
                      <select
                        value={selectedRegimenCode}
                        onChange={(e) => setSelectedRegimenCode(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] font-bold text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                      >
                        {arvInventory.map(item => (
                          <option key={item.id} value={item.code || item.id}>
                            {item.code ? `[${item.code}] ` : ''}{item.name} {item.genericName ? `(${item.genericName})` : ''} - Stock: {item.dispensaryStock + item.bulkStock} {item.dispensingUnit || item.unit || 'units'}
                          </option>
                        ))}
                      </select>
                      {currentRegimenItem && (
                        <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] mt-1 font-mono tabular-nums">
                          Stock: {currentRegimenItem.dispensaryStock + currentRegimenItem.bulkStock} {currentRegimenItem.dispensingUnit || currentRegimenItem.unit || 'units'} • {currentRegimenItem.dosageForm || 'Tablets'} {currentRegimenItem.strengthValue ? `${currentRegimenItem.strengthValue}${currentRegimenItem.strengthUnit || ''}` : ''}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* RIGHT: Appointment Calculation & Billing */}
              <div className="space-y-2.5">
                <div className="p-3 bg-[#ede9fe]/50 dark:bg-[#2a1f5c]/40 rounded-[10px] border border-[#c4b5fd] dark:border-[#4c3a94] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#3b1fa8] dark:text-[#c4b5fd] flex items-center gap-1.5">
                      <Calculator className="w-3.5 h-3.5 text-[#7c5cf0]" />
                      <span>Next Appointment Date</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsManualDateOverride(!isManualDateOverride)}
                      className="text-[10px] font-bold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer"
                    >
                      {isManualDateOverride ? 'Reset to Auto' : 'Manual Override'}
                    </button>
                  </div>

                  <div className="p-2 bg-white dark:bg-[#151a33] rounded-[8px] border border-[#d9dcee] dark:border-[#2c3262] font-mono text-[11px] flex items-center justify-between gap-2 tabular-nums">
                    <div>
                      <strong className="text-[#1a1d33] dark:text-white block">
                        ({pillsRemaining || 0} rem + {tabletsSupplied || 0} sup) = {calculationResult.totalTablets} tabs
                      </strong>
                      <span className="text-[#5b3fd0] dark:text-[#c4b5fd]">
                        {calculationResult.totalTablets} - 3 buffer = <strong>{calculationResult.daysToAdd} days</strong>
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] block">Scheduled</span>
                      <strong className="text-sm text-[#5b3fd0] dark:text-[#c4b5fd]">
                        {nextAppointmentDate || calculationResult.nextAppointmentDate}
                      </strong>
                    </div>
                  </div>

                  {isManualDateOverride && (
                    <input
                      type="date"
                      value={nextAppointmentDate}
                      onChange={(e) => setNextAppointmentDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#7c5cf0] rounded-[8px] font-mono font-bold text-[#1a1d33] dark:text-white focus:outline-none"
                    />
                  )}
                </div>

                <div className="p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2">
                  <div className="flex items-center justify-between border-b border-[#d9dcee] dark:border-[#2c3262] pb-1.5">
                    <span className="text-xs font-bold text-[#1a1d33] dark:text-white flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-[#7c5cf0]" />
                      <span>ART Service Access Fee</span>
                    </span>
                    <span className="text-[10px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      {currency}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-0.5">
                        ART access fee ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={paymentStatus === 'exempted' ? 0 : artAccessFee}
                        readOnly
                        aria-label="Configured ART access fee"
                        placeholder="0"
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] font-mono font-bold text-emerald-600 dark:text-emerald-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-0.5">
                        Method
                      </label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] font-medium text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                      >
                        <option value="Cash">Cash</option>
                        <option value="Airtel Money">Airtel Money</option>
                        <option value="Mpamba">Mpamba</option>
                        <option value="Insurance">Insurance</option>
                        <option value="Exempted">Exempted / Free</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-0.5">
                        Status
                      </label>
                      <select
                        value={paymentStatus}
                        onChange={(e) => setPaymentStatus(e.target.value as any)}
                        className="w-full px-2 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] font-medium text-[#1a1d33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                      >
                        <option value="paid">Paid</option>
                        <option value="pending">Pending</option>
                        <option value="exempted">Exempted</option>
                        <option value="insurance">Claim Pending</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Collapsible Quick Clinical Screening */}
            <div className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowClinicalDetails(!showClinicalDetails)}
                className="w-full px-3 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:bg-[#ede9fe]/40 dark:hover:bg-[#1b2141] flex items-center justify-between text-xs font-bold text-[#1a1d33] dark:text-white cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-3.5 h-3.5 text-[#7c5cf0]" />
                  <span>Clinical Screening &amp; Observations (TB, BP, Side Effects, VL, CPT)</span>
                </div>
                <div className="flex items-center gap-1 text-[#4a5072] dark:text-[#b4bad6]">
                  <span className="text-[10px] font-normal">{showClinicalDetails ? 'Hide' : 'Expand'}</span>
                  {showClinicalDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </div>
              </button>

              {showClinicalDetails && (
                <div className="p-3 space-y-2.5 bg-white dark:bg-[#151a33] border-t border-[#d9dcee] dark:border-[#2c3262]">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                        Blood Pressure (mmHg)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          placeholder="Sys"
                          value={bpSystolic}
                          onChange={(e) => setBpSystolic(e.target.value)}
                          className="w-full px-2 py-1 text-xs bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#b9bfdc] dark:border-[#3a4180] rounded font-mono text-center"
                        />
                        <span>/</span>
                        <input
                          type="number"
                          placeholder="Dia"
                          value={bpDiastolic}
                          onChange={(e) => setBpDiastolic(e.target.value)}
                          className="w-full px-2 py-1 text-xs bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#b9bfdc] dark:border-[#3a4180] rounded font-mono text-center"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                        TB Screening Status
                      </label>
                      <select
                        value={tbScreening}
                        onChange={(e) => setTbScreening(e.target.value as any)}
                        className="w-full px-2.5 py-1.5 text-xs bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px]"
                      >
                        <option value="not_suspected">TB Not Suspected (Screening Negative)</option>
                        <option value="suspected">TB Suspected (Symptomatic / Sputum Ordered)</option>
                        <option value="positive_on_treatment">TB Positive On Treatment (RHZE/2RHZ)</option>
                        <option value="positive_not_on_treatment">TB Positive Not On Treatment</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                        Side Effects Screening
                      </label>
                      <div className="flex items-center gap-3 mt-1">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input type="radio" name="sideEffects" checked={!sideEffects} onChange={() => setSideEffects(false)} />
                          <span>No Side Effects</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input type="radio" name="sideEffects" checked={sideEffects} onChange={() => setSideEffects(true)} />
                          <span className="text-amber-600 font-bold">Yes (Reported)</span>
                        </label>
                      </div>
                      {sideEffects && (
                        <input
                          type="text"
                          placeholder="Describe reported side effects..."
                          value={sideEffectsDetails}
                          onChange={(e) => setSideEffectsDetails(e.target.value)}
                          className="mt-1.5 w-full px-2.5 py-1 text-xs bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-amber-300 dark:border-amber-700 rounded"
                        />
                      )}
                    </div>

                    {activeClient?.gender === 'Female' && (
                      <div>
                        <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                          Pregnancy / Breastfeeding Status
                        </label>
                        <select
                          value={pregnantOrBreastfeeding}
                          onChange={(e) => setPregnantOrBreastfeeding(e.target.value as any)}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px]"
                        >
                          <option value="no">Not Pregnant / Not Breastfeeding</option>
                          <option value="pregnant">Pregnant</option>
                          <option value="breastfeeding">Breastfeeding</option>
                          <option value="both">Pregnant &amp; Breastfeeding</option>
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                        Cotrimoxazole (CPT) Qty
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={cotrimoxazoleQty}
                        onChange={(e) => setCotrimoxazoleQty(e.target.value)}
                        placeholder="0 tablets"
                        className="w-full px-2.5 py-1 text-xs bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#b9bfdc] dark:border-[#3a4180] rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                        Months After Last VL
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={monthsAfterLastVl}
                        onChange={(e) => setMonthsAfterLastVl(e.target.value)}
                        placeholder="e.g. 6"
                        className="w-full px-2.5 py-1 text-xs bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#b9bfdc] dark:border-[#3a4180] rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                        Clinical Outcome
                      </label>
                      <select
                        value={outcome}
                        onChange={(e) => setOutcome(e.target.value as any)}
                        className="w-full px-2.5 py-1 text-xs bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#b9bfdc] dark:border-[#3a4180] rounded"
                      >
                        <option value="active">Active (On Treatment)</option>
                        <option value="defaulter">Defaulter</option>
                        <option value="transfer_out">Transfer Out</option>
                        <option value="stop">Stopped Treatment</option>
                        <option value="died">Died</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[8px] border border-[#d9dcee] dark:border-[#2c3262] flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <label className="inline-flex items-center gap-2 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={vlDone}
                        onChange={(e) => setVlDone(e.target.checked)}
                        className="w-4 h-4 rounded accent-[#7c5cf0]"
                      />
                      <span className="font-bold text-[#1a1d33] dark:text-white">Viral Load Sample Taken Today</span>
                    </label>
                    {vlDone && (
                      <input
                        type="text"
                        placeholder="Enter VL result (e.g. <20 copies/ml or Target Not Detected)..."
                        value={vlResult}
                        onChange={(e) => setVlResult(e.target.value)}
                        className="w-full px-2.5 py-1 text-xs bg-white dark:bg-[#151a33] border border-[#7c5cf0] rounded"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#4a5072] dark:text-[#b4bad6] mb-1">
                      Clinical Notes / Instructions
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Optional refill notes, counseling remarks, treatment supporter info..."
                      className="w-full px-2.5 py-1.5 text-xs bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px]"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Pinned Action Footer */}
          <div className="px-4 py-2.5 bg-[#f0f2fa] dark:bg-[#1b2141] border-t border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-white dark:hover:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-semibold cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold cursor-pointer transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save ART Visit &amp; Billing</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
