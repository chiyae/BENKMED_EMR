import React, { useMemo, useState } from 'react';
import { 
  FamilyPlanningClient, 
  FamilyPlanningVisit 
} from '../types';
import { 
  Activity, 
  Scale, 
  Heart, 
  Calendar, 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  AlertTriangle, 
  CheckCircle2, 
  X, 
  Printer, 
  FileText, 
  PlusCircle, 
  Syringe, 
  Pill, 
  Info,
  Clock
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Legend
} from 'recharts';

interface FpVitalsTrendModalProps {
  client: FamilyPlanningClient | null;
  visits: FamilyPlanningVisit[];
  isOpen: boolean;
  onClose: () => void;
  onRecordNewVisit?: (client: FamilyPlanningClient) => void;
}

export default function FpVitalsTrendModal({
  client,
  visits,
  isOpen,
  onClose,
  onRecordNewVisit
}: FpVitalsTrendModalProps) {
  const [activeChartTab, setActiveChartTab] = useState<'all' | 'weight' | 'bp'>('all');

  // Filter and sort visits for this client chronologically
  const clientVisits = useMemo(() => {
    if (!client) return [];
    const list = visits.filter(v => v.fpClientId === client.id || v.patientId === client.patientId);
    return [...list].sort((a, b) => new Date(a.visitDate).getTime() - new Date(b.visitDate).getTime());
  }, [client, visits]);

  // Aggregate vitals timeline data starting with baseline enrollment
  const vitalsTimeline = useMemo(() => {
    if (!client) return [];

    const timeline: Array<{
      date: string;
      formattedDate: string;
      encounter: string;
      method: string;
      weight: number | null;
      bpSys: number | null;
      bpDia: number | null;
      pulse: number | null;
      sideEffects: string;
      notes: string;
    }> = [];

    // 1. Baseline Enrollment Vitals (if exists)
    if (client.enrolledDate) {
      timeline.push({
        date: client.enrolledDate,
        formattedDate: new Date(client.enrolledDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        encounter: 'Baseline Enrollment',
        method: client.currentMethod,
        weight: client.weightKg ?? null,
        bpSys: client.bpSystolic ?? null,
        bpDia: client.bpDiastolic ?? null,
        pulse: client.pulseBpm ?? null,
        sideEffects: 'Baseline',
        notes: client.counselingNotes || 'Enrolled in FP'
      });
    }

    // 2. All subsequent visits
    clientVisits.forEach((v) => {
      // Check if this visit date already matches baseline to avoid duplicate if initial visit was logged
      const visitDateStr = v.visitDate.split('T')[0];
      const isDuplicateBaseline = timeline.length === 1 && timeline[0].date === visitDateStr && timeline[0].encounter === 'Baseline Enrollment';
      
      const encounterLabel = 
        v.visitType === 're_injection' ? 'Re-Injection (DMPA)' :
        v.visitType === 'routine_refill' ? 'Routine Refill' :
        v.visitType === 'insertion' ? 'LARC Insertion' :
        v.visitType === 'removal' ? 'LARC Removal' :
        v.visitType === 'counseling_initiation' ? 'Initiation / Counseling' :
        v.visitType === 'switch_method' ? 'Method Switch' : 'FP Checkup';

      const entry = {
        date: visitDateStr,
        formattedDate: new Date(v.visitDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        encounter: encounterLabel,
        method: v.methodGiven || client.currentMethod,
        weight: v.weightKg ?? null,
        bpSys: v.bpSystolic ?? null,
        bpDia: v.bpDiastolic ?? null,
        pulse: v.pulseBpm ?? null,
        sideEffects: v.sideEffectsReported?.join(', ') || 'None',
        notes: v.notes || ''
      };

      if (isDuplicateBaseline) {
        // Enrich baseline with visit details
        timeline[0] = {
          ...timeline[0],
          weight: v.weightKg ?? timeline[0].weight,
          bpSys: v.bpSystolic ?? timeline[0].bpSys,
          bpDia: v.bpDiastolic ?? timeline[0].bpDia,
          pulse: v.pulseBpm ?? timeline[0].pulse,
          notes: v.notes || timeline[0].notes
        };
      } else {
        timeline.push(entry);
      }
    });

    return timeline;
  }, [client, clientVisits]);

  // Extract valid data points for stats
  const weightPoints = useMemo(() => vitalsTimeline.filter(p => p.weight !== null).map(p => p.weight as number), [vitalsTimeline]);
  const bpSysPoints = useMemo(() => vitalsTimeline.filter(p => p.bpSys !== null).map(p => p.bpSys as number), [vitalsTimeline]);
  const bpDiaPoints = useMemo(() => vitalsTimeline.filter(p => p.bpDia !== null).map(p => p.bpDia as number), [vitalsTimeline]);

  // Statistics calculation
  const baselineWeight = weightPoints.length > 0 ? weightPoints[0] : null;
  const latestWeight = weightPoints.length > 0 ? weightPoints[weightPoints.length - 1] : null;
  const weightDelta = (baselineWeight !== null && latestWeight !== null) ? (latestWeight - baselineWeight) : null;
  const weightDeltaPct = (baselineWeight !== null && latestWeight !== null && baselineWeight > 0) ? ((weightDelta! / baselineWeight) * 100) : null;

  const latestBpSys = bpSysPoints.length > 0 ? bpSysPoints[bpSysPoints.length - 1] : null;
  const latestBpDia = bpDiaPoints.length > 0 ? bpDiaPoints[bpDiaPoints.length - 1] : null;
  const baselineBpSys = bpSysPoints.length > 0 ? bpSysPoints[0] : null;
  const baselineBpDia = bpDiaPoints.length > 0 ? bpDiaPoints[0] : null;

  // Clinical BP classification
  const getBpCategory = (sys: number | null, dia: number | null) => {
    if (sys === null || dia === null) return { label: 'Not Recorded', color: 'text-slate-500 bg-slate-100 dark:bg-slate-800' };
    if (sys >= 140 || dia >= 90) {
      return { label: 'Stage 2 HTN (High Risk)', color: 'text-rose-700 bg-rose-100 dark:text-rose-300 dark:bg-rose-950/80 border-rose-300' };
    }
    if (sys >= 130 || dia >= 80) {
      return { label: 'Stage 1 HTN (Elevated)', color: 'text-amber-700 bg-amber-100 dark:text-amber-300 dark:bg-amber-950/80 border-amber-300' };
    }
    if (sys >= 120 && dia < 80) {
      return { label: 'Elevated BP', color: 'text-yellow-700 bg-yellow-100 dark:text-yellow-300 dark:bg-yellow-950/80 border-yellow-300' };
    }
    return { label: 'Normal BP (<120/80)', color: 'text-emerald-700 bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-950/80 border-emerald-300' };
  };

  const currentBpStatus = getBpCategory(latestBpSys, latestBpDia);

  if (!isOpen || !client) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-[#0b0e1f]/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#151a33] rounded-[12px] shadow-2xl border border-[#d9dcee] dark:border-[#2c3262] w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden text-[#1a1d33] dark:text-[#e8eaf6]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#d9dcee] dark:border-[#2c3262] bg-[#f0f2fa] dark:bg-[#1b2141]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-[#c4b5fd] flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-[#0b0e1f] dark:text-white">
                  {client.patientName} — Weight &amp; Blood Pressure Trends
                </h3>
                <span className="px-2 py-0.5 rounded-[6px] font-mono font-bold text-[11px] border border-[#5b3fd0] dark:border-[#c4b5fd] text-[#5b3fd0] dark:text-[#c4b5fd]">
                  {client.clientNumber}
                </span>
                <span className="text-xs font-medium text-[#4a5072] dark:text-[#b4bad6]">
                  {client.age} yrs · {client.gender}
                </span>
              </div>
              <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5 flex items-center gap-2">
                <span>Method: <strong className="text-[#0b0e1f] dark:text-white">{client.currentMethod}</strong></span>
                <span>·</span>
                <span>Enrolled: {new Date(client.enrolledDate).toLocaleDateString('en-GB')}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onRecordNewVisit && (
              <button
                onClick={() => {
                  onClose();
                  onRecordNewVisit(client);
                }}
                className="hidden sm:inline-flex items-center gap-1.5 min-h-[36px] px-3.5 bg-[#7c5cf0] hover:bg-[#6d4fd6] text-white text-xs font-bold rounded-[8px] transition-colors cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Record Encounter
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 text-[#4a5072] dark:text-[#b4bad6] hover:text-[#0b0e1f] dark:hover:text-white rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1 text-xs">
          
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Weight Metric */}
            <div className="p-3 bg-white dark:bg-[#151a33] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
              <div className="flex items-center justify-between text-[#4a5072] dark:text-[#b4bad6] mb-1">
                <span className="font-bold text-[11px] uppercase tracking-[0.04em] flex items-center gap-1 text-[#5b3fd0] dark:text-[#c4b5fd]">
                  <Scale className="w-3.5 h-3.5" />
                  Weight Monitoring
                </span>
                {weightDelta !== null && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded flex items-center gap-0.5 ${
                    Math.abs(weightDelta) < 0.2 ? 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300' :
                    weightDelta > 0 ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-200' :
                    'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/80 dark:text-cyan-200'
                  }`}>
                    {weightDelta > 0 ? <TrendingUp className="w-3 h-3" /> : weightDelta < 0 ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                    {weightDelta > 0 ? `+${weightDelta.toFixed(1)}` : weightDelta.toFixed(1)} kg
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-bold font-mono text-[#0b0e1f] dark:text-white tabular-nums">
                  {latestWeight !== null ? `${latestWeight} kg` : 'N/A'}
                </span>
                {baselineWeight !== null && (
                  <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6]">
                    (Base: {baselineWeight} kg)
                  </span>
                )}
              </div>
              <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] mt-1">
                {weightDeltaPct !== null ? `${weightDeltaPct >= 0 ? '+' : ''}${weightDeltaPct.toFixed(1)}% total change` : 'Single baseline reading'}
              </p>
            </div>

            {/* Blood Pressure Metric */}
            <div className="p-3 bg-white dark:bg-[#151a33] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
              <div className="flex items-center justify-between text-[#4a5072] dark:text-[#b4bad6] mb-1">
                <span className="font-bold text-[11px] uppercase tracking-[0.04em] flex items-center gap-1 text-[#be123c] dark:text-[#fb7185]">
                  <Heart className="w-3.5 h-3.5" />
                  Blood Pressure &amp; Pulse
                </span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${currentBpStatus.color}`}>
                  {latestBpSys && latestBpDia ? `${latestBpSys}/${latestBpDia}` : 'N/A'}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-bold font-mono text-[#0b0e1f] dark:text-white tabular-nums">
                  {latestBpSys && latestBpDia ? `${latestBpSys}/${latestBpDia}` : 'N/A'}
                </span>
                <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6]">mmHg</span>
                <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] ml-auto font-mono tabular-nums">
                  Pulse: <strong className="text-[#0b0e1f] dark:text-white">{client.pulseBpm || 72} bpm</strong>
                </span>
              </div>
              <p className="text-[10px] font-medium text-[#4a5072] dark:text-[#b4bad6] mt-1 truncate">
                {currentBpStatus.label}
              </p>
            </div>

            {/* Encounters & Adherence Metric */}
            <div className="p-3 bg-white dark:bg-[#151a33] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
              <div className="flex items-center justify-between text-[#4a5072] dark:text-[#b4bad6] mb-1">
                <span className="font-bold text-[11px] uppercase tracking-[0.04em] flex items-center gap-1 text-[#1d4ed8] dark:text-[#93c5fd]">
                  <Calendar className="w-3.5 h-3.5" />
                  FP Follow-up &amp; Visits
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-[#c4b5fd]">
                  Active
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-bold font-mono text-[#0b0e1f] dark:text-white tabular-nums">
                  {vitalsTimeline.length}
                </span>
                <span className="text-[10px] text-[#4a5072] dark:text-[#b4bad6]">Recorded Encounters</span>
              </div>
              <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] mt-1 truncate">
                Next Refill: <strong className="text-[#5b3fd0] dark:text-[#c4b5fd] font-mono tabular-nums">{client.nextVisitDate}</strong>
              </p>
            </div>
          </div>

          {/* Chart Tabs & Interactive Visualizations */}
          <div className="p-3.5 bg-white dark:bg-[#151a33] rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262] space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                <h4 className="font-bold text-[#0b0e1f] dark:text-white text-xs uppercase tracking-[0.04em]">
                  Longitudinal Weight &amp; Blood Pressure Trend Charts
                </h4>
              </div>

              {/* Chart Filter Buttons */}
              <div className="flex items-center gap-1 bg-[#f0f2fa] dark:bg-[#1b2141] p-0.5 rounded-[8px] border border-[#d9dcee] dark:border-[#2c3262]">
                <button
                  onClick={() => setActiveChartTab('all')}
                  className={`px-2.5 py-1 rounded-[6px] text-[11px] font-bold transition-colors cursor-pointer ${
                    activeChartTab === 'all'
                      ? 'bg-[#7c5cf0] text-white'
                      : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#0b0e1f] dark:hover:text-white'
                  }`}
                >
                  All Trends (Side-by-Side)
                </button>
                <button
                  onClick={() => setActiveChartTab('weight')}
                  className={`px-2.5 py-1 rounded-[6px] text-[11px] font-bold transition-colors cursor-pointer ${
                    activeChartTab === 'weight'
                      ? 'bg-[#7c5cf0] text-white'
                      : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#0b0e1f] dark:hover:text-white'
                  }`}
                >
                  Weight Only (kg)
                </button>
                <button
                  onClick={() => setActiveChartTab('bp')}
                  className={`px-2.5 py-1 rounded-[6px] text-[11px] font-bold transition-colors cursor-pointer ${
                    activeChartTab === 'bp'
                      ? 'bg-[#7c5cf0] text-white'
                      : 'text-[#4a5072] dark:text-[#b4bad6] hover:text-[#0b0e1f] dark:hover:text-white'
                  }`}
                >
                  Blood Pressure (mmHg)
                </button>
              </div>
            </div>

            {/* Graphs Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              
              {/* 1. Weight Progression Chart */}
              {(activeChartTab === 'all' || activeChartTab === 'weight') && (
                <div className={`p-3 bg-slate-50/70 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 ${activeChartTab === 'weight' ? 'md:col-span-2' : ''}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200 text-xs flex items-center gap-1.5">
                      <Scale className="w-3.5 h-3.5 text-teal-600" />
                      Weight Trend Over Time (kg)
                    </span>
                    {baselineWeight !== null && (
                      <span className="text-[10px] text-slate-500 font-mono">
                        Base: {baselineWeight} kg • Current: {latestWeight} kg
                      </span>
                    )}
                  </div>

                  <div className="h-56 w-full">
                    {vitalsTimeline.filter(p => p.weight !== null).length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={vitalsTimeline.filter(p => p.weight !== null)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="fpWeightGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#0d9488" stopOpacity={0.4}/>
                              <stop offset="95%" stopColor="#0d9488" stopOpacity={0.0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                          <XAxis dataKey="formattedDate" tick={{ fontSize: 10 }} />
                          <YAxis domain={['dataMin - 2', 'dataMax + 2']} tick={{ fontSize: 10 }} unit="kg" />
                          <Tooltip 
                            content={({ active, payload, label }) => {
                              if (active && payload && payload.length) {
                                const data = payload[0].payload;
                                return (
                                  <div className="p-2.5 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg border border-slate-200 dark:border-slate-700 shadow-lg text-[11px] space-y-1">
                                    <p className="font-bold text-teal-600 dark:text-teal-400">{label}</p>
                                    <p>Encounter: {data.encounter}</p>
                                    <p>Weight: <span className="font-bold font-mono">{data.weight} kg</span></p>
                                    {baselineWeight && (
                                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                        Δ from Baseline: {(data.weight - baselineWeight).toFixed(1)} kg
                                      </p>
                                    )}
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          {baselineWeight !== null && (
                            <ReferenceLine y={baselineWeight} stroke="#64748b" strokeDasharray="3 3" label={{ value: 'Baseline', fill: '#64748b', fontSize: 10 }} />
                          )}
                          <Area 
                            type="monotone" 
                            dataKey="weight" 
                            stroke="#0d9488" 
                            strokeWidth={2.5} 
                            fillOpacity={1} 
                            fill="url(#fpWeightGrad)" 
                            name="Weight (kg)"
                            dot={{ r: 4, fill: '#0d9488', strokeWidth: 2, stroke: '#fff' }}
                            activeDot={{ r: 6, stroke: '#0d9488', strokeWidth: 2 }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                        No weight records logged for this client yet.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 2. Blood Pressure Trend Chart */}
              {(activeChartTab === 'all' || activeChartTab === 'bp') && (
                <div className={`p-3 bg-slate-50/70 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 ${activeChartTab === 'bp' ? 'md:col-span-2' : ''}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200 text-xs flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-rose-500" />
                      Blood Pressure Trend (Systolic & Diastolic)
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      Safe limit: &lt;140/90 mmHg
                    </span>
                  </div>

                  <div className="h-56 w-full">
                    {vitalsTimeline.filter(p => p.bpSys !== null && p.bpDia !== null).length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={vitalsTimeline.filter(p => p.bpSys !== null && p.bpDia !== null)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                          <XAxis dataKey="formattedDate" tick={{ fontSize: 10 }} />
                          <YAxis domain={[50, 160]} tick={{ fontSize: 10 }} unit="mmHg" />
                          <Tooltip 
                            content={({ active, payload, label }) => {
                              if (active && payload && payload.length) {
                                const data = payload[0].payload;
                                return (
                                  <div className="p-2.5 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg border border-slate-200 dark:border-slate-700 shadow-lg text-[11px] space-y-1">
                                    <p className="font-bold text-rose-600 dark:text-rose-400">{label}</p>
                                    <p>BP: <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">{data.bpSys}/{data.bpDia} mmHg</span></p>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400">Encounter: {data.encounter}</p>
                                    {data.bpSys >= 140 && (
                                      <p className="text-[10px] font-bold text-rose-600 dark:text-rose-400">Stage 2 Hypertension Warning</p>
                                    )}
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                          <ReferenceLine y={140} stroke="#f43f5e" strokeDasharray="3 3" label={{ value: 'HTN (140)', fill: '#f43f5e', fontSize: 10 }} />
                          <ReferenceLine y={90} stroke="#f43f5e" strokeDasharray="3 3" label={{ value: 'HTN (90)', fill: '#f43f5e', fontSize: 10 }} />
                          <Line 
                            type="monotone" 
                            dataKey="bpSys" 
                            name="Systolic BP" 
                            stroke="#e11d48" 
                            strokeWidth={2.5} 
                            dot={{ r: 4, fill: '#e11d48', strokeWidth: 2, stroke: '#fff' }}
                            activeDot={{ r: 6 }}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="bpDia" 
                            name="Diastolic BP" 
                            stroke="#8b5cf6" 
                            strokeWidth={2.5} 
                            dot={{ r: 4, fill: '#8b5cf6', strokeWidth: 2, stroke: '#fff' }}
                            activeDot={{ r: 6 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                        No BP records logged for this client yet.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Detailed Longitudinal Vitals History Table */}
          <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-teal-600" />
                <span>Encounter Vitals Log & Clinical Examinations ({vitalsTimeline.length})</span>
              </h4>
              <span className="text-[10px] text-slate-400">Chronological history</span>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 font-bold text-[11px]">
                    <th className="p-2">Date</th>
                    <th className="p-2">Encounter / Procedure</th>
                    <th className="p-2">Method Administered</th>
                    <th className="p-2">Weight (kg)</th>
                    <th className="p-2">BP (mmHg)</th>
                    <th className="p-2">Pulse</th>
                    <th className="p-2">Side Effects / Complaints</th>
                    <th className="p-2">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {vitalsTimeline.map((row, idx) => {
                    const isBaseline = idx === 0;
                    const prevWeight = idx > 0 ? vitalsTimeline[idx - 1].weight : null;
                    const diffW = (row.weight !== null && prevWeight !== null) ? (row.weight - prevWeight) : null;
                    const bpClass = getBpCategory(row.bpSys, row.bpDia);

                    return (
                      <tr key={idx} className={`hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors ${isBaseline ? 'bg-teal-50/30 dark:bg-teal-950/20' : ''}`}>
                        <td className="p-2 font-mono font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {row.formattedDate}
                        </td>
                        <td className="p-2">
                          <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                            isBaseline ? 'bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300' : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                          }`}>
                            {row.encounter}
                          </span>
                        </td>
                        <td className="p-2 font-medium text-slate-700 dark:text-slate-300 max-w-[150px] truncate" title={row.method}>
                          {row.method}
                        </td>
                        <td className="p-2 font-mono font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {row.weight !== null ? (
                            <span className="flex items-center gap-1">
                              {row.weight} kg
                              {diffW !== null && Math.abs(diffW) >= 0.1 && (
                                <span className={`text-[9px] font-bold ${diffW > 0 ? 'text-amber-600' : 'text-cyan-600'}`}>
                                  ({diffW > 0 ? `+${diffW.toFixed(1)}` : diffW.toFixed(1)})
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-normal">-</span>
                          )}
                        </td>
                        <td className="p-2 font-mono whitespace-nowrap">
                          {row.bpSys && row.bpDia ? (
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${bpClass.color}`}>
                              {row.bpSys}/{row.bpDia}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="p-2 font-mono text-slate-600 dark:text-slate-400">
                          {row.pulse ? `${row.pulse} bpm` : '-'}
                        </td>
                        <td className="p-2 text-slate-600 dark:text-slate-400 max-w-[160px] truncate" title={row.sideEffects}>
                          {row.sideEffects}
                        </td>
                        <td className="p-2 text-slate-500 dark:text-slate-400 max-w-[180px] truncate" title={row.notes}>
                          {row.notes}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 py-2.5 bg-[#f0f2fa] dark:bg-[#1b2141] border-t border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-between gap-3 flex-wrap">
          <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
            <span>MOH FP Guideline: Monitor weight and blood pressure at each DMPA, COC, and implant visit.</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="min-h-[36px] px-3 border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-white dark:hover:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] rounded-[8px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Trends Card
            </button>
            <button
              onClick={onClose}
              className="min-h-[36px] px-4 bg-[#7c5cf0] hover:bg-[#6d4fd6] text-white rounded-[8px] text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
