import React from 'react';
import { FileText, Printer, Download, X } from 'lucide-react';
import { StocktakeRecord, ClinicSettings } from '../types';
import { displayStaffName } from '../utils/displayStaffName';

interface StocktakeReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  stocktakes: StocktakeRecord[];
  currency: string;
  clinicSettings: ClinicSettings | null;
  onExportCSV: () => void;
}

export default function StocktakeReportModal({
  isOpen,
  onClose,
  stocktakes,
  currency,
  clinicSettings,
  onExportCSV,
}: StocktakeReportModalProps) {
  if (!isOpen) return null;

  const balancedCount = stocktakes.filter((s) => s.status === 'balanced').length;
  const shortages = stocktakes.filter((s) => s.status === 'shortage');
  const surpluses = stocktakes.filter((s) => s.status === 'surplus');
  const totalShortageVal = shortages.reduce((sum, s) => sum + Math.abs(s.varianceValue), 0);
  const totalSurplusVal = surpluses.reduce((sum, s) => sum + s.varianceValue, 0);
  const netVarianceVal = stocktakes.reduce((sum, s) => sum + s.varianceValue, 0);

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 print:p-0 print:bg-white">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] max-w-4xl w-full shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 print:max-h-none print:overflow-visible print:border-none print:shadow-none print:p-0 print:my-0">
        <div className="flex justify-between items-center border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-3.5 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#ede9fe] dark:bg-[#2a1f5c] rounded-[10px] text-[#5b3fd0] dark:text-[#c4b5fd]">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1a1d33] dark:text-white">Official Stocktake Audit Report</h3>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
                Physical count verification, variance ledger &amp; valuation discrepancy audit
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-semibold text-xs rounded-[10px] shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Print Document</span>
            </button>

            <button
              type="button"
              onClick={onExportCSV}
              className="px-3.5 py-2 bg-[#f4f5fb] hover:bg-[#ede9fe] dark:bg-[#1b2141] dark:hover:bg-[#2a1f5c] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#b9bfdc] dark:border-[#3a4180] font-semibold text-xs rounded-[10px] transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white rounded-[10px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE REPORT DOCUMENT BODY */}
        <div className="flex-1 overflow-y-auto min-h-0 p-5 print:p-0 print:overflow-visible">
        <div id="stocktake-print-report" className="print-container space-y-6 text-[#1a1d33] dark:text-[#e8eaf6] print:bg-white print:text-black">
          {/* Document Header */}
          <div className="border-b-2 border-[#1a1d33] dark:border-[#d9dcee] print:border-black pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-black uppercase tracking-tight text-[#1a1d33] dark:text-white print:text-black font-sans">
                {clinicSettings?.clinicName || 'MEDITRACK PRO CLINIC'}
              </h1>
              {(clinicSettings?.clinicAddress || clinicSettings?.clinicPhone) && (
                <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] print:text-slate-600 font-sans mt-0.5">
                  {[clinicSettings?.clinicAddress, clinicSettings?.clinicPhone ? `Tel: ${clinicSettings.clinicPhone}` : ''].filter(Boolean).join(' • ')}
                </p>
              )}
              <div className="text-xs font-bold text-[#5b3fd0] dark:text-[#c4b5fd] print:text-purple-700 mt-1 uppercase tracking-wider font-mono">
                Department of Pharmacy &amp; Inventory Control • Bulk Warehouse Audit
              </div>
            </div>

            <div className="text-right text-xs font-mono tabular-nums">
              <div className="font-bold text-[#1a1d33] dark:text-white print:text-black">AUDIT REPORT</div>
              <div className="text-[#4a5072] dark:text-[#b4bad6] print:text-slate-600">Date: {new Date().toLocaleDateString('en-GB')}</div>
              <div className="text-[#4a5072] dark:text-[#b4bad6] print:text-slate-600">Time: {new Date().toLocaleTimeString()}</div>
              <div className="text-[#4a5072] dark:text-[#b4bad6] print:text-slate-600">Total Audited: {stocktakes.length} Records</div>
            </div>
          </div>

          {/* Executive Summary Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] print:bg-slate-50 p-4 rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] print:border-slate-300 text-center font-mono tabular-nums">
            <div>
              <span className="text-[10px] uppercase text-[#4a5072] dark:text-[#b4bad6] print:text-slate-500 block font-sans font-bold">Total Items Audited</span>
              <span className="text-base font-extrabold text-[#1a1d33] dark:text-white print:text-black">{stocktakes.length}</span>
            </div>

            <div>
              <span className="text-[10px] uppercase text-emerald-700 dark:text-emerald-300 print:text-emerald-800 block font-sans font-bold">Balanced Records</span>
              <span className="text-base font-extrabold text-emerald-700 dark:text-emerald-300 print:text-emerald-800">{balancedCount} (100% Match)</span>
            </div>

            <div>
              <span className="text-[10px] uppercase text-rose-700 dark:text-rose-300 print:text-rose-800 block font-sans font-bold">Shortage Incidents</span>
              <span className="text-base font-extrabold text-rose-600 dark:text-rose-400 print:text-rose-700">
                {shortages.length} (-{currency} {totalShortageVal.toLocaleString()})
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase text-[#5b3fd0] dark:text-[#c4b5fd] print:text-slate-700 block font-sans font-bold">Net Audit Discrepancy</span>
              <span className={`text-base font-extrabold ${netVarianceVal >= 0 ? 'text-[#5b3fd0] dark:text-[#c4b5fd] print:text-black' : 'text-rose-600 dark:text-rose-400 print:text-rose-700'}`}>
                {netVarianceVal >= 0 ? `+${currency} ${netVarianceVal.toLocaleString()}` : `-${currency} ${Math.abs(netVarianceVal).toLocaleString()}`}
              </span>
            </div>
          </div>

          {/* Audit Ledger Table */}
          <div className="overflow-x-auto rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] print:border-slate-300">
            <table className="min-w-full divide-y divide-[#d9dcee] dark:divide-[#2c3262] print:divide-slate-300 text-xs text-left">
              <thead className="bg-[#f4f5fb] dark:bg-[#0b0e1f] print:bg-slate-100 text-[10px] uppercase font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] print:text-slate-700">
                <tr>
                  <th className="px-3 py-2.5">Date &amp; ID</th>
                  <th className="px-3 py-2.5">Item Code &amp; Name</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5 text-center">System Qty</th>
                  <th className="px-3 py-2.5 text-center">Physical Qty</th>
                  <th className="px-3 py-2.5 text-center">Variance</th>
                  <th className="px-3 py-2.5 text-right">Cost Price</th>
                  <th className="px-3 py-2.5 text-right">Discrepancy Value</th>
                  <th className="px-3 py-2.5">Reason &amp; Auditor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d9dcee]/70 dark:divide-[#2c3262]/70 print:divide-slate-200 text-[#1a1d33] dark:text-[#e8eaf6] print:text-black font-sans">
                {stocktakes.map((rec) => {
                  const dateObj = new Date(rec.timestamp);
                  return (
                    <tr key={rec.id} className="text-xs">
                      <td className="px-3 py-2 font-mono tabular-nums">
                        <span className="font-bold block">{rec.id}</span>
                        <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] print:text-slate-500">{dateObj.toLocaleDateString('en-GB')}</span>
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-bold">{rec.itemName}</div>
                        <span className="text-[10px] font-mono text-[#4a5072] dark:text-[#b4bad6] print:text-slate-500">{rec.itemCode}</span>
                      </td>
                      <td className="px-3 py-2 text-[#4a5072] dark:text-[#b4bad6] print:text-slate-600">{rec.category}</td>
                      <td className="px-3 py-2 text-center font-mono tabular-nums">{rec.systemStock} {rec.unit}</td>
                      <td className="px-3 py-2 text-center font-mono tabular-nums font-bold text-[#5b3fd0] dark:text-[#c4b5fd] print:text-black">{rec.physicalCount} {rec.unit}</td>
                      <td className="px-3 py-2 text-center font-mono tabular-nums font-bold">
                        {rec.status === 'balanced' && <span className="text-emerald-700 dark:text-emerald-400 print:text-emerald-800">0</span>}
                        {rec.status === 'shortage' && <span className="text-rose-600 dark:text-rose-400 print:text-rose-700">{rec.varianceQty}</span>}
                        {rec.status === 'surplus' && <span className="text-amber-700 dark:text-amber-400 print:text-amber-800">+{rec.varianceQty}</span>}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{currency} {rec.costPrice}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums font-bold">
                        {rec.varianceValue === 0 ? (
                          <span className="text-[#4a5072] dark:text-[#b4bad6]">--</span>
                        ) : rec.varianceValue > 0 ? (
                          <span className="text-amber-700 dark:text-amber-400 print:text-amber-800">+{currency} {rec.varianceValue.toLocaleString()}</span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400 print:text-rose-700">-{currency} {Math.abs(rec.varianceValue).toLocaleString()}</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-[11px]">
                        <div className="font-medium text-[#1a1d33] dark:text-[#e8eaf6] print:text-black">{rec.reason}</div>
                        <div className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] print:text-slate-500">By: {displayStaffName(rec.conductedBy)}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Official Sign-off Box */}
          <div className="grid grid-cols-3 gap-8 pt-8 border-t border-[#d9dcee] dark:border-[#2c3262] print:border-slate-300 text-xs font-sans">
            <div className="space-y-10">
              <div className="border-b border-[#b9bfdc] dark:border-[#3a4180] print:border-slate-400 pb-1"></div>
              <div>
                <div className="font-bold">Count verification</div>
                <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] print:text-slate-500">Signature &amp; date</div>
              </div>
            </div>

            <div className="space-y-10">
              <div className="border-b border-[#b9bfdc] dark:border-[#3a4180] print:border-slate-400 pb-1"></div>
              <div>
                <div className="font-bold">Internal Audit Verification</div>
                <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] print:text-slate-500">Signature &amp; date</div>
              </div>
            </div>

            <div className="space-y-10">
              <div className="border-b border-[#b9bfdc] dark:border-[#3a4180] print:border-slate-400 pb-1"></div>
              <div>
                <div className="font-bold">Approval Signature</div>
                <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] print:text-slate-500">Signature &amp; date</div>
              </div>
            </div>
          </div>
        </div>
        </div>

        <div className="flex justify-end gap-2 px-5 py-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-t border-[#d9dcee] dark:border-[#2c3262] shrink-0 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-white dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-xs rounded-[10px] cursor-pointer"
          >
            Close Report
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-5 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-semibold text-xs rounded-[10px] cursor-pointer shadow-xs transition-all flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>Print Stocktake Audit</span>
          </button>
        </div>
      </div>
    </div>
  );
}
