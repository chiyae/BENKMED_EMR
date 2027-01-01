import { describe, expect, it } from 'vitest';
import type { Invoice, InvoiceItem } from '../../types';
import { mergeEncounterInvoice } from '../invoiceMerge';

const consultationItem: InvoiceItem = {
  id: 'CONSULT',
  description: 'Consultation',
  type: 'consultation',
  price: 100,
  qty: 1
};

function invoice(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: 'INV-1',
    patientId: 'P-1',
    patientName: 'Patient',
    items: [consultationItem],
    totalAmount: 100,
    paidAmount: 0,
    status: 'unpaid',
    createdAt: '2026-12-29T08:00:00Z',
    encounterId: 'ENC-1',
    ...overrides
  };
}

describe('mergeEncounterInvoice', () => {
  it('adds later service items to the same encounter invoice once and preserves its identity', () => {
    const labItem: InvoiceItem = {
      id: 'LAB-1',
      description: 'Laboratory test',
      type: 'lab',
      price: 50,
      qty: 1
    };
    const merged = mergeEncounterInvoice(
      invoice({ billingReady: false }),
      invoice({ id: 'INV-2', items: [labItem], totalAmount: 50 }),
      { billingReady: true }
    );

    expect(merged.id).toBe('INV-1');
    expect(merged.items).toHaveLength(2);
    expect(merged.totalAmount).toBe(150);
    expect(merged.billingReady).toBe(true);
  });

  it('does not duplicate an item when the same service event is retried', () => {
    const merged = mergeEncounterInvoice(
      invoice(),
      invoice({ id: 'INV-2' }),
      { billingReady: true, billingStation: 'consultation' }
    );

    expect(merged.items).toEqual([consultationItem]);
    expect(merged.totalAmount).toBe(100);
    expect(merged.billingStation).toBe('consultation');
  });

  it('retains payment history while reopening a paid invoice when new charges are added', () => {
    const paidInvoice = invoice({
      paidAmount: 100,
      status: 'paid',
      paidAt: '2026-12-29T08:05:00Z',
      paymentHistory: [{ id: 'PAY-1', amount: 100, date: '2026-12-29T08:05:00Z', method: 'Cash' }]
    });
    const merged = mergeEncounterInvoice(
      paidInvoice,
      invoice({
        id: 'INV-2',
        items: [{ id: 'LAB-1', description: 'Laboratory test', type: 'lab', price: 50, qty: 1 }],
        totalAmount: 50
      }),
      { billingReady: true }
    );

    expect(merged).toMatchObject({
      totalAmount: 150,
      paidAmount: 100,
      status: 'partial',
      paidAt: undefined,
      paymentHistory: paidInvoice.paymentHistory
    });
  });
});
