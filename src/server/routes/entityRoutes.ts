import { Router } from 'express';
import { eq } from 'drizzle-orm';
import * as schema from '../../db/schema.ts';
import { withRlsContext } from '../../db/rls.ts';
import { hashPassword } from '../../lib/auth.ts';
import { canAccessEntity, validatePasswordStrength, writeAuditLog } from '../../lib/security.ts';
import { AuthenticatedRequest, getClientIp, requireAuth } from '../middleware.ts';

const ENTITY_TABLE_MAP: Record<string, any> = {
  patients: schema.patientsTable,
  encounters: schema.encountersTable,
  vitals: schema.vitalsTable,
  consultations: schema.consultationsTable,
  lab_tests: schema.labTestsTable,
  prescriptions: schema.prescriptionsTable,
  inventory_items: schema.inventoryItemsTable,
  inventory_transfers: schema.inventoryTransfersTable,
  invoices: schema.invoicesTable,
  financial_transactions: schema.financialTransactionsTable,
  staff_members: schema.staffMembersTable,
  recurring_expenses: schema.recurringExpensesTable,
  vendors: schema.vendorsTable,
  vendor_quotes: schema.vendorQuotesTable,
  local_purchase_orders: schema.localPurchaseOrdersTable,
  stocktake_records: schema.stocktakeRecordsTable,
  art_clients: schema.artClientsTable,
  art_visits: schema.artVisitsTable,
  fp_clients: schema.fpClientsTable,
  fp_visits: schema.fpVisitsTable,
  department_messages: schema.departmentMessagesTable,
  broadcast_announcements: schema.broadcastAnnouncementsTable,
  staff_users: schema.staffUsersTable,
};

const AUDIT_SENSITIVE_ENTITIES = new Set([
  'staff_users',
  'staff_members',
  'financial_transactions',
  'invoices',
  'art_clients',
  'fp_clients',
]);

function coerceDateFields(entityName: string, data: Record<string, any>) {
  const dateFieldsByEntity: Record<string, string[]> = {
    encounters: ['checkInTime', 'checkOutTime'],
    invoices: ['createdAt', 'paidAt', 'dueDate', 'voidedAt', 'claimSettledDate'],
  };
  for (const field of dateFieldsByEntity[entityName] || []) {
    if (typeof data[field] === 'string') data[field] = new Date(data[field]);
  }
  if (entityName !== 'invoices' && typeof data.createdAt === 'string') {
    data.createdAt = new Date(data.createdAt);
  }
}

export function createEntityRouter(): Router {
  const router = Router();

  router.post('/api/entity/:entityName', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { entityName } = req.params;
      const table = ENTITY_TABLE_MAP[entityName];
      if (!table) {
        return res.status(400).json({ error: `Unknown entity: ${entityName}` });
      }

      if (!canAccessEntity(req.authUser.role, entityName, 'write')) {
        await writeAuditLog({
          eventType: 'ACCESS_DENIED',
          actorId: req.authUser.id,
          actorName: req.authUser.name,
          actorRole: req.authUser.role,
          targetEntity: entityName,
          targetId: req.body?.id,
          ipAddress: getClientIp(req),
          status: 'blocked',
          details: { action: 'write' },
        });
        return res.status(403).json({ error: `Role "${req.authUser.role}" is not permitted to modify ${entityName}.` });
      }

      const data = { ...req.body };
      if (!data?.id) {
        return res.status(400).json({ error: 'Payload with id is required' });
      }

      coerceDateFields(entityName, data);

      if (entityName === 'department_messages' && !data.senderId) {
        data.senderId = req.authUser.id;
      }

      if (entityName === 'staff_users') {
        if (typeof data.password === 'string' && data.password.trim().length > 0) {
          const strengthErr = validatePasswordStrength(data.password, data.username);
          if (strengthErr) return res.status(400).json({ error: strengthErr });
          data.password_hash = await hashPassword(data.password.trim());
        }
        delete data.password;
        delete data.passwordHash;
      }

      const outcome = await withRlsContext(req.authUser, async (tx) => {
        const existing = await tx.select().from(table).where(eq(table.id, data.id)).limit(1);
        if (existing.length > 0) {
          await tx.update(table).set(data).where(eq(table.id, data.id));
          return 'updated';
        }
        if (entityName === 'staff_users' && !data.password_hash) {
          return 'missing_password';
        }
        await tx.insert(table).values(data);
        return 'created';
      });

      if (outcome === 'missing_password') {
        return res.status(400).json({ error: 'Password is required when creating a new staff user' });
      }

      if (AUDIT_SENSITIVE_ENTITIES.has(entityName)) {
        await writeAuditLog({
          eventType: outcome === 'created' ? 'ENTITY_CREATED' : 'ENTITY_UPDATED',
          actorId: req.authUser.id,
          actorName: req.authUser.name,
          actorRole: req.authUser.role,
          targetEntity: entityName,
          targetId: data.id,
          ipAddress: getClientIp(req),
          status: 'success',
        });
      }

      res.json({ success: true, id: data.id });
    } catch (err: any) {
      if (err?.code === '42501' || err?.cause?.code === '42501') {
        await writeAuditLog({
          eventType: 'RLS_POLICY_BLOCKED',
          actorId: req.authUser?.id,
          actorName: req.authUser?.name,
          actorRole: req.authUser?.role,
          targetEntity: req.params.entityName,
          targetId: req.body?.id,
          ipAddress: getClientIp(req),
          status: 'blocked',
        });
        return res.status(403).json({ error: 'Row-level security policy denied this operation.' });
      }
      console.error('Upsert entity error:', err);
      res.status(500).json({ error: 'Failed to save record' });
    }
  });

  router.delete('/api/entity/:entityName/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { entityName, id } = req.params;
      const table = ENTITY_TABLE_MAP[entityName];
      if (!table) {
        return res.status(400).json({ error: `Unknown entity: ${entityName}` });
      }

      if (!canAccessEntity(req.authUser.role, entityName, 'delete')) {
        await writeAuditLog({
          eventType: 'ACCESS_DENIED',
          actorId: req.authUser.id,
          actorName: req.authUser.name,
          actorRole: req.authUser.role,
          targetEntity: entityName,
          targetId: id,
          ipAddress: getClientIp(req),
          status: 'blocked',
          details: { action: 'delete' },
        });
        return res.status(403).json({ error: `Role "${req.authUser.role}" is not permitted to delete from ${entityName}.` });
      }

      await withRlsContext(req.authUser, async (tx) => {
        await tx.delete(table).where(eq(table.id, id));
      });

      await writeAuditLog({
        eventType: 'ENTITY_DELETED',
        actorId: req.authUser.id,
        actorName: req.authUser.name,
        actorRole: req.authUser.role,
        targetEntity: entityName,
        targetId: id,
        ipAddress: getClientIp(req),
        status: 'success',
      });

      res.json({ success: true, id });
    } catch (err: any) {
      if (err?.code === '42501' || err?.cause?.code === '42501') {
        return res.status(403).json({ error: 'Row-level security policy denied deletion.' });
      }
      console.error('Delete entity error:', err);
      res.status(500).json({ error: 'Failed to delete record' });
    }
  });

  return router;
}
