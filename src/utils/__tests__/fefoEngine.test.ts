import { describe, expect, it } from 'vitest';
import { evaluateExpiry, selectFefoBatches } from '../fefoEngine';

describe('fefoEngine', () => {
  const refDate = new Date('2026-06-01T00:00:00Z');

  it('classifies expired, 30d, 60d, 90d, and ok expiry windows', () => {
    expect(evaluateExpiry('2026-05-31', refDate).severity).toBe('expired');
    expect(evaluateExpiry('2026-06-01', refDate).isExpired).toBe(true);
    expect(evaluateExpiry('2026-06-20', refDate).severity).toBe('30d');
    expect(evaluateExpiry('2026-07-15', refDate).severity).toBe('60d');
    expect(evaluateExpiry('2026-08-20', refDate).severity).toBe('90d');
    expect(evaluateExpiry('2026-12-01', refDate).severity).toBe('ok');
  });

  it('blocks expired batches and allocates earliest-expiring valid batches first (FEFO)', () => {
    const result = selectFefoBatches(
      [
        { id: 'B-EXP', name: 'Amoxicillin', code: 'AMX500', batchNumber: 'EXP-01', expiryDate: '2026-05-01', dispensaryStock: 50 },
        { id: 'B-LATE', name: 'Amoxicillin', code: 'AMX500', batchNumber: 'LATE-03', expiryDate: '2026-11-01', dispensaryStock: 30 },
        { id: 'B-SOON', name: 'Amoxicillin', code: 'AMX500', batchNumber: 'SOON-02', expiryDate: '2026-06-25', dispensaryStock: 10 },
      ],
      25,
      refDate
    );

    expect(result.blockedExpiredCount).toBe(1);
    expect(result.remainingUnallocated).toBe(0);
    expect(result.allocations).toEqual([
      {
        itemId: 'B-SOON',
        batchNumber: 'SOON-02',
        expiryDate: '2026-06-25',
        allocatedQty: 10,
        daysRemaining: 24,
        severity: '30d',
      },
      {
        itemId: 'B-LATE',
        batchNumber: 'LATE-03',
        expiryDate: '2026-11-01',
        allocatedQty: 15,
        daysRemaining: 153,
        severity: 'ok',
      },
    ]);
  });
});
