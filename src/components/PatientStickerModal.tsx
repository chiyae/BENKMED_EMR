import React, { useEffect, useRef, useState } from 'react';
import { Patient, Vitals } from '../types';
import { 
  X, 
  Printer, 
  QrCode, 
  Barcode as BarcodeIcon, 
  User, 
  Calendar, 
  MapPin, 
  Phone, 
  ShieldCheck, 
  Activity, 
  Heart, 
  Building2, 
  Check, 
  Copy, 
  FileText,
  Clock
} from 'lucide-react';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';

interface PatientStickerModalProps {
  patient: Patient | null;
  isOpen: boolean;
  onClose: () => void;
  clinicName?: string;
  vitals?: Vitals[];
  onInitiateTriage?: (patientId: string) => void;
}

export default function PatientStickerModal({
  patient,
  isOpen,
  onClose,
  clinicName = 'MediCore OPD Clinic',
  vitals = [],
  onInitiateTriage
}: PatientStickerModalProps) {
  const [activeTab, setActiveTab] = useState<'sticker' | 'details'>('sticker');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [stickerCopies, setStickerCopies] = useState<number>(1);
  const [copiedId, setCopiedId] = useState(false);
  const barcodeSvgRef = useRef<SVGSVGElement | null>(null);

  const patientVitals = patient ? vitals.filter(v => v.patientId === patient.id) : [];
  const latestVitals = patientVitals[0];

  const effectiveClinicName = clinicName && clinicName.trim().length > 0 
    ? clinicName.trim() 
    : 'MediCore OPD Clinic';

  // Format Date of Birth helper
  const formattedDob = patient?.dob ? patient.dob : (patient?.age ? `Age: ${patient.age} Yrs` : 'N/A');
  
  // Format Registration Date helper
  const formatRegDate = (isoString?: string) => {
    if (!isoString) return new Date().toLocaleDateString('en-GB');
    try {
      const d = new Date(isoString);
      return `${d.toLocaleDateString('en-GB')} ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
    } catch {
      return isoString.slice(0, 10);
    }
  };

  // Generate Barcode & QR Code whenever modal opens or patient changes
  useEffect(() => {
    if (!isOpen || !patient) return;

    // 1. Generate Barcode (Code 128)
    if (barcodeSvgRef.current) {
      try {
        JsBarcode(barcodeSvgRef.current, patient.id, {
          format: 'CODE128',
          width: 1.6,
          height: 38,
          displayValue: false, // We render our own clean monospace text
          margin: 0,
          background: '#ffffff',
          lineColor: '#000000'
        });
      } catch (err) {
        console.error('Barcode generation error:', err);
      }
    }

    // 2. Generate QR Code
    const qrPayload = JSON.stringify({
      id: patient.id,
      name: patient.name,
      dob: patient.dob || `${patient.age}Y`,
      gender: patient.gender,
      phone: patient.phone,
      regDate: patient.registeredAt?.slice(0, 10) || new Date().toISOString().slice(0, 10),
      clinic: effectiveClinicName
    });

    QRCode.toDataURL(qrPayload, {
      width: 180,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#ffffff'
      },
      errorCorrectionLevel: 'M'
    })
      .then(url => setQrCodeDataUrl(url))
      .catch(err => console.error('QR code generation error:', err));

  }, [isOpen, patient, effectiveClinicName, activeTab]);

  if (!isOpen || !patient) return null;

  const handleCopyId = () => {
    navigator.clipboard.writeText(patient.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 animate-fade-in">
      <div className="bg-white dark:bg-[#151a33] rounded-[14px] border border-[#d9dcee] dark:border-[#2c3262] shadow-2xl max-w-2xl w-full animate-scale-up max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] border border-[#c4b5fd] dark:border-[#4c3a94] flex items-center justify-center text-[#5b3fd0] dark:text-[#c4b5fd] font-bold text-sm shrink-0">
              {patient.name[0]}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-headline font-bold text-sm text-[#1a1d33] dark:text-white">
                  {patient.name}
                </h3>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#c4b5fd] dark:border-[#4c3a94] flex items-center gap-1">
                  {patient.id}
                  <button
                    type="button"
                    onClick={handleCopyId}
                    title="Copy Patient ID"
                    className="hover:opacity-80 cursor-pointer"
                  >
                    {copiedId ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                </span>
                {patient.queueNumber && (
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-[6px] bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                    {patient.queueNumber}
                  </span>
                )}
                {patient.priority === 'urgent' && (
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-[6px] bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 uppercase">
                    Urgent
                  </span>
                )}
              </div>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums">
                {patient.gender} • {patient.ageValue ?? patient.age} {patient.ageUnit === 'months' ? 'Mos' : 'Yrs'} {patient.dob ? `(DOB: ${patient.dob})` : ''} • Phone: {patient.phone}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white rounded-[10px] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top View Selector Tabs */}
        <div className="px-5 py-2 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] shrink-0">
          <div className="flex bg-white dark:bg-[#151a33] p-1 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('sticker')}
              className={`flex-1 py-1.5 rounded-[8px] text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'sticker'
                  ? 'bg-[#7c5cf0] text-white shadow-xs'
                  : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Patient ID Sticker (A8 Landscape)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('details')}
              className={`flex-1 py-1.5 rounded-[8px] text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'details'
                  ? 'bg-[#7c5cf0] text-white shadow-xs'
                  : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Full Patient Details</span>
            </button>
          </div>
        </div>

        {/* Modal Body Container */}
        <div className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-5 space-y-3">
          
          {/* ========================================================= */}
          {/* TAB 1: A8 STICKER LIVE PREVIEW & CONTROLS */}
          {/* ========================================================= */}
          {activeTab === 'sticker' && (
            <div className="space-y-3">
              
              {/* Sticker Controls Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#ede9fe]/60 dark:bg-[#2a1f5c]/40 p-2.5 rounded-[12px] border border-[#c4b5fd] dark:border-[#4c3a94]">
                <div className="flex items-center gap-2 text-xs text-[#1a1d33] dark:text-white font-medium">
                  <span className="p-1.5 rounded-[8px] bg-[#7c5cf0] text-white shadow-2xs">
                    <BarcodeIcon className="w-4 h-4" />
                  </span>
                  <div>
                    <strong className="block text-xs">A8 Landscape Sticker Label (74mm × 52mm)</strong>
                    <span className="text-[11px] text-[#5b3fd0] dark:text-[#c4b5fd] font-sans">
                      Standard patient folder, wristband &amp; prescription card size
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <label className="text-xs font-mono font-bold text-[#1a1d33] dark:text-[#e8eaf6] flex items-center gap-1.5">
                    <span>Copies:</span>
                    <select
                      value={stickerCopies}
                      onChange={(e) => setStickerCopies(parseInt(e.target.value) || 1)}
                      className="text-xs font-mono font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] px-2 py-1 bg-white dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white focus:outline-hidden focus:border-[#7c5cf0]"
                    >
                      <option value={1}>1 copy</option>
                      <option value={2}>2 copies</option>
                      <option value={3}>3 copies</option>
                      <option value={4}>4 copies</option>
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="px-3.5 py-1.5 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-xs rounded-[10px] shadow-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Sticker (A8)</span>
                  </button>
                </div>
              </div>

              {/* Live Visual Preview Container (Scaled for viewing on screen) */}
              <div className="flex justify-center p-3.5 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
                
                {/* Visual Representation of A8 Landscape Sticker (74mm x 52mm ratio ~ 1.423 ratio) */}
                <div className="w-[340px] sm:w-[380px] bg-white text-black p-3.5 rounded-xl border-2 border-slate-400 shadow-md font-sans text-left space-y-1.5 relative overflow-hidden select-none">
                  
                  {/* Top Header: Clinic Name & OPD Label */}
                  <div className="flex items-center justify-between border-b-2 border-black pb-1">
                    <div className="flex items-center gap-1 overflow-hidden">
                      <div className="w-4 h-4 rounded bg-purple-700 text-white flex items-center justify-center font-black text-[9px] shrink-0">
                        +
                      </div>
                      <h4 className="font-bold text-[11px] uppercase tracking-wider text-black truncate max-w-[200px] leading-tight font-headline">
                        {effectiveClinicName}
                      </h4>
                    </div>
                    <span className="text-[9px] font-mono font-black uppercase px-1.5 py-0.2 bg-black text-white rounded">
                      {patient.queueNumber ? `${patient.queueNumber}${patient.priority === 'urgent' ? ' · URGENT' : ''}` : 'OPD PATIENT'}
                    </span>
                  </div>

                  {/* Patient Name (Prominent & Clear) */}
                  <div className="pt-0.5">
                    <h2 className="font-bold text-sm text-black leading-tight truncate uppercase tracking-tight font-headline">
                      {patient.name}
                    </h2>
                  </div>

                  {/* Key Demographics Row */}
                  <div className="grid grid-cols-2 gap-x-2 text-[10px] leading-tight font-mono text-black font-semibold">
                    <div>
                      <span className="text-gray-600 uppercase text-[9px] block">ID / OPD No:</span>
                      <strong className="text-xs text-black font-black">{patient.id}</strong>
                    </div>
                    <div>
                      <span className="text-gray-600 uppercase text-[9px] block">DOB / Age:</span>
                      <span>
                        {patient.dob ? patient.dob : 'N/A'} ({patient.ageValue ?? patient.age}
                        {patient.ageUnit === 'months' ? 'M' : 'Y'} • {patient.gender[0]})
                      </span>
                    </div>
                  </div>

                  {/* Reg Date & Address Row */}
                  <div className="grid grid-cols-2 gap-x-2 text-[9px] leading-tight font-mono text-gray-800">
                    <div>
                      <span className="text-gray-600 uppercase text-[8px] block">Registered:</span>
                      <span className="truncate block">{formatRegDate(patient.registeredAt)}</span>
                    </div>
                    <div>
                      <span className="text-gray-600 uppercase text-[8px] block">Address:</span>
                      <span className="truncate block" title={patient.address}>{patient.address || 'N/A'}</span>
                    </div>
                  </div>

                  {/* Codes Row: Barcode + QR Code */}
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t-2 border-black/80">
                    {/* Barcode Vector */}
                    <div className="flex-1 flex flex-col items-center">
                      <svg ref={barcodeSvgRef} className="w-full max-h-[34px]" />
                      <span className="text-[8px] font-mono font-bold tracking-widest text-black mt-0.5">
                        *{patient.id}*
                      </span>
                    </div>

                    {/* QR Code Image */}
                    {qrCodeDataUrl && (
                      <div className="shrink-0 p-0.5 bg-white border border-black rounded">
                        <img 
                          src={qrCodeDataUrl} 
                          alt={`QR ${patient.id}`} 
                          className="w-12 h-12 object-contain"
                        />
                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* Print Hint Info Box */}
              <div className="p-2.5 bg-blue-50 dark:bg-blue-950/40 rounded-[10px] border border-blue-200 dark:border-blue-800 text-[11px] text-blue-800 dark:text-blue-200 flex items-center gap-2">
                <Printer className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <div>
                  <strong>Printing on A8 landscape (74mm × 52mm):</strong>{' '}
                  <span className="text-blue-700 dark:text-blue-300">
                    Print dialog automatically targets standard 74mm × 52mm sticker and badge printers.
                  </span>
                </div>
              </div>

            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: FULL PATIENT DETAILS VIEW */}
          {/* ========================================================= */}
          {activeTab === 'details' && (
            <div className="space-y-4">
              
              {/* Demographics Card */}
              <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 font-mono flex items-center gap-1.5">
                  <User className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  Demographics & Registration Information
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-400 uppercase block font-mono">Patient ID / OPD</span>
                    <strong className="text-purple-700 dark:text-purple-300 font-mono font-bold text-sm">{patient.id}</strong>
                  </div>

                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-400 uppercase block font-mono">Full Legal Name</span>
                    <strong className="text-slate-900 dark:text-slate-100 font-bold">{patient.name}</strong>
                  </div>

                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-400 uppercase block font-mono">Gender / Sex</span>
                    <strong className="text-slate-900 dark:text-slate-100">{patient.gender}</strong>
                  </div>

                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-400 uppercase block font-mono">Date of Birth</span>
                    <strong className="text-slate-900 dark:text-slate-100 font-mono">{patient.dob || 'Not recorded'}</strong>
                  </div>

                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-400 uppercase block font-mono">Age</span>
                    <strong className="text-slate-900 dark:text-slate-100">
                      {patient.ageValue ?? patient.age} {patient.ageUnit === 'months' ? 'months old' : 'years old'}
                    </strong>
                  </div>

                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-400 uppercase block font-mono">Phone / Alt Phone</span>
                    <strong className="text-slate-900 dark:text-slate-100 font-mono block">{patient.phone || 'N/A'}</strong>
                    {patient.alternativePhone && (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">Alt: {patient.alternativePhone}</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-400 uppercase block font-mono">Location / Address</span>
                    <p className="text-slate-900 dark:text-slate-100 font-medium flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {patient.address || 'N/A'}
                    </p>
                    {(patient.areaVillage || patient.traditionalAuthority || patient.nearestLandmark) && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 space-x-2">
                        {patient.areaVillage && <span>Area: {patient.areaVillage}</span>}
                        {patient.traditionalAuthority && <span>• TA: {patient.traditionalAuthority}</span>}
                        {patient.nearestLandmark && <span>• Landmark: {patient.nearestLandmark}</span>}
                      </div>
                    )}
                  </div>

                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-400 uppercase block font-mono">Registered On &amp; Queue Routing</span>
                    <p className="text-slate-900 dark:text-slate-100 font-mono font-medium flex items-center gap-1.5 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {formatRegDate(patient.registeredAt)}
                    </p>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 flex flex-wrap gap-1.5 font-mono">
                      {patient.destinationQueue && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 uppercase text-[10px]">
                          {patient.destinationQueue}
                        </span>
                      )}
                      {patient.visitType && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 capitalize text-[10px]">
                          {patient.visitType.replace('_', '-')}
                        </span>
                      )}
                      {patient.consentSmsReminders && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px]">
                          SMS Consented
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Next of Kin Card */}
              <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 font-mono flex items-center gap-1.5">
                  <Heart className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  Next of Kin / Emergency Contact
                </h4>

                {patient.nextOfKinName ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] text-slate-400 uppercase block font-mono">NOK Name</span>
                      <strong className="text-slate-900 dark:text-slate-100">{patient.nextOfKinName}</strong>
                    </div>

                    <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] text-slate-400 uppercase block font-mono">Relationship</span>
                      <strong className="text-slate-900 dark:text-slate-100">{patient.nextOfKinRelationship || 'Relative'}</strong>
                    </div>

                    <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] text-slate-400 uppercase block font-mono">NOK Phone</span>
                      <strong className="text-slate-900 dark:text-slate-100 font-mono">{patient.nextOfKinPhone || 'N/A'}</strong>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">No next of kin contact recorded for this patient.</p>
                )}
              </div>

              {/* Billing / Insurance Scheme Card */}
              <div className="p-4 bg-purple-50/50 dark:bg-purple-950/30 rounded-2xl border border-purple-200 dark:border-purple-800/60 space-y-2">
                <h4 className="font-bold text-xs uppercase tracking-wider text-purple-900 dark:text-purple-300 font-mono flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                  Health Insurance / Billing Scheme
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-purple-200 dark:border-purple-800/80">
                    <span className="text-[10px] text-slate-400 uppercase block font-mono">Billing Category</span>
                    <strong className="text-purple-900 dark:text-purple-200 text-sm">
                      {patient.insuranceProviderName || 'Cash / Direct Self-Pay'}
                    </strong>
                  </div>

                  <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-purple-200 dark:border-purple-800/80">
                    <span className="text-[10px] text-slate-400 uppercase block font-mono">Policy / Member ID</span>
                    <strong className="text-slate-900 dark:text-slate-100 font-mono">
                      {patient.insurancePolicyNumber || 'Not applicable'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Recent Vitals Signs (if recorded) */}
              {latestVitals && (
                <div className="p-4 bg-teal-50/50 dark:bg-teal-950/30 rounded-2xl border border-teal-200 dark:border-teal-800/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-teal-900 dark:text-teal-300 font-mono flex items-center gap-1.5">
                      <Activity className="w-4 h-4 text-teal-600" />
                      Latest Recorded Triage Vitals
                    </h4>
                    <span className="text-[10px] text-teal-800 dark:text-teal-300 font-mono">
                      Recorded by: {latestVitals.recordedBy}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono">
                    <div className="p-2 bg-white dark:bg-slate-800 rounded-xl border border-teal-200 dark:border-teal-800 text-center">
                      <span className="text-[10px] text-slate-400 uppercase block">Blood Pressure</span>
                      <strong className="text-teal-900 dark:text-teal-200 font-bold">{latestVitals.bpSystolic}/{latestVitals.bpDiastolic}</strong>
                    </div>
                    <div className="p-2 bg-white dark:bg-slate-800 rounded-xl border border-teal-200 dark:border-teal-800 text-center">
                      <span className="text-[10px] text-slate-400 uppercase block">Temp</span>
                      <strong className="text-teal-900 dark:text-teal-200 font-bold">{latestVitals.temp}°C</strong>
                    </div>
                    <div className="p-2 bg-white dark:bg-slate-800 rounded-xl border border-teal-200 dark:border-teal-800 text-center">
                      <span className="text-[10px] text-slate-400 uppercase block">Pulse</span>
                      <strong className="text-teal-900 dark:text-teal-200 font-bold">{latestVitals.heartRate} bpm</strong>
                    </div>
                    <div className="p-2 bg-white dark:bg-slate-800 rounded-xl border border-teal-200 dark:border-teal-800 text-center">
                      <span className="text-[10px] text-slate-400 uppercase block">SpO2</span>
                      <strong className="text-teal-900 dark:text-teal-200 font-bold">{latestVitals.spo2}%</strong>
                    </div>
                    <div className="p-2 bg-white dark:bg-slate-800 rounded-xl border border-teal-200 dark:border-teal-800 text-center">
                      <span className="text-[10px] text-slate-400 uppercase block">Weight</span>
                      <strong className="text-teal-900 dark:text-teal-200 font-bold">{latestVitals.weight} kg</strong>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}

        </div>

        {/* Modal Footer Actions */}
        <div className="flex items-center justify-between px-5 py-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-t border-[#d9dcee] dark:border-[#2c3262] shrink-0">
          <div className="flex items-center gap-2">
            {onInitiateTriage && patient.status !== 'waiting_triage' && (
              <button
                type="button"
                onClick={() => {
                  onInitiateTriage(patient.id);
                  onClose();
                }}
                className="px-3.5 py-2 rounded-[10px] bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/80 text-teal-800 dark:text-teal-200 text-xs font-bold border border-teal-200 dark:border-teal-800 cursor-pointer flex items-center gap-1.5"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Send to Triage Queue</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] text-xs font-bold hover:bg-white dark:hover:bg-[#1b2141] cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-5 py-2 rounded-[10px] bg-[#7c5cf0] hover:bg-[#6a48e0] text-white text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print A8 Sticker</span>
            </button>
          </div>
        </div>

      </div>

      {/* ========================================================= */}
      {/* HIDDEN PRINT CONTAINER (Rendered exclusively during window.print()) */}
      {/* Targets standard A8 Landscape (74mm x 52mm) Sticker Paper */}
      {/* ========================================================= */}
      <div className="print-container hidden print:block">
        <style>{`
            @page {
              size: 74mm 52mm landscape;
              margin: 0;
            }
            @media print {
              html, body {
                width: 74mm !important;
                height: 52mm !important;
                margin: 0 !important;
                padding: 0 !important;
                background: #ffffff !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              .print-container {
                display: block !important;
                position: absolute !important;
                left: 0 !important;
                top: 0 !important;
                width: 74mm !important;
                height: 52mm !important;
                padding: 2.5mm !important;
                margin: 0 !important;
                box-sizing: border-box !important;
                background: #ffffff !important;
              }
              .a8-sticker-page {
                width: 100% !important;
                height: 100% !important;
                page-break-after: always;
                box-sizing: border-box !important;
                display: flex !important;
                flex-direction: column !important;
                justify-content: space-between !important;
                font-family: 'PT Sans', Arial, sans-serif !important;
                color: #000000 !important;
              }
            }
        `}</style>

        {Array.from({ length: stickerCopies }).map((_, copyIndex) => (
          <div key={`sticker-copy-${copyIndex}`} className="a8-sticker-page">
            
            {/* Top Row: Clinic Name & OPD Type */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1.5px solid #000000', paddingBottom: '1mm', marginBottom: '1mm' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5mm', overflow: 'hidden' }}>
                <span style={{ fontWeight: '900', fontSize: '8pt', textTransform: 'uppercase', letterSpacing: '0.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '46mm' }}>
                  {effectiveClinicName}
                </span>
              </div>
              <span style={{ fontSize: '6.5pt', fontFamily: 'Source Code Pro, monospace', fontWeight: '900', background: '#000000', color: '#ffffff', padding: '0.3mm 1mm', borderRadius: '1mm', textTransform: 'uppercase' }}>
                {patient.queueNumber ? `${patient.queueNumber}${patient.priority === 'urgent' ? ' !' : ''}` : 'OPD STICKER'}
              </span>
            </div>

            {/* Patient Name (Large & Bold) */}
            <div style={{ marginBottom: '1mm' }}>
              <div style={{ fontWeight: '900', fontSize: '10.5pt', lineHeight: '1.1', textTransform: 'uppercase', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {patient.name}
              </div>
            </div>

            {/* Middle Grid: ID, DOB, Sex, Reg Date, Address */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', rowGap: '0.8mm', columnGap: '1.5mm', fontSize: '6.5pt', fontFamily: 'Source Code Pro, monospace', lineHeight: '1.15', marginBottom: '1mm' }}>
              <div>
                <span style={{ color: '#444444', textTransform: 'uppercase', fontSize: '5.5pt', display: 'block' }}>PATIENT ID:</span>
                <strong style={{ fontSize: '8.5pt', fontWeight: '900', color: '#000000' }}>{patient.id}</strong>
              </div>
              <div>
                <span style={{ color: '#444444', textTransform: 'uppercase', fontSize: '5.5pt', display: 'block' }}>DOB / AGE / SEX:</span>
                <strong style={{ fontSize: '7pt', fontWeight: '800' }}>
                  {patient.dob ? patient.dob : `${patient.ageValue ?? patient.age}${patient.ageUnit === 'months' ? 'M' : 'Y'}`} ({patient.ageValue ?? patient.age}{patient.ageUnit === 'months' ? 'M' : 'Y'} • {patient.gender[0]})
                </strong>
              </div>
              <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <span style={{ color: '#444444', textTransform: 'uppercase', fontSize: '5.5pt', display: 'block' }}>REG DATE:</span>
                <span>{formatRegDate(patient.registeredAt)}</span>
              </div>
              <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <span style={{ color: '#444444', textTransform: 'uppercase', fontSize: '5.5pt', display: 'block' }}>ADDRESS:</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{patient.address || 'N/A'}</span>
              </div>
            </div>

            {/* Bottom Row: SVG Barcode + QR Code */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid #000000', paddingTop: '1mm', marginTop: 'auto' }}>
              
              {/* Barcode */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, paddingRight: '2mm' }}>
                <svg 
                  ref={(node) => {
                    if (node && patient) {
                      try {
                        JsBarcode(node, patient.id, {
                          format: 'CODE128',
                          width: 1.35,
                          height: 24,
                          displayValue: false,
                          margin: 0,
                          background: '#ffffff',
                          lineColor: '#000000'
                        });
                      } catch (e) {}
                    }
                  }} 
                  style={{ width: '100%', maxHeight: '24px' }}
                />
                <span style={{ fontSize: '5.5pt', fontFamily: 'Source Code Pro, monospace', fontWeight: '800', letterSpacing: '0.15em', marginTop: '0.3mm' }}>
                  *{patient.id}*
                </span>
              </div>

              {/* QR Code */}
              {qrCodeDataUrl && (
                <div style={{ padding: '0.2mm', background: '#ffffff', border: '0.5px solid #000000', borderRadius: '0.5mm', flexShrink: 0 }}>
                  <img 
                    src={qrCodeDataUrl} 
                    alt={`QR Code for ${patient.id}`} 
                    style={{ width: '12mm', height: '12mm', display: 'block' }}
                  />
                </div>
              )}
            </div>

          </div>
        ))}
      </div>

    </div>
  );
}
