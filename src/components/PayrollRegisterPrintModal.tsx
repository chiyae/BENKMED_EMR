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
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 print:p-0 print:bg-white">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-4xl w-full shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 print:max-h-none print:overflow-visible print:border-none print:shadow-none print:p-0 print:my-0">
        
        {/* Top Control Bar */}
        <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-3.5 shrink-0 no-print">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center font-bold">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1a1d33] dark:text-white">
                Monthly Staff Master Payroll Register
              </h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums">
                Period: {payPeriod} • {staffMembers.length} Staff Members Enrolled
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-bold rounded-[10px] shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Payroll Register</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white rounded-[10px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* PRINT CONTAINER BODY */}
        {/* ========================================================================= */}
        <div className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-5 bg-[#f4f5fb] dark:bg-[#0b0e1f] print:p-0 print:bg-white print:overflow-visible">
        <div id="payroll-register-print-sheet" className="print-container bg-white text-black p-6 sm:p-8 rounded-[12px] border border-[#d9dcee] shadow-sm font-sans space-y-5 text-left print:border-none print:shadow-none">
          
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
        </div>

        {/* Footer Controls */}
        <div className="flex justify-end gap-2.5 px-5 py-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-t border-[#d9dcee] dark:border-[#2c3262] shrink-0 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[10px] text-xs font-bold hover:bg-white dark:hover:bg-[#1b2141] cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white rounded-[10px] text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Master Register</span>
          </button>
        </div>

      </div>
    </div>
  );
}
