import { Router } from 'express';
import { desc } from 'drizzle-orm';
import * as schema from '../../db/schema.ts';
import { withRlsContext } from '../../db/rls.ts';
import { writeAuditLog } from '../../lib/security.ts';
import {
  buildInsurerEdiCsv,
  buildInsurerEdiXml,
  buildMonthlyHmisSummary,
  formatDhis2DataValueSets,
  formatHmisCsv,
} from '../../utils/reportingEngine.ts';
import { AuthenticatedRequest, getClientIp, requireAuth } from '../middleware.ts';

export function createReportingRouter(): Router {
  const router = Router();

  // Monthly Ministry of Health / HMIS & DHIS2 Aggregate Reporting
  router.get('/api/reports/hmis', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const monthParam = typeof req.query.month === 'string' ? req.query.month.trim() : '';
      const month = /^\d{4}-\d{2}$/.test(monthParam) ? monthParam : new Date().toISOString().slice(0, 7);
      const format = typeof req.query.format === 'string' ? req.query.format.toLowerCase() : 'json';

      const data = await withRlsContext(req.authUser, async (tx) => {
        const [settings] = await tx.select().from(schema.clinicSettingsTable).limit(1);
        const patients = await tx.select().from(schema.patientsTable);
        const consultations = await tx.select().from(schema.consultationsTable);
        const artClients = await tx.select().from(schema.artClientsTable);
        const artVisits = await tx.select().from(schema.artVisitsTable);
        const fpClients = await tx.select().from(schema.fpClientsTable);
        const fpVisits = await tx.select().from(schema.fpVisitsTable);

        return {
          orgUnit: settings?.clinicName || 'MPM_CLINIC_01',
          patients,
          consultations,
          artClients,
          artVisits,
          fpClients,
          fpVisits,
        };
      });

      const summary = buildMonthlyHmisSummary({ month, ...data });

      if (format === 'dhis2') {
        res.setHeader('Content-Disposition', `attachment; filename="hmis-dhis2-${month}.json"`);
        return res.json(formatDhis2DataValueSets(summary));
      }

      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="hmis-monthly-${month}.csv"`);
        return res.send(formatHmisCsv(summary));
      }

      res.json({ success: true, summary });
    } catch (err) {
      console.error('HMIS report generation error:', err);
      res.status(500).json({ success: false, error: 'Failed to generate HMIS monthly report.' });
    }
  });

  // Standardized Insurer EDI Claim Batch Export (CSV or XML)
  router.get('/api/reports/insurer-edi', requireAuth, async (req: AuthenticatedRequest, res) => {
    const role = req.authUser?.role;
    if (role !== 'admin' && role !== 'billing') {
      return res.status(403).json({
        success: false,
        error: 'Only billing or administrator staff can export insurer EDI claim batches.',
      });
    }

    try {
      const providerId = typeof req.query.providerId === 'string' ? req.query.providerId.trim() : '';
      const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';
      const format = typeof req.query.format === 'string' ? req.query.format.toLowerCase() : 'csv';

      const { invoices, facilityName } = await withRlsContext(req.authUser, async (tx) => {
        const [settings] = await tx.select().from(schema.clinicSettingsTable).limit(1);
        const rows = await tx.select().from(schema.invoicesTable).orderBy(desc(schema.invoicesTable.createdAt));
        return {
          invoices: rows,
          facilityName: settings?.clinicName || 'MPM Clinic',
        };
      });

      const filtered = invoices.filter((inv) => {
        const isInsurance = Boolean(inv.insuranceProviderId && inv.insuranceProviderId !== 'cash' && inv.insuranceProviderId !== 'INS-CASH');
        if (!isInsurance) return false;
        if (providerId && providerId !== 'all' && inv.insuranceProviderId !== providerId) return false;
        if (statusFilter && statusFilter !== 'all' && (inv.claimStatus || 'pending_submission') !== statusFilter) {
          return false;
        }
        return true;
      });

      const providerLabel = providerId && providerId !== 'all' ? providerId : 'ALL_INSURERS';
      const dateStamp = new Date().toISOString().slice(0, 10);

      await writeAuditLog({
        eventType: 'INSURER_EDI_EXPORTED',
        actorId: req.authUser.id,
        actorName: req.authUser.name,
        actorRole: req.authUser.role,
        targetEntity: 'invoices',
        ipAddress: getClientIp(req),
        status: 'success',
        details: { format, providerLabel, count: filtered.length },
      });

      if (format === 'xml') {
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="edi-claims-${providerLabel}-${dateStamp}.xml"`);
        return res.send(buildInsurerEdiXml(filtered, providerLabel, facilityName));
      }

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="edi-claims-${providerLabel}-${dateStamp}.csv"`);
      return res.send(buildInsurerEdiCsv(filtered, providerLabel));
    } catch (err) {
      console.error('Insurer EDI export error:', err);
      res.status(500).json({ success: false, error: 'Failed to export insurer EDI claim batch.' });
    }
  });

  return router;
}
