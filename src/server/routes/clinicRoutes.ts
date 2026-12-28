import { Router } from 'express';
import { desc, eq, getTableColumns, gte } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import * as schema from '../../db/schema.ts';
import { withRlsContext } from '../../db/rls.ts';
import {
  ensureConsultationAmendmentColumns,
  ensureStaffModulesColumn,
} from '../../db/ensureSchema.ts';
import { verifyPassword } from '../../lib/auth.ts';
import { adminAuth } from '../../lib/firebase-admin.ts';
import {
  extractBearerToken,
  extractSessionCookieToken,
  getEffectiveRolesForUser,
  resolveAuthorizedRole,
  sanitizeUser,
  validateDbSession,
  writeAuditLog,
} from '../../lib/security.ts';
import {
  AuthenticatedRequest,
  clearSessionCookie,
  getClientIp,
  requireAdmin,
  requireAuth,
} from '../middleware.ts';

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
  { responseKey: 'cashierShifts', entityKey: 'cashier_shifts', table: schema.cashierShiftsTable, orderCol: schema.cashierShiftsTable.createdAt },
  { responseKey: 'transactions', entityKey: 'financial_transactions', table: schema.financialTransactionsTable, orderCol: schema.financialTransactionsTable.createdAt },
  { responseKey: 'staffMembers', entityKey: 'staff_members', table: schema.staffMembersTable, orderCol: schema.staffMembersTable.createdAt },
  { responseKey: 'recurringExpenses', entityKey: 'recurring_expenses', table: schema.recurringExpensesTable, orderCol: schema.recurringExpensesTable.createdAt },
  { responseKey: 'vendors', entityKey: 'vendors', table: schema.vendorsTable, orderCol: schema.vendorsTable.createdAt },
  { responseKey: 'vendorQuotes', entityKey: 'vendor_quotes', table: schema.vendorQuotesTable, orderCol: schema.vendorQuotesTable.createdAt },
  { responseKey: 'lpos', entityKey: 'local_purchase_orders', table: schema.localPurchaseOrdersTable, orderCol: schema.localPurchaseOrdersTable.createdAt },
  { responseKey: 'stocktakes', entityKey: 'stocktake_records', table: schema.stocktakeRecordsTable, orderCol: schema.stocktakeRecordsTable.createdAt },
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
      const token = extractBearerToken(req.headers.authorization) || extractSessionCookieToken(req.headers.cookie);
      let isAuthed = false;
      if (token) {
        if (token.split('.').length === 3) {
          try {
            await adminAuth.verifyIdToken(token);
            isAuthed = true;
          } catch {
            isAuthed = false;
          }
        } else {
          const validation = await validateDbSession(token, { slideIdle: false });
          isAuthed = validation.valid;
        }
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
      const allowedCols = new Set(Object.keys(getTableColumns(schema.clinicSettingsTable)));
      allowedCols.delete('id');
      allowedCols.delete('updatedAt');
      const safeBody: Record<string, any> = {};
      for (const key of Object.keys(req.body || {})) {
        if (allowedCols.has(key)) {
          safeBody[key] = req.body[key];
        }
      }
      for (const feeKey of ['defaultConsultationFee', 'defaultRegistrationFee', 'defaultArtAccessFee'] as const) {
        if (safeBody[feeKey] !== undefined && safeBody[feeKey] !== null) {
          const n = Number(safeBody[feeKey]);
          if (Number.isFinite(n) && n >= 0) {
            safeBody[feeKey] = n.toFixed(2);
          } else {
            delete safeBody[feeKey];
          }
        }
      }
      if (safeBody.billingModel !== undefined) {
        if (safeBody.billingModel !== 'per_service' && safeBody.billingModel !== 'one_invoice') {
          safeBody.billingModel = 'one_invoice';
        }
      }
      await withRlsContext(req.authUser, async (tx) => {
        const existing = await tx.select().from(schema.clinicSettingsTable).limit(1);
        if (existing.length > 0) {
          await tx
            .update(schema.clinicSettingsTable)
            .set({ ...safeBody, updatedAt: new Date() })
            .where(eq(schema.clinicSettingsTable.id, existing[0].id));
        } else {
          await tx.insert(schema.clinicSettingsTable).values({ id: 'default', ...safeBody });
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

  // Update Lab Test Catalog only (accessible to lab_tech and admin roles)
  router.post('/api/lab-catalog', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const effectiveRoles = getEffectiveRolesForUser(req.authUser);
      if (!effectiveRoles.includes('admin') && !effectiveRoles.includes('lab_tech')) {
        return res.status(403).json({ error: 'Only laboratory staff or administrators can update the lab test catalog.' });
      }
      const rawList = req.body?.customLabTests;
      if (!Array.isArray(rawList) || rawList.length > 500) {
        return res.status(400).json({ error: 'Invalid lab catalog payload.' });
      }

      const seen = new Set<string>();
      const sanitized: Array<{
        name: string;
        price: number;
        category?: string;
        parameters?: Array<{ name: string; range: string; unit: string }>;
        customTariffs?: Record<string, number>;
      }> = [];

      for (const item of rawList) {
        const name = typeof item?.name === 'string' ? item.name.trim().slice(0, 140) : '';
        if (!name) continue;
        const key = name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);

        const rawPrice = Number(item?.price);
        const price = Number.isFinite(rawPrice) && rawPrice >= 0 ? Math.round(rawPrice * 100) / 100 : 0;

        const entry: (typeof sanitized)[number] = { name, price };

        if (typeof item?.category === 'string' && item.category.trim()) {
          entry.category = item.category.trim().slice(0, 80);
        }

        if (Array.isArray(item?.parameters)) {
          const validParams = item.parameters
            .slice(0, 40)
            .map((p: any) => ({
              name: typeof p?.name === 'string' ? p.name.trim().slice(0, 100) : '',
              range: typeof p?.range === 'string' ? p.range.trim().slice(0, 80) : '',
              unit: typeof p?.unit === 'string' ? p.unit.trim().slice(0, 40) : '',
            }))
            .filter((p: { name: string }) => p.name.length > 0);
          if (validParams.length > 0) {
            entry.parameters = validParams;
          }
        }

        if (item?.customTariffs && typeof item.customTariffs === 'object' && !Array.isArray(item.customTariffs)) {
          const tariffs: Record<string, number> = {};
          for (const [k, v] of Object.entries(item.customTariffs)) {
            const num = Number(v);
            if (typeof k === 'string' && k.trim() && Number.isFinite(num) && num >= 0) {
              tariffs[k.trim().slice(0, 80)] = Math.round(num * 100) / 100;
            }
          }
          if (Object.keys(tariffs).length > 0) {
            entry.customTariffs = tariffs;
          }
        }

        sanitized.push(entry);
      }

      // RLS on clinic_settings restricts UPDATE to admin role; elevate only for this column-scoped write
      await withRlsContext({ ...req.authUser, role: 'admin' }, async (tx) => {
        const existing = await tx.select().from(schema.clinicSettingsTable).limit(1);
        if (existing.length > 0) {
          await tx
            .update(schema.clinicSettingsTable)
            .set({ customLabTests: sanitized, updatedAt: new Date() })
            .where(eq(schema.clinicSettingsTable.id, existing[0].id));
        } else {
          await tx.insert(schema.clinicSettingsTable).values({ id: 'default', customLabTests: sanitized });
        }
      });

      await writeAuditLog({
        eventType: 'LAB_CATALOG_UPDATED',
        actorId: req.authUser.id,
        actorName: req.authUser.name,
        actorRole: req.authUser.role,
        targetEntity: 'clinic_settings',
        ipAddress: getClientIp(req),
        status: 'success',
        details: { testCount: sanitized.length },
      });

      res.json({ success: true, customLabTests: sanitized });
    } catch (err) {
      console.error('Lab catalog update error:', err);
      res.status(500).json({ error: 'Failed to save lab test catalog' });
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

  // RLS-scoped clinic sync (supports optional ?since=<ISO> incremental filter and ?limit=<N> cap)
  router.get('/api/sync-all', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      await ensureStaffModulesColumn();
      const rawSince = typeof req.query.since === 'string' ? req.query.since.trim() : '';
      let sinceDate: Date | null = null;
      if (rawSince) {
        const parsed = new Date(rawSince);
        if (isNaN(parsed.getTime())) {
          return res.status(400).json({ error: 'Invalid "since" timestamp parameter.' });
        }
        sinceDate = parsed;
      }

      const rawLimit = typeof req.query.limit === 'string' ? parseInt(req.query.limit, 10) : NaN;
      const rowLimit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 5000) : null;
      const syncedAt = new Date().toISOString();

      const payload: Record<string, any> = {
        clinicSettings: null,
        syncedAt,
        incremental: Boolean(sinceDate),
      };

      await withRlsContext(req.authUser, async (tx) => {
        const settingsList = await tx.select().from(schema.clinicSettingsTable).limit(1);
        payload.clinicSettings = settingsList[0] || null;
      });

      const syncWarnings: string[] = [];
      for (const spec of SYNC_SPECS) {
        const authorizedRole = resolveAuthorizedRole(req.authUser, spec.entityKey, 'read');
        if (!authorizedRole) {
          payload[spec.responseKey] = [];
          continue;
        }
        try {
          if (spec.entityKey === 'consultations') {
            await ensureConsultationAmendmentColumns();
          }
          const rows = await withRlsContext(
            { ...req.authUser, role: authorizedRole },
            async (tx) => {
              const baseQuery = sinceDate
                ? tx.select().from(spec.table).where(gte(spec.orderCol, sinceDate)).orderBy(desc(spec.orderCol))
                : tx.select().from(spec.table).orderBy(desc(spec.orderCol));
              return rowLimit ? await baseQuery.limit(rowLimit) : await baseQuery;
            }
          );
          payload[spec.responseKey] = spec.entityKey === 'staff_users' ? rows.map(sanitizeUser) : rows;
        } catch (err) {
          console.error(`Sync-all failed for entity ${spec.entityKey}:`, err);
          syncWarnings.push(spec.entityKey);
          payload[spec.responseKey] = [];
        }
      }
      if (syncWarnings.length > 0) {
        payload._syncWarnings = syncWarnings;
      }

      res.json(payload);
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

      await db.transaction(async (tx) => {
        await tx.delete(schema.consultationsTable);
        await tx.delete(schema.encountersTable);
        await tx.delete(schema.patientsTable);
        await tx.delete(schema.vitalsTable);
        await tx.delete(schema.labTestsTable);
        await tx.delete(schema.prescriptionsTable);
        await tx.delete(schema.inventoryItemsTable);
        await tx.delete(schema.inventoryTransfersTable);
        await tx.delete(schema.invoicesTable);
        await tx.delete(schema.cashierShiftsTable);
        await tx.delete(schema.financialTransactionsTable);
        await tx.delete(schema.staffMembersTable);
        await tx.delete(schema.recurringExpensesTable);
        await tx.delete(schema.vendorsTable);
        await tx.delete(schema.vendorQuotesTable);
        await tx.delete(schema.localPurchaseOrdersTable);
        await tx.delete(schema.stocktakeRecordsTable);
        await tx.delete(schema.artClientsTable);
        await tx.delete(schema.artVisitsTable);
        await tx.delete(schema.fpClientsTable);
        await tx.delete(schema.fpVisitsTable);
        await tx.delete(schema.departmentMessagesTable);
        await tx.delete(schema.broadcastAnnouncementsTable);
        await tx.delete(schema.clinicSettingsTable);
        await tx.delete(schema.authSessionsTable);
        await tx.delete(schema.staffUsersTable);
      });
      clearSessionCookie(res, req);
      res.json({ success: true, message: 'All database records cleared' });
    } catch (err) {
      console.error('Reset all error:', err);
      res.status(500).json({ error: 'Failed to execute factory reset' });
    }
  });

  return router;
}
