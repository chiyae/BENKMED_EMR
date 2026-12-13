import { Router } from 'express';
import { desc, eq } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import * as schema from '../../db/schema.ts';
import { withRlsContext } from '../../db/rls.ts';
import { verifyPassword } from '../../lib/auth.ts';
import {
  canAccessEntity,
  extractBearerToken,
  sanitizeUser,
  validateDbSession,
  writeAuditLog,
} from '../../lib/security.ts';
import { AuthenticatedRequest, getClientIp, requireAdmin, requireAuth } from '../middleware.ts';

interface SyncSpec {
  responseKey: string;
  entityKey: string;
  table: any;
  orderCol: any;
}

const SYNC_SPECS: SyncSpec[] = [
  { responseKey: 'patients', entityKey: 'patients', table: schema.patientsTable, orderCol: schema.patientsTable.createdAt },
  { responseKey: 'encounters', entityKey: 'encounters', table: schema.encountersTable, orderCol: schema.encountersTable.createdAt },
  { responseKey: 'vitals', entityKey: 'vitals', table: schema.vitalsTable, orderCol: schema.vitalsTable.createdAt },
  { responseKey: 'consultations', entityKey: 'consultations', table: schema.consultationsTable, orderCol: schema.consultationsTable.createdAt },
  { responseKey: 'labTests', entityKey: 'lab_tests', table: schema.labTestsTable, orderCol: schema.labTestsTable.createdAt },
  { responseKey: 'prescriptions', entityKey: 'prescriptions', table: schema.prescriptionsTable, orderCol: schema.prescriptionsTable.createdAt },
  { responseKey: 'inventory', entityKey: 'inventory_items', table: schema.inventoryItemsTable, orderCol: schema.inventoryItemsTable.createdAt },
  { responseKey: 'transfers', entityKey: 'inventory_transfers', table: schema.inventoryTransfersTable, orderCol: schema.inventoryTransfersTable.createdAt },
  { responseKey: 'invoices', entityKey: 'invoices', table: schema.invoicesTable, orderCol: schema.invoicesTable.systemCreatedAt },
  { responseKey: 'transactions', entityKey: 'financial_transactions', table: schema.financialTransactionsTable, orderCol: schema.financialTransactionsTable.createdAt },
  { responseKey: 'staffMembers', entityKey: 'staff_members', table: schema.staffMembersTable, orderCol: schema.staffMembersTable.createdAt },
  { responseKey: 'recurringExpenses', entityKey: 'recurring_expenses', table: schema.recurringExpensesTable, orderCol: schema.recurringExpensesTable.createdAt },
  { responseKey: 'vendors', entityKey: 'vendors', table: schema.vendorsTable, orderCol: schema.vendorsTable.createdAt },
  { responseKey: 'vendorQuotes', entityKey: 'vendor_quotes', table: schema.vendorQuotesTable, orderCol: schema.vendorQuotesTable.createdAt },
  { responseKey: 'lpos', entityKey: 'local_purchase_orders', table: schema.localPurchaseOrdersTable, orderCol: schema.localPurchaseOrdersTable.createdAt },
  { responseKey: 'artClients', entityKey: 'art_clients', table: schema.artClientsTable, orderCol: schema.artClientsTable.createdAt },
  { responseKey: 'artVisits', entityKey: 'art_visits', table: schema.artVisitsTable, orderCol: schema.artVisitsTable.createdAt },
  { responseKey: 'fpClients', entityKey: 'fp_clients', table: schema.fpClientsTable, orderCol: schema.fpClientsTable.createdAt },
  { responseKey: 'fpVisits', entityKey: 'fp_visits', table: schema.fpVisitsTable, orderCol: schema.fpVisitsTable.createdAt },
  { responseKey: 'departmentMessages', entityKey: 'department_messages', table: schema.departmentMessagesTable, orderCol: schema.departmentMessagesTable.createdAt },
  { responseKey: 'broadcastAnnouncements', entityKey: 'broadcast_announcements', table: schema.broadcastAnnouncementsTable, orderCol: schema.broadcastAnnouncementsTable.createdAt },
  { responseKey: 'staffUsers', entityKey: 'staff_users', table: schema.staffUsersTable, orderCol: schema.staffUsersTable.createdAt },
];

export function createClinicRouter(): Router {
  const router = Router();

  router.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  router.get('/api/db-status', async (_req, res) => {
    try {
      const settings = await db.select().from(schema.clinicSettingsTable).limit(1);
      res.json({
        connected: true,
        isConfigured: Boolean(settings[0]?.clinicName?.trim()),
      });
    } catch (err) {
      console.error('Database connection test error:', err);
      res.json({ connected: false, error: 'Failed to query database' });
    }
  });

  router.get('/api/clinic-settings', async (req, res) => {
    try {
      const token = extractBearerToken(req.headers.authorization);
      let isAuthed = false;
      if (token) {
        const validation = await validateDbSession(token, { slideIdle: false });
        isAuthed = validation.valid;
      }

      const settings = await db.select().from(schema.clinicSettingsTable).limit(1);
      const row = settings[0] || null;
      if (!row) return res.json(null);

      if (!isAuthed) {
        return res.json({
          id: row.id,
          clinicName: row.clinicName,
          clinicTagline: row.clinicTagline,
          logoUrl: row.logoUrl,
          logoPlaceholderType: row.logoPlaceholderType,
          currency: row.currency,
          patientIdPrefix: row.patientIdPrefix,
          isConfigured: Boolean(row.clinicName?.trim()),
        });
      }

      res.json(row);
    } catch (err) {
      console.error('Clinic settings read error:', err);
      res.status(500).json({ error: 'Failed to load clinic settings' });
    }
  });

  router.post('/api/clinic-settings', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const body = { ...req.body };
      delete body.updatedAt;
      await withRlsContext(req.authUser, async (tx) => {
        const existing = await tx.select().from(schema.clinicSettingsTable).limit(1);
        if (existing.length > 0) {
          await tx
            .update(schema.clinicSettingsTable)
            .set({ ...body, updatedAt: new Date() })
            .where(eq(schema.clinicSettingsTable.id, existing[0].id));
        } else {
          await tx.insert(schema.clinicSettingsTable).values({ id: 'default', ...body });
        }
      });

      await writeAuditLog({
        eventType: 'SETTINGS_UPDATED',
        actorId: req.authUser.id,
        actorName: req.authUser.name,
        actorRole: req.authUser.role,
        targetEntity: 'clinic_settings',
        ipAddress: getClientIp(req),
        status: 'success',
      });

      res.json({ success: true });
    } catch (err) {
      console.error('Clinic settings update error:', err);
      res.status(500).json({ error: 'Failed to save clinic settings' });
    }
  });

  // Persist database backup export timestamp & audit trail entry
  router.post('/api/clinic-settings/record-backup', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const nowIso = new Date().toISOString();
      await withRlsContext(req.authUser, async (tx) => {
        const existing = await tx.select().from(schema.clinicSettingsTable).limit(1);
        if (existing.length > 0) {
          await tx
            .update(schema.clinicSettingsTable)
            .set({ lastBackupAt: nowIso, updatedAt: new Date() })
            .where(eq(schema.clinicSettingsTable.id, existing[0].id));
        }
      });

      await writeAuditLog({
        eventType: 'DATABASE_BACKUP_EXPORTED',
        actorId: req.authUser.id,
        actorName: req.authUser.name,
        actorRole: req.authUser.role,
        targetEntity: 'clinic_settings',
        ipAddress: getClientIp(req),
        status: 'success',
        details: { exportedAt: nowIso },
      });

      res.json({ success: true, lastBackupAt: nowIso });
    } catch (err) {
      console.error('Record backup timestamp error:', err);
      res.status(500).json({ success: false, error: 'Failed to record backup timestamp' });
    }
  });

  // RLS-scoped full clinic sync (runs queries sequentially on the transaction client)
  router.get('/api/sync-all', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const role = req.authUser.role;
      const result = await withRlsContext(req.authUser, async (tx) => {
        const settingsList = await tx.select().from(schema.clinicSettingsTable).limit(1);
        const payload: Record<string, any> = {
          clinicSettings: settingsList[0] || null,
        };

        for (const spec of SYNC_SPECS) {
          if (!canAccessEntity(role, spec.entityKey, 'read')) {
            payload[spec.responseKey] = [];
            continue;
          }
          try {
            const rows = await tx.select().from(spec.table).orderBy(desc(spec.orderCol));
            payload[spec.responseKey] = spec.entityKey === 'staff_users' ? rows.map(sanitizeUser) : rows;
          } catch {
            payload[spec.responseKey] = [];
          }
        }
        return payload;
      });

      res.json(result);
    } catch (err) {
      console.error('Sync all error:', err);
      res.status(500).json({ error: 'Failed to synchronize clinic records' });
    }
  });

  // Factory Reset (Authenticated Admin + Password Re-Verification)
  router.post('/api/reset-all', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const { confirmKey, adminPassword } = req.body || {};
      if (confirmKey !== 'CONFIRM_RESET_ALL_DATA') {
        return res.status(403).json({
          success: false,
          error: 'Unauthorized: Action requires explicit admin confirmation key.',
        });
      }
      if (!adminPassword || typeof adminPassword !== 'string') {
        return res.status(400).json({
          success: false,
          error: 'Administrator password verification is required for factory reset.',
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
          eventType: 'FACTORY_RESET_DENIED',
          actorId: req.authUser.id,
          actorName: req.authUser.name,
          actorRole: req.authUser.role,
          ipAddress: getClientIp(req),
          status: 'failure',
          details: { reason: 'invalid_admin_password' },
        });
        return res.status(401).json({ success: false, error: 'Incorrect administrator password.' });
      }

      await writeAuditLog({
        eventType: 'FACTORY_RESET_EXECUTED',
        actorId: req.authUser.id,
        actorName: req.authUser.name,
        actorRole: req.authUser.role,
        ipAddress: getClientIp(req),
        status: 'success',
      });

      await db.delete(schema.consultationsTable);
      await db.delete(schema.encountersTable);
      await Promise.all([
        db.delete(schema.patientsTable),
        db.delete(schema.vitalsTable),
        db.delete(schema.labTestsTable),
        db.delete(schema.prescriptionsTable),
        db.delete(schema.inventoryItemsTable),
        db.delete(schema.inventoryTransfersTable),
        db.delete(schema.invoicesTable),
        db.delete(schema.financialTransactionsTable),
        db.delete(schema.staffMembersTable),
        db.delete(schema.recurringExpensesTable),
        db.delete(schema.vendorsTable),
        db.delete(schema.vendorQuotesTable),
        db.delete(schema.localPurchaseOrdersTable),
        db.delete(schema.stocktakeRecordsTable),
        db.delete(schema.artClientsTable),
        db.delete(schema.artVisitsTable),
        db.delete(schema.fpClientsTable),
        db.delete(schema.fpVisitsTable),
        db.delete(schema.departmentMessagesTable),
        db.delete(schema.broadcastAnnouncementsTable),
        db.delete(schema.clinicSettingsTable),
      ]);
      res.json({ success: true, message: 'All database records cleared' });
    } catch (err) {
      console.error('Reset all error:', err);
      res.status(500).json({ error: 'Failed to execute factory reset' });
    }
  });

  return router;
}
