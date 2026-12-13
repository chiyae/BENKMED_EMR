import React from 'react';
import { StaffMember, FinancialTransaction, ClinicSettings } from '../types';
import { PrintHeader } from './ClinicLogo';
import { 
  Printer, 
  X, 
  Wallet, 
  Coins, 
  Calendar, 
  User, 
  Download,
  Building2 
} from 'lucide-react';

interface PayrollRegisterPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  staffMembers: StaffMember[];
  transactions: FinancialTransaction[];
  clinicSettings?: ClinicSettings;
  currency?: string;
  payPeriod?: string;
}

export default function PayrollRegisterPrintModal({
  isOpen,
  onClose,
  staffMembers,
  transactions,
  clinicSettings,
  currency = 'MWK',
  payPeriod = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })
}: PayrollRegisterPrintModalProps) {
  if (!isOpen) return null;

  const dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  // Calculate totals
  const totalBaseSalaries = staffMembers.reduce((sum, s) => sum + (s.type === 'monthly' ? s.baseRate : 0), 0);
  const totalStaffCount = staffMembers.length;
  const monthlyStaffCount = staffMembers.filter(s => s.type === 'monthly').length;
  const locumStaffCount = staffMembers.filter(s => s.type === 'locum_daily').length;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-4xl w-full p-6 space-y-5 shadow-2xl border border-slate-200 dark:border-slate-700 my-8 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Top Control Bar */}
        <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-700 pb-3.5 no-print">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold">
              <Wallet className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Monthly Staff Master Payroll Register
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Period: {payPeriod} • {staffMembers.length} Staff Members Enrolled
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Payroll Register</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* PRINT CONTAINER BODY */}
        {/* ========================================================================= */}
        <div id="payroll-register-print-sheet" className="print-container bg-white text-black p-6 sm:p-8 rounded-2xl border-2 border-slate-300 shadow-sm font-sans space-y-5 text-left">
          
          <PrintHeader
            settings={clinicSettings}
            documentTitle="MONTHLY STAFF PAYROLL & COMPENSATION REGISTER"
            docNumber={`PAY-${new Date().getFullYear()}-${new Date().getMonth() + 1}`}
            docDate={dateStr}
          />

          {/* KPI Summary Strip */}
          <div className="grid grid-cols-4 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-300 text-xs font-mono">
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">Pay Period</span>
              <strong className="text-black text-sm block">{payPeriod}</strong>
            </div>
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">Total Staff</span>
              <strong className="text-black text-sm block">{totalStaffCount} ({monthlyStaffCount} Salaried • {locumStaffCount} Locum)</strong>
            </div>
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">Monthly Base Budget</span>
              <strong className="text-purple-900 text-sm block">{currency} {totalBaseSalaries.toLocaleString()}</strong>
            </div>
            <div>
              <span className="text-slate-500 uppercase text-[9px] block">Currency</span>
              <strong className="text-black text-sm block">{currency}</strong>
            </div>
          </div>

          {/* Staff Compensation Table */}
          <div className="space-y-2">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 border-b-2 border-black text-[10px] font-mono text-slate-800 font-bold uppercase">
                  <th className="p-2 w-8">#</th>
                  <th className="p-2">Staff ID</th>
                  <th className="p-2">Employee Name</th>
                  <th className="p-2">Designation / Role</th>
                  <th className="p-2">Department</th>
                  <th className="p-2">Terms</th>
                  <th className="p-2 text-right">Base Rate ({currency})</th>
                  <th className="p-2 text-center">Status</th>
                  <th className="p-2">Signature / Ack</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300 text-xs">
                {staffMembers.map((staff, idx) => (
                  <tr key={staff.id} className="hover:bg-slate-50 font-mono">
                    <td className="p-2 font-bold text-slate-600">{idx + 1}.</td>
                    <td className="p-2 text-[10px] text-purple-900 font-bold">{staff.id}</td>
                    <td className="p-2 font-bold text-black font-sans">{staff.name}</td>
                    <td className="p-2 font-sans text-slate-700">{staff.role}</td>
                    <td className="p-2 text-[11px] text-slate-600">{staff.department || 'Clinical'}</td>
                    <td className="p-2 uppercase text-[10px]">
                      {staff.type === 'monthly' ? 'Monthly Contract' : 'Locum Daily'}
                    </td>
                    <td className="p-2 text-right font-black text-black">
                      {staff.baseRate.toLocaleString()}
                    </td>
                    <td className="p-2 text-center">
                      <span className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                        staff.status === 'active' ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {staff.status}
                      </span>
                    </td>
                    <td className="p-2 border-b border-dashed border-slate-300 w-28"></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Approval Sign-offs */}
          <div className="pt-8 border-t-2 border-slate-900 grid grid-cols-3 gap-6 text-xs font-sans">
            <div>
              <p className="border-b border-slate-400 pb-10"></p>
              <p className="mt-1 font-bold text-black">Prepared By: Accounts Officer</p>
              <p className="text-[10px] text-slate-500 font-mono">Date: {dateStr}</p>
            </div>
            <div>
              <p className="border-b border-slate-400 pb-10"></p>
              <p className="mt-1 font-bold text-black">Reviewed By: Human Resources</p>
              <p className="text-[10px] text-slate-500 font-mono">Date: {dateStr}</p>
            </div>
            <div>
              <p className="border-b border-slate-400 pb-10"></p>
              <p className="mt-1 font-bold text-black">Approved By: Medical Director</p>
              <p className="text-[10px] text-slate-500 font-mono">Official Clinic Stamp</p>
            </div>
          </div>

        </div>

        {/* Footer Controls */}
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Master Register</span>
          </button>
        </div>

      </div>
    </div>
  );
}
