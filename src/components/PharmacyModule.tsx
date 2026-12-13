import React, { useState, useMemo } from 'react';
import { Prescription, Patient, InventoryItem, PrescriptionItem, ClinicSettings } from '../types';
import PharmacyDispensePrintModal from './PharmacyDispensePrintModal';
import { 
  Pill, 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  Package, 
  TrendingUp, 
  ChevronRight, 
  ChevronDown,
  ChevronUp,
  Layers,
  PlusCircle, 
  RefreshCw,
  ShoppingBag,
  Search,
  Filter,
  HeartHandshake,
  Sparkles,
  Stethoscope,
  Info,
  Printer,
  Tag
} from 'lucide-react';

interface PharmacyModuleProps {
  prescriptions: Prescription[];
  patients: Patient[];
  inventory: InventoryItem[];
  clinicSettings?: ClinicSettings;
  onDispensePrescription: (prescriptionId: string, drugId?: string) => void;
  onRequestTransfer: (itemId: string, qty: number) => void;
  currency?: string;
}

export default function PharmacyModule({
  prescriptions,
  patients,
  inventory,
  clinicSettings,
  onDispensePrescription,
  onRequestTransfer,
  currency = 'MWK'
}: PharmacyModuleProps) {
  const [activeTab, setActiveTab] = useState<'pending' | 'dispensed' | 'dispensary_stock'>('pending');
  const [selectedRxId, setSelectedRxId] = useState<string | null>(null);
  const [printRx, setPrintRx] = useState<Prescription | null>(null);
  const [deptFilter, setDeptFilter] = useState<'all' | 'opd' | 'art' | 'fp'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Transfer request state
  const [transferItemId, setTransferItemId] = useState('');
  const [transferQty, setTransferQty] = useState('100');
  const [transferMsg, setTransferMsg] = useState('');

  // Helper to get department from prescription
  const getPrescriptionDept = (rx: Prescription): 'art' | 'fp' | 'opd' => {
    if (rx.department) return rx.department;
    if (rx.id.includes('ART') || rx.prescribedBy?.toLowerCase().includes('art') || rx.regimenCode) return 'art';
    if (rx.id.includes('FP') || rx.prescribedBy?.toLowerCase().includes('family') || rx.fpMethod) return 'fp';
    return 'opd';
  };

  // Filtered pending prescriptions
  const filteredPendingPrescriptions = useMemo(() => {
    return prescriptions
      .filter(p => p.status === 'pending')
      .filter(p => {
        const dept = getPrescriptionDept(p);
        if (deptFilter !== 'all' && dept !== deptFilter) return false;
        
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const patient = patients.find(pat => pat.id === p.patientId);
          const patName = (p.patientName || patient?.name || '').toLowerCase();
          const patId = p.patientId.toLowerCase();
          const rxId = p.id.toLowerCase();
          const prescribedBy = (p.prescribedBy || '').toLowerCase();
          const medsMatch = p.medications.some(m => m.drugName.toLowerCase().includes(q));
          const methodOrRegimen = ((p.regimenCode || '') + (p.fpMethod || '')).toLowerCase();

          return patName.includes(q) || patId.includes(q) || rxId.includes(q) || prescribedBy.includes(q) || medsMatch || methodOrRegimen.includes(q);
        }
        return true;
      });
  }, [prescriptions, patients, deptFilter, searchQuery]);

  // Group pending prescriptions by patient to eliminate duplicates & avoid double-dispensation
  const groupedPendingPrescriptions = useMemo(() => {
    interface PendingGroup {
      patientId: string;
      patientName: string;
      patient?: Patient;
      prescriptions: Prescription[];
      allMedications: PrescriptionItem[];
      departments: Set<'art' | 'fp' | 'opd'>;
      totalItems: number;
      dispensedCount: number;
    }

    const map = new Map<string, PendingGroup>();
    for (const rx of filteredPendingPrescriptions) {
      const patient = patients.find(p => p.id === rx.patientId);
      const patName = rx.patientName || patient?.name || rx.patientId;
      const key = rx.patientId || rx.id;
      if (!map.has(key)) {
        map.set(key, {
          patientId: rx.patientId,
          patientName: patName,
          patient,
          prescriptions: [],
          allMedications: [],
          departments: new Set(),
          totalItems: 0,
          dispensedCount: 0
        });
      }
      const grp = map.get(key)!;
      grp.prescriptions.push(rx);
      grp.allMedications.push(...rx.medications);
      grp.departments.add(getPrescriptionDept(rx));
      grp.totalItems += rx.medications.length;
      grp.dispensedCount += rx.medications.filter(m => (m.qtyDispensed || 0) >= m.qtyPrescribed).length;
    }
    return Array.from(map.values());
  }, [filteredPendingPrescriptions, patients]);

  const [expandedPatientIds, setExpandedPatientIds] = useState<Record<string, boolean>>({});

  const togglePatientExpand = (patientId: string) => {
    setExpandedPatientIds(prev => ({
      ...prev,
      [patientId]: !prev[patientId]
    }));
  };

  // Filtered dispensed prescriptions
  const filteredDispensedPrescriptions = useMemo(() => {
    return prescriptions
      .filter(p => p.status === 'dispensed')
      .filter(p => {
        const dept = getPrescriptionDept(p);
        if (deptFilter !== 'all' && dept !== deptFilter) return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const patient = patients.find(pat => pat.id === p.patientId);
          const patName = (p.patientName || patient?.name || '').toLowerCase();
          const patId = p.patientId.toLowerCase();
          const rxId = p.id.toLowerCase();
          const medsMatch = p.medications.some(m => m.drugName.toLowerCase().includes(q));
          return patName.includes(q) || patId.includes(q) || rxId.includes(q) || medsMatch;
        }
        return true;
      });
  }, [prescriptions, patients, deptFilter, searchQuery]);

  const allPendingCount = prescriptions.filter(p => p.status === 'pending').length;
  const allDispensedCount = prescriptions.filter(p => p.status === 'dispensed').length;

  const handleSelectRx = (rx: Prescription) => {
    setSelectedRxId(rx.id);
  };

  const handleDispenseAllForPatient = (rxs: Prescription[]) => {
    for (const rx of rxs) {
      const unDispensedMeds = rx.medications.filter(m => (m.qtyDispensed || 0) < m.qtyPrescribed);
      for (const item of unDispensedMeds) {
        const invItem = inventory.find(i => i.id === item.drugId);
        const neededQty = item.qtyPrescribed - (item.qtyDispensed || 0);
        if (!invItem || invItem.dispensaryStock < neededQty) {
          alert(`Cannot dispense! ${item.drugName} (Rx: ${rx.id}) has insufficient stock in Dispensary (Available: ${invItem?.dispensaryStock || 0}, Required: ${neededQty}). Please request a Bulk Room transfer first.`);
          return;
        }
      }
    }

    for (const rx of rxs) {
      onDispensePrescription(rx.id);
    }
  };

  const handleDispenseSingleItem = (prescriptionId: string, drugId: string) => {
    const rx = prescriptions.find(p => p.id === prescriptionId);
    if (!rx) return;

    const med = rx.medications.find(m => m.drugId === drugId);
    if (!med) return;

    const neededQty = med.qtyPrescribed - (med.qtyDispensed || 0);
    const invItem = inventory.find(i => i.id === drugId);

    if (!invItem || invItem.dispensaryStock < neededQty) {
      alert(`Cannot dispense ${med.drugName}! Insufficient stock in Dispensary (Available: ${invItem?.dispensaryStock || 0}, Required: ${neededQty}). Please request a Bulk Room transfer first.`);
      return;
    }

    onDispensePrescription(prescriptionId, drugId);
  };

  const handleDispenseAll = (prescriptionId: string) => {
    const rx = prescriptions.find(p => p.id === prescriptionId);
    if (!rx) return;

    const unDispensedMeds = rx.medications.filter(m => (m.qtyDispensed || 0) < m.qtyPrescribed);
    for (const item of unDispensedMeds) {
      const invItem = inventory.find(i => i.id === item.drugId);
      const neededQty = item.qtyPrescribed - (item.qtyDispensed || 0);
      if (!invItem || invItem.dispensaryStock < neededQty) {
        alert(`Cannot dispense! ${item.drugName} has insufficient stock in Dispensary (Available: ${invItem?.dispensaryStock || 0}, Required: ${neededQty}). Please request a Bulk Room transfer first.`);
        return;
      }
    }

    onDispensePrescription(prescriptionId);
  };

  const handleRequestTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferItemId) return;

    const item = inventory.find(i => i.id === transferItemId);
    if (!item) return;

    const qty = parseInt(transferQty) || 0;
    if (qty <= 0) return;

    if (item.bulkStock < qty) {
      setTransferMsg(`Requested ${qty} but Bulk Room only has ${item.bulkStock} left!`);
      setTimeout(() => setTransferMsg(''), 4000);
      return;
    }

    onRequestTransfer(transferItemId, qty);
    setTransferItemId('');
    setTransferQty('100');
    setTransferMsg('Stock transfer request submitted to Admin successfully!');
    setTimeout(() => setTransferMsg(''), 4000);
  };

  const currentRx = prescriptions.find(r => r.id === selectedRxId);
  const currentPatient = currentRx ? patients.find(p => p.id === currentRx.patientId) : null;
  const currentRxDept = currentRx ? getPrescriptionDept(currentRx) : 'opd';

  return (
    <div className="space-y-6">
      {/* Pharmacy Navigation Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-700">
        <button
          onClick={() => { setActiveTab('pending'); setSelectedRxId(null); }}
          className={`flex items-center gap-2 py-3 px-5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'pending'
              ? 'border-primary text-primary'
              : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Clock className="w-4 h-4" />
          Pending Prescriptions
        </button>
        <button
          onClick={() => { setActiveTab('dispensary_stock'); setSelectedRxId(null); }}
          className={`flex items-center gap-2 py-3 px-5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'dispensary_stock'
              ? 'border-primary text-primary'
              : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Package className="w-4 h-4" />
          Dispensary Room Stock
        </button>
        <button
          onClick={() => { setActiveTab('dispensed'); setSelectedRxId(null); }}
          className={`flex items-center gap-2 py-3 px-5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'dispensed'
              ? 'border-primary text-primary'
              : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <CheckCircle className="w-4 h-4" />
          Dispensed History
        </button>
      </div>

      {/* Filter and Search Bar */}
      {(activeTab === 'pending' || activeTab === 'dispensed') && (
        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono mr-1">Clinic:</span>
            <button
              onClick={() => setDeptFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                deptFilter === 'all'
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
              }`}
            >
              All Clinics
            </button>
            <button
              onClick={() => setDeptFilter('art')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                deptFilter === 'art'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/60 border border-purple-200 dark:border-purple-800/60'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5" />
              ART Clinic
            </button>
            <button
              onClick={() => setDeptFilter('fp')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                deptFilter === 'fp'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800/60'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Family Planning
            </button>
            <button
              onClick={() => setDeptFilter('opd')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                deptFilter === 'opd'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-200 dark:border-sky-800/60'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              General OPD
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              placeholder="Search patient, ID, medicine, regimen..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main interactive area */}
        <div className="lg:col-span-2 space-y-4">
          
          {activeTab === 'pending' && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
              <div className="p-4 bg-amber-50/50 dark:bg-amber-950/30 border-b border-amber-100/50 dark:border-slate-700 flex items-center justify-between">
                <span className="text-amber-800 dark:text-amber-200 font-semibold text-sm flex items-center gap-2">
                  <Pill className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                  Prescriptions Waiting Dispensation
                </span>
                <span className="text-xs font-mono bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-amber-100 dark:border-amber-800 text-amber-600 dark:text-amber-400 font-medium">
                  {filteredPendingPrescriptions.length} Pending
                </span>
              </div>

              {filteredPendingPrescriptions.length === 0 ? (
                <div className="p-12 text-center text-gray-400 dark:text-slate-500">
                  <ShoppingBag className="w-12 h-12 mx-auto stroke-1 mb-3 text-gray-300 dark:text-slate-600" />
                  <p className="text-sm">
                    {searchQuery || deptFilter !== 'all' 
                      ? 'No pending prescriptions match your filter criteria.' 
                      : 'All prescriptions are cleared! No pending dispensations.'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-slate-700">
                  {groupedPendingPrescriptions.map((group) => {
                    const isExpanded = !!expandedPatientIds[group.patientId];
                    const hasMultiple = group.prescriptions.length > 1;
                    const anySelected = group.prescriptions.some(rx => rx.id === selectedRxId);

                    return (
                      <div
                        key={group.patientId}
                        className={`transition-all ${
                          anySelected ? 'bg-amber-50/20 dark:bg-amber-950/15' : 'hover:bg-slate-50/60 dark:hover:bg-slate-700/50'
                        }`}
                      >
                        {/* Patient Summary Header Card */}
                        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-semibold text-sm text-gray-900 dark:text-slate-100">{group.patientName}</h4>
                              <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded font-mono font-bold">
                                {group.patientId}
                              </span>

                              {hasMultiple ? (
                                <span className="text-[10px] bg-amber-100 dark:bg-amber-900/70 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 px-2 py-0.5 rounded font-bold flex items-center gap-1">
                                  <Layers className="w-3 h-3 text-amber-600 dark:text-amber-300" />
                                  {group.prescriptions.length} Prescriptions Pending
                                </span>
                              ) : (
                                <span className="text-[10px] bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 px-2 py-0.2 rounded font-mono font-bold">
                                  {group.prescriptions[0].id}
                                </span>
                              )}

                              {/* Department Badges */}
                              {group.departments.has('art') && (
                                <span className="text-[10px] bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800 px-2 py-0.2 rounded font-mono font-bold flex items-center gap-1">
                                  <HeartHandshake className="w-3 h-3" />
                                  ART CLINIC
                                </span>
                              )}
                              {group.departments.has('fp') && (
                                <span className="text-[10px] bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800 px-2 py-0.2 rounded font-mono font-bold flex items-center gap-1">
                                  <Sparkles className="w-3 h-3" />
                                  FAMILY PLANNING
                                </span>
                              )}
                              {group.departments.has('opd') && (
                                <span className="text-[10px] bg-sky-100 dark:bg-sky-950/80 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800 px-2 py-0.2 rounded font-mono font-bold flex items-center gap-1">
                                  <Stethoscope className="w-3 h-3" />
                                  OPD CLINIC
                                </span>
                              )}
                            </div>

                            <p className="text-xs font-mono text-slate-600 dark:text-slate-300">
                              Patient ID: <span className="font-semibold text-slate-800 dark:text-slate-100">{group.patientId}</span> • {hasMultiple ? `${group.prescriptions.length} distinct orders` : `Prescribed by ${group.prescriptions[0].prescribedBy}`}
                            </p>

                            {!hasMultiple && (group.prescriptions[0].regimenCode || group.prescriptions[0].fpMethod || group.prescriptions[0].instructions) && (
                              <p className="text-[11px] text-slate-600 dark:text-slate-300 italic">
                                {group.prescriptions[0].fpMethod && <span className="font-semibold text-rose-600 dark:text-rose-400 mr-2">Method: {group.prescriptions[0].fpMethod}</span>}
                                {group.prescriptions[0].regimenCode && <span className="font-semibold text-purple-600 dark:text-purple-400 mr-2">Regimen: {group.prescriptions[0].regimenCode}</span>}
                                {group.prescriptions[0].instructions && <span>Instructions: {group.prescriptions[0].instructions}</span>}
                              </p>
                            )}

                            <div className="flex items-center gap-2 pt-0.5">
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                                {group.totalItems} total item{group.totalItems === 1 ? '' : 's'}: {Array.from(new Set(group.allMedications.map(m => m.drugName))).join(', ')}
                              </span>
                              {group.dispensedCount > 0 && (
                                <span className="text-[9px] bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-mono font-bold px-1.5 py-0.2 rounded">
                                  {group.dispensedCount}/{group.totalItems} Dispensed
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {hasMultiple && (
                              <button
                                type="button"
                                onClick={() => togglePatientExpand(group.patientId)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60 border border-slate-200 dark:border-slate-700 flex items-center gap-1 transition-all cursor-pointer"
                              >
                                {isExpanded ? (
                                  <>
                                    <span>Hide Orders</span>
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  </>
                                ) : (
                                  <>
                                    <span>Expand Orders ({group.prescriptions.length})</span>
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  </>
                                )}
                              </button>
                            )}

                            {hasMultiple ? (
                              <button
                                type="button"
                                onClick={() => {
                                  handleSelectRx(group.prescriptions[0]);
                                  handleDispenseAllForPatient(group.prescriptions);
                                }}
                                className="flex items-center justify-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer bg-amber-500 hover:bg-amber-600 text-white shadow-xs"
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                Process All / View RX
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSelectRx(group.prescriptions[0])}
                                className={`flex items-center justify-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                  selectedRxId === group.prescriptions[0].id
                                    ? 'bg-amber-500 text-white shadow-xs'
                                    : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/80 border border-amber-200/60 dark:border-amber-800/60'
                                }`}
                              >
                                View RX & Dispense
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Accordion List for multiple orders */}
                        {hasMultiple && isExpanded && (
                          <div className="bg-slate-50/70 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-700 divide-y divide-slate-200/60 dark:divide-slate-800 px-4 py-2 space-y-2">
                            {group.prescriptions.map((rx) => {
                              const isSelected = selectedRxId === rx.id;
                              const dept = getPrescriptionDept(rx);
                              const rxTotal = rx.medications.length;
                              const rxDispensed = rx.medications.filter(m => (m.qtyDispensed || 0) >= m.qtyPrescribed).length;

                              return (
                                <div key={rx.id} className="pt-2 pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-[10px] bg-white dark:bg-slate-800 font-mono font-bold text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800">
                                        Rx #{rx.id}
                                      </span>
                                      <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                                        Prescribed by: {rx.prescribedBy}
                                      </span>
                                      {dept === 'art' && (
                                        <span className="text-[9px] bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 px-1.5 py-0.2 rounded font-mono font-bold">ART</span>
                                      )}
                                      {dept === 'fp' && (
                                        <span className="text-[9px] bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 px-1.5 py-0.2 rounded font-mono font-bold">FP</span>
                                      )}
                                      {dept === 'opd' && (
                                        <span className="text-[9px] bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300 px-1.5 py-0.2 rounded font-mono font-bold">OPD</span>
                                      )}
                                    </div>
                                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                                      Items: {rx.medications.map(m => `${m.drugName} (x${m.qtyPrescribed})`).join(', ')}
                                    </p>
                                    {rx.instructions && (
                                      <p className="text-[10px] text-slate-600 dark:text-slate-400 italic">
                                        Note: {rx.instructions}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                      {rxDispensed}/{rxTotal} Dispensed
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleSelectRx(rx)}
                                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        isSelected
                                          ? 'bg-amber-500 text-white'
                                          : 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 border border-slate-200 dark:border-slate-700 hover:bg-amber-50'
                                      }`}
                                    >
                                      Select RX
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'dispensary_stock' && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
              <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="text-slate-800 dark:text-slate-100 font-semibold text-sm flex items-center gap-2">
                  <Package className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                  Active Dispensary Stock Status
                </span>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Sale-Ready Location
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900/50 text-[10px] uppercase font-mono font-bold text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Code</th>
                      <th className="px-4 py-3">Item Name</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3 text-center">Dispensary Stock</th>
                      <th className="px-4 py-3 text-center">Bulk Room Stock</th>
                      <th className="px-4 py-3 text-right">Price per Unit</th>
                      <th className="px-4 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-slate-700 dark:text-slate-300">
                    {inventory.map((item) => {
                      const isLow = item.dispensaryStock <= item.minThreshold;
                      const isOut = item.dispensaryStock === 0;
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-700/40">
                          <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400 font-semibold">{item.code}</td>
                          <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{item.name}</td>
                          <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{item.category}</td>
                          <td className="px-4 py-3 text-center font-bold font-mono">
                            <span className={isOut ? 'text-rose-600 dark:text-rose-400' : isLow ? 'text-amber-500 dark:text-amber-400' : 'text-slate-800 dark:text-slate-200'}>
                              {item.dispensaryStock} {item.unit}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center font-mono text-slate-500 dark:text-slate-400">
                            {item.bulkStock} {item.unit}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold">{currency} {item.unitPrice}</td>
                          <td className="px-4 py-3 text-right">
                            {isOut ? (
                              <span className="px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 font-bold text-[9px]">OUT OF STOCK</span>
                            ) : isLow ? (
                              <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 font-bold text-[9px]">LOW STOCK</span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[9px]">HEALTHY</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'dispensed' && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
              <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="text-slate-800 dark:text-slate-100 font-semibold text-sm flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                  Prescriptions Dispensed & Discharged
                </span>
                <span className="text-xs font-mono text-slate-400 dark:text-slate-500">
                  {filteredDispensedPrescriptions.length} Records
                </span>
              </div>

              {filteredDispensedPrescriptions.length === 0 ? (
                <div className="p-12 text-center text-gray-400 dark:text-slate-500">
                  <Pill className="w-12 h-12 mx-auto stroke-1 mb-3 text-gray-300 dark:text-slate-600 animate-pulse" />
                  <p className="text-sm">No dispensed prescriptions matching your filter.</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-slate-700">
                  {filteredDispensedPrescriptions.map((rx) => {
                    const patient = patients.find(p => p.id === rx.patientId);
                    const dept = getPrescriptionDept(rx);
                    return (
                      <div key={rx.id} className="p-4 space-y-2 hover:bg-slate-50/30 dark:hover:bg-slate-700/30">
                        <div className="flex justify-between items-center text-xs">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold text-gray-900 dark:text-slate-100">{patient?.name || rx.patientName || rx.patientId}</h4>
                              <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 px-2 py-0.2 rounded font-mono font-bold">
                                DISPENSED
                              </span>
                              {dept === 'art' && (
                                <span className="text-[9px] bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 px-2 py-0.2 rounded font-mono font-bold">
                                  ART CLINIC
                                </span>
                              )}
                              {dept === 'fp' && (
                                <span className="text-[9px] bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 px-2 py-0.2 rounded font-mono font-bold">
                                  FAMILY PLANNING
                                </span>
                              )}
                              {dept === 'opd' && (
                                <span className="text-[9px] bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 px-2 py-0.2 rounded font-mono font-bold">
                                  OPD
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] font-mono text-gray-400 dark:text-slate-500 mt-0.5">
                              Rx: {rx.id} • Dispensed: {rx.dispensedAt?.slice(0, 16).replace('T', ' ')} • Dispensed By: {rx.dispensedBy || 'Pharmacist'}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-gray-800 dark:text-slate-200">{currency} {rx.price}</span>
                            <button
                              type="button"
                              onClick={() => setPrintRx(rx)}
                              className="px-2.5 py-1 bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3 h-3" />
                              <span>Print Slip / Labels</span>
                            </button>
                          </div>
                        </div>
                        <ul className="text-xs font-mono text-gray-500 dark:text-slate-400 pl-4 list-disc space-y-0.5">
                          {rx.medications.map((m, i) => (
                            <li key={i}>
                              <strong className="text-slate-700 dark:text-slate-200">{m.drugName}</strong> ({m.qtyPrescribed} {inventory.find(inv => inv.id === m.drugId)?.unit || 'units'}) - {m.dosage} • {m.frequency}
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Right side helper cards: Prescription detailed view & Stock replenishment requests */}
        <div className="space-y-4">
          
          {/* Detailed prescription view (only relevant for 'pending' tab) */}
          {activeTab === 'pending' && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs p-4">
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-4 flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-2">
                <Pill className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                Dispensation Counter
              </h3>

              {selectedRxId && currentRx ? (
                <div className="space-y-4">
                  {/* Summary Patient */}
                  <div className="p-3 bg-amber-50/50 dark:bg-amber-950/30 rounded-xl border border-amber-100/50 dark:border-amber-900/50 space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-[9px] font-bold text-amber-800 dark:text-amber-300 uppercase font-mono">Prescription For</p>
                      {currentRxDept === 'art' && (
                        <span className="text-[9px] bg-purple-200 dark:bg-purple-900 text-purple-800 dark:text-purple-200 px-2 py-0.5 rounded font-bold">
                          ART CLINIC
                        </span>
                      )}
                      {currentRxDept === 'fp' && (
                        <span className="text-[9px] bg-rose-200 dark:bg-rose-900 text-rose-800 dark:text-rose-200 px-2 py-0.5 rounded font-bold">
                          FAMILY PLANNING
                        </span>
                      )}
                      {currentRxDept === 'opd' && (
                        <span className="text-[9px] bg-sky-200 dark:bg-sky-900 text-sky-800 dark:text-sky-200 px-2 py-0.5 rounded font-bold">
                          OPD CLINIC
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-sm text-amber-900 dark:text-amber-100">{currentPatient?.name || currentRx.patientName || currentRx.patientId}</h4>
                    <p className="text-xs text-amber-700 dark:text-amber-300 font-mono">ID: {currentPatient?.id || currentRx.patientId} • Phone: {currentPatient?.phone || 'N/A'}</p>
                    {currentRx.instructions && (
                      <p className="text-[11px] text-amber-800 dark:text-amber-300 pt-1 border-t border-amber-200/50 dark:border-amber-800/50">
                        <strong>Instructions:</strong> {currentRx.instructions}
                      </p>
                    )}
                  </div>

                  {/* Medications detail checking & Individual dispensing */}
                  <div className="space-y-3">
                    <p className="text-[10px] uppercase font-bold text-gray-400 dark:text-slate-400 tracking-wider font-mono">Prescribed Items & Stock Status</p>
                    
                    {currentRx.medications.map((med, idx) => {
                      const invItem = inventory.find(i => i.id === med.drugId);
                      const isDispensed = (med.qtyDispensed || 0) >= med.qtyPrescribed;
                      const unDispensedQty = med.qtyPrescribed - (med.qtyDispensed || 0);
                      const currentDispensaryStock = invItem ? invItem.dispensaryStock : 0;
                      const hasStock = currentDispensaryStock >= unDispensedQty;

                      return (
                        <div 
                          key={`rx-med-${med.drugId}-${idx}`} 
                          className={`p-3 rounded-xl border text-xs space-y-2 transition-all ${
                            isDispensed 
                              ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-800/80' 
                              : 'bg-slate-50/50 dark:bg-slate-900/50 border-gray-200/80 dark:border-slate-700/80'
                          }`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <h5 className="font-bold text-gray-900 dark:text-slate-100">{med.drugName}</h5>
                              <p className="text-[11px] text-gray-500 dark:text-slate-400 font-mono mt-0.5">
                                {med.dosage} • {med.frequency} ({med.duration})
                              </p>
                            </div>
                            <span className="font-mono text-xs font-bold text-gray-800 dark:text-slate-200 shrink-0">
                              Req: {med.qtyPrescribed}
                            </span>
                          </div>

                          <div className="pt-2 border-t border-gray-100 dark:border-slate-700 flex items-center justify-between gap-2">
                            <div className="text-[11px] font-mono text-gray-500 dark:text-slate-400">
                              Disp. Stock: <strong className={isDispensed ? 'text-gray-600 dark:text-slate-400 font-semibold' : hasStock ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-rose-600 dark:text-rose-400 font-bold animate-pulse'}>
                                {currentDispensaryStock} {invItem?.unit || 'units'}
                              </strong>
                            </div>

                            {isDispensed ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-lg font-mono">
                                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                Dispensed
                              </span>
                            ) : (
                              <button
                                onClick={() => handleDispenseSingleItem(currentRx.id, med.drugId)}
                                disabled={!hasStock}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                  hasStock
                                    ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-xs'
                                    : 'bg-gray-100 dark:bg-slate-700 text-gray-400 dark:text-slate-400 cursor-not-allowed border border-gray-200 dark:border-slate-600'
                                }`}
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                Dispense Item
                              </button>
                            )}
                          </div>

                          {!isDispensed && !hasStock && (
                            <div className="p-2 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 rounded-lg text-[10px] font-medium flex items-center justify-between gap-1 mt-1 border border-rose-100 dark:border-rose-800">
                              <span className="flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                                Insufficient stock! Need {unDispensedQty}, available {currentDispensaryStock}.
                              </span>
                              {invItem && invItem.bulkStock > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTransferItemId(invItem.id);
                                    setTransferQty(String(Math.max(unDispensedQty, 50)));
                                  }}
                                  className="underline font-bold text-rose-700 dark:text-rose-300 hover:text-rose-900 cursor-pointer ml-1"
                                >
                                  Request Bulk
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Dispense All Remaining Button */}
                  {currentRx.medications.some(m => (m.qtyDispensed || 0) < m.qtyPrescribed) && (
                    <button
                      onClick={() => handleDispenseAll(currentRx.id)}
                      className="w-full py-2.5 bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-900 rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
                    >
                      <CheckCircle className="w-4 h-4 text-amber-400 dark:text-amber-600" />
                      Dispense All Remaining Items
                    </button>
                  )}

                  {currentRx.medications.every(m => (m.qtyDispensed || 0) >= m.qtyPrescribed) && (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-center font-medium font-mono">
                      ✓ All prescription items have been dispensed!
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 px-4 space-y-3">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-xs">
                    <Pill className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200 font-headline">
                      Dispensation Counter Ready
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                      Select any patient prescription from the queue on the left to review item dosages, verify stock availability, and dispatch medications.
                    </p>
                  </div>
                  <div className="pt-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-3 py-1 rounded-full border border-amber-200/80 dark:border-amber-800/60">
                      ⚡ Select an order to dispense
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Dispensary Replenishment Panel */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs p-4">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-4 flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-2">
              <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Replenish Dispensary Stock
            </h3>

            {transferMsg && (
              <div className="p-2.5 mb-3 rounded text-[11px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-100 dark:border-emerald-800 font-medium">
                {transferMsg}
              </div>
            )}

            <form onSubmit={handleRequestTransferSubmit} className="space-y-3">
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-sans leading-relaxed">
                Need more stock in the active Dispensary counter? Trigger a stock transfer request from the Bulk Room repository.
              </p>

              <div>
                <label className="block text-[10px] font-mono font-bold text-slate-400 dark:text-slate-400 uppercase mb-1">Select Inventory Item</label>
                <select
                  required
                  value={transferItemId}
                  onChange={(e) => setTransferItemId(e.target.value)}
                  className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-purple-500"
                >
                  <option value="">-- Choose item --</option>
                  {inventory.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name} (Bulk Room Stock: {item.bulkStock} {item.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono font-bold text-slate-400 dark:text-slate-400 uppercase mb-1">Transfer Qty</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 100"
                  value={transferQty}
                  onChange={(e) => setTransferQty(e.target.value)}
                  className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Submit Transfer Request
              </button>
            </form>
          </div>

        </div>

      </div>

      {/* Pharmacy Dispensation & Label Print Modal */}
      <PharmacyDispensePrintModal
        isOpen={printRx !== null}
        onClose={() => setPrintRx(null)}
        prescription={printRx}
        patient={printRx ? patients.find(p => p.id === printRx.patientId) || null : null}
        clinicSettings={clinicSettings}
        currency={currency}
      />
    </div>
  );
}
