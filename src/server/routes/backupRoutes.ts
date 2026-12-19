import { Router } from 'express';
import { desc, eq, inArray } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';
import { db } from '../../db/index.ts';
import * as schema from '../../db/schema.ts';
import { verifyPassword } from '../../lib/auth.ts';
import { writeAuditLog } from '../../lib/security.ts';
import { AuthenticatedRequest, getClientIp, requireAdmin, requireAuth } from '../middleware.ts';
import {
  listLocalBackups,
  restoreEncryptedDatabaseBackup,
  runEncryptedDatabaseBackup,
} from '../services/backupService.ts';

export function createBackupRouter(): Router {
  const router = Router();

  router.get('/api/backups/status', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const [settings] = await db.select().from(schema.clinicSettingsTable).limit(1);
      const logs = await db
        .select()
        .from(schema.auditLogsTable)
        .where(
          inArray(schema.auditLogsTable.eventType, [
            'AUTOMATED_BACKUP_COMPLETED',
            'AUTOMATED_BACKUP_FAILED',
            'DATABASE_BACKUP_EXPORTED',
            'DATABASE_RESTORE_COMPLETED',
            'DATABASE_RESTORE_FAILED',
          ])
        )
        .orderBy(desc(schema.auditLogsTable.createdAt))
        .limit(10);

      res.json({
        success: true,
        lastBackupAt: settings?.lastBackupAt || null,
        cloudConfigured: Boolean(process.env.BACKUP_CLOUD_PUT_URL?.trim()),
        scheduleHours: parseFloat(process.env.BACKUP_SCHEDULE_HOURS || '24'),
        localBackups: listLocalBackups(),
        recentRuns: logs,
      });
    } catch (err) {
      console.error('Backup status fetch error:', err);
      res.status(500).json({ success: false, error: 'Failed to load backup status.' });
    }
  });

  router.post('/api/backups/run', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
    const result = await runEncryptedDatabaseBackup({
      id: req.authUser?.id,
      name: req.authUser?.name,
      role: req.authUser?.role,
    });
    if (!result.success) {
      return res.status(500).json(result);
    }
    res.json(result);
  });

  router.get('/api/backups/download/:fileName', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const safeName = path.basename(req.params.fileName || '');
      if (!safeName.endsWith('.sql.gz.enc')) {
        return res.status(400).json({ success: false, error: 'Invalid backup filename.' });
      }
      const backupDir = path.resolve(process.cwd(), process.env.BACKUP_LOCAL_DIR || 'backups');
      const fullPath = path.join(backupDir, safeName);
      if (!fs.existsSync(fullPath)) {
        return res.status(404).json({ success: false, error: 'Backup file not found.' });
      }
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
      return res.sendFile(fullPath);
    } catch (err) {
      console.error('Backup download error:', err);
      res.status(500).json({ success: false, error: 'Failed to download backup.' });
    }
  });

  router.post('/api/backups/restore', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { adminPassword, fileName, encryptedBase64 } = req.body || {};
      if (!adminPassword || typeof adminPassword !== 'string') {
        return res.status(400).json({
          success: false,
          error: 'Administrator password verification is required to restore a backup.',
        });
      }

      const [adminRow] = await db
        .select()
        .from(schema.staffUsersTable)
        .where(eq(schema.staffUsersTable.id, req.authUser.id))
        .limit(1);

      const passwordOk = adminRow && (await verifyPassword(adminPassword.trim(), adminRow.password_hash));
      if (!passwordOk) {
        await writeAuditLog({
          eventType: 'DATABASE_RESTORE_DENIED',
          actorId: req.authUser.id,
          actorName: req.authUser.name,
          actorRole: req.authUser.role,
          ipAddress: getClientIp(req),
          status: 'failure',
          details: { reason: 'invalid_admin_password' },
        });
        return res.status(401).json({ success: false, error: 'Incorrect administrator password.' });
      }

      const result = await restoreEncryptedDatabaseBackup({
        fileName: typeof fileName === 'string' ? fileName : undefined,
        encryptedBase64: typeof encryptedBase64 === 'string' ? encryptedBase64 : undefined,
        actor: {
          id: req.authUser.id,
          name: req.authUser.name,
          role: req.authUser.role,
        },
      });

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json(result);
    } catch (err: any) {
      console.error('Backup restore route error:', err);
      res.status(500).json({ success: false, error: err?.message || 'Failed to restore database backup.' });
    }
  });

  return router;
}
