import React, { useEffect, useState } from 'react';
import { Database, Download, RefreshCw, ShieldCheck, Upload } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { toast } from '../../lib/toast';

interface LocalBackupEntry {
  fileName: string;
  sizeBytes: number;
  createdAt: string;
}

export function DatabaseBackupRestorePanel() {
  const [loading, setLoading] = useState(false);
  const [runningBackup, setRunningBackup] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [cloudConfigured, setCloudConfigured] = useState(false);
  const [scheduleHours, setScheduleHours] = useState<number>(24);
  const [localBackups, setLocalBackups] = useState<LocalBackupEntry[]>([]);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadedBase64, setUploadedBase64] = useState<string>('');
  const [adminPassword, setAdminPassword] = useState<string>('');

  const loadStatus = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/backups/status');
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        setLastBackupAt(data.lastBackupAt || null);
        setCloudConfigured(Boolean(data.cloudConfigured));
        setScheduleHours(Number(data.scheduleHours || 24));
        const list: LocalBackupEntry[] = Array.isArray(data.localBackups) ? data.localBackups : [];
        setLocalBackups(list);
        if (list.length > 0 && !selectedFileName) {
          setSelectedFileName(list[0].fileName);
        }
      }
    } catch {
      // Ignore transient status fetch failure
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleRunBackup = async () => {
    setRunningBackup(true);
    try {
      const res = await apiFetch('/api/backups/run', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        toast.error(data?.error || 'Could not create encrypted backup.');
        return;
      }
      toast.success(`Backup created & verified (${data.fileName}).`);
      await loadStatus();
    } catch (err: any) {
      toast.error(err?.message || 'Backup request failed.');
    } finally {
      setRunningBackup(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setUploadedFileName('');
      setUploadedBase64('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setUploadedFileName(file.name);
      setUploadedBase64(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.readAsDataURL(file);
  };

  const handleRestore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadedBase64 && !selectedFileName) {
      toast.error('Select a server backup or upload a .sql.gz.enc backup file.');
      return;
    }
    if (!adminPassword.trim()) {
      toast.error('Enter your administrator password to confirm restore.');
      return;
    }

    setRestoring(true);
    try {
      const body = uploadedBase64
        ? { adminPassword: adminPassword.trim(), encryptedBase64: uploadedBase64 }
        : { adminPassword: adminPassword.trim(), fileName: selectedFileName };

      const res = await apiFetch('/api/backups/restore', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        toast.error(data?.error || 'Database restore failed.');
        return;
      }
      setAdminPassword('');
      setUploadedFileName('');
      setUploadedBase64('');
      toast.success('Database restored & RLS policies verified. Reloading portal...');
      setTimeout(() => window.location.reload(), 1200);
    } catch (err: any) {
      toast.error(err?.message || 'Restore request failed.');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#151a33] rounded-[14px] p-5 border border-[#d9dcee] dark:border-[#2c3262] shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-headline font-bold text-sm text-[#1a1d33] dark:text-white">
                Encrypted Database Backup &amp; Restore
              </h4>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                AES-256-GCM • Every {scheduleHours}h{cloudConfigured ? ' • Cloud Sync On' : ''}
              </span>
            </div>
            <p className="text-xs text-[#4a5072] dark:text-[#b4bad6] mt-0.5">
              {lastBackupAt
                ? `Last verified backup: ${new Date(lastBackupAt).toLocaleString()}`
                : 'No verified automated backup recorded yet.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadStatus}
            disabled={loading}
            className="px-3 py-2 rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:bg-[#eceef9] dark:hover:bg-[#1b2141] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] text-xs font-bold cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleRunBackup}
            disabled={runningBackup}
            className="px-4 py-2 rounded-[10px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{runningBackup ? 'Backing up...' : 'Run Backup Now'}</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleRestore} className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-[#d9dcee] dark:border-[#2c3262]">
        <div className="space-y-1">
          <label className="text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase">
            Server Backup Snapshot
          </label>
          <div className="flex items-center gap-1.5">
            <select
              value={selectedFileName}
              onChange={(e) => setSelectedFileName(e.target.value)}
              disabled={Boolean(uploadedBase64)}
              className="w-full px-3 py-2 rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] text-xs text-[#1a1d33] dark:text-[#e8eaf6] disabled:opacity-50"
            >
              {localBackups.length === 0 ? (
                <option value="">No local server backups yet</option>
              ) : (
                localBackups.map((b) => (
                  <option key={b.fileName} value={b.fileName}>
                    {b.fileName} ({Math.max(1, Math.round(b.sizeBytes / 1024))} KB)
                  </option>
                ))
              )}
            </select>
            {selectedFileName && !uploadedBase64 && (
              <a
                href={`/api/backups/download/${encodeURIComponent(selectedFileName)}`}
                className="p-2 rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#b9bfdc] dark:border-[#3a4180] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#eceef9]"
                title="Download encrypted backup"
              >
                <Download className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase">
            Or Upload .sql.gz.enc File
          </label>
          <label className="flex items-center gap-2 px-3 py-2 rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-dashed border-[#b9bfdc] dark:border-[#3a4180] text-xs text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer hover:bg-[#eceef9] dark:hover:bg-[#1b2141]">
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{uploadedFileName || 'Choose encrypted backup...'}</span>
            <input type="file" accept=".enc" onChange={handleFileSelect} className="hidden" />
          </label>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase">
            Admin Password &amp; Restore
          </label>
          <div className="flex items-center gap-2">
            <input
              type="password"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              placeholder="Confirm admin password"
              className="w-full px-3 py-2 rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#d9dcee] dark:border-[#2c3262] text-xs text-[#1a1d33] dark:text-[#e8eaf6]"
            />
            <button
              type="submit"
              disabled={restoring || (!selectedFileName && !uploadedBase64)}
              className="px-4 py-2 rounded-[10px] bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs cursor-pointer shrink-0 disabled:opacity-50"
            >
              {restoring ? 'Restoring...' : 'Restore'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
