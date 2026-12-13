import React, { useState, useMemo } from 'react';
import { StaffMember, FinancialTransaction, ClinicSettings } from '../types';
import { 
  Users, 
  UserPlus, 
  Wallet, 
  Coins, 
  Edit3, 
  CheckCircle2, 
  DollarSign, 
  Search, 
  Filter, 
  Calendar, 
  Phone, 
  Briefcase, 
  Building2, 
  Printer, 
  FileText, 
  CheckSquare, 
  Square, 
  Clock, 
  ArrowRight, 
  X, 
  AlertCircle,
  TrendingUp,
  Receipt,
  UserCheck,
  CreditCard,
  GraduationCap,
  Award,
  Home,
  Heart,
  ShieldCheck,
  Mail,
  MapPin,
  Eye,
  CalendarCheck
} from 'lucide-react';
import PayrollRegisterPrintModal from './PayrollRegisterPrintModal';

interface StaffManagementPayrollProps {
  staffMembers: StaffMember[];
  transactions: FinancialTransaction[];
  currency: string;
  clinicSettings?: ClinicSettings;
  activeSubTab?: 'list' | 'process' | 'history';
  onSubTabChange?: (tab: 'list' | 'process' | 'history') => void;
  isAddStaffOpen?: boolean;
  setIsAddStaffOpen?: (open: boolean) => void;
  isProcessSalariesOpen?: boolean;
  setIsProcessSalariesOpen?: (open: boolean) => void;
  hideHeaderCard?: boolean;
  onAddStaffMember?: (staff: Omit<StaffMember, 'id'>) => void;
  onUpdateStaffMember?: (staff: StaffMember) => void;
  onDeleteStaffMember?: (staffId: string) => void;
  onAddTransaction?: (tx: Omit<FinancialTransaction, 'id' | 'date'> & { date?: string; staffId?: string; staffName?: string; salaryType?: 'monthly' | 'locum_daily'; daysWorked?: number; paymentMethod?: string }) => void;
}

export default function StaffManagementPayroll({
  staffMembers,
  transactions,
  currency,
  clinicSettings,
  activeSubTab: controlledSubTab,
  onSubTabChange,
  isAddStaffOpen: controlledAddStaffOpen,
  setIsAddStaffOpen: controlledSetAddStaffOpen,
  isProcessSalariesOpen: controlledProcessSalariesOpen,
  setIsProcessSalariesOpen: controlledSetProcessSalariesOpen,
  hideHeaderCard = false,
  onAddStaffMember,
  onUpdateStaffMember,
  onDeleteStaffMember,
  onAddTransaction
}: StaffManagementPayrollProps) {
  // Main view tab: 'list' (List of Staff Members), 'process' (Process Salaries & Payroll), 'history' (Disbursement History)
  const [internalActiveSubTab, setInternalActiveSubTab] = useState<'list' | 'process' | 'history'>('list');
  const activeSubTab = controlledSubTab !== undefined ? controlledSubTab : internalActiveSubTab;
  const setActiveSubTab = (tab: 'list' | 'process' | 'history') => {
    setInternalActiveSubTab(tab);
    if (onSubTabChange) onSubTabChange(tab);
  };

  // Search and filter states for Staff List
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'monthly' | 'locum_daily'>('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  // Add Staff Modal
  const [internalAddStaffOpen, setInternalAddStaffOpen] = useState(false);
  const isAddStaffOpen = controlledAddStaffOpen !== undefined ? controlledAddStaffOpen : internalAddStaffOpen;
  const setIsAddStaffOpen = (open: boolean) => {
    setInternalAddStaffOpen(open);
    if (controlledSetAddStaffOpen) controlledSetAddStaffOpen(open);
  };

  // Payroll Print Register
  const [isPayrollPrintOpen, setIsPayrollPrintOpen] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('Clinical Officer');
  const [newStaffType, setNewStaffType] = useState<'monthly' | 'locum_daily'>('monthly');
  const [newStaffBaseRate, setNewStaffBaseRate] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffDept, setNewStaffDept] = useState('Outpatient Department');
  // New comprehensive fields requested by user
  const [newStaffNationalId, setNewStaffNationalId] = useState('');
  const [newStaffDob, setNewStaffDob] = useState('');
  const [newStaffHomeAddress, setNewStaffHomeAddress] = useState('');
  const [newStaffEducation, setNewStaffEducation] = useState('');
  const [newStaffProfRegNo, setNewStaffProfRegNo] = useState('');
  const [newStaffNextOfKinName, setNewStaffNextOfKinName] = useState('');
  const [newStaffNextOfKinRelationship, setNewStaffNextOfKinRelationship] = useState('Spouse');
  const [newStaffNextOfKinPhone, setNewStaffNextOfKinPhone] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffError, setNewStaffError] = useState('');

  // Edit Staff Modal
  const [editStaffModal, setEditStaffModal] = useState<{
    isOpen: boolean;
    staff: StaffMember | null;
    name: string;
    role: string;
    type: 'monthly' | 'locum_daily';
    baseRate: string;
    phone: string;
    department: string;
    status: 'active' | 'inactive';
    nationalId: string;
    dob: string;
    homeAddress: string;
    educationQualifications: string;
    professionalRegistrationNumber: string;
    nextOfKinName: string;
    nextOfKinRelationship: string;
    nextOfKinPhone: string;
    email: string;
  }>({
    isOpen: false,
    staff: null,
    name: '',
    role: '',
    type: 'monthly',
    baseRate: '',
    phone: '',
    department: '',
    status: 'active',
    nationalId: '',
    dob: '',
    homeAddress: '',
    educationQualifications: '',
    professionalRegistrationNumber: '',
    nextOfKinName: '',
    nextOfKinRelationship: 'Spouse',
    nextOfKinPhone: '',
    email: ''
  });

  // View Full Staff Dossier / Profile Modal
  const [viewDossierModal, setViewDossierModal] = useState<{
    isOpen: boolean;
    staff: StaffMember | null;
  }>({
    isOpen: false,
    staff: null
  });

  // Single Monthly Salary Modal
  const [monthlySalaryModal, setMonthlySalaryModal] = useState<{
    isOpen: boolean;
    staff: StaffMember | null;
    customAmount: string;
    monthRef: string;
    paymentMethod: string;
    bonusAmount: string;
    deductionAmount: string;
    notes: string;
    updateDefaultRate: boolean;
  }>({
    isOpen: false,
    staff: null,
    customAmount: '',
    monthRef: new Date().toLocaleString('default', { month: 'long', year: 'numeric' }),
    paymentMethod: 'Bank Transfer',
    bonusAmount: '',
    deductionAmount: '',
    notes: '',
    updateDefaultRate: false
  });

  // Single Locum Modal
  const [locumModal, setLocumModal] = useState<{
    isOpen: boolean;
    staff: StaffMember | null;
    daysWorked: string;
    customRate: string;
    paymentMethod: string;
    shiftDate: string;
    notes: string;
    updateDefaultRate: boolean;
  }>({
    isOpen: false,
    staff: null,
    daysWorked: '1',
    customRate: '',
    paymentMethod: 'Cash',
    shiftDate: new Date().toISOString().slice(0, 10),
    notes: '',
    updateDefaultRate: false
  });

  // Batch Process Salaries State
  const [batchMonthRef, setBatchMonthRef] = useState(
    new Date().toLocaleString('default', { month: 'long', year: 'numeric' })
  );
  const [batchPaymentMethod, setBatchPaymentMethod] = useState('Bank Transfer');
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>(() => 
    staffMembers.filter(s => s.type === 'monthly').map(s => s.id)
  );
  const [batchAdjustments, setBatchAdjustments] = useState<Record<string, { bonus: number; deduction: number; customAmount?: number }>>({});
  const [batchSuccessMsg, setBatchSuccessMsg] = useState('');
  const [internalProcessSalariesModalOpen, setInternalProcessSalariesModalOpen] = useState(false);
  const isProcessSalariesModalOpen = controlledProcessSalariesOpen !== undefined ? controlledProcessSalariesOpen : internalProcessSalariesModalOpen;
  const setIsProcessSalariesModalOpen = (open: boolean) => {
    setInternalProcessSalariesModalOpen(open);
    if (controlledSetProcessSalariesOpen) controlledSetProcessSalariesOpen(open);
  };

  // Payslip Modal
  const [payslipModal, setPayslipModal] = useState<{
    isOpen: boolean;
    staffName: string;
    role: string;
    department?: string;
    monthRef: string;
    baseAmount: number;
    bonus: number;
    deduction: number;
    netAmount: number;
    date: string;
    paymentMethod?: string;
    referenceId?: string;
  } | null>(null);

  // Derive unique departments
  const uniqueDepartments = useMemo(() => {
    const depts = new Set<string>();
    staffMembers.forEach(s => {
      if (s.department) depts.add(s.department);
    });
    return Array.from(depts);
  }, [staffMembers]);

  // Derive unique roles
  const uniqueRoles = useMemo(() => {
    const roles = new Set<string>();
    staffMembers.forEach(s => {
      if (s.role) roles.add(s.role);
    });
    return Array.from(roles);
  }, [staffMembers]);

  // Filtered staff list
  const filteredStaff = useMemo(() => {
    return staffMembers.filter(s => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = 
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q) ||
        (s.nationalId && s.nationalId.toLowerCase().includes(q)) ||
        (s.professionalRegistrationNumber && s.professionalRegistrationNumber.toLowerCase().includes(q)) ||
        (s.educationQualifications && s.educationQualifications.toLowerCase().includes(q)) ||
        (s.homeAddress && s.homeAddress.toLowerCase().includes(q)) ||
        (s.nextOfKinName && s.nextOfKinName.toLowerCase().includes(q)) ||
        (s.phone && s.phone.toLowerCase().includes(q)) ||
        (s.department && s.department.toLowerCase().includes(q));

      const matchesRole = roleFilter === 'all' || s.role === roleFilter;
      const matchesType = typeFilter === 'all' || s.type === typeFilter;
      const matchesDept = departmentFilter === 'all' || s.department === departmentFilter;

      return matchesSearch && matchesRole && matchesType && matchesDept;
    });
  }, [staffMembers, searchQuery, roleFilter, typeFilter, departmentFilter]);

  // Salary expense history from transactions
  const salaryTransactions = useMemo(() => {
    return transactions.filter(t => t.category === 'salary' && !t.isVoided);
  }, [transactions]);

  // Map of last paid info per staff
  const lastPaidMap = useMemo(() => {
    const map: Record<string, { date: string; amount: number; desc: string }> = {};
    salaryTransactions.forEach(t => {
      if (t.staffId && !map[t.staffId]) {
        map[t.staffId] = { date: t.date, amount: t.amount, desc: t.description };
      } else if (!t.staffId) {
        // Match by name in description
        const matched = staffMembers.find(s => t.description.toLowerCase().includes(s.name.toLowerCase()));
        if (matched && !map[matched.id]) {
          map[matched.id] = { date: t.date, amount: t.amount, desc: t.description };
        }
      }
    });
    return map;
  }, [salaryTransactions, staffMembers]);

  // Total salary metrics
  const totalSalariedStaff = staffMembers.filter(s => s.type === 'monthly').length;
  const totalLocumStaff = staffMembers.filter(s => s.type === 'locum_daily').length;
  const monthlySalaryBudget = staffMembers
    .filter(s => s.type === 'monthly')
    .reduce((sum, s) => sum + (s.baseRate || 0), 0);

  const totalSalariesPaidThisMonth = useMemo(() => {
    const now = new Date();
    return salaryTransactions
      .filter(t => {
        const d = new Date(t.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((sum, t) => sum + t.amount, 0);
  }, [salaryTransactions]);

  // Add Staff Submit
  const handleAddStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNewStaffError('');

    if (!newStaffName.trim()) {
      setNewStaffError('Full Name is required.');
      return;
    }
    if (!newStaffNationalId.trim()) {
      setNewStaffError('National ID is mandatory.');
      return;
    }
    if (!newStaffBaseRate) {
      setNewStaffError('Base Pay Rate is required.');
      return;
    }

    if (onAddStaffMember) {
      onAddStaffMember({
        name: newStaffName.trim(),
        role: newStaffRole.trim() || 'Clinical Officer',
        type: newStaffType,
        baseRate: parseFloat(newStaffBaseRate) || 0,
        phone: newStaffPhone.trim() || 'N/A',
        department: newStaffDept.trim() || 'Outpatient Department',
        status: 'active',
        nationalId: newStaffNationalId.trim(),
        dob: newStaffDob.trim() || undefined,
        homeAddress: newStaffHomeAddress.trim() || undefined,
        educationQualifications: newStaffEducation.trim() || undefined,
        professionalRegistrationNumber: newStaffProfRegNo.trim() || undefined,
        nextOfKinName: newStaffNextOfKinName.trim() || undefined,
        nextOfKinRelationship: newStaffNextOfKinRelationship.trim() || undefined,
        nextOfKinPhone: newStaffNextOfKinPhone.trim() || undefined,
        email: newStaffEmail.trim() || undefined,
        joinedDate: new Date().toISOString().slice(0, 10)
      });
    }

    // Reset fields
    setNewStaffName('');
    setNewStaffBaseRate('');
    setNewStaffPhone('');
    setNewStaffNationalId('');
    setNewStaffDob('');
    setNewStaffHomeAddress('');
    setNewStaffEducation('');
    setNewStaffProfRegNo('');
    setNewStaffNextOfKinName('');
    setNewStaffNextOfKinRelationship('Spouse');
    setNewStaffNextOfKinPhone('');
    setNewStaffEmail('');
    setNewStaffError('');
    setIsAddStaffOpen(false);
  };

  // Edit Staff Submit
  const handleEditStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editStaffModal.staff || !onUpdateStaffMember) return;
    if (!editStaffModal.nationalId.trim()) {
      alert('National ID is mandatory.');
      return;
    }
    onUpdateStaffMember({
      ...editStaffModal.staff,
      name: editStaffModal.name.trim(),
      role: editStaffModal.role.trim(),
      type: editStaffModal.type,
      baseRate: parseFloat(editStaffModal.baseRate) || 0,
      phone: editStaffModal.phone.trim(),
      department: editStaffModal.department.trim(),
      status: editStaffModal.status,
      nationalId: editStaffModal.nationalId.trim(),
      dob: editStaffModal.dob.trim() || undefined,
      homeAddress: editStaffModal.homeAddress.trim() || undefined,
      educationQualifications: editStaffModal.educationQualifications.trim() || undefined,
      professionalRegistrationNumber: editStaffModal.professionalRegistrationNumber.trim() || undefined,
      nextOfKinName: editStaffModal.nextOfKinName.trim() || undefined,
      nextOfKinRelationship: editStaffModal.nextOfKinRelationship.trim() || undefined,
      nextOfKinPhone: editStaffModal.nextOfKinPhone.trim() || undefined,
      email: editStaffModal.email.trim() || undefined
    });
    setEditStaffModal({
      isOpen: false,
      staff: null,
      name: '',
      role: '',
      type: 'monthly',
      baseRate: '',
      phone: '',
      department: '',
      status: 'active',
      nationalId: '',
      dob: '',
      homeAddress: '',
      educationQualifications: '',
      professionalRegistrationNumber: '',
      nextOfKinName: '',
      nextOfKinRelationship: 'Spouse',
      nextOfKinPhone: '',
      email: ''
    });
  };

  // Single Monthly Salary Payout Submit
  const handleMonthlySalarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!monthlySalaryModal.staff || !onAddTransaction) return;

    const base = parseFloat(monthlySalaryModal.customAmount) || monthlySalaryModal.staff.baseRate;
    const bonus = parseFloat(monthlySalaryModal.bonusAmount) || 0;
    const deduction = parseFloat(monthlySalaryModal.deductionAmount) || 0;
    const netTotal = Math.max(0, base + bonus - deduction);
    const month = monthlySalaryModal.monthRef || new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

    let desc = `Salary Disbursement: ${monthlySalaryModal.staff.name} (${monthlySalaryModal.staff.role}) - ${month}`;
    if (bonus > 0) desc += ` [Incl. Bonus +${currency} ${bonus.toLocaleString()}]`;
    if (deduction > 0) desc += ` [Less Deductions -${currency} ${deduction.toLocaleString()}]`;
    if (monthlySalaryModal.notes) desc += ` (${monthlySalaryModal.notes})`;

    onAddTransaction({
      type: 'expense',
      category: 'salary',
      amount: netTotal,
      description: desc,
      staffId: monthlySalaryModal.staff.id,
      staffName: monthlySalaryModal.staff.name,
      salaryType: 'monthly',
      paymentMethod: monthlySalaryModal.paymentMethod
    });

    if (monthlySalaryModal.updateDefaultRate && onUpdateStaffMember) {
      onUpdateStaffMember({
        ...monthlySalaryModal.staff,
        baseRate: base
      });
    }

    // Open Payslip for immediate print / view
    setPayslipModal({
      isOpen: true,
      staffName: monthlySalaryModal.staff.name,
      role: monthlySalaryModal.staff.role,
      department: monthlySalaryModal.staff.department,
      monthRef: month,
      baseAmount: base,
      bonus,
      deduction,
      netAmount: netTotal,
      date: new Date().toISOString().slice(0, 10),
      paymentMethod: monthlySalaryModal.paymentMethod,
      referenceId: `PAY-${Date.now().toString().slice(-6)}`
    });

    setMonthlySalaryModal({
      isOpen: false,
      staff: null,
      customAmount: '',
      monthRef: '',
      paymentMethod: 'Bank Transfer',
      bonusAmount: '',
      deductionAmount: '',
      notes: '',
      updateDefaultRate: false
    });
  };

  // Single Locum Payout Submit
  const handleLocumPayoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!locumModal.staff || !onAddTransaction) return;

    const days = parseFloat(locumModal.daysWorked) || 1;
    const rate = parseFloat(locumModal.customRate) || locumModal.staff.baseRate;
    const totalAmount = days * rate;

    onAddTransaction({
      type: 'expense',
      category: 'salary',
      amount: totalAmount,
      description: `Locum Payout: ${locumModal.staff.name} (${locumModal.staff.role}) - ${days} Shift(s) @ ${currency} ${rate.toLocaleString()}/day${locumModal.notes ? ` - ${locumModal.notes}` : ''}`,
      staffId: locumModal.staff.id,
      staffName: locumModal.staff.name,
      salaryType: 'locum_daily',
      daysWorked: days,
      paymentMethod: locumModal.paymentMethod,
      date: locumModal.shiftDate || undefined
    });

    if (locumModal.updateDefaultRate && onUpdateStaffMember) {
      onUpdateStaffMember({
        ...locumModal.staff,
        baseRate: rate
      });
    }

    // Open Payslip for immediate print / view
    setPayslipModal({
      isOpen: true,
      staffName: locumModal.staff.name,
      role: locumModal.staff.role,
      department: locumModal.staff.department,
      monthRef: `Locum Shift (${days} days @ ${currency} ${rate.toLocaleString()})`,
      baseAmount: totalAmount,
      bonus: 0,
      deduction: 0,
      netAmount: totalAmount,
      date: locumModal.shiftDate || new Date().toISOString().slice(0, 10),
      paymentMethod: locumModal.paymentMethod,
      referenceId: `LCM-${Date.now().toString().slice(-6)}`
    });

    setLocumModal({
      isOpen: false,
      staff: null,
      daysWorked: '1',
      customRate: '',
      paymentMethod: 'Cash',
      shiftDate: '',
      notes: '',
      updateDefaultRate: false
    });
  };

  // Batch Process Salaries for all selected staff
  const handleBatchProcessSalaries = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStaffIds.length === 0 || !onAddTransaction) return;

    const selectedStaffList = staffMembers.filter(s => selectedStaffIds.includes(s.id));
    let totalProcessedAmount = 0;
    const nowMs = Date.now();

    selectedStaffList.forEach((staff, index) => {
      const adj = batchAdjustments[staff.id] || { bonus: 0, deduction: 0 };
      const base = adj.customAmount !== undefined ? adj.customAmount : staff.baseRate;
      const net = Math.max(0, base + (adj.bonus || 0) - (adj.deduction || 0));
      totalProcessedAmount += net;

      let desc = `Batch Salary Disbursement: ${staff.name} (${staff.role}) - ${batchMonthRef}`;
      if (adj.bonus > 0) desc += ` [Bonus +${currency} ${adj.bonus.toLocaleString()}]`;
      if (adj.deduction > 0) desc += ` [Deductions -${currency} ${adj.deduction.toLocaleString()}]`;

      onAddTransaction({
        type: 'expense',
        category: 'salary',
        amount: net,
        description: desc,
        staffId: staff.id,
        staffName: staff.name,
        salaryType: staff.type,
        paymentMethod: batchPaymentMethod
      });
    });

    setBatchSuccessMsg(`Successfully processed and disbursed salaries for ${selectedStaffList.length} staff members (Total: ${currency} ${totalProcessedAmount.toLocaleString()})!`);
    setIsProcessSalariesModalOpen(false);
    setTimeout(() => setBatchSuccessMsg(''), 6000);
  };

  const handleToggleSelectAll = () => {
    const monthlyIds = staffMembers.filter(s => s.type === 'monthly').map(s => s.id);
    if (selectedStaffIds.length === monthlyIds.length) {
      setSelectedStaffIds([]);
    } else {
      setSelectedStaffIds(monthlyIds);
    }
  };

  const handleToggleStaffSelection = (id: string) => {
    setSelectedStaffIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      {/* SUCCESS NOTIFICATION */}
      {batchSuccessMsg && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-100 rounded-2xl flex items-center justify-between shadow-xs animate-fadeIn">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <p className="text-sm font-semibold">{batchSuccessMsg}</p>
          </div>
          <button 
            type="button" 
            onClick={() => setBatchSuccessMsg('')} 
            className="text-emerald-700 hover:text-emerald-900 dark:text-emerald-300 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* TOP HEADER WITH THE 3 PRIMARY HR ACTION BUTTONS (Hidden when rendered in full-page header) */}
      {!hideHeaderCard && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200/80 dark:border-slate-700 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/80 text-orange-700 dark:text-orange-300 flex items-center justify-center font-bold">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                  Staff Management and Payroll
                </h2>
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  Staff directory, clinical compensation structures, and salary & locum shift payouts
                </p>
              </div>
            </div>
          </div>

          {/* The 3 Core Requested Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Button 1: List of Staff Members */}
            <button
              type="button"
              onClick={() => setActiveSubTab('list')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-2xs ${
                activeSubTab === 'list'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-700/70 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>List of Staff Members ({staffMembers.length})</span>
            </button>

            {/* Button 2: Add Staff Member */}
            <button
              type="button"
              onClick={() => setIsAddStaffOpen(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-2xs"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Staff Member</span>
            </button>

            {/* Button 3: Process Salaries */}
            <button
              type="button"
              onClick={() => {
                setActiveSubTab('process');
                setIsProcessSalariesModalOpen(true);
              }}
              className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-2xs"
            >
              <Wallet className="w-4 h-4" />
              <span>Process Salaries</span>
            </button>

            {/* Sub-tab 4: Disbursement History */}
            <button
              type="button"
              onClick={() => setActiveSubTab('history')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                activeSubTab === 'history'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-700/70 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600'
              }`}
              title="View recent salary disbursement records & generate payslips"
            >
              <Receipt className="w-4 h-4" />
              <span>Disbursement History</span>
            </button>

            {/* Print Master Payroll Register */}
            <button
              type="button"
              onClick={() => setIsPayrollPrintOpen(true)}
              className="px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
              title="Print Monthly Master Staff Payroll Register"
            >
              <Printer className="w-4 h-4" />
              <span>Print Register</span>
            </button>
          </div>
        </div>
      )}

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-1">
          <span className="text-[10px] font-bold font-mono text-slate-400 dark:text-slate-400 uppercase tracking-wider block">
            Active Staff Directory
          </span>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {staffMembers.length} Members
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {totalSalariedStaff} Salaried • {totalLocumStaff} Locum Daily
          </p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-1">
          <span className="text-[10px] font-bold font-mono text-slate-400 dark:text-slate-400 uppercase tracking-wider block">
            Monthly Payroll Budget
          </span>
          <div className="text-xl font-bold font-mono text-purple-700 dark:text-purple-400">
            {currency} {monthlySalaryBudget.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Fixed monthly commitment for salaried staff
          </p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-1">
          <span className="text-[10px] font-bold font-mono text-slate-400 dark:text-slate-400 uppercase tracking-wider block">
            Disbursed This Month
          </span>
          <div className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400">
            {currency} {totalSalariesPaidThisMonth.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {salaryTransactions.length} recorded payout events
          </p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-1">
          <span className="text-[10px] font-bold font-mono text-slate-400 dark:text-slate-400 uppercase tracking-wider block">
            Locum Daily Rates
          </span>
          <div className="text-xl font-bold font-mono text-amber-700 dark:text-amber-400">
            {(() => {
              const locums = staffMembers.filter(s => s.type === 'locum_daily');
              if (locums.length === 0) return 'Per Shift';
              const rates = locums.map(s => s.baseRate);
              const minR = Math.min(...rates);
              const maxR = Math.max(...rates);
              return `${currency} ${minR.toLocaleString()}${minR !== maxR ? ` - ${maxR.toLocaleString()}` : ''}`;
            })()}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Computed on day/shift completion
          </p>
        </div>
      </div>

      {/* VIEW 1: LIST OF STAFF MEMBERS */}
      {activeSubTab === 'list' && (
        <div className="space-y-4">
          {/* SEARCH & FILTERS BAR */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200/80 dark:border-slate-700 p-4 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search staff by name, role, department, ID, phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-gray-900 dark:text-slate-100 placeholder:text-gray-400 focus:outline-blue-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Type Filter */}
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
                className="px-3 py-2 text-xs border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-200 font-medium cursor-pointer"
              >
                <option value="all">All Employment Types</option>
                <option value="monthly">Monthly Salaried</option>
                <option value="locum_daily">Locum Daily</option>
              </select>

              {/* Department Filter */}
              {uniqueDepartments.length > 0 && (
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="px-3 py-2 text-xs border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-200 font-medium cursor-pointer"
                >
                  <option value="all">All Departments</option>
                  {uniqueDepartments.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              )}

              {/* Role Filter */}
              {uniqueRoles.length > 0 && (
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="px-3 py-2 text-xs border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-200 font-medium cursor-pointer"
                >
                  <option value="all">All Roles</option>
                  {uniqueRoles.map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* STAFF ROSTER GRID */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStaff.length === 0 ? (
              <div className="col-span-full p-12 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-center space-y-3">
                <Users className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
                <h4 className="font-bold text-slate-700 dark:text-slate-300 text-sm">No staff members found</h4>
                <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm mx-auto">
                  Try adjusting your search criteria or register a new staff member to your roster.
                </p>
                <button
                  type="button"
                  onClick={() => setIsAddStaffOpen(true)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  Add Staff Member Now
                </button>
              </div>
            ) : (
              filteredStaff.map((staff) => {
                const lastPaid = lastPaidMap[staff.id];

                return (
                  <div 
                    key={staff.id} 
                    className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3 shadow-xs hover:border-purple-300 dark:hover:border-purple-500 transition-all font-sans relative flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Row: Name, ID and Type Badge */}
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-bold text-gray-900 dark:text-slate-100 text-base leading-tight">
                              {staff.name}
                            </h4>
                            <span className="text-[10px] font-mono text-gray-400 dark:text-slate-500 font-semibold">
                              ({staff.id})
                            </span>
                          </div>
                          <p className="text-xs text-blue-700 dark:text-blue-400 font-semibold mt-0.5 flex items-center gap-1">
                            <Briefcase className="w-3.5 h-3.5 shrink-0" />
                            {staff.role}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase ${
                            staff.type === 'monthly' 
                              ? 'bg-purple-100 dark:bg-purple-950/80 text-purple-900 dark:text-purple-300 border border-purple-200 dark:border-purple-800' 
                              : 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                          }`}>
                            {staff.type === 'monthly' ? '💼 Salaried' : '⏱️ Locum'}
                          </span>
                          {staff.status === 'inactive' && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 rounded border border-rose-200 dark:border-rose-800">
                              Inactive
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Badges Bar: National ID & Professional Reg Number */}
                      <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                        {staff.nationalId ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800/80 rounded-md" title="National Identity Number">
                            <ShieldCheck className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                            ID: {staff.nationalId}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.5 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-400 border border-amber-200 dark:border-amber-800 rounded">
                            <AlertCircle className="w-3 h-3" /> No National ID
                          </span>
                        )}

                        {staff.professionalRegistrationNumber && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 rounded-md" title="Professional Registration Number">
                            <Award className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            Reg: {staff.professionalRegistrationNumber}
                          </span>
                        )}
                      </div>

                      {/* Details Box: Base Rate, Dept, Education, Next of Kin, Phone */}
                      <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-100 dark:border-slate-700 space-y-2 text-xs">
                        <div className="flex justify-between items-center font-mono">
                          <span className="text-[10px] text-gray-400 dark:text-slate-400 uppercase">Base Rate / Pay:</span>
                          <strong className="text-gray-900 dark:text-slate-100 text-sm font-bold">
                            {currency} {staff.baseRate.toLocaleString()}
                            <span className="text-[10px] text-gray-500 dark:text-slate-400 font-normal"> / {staff.type === 'monthly' ? 'mo' : 'day'}</span>
                          </strong>
                        </div>

                        {staff.department && (
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-gray-400 dark:text-slate-400 flex items-center gap-1">
                              <Building2 className="w-3 h-3" /> Dept:
                            </span>
                            <span className="text-slate-700 dark:text-slate-300 font-medium">{staff.department}</span>
                          </div>
                        )}

                        {staff.educationQualifications && (
                          <div className="flex justify-between items-start text-[11px] gap-2">
                            <span className="text-gray-400 dark:text-slate-400 flex items-center gap-1 shrink-0">
                              <GraduationCap className="w-3 h-3" /> Qualifications:
                            </span>
                            <span className="text-slate-700 dark:text-slate-300 font-medium text-right line-clamp-1" title={staff.educationQualifications}>
                              {staff.educationQualifications}
                            </span>
                          </div>
                        )}

                        {staff.nextOfKinName && (
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-gray-400 dark:text-slate-400 flex items-center gap-1">
                              <Heart className="w-3 h-3 text-rose-500" /> Next of Kin:
                            </span>
                            <span className="text-slate-700 dark:text-slate-300 font-medium">
                              {staff.nextOfKinName} {staff.nextOfKinRelationship ? `(${staff.nextOfKinRelationship})` : ''}
                            </span>
                          </div>
                        )}

                        {staff.phone && staff.phone !== 'N/A' && (
                          <div className="flex justify-between items-center text-[11px] font-mono">
                            <span className="text-gray-400 dark:text-slate-400 flex items-center gap-1">
                              <Phone className="w-3 h-3" /> Contact:
                            </span>
                            <span className="text-slate-600 dark:text-slate-400">{staff.phone}</span>
                          </div>
                        )}

                        {lastPaid && (
                          <div className="pt-1 border-t border-slate-200/60 dark:border-slate-700/60 flex justify-between items-center text-[10px]">
                            <span className="text-gray-400 dark:text-slate-400">Last Payout:</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-mono font-bold">
                              {lastPaid.date} ({currency} {lastPaid.amount.toLocaleString()})
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom Actions: Dossier, Edit & Process Payout */}
                    <div className="flex justify-between items-center pt-3 border-t border-gray-100 dark:border-slate-700 gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setViewDossierModal({ isOpen: true, staff })}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-semibold cursor-pointer flex items-center gap-1 transition-colors"
                          title="View complete staff file & credentials dossier"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Dossier
                        </button>
                        <span className="text-gray-300 dark:text-slate-600">|</span>
                        <button
                          type="button"
                          onClick={() => setEditStaffModal({
                            isOpen: true,
                            staff,
                            name: staff.name,
                            role: staff.role,
                            type: staff.type,
                            baseRate: staff.baseRate.toString(),
                            phone: staff.phone || '',
                            department: staff.department || '',
                            status: staff.status || 'active',
                            nationalId: staff.nationalId || '',
                            dob: staff.dob || '',
                            homeAddress: staff.homeAddress || '',
                            educationQualifications: staff.educationQualifications || '',
                            professionalRegistrationNumber: staff.professionalRegistrationNumber || '',
                            nextOfKinName: staff.nextOfKinName || '',
                            nextOfKinRelationship: staff.nextOfKinRelationship || 'Spouse',
                            nextOfKinPhone: staff.nextOfKinPhone || '',
                            email: staff.email || ''
                          })}
                          className="text-xs text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200 font-semibold cursor-pointer flex items-center gap-1 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                      </div>

                      {staff.type === 'monthly' ? (
                        <button
                          type="button"
                          onClick={() => setMonthlySalaryModal({
                            isOpen: true,
                            staff,
                            customAmount: staff.baseRate.toString(),
                            monthRef: new Date().toLocaleString('default', { month: 'long', year: 'numeric' }),
                            paymentMethod: 'Bank Transfer',
                            bonusAmount: '',
                            deductionAmount: '',
                            notes: '',
                            updateDefaultRate: false
                          })}
                          className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-2xs cursor-pointer flex items-center gap-1.5 transition-all"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          Disburse Salary
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setLocumModal({
                            isOpen: true,
                            staff,
                            daysWorked: '1',
                            customRate: staff.baseRate.toString(),
                            paymentMethod: 'Cash',
                            shiftDate: new Date().toISOString().slice(0, 10),
                            notes: '',
                            updateDefaultRate: false
                          })}
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-2xs cursor-pointer flex items-center gap-1.5 transition-all"
                        >
                          <Coins className="w-3.5 h-3.5" />
                          Process Locum Shift
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: PROCESS SALARIES & BATCH PAYROLL WORKSPACE */}
      {activeSubTab === 'process' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200/80 dark:border-slate-700 p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-gray-100 dark:border-slate-700 pb-4">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
                <Wallet className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                Process & Disburse Salaries
              </h3>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                Execute batch or individual monthly salary disbursements and log ledger transactions
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSelectAll}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                {selectedStaffIds.length === staffMembers.filter(s => s.type === 'monthly').length ? 'Deselect All' : 'Select All Salaried'}
              </button>
            </div>
          </div>

          <form onSubmit={handleBatchProcessSalaries} className="space-y-4">
            {/* Batch Controls: Period & Payment Method */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-purple-50/50 dark:bg-purple-950/30 rounded-2xl border border-purple-100 dark:border-purple-900/50">
              <div>
                <label className="block text-xs font-bold text-purple-900 dark:text-purple-200 mb-1">
                  Payroll Reference Period *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. August 2026 Salary"
                  value={batchMonthRef}
                  onChange={(e) => setBatchMonthRef(e.target.value)}
                  className="w-full p-2 text-xs border border-purple-200 dark:border-purple-800 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-purple-900 dark:text-purple-200 mb-1">
                  Disbursement Payment Method
                </label>
                <select
                  value={batchPaymentMethod}
                  onChange={(e) => setBatchPaymentMethod(e.target.value)}
                  className="w-full p-2 text-xs border border-purple-200 dark:border-purple-800 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 font-medium"
                >
                  <option value="Bank Transfer">Direct Bank Transfer</option>
                  <option value="Cash">Cash Payout</option>
                  <option value="Airtel Money">Airtel Money</option>
                  <option value="TNM Mpamba">TNM Mpamba</option>
                  <option value="Microfinance Insurance">Microfinance Insurance / SACCO</option>
                  <option value="Cheque">Corporate Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-purple-900 dark:text-purple-200 mb-1">
                  Selected Batch Total
                </label>
                <div className="p-2 bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-800 rounded-xl font-mono font-bold text-purple-700 dark:text-purple-300 text-sm">
                  {currency} {(() => {
                    const sel = staffMembers.filter(s => selectedStaffIds.includes(s.id));
                    const total = sel.reduce((sum, s) => {
                      const adj = batchAdjustments[s.id] || { bonus: 0, deduction: 0 };
                      const base = adj.customAmount !== undefined ? adj.customAmount : s.baseRate;
                      return sum + Math.max(0, base + (adj.bonus || 0) - (adj.deduction || 0));
                    }, 0);
                    return total.toLocaleString();
                  })()}
                </div>
              </div>
            </div>

            {/* Staff Disbursement Table */}
            <div className="overflow-x-auto border border-gray-200 dark:border-slate-700 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 uppercase font-mono text-[10px]">
                  <tr>
                    <th className="p-3 w-10 text-center">Include</th>
                    <th className="p-3">Staff Member</th>
                    <th className="p-3">Role / Dept</th>
                    <th className="p-3">Type</th>
                    <th className="p-3 text-right">Base Rate</th>
                    <th className="p-3 text-right">Bonus / Allowance</th>
                    <th className="p-3 text-right">Deductions</th>
                    <th className="p-3 text-right font-bold">Net Payout</th>
                    <th className="p-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-700 font-sans">
                  {staffMembers.map((staff) => {
                    const isSelected = selectedStaffIds.includes(staff.id);
                    const adj = batchAdjustments[staff.id] || { bonus: 0, deduction: 0 };
                    const base = adj.customAmount !== undefined ? adj.customAmount : staff.baseRate;
                    const net = Math.max(0, base + (adj.bonus || 0) - (adj.deduction || 0));

                    return (
                      <tr 
                        key={staff.id} 
                        className={`hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors ${
                          isSelected ? 'bg-purple-50/20 dark:bg-purple-950/20' : ''
                        }`}
                      >
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleStaffSelection(staff.id)}
                            className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 cursor-pointer"
                          />
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-gray-900 dark:text-slate-100">{staff.name}</div>
                          <span className="text-[10px] font-mono text-gray-400 dark:text-slate-500">{staff.id}</span>
                        </td>
                        <td className="p-3">
                          <div className="text-gray-800 dark:text-slate-200 font-medium">{staff.role}</div>
                          <div className="text-[10px] text-gray-400 dark:text-slate-400">{staff.department || 'General'}</div>
                        </td>
                        <td className="p-3">
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                            staff.type === 'monthly'
                              ? 'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300'
                              : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                          }`}>
                            {staff.type === 'monthly' ? 'Monthly' : 'Locum'}
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono font-semibold text-gray-900 dark:text-slate-100">
                          {currency} {base.toLocaleString()}
                        </td>
                        <td className="p-3 text-right font-mono">
                          <input
                            type="number"
                            placeholder="0"
                            value={adj.bonus || ''}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              setBatchAdjustments(prev => ({
                                ...prev,
                                [staff.id]: { ...prev[staff.id], bonus: val, deduction: prev[staff.id]?.deduction || 0 }
                              }));
                            }}
                            className="w-20 p-1 text-right text-xs border border-gray-200 dark:border-slate-700 rounded bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-200 font-mono"
                          />
                        </td>
                        <td className="p-3 text-right font-mono">
                          <input
                            type="number"
                            placeholder="0"
                            value={adj.deduction || ''}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              setBatchAdjustments(prev => ({
                                ...prev,
                                [staff.id]: { ...prev[staff.id], deduction: val, bonus: prev[staff.id]?.bonus || 0 }
                              }));
                            }}
                            className="w-20 p-1 text-right text-xs border border-gray-200 dark:border-slate-700 rounded bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-200 font-mono"
                          />
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-purple-700 dark:text-purple-400">
                          {currency} {net.toLocaleString()}
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              if (staff.type === 'monthly') {
                                setMonthlySalaryModal({
                                  isOpen: true,
                                  staff,
                                  customAmount: base.toString(),
                                  monthRef: batchMonthRef,
                                  paymentMethod: batchPaymentMethod,
                                  bonusAmount: (adj.bonus || 0).toString(),
                                  deductionAmount: (adj.deduction || 0).toString(),
                                  notes: '',
                                  updateDefaultRate: false
                                });
                              } else {
                                setLocumModal({
                                  isOpen: true,
                                  staff,
                                  daysWorked: '1',
                                  customRate: staff.baseRate.toString(),
                                  paymentMethod: batchPaymentMethod,
                                  shiftDate: new Date().toISOString().slice(0, 10),
                                  notes: '',
                                  updateDefaultRate: false
                                });
                              }
                            }}
                            className="px-2.5 py-1 bg-slate-100 dark:bg-slate-700 hover:bg-purple-100 text-purple-700 dark:text-purple-300 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                          >
                            Single Payout ↗
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Bottom Actions */}
            <div className="flex justify-between items-center pt-3">
              <span className="text-xs text-gray-500 dark:text-slate-400 font-medium">
                {selectedStaffIds.length} staff member(s) selected for disbursement
              </span>
              <button
                type="submit"
                disabled={selectedStaffIds.length === 0}
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer flex items-center gap-2 transition-all"
              >
                <Wallet className="w-4 h-4" />
                <span>Disburse Selected Salaries ({selectedStaffIds.length})</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIEW 3: SALARY DISBURSEMENT HISTORY & AUDIT LOG */}
      {activeSubTab === 'history' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200/80 dark:border-slate-700 p-6 shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-gray-100 dark:border-slate-700 pb-3">
            <div>
              <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base flex items-center gap-2">
                <Receipt className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                Salary & Locum Disbursement Audit Log
              </h3>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                Financial transaction ledger entries recorded under the Salary expense category
              </p>
            </div>
          </div>

          <div className="overflow-x-auto border border-gray-200 dark:border-slate-700 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 uppercase font-mono text-[10px]">
                <tr>
                  <th className="p-3">Ref ID</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Staff / Payee</th>
                  <th className="p-3">Salary Type</th>
                  <th className="p-3">Description</th>
                  <th className="p-3 text-right">Amount Disbursed</th>
                  <th className="p-3 text-center">Payslip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-700 font-sans">
                {salaryTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-gray-400 dark:text-slate-500 italic">
                      No salary or locum disbursements have been logged yet. Use the "Process Salaries" button to disburse payroll.
                    </td>
                  </tr>
                ) : (
                  salaryTransactions.slice().reverse().map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors font-mono">
                      <td className="p-3 font-bold text-slate-700 dark:text-slate-300">{tx.id}</td>
                      <td className="p-3 text-gray-500 dark:text-slate-400 whitespace-nowrap">{tx.date}</td>
                      <td className="p-3 font-sans font-semibold text-gray-900 dark:text-slate-100">
                        {tx.staffName || tx.description.split(':')[1]?.split('(')[0]?.trim() || 'Staff Member'}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          tx.salaryType === 'locum_daily'
                            ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                            : 'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300'
                        }`}>
                          {tx.salaryType === 'locum_daily' ? 'Locum Shift' : 'Monthly Salary'}
                        </span>
                      </td>
                      <td className="p-3 font-sans text-gray-700 dark:text-slate-300 max-w-md truncate">
                        {tx.description}
                      </td>
                      <td className="p-3 text-right font-bold text-rose-700 dark:text-rose-400 whitespace-nowrap">
                        - {currency} {tx.amount.toLocaleString()}
                      </td>
                      <td className="p-3 text-center">
                        <button
                          type="button"
                          onClick={() => setPayslipModal({
                            isOpen: true,
                            staffName: tx.staffName || tx.description.split(':')[1]?.split('(')[0]?.trim() || 'Staff Member',
                            role: tx.salaryType === 'locum_daily' ? 'Locum Officer' : 'Salaried Staff',
                            monthRef: tx.date,
                            baseAmount: tx.amount,
                            bonus: 0,
                            deduction: 0,
                            netAmount: tx.amount,
                            date: tx.date,
                            paymentMethod: tx.paymentMethod || 'Bank Transfer',
                            referenceId: tx.id
                          })}
                          className="px-2.5 py-1 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-bold rounded-lg text-[10px] transition-colors cursor-pointer flex items-center gap-1 mx-auto"
                        >
                          <Printer className="w-3 h-3" />
                          Payslip
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: ADD STAFF MEMBER */}
      {isAddStaffOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-100 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150 my-auto">
            {/* Modal Header */}
            <div className="flex justify-between items-center border-b border-gray-100 dark:border-slate-700 p-5 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Register New Staff Member</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">Capture employee credentials, personal identity, and payroll profile</p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => {
                  setNewStaffError('');
                  setIsAddStaffOpen(false);
                }} 
                className="text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleAddStaffSubmit} className="overflow-y-auto p-5 space-y-5 text-xs">
              {newStaffError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>{newStaffError}</span>
                </div>
              )}

              {/* Section 1: Personal & Identification Information */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 pb-1 border-b border-gray-100 dark:border-slate-700">
                  <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <h4 className="font-bold text-gray-800 dark:text-slate-200 uppercase text-[11px] tracking-wider">
                    1. Personal Identity & Identification
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Full Legal Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Chimwemwe Banda"
                      value={newStaffName}
                      onChange={(e) => setNewStaffName(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-medium focus:outline-blue-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block font-bold text-slate-700 dark:text-slate-300">
                        National ID Number <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.2 bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 rounded">
                        Mandatory
                      </span>
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="e.g. MW-82910488 or A1234567"
                      value={newStaffNationalId}
                      onChange={(e) => setNewStaffNationalId(e.target.value)}
                      className="w-full border border-blue-300 dark:border-blue-700 rounded-xl p-2.5 bg-blue-50/40 dark:bg-slate-900 text-gray-900 dark:text-slate-100 font-mono font-bold focus:outline-blue-500 placeholder:font-normal placeholder:text-gray-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Date of Birth (DOB)
                    </label>
                    <input
                      type="date"
                      value={newStaffDob}
                      onChange={(e) => setNewStaffDob(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono focus:outline-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. +265 888 123 456"
                      value={newStaffPhone}
                      onChange={(e) => setNewStaffPhone(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono focus:outline-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. staff@clinic.mw"
                      value={newStaffEmail}
                      onChange={(e) => setNewStaffEmail(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Home / Residential Address
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Area 25 Sector 4, Plot 112, Lilongwe"
                    value={newStaffHomeAddress}
                    onChange={(e) => setNewStaffHomeAddress(e.target.value)}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                  />
                </div>
              </div>

              {/* Section 2: Professional Role & Qualifications */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2 pb-1 border-b border-gray-100 dark:border-slate-700">
                  <GraduationCap className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <h4 className="font-bold text-gray-800 dark:text-slate-200 uppercase text-[11px] tracking-wider">
                    2. Role & Qualifications
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Role / Position Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Medical Officer, Clinical Officer, Nurse"
                      value={newStaffRole}
                      onChange={(e) => setNewStaffRole(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Department
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Outpatient Department, Maternity, Labs"
                      value={newStaffDept}
                      onChange={(e) => setNewStaffDept(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Professional Registration Number
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. MCM-84920, NMCM-10294"
                      value={newStaffProfRegNo}
                      onChange={(e) => setNewStaffProfRegNo(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono focus:outline-blue-500"
                    />
                    <span className="text-[10px] text-gray-400 dark:text-slate-500 mt-0.5 block">
                      Medical/Nursing Council or professional board number
                    </span>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Education Qualifications & Degrees
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. MBBS, BSc Nursing, Diploma in Clinical Medicine"
                      value={newStaffEducation}
                      onChange={(e) => setNewStaffEducation(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Next of Kin Information */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2 pb-1 border-b border-gray-100 dark:border-slate-700">
                  <Heart className="w-4 h-4 text-rose-500" />
                  <h4 className="font-bold text-gray-800 dark:text-slate-200 uppercase text-[11px] tracking-wider">
                    3. Next of Kin (Emergency Contact)
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Next of Kin Full Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Grace Banda"
                      value={newStaffNextOfKinName}
                      onChange={(e) => setNewStaffNextOfKinName(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Relationship
                    </label>
                    <select
                      value={newStaffNextOfKinRelationship}
                      onChange={(e) => setNewStaffNextOfKinRelationship(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                    >
                      <option value="Spouse">Spouse</option>
                      <option value="Parent">Parent</option>
                      <option value="Child">Child</option>
                      <option value="Sibling">Sibling</option>
                      <option value="Guardian">Guardian</option>
                      <option value="Relative">Relative</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Next of Kin Phone
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. +265 999 876 543"
                      value={newStaffNextOfKinPhone}
                      onChange={(e) => setNewStaffNextOfKinPhone(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono focus:outline-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Employment Type & Compensation */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2 pb-1 border-b border-gray-100 dark:border-slate-700">
                  <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h4 className="font-bold text-gray-800 dark:text-slate-200 uppercase text-[11px] tracking-wider">
                    4. Employment & Compensation Rate
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Employment Contract Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={newStaffType}
                      onChange={(e) => setNewStaffType(e.target.value as any)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-medium focus:outline-blue-500"
                    >
                      <option value="monthly">Monthly Salaried Employee</option>
                      <option value="locum_daily">Locum Daily Shift Rate</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Base Pay Rate ({currency} / {newStaffType === 'monthly' ? 'month' : 'day'}) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      required
                      placeholder={newStaffType === 'monthly' ? 'e.g. 550000' : 'e.g. 35000'}
                      value={newStaffBaseRate}
                      onChange={(e) => setNewStaffBaseRate(e.target.value)}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold focus:outline-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Footer / Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => {
                    setNewStaffError('');
                    setIsAddStaffOpen(false);
                  }}
                  className="px-4 py-2.5 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Save & Register Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT STAFF MEMBER */}
      {editStaffModal.isOpen && editStaffModal.staff && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-100 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150 my-auto">
            {/* Header */}
            <div className="flex justify-between items-center border-b border-gray-100 dark:border-slate-700 p-5 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Edit Staff Member File</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400 font-mono">Employee ID: {editStaffModal.staff.id}</p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setEditStaffModal({ ...editStaffModal, isOpen: false })} 
                className="text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleEditStaffSubmit} className="overflow-y-auto p-5 space-y-5 text-xs">
              {/* Section 1: Personal & Identification */}
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-1 border-b border-gray-100 dark:border-slate-700">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <h4 className="font-bold text-gray-800 dark:text-slate-200 uppercase text-[11px] tracking-wider">
                      1. Personal Identity & Identification
                    </h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[11px] text-gray-500 dark:text-slate-400 font-semibold">Roster Status:</label>
                    <select
                      value={editStaffModal.status}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, status: e.target.value as 'active' | 'inactive' })}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        editStaffModal.status === 'active' 
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                          : 'bg-rose-100 text-rose-800 border border-rose-300'
                      }`}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Full Legal Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editStaffModal.name}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, name: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-medium focus:outline-blue-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block font-bold text-slate-700 dark:text-slate-300">
                        National ID Number <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.2 bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 rounded">
                        Mandatory
                      </span>
                    </div>
                    <input
                      type="text"
                      required
                      value={editStaffModal.nationalId}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, nationalId: e.target.value })}
                      className="w-full border border-blue-300 dark:border-blue-700 rounded-xl p-2.5 bg-blue-50/40 dark:bg-slate-900 text-gray-900 dark:text-slate-100 font-mono font-bold focus:outline-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Date of Birth (DOB)
                    </label>
                    <input
                      type="date"
                      value={editStaffModal.dob}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, dob: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono focus:outline-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={editStaffModal.phone}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, phone: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono focus:outline-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={editStaffModal.email}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, email: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Home / Residential Address
                  </label>
                  <input
                    type="text"
                    value={editStaffModal.homeAddress}
                    onChange={(e) => setEditStaffModal({ ...editStaffModal, homeAddress: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                  />
                </div>
              </div>

              {/* Section 2: Role & Qualifications */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2 pb-1 border-b border-gray-100 dark:border-slate-700">
                  <GraduationCap className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <h4 className="font-bold text-gray-800 dark:text-slate-200 uppercase text-[11px] tracking-wider">
                    2. Role & Qualifications
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Role Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editStaffModal.role}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, role: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Department
                    </label>
                    <input
                      type="text"
                      value={editStaffModal.department}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, department: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Professional Registration Number
                    </label>
                    <input
                      type="text"
                      value={editStaffModal.professionalRegistrationNumber}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, professionalRegistrationNumber: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono focus:outline-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Education Qualifications & Degrees
                    </label>
                    <input
                      type="text"
                      value={editStaffModal.educationQualifications}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, educationQualifications: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Next of Kin */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2 pb-1 border-b border-gray-100 dark:border-slate-700">
                  <Heart className="w-4 h-4 text-rose-500" />
                  <h4 className="font-bold text-gray-800 dark:text-slate-200 uppercase text-[11px] tracking-wider">
                    3. Next of Kin (Emergency Contact)
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Next of Kin Name
                    </label>
                    <input
                      type="text"
                      value={editStaffModal.nextOfKinName}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, nextOfKinName: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Relationship
                    </label>
                    <select
                      value={editStaffModal.nextOfKinRelationship}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, nextOfKinRelationship: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 focus:outline-blue-500"
                    >
                      <option value="Spouse">Spouse</option>
                      <option value="Parent">Parent</option>
                      <option value="Child">Child</option>
                      <option value="Sibling">Sibling</option>
                      <option value="Guardian">Guardian</option>
                      <option value="Relative">Relative</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Next of Kin Phone
                    </label>
                    <input
                      type="tel"
                      value={editStaffModal.nextOfKinPhone}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, nextOfKinPhone: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono focus:outline-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Pay Rate & Employment Type */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2 pb-1 border-b border-gray-100 dark:border-slate-700">
                  <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h4 className="font-bold text-gray-800 dark:text-slate-200 uppercase text-[11px] tracking-wider">
                    4. Employment & Compensation Rate
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Type</label>
                    <select
                      value={editStaffModal.type}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, type: e.target.value as any })}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono focus:outline-blue-500"
                    >
                      <option value="monthly">Monthly Salaried</option>
                      <option value="locum_daily">Locum Daily Rate</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Base Pay Rate ({currency} / {editStaffModal.type === 'monthly' ? 'month' : 'day'}) *
                    </label>
                    <input
                      type="number"
                      required
                      value={editStaffModal.baseRate}
                      onChange={(e) => setEditStaffModal({ ...editStaffModal, baseRate: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold focus:outline-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditStaffModal({ ...editStaffModal, isOpen: false })}
                  className="px-4 py-2.5 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Update Information
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VIEW FULL STAFF DOSSIER / PROFILE */}
      {viewDossierModal.isOpen && viewDossierModal.staff && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-100 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150 my-auto">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-6 rounded-t-2xl relative shrink-0">
              <button 
                type="button" 
                onClick={() => setViewDossierModal({ isOpen: false, staff: null })} 
                className="absolute right-4 top-4 text-white/80 hover:text-white cursor-pointer p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm text-white flex items-center justify-center text-xl font-bold border border-white/30 shadow-inner shrink-0">
                  {viewDossierModal.staff.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xl font-bold text-white leading-tight">
                      {viewDossierModal.staff.name}
                    </h3>
                    <span className="text-xs font-mono bg-white/20 text-white px-2 py-0.5 rounded-md font-semibold">
                      {viewDossierModal.staff.id}
                    </span>
                  </div>
                  <p className="text-blue-100 text-sm font-medium flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4" />
                    {viewDossierModal.staff.role} • {viewDossierModal.staff.department || 'Outpatient Department'}
                  </p>
                  <div className="flex items-center gap-2 pt-1 flex-wrap">
                    <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded ${
                      viewDossierModal.staff.type === 'monthly'
                        ? 'bg-purple-200 text-purple-900'
                        : 'bg-amber-200 text-amber-900'
                    }`}>
                      {viewDossierModal.staff.type === 'monthly' ? '💼 Monthly Salaried' : '⏱️ Locum Daily Rate'}
                    </span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                      viewDossierModal.staff.status === 'inactive'
                        ? 'bg-rose-200 text-rose-900'
                        : 'bg-emerald-200 text-emerald-900'
                    }`}>
                      {viewDossierModal.staff.status === 'inactive' ? 'Inactive' : 'Active Employee'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Dossier Content */}
            <div className="overflow-y-auto p-6 space-y-6 text-xs font-sans">
              {/* Grid of Key Dossier Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* National ID Card */}
                <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-700 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400 font-bold text-[11px] uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4" />
                    National ID (Official)
                  </div>
                  <p className="text-base font-mono font-bold text-gray-900 dark:text-slate-100">
                    {viewDossierModal.staff.nationalId || <span className="text-gray-400 text-xs italic font-normal">Not Provided</span>}
                  </p>
                  <span className="text-[10px] text-gray-400 dark:text-slate-500 block">Verified National ID document</span>
                </div>

                {/* Professional Board Reg No */}
                <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-700 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold text-[11px] uppercase tracking-wider">
                    <Award className="w-4 h-4" />
                    Professional Reg. Number
                  </div>
                  <p className="text-base font-mono font-bold text-gray-900 dark:text-slate-100">
                    {viewDossierModal.staff.professionalRegistrationNumber || <span className="text-gray-400 text-xs italic font-normal">N/A (Unregistered or General)</span>}
                  </p>
                  <span className="text-[10px] text-gray-400 dark:text-slate-500 block">Practicing License / Medical Council Registration</span>
                </div>
              </div>

              {/* Personal & Contact Details */}
              <div className="space-y-3">
                <h4 className="font-bold text-gray-900 dark:text-slate-100 text-sm border-b border-gray-100 dark:border-slate-700 pb-2 flex items-center gap-2">
                  <Home className="w-4 h-4 text-blue-600" />
                  Personal Information & Residence
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-gray-400 dark:text-slate-400 block text-[10px] uppercase font-bold">Date of Birth (DOB)</span>
                    <strong className="text-gray-900 dark:text-slate-100 text-xs font-mono">
                      {viewDossierModal.staff.dob || 'Not specified'}
                    </strong>
                  </div>

                  <div className="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-gray-400 dark:text-slate-400 block text-[10px] uppercase font-bold">Home Address</span>
                    <strong className="text-gray-900 dark:text-slate-100 text-xs">
                      {viewDossierModal.staff.homeAddress || 'No home address on file'}
                    </strong>
                  </div>

                  <div className="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-gray-400 dark:text-slate-400 block text-[10px] uppercase font-bold">Phone Contact</span>
                    <strong className="text-gray-900 dark:text-slate-100 text-xs font-mono">
                      {viewDossierModal.staff.phone || 'N/A'}
                    </strong>
                  </div>

                  <div className="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-gray-400 dark:text-slate-400 block text-[10px] uppercase font-bold">Email Address</span>
                    <strong className="text-gray-900 dark:text-slate-100 text-xs">
                      {viewDossierModal.staff.email || 'N/A'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Education & Qualifications */}
              <div className="space-y-3">
                <h4 className="font-bold text-gray-900 dark:text-slate-100 text-sm border-b border-gray-100 dark:border-slate-700 pb-2 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-purple-600" />
                  Education & Academic Credentials
                </h4>
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-100 dark:border-slate-800">
                  <p className="text-gray-800 dark:text-slate-200 font-medium leading-relaxed">
                    {viewDossierModal.staff.educationQualifications || 'No formal qualifications logged in system.'}
                  </p>
                </div>
              </div>

              {/* Next of Kin */}
              <div className="space-y-3">
                <h4 className="font-bold text-gray-900 dark:text-slate-100 text-sm border-b border-gray-100 dark:border-slate-700 pb-2 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-rose-500" />
                  Next of Kin (Emergency Notification)
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-rose-50/40 dark:bg-rose-950/20 rounded-xl border border-rose-100 dark:border-rose-900/40">
                    <span className="text-rose-600 dark:text-rose-400 block text-[10px] uppercase font-bold">Kin Name</span>
                    <strong className="text-gray-900 dark:text-slate-100 text-xs">
                      {viewDossierModal.staff.nextOfKinName || 'Not recorded'}
                    </strong>
                  </div>

                  <div className="p-3 bg-rose-50/40 dark:bg-rose-950/20 rounded-xl border border-rose-100 dark:border-rose-900/40">
                    <span className="text-rose-600 dark:text-rose-400 block text-[10px] uppercase font-bold">Relationship</span>
                    <strong className="text-gray-900 dark:text-slate-100 text-xs">
                      {viewDossierModal.staff.nextOfKinRelationship || 'N/A'}
                    </strong>
                  </div>

                  <div className="p-3 bg-rose-50/40 dark:bg-rose-950/20 rounded-xl border border-rose-100 dark:border-rose-900/40">
                    <span className="text-rose-600 dark:text-rose-400 block text-[10px] uppercase font-bold">Emergency Phone</span>
                    <strong className="text-gray-900 dark:text-slate-100 text-xs font-mono">
                      {viewDossierModal.staff.nextOfKinPhone || 'N/A'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Compensation Summary */}
              <div className="space-y-3">
                <h4 className="font-bold text-gray-900 dark:text-slate-100 text-sm border-b border-gray-100 dark:border-slate-700 pb-2 flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-emerald-600" />
                  Payroll & Compensation Summary
                </h4>

                <div className="p-4 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 flex justify-between items-center flex-wrap gap-3">
                  <div>
                    <span className="text-xs text-emerald-800 dark:text-emerald-300 font-bold block">
                      Contracted Base Rate:
                    </span>
                    <span className="text-xl font-bold font-mono text-emerald-900 dark:text-emerald-100">
                      {currency} {viewDossierModal.staff.baseRate.toLocaleString()}
                    </span>
                    <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium"> / {viewDossierModal.staff.type === 'monthly' ? 'month' : 'daily shift'}</span>
                  </div>

                  {lastPaidMap[viewDossierModal.staff.id] && (
                    <div className="text-right">
                      <span className="text-[10px] text-gray-500 dark:text-slate-400 uppercase font-bold block">Last Payout</span>
                      <span className="text-sm font-mono font-bold text-emerald-700 dark:text-emerald-300">
                        {lastPaidMap[viewDossierModal.staff.id].date}
                      </span>
                      <span className="text-xs text-gray-600 dark:text-slate-300 block">
                        {currency} {lastPaidMap[viewDossierModal.staff.id].amount.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Dossier Footer */}
            <div className="p-5 border-t border-gray-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 rounded-b-2xl flex justify-between items-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  const staffToEdit = viewDossierModal.staff;
                  setViewDossierModal({ isOpen: false, staff: null });
                  if (staffToEdit) {
                    setEditStaffModal({
                      isOpen: true,
                      staff: staffToEdit,
                      name: staffToEdit.name,
                      role: staffToEdit.role,
                      type: staffToEdit.type,
                      baseRate: staffToEdit.baseRate.toString(),
                      phone: staffToEdit.phone || '',
                      department: staffToEdit.department || '',
                      status: staffToEdit.status || 'active',
                      nationalId: staffToEdit.nationalId || '',
                      dob: staffToEdit.dob || '',
                      homeAddress: staffToEdit.homeAddress || '',
                      educationQualifications: staffToEdit.educationQualifications || '',
                      professionalRegistrationNumber: staffToEdit.professionalRegistrationNumber || '',
                      nextOfKinName: staffToEdit.nextOfKinName || '',
                      nextOfKinRelationship: staffToEdit.nextOfKinRelationship || 'Spouse',
                      nextOfKinPhone: staffToEdit.nextOfKinPhone || '',
                      email: staffToEdit.email || ''
                    });
                  }
                }}
                className="px-4 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-200 rounded-xl text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer flex items-center gap-1.5"
              >
                <Edit3 className="w-4 h-4" />
                Edit Staff Information
              </button>

              <button
                type="button"
                onClick={() => setViewDossierModal({ isOpen: false, staff: null })}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: INDIVIDUAL MONTHLY SALARY PAYOUT */}
      {monthlySalaryModal.isOpen && monthlySalaryModal.staff && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-100 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Monthly Salary Disbursement</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">{monthlySalaryModal.staff.name} ({monthlySalaryModal.staff.role})</p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setMonthlySalaryModal({ ...monthlySalaryModal, isOpen: false })} 
                className="text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleMonthlySalarySubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Month Reference *</label>
                  <input
                    type="text"
                    required
                    value={monthlySalaryModal.monthRef}
                    onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, monthRef: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Payment Method</label>
                  <select
                    value={monthlySalaryModal.paymentMethod}
                    onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, paymentMethod: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-medium"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="Airtel Money">Airtel Money</option>
                    <option value="TNM Mpamba">TNM Mpamba</option>
                    <option value="Microfinance Insurance">Microfinance Insurance / SACCO</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Base Salary ({currency}) *</label>
                <input
                  type="number"
                  required
                  value={monthlySalaryModal.customAmount}
                  onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, customAmount: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-emerald-700 dark:text-emerald-400 mb-1">Bonus / Allowance (+)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={monthlySalaryModal.bonusAmount}
                    onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, bonusAmount: e.target.value })}
                    className="w-full border border-emerald-200 dark:border-emerald-800 rounded-xl p-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-rose-700 dark:text-rose-400 mb-1">Deductions (-)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={monthlySalaryModal.deductionAmount}
                    onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, deductionAmount: e.target.value })}
                    className="w-full border border-rose-200 dark:border-rose-800 rounded-xl p-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Payment Notes / Remark</label>
                <input
                  type="text"
                  placeholder="e.g. Cleared via National Bank transfer"
                  value={monthlySalaryModal.notes}
                  onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, notes: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                />
              </div>

              {/* Net Payout preview */}
              <div className="p-3 bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 rounded-xl font-mono flex justify-between items-center text-xs">
                <span className="font-bold text-purple-900 dark:text-purple-200">Net Disbursed Amount:</span>
                <strong className="text-purple-900 dark:text-purple-200 text-base font-bold">
                  {currency} {(() => {
                    const base = parseFloat(monthlySalaryModal.customAmount) || monthlySalaryModal.staff?.baseRate || 0;
                    const bonus = parseFloat(monthlySalaryModal.bonusAmount) || 0;
                    const deduction = parseFloat(monthlySalaryModal.deductionAmount) || 0;
                    const net = Math.max(0, base + bonus - deduction);
                    return net.toLocaleString();
                  })()}
                </strong>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMonthlySalaryModal({ ...monthlySalaryModal, isOpen: false })}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  Confirm & Disburse Payout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: INDIVIDUAL LOCUM SHIFT PAYOUT */}
      {locumModal.isOpen && locumModal.staff && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-100 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 flex items-center justify-center font-bold">
                  <Coins className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Locum Shift Payout</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">{locumModal.staff.name} ({locumModal.staff.role})</p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setLocumModal({ ...locumModal, isOpen: false })} 
                className="text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLocumPayoutSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Number of Days Worked *</label>
                  <input
                    type="number"
                    required
                    min="0.5"
                    step="0.5"
                    value={locumModal.daysWorked}
                    onChange={(e) => setLocumModal({ ...locumModal, daysWorked: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Daily Rate ({currency})</label>
                  <input
                    type="number"
                    value={locumModal.customRate}
                    onChange={(e) => setLocumModal({ ...locumModal, customRate: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Shift / Work Date</label>
                  <input
                    type="date"
                    value={locumModal.shiftDate}
                    onChange={(e) => setLocumModal({ ...locumModal, shiftDate: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Payment Method</label>
                  <select
                    value={locumModal.paymentMethod}
                    onChange={(e) => setLocumModal({ ...locumModal, paymentMethod: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-medium"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Airtel Money">Airtel Money</option>
                    <option value="TNM Mpamba">TNM Mpamba</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Microfinance Insurance">Microfinance Insurance / SACCO</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Shift Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Weekend on-call night shift coverage"
                  value={locumModal.notes}
                  onChange={(e) => setLocumModal({ ...locumModal, notes: e.target.value })}
                  className="w-full border border-gray-200 dark:border-slate-700 rounded-xl p-2 bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100"
                />
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-xl font-mono text-xs flex justify-between items-center">
                <span className="font-bold text-amber-900 dark:text-amber-200">Calculated Total Payout:</span>
                <strong className="text-amber-900 dark:text-amber-200 text-base font-bold">
                  {currency} {(() => {
                    const days = parseFloat(locumModal.daysWorked) || 1;
                    const rate = parseFloat(locumModal.customRate) || locumModal.staff?.baseRate || 0;
                    const tot = days * rate;
                    return (isNaN(tot) ? 0 : tot).toLocaleString();
                  })()}
                </strong>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLocumModal({ ...locumModal, isOpen: false })}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Coins className="w-3.5 h-3.5" />
                  Process Payout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: PRINTABLE SALARY PAYSLIP */}
      {payslipModal && payslipModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-slate-100 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150 print:p-0 print:border-none print:shadow-none">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-700 pb-3 print:hidden">
              <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base">Official Salary Payslip</h3>
              <button 
                type="button" 
                onClick={() => setPayslipModal(null)} 
                className="text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Payslip Document Body */}
            <div className="p-5 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-4 font-sans text-xs">
              <div className="flex justify-between items-start border-b border-slate-200 dark:border-slate-700 pb-3">
                <div>
                  <h4 className="font-bold text-gray-900 dark:text-slate-100 text-sm">{clinicSettings?.clinicName || 'MediCore OPD Clinic'}</h4>
                  <p className="text-[10px] text-gray-500 dark:text-slate-400">{clinicSettings?.clinicAddress || 'Lilongwe, Malawi'}</p>
                </div>
                <div className="text-right font-mono">
                  <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded font-bold uppercase text-[9px] block">
                    SALARY PAYSLIP
                  </span>
                  <span className="text-[10px] text-gray-400 block mt-0.5">{payslipModal.referenceId || 'PAY-REF'}</span>
                </div>
              </div>

              {/* Employee Info */}
              <div className="grid grid-cols-2 gap-2 p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase block">Employee Name</span>
                  <strong className="text-gray-900 dark:text-slate-100 text-xs">{payslipModal.staffName}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 uppercase block">Designation / Role</span>
                  <span className="text-gray-800 dark:text-slate-200 font-semibold">{payslipModal.role}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 uppercase block">Department</span>
                  <span className="text-gray-700 dark:text-slate-300">{payslipModal.department || 'Outpatient'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 uppercase block">Pay Period</span>
                  <span className="text-gray-700 dark:text-slate-300 font-mono font-medium">{payslipModal.monthRef}</span>
                </div>
              </div>

              {/* Breakdown */}
              <div className="space-y-1.5 font-mono text-xs">
                <div className="flex justify-between text-gray-700 dark:text-slate-300">
                  <span>Base Earnings:</span>
                  <span>{currency} {payslipModal.baseAmount.toLocaleString()}</span>
                </div>
                {payslipModal.bonus > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>+ Allowances / Bonus:</span>
                    <span>+{currency} {payslipModal.bonus.toLocaleString()}</span>
                  </div>
                )}
                {payslipModal.deduction > 0 && (
                  <div className="flex justify-between text-rose-700 dark:text-rose-400">
                    <span>- Statutory / Other Deductions:</span>
                    <span>-{currency} {payslipModal.deduction.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-gray-900 dark:text-slate-100 pt-2 border-t border-slate-200 dark:border-slate-700 text-sm">
                  <span>NET PAYABLE DISBURSED:</span>
                  <span className="text-purple-700 dark:text-purple-400">{currency} {payslipModal.netAmount.toLocaleString()}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between text-[10px] text-gray-400">
                <span>Payment Method: {payslipModal.paymentMethod || 'Bank Transfer'}</span>
                <span>Disbursed on: {payslipModal.date}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 print:hidden">
              <button
                type="button"
                onClick={() => setPayslipModal(null)}
                className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Payslip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Staff Master Payroll Register Print Modal */}
      <PayrollRegisterPrintModal
        isOpen={isPayrollPrintOpen}
        onClose={() => setIsPayrollPrintOpen(false)}
        staffMembers={staffMembers}
        transactions={transactions}
        clinicSettings={clinicSettings}
        currency={currency}
      />
    </div>
  );
}
