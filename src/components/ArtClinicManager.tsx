import React, { useState, useMemo } from 'react';
import { 
  ArtClient, 
  ArtVisit, 
  Patient,
  ClinicSettings,
  InventoryItem
} from '../types';
import { 
  Pill, 
  UserPlus, 
  Search, 
  Filter, 
  AlertTriangle, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Activity, 
  Scale, 
  CreditCard, 
  FileText, 
  Phone, 
  User, 
  PlusCircle, 
  ChevronRight, 
  RotateCcw, 
  Check, 
  XCircle, 
  ShieldCheck, 
  Printer, 
  HelpCircle,
  Stethoscope,
  TrendingUp,
  AlertCircle
} from 'lucide-react';
import ArtRegisterModal from './ArtRegisterModal';
import ArtClientEnrollmentPage from './ArtClientEnrollmentPage';
import ArtRevisitModal from './ArtRevisitModal';
import ArtClientPrintModal from './ArtClientPrintModal';
import { getAppointmentUrgency } from '../utils/artUtils';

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

type TabType = 'clients' | 'missed_appointments' | 'visits_billing';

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
  const [activeTab, setActiveTab] = useState<TabType>('clients');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  
  // Modals
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isLogVisitOpen, setIsLogVisitOpen] = useState(false);
  const [selectedClientForVisit, setSelectedClientForVisit] = useState<ArtClient | null>(null);
  const [selectedClientHistory, setSelectedClientHistory] = useState<ArtClient | null>(null);
  const [artPrintClient, setArtPrintClient] = useState<ArtClient | null>(null);

  // Today's date string (YYYY-MM-DD)
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Compute Missed Appointments & Urgency for all clients
  const clientUrgencyMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getAppointmentUrgency>>();
    artClients.forEach(c => {
      if (c.nextAppointmentDate === 'Pending Refill' || !c.latestTabletsSupplied) {
        map.set(c.id, {
          status: 'scheduled',
          label: 'Pending Initial Refill',
          badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
          daysDiff: 0,
          isMissed: false
        });
      } else {
        map.set(c.id, getAppointmentUrgency(c.nextAppointmentDate));
      }
    });
    return map;
  }, [artClients]);

  // Clients with missed appointments
  const missedClients = useMemo(() => {
    return artClients.filter(c => {
      const urgency = clientUrgencyMap.get(c.id);
      return urgency?.isMissed || c.status === 'defaulter';
    });
  }, [artClients, clientUrgencyMap]);

  // Clients due today or soon (next 7 days)
  const dueSoonClients = useMemo(() => {
    return artClients.filter(c => {
      const urgency = clientUrgencyMap.get(c.id);
      return urgency?.status === 'today' || urgency?.status === 'due_soon';
    });
  }, [artClients, clientUrgencyMap]);

  // Total Billing collected
  const totalBilling = useMemo(() => {
    return artVisits.reduce((acc, v) => acc + (v.billingAmount || v.feeCharged || 0), 0);
  }, [artVisits]);

  // Filtered clients list
  const filteredClients = useMemo(() => {
    return artClients.filter(client => {
      const urgency = clientUrgencyMap.get(client.id);
      const matchesSearch = 
        client.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.artNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.phone.includes(searchQuery) ||
        client.currentRegimen.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (statusFilter === 'missed') {
        return urgency?.isMissed || client.status === 'defaulter';
      }
      if (statusFilter === 'due_soon') {
        return urgency?.status === 'today' || urgency?.status === 'due_soon';
      }
      if (statusFilter === 'active') {
        return client.status === 'active';
      }
      return true;
    });
  }, [artClients, searchQuery, statusFilter, clientUrgencyMap]);

  // Filtered visits list
  const filteredVisits = useMemo(() => {
    return artVisits.filter(v => {
      return (
        v.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.regimenDispensed.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (v.paymentStatus && v.paymentStatus.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }).sort((a, b) => new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime());
  }, [artVisits, searchQuery]);

  const handleOpenLogVisitForClient = (client: ArtClient) => {
    setSelectedClientForVisit(client);
    setIsLogVisitOpen(true);
  };

  const handleOpenGeneralLogVisit = () => {
    if (artClients.length > 0) {
      setSelectedClientForVisit(artClients[0]);
    } else {
      setSelectedClientForVisit(null);
    }
    setIsLogVisitOpen(true);
  };

  // Full-page registration view
  if (viewMode === 'register') {
    return (
      <ArtClientEnrollmentPage
        patients={patients}
        artClients={artClients}
        inventory={inventory}
        onSave={(newClient) => {
          onAddArtClient(newClient);
          setViewMode('cohort');
        }}
        onCancel={() => setViewMode('cohort')}
      />
    );
  }

  return (
    <div className="space-y-5">
      
      {/* Top Banner / Actions Bar */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#8D4BD5] text-white flex items-center justify-center shadow-xs">
            <Pill className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>ART Clinic Visit & Billing Logger</span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/80 text-[#8D4BD5] dark:text-purple-300 font-bold">
                Live Module
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Streamlined visit recording, automated pill buffer appointment scheduling, missed appointment tracking, and billing.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <button
            onClick={() => setViewMode('register')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 cursor-pointer transition-all"
          >
            <UserPlus className="w-4 h-4 text-slate-500 dark:text-slate-300" />
            <span>Register Client</span>
          </button>

          <button
            onClick={handleOpenGeneralLogVisit}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#8D4BD5] hover:bg-purple-700 text-white shadow-xs cursor-pointer active:scale-98 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Log Visit & Billing</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Total Clients */}
        <div 
          onClick={() => { setActiveTab('clients'); setStatusFilter('all'); }}
          className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 shadow-xs cursor-pointer hover:border-purple-300 dark:hover:border-purple-700 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Cohort</span>
            <User className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {artClients.length}
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
            Enrolled ART patients
          </p>
        </div>

        {/* Missed Appointments (Flagged) */}
        <div 
          onClick={() => { setActiveTab('missed_appointments'); setStatusFilter('missed'); }}
          className={`rounded-xl border p-3.5 shadow-xs cursor-pointer transition-all ${
            missedClients.length > 0
              ? 'bg-rose-50/70 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 hover:border-rose-400'
              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className={`text-[11px] font-bold uppercase tracking-wider ${
              missedClients.length > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-slate-500 dark:text-slate-400'
            }`}>
              Missed Appointments
            </span>
            <AlertTriangle className={`w-4 h-4 ${
              missedClients.length > 0 ? 'text-rose-600 dark:text-rose-400 animate-bounce' : 'text-slate-400'
            }`} />
          </div>
          <div className={`text-xl font-bold font-mono ${
            missedClients.length > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-slate-900 dark:text-slate-100'
          }`}>
            {missedClients.length}
          </div>
          <p className="text-[10px] text-rose-600/80 dark:text-rose-400/80 mt-0.5 font-medium">
            {missedClients.length > 0 ? '⚠️ Action Required: Tracing' : 'All appointments on track'}
          </p>
        </div>

        {/* Visits Logged */}
        <div 
          onClick={() => setActiveTab('visits_billing')}
          className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 shadow-xs cursor-pointer hover:border-purple-300 dark:hover:border-purple-700 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Visits Logged</span>
            <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {artVisits.length}
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
            Refills & visits completed
          </p>
        </div>

        {/* Total Billing Logged */}
        <div 
          onClick={() => setActiveTab('visits_billing')}
          className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 shadow-xs cursor-pointer hover:border-purple-300 dark:hover:border-purple-700 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Billing</span>
            <CreditCard className="w-4 h-4 text-[#8D4BD5]" />
          </div>
          <div className="text-xl font-bold font-mono text-purple-700 dark:text-purple-300">
            {currency} {totalBilling.toLocaleString()}
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
            Consultation & dispensing revenue
          </p>
        </div>
      </div>

      {/* Overdue Missed Appointments Warning Alert Box */}
      {missedClients.length > 0 && activeTab !== 'missed_appointments' && (
        <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-rose-900 dark:text-rose-200">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <div>
              <span className="font-bold">
                {missedClients.length} Patient{missedClients.length > 1 ? 's have' : ' has'} missed their scheduled appointment!
              </span>
              <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">
                These clients have exceeded their remaining pill buffer count. Immediate phone or community tracing is recommended.
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('missed_appointments')}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer shrink-0 transition-colors"
          >
            View Flagged Patients
          </button>
        </div>
      )}

      {/* Navigation Tabs & Search Toolbar */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <div className="p-3 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Tab Navigation */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              onClick={() => setActiveTab('clients')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'clients'
                  ? 'bg-purple-100 dark:bg-purple-950 text-[#8D4BD5] dark:text-purple-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>All Clients</span>
            </button>

            <button
              onClick={() => setActiveTab('missed_appointments')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'missed_appointments'
                  ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
              <span>Missed Appointments</span>
              {missedClients.length > 0 && (
                <span className="font-mono text-[10px] px-1.5 py-0.2 rounded-full bg-rose-600 text-white font-bold">
                  {missedClients.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('visits_billing')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'visits_billing'
                  ? 'bg-purple-100 dark:bg-purple-950 text-[#8D4BD5] dark:text-purple-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Visits & Billing History</span>
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, ART #, regimen..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-purple-500"
            />
          </div>
        </div>

        {/* TAB 1: ALL CLIENTS */}
        {activeTab === 'clients' && (
          <div className="overflow-x-auto">
            {filteredClients.length === 0 ? (
              <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                <Pill className="w-10 h-10 mx-auto stroke-1 mb-2 text-slate-300 dark:text-slate-600" />
                <p className="text-xs font-medium">No ART clients matching your query.</p>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-3">Patient & ART Number</th>
                    <th className="py-2.5 px-3">Weight</th>
                    <th className="py-2.5 px-3">Pills Remaining</th>
                    <th className="py-2.5 px-3">Missed Doses</th>
                    <th className="py-2.5 px-3">Regimen Supplied</th>
                    <th className="py-2.5 px-3">Next Appointment</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {filteredClients.map(client => {
                    const urgency = clientUrgencyMap.get(client.id);
                    return (
                      <tr 
                        key={client.id}
                        className={`hover:bg-slate-50/70 dark:hover:bg-slate-700/40 transition-colors ${
                          urgency?.isMissed ? 'bg-rose-50/30 dark:bg-rose-950/20' : ''
                        }`}
                      >
                        {/* Patient & ART # */}
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-950 text-[#8D4BD5] font-bold flex items-center justify-center text-xs shrink-0">
                              {client.patientName[0]}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                                <span>{client.patientName}</span>
                                {urgency?.isMissed && (
                                  <span className="text-[9px] px-1 py-0.2 rounded font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                                    MISSED
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                                {client.artNumber} • {client.gender}, {client.age}y • {client.phone}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Weight */}
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                          {client.latestWeightKg ? `${client.latestWeightKg} kg` : '—'}
                        </td>

                        {/* Pills Remaining */}
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                          {client.latestPillsRemaining !== undefined ? (
                            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                              {client.latestPillsRemaining} tabs
                            </span>
                          ) : '—'}
                        </td>

                        {/* Missed Doses */}
                        <td className="py-2.5 px-3 font-mono">
                          {client.latestMissedDoses !== undefined ? (
                            <span className={`px-2 py-0.5 rounded font-bold ${
                              client.latestMissedDoses === 0
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : client.latestMissedDoses <= 2
                                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                            }`}>
                              {client.latestMissedDoses} missed
                            </span>
                          ) : '—'}
                        </td>

                        {/* Regimen Supplied */}
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-slate-800 dark:text-slate-200 block truncate max-w-[180px]" title={client.currentRegimen}>
                            {client.currentRegimen}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {client.latestTabletsSupplied ? `${client.latestTabletsSupplied} tabs supplied` : 'Pending initial refill'}
                          </span>
                        </td>

                        {/* Next Appointment & Urgency Badge */}
                        <td className="py-2.5 px-3">
                          <div className="font-mono font-bold text-slate-900 dark:text-slate-100">
                            {client.nextAppointmentDate === 'Pending Refill' || !client.latestTabletsSupplied ? (
                              <span className="text-amber-600 dark:text-amber-400 text-xs">Pending Refill</span>
                            ) : (
                              client.nextAppointmentDate
                            )}
                          </div>
                          {urgency && (
                            <span className={`inline-block text-[9px] font-bold px-1.5 py-0.2 rounded mt-0.5 ${urgency.badgeClass}`}>
                              {urgency.label}
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setArtPrintClient(client)}
                              className="inline-flex items-center gap-1 px-2 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-purple-50 dark:hover:bg-purple-950/60 text-slate-600 dark:text-slate-300 hover:text-purple-700 dark:hover:text-purple-300 border border-slate-200 dark:border-slate-600 hover:border-purple-300 dark:hover:border-purple-700 rounded-lg font-bold text-[11px] cursor-pointer transition-all"
                            >
                              <Printer className="w-3 h-3" />
                              <span>Card</span>
                            </button>
                            <button
                              onClick={() => handleOpenLogVisitForClient(client)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#8D4BD5] hover:bg-purple-700 text-white rounded-lg font-bold text-[11px] cursor-pointer shadow-2xs active:scale-98 transition-all"
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                              <span>Log Visit</span>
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

        {/* TAB 2: MISSED APPOINTMENTS (FLAGGED OVERDUE) */}
        {activeTab === 'missed_appointments' && (
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <h3 className="font-bold text-xs text-rose-900 dark:text-rose-200 uppercase tracking-wider">
                  Flagged Missed Appointments ({missedClients.length})
                </h3>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Sorted by most overdue
              </span>
            </div>

            {missedClients.length === 0 ? (
              <div className="p-12 text-center bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-600 mb-2" />
                <h4 className="font-bold text-xs text-emerald-900 dark:text-emerald-200">
                  No Missed Appointments Flagged!
                </h4>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                  All active ART patients are on schedule within their calculated tablet buffer period.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {missedClients.map(client => {
                  const urgency = clientUrgencyMap.get(client.id);
                  return (
                    <div 
                      key={client.id}
                      className="p-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/30 flex flex-col justify-between gap-3 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                              {client.patientName}
                            </h4>
                            <span className="font-mono text-[10px] px-1.5 py-0.2 rounded font-bold bg-rose-200 dark:bg-rose-900 text-rose-800 dark:text-rose-200">
                              {client.artNumber}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                            {client.gender}, {client.age} yrs • Phone: <strong className="text-slate-800 dark:text-slate-200">{client.phone}</strong>
                          </p>
                        </div>

                        {urgency && (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${urgency.badgeClass}`}>
                            {urgency.label}
                          </span>
                        )}
                      </div>

                      {/* Clinical metrics summary */}
                      <div className="grid grid-cols-3 gap-2 p-2.5 bg-white/80 dark:bg-slate-900/80 rounded-lg text-center font-mono text-[11px]">
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase">Weight</span>
                          <strong className="text-slate-800 dark:text-slate-200">{client.latestWeightKg || '—'} kg</strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase">Last Regimen</span>
                          <strong className="text-purple-700 dark:text-purple-300 truncate block">{client.regimenCode || 'TLD'}</strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase">Scheduled Date</span>
                          <strong className="text-rose-600">{client.nextAppointmentDate}</strong>
                        </div>
                      </div>

                      {/* Outreach & Log Visit Actions */}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <a 
                          href={`tel:${client.phone}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:text-purple-600"
                        >
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span>Call Patient</span>
                        </a>

                        <button
                          onClick={() => handleOpenLogVisitForClient(client)}
                          className="px-3 py-1.5 bg-[#8D4BD5] hover:bg-purple-700 text-white rounded-lg font-bold text-xs cursor-pointer shadow-xs transition-colors flex items-center gap-1.5"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>Log Catch-up Visit & Refill</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: VISITS & BILLING HISTORY */}
        {activeTab === 'visits_billing' && (
          <div className="overflow-x-auto">
            {filteredVisits.length === 0 ? (
              <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                <CreditCard className="w-10 h-10 mx-auto stroke-1 mb-2 text-slate-300 dark:text-slate-600" />
                <p className="text-xs font-medium">No ART visit or billing records found.</p>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-3">Visit Date & Patient</th>
                    <th className="py-2.5 px-3">Weight</th>
                    <th className="py-2.5 px-3">Pill Reconciliation & Buffer Formula</th>
                    <th className="py-2.5 px-3">Regimen Supplied</th>
                    <th className="py-2.5 px-3">Next Appointment</th>
                    <th className="py-2.5 px-3">Billing & Payment</th>
                    <th className="py-2.5 px-3">Recorded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {filteredVisits.map(visit => (
                    <tr key={visit.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/40 transition-colors">
                      {/* Visit Date & Patient */}
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {visit.patientName}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                          {visit.visitDate.split('T')[0]} • {visit.id}
                        </div>
                      </td>

                      {/* Weight */}
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                        {visit.weightKg} kg
                      </td>

                      {/* Pill Reconciliation & Buffer Formula */}
                      <td className="py-2.5 px-3">
                        <div className="font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200">
                          {visit.pillCountRemaining} rem + {visit.tabletsSupplied} supplied = {visit.totalTablets} tabs
                        </div>
                        <span className="text-[10px] text-purple-700 dark:text-purple-300 font-mono">
                          {visit.calculationFormula || `Buffer: ${visit.totalTablets} - 3 days buffer`}
                        </span>
                        {visit.missedDoses > 0 && (
                          <span className="block text-[9px] text-rose-600 font-bold">
                            ⚠️ {visit.missedDoses} missed doses reported
                          </span>
                        )}
                      </td>

                      {/* Regimen */}
                      <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-200">
                        <span className="font-bold block truncate max-w-[160px]" title={visit.regimenDispensed}>
                          {visit.regimenDispensed}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {visit.tabletsSupplied} tablets ({visit.monthsDispensed || Math.round(visit.tabletsSupplied / 30)} mo)
                        </span>
                      </td>

                      {/* Next Appointment Date */}
                      <td className="py-2.5 px-3 font-mono font-bold text-purple-900 dark:text-purple-200">
                        {visit.nextAppointmentDate}
                      </td>

                      {/* Billing & Payment */}
                      <td className="py-2.5 px-3">
                        <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {currency} {(visit.billingAmount || visit.feeCharged || 0).toLocaleString()}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[9px] px-1.5 py-0.2 rounded font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono">
                            {visit.paymentMethod || 'Cash'}
                          </span>
                          <span className="text-[9px] text-emerald-600 font-bold">
                            {visit.paymentStatus === 'paid' ? 'PAID' : visit.paymentStatus}
                          </span>
                        </div>
                      </td>

                      {/* Recorded By */}
                      <td className="py-2.5 px-3 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {visit.recordedBy || 'Nurse Emily'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* Register Client Modal */}
      <ArtRegisterModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        patients={patients}
        artClients={artClients}
        inventory={inventory}
        onAddArtClient={onAddArtClient}
      />

      {/* Log Visit & Billing Modal */}
      <ArtRevisitModal
        isOpen={isLogVisitOpen}
        onClose={() => {
          setIsLogVisitOpen(false);
          setSelectedClientForVisit(null);
        }}
        client={selectedClientForVisit}
        artClients={artClients}
        patients={patients}
        inventory={inventory}
        onSelectClient={(c) => setSelectedClientForVisit(c)}
        onAddArtVisit={onAddArtVisit}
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
