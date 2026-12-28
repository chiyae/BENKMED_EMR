import { Router } from 'express';
import { and, eq, gte, sql } from 'drizzle-orm';
import * as schema from '../../db/schema.ts';
import { withRlsContext } from '../../db/rls.ts';
import { writeAuditLog } from '../../lib/security.ts';
import { evaluateExpiry, selectFefoBatches } from '../../utils/fefoEngine.ts';
import { getPrescriptionBillingStatus } from '../../utils/prescriptionBilling.ts';
import type { Invoice, Prescription } from '../../types.ts';
import { AuthenticatedRequest, getClientIp, requireAdmin, requireAuth } from '../middleware.ts';

class ConflictError extends Error {
  statusCode = 409;
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

class NotFoundError extends Error {
  statusCode = 404;
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export function createInventoryRouter(): Router {
  const router = Router();

  // Atomic Prescription Dispense + Dispensary Stock Deduction
  router.post('/api/inventory/dispense', requireAuth, async (req: AuthenticatedRequest, res) => {
    const role = req.authUser.role;
    if (role !== 'admin' && role !== 'pharmacist') {
      return res.status(403).json({
        success: false,
        error: 'Only pharmacists or administrators can dispense prescriptions.',
      });
    }

    const { prescriptionId, allocations, drugId } = req.body || {};
    if (!prescriptionId || typeof prescriptionId !== 'string') {
      return res.status(400).json({ success: false, error: 'prescriptionId is required.' });
    }

    try {
      const timestamp = new Date().toISOString();
      const result = await withRlsContext(req.authUser, async (tx) => {
        const [rx] = await tx
          .select()
          .from(schema.prescriptionsTable)
          .where(eq(schema.prescriptionsTable.id, prescriptionId))
          .limit(1);

        if (!rx) {
          throw new NotFoundError('Prescription record not found on server.');
        }

        const invoiceRows = await tx
          .select()
          .from(schema.invoicesTable)
          .where(eq(schema.invoicesTable.patientId, rx.patientId));
        const billingPrescription = {
          id: rx.id,
          patientId: rx.patientId,
          medications: Array.isArray(rx.medications)
            ? (rx.medications as Prescription['medications'])
            : []
        };
        const billingInvoices: Invoice[] = invoiceRows.map(invoice => ({
          id: invoice.id,
          patientId: invoice.patientId,
          patientName: invoice.patientName,
          items: Array.isArray(invoice.items) ? (invoice.items as Invoice['items']) : [],
          totalAmount: Number(invoice.totalAmount) || 0,
          paidAmount: Number(invoice.paidAmount) || 0,
          status: invoice.status as Invoice['status'],
          createdAt:
            invoice.createdAt instanceof Date
              ? invoice.createdAt.toISOString()
              : String(invoice.createdAt),
          insuranceProviderId: invoice.insuranceProviderId || undefined,
          patientCopayAmount: Number(invoice.patientCopayAmount) || 0,
          copayPaidAmount: Number(invoice.copayPaidAmount) || 0,
          claimStatus: invoice.claimStatus as Invoice['claimStatus']
        }));
        const billingStatus = getPrescriptionBillingStatus(billingPrescription, billingInvoices);
        if (!billingStatus.canDispense) {
          throw new ConflictError(
            billingStatus.state === 'not_billed'
              ? 'Prescription must be processed in Billing before it can be dispensed.'
              : 'Prescription charges or patient copay must be covered before dispensing.'
          );
        }

        const meds = Array.isArray(rx.medications) ? ([...(rx.medications as any[])] as any[]) : [];
        const qtyByIndex = new Map<number, number>();
        const deductByDrugId = new Map<string, number>();

        if (Array.isArray(allocations) && allocations.length > 0) {
          for (const alloc of allocations) {
            const idx = Number(alloc?.index);
            const med = Number.isInteger(idx) ? meds[idx] : undefined;
            const reqQty = Math.max(0, Math.floor(Number(alloc?.qty || 0)));
            if (!med || reqQty <= 0) continue;
            if (alloc?.drugId && med.drugId !== alloc.drugId) continue;
            const owed = Math.max(0, Number(med.qtyPrescribed || 0) - Number(med.qtyDispensed || 0));
            const safeQty = Math.min(reqQty, owed);
            if (safeQty > 0) {
              qtyByIndex.set(idx, safeQty);
              deductByDrugId.set(med.drugId, (deductByDrugId.get(med.drugId) || 0) + safeQty);
            }
          }
        } else {
          meds.forEach((med, idx) => {
            if (drugId && med.drugId !== drugId) return;
            const owed = Math.max(0, Number(med.qtyPrescribed || 0) - Number(med.qtyDispensed || 0));
            if (owed > 0) {
              qtyByIndex.set(idx, owed);
              deductByDrugId.set(med.drugId, (deductByDrugId.get(med.drugId) || 0) + owed);
            }
          });
        }

        if (qtyByIndex.size === 0) {
          throw new ConflictError('No remaining pending quantities to dispense for this prescription.');
        }

        const updatedItems: any[] = [];
        const expiryAlerts: Array<{
          itemId: string;
          name: string;
          batchNumber: string | null;
          expiryDate: string | null;
          daysRemaining: number | null;
          severity: string;
        }> = [];
        const fefoSubstitutions: Array<{ requestedItemId: string; dispensedItemId: string; batchNumber: string | null; qty: number }> = [];

        for (const [itemId, deductQty] of deductByDrugId.entries()) {
          if (!itemId || deductQty <= 0) continue;
          const [existingItem] = await tx
            .select()
            .from(schema.inventoryItemsTable)
            .where(eq(schema.inventoryItemsTable.id, itemId))
            .limit(1);

          // Skip stock deduction only if medication uses a synthetic non-catalog ID
          if (!existingItem) continue;

          // Find all sibling batches with the same drug code so FEFO can route around expired/later batches
          const siblingBatches = existingItem.code
            ? await tx
                .select()
                .from(schema.inventoryItemsTable)
                .where(eq(schema.inventoryItemsTable.code, existingItem.code))
            : [existingItem];

          const candidates = siblingBatches.length > 0 ? siblingBatches : [existingItem];
          const primaryEval = evaluateExpiry(existingItem.expiryDate);

          // Enforce FEFO across same-code batches if primary batch is expired or has an earlier-expiring sibling
          const fefoPlan = selectFefoBatches(candidates, deductQty);
          if (primaryEval.isExpired && fefoPlan.allocations.length === 0) {
            throw new ConflictError(
              `Expired batch blocked: ${existingItem.name} (Batch ${existingItem.batchNumber || 'N/A'}, expired ${existingItem.expiryDate}).`
            );
          }
          if (fefoPlan.remainingUnallocated > 0) {
            if (fefoPlan.blockedExpiredCount > 0) {
              throw new ConflictError(
                `Insufficient non-expired stock for ${existingItem.name}: expired batches were automatically blocked by FEFO.`
              );
            }
            throw new ConflictError(
              `Insufficient dispensary stock for ${existingItem.name} (Available: ${existingItem.dispensaryStock}, Requested: ${deductQty}).`
            );
          }

          for (const alloc of fefoPlan.allocations) {
            const targetItem = candidates.find((c) => c.id === alloc.itemId) || existingItem;
            const updatedRows = await tx
              .update(schema.inventoryItemsTable)
              .set({
                dispensaryStock: sql`${schema.inventoryItemsTable.dispensaryStock} - ${alloc.allocatedQty}`,
              })
              .where(
                and(
                  eq(schema.inventoryItemsTable.id, alloc.itemId),
                  gte(schema.inventoryItemsTable.dispensaryStock, alloc.allocatedQty)
                )
              )
              .returning();

            if (updatedRows.length === 0) {
              throw new ConflictError(
                `Insufficient dispensary stock for ${targetItem.name} (Batch ${targetItem.batchNumber || 'N/A'}).`
              );
            }
            updatedItems.push(updatedRows[0]);

            if (alloc.itemId !== itemId) {
              fefoSubstitutions.push({
                requestedItemId: itemId,
                dispensedItemId: alloc.itemId,
                batchNumber: alloc.batchNumber,
                qty: alloc.allocatedQty,
              });
            }

            if (alloc.severity === '30d' || alloc.severity === '60d' || alloc.severity === '90d') {
              expiryAlerts.push({
                itemId: alloc.itemId,
                name: targetItem.name,
                batchNumber: alloc.batchNumber,
                expiryDate: alloc.expiryDate,
                daysRemaining: alloc.daysRemaining,
                severity: alloc.severity,
              });
            }
          }
        }

        const updatedMeds = meds.map((m, idx) => {
          const addQty = qtyByIndex.get(idx) || 0;
          return addQty > 0 ? { ...m, qtyDispensed: Number(m.qtyDispensed || 0) + addQty } : m;
        });

        const isFullyDispensed = updatedMeds.every(
          (m) => Number(m.qtyDispensed || 0) >= Number(m.qtyPrescribed || 0)
        );
        const nextStatus = isFullyDispensed ? 'dispensed' : 'pending';

        const [updatedRx] = await tx
          .update(schema.prescriptionsTable)
          .set({
            medications: updatedMeds,
            status: nextStatus,
            dispensedAt: timestamp,
            dispensedBy: req.authUser.name || 'Not recorded',
          })
          .where(eq(schema.prescriptionsTable.id, prescriptionId))
          .returning();

        let dischargedPatient: any = null;
        if (isFullyDispensed && rx.patientId && !rx.patientId.startsWith('P-OTC-')) {
          const patRows = await tx
            .update(schema.patientsTable)
            .set({ status: 'discharged' })
            .where(eq(schema.patientsTable.id, rx.patientId))
            .returning();
          if (patRows.length > 0) dischargedPatient = patRows[0];
        }

        return {
          prescription: updatedRx,
          updatedItems,
          dischargedPatient,
          isFullyDispensed,
          expiryAlerts,
          fefoSubstitutions,
        };
      });

      await writeAuditLog({
        eventType: 'PRESCRIPTION_DISPENSED_ATOMIC',
        actorId: req.authUser.id,
        actorName: req.authUser.name,
        actorRole: req.authUser.role,
        targetEntity: 'prescriptions',
        targetId: prescriptionId,
        ipAddress: getClientIp(req),
        status: 'success',
        details: {
          itemsDeducted: result.updatedItems.length,
          fullyDispensed: result.isFullyDispensed,
        },
      });

      res.json({ success: true, ...result });
    } catch (err: any) {
      if (err instanceof NotFoundError) {
        return res.status(404).json({ success: false, error: err.message });
      }
      if (err instanceof ConflictError) {
        return res.status(409).json({ success: false, error: err.message });
      }
      console.error('Atomic dispense error:', err);
      res.status(500).json({ success: false, error: 'Failed to dispense prescription atomically.' });
    }
  });

  // FEFO Expiry Alert Summary (Expired + 30/60/90 Day Buckets)
  router.get('/api/inventory/expiry-alerts', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const items = await withRlsContext(req.authUser, async (tx) => {
        return await tx.select().from(schema.inventoryItemsTable);
      });

      const expired: any[] = [];
      const expiring30: any[] = [];
      const expiring60: any[] = [];
      const expiring90: any[] = [];

      for (const item of items) {
        const totalStock = Number(item.dispensaryStock || 0) + Number(item.bulkStock || 0);
        if (totalStock <= 0) continue;
        const evalResult = evaluateExpiry(item.expiryDate);
        const entry = {
          id: item.id,
          name: item.name,
          code: item.code,
          batchNumber: item.batchNumber || null,
          expiryDate: evalResult.expiryDate,
          daysRemaining: evalResult.daysRemaining,
          dispensaryStock: item.dispensaryStock,
          bulkStock: item.bulkStock,
          severity: evalResult.severity,
        };
        if (evalResult.severity === 'expired') expired.push(entry);
        else if (evalResult.severity === '30d') expiring30.push(entry);
        else if (evalResult.severity === '60d') expiring60.push(entry);
        else if (evalResult.severity === '90d') expiring90.push(entry);
      }

      const byDays = (a: any, b: any) => (a.daysRemaining ?? 9999) - (b.daysRemaining ?? 9999);
      expired.sort(byDays);
      expiring30.sort(byDays);
      expiring60.sort(byDays);
      expiring90.sort(byDays);

      res.json({
        success: true,
        summary: {
          expiredCount: expired.length,
          expiring30Count: expiring30.length,
          expiring60Count: expiring60.length,
          expiring90Count: expiring90.length,
        },
        expired,
        expiring30,
        expiring60,
        expiring90,
      });
    } catch (err) {
      console.error('Expiry alerts fetch error:', err);
      res.status(500).json({ success: false, error: 'Failed to compute inventory expiry alerts.' });
    }
  });

  // Atomic Bulk-to-Dispensary Transfer Approval
  router.post('/api/inventory/transfer', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
    const { transferId } = req.body || {};
    if (!transferId || typeof transferId !== 'string') {
      return res.status(400).json({ success: false, error: 'transferId is required.' });
    }

    try {
      const result = await withRlsContext(req.authUser, async (tx) => {
        const [transfer] = await tx
          .select()
          .from(schema.inventoryTransfersTable)
          .where(eq(schema.inventoryTransfersTable.id, transferId))
          .limit(1);

        if (!transfer) {
          throw new NotFoundError('Stock transfer request not found on server.');
        }
        if (transfer.status !== 'pending') {
          throw new ConflictError(`Transfer ${transferId} is already ${transfer.status}.`);
        }

        const [item] = await tx
          .select()
          .from(schema.inventoryItemsTable)
          .where(eq(schema.inventoryItemsTable.id, transfer.itemId))
          .limit(1);

        if (!item) {
          throw new NotFoundError(`Inventory item ${transfer.itemId} not found.`);
        }

        const updatedItems = await tx
          .update(schema.inventoryItemsTable)
          .set({
            bulkStock: sql`${schema.inventoryItemsTable.bulkStock} - ${transfer.qty}`,
            dispensaryStock: sql`${schema.inventoryItemsTable.dispensaryStock} + ${transfer.qty}`,
          })
          .where(
            and(
              eq(schema.inventoryItemsTable.id, transfer.itemId),
              gte(schema.inventoryItemsTable.bulkStock, transfer.qty)
            )
          )
          .returning();

        if (updatedItems.length === 0) {
          throw new ConflictError(
            `Cannot approve transfer: Insufficient Bulk Room stock for ${item.name} (Available: ${item.bulkStock}, Requested: ${transfer.qty}).`
          );
        }

        const [updatedTransfer] = await tx
          .update(schema.inventoryTransfersTable)
          .set({ status: 'completed' })
          .where(
            and(
              eq(schema.inventoryTransfersTable.id, transferId),
              eq(schema.inventoryTransfersTable.status, 'pending')
            )
          )
          .returning();

        if (!updatedTransfer) {
          throw new ConflictError('Transfer was modified concurrently by another administrator.');
        }

        return {
          transfer: updatedTransfer,
          updatedItem: updatedItems[0],
        };
      });

      await writeAuditLog({
        eventType: 'INVENTORY_TRANSFER_APPROVED',
        actorId: req.authUser.id,
        actorName: req.authUser.name,
        actorRole: req.authUser.role,
        targetEntity: 'inventory_transfers',
        targetId: transferId,
        ipAddress: getClientIp(req),
        status: 'success',
        details: { itemId: result.transfer.itemId, qty: result.transfer.qty },
      });

      res.json({ success: true, ...result });
    } catch (err: any) {
      if (err instanceof NotFoundError) {
        return res.status(404).json({ success: false, error: err.message });
      }
      if (err instanceof ConflictError) {
        return res.status(409).json({ success: false, error: err.message });
      }
      console.error('Atomic transfer error:', err);
      res.status(500).json({ success: false, error: 'Failed to approve inventory transfer.' });
    }
  });

  // Atomic Physical Stocktake Batch / Single Reconciliation
  router.post('/api/inventory/stocktake', requireAuth, async (req: AuthenticatedRequest, res) => {
    const role = req.authUser.role;
    if (role !== 'admin' && role !== 'pharmacist') {
      return res.status(403).json({
        success: false,
        error: 'Only administrators or pharmacists can submit stocktake reconciliations.',
      });
    }

    const { records } = req.body || {};
    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ success: false, error: 'At least one stocktake record is required.' });
    }

    try {
      const result = await withRlsContext(req.authUser, async (tx) => {
        const savedRecords: any[] = [];
        const updatedItems: any[] = [];

        for (const rec of records) {
          if (!rec?.id || !rec?.itemId) continue;
          const physicalCount = Math.max(0, Math.floor(Number(rec.physicalCount || 0)));
          const systemStock = Math.max(0, Math.floor(Number(rec.systemStock || 0)));
          const varianceQty = physicalCount - systemStock;
          const costPriceNum = Number(rec.costPrice || 0);
          const varianceValueNum = Number.isFinite(Number(rec.varianceValue))
            ? Number(rec.varianceValue)
            : varianceQty * costPriceNum;

          const rowPayload = {
            id: String(rec.id),
            sessionId: String(rec.sessionId || `STK-${new Date().toISOString().slice(0, 7)}`),
            itemId: String(rec.itemId),
            itemCode: String(rec.itemCode || ''),
            itemName: String(rec.itemName || ''),
            category: String(rec.category || ''),
            unit: String(rec.unit || 'Units'),
            systemStock,
            physicalCount,
            varianceQty,
            costPrice: (Number.isFinite(costPriceNum) ? costPriceNum : 0).toFixed(2),
            varianceValue: (Number.isFinite(varianceValueNum) ? varianceValueNum : 0).toFixed(2),
            status: String(rec.status || (varianceQty === 0 ? 'balanced' : varianceQty > 0 ? 'surplus' : 'shortage')),
            conductedBy: req.authUser.name || String(rec.conductedBy || 'Not recorded'),
            timestamp: String(rec.timestamp || new Date().toISOString()),
            reason: String(rec.reason || 'Routine Periodic Stocktake'),
            notes: rec.notes ? String(rec.notes) : null,
          };

          const existingRec = await tx
            .select()
            .from(schema.stocktakeRecordsTable)
            .where(eq(schema.stocktakeRecordsTable.id, rowPayload.id))
            .limit(1);

          if (existingRec.length > 0) {
            const [upd] = await tx
              .update(schema.stocktakeRecordsTable)
              .set(rowPayload)
              .where(eq(schema.stocktakeRecordsTable.id, rowPayload.id))
              .returning();
            savedRecords.push(upd);
          } else {
            const [ins] = await tx.insert(schema.stocktakeRecordsTable).values(rowPayload).returning();
            savedRecords.push(ins);
          }

          const updItems = await tx
            .update(schema.inventoryItemsTable)
            .set({ bulkStock: physicalCount })
            .where(eq(schema.inventoryItemsTable.id, rowPayload.itemId))
            .returning();
          if (updItems.length > 0) updatedItems.push(updItems[0]);
        }

        return { savedRecords, updatedItems };
      });

      await writeAuditLog({
        eventType: 'STOCKTAKE_RECONCILED',
        actorId: req.authUser.id,
        actorName: req.authUser.name,
        actorRole: req.authUser.role,
        targetEntity: 'stocktake_records',
        ipAddress: getClientIp(req),
        status: 'success',
        details: { recordsSaved: result.savedRecords.length },
      });

      res.json({ success: true, ...result });
    } catch (err: any) {
      console.error('Atomic stocktake error:', err);
      res.status(500).json({ success: false, error: 'Failed to save stocktake reconciliation.' });
    }
  });

  return router;
}
