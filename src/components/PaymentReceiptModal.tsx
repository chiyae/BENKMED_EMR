import React, { useState } from 'react';
import { Invoice, Patient, ClinicSettings, FinancialTransaction } from '../types';
import { PrintHeader } from './ClinicLogo';
import { 
  Printer, 
  X, 
  Receipt, 
  CheckCircle, 
  CreditCard, 
  Calendar, 
  User, 
  Download,
  DollarSign
} from 'lucide-react';

interface PaymentReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
  patient?: Patient | null;
  clinicSettings?: ClinicSettings;
  currency?: string;
  cashierName?: string;
  recentPaymentAmount?: number;
  paymentMethod?: string;
  paymentRefCode?: string;
  isDeferredAgreement?: boolean;
}

export default function PaymentReceiptModal({
  isOpen,
  onClose,
  invoice,
  patient,
  clinicSettings,
  currency = 'MWK',
  cashierName = 'Cashier / Reception Desk',
  recentPaymentAmount,
  paymentMethod = 'Cash',
  paymentRefCode,
  isDeferredAgreement = false
}: PaymentReceiptModalProps) {
  const [receiptStyle, setReceiptStyle] = useState<'standard_a4' | 'thermal_slip'>('standard_a4');

  if (!isOpen || !invoice) return null;

  const dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const effectivePaid = recentPaymentAmount !== undefined ? recentPaymentAmount : invoice.paidAmount;
  const balanceRemaining = Math.max(0, invoice.totalAmount - invoice.paidAmount);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl border border-slate-200 dark:border-slate-700 my-8 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Control Bar (Hidden during print) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-3.5 no-print">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold">
              <Receipt className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isDeferredAgreement ? 'Deferred Credit Agreement Slip' : 'Official Patient Payment Receipt'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Invoice #{invoice.id} • Patient: {invoice.patientName} ({invoice.patientId})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Receipt</span>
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

        {/* Style toggle (Hidden during print) */}
        <div className="flex gap-2 bg-slate-100 dark:bg-slate-900/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold no-print">
          <button
            type="button"
            onClick={() => setReceiptStyle('standard_a4')}
            className={`flex-1 py-1.5 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              receiptStyle === 'standard_a4'
                ? 'bg-emerald-600 text-white shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Standard Official Receipt (A4 / Letter)</span>
          </button>

          <button
            type="button"
            onClick={() => setReceiptStyle('thermal_slip')}
            className={`flex-1 py-1.5 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              receiptStyle === 'thermal_slip'
                ? 'bg-emerald-600 text-white shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>POS / Thermal Cashier Slip (80mm)</span>
          </button>
        </div>

        {/* ========================================================================= */}
        {/* PRINT CONTAINER BODY */}
        {/* ========================================================================= */}
        <div id="payment-receipt-sheet" className="print-container bg-white text-black p-6 sm:p-8 rounded-2xl border-2 border-slate-300 shadow-sm font-sans space-y-5 text-left">
          
          {/* FORMAT 1: STANDARD OFFICIAL RECEIPT */}
          {receiptStyle === 'standard_a4' && (
            <div className="space-y-5">
              <PrintHeader
                settings={clinicSettings}
                documentTitle={isDeferredAgreement ? 'DEFERRED CREDIT AGREEMENT' : 'OFFICIAL PAYMENT RECEIPT'}
                docNumber={`REC-${invoice.id}`}
                docDate={dateStr}
              />

              {/* Patient & Transaction Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-300 text-xs font-mono">
                <div>
                  <span className="text-slate-500 uppercase text-[9px] block">Customer / Patient</span>
                  <strong className="text-black text-sm block truncate">{invoice.patientName}</strong>
                </div>
                <div>
                  <span className="text-slate-500 uppercase text-[9px] block">Patient ID / File</span>
                  <span className="text-black font-bold block">{invoice.patientId}</span>
                </div>
                <div>
                  <span className="text-slate-500 uppercase text-[9px] block">Payment Channel</span>
                  <span className="text-black font-semibold block">{paymentMethod}</span>
                </div>
                <div>
                  <span className="text-slate-500 uppercase text-[9px] block">Cashier / Time</span>
                  <span className="text-black font-semibold block">{cashierName} • {timeStr}</span>
                </div>
              </div>

              {/* Itemized Services & Charges */}
              <div className="space-y-2">
                <div className="flex justify-between items-center border-b-2 border-black pb-1 font-mono">
                  <span className="text-xs font-black uppercase tracking-wider">Billed Clinical Services & Charges</span>
                  <span className="text-[10px] text-slate-600 font-bold">{invoice.items.length} line item(s)</span>
                </div>

                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b-2 border-black text-[10px] font-mono text-slate-800 font-bold uppercase">
                      <th className="p-2 w-8">#</th>
                      <th className="p-2">Item Description</th>
                      <th className="p-2">Category</th>
                      <th className="p-2 text-right">Unit Price</th>
                      <th className="p-2 text-center">Qty</th>
                      <th className="p-2 text-right">Total ({currency})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300 text-xs">
                    {invoice.items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 font-mono">
                        <td className="p-2 font-bold text-slate-600">{idx + 1}.</td>
                        <td className="p-2 font-bold text-black font-sans">{item.description}</td>
                        <td className="p-2 uppercase text-[10px] text-slate-600">{item.type}</td>
                        <td className="p-2 text-right">{item.price.toLocaleString()}</td>
                        <td className="p-2 text-center font-bold">{item.qty}</td>
                        <td className="p-2 text-right font-black text-black">
                          {(item.price * item.qty).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Financial Settlement Breakdown */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-300 space-y-2 font-mono text-xs max-w-sm ml-auto">
                <div className="flex justify-between text-slate-700">
                  <span>Gross Total Bill:</span>
                  <strong className="text-black">{currency} {invoice.totalAmount.toLocaleString()}</strong>
                </div>

                {invoice.discountAmount && invoice.discountAmount > 0 && (
                  <div className="flex justify-between text-blue-700">
                    <span>Discount / Waiver:</span>
                    <span>- {currency} {invoice.discountAmount.toLocaleString()}</span>
                  </div>
                )}

                <div className="flex justify-between text-emerald-800 text-sm font-bold border-t border-slate-300 pt-1.5">
                  <span>AMOUNT SETTLED / PAID:</span>
                  <span className="font-black text-emerald-900">{currency} {invoice.paidAmount.toLocaleString()}</span>
                </div>

                <div className="flex justify-between text-slate-700 border-t border-dashed border-slate-300 pt-1 text-[11px]">
                  <span>Outstanding Balance:</span>
                  <strong className={balanceRemaining > 0 ? 'text-rose-700' : 'text-emerald-700'}>
                    {currency} {balanceRemaining.toLocaleString()}
                  </strong>
                </div>
              </div>

              {/* Deferred Terms (if applicable) */}
              {isDeferredAgreement && (
                <div className="p-3.5 bg-blue-50 rounded-xl border border-blue-200 text-xs space-y-1.5">
                  <strong className="block text-[10px] uppercase font-mono text-blue-900 font-bold tracking-wider">
                    Authorized Credit Terms & Guarantor Undertaking
                  </strong>
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                    <div>Guarantor: <strong>{invoice.guarantorName || 'Self-Guaranteed'}</strong></div>
                    <div>Phone: <strong>{invoice.guarantorPhone || patient?.phone || 'N/A'}</strong></div>
                    <div>Payment Due Date: <strong className="text-rose-700">{invoice.dueDate || 'Within 14 Days'}</strong></div>
                    <div>Notes: <em>{invoice.deferredNotes || 'Authorized outpatient deferred billing.'}</em></div>
                  </div>
                </div>
              )}

              {/* Signatures */}
              <div className="pt-8 border-t-2 border-slate-900 grid grid-cols-2 gap-8 text-xs font-sans">
                <div>
                  <p className="border-b border-slate-400 pb-10"></p>
                  <p className="mt-1 font-bold text-black">{cashierName}</p>
                  <p className="text-[11px] text-slate-600">Authorized Cashier / Accounts Desk</p>
                </div>
                <div>
                  <p className="border-b border-slate-400 pb-10"></p>
                  <p className="mt-1 font-bold text-black">{invoice.patientName}</p>
                  <p className="text-[11px] text-slate-600">Customer / Patient Acknowledgement</p>
                </div>
              </div>

              <div className="text-center pt-2 text-[10px] text-slate-400 font-mono">
                Thank you for choosing {clinicSettings?.clinicName || 'MediCore OPD Clinic'}. Wishing you quick recovery!
              </div>
            </div>
          )}

          {/* FORMAT 2: THERMAL CASHIER SLIP (80mm POS format) */}
          {receiptStyle === 'thermal_slip' && (
            <div className="max-w-[320px] mx-auto p-4 border-2 border-black rounded-xl bg-white text-black font-mono text-xs space-y-2">
              <div className="text-center border-b border-dashed border-black pb-2">
                <h2 className="font-bold text-sm uppercase">{clinicSettings?.clinicName || 'MediCore OPD Clinic'}</h2>
                <p className="text-[10px] text-slate-600">{clinicSettings?.clinicAddress || 'Lilongwe, Malawi'}</p>
                <p className="text-[10px] text-slate-600">Tel: {clinicSettings?.clinicPhone || '+265 888 000 000'}</p>
                <p className="text-[11px] font-bold mt-1 bg-black text-white py-0.5 uppercase">CASHIER PAYMENT RECEIPT</p>
              </div>

              <div className="text-[10px] space-y-0.5 border-b border-dashed border-black pb-2">
                <div className="flex justify-between">
                  <span>Receipt #:</span>
                  <strong>REC-{invoice.id}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Date/Time:</span>
                  <span>{dateStr} {timeStr}</span>
                </div>
                <div className="flex justify-between">
                  <span>Patient:</span>
                  <strong className="truncate max-w-[170px]">{invoice.patientName}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Patient ID:</span>
                  <strong>{invoice.patientId}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Cashier:</span>
                  <span>{cashierName.slice(0, 18)}</span>
                </div>
              </div>

              <div className="space-y-1 border-b border-dashed border-black pb-2">
                <div className="flex justify-between text-[9px] font-bold uppercase text-slate-600">
                  <span>Item Description</span>
                  <span>Amt ({currency})</span>
                </div>
                {invoice.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between text-[10px]">
                    <span className="truncate max-w-[200px]">{it.qty}x {it.description}</span>
                    <span>{(it.price * it.qty).toLocaleString()}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-xs border-b border-dashed border-black pb-2">
                <div className="flex justify-between">
                  <span>Total Bill:</span>
                  <strong>{currency} {invoice.totalAmount.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between font-bold text-sm">
                  <span>PAID ({paymentMethod}):</span>
                  <strong>{currency} {invoice.paidAmount.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between text-[10px]">
                  <span>Balance Due:</span>
                  <span>{currency} {balanceRemaining.toLocaleString()}</span>
                </div>
              </div>

              <div className="text-center text-[9px] pt-1 space-y-0.5 text-slate-700">
                <p>*** GET WELL SOON ***</p>
                <p>Goods & services once rendered are not refundable</p>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer Controls (Hidden during print) */}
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
            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Receipt</span>
          </button>
        </div>

      </div>
    </div>
  );
}
