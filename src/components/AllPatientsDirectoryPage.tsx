import React, { useState, useMemo, useEffect } from 'react';
import { 
  Patient, 
  ClinicSettings 
} from '../types';
import { 
  Users, 
  Search, 
  Filter, 
  Printer, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight, 
  Eye, 
  ArrowRightCircle, 
  RotateCcw, 
  UserPlus, 
  ArrowUpDown, 
  X, 
  CheckCircle2,
  Calendar,
  Building2,
  Coins,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { PrintHeader } from './ClinicLogo';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Button } from './ui';

interface AllPatientsDirectoryPageProps {
  patients: Patient[];
  clinicSettings?: ClinicSettings;
  clinicName?: string;
  onInitiateTriage?: (patientId: string) => void;
  onOpenPatientSticker?: (patient: Patient) => void;
  onViewProfile?: (patient: Patient) => void;
  onNavigateToRegister: () => void;
  onNavigateToTriage?: () => void;
  setFeedbackMessage?: (msg: string) => void;
  initialSearchQuery?: string;
}

export default function AllPatientsDirectoryPage({
  patients,
  clinicSettings,
  clinicName = 'MediCore OPD Clinic',
  onInitiateTriage,
  onOpenPatientSticker,
  onViewProfile,
  onNavigateToRegister,
  onNavigateToTriage,
  setFeedbackMessage,
  initialSearchQuery
}: AllPatientsDirectoryPageProps) {
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery || '');

  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setSearchQuery(initialSearchQuery);
      setCurrentPage(1);
    }
  }, [initialSearchQuery]);
  const [genderFilter, setGenderFilter] = useState<'all' | 'Female' | 'Male' | 'Other'>('all');
  const [ageGroupFilter, setAgeGroupFilter] = useState<'all' | 'under_5' | 'children' | 'adolescents' | 'adults' | 'seniors' | 'custom'>('all');
  const [customAgeMin, setCustomAgeMin] = useState<string>('');
  const [customAgeMax, setCustomAgeMax] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [billingFilter, setBillingFilter] = useState<'all' | 'cash' | 'insurance'>('all');
  const [sortBy, setSortBy] = useState<'registered_desc' | 'registered_asc' | 'name_asc' | 'name_desc' | 'age_asc' | 'age_desc' | 'id_asc'>('registered_desc');

  // Pagination State
  const [itemsPerPage, setItemsPerPage] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Reset pagination when any filter changes
  const handleFilterChange = (setter: () => void) => {
    setter();
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setGenderFilter('all');
    setAgeGroupFilter('all');
    setCustomAgeMin('');
    setCustomAgeMax('');
    setStatusFilter('all');
    setBillingFilter('all');
    setSortBy('registered_desc');
    setCurrentPage(1);
  };

  const isAnyFilterActive = 
    Boolean(searchQuery.trim()) || 
    genderFilter !== 'all' || 
    ageGroupFilter !== 'all' || 
    statusFilter !== 'all' || 
    billingFilter !== 'all' || 
    sortBy !== 'registered_desc';

  // Quick statistics calculation
  const stats = useMemo(() => {
    const total = patients.length;
    const female = patients.filter(p => p.gender === 'Female').length;
    const male = patients.filter(p => p.gender === 'Male').length;
    const children = patients.filter(p => p.age < 18).length;
    const adults = patients.filter(p => p.age >= 18 && p.age < 50).length;
    const seniors = patients.filter(p => p.age >= 50).length;
    const inQueue = patients.filter(p => p.status === 'waiting_triage').length;
    return { total, female, male, children, adults, seniors, inQueue };
  }, [patients]);

  // Filtered & Sorted Patients
  const filteredPatients = useMemo(() => {
    const search = searchQuery.toLowerCase().trim();

    return patients.filter(patient => {
      // Search matching (Name, ID, Phone, Address, DOB, Next of Kin)
      if (search) {
        const matchesName = patient.name.toLowerCase().includes(search);
        const matchesId = patient.id.toLowerCase().includes(search);
        const matchesPhone = patient.phone.includes(search);
        const matchesAddress = patient.address ? patient.address.toLowerCase().includes(search) : false;
        const matchesDob = patient.dob ? patient.dob.includes(search) : false;
        const matchesKin = patient.nextOfKinName ? patient.nextOfKinName.toLowerCase().includes(search) : false;
        const matchesPolicy = patient.insurancePolicyNumber ? patient.insurancePolicyNumber.toLowerCase().includes(search) : false;

        if (!matchesName && !matchesId && !matchesPhone && !matchesAddress && !matchesDob && !matchesKin && !matchesPolicy) {
          return false;
        }
      }

      // Gender filter
      if (genderFilter !== 'all' && patient.gender !== genderFilter) {
        return false;
      }

      // Age group filter
      const age = patient.age ?? 0;
      if (ageGroupFilter === 'under_5' && age >= 5) return false;
      if (ageGroupFilter === 'children' && (age < 5 || age > 12)) return false;
      if (ageGroupFilter === 'adolescents' && (age < 13 || age > 17)) return false;
      if (ageGroupFilter === 'adults' && (age < 18 || age > 49)) return false;
      if (ageGroupFilter === 'seniors' && age < 50) return false;
      if (ageGroupFilter === 'custom') {
        const min = customAgeMin !== '' ? parseInt(customAgeMin, 10) : 0;
        const max = customAgeMax !== '' ? parseInt(customAgeMax, 10) : 150;
        if (age < min || age > max) return false;
      }

      // Status filter
      if (statusFilter !== 'all' && patient.status !== statusFilter) {
        return false;
      }

      // Billing filter
      if (billingFilter === 'cash' && patient.insuranceProviderId && patient.insuranceProviderId !== 'cash') {
        return false;
      }
      if (billingFilter === 'insurance' && (!patient.insuranceProviderId || patient.insuranceProviderId === 'cash')) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'registered_desc') {
        return new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime();
      }
      if (sortBy === 'registered_asc') {
        return new Date(a.registeredAt).getTime() - new Date(b.registeredAt).getTime();
      }
      if (sortBy === 'name_asc') {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'name_desc') {
        return b.name.localeCompare(a.name);
      }
      if (sortBy === 'age_asc') {
        return a.age - b.age;
      }
      if (sortBy === 'age_desc') {
        return b.age - a.age;
      }
      if (sortBy === 'id_asc') {
        return a.id.localeCompare(b.id);
      }
      return 0;
    });
  }, [patients, searchQuery, genderFilter, ageGroupFilter, customAgeMin, customAgeMax, statusFilter, billingFilter, sortBy]);

  // Pagination calculation
  const totalItems = filteredPatients.length;
  const effectiveItemsPerPage = itemsPerPage === -1 ? totalItems || 1 : itemsPerPage;
  const totalPages = Math.max(1, Math.ceil(totalItems / effectiveItemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * effectiveItemsPerPage;
  const paginatedPatients = itemsPerPage === -1 
    ? filteredPatients 
    : filteredPatients.slice(startIndex, startIndex + effectiveItemsPerPage);

  const handlePrint = () => {
    window.print();
  };

  const handleQueuePatient = (patient: Patient) => {
    if (!onInitiateTriage) return;
    onInitiateTriage(patient.id);
    if (setFeedbackMessage) {
      setFeedbackMessage(`Patient ${patient.name} (${patient.id}) queued for triage!`);
    }
  };

  return (
    <div className="space-y-3.5">
      {/* ========================================================================= */}
      {/* SCREEN VIEW: Top Banner & Actions Header (Hidden in Print) */}
      {/* ========================================================================= */}
      <div className="no-print bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 flex items-center justify-center shadow-xs">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 font-headline">
                All Patients
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                {patients.length} Total Registered
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-body">
              Master patient records, demographic breakdowns, client search, and printable directory
            </p>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handlePrint}
            className="h-8 px-3 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer border border-slate-300 dark:border-slate-600"
            title="Print the active patient list"
          >
            <Printer className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
            <span>Print List ({filteredPatients.length})</span>
          </button>

          {onNavigateToTriage && (
            <button
              type="button"
              onClick={onNavigateToTriage}
              className="h-8 px-3 rounded-lg bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer border border-teal-200 dark:border-teal-800"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search & Triage</span>
            </button>
          )}

          <button
            type="button"
            onClick={onNavigateToRegister}
            className="h-8 px-3 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Register New Patient</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DEMOGRAPHIC SUMMARY CARDS (Hidden in Print) */}
      {/* ========================================================================= */}
      <div className="no-print grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
        <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400">Total Clients</div>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="text-xl font-black text-slate-800 dark:text-slate-100 font-mono">{stats.total}</span>
            <span className="text-[10px] text-purple-600 dark:text-purple-400 font-bold">100%</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-rose-500 dark:text-rose-400">Females</div>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="text-xl font-black text-rose-700 dark:text-rose-300 font-mono">{stats.female}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
              {stats.total > 0 ? Math.round((stats.female / stats.total) * 100) : 0}%
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-sky-500 dark:text-sky-400">Males</div>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="text-xl font-black text-sky-700 dark:text-sky-300 font-mono">{stats.male}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
              {stats.total > 0 ? Math.round((stats.male / stats.total) * 100) : 0}%
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-500 dark:text-amber-400">Pediatric (&lt;18)</div>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="text-xl font-black text-amber-700 dark:text-amber-300 font-mono">{stats.children}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
              {stats.total > 0 ? Math.round((stats.children / stats.total) * 100) : 0}%
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-teal-500 dark:text-teal-400">Adults (18-49)</div>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="text-xl font-black text-teal-700 dark:text-teal-300 font-mono">{stats.adults}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
              {stats.total > 0 ? Math.round((stats.adults / stats.total) * 100) : 0}%
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-indigo-400">Seniors (50+)</div>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="text-xl font-black text-indigo-700 dark:text-indigo-300 font-mono">{stats.seniors}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
              {stats.total > 0 ? Math.round((stats.seniors / stats.total) * 100) : 0}%
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* FILTER CONTROLS TOOLBAR (Hidden in Print) */}
      {/* ========================================================================= */}
      <div className="no-print bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-3 shadow-xs space-y-2.5">
        {/* Row 1: Search, Sex / Gender, Age Filter, Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
          {/* Search Box */}
          <div className="sm:col-span-4 relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400 dark:text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleFilterChange(() => setSearchQuery(e.target.value))}
              placeholder="Search by Name, ID, Phone, Address, Policy #..."
              className="w-full pl-8 pr-7 py-1 h-8 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-teal-500 font-body"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleFilterChange(() => setSearchQuery(''))}
                className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer dark:text-slate-500"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sex / Gender Filter */}
          <div className="sm:col-span-2">
            <select
              value={genderFilter}
              onChange={(e) => handleFilterChange(() => setGenderFilter(e.target.value as any))}
              className="w-full h-8 px-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-800 dark:text-slate-200 focus:outline-teal-500 font-body"
            >
              <option value="all">All Genders</option>
              <option value="Female">Female ({stats.female})</option>
              <option value="Male">Male ({stats.male})</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Age Group Filter */}
          <div className="sm:col-span-3">
            <select
              value={ageGroupFilter}
              onChange={(e) => handleFilterChange(() => setAgeGroupFilter(e.target.value as any))}
              className="w-full h-8 px-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-800 dark:text-slate-200 focus:outline-teal-500 font-body"
            >
              <option value="all">All Age Groups</option>
              <option value="under_5">Under 5 Yrs (Pediatric)</option>
              <option value="children">Children (5 - 12 Yrs)</option>
              <option value="adolescents">Adolescents (13 - 17 Yrs)</option>
              <option value="adults">Adults (18 - 49 Yrs)</option>
              <option value="seniors">Seniors (50+ Yrs)</option>
              <option value="custom">Custom Age Range...</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="sm:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => handleFilterChange(() => setSortBy(e.target.value as any))}
              className="w-full h-8 px-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-800 dark:text-slate-200 focus:outline-teal-500 font-body"
            >
              <option value="registered_desc">Newest Registered First</option>
              <option value="registered_asc">Oldest Registered First</option>
              <option value="name_asc">Name (A → Z)</option>
              <option value="name_desc">Name (Z → A)</option>
              <option value="age_asc">Age (Youngest First)</option>
              <option value="age_desc">Age (Oldest First)</option>
              <option value="id_asc">Patient ID</option>
            </select>
          </div>
        </div>

        {/* Row 2: Secondary Filters (Status, Billing Scheme, Custom Age Inputs, Reset) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-700/60 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-400 dark:text-slate-400">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => handleFilterChange(() => setStatusFilter(e.target.value))}
                className="h-7 px-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Statuses</option>
                <option value="registered">Registered (New / Idle)</option>
                <option value="waiting_triage">Waiting Triage</option>
                <option value="waiting_consult">Waiting Consult</option>
                <option value="waiting_lab">Waiting Lab</option>
                <option value="waiting_art">Waiting ART Clinic</option>
                <option value="waiting_fp">Waiting Family Planning</option>
                <option value="waiting_pharmacy">Waiting Pharmacy</option>
                <option value="discharged">Discharged</option>
              </select>
            </div>

            {/* Billing Scheme Filter */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-400 dark:text-slate-400">Billing:</span>
              <select
                value={billingFilter}
                onChange={(e) => handleFilterChange(() => setBillingFilter(e.target.value as any))}
                className="h-7 px-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Schemes</option>
                <option value="cash">Cash / Self-Pay</option>
                <option value="insurance">Insurance / Corporate</option>
              </select>
            </div>

            {/* Custom Age Inputs if Selected */}
            {ageGroupFilter === 'custom' && (
              <div className="flex items-center gap-1 bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded-md border border-purple-200 dark:border-purple-800 text-xs">
                <span className="text-[11px] font-bold text-purple-700 dark:text-purple-300">Age:</span>
                <input
                  type="number"
                  min="0"
                  max="120"
                  placeholder="Min"
                  value={customAgeMin}
                  onChange={(e) => handleFilterChange(() => setCustomAgeMin(e.target.value))}
                  className="w-12 h-6 px-1 text-center font-mono text-xs rounded border border-purple-300 dark:border-purple-700 bg-white dark:bg-slate-900"
                />
                <span className="text-purple-600">-</span>
                <input
                  type="number"
                  min="0"
                  max="120"
                  placeholder="Max"
                  value={customAgeMax}
                  onChange={(e) => handleFilterChange(() => setCustomAgeMax(e.target.value))}
                  className="w-12 h-6 px-1 text-center font-mono text-xs rounded border border-purple-300 dark:border-purple-700 bg-white dark:bg-slate-900"
                />
                <span className="text-[10px] text-purple-600">Yrs</span>
              </div>
            )}

            {/* Reset Filters */}
            {isAnyFilterActive && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-7 px-2 rounded text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>

          {/* Results Counter */}
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            Showing <strong className="text-slate-800 dark:text-slate-200">{filteredPatients.length}</strong> of{' '}
            <strong className="text-slate-800 dark:text-slate-200">{patients.length}</strong> patients
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* PAGINATED PATIENTS TABLE (Screen View) */}
      {/* ========================================================================= */}
      <div className="no-print bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        {/* Top Table Bar: Page Size Selector & Pagination Summary */}
        <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400 text-xs">Patients per page:</span>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(parseInt(e.target.value, 10));
                setCurrentPage(1);
              }}
              className="h-7 px-2 text-xs font-bold rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-teal-500 cursor-pointer"
            >
              <option value="10">10 per page</option>
              <option value="25">25 per page</option>
              <option value="50">50 per page</option>
              <option value="100">100 per page</option>
              <option value="-1">All ({filteredPatients.length})</option>
            </select>
          </div>

          {/* Top Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <span className="text-slate-500 dark:text-slate-400 text-[11px] mr-1">
                Page <strong>{safeCurrentPage}</strong> of <strong>{totalPages}</strong>
              </span>

              <button
                type="button"
                disabled={safeCurrentPage <= 1}
                onClick={() => setCurrentPage(1)}
                className="w-6 h-6 rounded flex items-center justify-center border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                title="First Page"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                disabled={safeCurrentPage <= 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="w-6 h-6 rounded flex items-center justify-center border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                title="Previous Page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                disabled={safeCurrentPage >= totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className="w-6 h-6 rounded flex items-center justify-center border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                title="Next Page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                disabled={safeCurrentPage >= totalPages}
                onClick={() => setCurrentPage(totalPages)}
                className="w-6 h-6 rounded flex items-center justify-center border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                title="Last Page"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* The Data Table */}
        <div className="overflow-x-auto">
          {paginatedPatients.length === 0 ? (
            <div className="py-14 px-4 text-center">
              <Users className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 stroke-1 mb-2" />
              <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No matching patients found</h4>
              <p className="text-xs text-slate-400 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                No patient records match the selected search criteria or filter combinations.
              </p>
              {isAnyFilterActive && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-3 px-3 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900/80 text-purple-700 dark:text-purple-300 font-bold text-xs border border-purple-200 dark:border-purple-800 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Clear All Filters</span>
                </button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">#</TableHead>
                  <TableHead>Patient ID</TableHead>
                  <TableHead>Full Name</TableHead>
                  <TableHead>Sex</TableHead>
                  <TableHead>Age / DOB</TableHead>
                  <TableHead>Phone & Location</TableHead>
                  <TableHead>Billing Scheme</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedPatients.map((patient, index) => {
                  const globalRowIndex = startIndex + index + 1;
                  const isAlreadyInQueue = patient.status === 'waiting_triage';

                  return (
                    <TableRow key={patient.id}>
                      {/* Row Index */}
                      <TableCell className="text-center text-slate-400 dark:text-slate-400 font-mono text-[11px]">
                        {globalRowIndex}
                      </TableCell>

                      {/* Patient ID */}
                      <TableCell className="font-mono font-bold text-teal-700 dark:text-teal-300">
                        {patient.id}
                      </TableCell>

                      {/* Full Name */}
                      <TableCell>
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {patient.name}
                        </div>
                        {patient.nextOfKinName && (
                          <div className="text-[10px] text-slate-400 dark:text-slate-400">
                            Kin: {patient.nextOfKinName} {patient.nextOfKinRelationship ? `(${patient.nextOfKinRelationship})` : ''}
                          </div>
                        )}
                      </TableCell>

                      {/* Sex */}
                      <TableCell>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          patient.gender === 'Female'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                            : patient.gender === 'Male'
                            ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}>
                          {patient.gender}
                        </span>
                      </TableCell>

                      {/* Age / DOB */}
                      <TableCell className="text-slate-700 dark:text-slate-300">
                        <span className="font-bold font-mono">
                          {patient.ageValue ?? patient.age} {patient.ageUnit === 'months' ? 'Mos' : 'Yrs'}
                        </span>
                        {patient.dob && (
                          <span className="text-slate-400 dark:text-slate-400 font-mono text-[11px] block">
                            {patient.dob}
                          </span>
                        )}
                      </TableCell>

                      {/* Phone & Address */}
                      <TableCell className="text-slate-600 dark:text-slate-300 text-[11px]">
                        <div className="font-mono">{patient.phone || '—'}</div>
                        <div className="text-slate-400 dark:text-slate-400 truncate max-w-[160px]">
                          {patient.address || '—'}
                        </div>
                      </TableCell>

                      {/* Billing Scheme */}
                      <TableCell className="text-[11px]">
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          {patient.insuranceProviderName || 'Cash / Self-Pay'}
                        </div>
                        {patient.insurancePolicyNumber && (
                          <div className="font-mono text-[10px] text-purple-700 dark:text-purple-300">
                            Policy: {patient.insurancePolicyNumber}
                          </div>
                        )}
                      </TableCell>

                      {/* Status */}
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                            patient.status === 'waiting_triage'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              : patient.status === 'waiting_consult'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                              : patient.status === 'waiting_lab'
                              ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300'
                              : patient.status === 'waiting_art' || patient.status === 'waiting_fp'
                              ? 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                              : patient.status === 'waiting_pharmacy'
                              ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                              : patient.status === 'registered'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}>
                            {patient.status.replace('_', ' ')}
                          </span>
                          {patient.queueNumber && (
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
                              {patient.queueNumber}
                            </span>
                          )}
                          {patient.priority === 'urgent' && (
                            <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                              Urgent
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {onViewProfile && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => onViewProfile(patient)}
                              className="bg-[#6F2DBD] hover:bg-[#8D4BD5] text-white"
                              title="Inspect Full Patient Profile, Vitals & Ledger"
                            >
                              <Eye className="w-3 h-3 mr-1" />
                              View Record
                            </Button>
                          )}

                          {onOpenPatientSticker && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => onOpenPatientSticker(patient)}
                              title="View Patient Details & Print ID Sticker"
                            >
                              <Eye className="w-3 h-3 mr-1" />
                              Details
                            </Button>
                          )}

                          {onInitiateTriage && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={isAlreadyInQueue}
                              onClick={() => handleQueuePatient(patient)}
                              className={isAlreadyInQueue ? 'opacity-60 cursor-not-allowed' : 'bg-teal-600 hover:bg-teal-700 text-white'}
                              title={isAlreadyInQueue ? 'Patient already in triage queue' : 'Send patient to triage vitals queue'}
                            >
                              <ArrowRightCircle className="w-3 h-3 mr-1" />
                              {isAlreadyInQueue ? 'In Queue' : 'Queue Triage'}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>

        {/* Bottom Pagination Bar */}
        <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-slate-500 dark:text-slate-400 text-xs">
            Showing <strong className="text-slate-800 dark:text-slate-200">{filteredPatients.length > 0 ? startIndex + 1 : 0}</strong> to{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {Math.min(startIndex + effectiveItemsPerPage, totalItems)}
            </strong> of{' '}
            <strong className="text-slate-800 dark:text-slate-200">{totalItems}</strong> entries
          </div>

          {/* Bottom Pagination Buttons */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safeCurrentPage <= 1}
                onClick={() => setCurrentPage(1)}
                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center gap-1 text-xs cursor-pointer"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">First</span>
              </button>

              <button
                type="button"
                disabled={safeCurrentPage <= 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center gap-1 text-xs cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              {/* Numbered Page Buttons with Smart Windowing */}
              {(() => {
                const maxButtons = 5;
                let startPage = Math.max(1, safeCurrentPage - Math.floor(maxButtons / 2));
                let endPage = Math.min(totalPages, startPage + maxButtons - 1);
                if (endPage - startPage + 1 < maxButtons) {
                  startPage = Math.max(1, endPage - maxButtons + 1);
                }

                const pages: number[] = [];
                for (let i = startPage; i <= endPage; i++) {
                  pages.push(i);
                }

                return (
                  <div className="flex items-center gap-1 mx-1">
                    {startPage > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setCurrentPage(1)}
                          className="w-7 h-7 rounded text-xs font-mono text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          1
                        </button>
                        {startPage > 2 && <span className="text-slate-400 px-0.5 dark:text-slate-500">…</span>}
                      </>
                    )}

                    {pages.map(num => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setCurrentPage(num)}
                        className={`w-7 h-7 rounded text-xs font-mono font-bold transition-all cursor-pointer ${
                          num === safeCurrentPage
                            ? 'bg-purple-600 text-white shadow-xs'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {num}
                      </button>
                    ))}

                    {endPage < totalPages && (
                      <>
                        {endPage < totalPages - 1 && <span className="text-slate-400 px-0.5 dark:text-slate-500">…</span>}
                        <button
                          type="button"
                          onClick={() => setCurrentPage(totalPages)}
                          className="w-7 h-7 rounded text-xs font-mono text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          {totalPages}
                        </button>
                      </>
                    )}
                  </div>
                );
              })()}

              <button
                type="button"
                disabled={safeCurrentPage >= totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center gap-1 text-xs cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                disabled={safeCurrentPage >= totalPages}
                onClick={() => setCurrentPage(totalPages)}
                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center gap-1 text-xs cursor-pointer"
              >
                <span className="hidden sm:inline">Last</span>
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* PRINT CONTAINER BODY (Visible ONLY on print) */}
      {/* ========================================================================= */}
      <div id="patient-directory-print-sheet" className="print-container bg-white dark:bg-slate-800 text-black p-6 rounded-2xl border-2 border-slate-300 shadow-sm font-sans space-y-4 text-left hidden print:block">
        <PrintHeader
          settings={clinicSettings}
          documentTitle="PATIENT REGISTRY DIRECTORY LIST"
          docNumber={`REG-${new Date().getFullYear()}-${filteredPatients.length}`}
          docDate={new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
        />

        {/* Filter Criteria & Statistical Metadata Banner */}
        <div className="grid grid-cols-4 gap-2 p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-300 text-xs font-mono">
          <div>
            <span className="text-slate-500 dark:text-slate-400 uppercase text-[9px] block">Total Listed</span>
            <strong className="text-black text-sm">{filteredPatients.length} Patients</strong>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 uppercase text-[9px] block">Gender Breakdown</span>
            <strong>F: {filteredPatients.filter(p => p.gender === 'Female').length} | M: {filteredPatients.filter(p => p.gender === 'Male').length}</strong>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 uppercase text-[9px] block">Age Filter</span>
            <strong className="capitalize">{ageGroupFilter.replace('_', ' ')}</strong>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 uppercase text-[9px] block">Generated On</span>
            <strong>{new Date().toLocaleString()}</strong>
          </div>
        </div>

        {/* The Printable Table (All filtered records) */}
        <div className="space-y-2">
          <table className="w-full text-left text-xs border-collapse border border-slate-400">
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold border-b border-slate-400">
              <tr>
                <th className="py-2 px-2.5 border-r border-slate-300 text-center w-10">#</th>
                <th className="py-2 px-2.5 border-r border-slate-300">Patient ID</th>
                <th className="py-2 px-2.5 border-r border-slate-300">Full Name</th>
                <th className="py-2 px-2.5 border-r border-slate-300">Sex</th>
                <th className="py-2 px-2.5 border-r border-slate-300">Age / DOB</th>
                <th className="py-2 px-2.5 border-r border-slate-300">Phone</th>
                <th className="py-2 px-2.5 border-r border-slate-300">Address / Location</th>
                <th className="py-2 px-2.5 border-r border-slate-300">Billing Scheme</th>
                <th className="py-2 px-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300 font-sans">
              {filteredPatients.map((patient, idx) => (
                <tr key={patient.id} className={idx % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50 dark:bg-slate-900/50'}>
                  <td className="py-1.5 px-2.5 text-center font-mono text-[10px] border-r border-slate-200 dark:border-slate-700">
                    {idx + 1}
                  </td>
                  <td className="py-1.5 px-2.5 font-mono font-bold text-[11px] border-r border-slate-200 dark:border-slate-700">
                    {patient.id}
                  </td>
                  <td className="py-1.5 px-2.5 font-bold text-[11px] border-r border-slate-200 dark:border-slate-700">
                    {patient.name}
                  </td>
                  <td className="py-1.5 px-2.5 border-r border-slate-200 dark:border-slate-700">
                    {patient.gender}
                  </td>
                  <td className="py-1.5 px-2.5 font-mono border-r border-slate-200 dark:border-slate-700">
                    {patient.age} Yrs {patient.dob ? `(${patient.dob})` : ''}
                  </td>
                  <td className="py-1.5 px-2.5 font-mono border-r border-slate-200 dark:border-slate-700 text-[11px]">
                    {patient.phone || '—'}
                  </td>
                  <td className="py-1.5 px-2.5 border-r border-slate-200 dark:border-slate-700 text-[11px] truncate max-w-[140px]">
                    {patient.address || '—'}
                  </td>
                  <td className="py-1.5 px-2.5 border-r border-slate-200 dark:border-slate-700 text-[11px]">
                    {patient.insuranceProviderName || 'Cash / Self-Pay'}
                  </td>
                  <td className="py-1.5 px-2.5 capitalize text-[11px]">
                    {patient.status.replace('_', ' ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Print Sign-off Footer */}
        <div className="pt-6 grid grid-cols-2 gap-8 text-xs font-mono border-t border-slate-300 mt-6">
          <div>
            <div className="text-slate-500 dark:text-slate-400 uppercase text-[10px] mb-6">Generated & Certified By:</div>
            <div className="border-b border-black w-48 pb-1">Nurse / Records Officer</div>
          </div>
          <div className="text-right">
            <div className="text-slate-500 dark:text-slate-400 uppercase text-[10px] mb-6">Clinic Authorization Stamp:</div>
            <div className="border-b border-black w-48 pb-1 ml-auto">Official Medical Stamp</div>
          </div>
        </div>
      </div>
    </div>
  );
}
