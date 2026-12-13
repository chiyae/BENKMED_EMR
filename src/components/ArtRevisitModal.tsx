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
  artClients: ArtClient[];
  patients?: Patient[];
  inventory?: InventoryItem[];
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
  artClients,
  patients = [],
  inventory = [],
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
  const [billingAmount, setBillingAmount] = useState<string>('');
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
    const billNum = parseFloat(billingAmount) || 0;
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
      recordedBy: 'Nurse Emily',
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
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl max-w-2xl w-full max-h-[94vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Modal Header */}
        <div className="p-4 bg-gradient-to-r from-purple-50 via-slate-50 to-purple-50/50 dark:from-purple-950/60 dark:via-slate-900 dark:to-purple-950/40 border-b border-purple-100 dark:border-purple-900/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#8D4BD5] text-white flex items-center justify-center shadow-xs">
              <Pill className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span>Log ART Visit & Billing</span>
                <span className="text-[10px] px-2 py-0.2 rounded-full font-bold uppercase tracking-wider bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300 border border-purple-300 dark:border-purple-800">
                  Refill & Billing Log
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Log patient metrics, calculate next appointment date based on pill supply, and record billing fee.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form Content */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
          
          {/* Patient Selector / Current Patient Banner */}
          <div className="p-3 bg-purple-50/40 dark:bg-purple-950/30 rounded-xl border border-purple-100 dark:border-purple-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">
                Client / Patient
              </label>
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-purple-200 dark:bg-purple-900 text-[#8D4BD5] dark:text-purple-300 font-bold flex items-center justify-center text-xs">
                  {activeClient ? activeClient.patientName[0] : 'P'}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-1.5">
                    <span>{activeClient ? activeClient.patientName : 'Select Patient'}</span>
                    {activeClient && (
                      <span className="font-mono text-[10px] px-1.5 py-0.2 bg-purple-100 dark:bg-purple-950 text-[#8D4BD5] rounded font-bold">
                        {activeClient.artNumber}
                      </span>
                    )}
                  </h4>
                  {activeClient && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      {activeClient.gender} • {activeClient.age} yrs • Phone: {activeClient.phone}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Switch Client Button / Dropdown */}
            <div className="flex items-center gap-2">
              <select
                value={selectedClientId}
                onChange={(e) => {
                  setSelectedClientId(e.target.value);
                  const found = artClients.find(c => c.id === e.target.value);
                  if (found && onSelectClient) onSelectClient(found);
                }}
                className="text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-medium text-slate-800 dark:text-slate-200 focus:outline-purple-500"
              >
                {artClients.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.patientName} ({c.artNumber})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Visit Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Visit / Dispensing Date <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="date"
                  required
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-800 dark:text-slate-100 focus:outline-purple-500"
                />
              </div>
            </div>

            {/* 1. Patient Weight */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                1. Patient Weight (kg) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Scale className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="number"
                  step="0.1"
                  required
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="e.g. 64.5"
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-slate-800 dark:text-slate-100 focus:outline-purple-500"
                />
              </div>
            </div>
          </div>

          {/* Core Pill Count & Missed Doses Grid */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Pill className="w-3.5 h-3.5 text-[#8D4BD5]" />
                <span>Pill Reconciliation & Regimen Supplied</span>
              </span>

              {/* Adherence Indicator */}
              <div className="flex items-center gap-1.5">
                <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded-full ${
                  adherenceInfo.status === 'good'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : adherenceInfo.status === 'fair'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                }`}>
                  {adherenceInfo.percent}% Adherence ({adherenceInfo.status.toUpperCase()})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* 2. Number of Pills Remaining */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  2. Remaining Pills <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={pillsRemaining}
                  onChange={(e) => setPillsRemaining(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-slate-800 dark:text-slate-100 focus:outline-purple-500"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Pills brought back</span>
              </div>

              {/* 3. Number of Tablets Supplied */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  3. Tablets Supplied <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={tabletsSupplied}
                  onChange={(e) => setTabletsSupplied(e.target.value)}
                  placeholder="90"
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-purple-700 dark:text-purple-300 focus:outline-purple-500"
                />
                
                {/* Quick Presets for Tablets Supplied */}
                <div className="flex items-center gap-1 mt-1">
                  {[30, 60, 90, 180].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setTabletsSupplied(String(count))}
                      className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold cursor-pointer transition-colors ${
                        tabletsSupplied === String(count)
                          ? 'bg-[#8D4BD5] text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-purple-100'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Missed Doses */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  4. Missed Doses <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={missedDoses}
                  onChange={(e) => setMissedDoses(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-slate-800 dark:text-slate-100 focus:outline-purple-500"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Doses missed since last visit</span>
              </div>
            </div>

            {/* 5. Regimen Supplied Dropdown */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                5. Regimen Supplied (From Inventory) <span className="text-rose-500">*</span>
              </label>
              {arvInventory.length === 0 ? (
                <div className="space-y-1">
                  <select
                    disabled
                    value=""
                    className="w-full px-3 py-2 text-xs bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-400 font-bold cursor-not-allowed"
                  >
                    <option value="">-- No Antiretrovirals in Inventory --</option>
                  </select>
                  <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                    ⚠️ No ARVs found in inventory. Please add them in the Inventory module (Category: Antiretroviral).
                  </p>
                </div>
              ) : (
                <>
                  <select
                    value={selectedRegimenCode}
                    onChange={(e) => setSelectedRegimenCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-bold text-slate-900 dark:text-slate-100 focus:outline-purple-500"
                  >
                    {arvInventory.map(item => (
                      <option key={item.id} value={item.code || item.id}>
                        {item.code ? `[${item.code}] ` : ''}{item.name} {item.genericName ? `(${item.genericName})` : ''} - Stock: {item.dispensaryStock + item.bulkStock} {item.dispensingUnit || item.unit || 'units'}
                      </option>
                    ))}
                  </select>
                  {currentRegimenItem && (
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 italic">
                      Current Stock: {currentRegimenItem.dispensaryStock + currentRegimenItem.bulkStock} {currentRegimenItem.dispensingUnit || currentRegimenItem.unit || 'units'} • Dosage: {currentRegimenItem.dosageForm || 'Tablets'} {currentRegimenItem.strengthValue ? `${currentRegimenItem.strengthValue}${currentRegimenItem.strengthUnit || ''}` : ''}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* 6. Real-time Appointment Date Calculation Banner */}
          <div className="p-3.5 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-950/40 dark:to-indigo-950/40 rounded-xl border border-purple-200 dark:border-purple-800/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-900 dark:text-purple-200 uppercase tracking-wider flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-[#8D4BD5]" />
                <span>Next Appointment Date (Auto-Calculated)</span>
              </span>

              <button
                type="button"
                onClick={() => setIsManualDateOverride(!isManualDateOverride)}
                className="text-[10px] font-bold text-purple-700 dark:text-purple-300 hover:underline cursor-pointer"
              >
                {isManualDateOverride ? '↩ Reset to Auto' : '✏️ Manual Override'}
              </button>
            </div>

            {/* Formula Explanation Display */}
            <div className="p-2 bg-white/80 dark:bg-slate-900/80 rounded-lg border border-purple-100 dark:border-purple-900/60 font-mono text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-slate-500 dark:text-slate-400">Calculation: </span>
                <strong className="text-slate-800 dark:text-slate-200">
                  Total Tablets = ({pillsRemaining || 0} rem + {tabletsSupplied || 0} sup) = {calculationResult.totalTablets} tabs
                </strong>
                <span className="block text-[11px] text-purple-700 dark:text-purple-300">
                  Buffer Rule: {calculationResult.totalTablets} - 3 days = <strong>{calculationResult.daysToAdd} days</strong> from visit date
                </span>
              </div>

              <div className="text-right shrink-0">
                <span className="text-[10px] text-slate-400 block uppercase">Scheduled Date</span>
                <strong className="text-sm text-purple-800 dark:text-purple-200">
                  {nextAppointmentDate || calculationResult.nextAppointmentDate}
                </strong>
              </div>
            </div>

            {/* Manual Date Input if overridden */}
            {isManualDateOverride && (
              <div className="pt-1">
                <label className="block text-[10px] font-bold text-purple-900 dark:text-purple-200 uppercase mb-1">
                  Custom Appointment Date (Manual Override)
                </label>
                <input
                  type="date"
                  value={nextAppointmentDate}
                  onChange={(e) => setNextAppointmentDate(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 rounded-lg font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-purple-500"
                />
              </div>
            )}
          </div>

          {/* 7. Billing & Financial Section */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-[#8D4BD5]" />
                <span>Visit Billing & Dispensing Fee</span>
              </span>
              <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
                Currency: {currency}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Fee Amount ({currency}) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={billingAmount}
                  onChange={(e) => setBillingAmount(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-emerald-600 dark:text-emerald-400 focus:outline-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-medium text-slate-800 dark:text-slate-200 focus:outline-purple-500"
                >
                  <option value="Cash">💵 Cash</option>
                  <option value="Airtel Money">📱 Airtel Money</option>
                  <option value="Mpamba">📱 Mpamba</option>
                  <option value="Insurance">🛡️ Insurance / Microfinance</option>
                  <option value="Exempted">🎁 Exempted / Government Free</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Payment Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as any)}
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-medium text-slate-800 dark:text-slate-200 focus:outline-purple-500"
                >
                  <option value="paid">✅ Paid (Settled)</option>
                  <option value="pending">⏳ Pending at Cashier</option>
                  <option value="exempted">🎁 Exempted / Waived</option>
                  <option value="insurance">🛡️ Claim Pending</option>
                </select>
              </div>
            </div>
          </div>

          {/* Collapsible Quick Clinical Screening */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowClinicalDetails(!showClinicalDetails)}
              className="w-full p-3 bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-900 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2">
                <Stethoscope className="w-3.5 h-3.5 text-[#8D4BD5]" />
                <span>Clinical Screening & Observations (TB, BP, Side Effects, VL, CPT)</span>
              </div>
              <div className="flex items-center gap-1 text-slate-500">
                <span className="text-[10px] font-normal">{showClinicalDetails ? 'Hide' : 'Expand'}</span>
                {showClinicalDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </div>
            </button>

            {showClinicalDetails && (
              <div className="p-3.5 space-y-3 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700">
                {/* BP & TB Screening */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Blood Pressure (mmHg)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        placeholder="Sys"
                        value={bpSystolic}
                        onChange={(e) => setBpSystolic(e.target.value)}
                        className="w-full px-2 py-1 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded font-mono text-center"
                      />
                      <span>/</span>
                      <input
                        type="number"
                        placeholder="Dia"
                        value={bpDiastolic}
                        onChange={(e) => setBpDiastolic(e.target.value)}
                        className="w-full px-2 py-1 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded font-mono text-center"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      TB Screening Status
                    </label>
                    <select
                      value={tbScreening}
                      onChange={(e) => setTbScreening(e.target.value as any)}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      <option value="not_suspected">🟢 TB Not Suspected (Screening Negative)</option>
                      <option value="suspected">🟡 TB Suspected (Symptomatic / Sputum Ordered)</option>
                      <option value="positive_on_treatment">🔵 TB Positive On Treatment (RHZE/2RHZ)</option>
                      <option value="positive_not_on_treatment">🔴 TB Positive Not On Treatment</option>
                    </select>
                  </div>
                </div>

                {/* Side Effects & Pregnancy */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Side Effects Screening
                    </label>
                    <div className="flex items-center gap-3 mt-1">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="sideEffects"
                          checked={!sideEffects}
                          onChange={() => setSideEffects(false)}
                        />
                        <span>No Side Effects</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="sideEffects"
                          checked={sideEffects}
                          onChange={() => setSideEffects(true)}
                        />
                        <span className="text-amber-600 font-bold">Yes (Reported)</span>
                      </label>
                    </div>

                    {sideEffects && (
                      <input
                        type="text"
                        placeholder="Describe reported side effects..."
                        value={sideEffectsDetails}
                        onChange={(e) => setSideEffectsDetails(e.target.value)}
                        className="mt-1.5 w-full px-2.5 py-1 text-xs bg-slate-50 dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded"
                      />
                    )}
                  </div>

                  {activeClient?.gender === 'Female' && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                        Pregnancy / Breastfeeding Status
                      </label>
                      <select
                        value={pregnantOrBreastfeeding}
                        onChange={(e) => setPregnantOrBreastfeeding(e.target.value as any)}
                        className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                      >
                        <option value="no">Not Pregnant / Not Breastfeeding</option>
                        <option value="pregnant">🤰 Pregnant</option>
                        <option value="breastfeeding">🤱 Breastfeeding</option>
                        <option value="both">Pregnant & Breastfeeding</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Cotrimoxazole (CPT) & Viral Load Monitoring */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Cotrimoxazole (CPT) Quantity
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={cotrimoxazoleQty}
                      onChange={(e) => setCotrimoxazoleQty(e.target.value)}
                      placeholder="0 tablets"
                      className="w-full px-3 py-1 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Months After Last VL
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={monthsAfterLastVl}
                      onChange={(e) => setMonthsAfterLastVl(e.target.value)}
                      placeholder="e.g. 6"
                      className="w-full px-3 py-1 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Clinical Outcome Status
                    </label>
                    <select
                      value={outcome}
                      onChange={(e) => setOutcome(e.target.value as any)}
                      className="w-full px-2.5 py-1 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded"
                    >
                      <option value="active">Active (On Treatment)</option>
                      <option value="defaulter">⚠️ Defaulter</option>
                      <option value="transfer_out">🔄 Transfer Out</option>
                      <option value="stop">🛑 Stopped Treatment</option>
                      <option value="died">🕊️ Died</option>
                    </select>
                  </div>
                </div>

                {/* Viral Load Taken & Result */}
                <div className="p-2.5 bg-slate-50 dark:bg-slate-900/40 rounded-lg border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="inline-flex items-center gap-2 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={vlDone}
                      onChange={(e) => setVlDone(e.target.checked)}
                      className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                    />
                    <span className="font-bold text-slate-800 dark:text-slate-200">Viral Load Sample Taken Today</span>
                  </label>

                  {vlDone && (
                    <input
                      type="text"
                      placeholder="Enter VL result if available (e.g. <20 copies/ml or Target Not Detected)..."
                      value={vlResult}
                      onChange={(e) => setVlResult(e.target.value)}
                      className="w-full px-2.5 py-1 text-xs bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 rounded"
                    />
                  )}
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Clinical Notes / Instructions
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional refill notes, counseling remarks, treatment supporter info..."
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#8D4BD5] hover:bg-purple-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-xs active:scale-98 transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save ART Visit & Billing</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
