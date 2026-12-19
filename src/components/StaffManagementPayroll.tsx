import React, { useState, useMemo } from 'react';
import { StaffMember, FinancialTransaction, ClinicSettings } from '../types';
import { toast } from '../lib/toast';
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
        phone: newStaffPhone.trim(),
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
      toast.warning('National ID is mandatory.');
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
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-100 rounded-[12px] flex items-center justify-between shadow-xs animate-fadeIn">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <p className="text-sm font-semibold">{batchSuccessMsg}</p>
          </div>
          <button 
            type="button" 
            onClick={() => setBatchSuccessMsg('')} 
            className="text-emerald-700 hover:text-emerald-900 dark:text-emerald-300 text-xs font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* TOP HEADER WITH THE 3 PRIMARY HR ACTION BUTTONS (Hidden when rendered in full-page header) */}
      {!hideHeaderCard && (
        <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center font-bold shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#1a1d33] dark:text-white tracking-tight flex items-center gap-2">
                  Staff Management and Payroll
                </h2>
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
                  Staff directory, clinical compensation structures, and salary &amp; locum shift payouts
                </p>
              </div>
            </div>
          </div>

          {/* The Core HR Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Button 1: List of Staff Members */}
            <button
              type="button"
              onClick={() => setActiveSubTab('list')}
              className={`px-3.5 py-2 rounded-[10px] text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                activeSubTab === 'list'
                  ? 'bg-[#7c5cf0] text-white shadow-xs'
                  : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] border border-[#d9dcee] dark:border-[#2c3262] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>List of Staff Members ({staffMembers.length})</span>
            </button>

            {/* Button 2: Add Staff Member */}
            <button
              type="button"
              onClick={() => setIsAddStaffOpen(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[10px] text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-2xs"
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
              className="px-3.5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-2xs"
            >
              <Wallet className="w-4 h-4" />
              <span>Process Salaries</span>
            </button>

            {/* Sub-tab 4: Disbursement History */}
            <button
              type="button"
              onClick={() => setActiveSubTab('history')}
              className={`px-3 py-2 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSubTab === 'history'
                  ? 'bg-[#7c5cf0] text-white shadow-xs'
                  : 'bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] border border-[#d9dcee] dark:border-[#2c3262] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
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
              className="px-3 py-2 rounded-[10px] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer bg-[#ede9fe] dark:bg-[#2a1f5c] hover:bg-[#ddd6fe] dark:hover:bg-[#3a2c7c] text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#d9dcee] dark:border-[#3a4180]"
              title="Print Monthly Master Staff Payroll Register"
            >
              <Printer className="w-4 h-4" />
              <span>Print Register</span>
            </button>
          </div>
        </div>
      )}

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-[#151a33] p-4 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs space-y-1">
          <span className="text-[10px] font-bold font-mono text-[#4a5072] dark:text-[#b4bad6] uppercase tracking-wider block">
            Active Staff Directory
          </span>
          <div className="text-xl font-bold font-mono tabular-nums text-[#1a1d33] dark:text-white">
            {staffMembers.length} Members
          </div>
          <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
            {totalSalariedStaff} Salaried • {totalLocumStaff} Locum Daily
          </p>
        </div>

        <div className="bg-white dark:bg-[#151a33] p-4 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs space-y-1">
          <span className="text-[10px] font-bold font-mono text-[#4a5072] dark:text-[#b4bad6] uppercase tracking-wider block">
            Monthly Payroll Budget
          </span>
          <div className="text-xl font-bold font-mono tabular-nums text-[#5b3fd0] dark:text-[#c4b5fd]">
            {currency} {monthlySalaryBudget.toLocaleString()}
          </div>
          <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
            Fixed monthly commitment for salaried staff
          </p>
        </div>

        <div className="bg-white dark:bg-[#151a33] p-4 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs space-y-1">
          <span className="text-[10px] font-bold font-mono text-[#4a5072] dark:text-[#b4bad6] uppercase tracking-wider block">
            Disbursed This Month
          </span>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {currency} {totalSalariesPaidThisMonth.toLocaleString()}
          </div>
          <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
            {salaryTransactions.length} recorded payout events
          </p>
        </div>

        <div className="bg-white dark:bg-[#151a33] p-4 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] shadow-xs space-y-1">
          <span className="text-[10px] font-bold font-mono text-[#4a5072] dark:text-[#b4bad6] uppercase tracking-wider block">
            Locum Daily Rates
          </span>
          <div className="text-xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400">
            {(() => {
              const locums = staffMembers.filter(s => s.type === 'locum_daily');
              if (locums.length === 0) return 'Per Shift';
              const rates = locums.map(s => s.baseRate);
              const minR = Math.min(...rates);
              const maxR = Math.max(...rates);
              return `${currency} ${minR.toLocaleString()}${minR !== maxR ? ` - ${maxR.toLocaleString()}` : ''}`;
            })()}
          </div>
          <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">
            Computed on day/shift completion
          </p>
        </div>
      </div>

      {/* VIEW 1: LIST OF STAFF MEMBERS */}
      {activeSubTab === 'list' && (
        <div className="space-y-4">
          {/* SEARCH & FILTERS BAR */}
          <div className="bg-white dark:bg-[#151a33] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#4a5072] dark:text-[#b4bad6] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search staff by name, role, department, ID, phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] placeholder:text-[#4a5072] dark:placeholder:text-[#b4bad6]/60 focus:outline-[#7c5cf0]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white text-xs cursor-pointer"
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
                className="px-3 py-2 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-medium cursor-pointer focus:outline-[#7c5cf0]"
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
                  className="px-3 py-2 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-medium cursor-pointer focus:outline-[#7c5cf0]"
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
                  className="px-3 py-2 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-medium cursor-pointer focus:outline-[#7c5cf0]"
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
              <div className="col-span-full p-12 bg-white dark:bg-[#151a33] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] text-center space-y-3">
                <Users className="w-10 h-10 text-[#b9bfdc] dark:text-[#3a4180] mx-auto" />
                <h4 className="font-bold text-[#1a1d33] dark:text-white text-sm">No staff members found</h4>
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] max-w-sm mx-auto">
                  Try adjusting your search criteria or register a new staff member to your roster.
                </p>
                <button
                  type="button"
                  onClick={() => setIsAddStaffOpen(true)}
                  className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold shadow-xs cursor-pointer inline-flex items-center gap-1.5"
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
                    className="bg-white dark:bg-[#151a33] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] p-4 space-y-3 shadow-xs hover:border-[#7c5cf0] transition-all font-sans relative flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Row: Name, ID and Type Badge */}
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-bold text-[#1a1d33] dark:text-white text-base leading-tight">
                              {staff.name}
                            </h4>
                            <span className="text-[10px] font-mono tabular-nums text-[#4a5072] dark:text-[#b4bad6] font-semibold">
                              ({staff.id})
                            </span>
                          </div>
                          <p className="text-xs text-[#5b3fd0] dark:text-[#c4b5fd] font-semibold mt-0.5 flex items-center gap-1">
                            <Briefcase className="w-3.5 h-3.5 shrink-0" />
                            {staff.role}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-[6px] uppercase ${
                            staff.type === 'monthly' 
                              ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#d9dcee] dark:border-[#3a4180]' 
                              : 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                          }`}>
                            {staff.type === 'monthly' ? 'Salaried' : 'Locum'}
                          </span>
                          {staff.status === 'inactive' && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 rounded-[6px] border border-rose-200 dark:border-rose-800">
                              Inactive
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Badges Bar: National ID & Professional Reg Number */}
                      <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                        {staff.nationalId ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#d9dcee] dark:border-[#2c3262] rounded-[6px]" title="National Identity Number">
                            <ShieldCheck className="w-3 h-3 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                            ID: {staff.nationalId}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.5 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-400 border border-amber-200 dark:border-amber-800 rounded-[6px]">
                            <AlertCircle className="w-3 h-3" /> No National ID
                          </span>
                        )}

                        {staff.professionalRegistrationNumber && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 rounded-[6px]" title="Professional Registration Number">
                            <Award className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            Reg: {staff.professionalRegistrationNumber}
                          </span>
                        )}
                      </div>

                      {/* Details Box: Base Rate, Dept, Education, Next of Kin, Phone */}
                      <div className="mt-3 p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] space-y-2 text-xs">
                        <div className="flex justify-between items-center font-mono tabular-nums">
                          <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] uppercase">Base Rate / Pay:</span>
                          <strong className="text-[#1a1d33] dark:text-white text-sm font-bold">
                            {currency} {staff.baseRate.toLocaleString()}
                            <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] font-normal"> / {staff.type === 'monthly' ? 'mo' : 'day'}</span>
                          </strong>
                        </div>

                        {staff.department && (
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-[#4a5072] dark:text-[#b4bad6] flex items-center gap-1">
                              <Building2 className="w-3 h-3" /> Dept:
                            </span>
                            <span className="text-[#1a1d33] dark:text-[#e8eaf6] font-medium">{staff.department}</span>
                          </div>
                        )}

                        {staff.educationQualifications && (
                          <div className="flex justify-between items-start text-[11px] gap-2">
                            <span className="text-[#4a5072] dark:text-[#b4bad6] flex items-center gap-1 shrink-0">
                              <GraduationCap className="w-3 h-3" /> Qualifications:
                            </span>
                            <span className="text-[#1a1d33] dark:text-[#e8eaf6] font-medium text-right line-clamp-1" title={staff.educationQualifications}>
                              {staff.educationQualifications}
                            </span>
                          </div>
                        )}

                        {staff.nextOfKinName && (
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-[#4a5072] dark:text-[#b4bad6] flex items-center gap-1">
                              <Heart className="w-3 h-3 text-rose-500" /> Next of Kin:
                            </span>
                            <span className="text-[#1a1d33] dark:text-[#e8eaf6] font-medium">
                              {staff.nextOfKinName} {staff.nextOfKinRelationship ? `(${staff.nextOfKinRelationship})` : ''}
                            </span>
                          </div>
                        )}

                        {staff.phone && staff.phone !== 'N/A' && (
                          <div className="flex justify-between items-center text-[11px] font-mono tabular-nums">
                            <span className="text-[#4a5072] dark:text-[#b4bad6] flex items-center gap-1">
                              <Phone className="w-3 h-3" /> Contact:
                            </span>
                            <span className="text-[#4a5072] dark:text-[#b4bad6]">{staff.phone}</span>
                          </div>
                        )}

                        {lastPaid && (
                          <div className="pt-1.5 border-t border-[#d9dcee] dark:border-[#2c3262] flex justify-between items-center text-[10px]">
                            <span className="text-[#4a5072] dark:text-[#b4bad6]">Last Payout:</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-mono tabular-nums font-bold">
                              {lastPaid.date} ({currency} {lastPaid.amount.toLocaleString()})
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom Actions: Dossier, Edit & Process Payout */}
                    <div className="flex justify-between items-center pt-3 border-t border-[#d9dcee] dark:border-[#2c3262] gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setViewDossierModal({ isOpen: true, staff })}
                          className="text-xs text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline font-semibold cursor-pointer flex items-center gap-1 transition-colors"
                          title="View complete staff file & credentials dossier"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Dossier
                        </button>
                        <span className="text-[#d9dcee] dark:text-[#2c3262]">|</span>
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
                          className="text-xs text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white font-semibold cursor-pointer flex items-center gap-1 transition-colors"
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
                          className="px-3 py-1.5 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs rounded-[10px] shadow-2xs cursor-pointer flex items-center gap-1.5 transition-all"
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
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-[10px] shadow-2xs cursor-pointer flex items-center gap-1.5 transition-all"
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
        <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-[#d9dcee] dark:border-[#2c3262] pb-4">
            <div>
              <h3 className="text-base font-bold text-[#1a1d33] dark:text-white flex items-center gap-2">
                <Wallet className="w-5 h-5 text-[#7c5cf0] dark:text-[#c4b5fd]" />
                Process &amp; Disburse Salaries
              </h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
                Execute batch or individual monthly salary disbursements and log ledger transactions
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSelectAll}
                className="px-3 py-1.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-bold transition-all cursor-pointer"
              >
                {selectedStaffIds.length === staffMembers.filter(s => s.type === 'monthly').length ? 'Deselect All' : 'Select All Salaried'}
              </button>
            </div>
          </div>

          <form onSubmit={handleBatchProcessSalaries} className="space-y-4">
            {/* Batch Controls: Period & Payment Method */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
              <div>
                <label className="block text-xs font-bold text-[#1a1d33] dark:text-white mb-1">
                  Payroll Reference Period *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. August 2026 Salary"
                  value={batchMonthRef}
                  onChange={(e) => setBatchMonthRef(e.target.value)}
                  className="w-full p-2 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] font-medium focus:outline-[#7c5cf0]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1a1d33] dark:text-white mb-1">
                  Disbursement Payment Method
                </label>
                <select
                  value={batchPaymentMethod}
                  onChange={(e) => setBatchPaymentMethod(e.target.value)}
                  className="w-full p-2 text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] font-medium focus:outline-[#7c5cf0]"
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
                <label className="block text-xs font-bold text-[#1a1d33] dark:text-white mb-1">
                  Selected Batch Total
                </label>
                <div className="p-2 bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] font-mono tabular-nums font-bold text-[#5b3fd0] dark:text-[#c4b5fd] text-sm">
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
            <div className="overflow-x-auto border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] uppercase font-mono text-[10px]">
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
                <tbody className="divide-y divide-[#d9dcee] dark:divide-[#2c3262] font-sans">
                  {staffMembers.map((staff) => {
                    const isSelected = selectedStaffIds.includes(staff.id);
                    const adj = batchAdjustments[staff.id] || { bonus: 0, deduction: 0 };
                    const base = adj.customAmount !== undefined ? adj.customAmount : staff.baseRate;
                    const net = Math.max(0, base + (adj.bonus || 0) - (adj.deduction || 0));

                    return (
                      <tr 
                        key={staff.id} 
                        className={`hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] transition-colors ${
                          isSelected ? 'bg-[#ede9fe]/40 dark:bg-[#2a1f5c]/40' : ''
                        }`}
                      >
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleStaffSelection(staff.id)}
                            className="w-4 h-4 rounded accent-[#7c5cf0] cursor-pointer"
                          />
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-[#1a1d33] dark:text-white">{staff.name}</div>
                          <span className="text-[10px] font-mono tabular-nums text-[#4a5072] dark:text-[#b4bad6]">{staff.id}</span>
                        </td>
                        <td className="p-3">
                          <div className="text-[#1a1d33] dark:text-[#e8eaf6] font-medium">{staff.role}</div>
                          <div className="text-[10px] text-[#4a5072] dark:text-[#b4bad6]">{staff.department || 'General'}</div>
                        </td>
                        <td className="p-3">
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-[6px] ${
                            staff.type === 'monthly'
                              ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]'
                              : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                          }`}>
                            {staff.type === 'monthly' ? 'Monthly' : 'Locum'}
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono tabular-nums font-semibold text-[#1a1d33] dark:text-white">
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
                            className="w-20 p-1 text-right text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono tabular-nums focus:outline-[#7c5cf0]"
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
                            className="w-20 p-1 text-right text-xs border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono tabular-nums focus:outline-[#7c5cf0]"
                          />
                        </td>
                        <td className="p-3 text-right font-mono tabular-nums font-bold text-[#5b3fd0] dark:text-[#c4b5fd]">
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
                            className="px-2.5 py-1 bg-[#ede9fe] dark:bg-[#2a1f5c] hover:bg-[#ddd6fe] dark:hover:bg-[#3a2c7c] text-[#5b3fd0] dark:text-[#c4b5fd] font-bold rounded-[8px] text-[11px] transition-colors cursor-pointer"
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
              <span className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-medium font-mono tabular-nums">
                {selectedStaffIds.length} staff member(s) selected for disbursement
              </span>
              <button
                type="submit"
                disabled={selectedStaffIds.length === 0}
                className="px-5 py-2.5 bg-[#7c5cf0] hover:bg-[#6a48e0] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs rounded-[10px] shadow-xs cursor-pointer flex items-center gap-2 transition-all"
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
        <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] p-6 shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] pb-3">
            <div>
              <h3 className="font-bold text-[#1a1d33] dark:text-white text-base flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#7c5cf0] dark:text-[#c4b5fd]" />
                Salary &amp; Locum Disbursement Audit Log
              </h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
                Financial transaction ledger entries recorded under the Salary expense category
              </p>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] uppercase font-mono text-[10px]">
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
              <tbody className="divide-y divide-[#d9dcee] dark:divide-[#2c3262] font-sans">
                {salaryTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-[#4a5072] dark:text-[#b4bad6] italic">
                      No salary or locum disbursements have been logged yet. Use the &ldquo;Process Salaries&rdquo; button to disburse payroll.
                    </td>
                  </tr>
                ) : (
                  salaryTransactions.slice().reverse().map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] transition-colors font-mono tabular-nums">
                      <td className="p-3 font-bold text-[#5b3fd0] dark:text-[#c4b5fd]">{tx.id}</td>
                      <td className="p-3 text-[#4a5072] dark:text-[#b4bad6] whitespace-nowrap">{tx.date}</td>
                      <td className="p-3 font-sans font-semibold text-[#1a1d33] dark:text-white">
                        {tx.staffName || tx.description.split(':')[1]?.split('(')[0]?.trim() || 'Staff Member'}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-[6px] text-[10px] font-bold uppercase ${
                          tx.salaryType === 'locum_daily'
                            ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                            : 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]'
                        }`}>
                          {tx.salaryType === 'locum_daily' ? 'Locum Shift' : 'Monthly Salary'}
                        </span>
                      </td>
                      <td className="p-3 font-sans text-[#1a1d33] dark:text-[#e8eaf6] max-w-md truncate">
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
                          className="px-2.5 py-1 bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:bg-[#ede9fe] dark:hover:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#d9dcee] dark:border-[#3a4180] font-bold rounded-[8px] text-[10px] transition-colors cursor-pointer flex items-center gap-1 mx-auto"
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
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-5xl w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible flex flex-col shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-white text-sm sm:text-base leading-tight">Register New Staff Member</h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">Capture employee credentials, personal identity, and payroll profile</p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => {
                  setNewStaffError('');
                  setIsAddStaffOpen(false);
                }} 
                className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer p-1 rounded-[8px] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleAddStaffSubmit} className="px-5 py-3.5 space-y-3 text-xs">
              {newStaffError && (
                <div className="px-3 py-2 rounded-[10px] bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>{newStaffError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                {/* Left Column: Section 1 & Section 3 */}
                <div className="space-y-3">
                  {/* Section 1: Personal & Identification Information */}
                  <div className="p-3.5 rounded-[12px] bg-[#f4f5fb]/70 dark:bg-[#0b0e1f]/60 border border-[#d9dcee] dark:border-[#2c3262] space-y-2.5">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-[#d9dcee] dark:border-[#2c3262]">
                      <ShieldCheck className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                      <h4 className="font-bold text-[#1a1d33] dark:text-white text-xs">
                        1. Personal Identity &amp; Identification
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Full Legal Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Dr. Chimwemwe Banda"
                          value={newStaffName}
                          onChange={(e) => setNewStaffName(e.target.value)}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-medium focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">
                            National ID Number <span className="text-rose-500">*</span>
                          </label>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 rounded-[6px]">
                            Required
                          </span>
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="e.g. MW-82910488"
                          value={newStaffNationalId}
                          onChange={(e) => setNewStaffNationalId(e.target.value)}
                          className="w-full border border-[#7c5cf0]/60 dark:border-[#7c5cf0]/60 rounded-[10px] px-2.5 py-1.5 bg-[#ede9fe]/40 dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] placeholder:font-normal placeholder:text-[#4a5072]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Date of Birth
                        </label>
                        <input
                          type="date"
                          value={newStaffDob}
                          onChange={(e) => setNewStaffDob(e.target.value)}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          placeholder="e.g. +265 888 123 456"
                          value={newStaffPhone}
                          onChange={(e) => setNewStaffPhone(e.target.value)}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Email Address
                        </label>
                        <input
                          type="email"
                          placeholder="e.g. staff@clinic.mw"
                          value={newStaffEmail}
                          onChange={(e) => setNewStaffEmail(e.target.value)}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                        Home / Residential Address
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Area 25 Sector 4, Plot 112, Lilongwe"
                        value={newStaffHomeAddress}
                        onChange={(e) => setNewStaffHomeAddress(e.target.value)}
                        className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                      />
                    </div>
                  </div>

                  {/* Section 3: Next of Kin Information */}
                  <div className="p-3.5 rounded-[12px] bg-[#f4f5fb]/70 dark:bg-[#0b0e1f]/60 border border-[#d9dcee] dark:border-[#2c3262] space-y-2.5">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-[#d9dcee] dark:border-[#2c3262]">
                      <Heart className="w-4 h-4 text-rose-500" />
                      <h4 className="font-bold text-[#1a1d33] dark:text-white text-xs">
                        3. Next of Kin (Emergency Contact)
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Kin Full Name
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Grace Banda"
                          value={newStaffNextOfKinName}
                          onChange={(e) => setNewStaffNextOfKinName(e.target.value)}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Relationship
                        </label>
                        <select
                          value={newStaffNextOfKinRelationship}
                          onChange={(e) => setNewStaffNextOfKinRelationship(e.target.value)}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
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
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Emergency Phone
                        </label>
                        <input
                          type="tel"
                          placeholder="e.g. +265 999 876 543"
                          value={newStaffNextOfKinPhone}
                          onChange={(e) => setNewStaffNextOfKinPhone(e.target.value)}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Section 2 & Section 4 */}
                <div className="space-y-3">
                  {/* Section 2: Professional Role & Qualifications */}
                  <div className="p-3.5 rounded-[12px] bg-[#f4f5fb]/70 dark:bg-[#0b0e1f]/60 border border-[#d9dcee] dark:border-[#2c3262] space-y-2.5">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-[#d9dcee] dark:border-[#2c3262]">
                      <GraduationCap className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                      <h4 className="font-bold text-[#1a1d33] dark:text-white text-xs">
                        2. Role &amp; Qualifications
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Role / Position Title <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Medical Officer, Nurse"
                          value={newStaffRole}
                          onChange={(e) => setNewStaffRole(e.target.value)}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Department
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Outpatient, Maternity, Labs"
                          value={newStaffDept}
                          onChange={(e) => setNewStaffDept(e.target.value)}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Professional Reg. Number
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. MCM-84920, NMCM-10294"
                          value={newStaffProfRegNo}
                          onChange={(e) => setNewStaffProfRegNo(e.target.value)}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                        <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5 block">
                          Medical or Nursing Council license number
                        </span>
                      </div>

                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Education &amp; Degrees
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. MBBS, BSc Nursing, Diploma"
                          value={newStaffEducation}
                          onChange={(e) => setNewStaffEducation(e.target.value)}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 4: Employment Type & Compensation */}
                  <div className="p-3.5 rounded-[12px] bg-[#f4f5fb]/70 dark:bg-[#0b0e1f]/60 border border-[#d9dcee] dark:border-[#2c3262] space-y-2.5">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-[#d9dcee] dark:border-[#2c3262]">
                      <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <h4 className="font-bold text-[#1a1d33] dark:text-white text-xs">
                        4. Employment &amp; Compensation Rate
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Employment Contract Type <span className="text-rose-500">*</span>
                        </label>
                        <select
                          value={newStaffType}
                          onChange={(e) => setNewStaffType(e.target.value as any)}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-medium focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        >
                          <option value="monthly">Monthly Salaried Employee</option>
                          <option value="locum_daily">Locum Daily Shift Rate</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Base Rate ({currency} / {newStaffType === 'monthly' ? 'month' : 'day'}) <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="number"
                          required
                          placeholder={newStaffType === 'monthly' ? 'e.g. 550000' : 'e.g. 35000'}
                          value={newStaffBaseRate}
                          onChange={(e) => setNewStaffBaseRate(e.target.value)}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono tabular-nums font-bold focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer / Actions */}
              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => {
                    setNewStaffError('');
                    setIsAddStaffOpen(false);
                  }}
                  className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Save &amp; Register Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT STAFF MEMBER */}
      {editStaffModal.isOpen && editStaffModal.staff && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-5xl w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible flex flex-col shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center font-bold shrink-0">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-white text-sm sm:text-base leading-tight">Edit Staff Member File</h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums">Employee ID: {editStaffModal.staff.id}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <label className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-semibold">Roster Status:</label>
                  <select
                    value={editStaffModal.status}
                    onChange={(e) => setEditStaffModal({ ...editStaffModal, status: e.target.value as 'active' | 'inactive' })}
                    className={`px-2 py-1 rounded-[8px] text-[11px] font-bold ${
                      editStaffModal.status === 'active' 
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800' 
                        : 'bg-rose-100 text-rose-800 border border-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800'
                    }`}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <button 
                  type="button" 
                  onClick={() => setEditStaffModal({ ...editStaffModal, isOpen: false })} 
                  className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer p-1 rounded-[8px] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleEditStaffSubmit} className="px-5 py-3.5 space-y-3 text-xs">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                {/* Left Column: Section 1 & Section 3 */}
                <div className="space-y-3">
                  {/* Section 1: Personal & Identification */}
                  <div className="p-3.5 rounded-[12px] bg-[#f4f5fb]/70 dark:bg-[#0b0e1f]/60 border border-[#d9dcee] dark:border-[#2c3262] space-y-2.5">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-[#d9dcee] dark:border-[#2c3262]">
                      <ShieldCheck className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                      <h4 className="font-bold text-[#1a1d33] dark:text-white text-xs">
                        1. Personal Identity &amp; Identification
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Full Legal Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={editStaffModal.name}
                          onChange={(e) => setEditStaffModal({ ...editStaffModal, name: e.target.value })}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-medium focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">
                            National ID Number <span className="text-rose-500">*</span>
                          </label>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 rounded-[6px]">
                            Required
                          </span>
                        </div>
                        <input
                          type="text"
                          required
                          value={editStaffModal.nationalId}
                          onChange={(e) => setEditStaffModal({ ...editStaffModal, nationalId: e.target.value })}
                          className="w-full border border-[#7c5cf0]/60 dark:border-[#7c5cf0]/60 rounded-[10px] px-2.5 py-1.5 bg-[#ede9fe]/40 dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Date of Birth
                        </label>
                        <input
                          type="date"
                          value={editStaffModal.dob}
                          onChange={(e) => setEditStaffModal({ ...editStaffModal, dob: e.target.value })}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          value={editStaffModal.phone}
                          onChange={(e) => setEditStaffModal({ ...editStaffModal, phone: e.target.value })}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={editStaffModal.email}
                          onChange={(e) => setEditStaffModal({ ...editStaffModal, email: e.target.value })}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                        Home / Residential Address
                      </label>
                      <input
                        type="text"
                        value={editStaffModal.homeAddress}
                        onChange={(e) => setEditStaffModal({ ...editStaffModal, homeAddress: e.target.value })}
                        className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                      />
                    </div>
                  </div>

                  {/* Section 3: Next of Kin */}
                  <div className="p-3.5 rounded-[12px] bg-[#f4f5fb]/70 dark:bg-[#0b0e1f]/60 border border-[#d9dcee] dark:border-[#2c3262] space-y-2.5">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-[#d9dcee] dark:border-[#2c3262]">
                      <Heart className="w-4 h-4 text-rose-500" />
                      <h4 className="font-bold text-[#1a1d33] dark:text-white text-xs">
                        3. Next of Kin (Emergency Contact)
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Next of Kin Name
                        </label>
                        <input
                          type="text"
                          value={editStaffModal.nextOfKinName}
                          onChange={(e) => setEditStaffModal({ ...editStaffModal, nextOfKinName: e.target.value })}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Relationship
                        </label>
                        <select
                          value={editStaffModal.nextOfKinRelationship}
                          onChange={(e) => setEditStaffModal({ ...editStaffModal, nextOfKinRelationship: e.target.value })}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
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
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Emergency Phone
                        </label>
                        <input
                          type="tel"
                          value={editStaffModal.nextOfKinPhone}
                          onChange={(e) => setEditStaffModal({ ...editStaffModal, nextOfKinPhone: e.target.value })}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Section 2 & Section 4 */}
                <div className="space-y-3">
                  {/* Section 2: Role & Qualifications */}
                  <div className="p-3.5 rounded-[12px] bg-[#f4f5fb]/70 dark:bg-[#0b0e1f]/60 border border-[#d9dcee] dark:border-[#2c3262] space-y-2.5">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-[#d9dcee] dark:border-[#2c3262]">
                      <GraduationCap className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                      <h4 className="font-bold text-[#1a1d33] dark:text-white text-xs">
                        2. Role &amp; Qualifications
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Role Title <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={editStaffModal.role}
                          onChange={(e) => setEditStaffModal({ ...editStaffModal, role: e.target.value })}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Department
                        </label>
                        <input
                          type="text"
                          value={editStaffModal.department}
                          onChange={(e) => setEditStaffModal({ ...editStaffModal, department: e.target.value })}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Professional Reg. Number
                        </label>
                        <input
                          type="text"
                          value={editStaffModal.professionalRegistrationNumber}
                          onChange={(e) => setEditStaffModal({ ...editStaffModal, professionalRegistrationNumber: e.target.value })}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Education &amp; Degrees
                        </label>
                        <input
                          type="text"
                          value={editStaffModal.educationQualifications}
                          onChange={(e) => setEditStaffModal({ ...editStaffModal, educationQualifications: e.target.value })}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 4: Pay Rate & Employment Type */}
                  <div className="p-3.5 rounded-[12px] bg-[#f4f5fb]/70 dark:bg-[#0b0e1f]/60 border border-[#d9dcee] dark:border-[#2c3262] space-y-2.5">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-[#d9dcee] dark:border-[#2c3262]">
                      <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <h4 className="font-bold text-[#1a1d33] dark:text-white text-xs">
                        4. Employment &amp; Compensation Rate
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Type</label>
                        <select
                          value={editStaffModal.type}
                          onChange={(e) => setEditStaffModal({ ...editStaffModal, type: e.target.value as any })}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        >
                          <option value="monthly">Monthly Salaried</option>
                          <option value="locum_daily">Locum Daily Rate</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">
                          Base Pay Rate ({currency} / {editStaffModal.type === 'monthly' ? 'month' : 'day'}) *
                        </label>
                        <input
                          type="number"
                          required
                          value={editStaffModal.baseRate}
                          onChange={(e) => setEditStaffModal({ ...editStaffModal, baseRate: e.target.value })}
                          className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-mono tabular-nums font-bold focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setEditStaffModal({ ...editStaffModal, isOpen: false })}
                  className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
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
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-4xl w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible flex flex-col shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="bg-[#7c5cf0] text-white px-5 py-3.5 rounded-t-[14px] relative shrink-0 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-[12px] bg-white/20 backdrop-blur-sm text-white flex items-center justify-center text-base font-bold border border-white/30 shadow-inner shrink-0">
                  {viewDossierModal.staff.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-bold text-white leading-tight">
                      {viewDossierModal.staff.name}
                    </h3>
                    <span className="text-[11px] font-mono tabular-nums bg-white/20 text-white px-2 py-0.5 rounded-[6px] font-semibold">
                      {viewDossierModal.staff.id}
                    </span>
                    <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-[6px] ${
                      viewDossierModal.staff.type === 'monthly'
                        ? 'bg-white/20 text-white'
                        : 'bg-amber-200 text-amber-900'
                    }`}>
                      {viewDossierModal.staff.type === 'monthly' ? 'Monthly Salaried' : 'Locum Daily Rate'}
                    </span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-[6px] ${
                      viewDossierModal.staff.status === 'inactive'
                        ? 'bg-rose-200 text-rose-900'
                        : 'bg-emerald-200 text-emerald-900'
                    }`}>
                      {viewDossierModal.staff.status === 'inactive' ? 'Inactive' : 'Active'}
                    </span>
                  </div>
                  <p className="text-white/90 text-xs font-medium flex items-center gap-1.5 mt-0.5">
                    <Briefcase className="w-3.5 h-3.5" />
                    {viewDossierModal.staff.role} • {viewDossierModal.staff.department || 'Outpatient Department'}
                  </p>
                </div>
              </div>

              <button 
                type="button" 
                onClick={() => setViewDossierModal({ isOpen: false, staff: null })} 
                className="text-white/80 hover:text-white cursor-pointer p-1.5 rounded-[8px] hover:bg-white/10 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Dossier Content */}
            <div className="px-5 py-3.5 space-y-3 text-xs font-sans">
              {/* Top IDs & Compensation Bar */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <div className="p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
                  <div className="flex items-center gap-1.5 text-[#5b3fd0] dark:text-[#c4b5fd] font-bold text-[11px]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    National ID (Official)
                  </div>
                  <p className="text-sm font-mono tabular-nums font-bold text-[#1a1d33] dark:text-white mt-0.5">
                    {viewDossierModal.staff.nationalId || <span className="text-[#4a5072] dark:text-[#b4bad6] text-xs italic font-normal">Not Provided</span>}
                  </p>
                </div>

                <div className="p-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
                  <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold text-[11px]">
                    <Award className="w-3.5 h-3.5" />
                    Professional Reg. Number
                  </div>
                  <p className="text-sm font-mono tabular-nums font-bold text-[#1a1d33] dark:text-white mt-0.5">
                    {viewDossierModal.staff.professionalRegistrationNumber || <span className="text-[#4a5072] dark:text-[#b4bad6] text-xs italic font-normal">N/A</span>}
                  </p>
                </div>

                <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-[12px] border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-bold block">Base Rate</span>
                    <span className="text-sm font-bold font-mono tabular-nums text-emerald-900 dark:text-emerald-100">
                      {currency} {viewDossierModal.staff.baseRate.toLocaleString()}
                      <span className="text-[10px] font-normal">/{viewDossierModal.staff.type === 'monthly' ? 'mo' : 'day'}</span>
                    </span>
                  </div>
                  {lastPaidMap[viewDossierModal.staff.id] && (
                    <div className="text-right font-mono tabular-nums">
                      <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] block">Last: {lastPaidMap[viewDossierModal.staff.id].date}</span>
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        {currency} {lastPaidMap[viewDossierModal.staff.id].amount.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* 2-Column Details Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
                {/* Left Column: Personal & Contact */}
                <div className="lg:col-span-7 space-y-2 p-3.5 rounded-[12px] bg-[#f4f5fb]/70 dark:bg-[#0b0e1f]/60 border border-[#d9dcee] dark:border-[#2c3262]">
                  <h4 className="font-bold text-[#1a1d33] dark:text-white text-xs border-b border-[#d9dcee] dark:border-[#2c3262] pb-1.5 flex items-center gap-1.5">
                    <Home className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                    Personal Information &amp; Residence
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 bg-white dark:bg-[#151a33] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
                      <span className="text-[#4a5072] dark:text-[#b4bad6] block text-[10px] font-semibold">Date of Birth</span>
                      <strong className="text-[#1a1d33] dark:text-white text-xs font-mono tabular-nums">
                        {viewDossierModal.staff.dob || 'Not specified'}
                      </strong>
                    </div>

                    <div className="p-2.5 bg-white dark:bg-[#151a33] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
                      <span className="text-[#4a5072] dark:text-[#b4bad6] block text-[10px] font-semibold">Phone Contact</span>
                      <strong className="text-[#1a1d33] dark:text-white text-xs font-mono tabular-nums">
                        {viewDossierModal.staff.phone || 'N/A'}
                      </strong>
                    </div>

                    <div className="p-2.5 bg-white dark:bg-[#151a33] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
                      <span className="text-[#4a5072] dark:text-[#b4bad6] block text-[10px] font-semibold">Email Address</span>
                      <strong className="text-[#1a1d33] dark:text-white text-xs break-all">
                        {viewDossierModal.staff.email || 'N/A'}
                      </strong>
                    </div>

                    <div className="p-2.5 bg-white dark:bg-[#151a33] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
                      <span className="text-[#4a5072] dark:text-[#b4bad6] block text-[10px] font-semibold">Home Address</span>
                      <strong className="text-[#1a1d33] dark:text-white text-xs">
                        {viewDossierModal.staff.homeAddress || 'No home address on file'}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Right Column: Education + Next of Kin */}
                <div className="lg:col-span-5 space-y-2.5">
                  <div className="p-3.5 rounded-[12px] bg-[#f4f5fb]/70 dark:bg-[#0b0e1f]/60 border border-[#d9dcee] dark:border-[#2c3262] space-y-1.5">
                    <h4 className="font-bold text-[#1a1d33] dark:text-white text-xs border-b border-[#d9dcee] dark:border-[#2c3262] pb-1.5 flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                      Education &amp; Credentials
                    </h4>
                    <p className="text-[#1a1d33] dark:text-[#e8eaf6] font-medium leading-snug pt-0.5">
                      {viewDossierModal.staff.educationQualifications || 'No formal qualifications logged in system.'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-[12px] bg-rose-50/40 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 space-y-2">
                    <h4 className="font-bold text-[#1a1d33] dark:text-white text-xs border-b border-rose-200 dark:border-rose-900/40 pb-1.5 flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-rose-500" />
                      Next of Kin (Emergency)
                    </h4>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <span className="text-rose-600 dark:text-rose-400 block text-[10px] font-semibold">Kin Name</span>
                        <strong className="text-[#1a1d33] dark:text-white text-xs">
                          {viewDossierModal.staff.nextOfKinName || 'Not recorded'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-rose-600 dark:text-rose-400 block text-[10px] font-semibold">Relation</span>
                        <strong className="text-[#1a1d33] dark:text-white text-xs">
                          {viewDossierModal.staff.nextOfKinRelationship || 'N/A'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-rose-600 dark:text-rose-400 block text-[10px] font-semibold">Phone</span>
                        <strong className="text-[#1a1d33] dark:text-white text-xs font-mono tabular-nums">
                          {viewDossierModal.staff.nextOfKinPhone || 'N/A'}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Dossier Footer */}
            <div className="px-5 py-3 border-t border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-b-[14px] flex justify-between items-center shrink-0">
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
                className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer flex items-center gap-1.5"
              >
                <Edit3 className="w-4 h-4" />
                Edit Staff Information
              </button>

              <button
                type="button"
                onClick={() => setViewDossierModal({ isOpen: false, staff: null })}
                className="px-5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold shadow-xs cursor-pointer"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: INDIVIDUAL MONTHLY SALARY PAYOUT */}
      {monthlySalaryModal.isOpen && monthlySalaryModal.staff && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-lg w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible p-4 sm:p-5 space-y-3 shadow-xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center font-bold">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-white text-sm sm:text-base">Monthly Salary Disbursement</h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">{monthlySalaryModal.staff.name} ({monthlySalaryModal.staff.role})</p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setMonthlySalaryModal({ ...monthlySalaryModal, isOpen: false })} 
                className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleMonthlySalarySubmit} className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Month Reference *</label>
                  <input
                    type="text"
                    required
                    value={monthlySalaryModal.monthRef}
                    onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, monthRef: e.target.value })}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-medium focus:outline-[#7c5cf0]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Payment Method</label>
                  <select
                    value={monthlySalaryModal.paymentMethod}
                    onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, paymentMethod: e.target.value })}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-medium focus:outline-[#7c5cf0]"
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

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Base Salary ({currency}) *</label>
                  <input
                    type="number"
                    required
                    value={monthlySalaryModal.customAmount}
                    onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, customAmount: e.target.value })}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-mono tabular-nums font-bold focus:outline-[#7c5cf0]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-emerald-700 dark:text-emerald-400 mb-1">Bonus / Allow. (+)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={monthlySalaryModal.bonusAmount}
                    onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, bonusAmount: e.target.value })}
                    className="w-full border border-emerald-300 dark:border-emerald-800 rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-mono tabular-nums font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-rose-700 dark:text-rose-400 mb-1">Deductions (-)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={monthlySalaryModal.deductionAmount}
                    onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, deductionAmount: e.target.value })}
                    className="w-full border border-rose-300 dark:border-rose-800 rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-mono tabular-nums font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Payment Notes / Remark</label>
                <input
                  type="text"
                  placeholder="e.g. Cleared via National Bank transfer"
                  value={monthlySalaryModal.notes}
                  onChange={(e) => setMonthlySalaryModal({ ...monthlySalaryModal, notes: e.target.value })}
                  className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-[#7c5cf0]"
                />
              </div>

              {/* Net Payout preview */}
              <div className="px-3 py-2.5 bg-[#ede9fe] dark:bg-[#2a1f5c] border border-[#d9dcee] dark:border-[#3a4180] rounded-[10px] font-mono tabular-nums flex justify-between items-center text-xs">
                <span className="font-bold text-[#5b3fd0] dark:text-[#c4b5fd]">Net Disbursed Amount:</span>
                <strong className="text-[#5b3fd0] dark:text-[#c4b5fd] text-base font-bold">
                  {currency} {(() => {
                    const base = parseFloat(monthlySalaryModal.customAmount) || monthlySalaryModal.staff?.baseRate || 0;
                    const bonus = parseFloat(monthlySalaryModal.bonusAmount) || 0;
                    const deduction = parseFloat(monthlySalaryModal.deductionAmount) || 0;
                    const net = Math.max(0, base + bonus - deduction);
                    return net.toLocaleString();
                  })()}
                </strong>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setMonthlySalaryModal({ ...monthlySalaryModal, isOpen: false })}
                  className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  Confirm &amp; Disburse Payout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: INDIVIDUAL LOCUM SHIFT PAYOUT */}
      {locumModal.isOpen && locumModal.staff && (
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-lg w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible p-4 sm:p-5 space-y-3 shadow-xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[10px] bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 flex items-center justify-center font-bold">
                  <Coins className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1a1d33] dark:text-white text-sm sm:text-base">Locum Shift Payout</h3>
                  <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6]">{locumModal.staff.name} ({locumModal.staff.role})</p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setLocumModal({ ...locumModal, isOpen: false })} 
                className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLocumPayoutSubmit} className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Number of Days Worked *</label>
                  <input
                    type="number"
                    required
                    min="0.5"
                    step="0.5"
                    value={locumModal.daysWorked}
                    onChange={(e) => setLocumModal({ ...locumModal, daysWorked: e.target.value })}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-mono tabular-nums font-bold focus:outline-[#7c5cf0]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Daily Rate ({currency})</label>
                  <input
                    type="number"
                    value={locumModal.customRate}
                    onChange={(e) => setLocumModal({ ...locumModal, customRate: e.target.value })}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-mono tabular-nums font-bold focus:outline-[#7c5cf0]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Shift / Work Date</label>
                  <input
                    type="date"
                    value={locumModal.shiftDate}
                    onChange={(e) => setLocumModal({ ...locumModal, shiftDate: e.target.value })}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-mono tabular-nums focus:outline-[#7c5cf0]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Payment Method</label>
                  <select
                    value={locumModal.paymentMethod}
                    onChange={(e) => setLocumModal({ ...locumModal, paymentMethod: e.target.value })}
                    className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white font-medium focus:outline-[#7c5cf0]"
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
                <label className="block font-semibold text-[#1a1d33] dark:text-[#e8eaf6] mb-1">Shift Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Weekend on-call night shift coverage"
                  value={locumModal.notes}
                  onChange={(e) => setLocumModal({ ...locumModal, notes: e.target.value })}
                  className="w-full border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] px-2.5 py-1.5 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-[#7c5cf0]"
                />
              </div>

              <div className="px-3 py-2.5 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-[10px] font-mono tabular-nums text-xs flex justify-between items-center">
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

              <div className="flex justify-end gap-2 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  type="button"
                  onClick={() => setLocumModal({ ...locumModal, isOpen: false })}
                  className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-[10px] text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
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
        <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-lg w-full max-h-[calc(100vh-24px)] overflow-y-auto lg:overflow-visible p-4 sm:p-5 space-y-3 shadow-xl border border-[#d9dcee] dark:border-[#2c3262] animate-in fade-in zoom-in-95 duration-150 print:p-0 print:border-none print:shadow-none print:bg-white print:max-h-none print:overflow-visible">
            <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5 print:hidden">
              <h3 className="font-bold text-[#1a1d33] dark:text-white text-sm sm:text-base">Official Salary Payslip</h3>
              <button 
                type="button" 
                onClick={() => setPayslipModal(null)} 
                className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Payslip Document Body */}
            <div className="p-4 bg-[#f4f5fb] dark:bg-[#0b0e1f] print:bg-white border border-[#d9dcee] dark:border-[#2c3262] print:border-slate-300 rounded-[12px] space-y-3 font-sans text-xs">
              <div className="flex justify-between items-start border-b border-[#d9dcee] dark:border-[#2c3262] pb-2.5">
                <div>
                  <h4 className="font-bold text-[#1a1d33] dark:text-white print:text-black text-sm">{clinicSettings?.clinicName || 'MediCore OPD Clinic'}</h4>
                  {clinicSettings?.clinicAddress && (
                    <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] print:text-slate-600">{clinicSettings.clinicAddress}</p>
                  )}
                </div>
                <div className="text-right font-mono tabular-nums">
                  <span className="px-2 py-0.5 bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] rounded-[6px] font-bold text-[10px] block">
                    Salary Payslip
                  </span>
                  <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] block mt-0.5">{payslipModal.referenceId || 'PAY-REF'}</span>
                </div>
              </div>

              {/* Employee Info */}
              <div className="grid grid-cols-2 gap-2 p-2.5 bg-white dark:bg-[#151a33] print:bg-white rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]">
                <div>
                  <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] block">Employee Name</span>
                  <strong className="text-[#1a1d33] dark:text-white print:text-black text-xs">{payslipModal.staffName}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] block">Designation / Role</span>
                  <span className="text-[#1a1d33] dark:text-[#e8eaf6] print:text-black font-semibold">{payslipModal.role}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] block">Department</span>
                  <span className="text-[#1a1d33] dark:text-[#e8eaf6] print:text-black">{payslipModal.department || 'Outpatient'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] block">Pay Period</span>
                  <span className="text-[#1a1d33] dark:text-[#e8eaf6] print:text-black font-mono tabular-nums font-medium">{payslipModal.monthRef}</span>
                </div>
              </div>

              {/* Breakdown */}
              <div className="space-y-1.5 font-mono tabular-nums text-xs">
                <div className="flex justify-between text-[#1a1d33] dark:text-[#e8eaf6] print:text-black">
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
                <div className="flex justify-between font-bold text-[#1a1d33] dark:text-white print:text-black pt-2 border-t border-[#d9dcee] dark:border-[#2c3262] text-sm">
                  <span>NET PAYABLE DISBURSED:</span>
                  <span className="text-[#5b3fd0] dark:text-[#c4b5fd] print:text-black">{currency} {payslipModal.netAmount.toLocaleString()}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-[#d9dcee] dark:border-[#2c3262] flex justify-between text-[10px] text-[#4a5072] dark:text-[#b4bad6]">
                <span>Payment Method: {payslipModal.paymentMethod || 'Bank Transfer'}</span>
                <span>Disbursed on: {payslipModal.date}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1 print:hidden">
              <button
                type="button"
                onClick={() => setPayslipModal(null)}
                className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-bold hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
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
