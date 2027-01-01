import { describe, expect, it } from 'vitest';
import { createConsultationInvoice } from '../consultationBilling';

describe('createConsultationInvoice', () => {
  it('creates one invoice with consultation and prescription charges linked to the prescription', () => {
    const invoice = createConsultationInvoice({
      id: 'INV-C-1',
      patientId: 'P-1',
      patientName: 'Patient One',
      createdAt: '2025-01-01T10:00:00Z',
      consultationItem: {
        id: 'CONSULT-1',
        description: 'Clinical consultation',
        type: 'consultation',
        price: 1200,
        qty: 1
      },
      prescriptionItems: [
        {
          id: 'RX-1-0',
          description: 'Amoxicillin - 15 units',
          type: 'pharmacy',
          price: 100,
          qty: 15,
          prescriptionId: 'RX-1',
          prescriptionItemIndex: 0
        }
      ],
      insuranceProvider: null
    });

    expect(invoice.items).toHaveLength(2);
    expect(invoice.totalAmount).toBe(2700);
    expect(invoice.status).toBe('unpaid');
    expect(invoice.items[1]).toMatchObject({
      type: 'pharmacy',
      prescriptionId: 'RX-1',
      prescriptionItemIndex: 0
    });
  });

  it('includes selected procedure charges in the consultation invoice', () => {
    const invoice = createConsultationInvoice({
      id: 'INV-C-2',
      patientId: 'P-1',
      patientName: 'Patient One',
      createdAt: '2025-01-01T10:00:00Z',
      consultationItem: {
        id: 'CONSULT-2',
        description: 'Clinical consultation',
        type: 'consultation',
        price: 1200,
        qty: 1
      },
      prescriptionItems: [],
      procedureItems: [
        {
          id: 'PROC-1',
          description: 'Wound dressing',
          type: 'procedures',
          price: 400,
          qty: 1
        }
      ],
      insuranceProvider: null
    });

    expect(invoice.items).toHaveLength(2);
    expect(invoice.totalAmount).toBe(1600);
    expect(invoice.items[1]).toMatchObject({ id: 'PROC-1', type: 'procedures' });
  });
});
