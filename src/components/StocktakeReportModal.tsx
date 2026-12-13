import React from 'react';
import { FileText, Printer, Download, X } from 'lucide-react';
import { StocktakeRecord, ClinicSettings } from '../types';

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
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full p-6 space-y-6 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150 my-8">
        <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-4 no-print">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-100 dark:bg-purple-950/80 rounded-xl text-purple-600 dark:text-purple-400">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Official Stocktake Audit Report</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Physical count verification, variance ledger & valuation discrepancy audit
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Print Document</span>
            </button>

            <button
              type="button"
              onClick={onExportCSV}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE REPORT DOCUMENT BODY */}
        <div id="stocktake-print-report" className="print-container space-y-6 text-slate-800 dark:text-slate-200">
          {/* Document Header */}
          <div className="border-b-2 border-slate-900 dark:border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-black uppercase tracking-tight text-slate-900 dark:text-slate-100 font-sans">
                {clinicSettings?.clinicName || 'MEDITRACK PRO CLINIC'}
              </h1>
              <p className="text-xs text-slate-500 font-sans mt-0.5">
                {clinicSettings?.clinicAddress || 'Main Campus Healthcare Centre'} • Tel: {clinicSettings?.clinicPhone || '+265 888 000 000'}
              </p>
              <div className="text-xs font-bold text-purple-700 dark:text-purple-400 mt-1 uppercase tracking-wider font-mono">
                Department of Pharmacy & Inventory Control • Bulk Warehouse Audit
              </div>
            </div>

            <div className="text-right text-xs font-mono">
              <div className="font-bold text-slate-900 dark:text-slate-100">AUDIT REPORT</div>
              <div className="text-slate-500">Date: {new Date().toLocaleDateString('en-GB')}</div>
              <div className="text-slate-500">Time: {new Date().toLocaleTimeString()}</div>
              <div className="text-slate-500">Total Audited: {stocktakes.length} Records</div>
            </div>
          </div>

          {/* Executive Summary Metrics */}
          <div className="grid grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-800/80 p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-center font-mono">
            <div>
              <span className="text-[10px] uppercase text-slate-500 block font-sans font-bold">Total Items Audited</span>
              <span className="text-base font-extrabold text-slate-900 dark:text-slate-100">{stocktakes.length}</span>
            </div>

            <div>
              <span className="text-[10px] uppercase text-emerald-700 dark:text-emerald-300 block font-sans font-bold">Balanced Records</span>
              <span className="text-base font-extrabold text-emerald-700 dark:text-emerald-300">{balancedCount} (100% Match)</span>
            </div>

            <div>
              <span className="text-[10px] uppercase text-rose-700 dark:text-rose-300 block font-sans font-bold">Shortage Incidents</span>
              <span className="text-base font-extrabold text-rose-600 dark:text-rose-400">
                {shortages.length} (-{currency} {totalShortageVal.toLocaleString()})
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase text-blue-700 dark:text-blue-300 block font-sans font-bold">Net Audit Discrepancy</span>
              <span className={`text-base font-extrabold ${netVarianceVal >= 0 ? 'text-blue-700 dark:text-blue-300' : 'text-rose-600 dark:text-rose-400'}`}>
                {netVarianceVal >= 0 ? `+${currency} ${netVarianceVal.toLocaleString()}` : `-${currency} ${Math.abs(netVarianceVal).toLocaleString()}`}
              </span>
            </div>
          </div>

          {/* Audit Ledger Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-xs text-left">
              <thead className="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase font-mono font-bold text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Date & ID</th>
                  <th className="px-3 py-2.5">Item Code & Name</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5 text-center">System Qty</th>
                  <th className="px-3 py-2.5 text-center">Physical Qty</th>
                  <th className="px-3 py-2.5 text-center">Variance</th>
                  <th className="px-3 py-2.5 text-right">Cost Price</th>
                  <th className="px-3 py-2.5 text-right">Discrepancy Value</th>
                  <th className="px-3 py-2.5">Reason & Auditor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200 font-sans">
                {stocktakes.map((rec) => {
                  const dateObj = new Date(rec.timestamp);
                  return (
                    <tr key={rec.id} className="text-xs">
                      <td className="px-3 py-2 font-mono">
                        <span className="font-bold block">{rec.id}</span>
                        <span className="text-[10px] text-slate-400">{dateObj.toLocaleDateString('en-GB')}</span>
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-bold">{rec.itemName}</div>
                        <span className="text-[10px] font-mono text-slate-500">{rec.itemCode}</span>
                      </td>
                      <td className="px-3 py-2 text-slate-500">{rec.category}</td>
                      <td className="px-3 py-2 text-center font-mono">{rec.systemStock} {rec.unit}</td>
                      <td className="px-3 py-2 text-center font-mono font-bold text-blue-700 dark:text-blue-300">{rec.physicalCount} {rec.unit}</td>
                      <td className="px-3 py-2 text-center font-mono font-bold">
                        {rec.status === 'balanced' && <span className="text-emerald-700 dark:text-emerald-400">0</span>}
                        {rec.status === 'shortage' && <span className="text-rose-600 dark:text-rose-400">{rec.varianceQty}</span>}
                        {rec.status === 'surplus' && <span className="text-amber-700 dark:text-amber-400">+{rec.varianceQty}</span>}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">{currency} {rec.costPrice}</td>
                      <td className="px-3 py-2 text-right font-mono font-bold">
                        {rec.varianceValue === 0 ? (
                          <span className="text-slate-400">--</span>
                        ) : rec.varianceValue > 0 ? (
                          <span className="text-amber-700 dark:text-amber-400">+{currency} {rec.varianceValue.toLocaleString()}</span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400">-{currency} {Math.abs(rec.varianceValue).toLocaleString()}</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-[11px]">
                        <div className="font-medium text-slate-800 dark:text-slate-200">{rec.reason}</div>
                        <div className="text-[10px] text-slate-400">By: {rec.conductedBy}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Official Sign-off Box */}
          <div className="grid grid-cols-3 gap-8 pt-8 border-t border-slate-200 dark:border-slate-700 text-xs font-sans">
            <div className="space-y-10">
              <div className="border-b border-slate-400 pb-1"></div>
              <div>
                <div className="font-bold">Stock Auditor Signature</div>
                <div className="text-[11px] text-slate-500">Chief Pharmacist Chisomo</div>
              </div>
            </div>

            <div className="space-y-10">
              <div className="border-b border-slate-400 pb-1"></div>
              <div>
                <div className="font-bold">Internal Audit Verification</div>
                <div className="text-[11px] text-slate-500">Finance & Compliance Officer</div>
              </div>
            </div>

            <div className="space-y-10">
              <div className="border-b border-slate-400 pb-1"></div>
              <div>
                <div className="font-bold">Medical Director Approval</div>
                <div className="text-[11px] text-slate-500">Hospital Superintendent</div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
          >
            Close Report
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl cursor-pointer shadow-xs transition-all flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>Print Stocktake Audit</span>
          </button>
        </div>
      </div>
    </div>
  );
}
