import { describe, expect, it } from 'vitest';
import {
  buildInsurerEdiCsv,
  buildInsurerEdiXml,
  buildMonthlyHmisSummary,
  formatDhis2DataValueSets,
  formatHmisCsv,
} from '../reportingEngine';

describe('reportingEngine HMIS/DHIS2 and Insurer EDI', () => {
  it('aggregates monthly OPD morbidity, ART cohort retention, and FP uptake', () => {
    const summary = buildMonthlyHmisSummary({
      month: '2026-12',
      orgUnit: 'MPM_TEST',
      patients: [
        { id: 'P1', age: 3, gender: 'Male' },
        { id: 'P2', age: 29, gender: 'Female' },
      ],
      consultations: [
        { id: 'C1', patientId: 'P1', diagnosis: ['Malaria'], createdAt: '2026-12-05T10:00:00Z' },
        { id: 'C2', patientId: 'P2', diagnosis: ['URTI'], createdAt: '2026-12-06T10:00:00Z' },
        { id: 'C3', patientId: 'P2', diagnosis: ['Malaria'], createdAt: '2026-11-10T10:00:00Z' },
      ],
      artClients: [
        { id: 'ART1', status: 'active', latestVlCopies: 0 },
        { id: 'ART2', status: 'defaulted', latestVlCopies: 5000 },
      ],
      artVisits: [{ id: 'AV1', visitDate: '2026-12-02' }],
      fpClients: [{ id: 'FP1' }],
      fpVisits: [{ id: 'FV1', visitDate: '2026-12-03', visitType: 'New Acceptor', methodChosen: 'Depo-Provera' }],
    });

    expect(summary.opdTotalVisits).toBe(2);
    expect(summary.artCohort.retentionRatePercent).toBe(50);
    expect(summary.artCohort.viralLoadSuppressed).toBe(1);
    expect(summary.familyPlanning.newAcceptors).toBe(1);
    expect(summary.familyPlanning.byMethod['Depo-Provera']).toBe(1);

    const dhis2 = formatDhis2DataValueSets(summary);
    expect(dhis2.period).toBe('202612');
    expect(dhis2.dataValues.some((d) => d.dataElement === 'HMIS_OPD_TOTAL_VISITS' && d.value === 2)).toBe(true);

    const csv = formatHmisCsv(summary);
    expect(csv).toContain('Malaria,1,0');
  });

  it('generates valid CSV and XML insurer EDI claim batches', () => {
    const invoices = [
      {
        id: 'INV-101',
        patientId: 'P-1',
        patientName: 'Jane Doe & Sons',
        insuranceProviderId: 'INS-MASM',
        insuranceProviderName: 'MASM',
        insurancePolicyNumber: 'POL-99',
        claimStatus: 'submitted',
        totalAmount: 15000,
        patientCopayAmount: 3000,
        insuranceClaimAmount: 12000,
        createdAt: '2026-12-10T08:00:00Z',
        items: [{ code: 'CONSULT', description: 'OPD Consult', qty: 1, unitPrice: 15000, total: 15000 }],
      },
    ];

    const csv = buildInsurerEdiCsv(invoices, 'INS-MASM');
    expect(csv).toContain('INV-101');
    expect(csv).toContain('POL-99');

    const xml = buildInsurerEdiXml(invoices, 'INS-MASM', 'MPM Clinic');
    expect(xml).toContain('<ClaimBatch>');
    expect(xml).toContain('<PatientName>Jane Doe &amp; Sons</PatientName>');
    expect(xml).toContain('<TotalClaimAmount>12000.00</TotalClaimAmount>');
  });
});
