import React, { useEffect, useState } from 'react';
import { Clock, Lock, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../../lib/api';

interface RlsInfoState {
  rlsEnabledTables: number;
  totalTables: number;
  policyCount: number;
  roleName?: string;
  idleTimeoutMinutes: number;
}

interface AuditLogEntry {
  id: string;
  eventType: string;
  actorName?: string | null;
  actorRole?: string | null;
  targetEntity?: string | null;
  targetId?: string | null;
  ipAddress?: string | null;
  status: string;
  createdAt: string;
}

export const SecurityAuditPanel: React.FC = () => {
  const [rlsInfo, setRlsInfo] = useState<RlsInfoState | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [isLoadingSecurity, setIsLoadingSecurity] = useState(false);

  const loadSecurityTelemetry = async () => {
    setIsLoadingSecurity(true);
    try {
      const [rlsRes, auditRes] = await Promise.all([
        apiFetch('/api/auth/rls-status'),
        apiFetch('/api/auth/audit-logs?limit=25')
      ]);
      if (rlsRes.ok) {
        const rlsData = await rlsRes.json();
        if (rlsData.success && rlsData.rls) {
          setRlsInfo({
            rlsEnabledTables: rlsData.rls.rlsEnabledTables,
            totalTables: rlsData.rls.totalTables,
            policyCount: rlsData.rls.policyCount,
            roleName: rlsData.rls.role?.rolname,
            idleTimeoutMinutes: Math.round((rlsData.securityPolicy?.idleTimeoutMs || 900000) / 60000)
          });
        }
      }
      if (auditRes.ok) {
        const auditData = await auditRes.json();
        if (auditData.success && Array.isArray(auditData.logs)) {
          setAuditLogs(auditData.logs);
        }
      }
    } catch {
      // ignore transient network fetch failures in telemetry view
    }
    setIsLoadingSecurity(false);
  };

  useEffect(() => {
    loadSecurityTelemetry();
  }, []);

  return (
    <div className="bg-white dark:bg-[#151a33] rounded-[12px] p-5 border border-[#d9dcee] dark:border-[#2c3262] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#d9dcee] dark:border-[#2c3262] pb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <div>
            <h4 className="font-headline font-bold text-sm text-[#1a1d33] dark:text-white">
              Security Posture, PostgreSQL RLS &amp; Audit Trail
            </h4>
            <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-body">
              Database row-level policies, progressive login rate limiting &amp; idle auto-logout telemetry
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadSecurityTelemetry}
          disabled={isLoadingSecurity}
          className="px-3 py-1.5 text-[11px] font-bold rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#0b0e1f] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${isLoadingSecurity ? 'animate-spin' : ''}`} />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="p-3 rounded-[10px] border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div>
            <p className="text-[10px] font-mono uppercase text-[#4a5072] dark:text-[#b4bad6]">Access Control</p>
            <p className="text-xs font-bold text-[#1a1d33] dark:text-[#e8eaf6] font-mono tabular-nums">
              {rlsInfo
                ? rlsInfo.rlsEnabledTables > 0
                  ? `${rlsInfo.rlsEnabledTables}/${rlsInfo.totalTables} tables (${rlsInfo.policyCount} policies)`
                  : `Session-scoped RBAC (${rlsInfo.totalTables} tables)`
                : 'Session-scoped RBAC'}
            </p>
          </div>
        </div>
        <div className="p-3 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd] shrink-0" />
          <div>
            <p className="text-[10px] font-mono uppercase text-[#4a5072] dark:text-[#b4bad6]">Brute-Force Shield</p>
            <p className="text-xs font-bold text-[#1a1d33] dark:text-[#e8eaf6]">Dual IP + Account Lockout</p>
          </div>
        </div>
        <div className="p-3 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] flex items-center gap-2.5">
          <Clock className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd] shrink-0" />
          <div>
            <p className="text-[10px] font-mono uppercase text-[#4a5072] dark:text-[#b4bad6]">Idle Auto-Logout</p>
            <p className="text-xs font-bold text-[#1a1d33] dark:text-[#e8eaf6] font-mono tabular-nums">
              {rlsInfo ? `${rlsInfo.idleTimeoutMinutes} min inactivity` : '15 min inactivity'}
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-[12px] border border-[#d9dcee] dark:border-[#2c3262]">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-[#f4f5fb] dark:bg-[#0b0e1f] border-b border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] font-mono">
            <tr>
              <th className="p-2.5">Time</th>
              <th className="p-2.5">Event</th>
              <th className="p-2.5">Actor</th>
              <th className="p-2.5">Target</th>
              <th className="p-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#d9dcee]/70 dark:divide-[#2c3262]/70 bg-white dark:bg-[#151a33]">
            {auditLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-3 text-center text-[#4a5072] dark:text-[#b4bad6]">
                  No recent security events recorded yet.
                </td>
              </tr>
            ) : (
              auditLogs.slice(0, 10).map((log) => (
                <tr key={log.id} className="hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141]">
                  <td className="p-2.5 font-mono tabular-nums text-[#4a5072] dark:text-[#b4bad6] whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="p-2.5 font-mono font-bold text-[#1a1d33] dark:text-[#e8eaf6]">{log.eventType}</td>
                  <td className="p-2.5 text-[#1a1d33] dark:text-[#e8eaf6]">
                    {log.actorName || 'Anonymous'}{log.actorRole ? ` (${log.actorRole})` : ''}
                  </td>
                  <td className="p-2.5 font-mono text-[#4a5072] dark:text-[#b4bad6]">
                    {log.targetEntity ? `${log.targetEntity}${log.targetId ? `:${log.targetId}` : ''}` : '—'}
                  </td>
                  <td className="p-2.5">
                    <span className={`px-2 py-0.5 rounded-[6px] text-[10px] font-bold ${
                      log.status === 'success'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    }`}>
                      {log.status.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
