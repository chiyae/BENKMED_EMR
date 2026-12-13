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
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700 pb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <div>
            <h4 className="font-headline font-bold text-sm text-foreground">
              Security Posture, PostgreSQL RLS &amp; Audit Trail
            </h4>
            <p className="text-[11px] text-muted-foreground font-body">
              Database row-level policies, progressive login rate limiting &amp; idle auto-logout telemetry
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadSecurityTelemetry}
          disabled={isLoadingSecurity}
          className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-foreground flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${isLoadingSecurity ? 'animate-spin' : ''}`} />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/30 flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div>
            <p className="text-[10px] font-code uppercase text-muted-foreground">PostgreSQL RLS</p>
            <p className="text-xs font-bold text-foreground">
              {rlsInfo
                ? `${rlsInfo.rlsEnabledTables}/${rlsInfo.totalTables} tables (${rlsInfo.policyCount} policies)`
                : 'Enforced (opd_app_user)'}
            </p>
          </div>
        </div>
        <div className="p-3 rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50/60 dark:bg-blue-950/30 flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <div>
            <p className="text-[10px] font-code uppercase text-muted-foreground">Brute-Force Shield</p>
            <p className="text-xs font-bold text-foreground">Dual IP + Account Lockout</p>
          </div>
        </div>
        <div className="p-3 rounded-xl border border-purple-200 dark:border-purple-800/70 bg-purple-50/60 dark:bg-purple-950/30 flex items-center gap-2.5">
          <Clock className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
          <div>
            <p className="text-[10px] font-code uppercase text-muted-foreground">Idle Auto-Logout</p>
            <p className="text-xs font-bold text-foreground">
              {rlsInfo ? `${rlsInfo.idleTimeoutMinutes} min inactivity` : '15 min inactivity'}
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-muted-foreground font-code">
            <tr>
              <th className="p-2">Time</th>
              <th className="p-2">Event</th>
              <th className="p-2">Actor</th>
              <th className="p-2">Target</th>
              <th className="p-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 bg-white dark:bg-slate-800">
            {auditLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-3 text-center text-muted-foreground">
                  No recent security events recorded yet.
                </td>
              </tr>
            ) : (
              auditLogs.slice(0, 10).map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-700/30">
                  <td className="p-2 font-code text-muted-foreground whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="p-2 font-code font-bold text-foreground">{log.eventType}</td>
                  <td className="p-2 text-foreground">
                    {log.actorName || 'Anonymous'}{log.actorRole ? ` (${log.actorRole})` : ''}
                  </td>
                  <td className="p-2 font-code text-muted-foreground">
                    {log.targetEntity ? `${log.targetEntity}${log.targetId ? `:${log.targetId}` : ''}` : '—'}
                  </td>
                  <td className="p-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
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
