import { Router } from 'express';
import { eq, getTableColumns } from 'drizzle-orm';
import * as schema from '../../db/schema.ts';
import { withRlsContext } from '../../db/rls.ts';
import {
  ensureConsultationAmendmentColumns,
  ensureStaffModulesColumn,
} from '../../db/ensureSchema.ts';
import { hashPassword } from '../../lib/auth.ts';
import { getEffectiveRolesForUser, resolveAuthorizedRole, validatePasswordStrength, writeAuditLog } from '../../lib/security.ts';
import { sanitizeAllowedModules } from '../../utils/accessControl.ts';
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
  cashier_shifts: schema.cashierShiftsTable,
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
  'cashier_shifts',
  'art_clients',
  'fp_clients',
]);

function filterToSchemaColumns(table: any, raw: Record<string, any>): Record<string, any> {
  const columns = new Set(Object.keys(getTableColumns(table)));
  const filtered: Record<string, any> = {};
  for (const key of Object.keys(raw || {})) {
    if (columns.has(key)) {
      filtered[key] = raw[key];
    }
  }
  return filtered;
}

function coerceDateFields(entityName: string, data: Record<string, any>) {
  if (entityName === 'invoices') {
    delete data.systemCreatedAt;
    if (data.claimReferenceNumber !== undefined && data.claimReference === undefined) {
      data.claimReference = data.claimReferenceNumber;
    }
    if (data.claimBatchId !== undefined && data.claimBatchReference === undefined) {
      data.claimBatchReference = data.claimBatchId;
    }
    delete data.claimReferenceNumber;
    delete data.claimBatchId;
    delete data.claimSubmittedDate;
  }
  const dateFieldsByEntity: Record<string, string[]> = {
    encounters: ['checkInTime', 'checkOutTime'],
    invoices: ['createdAt', 'paidAt', 'dueDate', 'voidedAt', 'claimSettledDate'],
  };
  for (const field of dateFieldsByEntity[entityName] || []) {
    if (data[field] === '') {
      data[field] = null;
    } else if (typeof data[field] === 'string') {
      const parsed = new Date(data[field]);
      if (!isNaN(parsed.getTime())) {
        data[field] = parsed;
      } else {
        delete data[field];
      }
    }
  }
  if (entityName !== 'invoices') {
    if (typeof data.createdAt === 'string') {
      const parsed = new Date(data.createdAt);
      if (!isNaN(parsed.getTime())) {
        data.createdAt = parsed;
      } else {
        delete data.createdAt;
      }
    }
  }
}

const NUMERIC_FIELDS_BY_ENTITY: Record<string, string[]> = {
  lab_tests: ['price'],
  prescriptions: ['price'],
  consultations: ['price'],
  inventory_items: ['unitPrice', 'costPrice'],
  invoices: [
    'totalAmount',
    'paidAmount',
    'discountAmount',
    'insuranceClaimAmount',
    'patientCopayAmount',
    'copayPaidAmount',
    'claimSettledAmount',
  ],
  cashier_shifts: [
    'openingFloat',
    'expectedCash',
    'countedCash',
    'variance',
    'cashSalesTotal',
    'mobileMoneyTotal',
    'cardTotal',
    'insuranceTotal',
    'otherTotal',
  ],
  financial_transactions: ['amount'],
  staff_members: ['baseRate'],
  recurring_expenses: ['estimatedAmount'],
  vendor_quotes: ['pricePerUnit'],
  local_purchase_orders: ['totalAmount'],
  stocktake_records: ['costPrice', 'varianceValue'],
  art_visits: ['feeCharged', 'billingAmount'],
  fp_visits: ['feeCharged', 'billingAmount'],
};

function coerceNumericFields(entityName: string, data: Record<string, any>) {
  for (const field of NUMERIC_FIELDS_BY_ENTITY[entityName] || []) {
    if (data[field] === undefined || data[field] === null || data[field] === '') {
      continue;
    }
    const parsed = Number(data[field]);
    if (Number.isFinite(parsed)) {
      data[field] = parsed.toFixed(2);
    } else {
      delete data[field];
    }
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
      const authorizedRole = resolveAuthorizedRole(req.authUser, entityName, 'write');
      if (!authorizedRole) {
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
      if (entityName === 'consultations') {
        await ensureConsultationAmendmentColumns();
      }

      const rawData = { ...req.body };
      if (!rawData?.id || typeof rawData.id !== 'string') {
        return res.status(400).json({ error: 'Payload with string id is required' });
      }

      coerceDateFields(entityName, rawData);
      coerceNumericFields(entityName, rawData);

      let newPasswordHash: string | undefined;
      if (entityName === 'staff_users') {
        await ensureStaffModulesColumn();
        if (typeof rawData.password === 'string' && rawData.password.trim().length > 0) {
          const strengthErr = validatePasswordStrength(rawData.password, rawData.username);
          if (strengthErr) return res.status(400).json({ error: strengthErr });
          newPasswordHash = await hashPassword(rawData.password.trim());
        }
        if (rawData.allowedModules !== undefined) {
          const sanitizedModules = sanitizeAllowedModules(rawData.allowedModules);
          rawData.allowedModules = sanitizedModules;
        }
        delete rawData.password;
        delete rawData.passwordHash;
        delete rawData.password_hash;
      }

      const data = filterToSchemaColumns(table, rawData);
      if (entityName === 'consultations' && rawData.amendsConsultationId) {
        if (typeof rawData.amendsConsultationId !== 'string' || rawData.amendsConsultationId === data.id) {
          return res.status(400).json({ error: 'A valid source consultation is required.' });
        }
        const reason = typeof rawData.amendmentReason === 'string' ? rawData.amendmentReason.trim() : '';
        if (!reason) {
          return res.status(400).json({ error: 'An amendment reason is required.' });
        }
        data.amendmentReason = reason;
        data.amendedAt = new Date().toISOString();
        data.amendedBy = req.authUser.name;
      } else if (entityName === 'consultations') {
        delete data.amendsConsultationId;
        delete data.amendmentReason;
        delete data.amendedAt;
        delete data.amendedBy;
      }
      if (newPasswordHash) {
        data.password_hash = newPasswordHash;
      }

      if (entityName === 'department_messages') {
        // Bind sender metadata strictly to the authenticated actor on creation
        data.senderId = req.authUser.id;
        data.senderName = req.authUser.name;
        data.senderRole = req.authUser.role;
      }

      if (entityName === 'broadcast_announcements') {
        data.postedBy = req.authUser.name;
        data.postedRole = req.authUser.role;
      }

      const effectiveRoles = getEffectiveRolesForUser(req.authUser);
      const isFinanceOrAdmin = effectiveRoles.includes('admin') || effectiveRoles.includes('billing');

      if (entityName === 'invoices') {
        if (!isFinanceOrAdmin && (data.status === 'voided' || ['approved', 'rejected', 'settled'].includes(String(data.claimStatus || '')))) {
          return res.status(403).json({ error: 'Only billing or admin staff can void invoices or adjudicate insurance claims.' });
        }
      }

      const outcome = await withRlsContext({ ...req.authUser, role: authorizedRole }, async (tx) => {
        const existing = await tx.select().from(table).where(eq(table.id, data.id)).limit(1);
        if (entityName === 'consultations' && data.amendsConsultationId) {
          if (existing.length > 0) return 'amendment_id_conflict';
          const sourceRows = await tx
            .select()
            .from(table)
            .where(eq(table.id, data.amendsConsultationId))
            .limit(1);
          if (sourceRows.length === 0 || sourceRows[0].patientId !== data.patientId) {
            return 'invalid_amendment_source';
          }
          await tx.insert(table).values(data);
          await tx.insert(schema.auditLogsTable).values({
            id: `AUD-${crypto.randomUUID()}`,
            eventType: 'CONSULTATION_AMENDED',
            actorId: req.authUser.id,
            actorName: req.authUser.name,
            actorRole: req.authUser.role,
            targetEntity: 'consultations',
            targetId: data.amendsConsultationId,
            ipAddress: getClientIp(req),
            status: 'success',
            details: {
              amendmentId: data.id,
              amendmentReason: data.amendmentReason,
            },
          });
          return 'amended';
        }
        if (entityName === 'consultations' && existing.length > 0) {
          return 'consultation_immutable';
        }
        if (existing.length > 0) {
          const currentRow = existing[0] as Record<string, any>;

          if (entityName === 'financial_transactions' && !isFinanceOrAdmin) {
            return 'forbidden_tx_update';
          }

          if (entityName === 'broadcast_announcements' && authorizedRole !== 'admin') {
            return 'forbidden_announcement_update';
          }

          if (entityName === 'department_messages') {
            const isParticipantOrPublic =
              authorizedRole === 'admin' ||
              currentRow.senderId === req.authUser.id ||
              currentRow.recipientStaffId === req.authUser.id ||
              !currentRow.recipientStaffId;
            if (!isParticipantOrPublic) {
              return 'forbidden_message_update';
            }
            if (currentRow.senderId !== req.authUser.id && authorizedRole !== 'admin') {
              // Non-senders may only mark a message as read
              await tx.update(table).set({ readBy: data.readBy ?? currentRow.readBy }).where(eq(table.id, data.id));
              return 'updated';
            }
          }

          const updatePayload = { ...data };
          delete updatePayload.id;
          if (entityName !== 'invoices') {
            delete updatePayload.createdAt;
          }
          await tx.update(table).set(updatePayload).where(eq(table.id, data.id));
          return 'updated';
        }

        if (entityName === 'staff_users' && !data.password_hash) {
          return 'missing_password';
        }
        await tx.insert(table).values(data);
        return 'created';
      });

      if (outcome === 'forbidden_tx_update') {
        return res.status(403).json({ error: 'Only billing or admin staff can update existing financial ledger entries.' });
      }
      if (outcome === 'forbidden_announcement_update') {
        return res.status(403).json({ error: 'Only administrators can modify existing broadcast announcements.' });
      }
      if (outcome === 'forbidden_message_update') {
        return res.status(403).json({ error: 'You are not permitted to modify this private message.' });
      }
      if (outcome === 'missing_password') {
        return res.status(400).json({ error: 'Password is required when creating a new staff user' });
      }
      if (outcome === 'amendment_id_conflict') {
        return res.status(409).json({ error: 'This amendment already exists and cannot be changed.' });
      }
      if (outcome === 'invalid_amendment_source') {
        return res.status(400).json({ error: 'The source consultation could not be found for this patient.' });
      }
      if (outcome === 'consultation_immutable') {
        return res.status(409).json({ error: 'Completed consultations are immutable. Create a linked amendment instead.' });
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

      const authorizedDeleteRole = resolveAuthorizedRole(req.authUser, entityName, 'delete');
      if (!authorizedDeleteRole) {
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
      if (entityName === 'consultations') {
        await writeAuditLog({
          eventType: 'CONSULTATION_DELETE_BLOCKED',
          actorId: req.authUser.id,
          actorName: req.authUser.name,
          actorRole: req.authUser.role,
          targetEntity: entityName,
          targetId: id,
          ipAddress: getClientIp(req),
          status: 'blocked',
        });
        return res.status(409).json({ error: 'Completed consultations are immutable and cannot be deleted.' });
      }

      const deleteResult = await withRlsContext({ ...req.authUser, role: authorizedDeleteRole }, async (tx) => {
        if (entityName === 'department_messages' && authorizedDeleteRole !== 'admin') {
          const existing = await tx.select().from(table).where(eq(table.id, id)).limit(1);
          const row = existing[0] as Record<string, any> | undefined;
          if (row && row.senderId !== req.authUser.id) {
            return 'forbidden';
          }
        }
        await tx.delete(table).where(eq(table.id, id));
        return 'deleted';
      });

      if (deleteResult === 'forbidden') {
        await writeAuditLog({
          eventType: 'ACCESS_DENIED',
          actorId: req.authUser.id,
          actorName: req.authUser.name,
          actorRole: req.authUser.role,
          targetEntity: entityName,
          targetId: id,
          ipAddress: getClientIp(req),
          status: 'blocked',
          details: { action: 'delete_other_sender_message' },
        });
        return res.status(403).json({ error: 'You can only delete messages that you sent.' });
      }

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
