import { describe, expect, it } from 'vitest';
import type { Invoice, Prescription } from '../../types';
import { getPrescriptionBillingStatus } from '../prescriptionBilling';

const prescription: Prescription = {
  id: 'RX-1',
  patientId: 'P-1',
  department: 'opd',
  medications: [
    {
      drugId: 'MED-1',
      drugName: 'Amoxicillin',
      dosage: '500 mg',
      frequency: 'Three times daily',
      duration: '5 days',
      qtyPrescribed: 15,
      qtyDispensed: 0
    }
  ],
  prescribedAt: '2025-01-01T10:00:00Z',
  status: 'pending',
  prescribedBy: 'Doctor',
  price: 1500
};

function makeInvoice(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: 'INV-1',
    patientId: 'P-1',
    patientName: 'Patient One',
    items: [
      {
        id: 'ITEM-1',
        description: 'Amoxicillin',
        type: 'pharmacy',
        price: 100,
        qty: 15,
        prescriptionId: 'RX-1',
        patientCopayAmount: 20
      }
    ],
    totalAmount: 1500,
    paidAmount: 0,
    status: 'unpaid',
    createdAt: '2025-01-01T10:00:00Z',
    ...overrides
  };
}

describe('getPrescriptionBillingStatus', () => {
  it('blocks prescriptions with no matching billing record', () => {
    expect(getPrescriptionBillingStatus(prescription, [])).toMatchObject({
      state: 'not_billed',
      canDispense: false
    });
  });

  it('blocks an unpaid prescription and allows a fully covered prescription', () => {
    expect(getPrescriptionBillingStatus(prescription, [makeInvoice()])).toMatchObject({
      state: 'awaiting_payment',
      canDispense: false,
      amountDue: 1500
    });
    expect(
      getPrescriptionBillingStatus(prescription, [
        makeInvoice({ paidAmount: 1500, status: 'paid' })
      ])
    ).toMatchObject({ state: 'ready', canDispense: true });
  });

  it('keeps a partially paid prescription blocked until its full charge is covered', () => {
    expect(
      getPrescriptionBillingStatus(prescription, [
        makeInvoice({ paidAmount: 1499, status: 'partial' })
      ])
    ).toMatchObject({
      state: 'awaiting_payment',
      canDispense: false,
      amountDue: 1
    });
  });

  it('allows an explicitly deferred invoice', () => {
    expect(
      getPrescriptionBillingStatus(prescription, [makeInvoice({ status: 'deferred' })])
    ).toMatchObject({ state: 'ready', canDispense: true });
  });

  it('blocks dispensing while a consolidated visit invoice is still collecting station charges', () => {
    expect(
      getPrescriptionBillingStatus(
        prescription,
        [makeInvoice({ status: 'paid', paidAmount: 1500, billingReady: false })]
      )
    ).toMatchObject({
      state: 'awaiting_other_services',
      canDispense: false
    });
  });

  it('blocks dispensing until all station invoices for the encounter are settled', () => {
    const prescriptionWithEncounter = {
      ...prescription,
      sourceEncounterId: 'ENC-1'
    };
    expect(
      getPrescriptionBillingStatus(prescriptionWithEncounter, [
        makeInvoice({
          paidAmount: 1500,
          status: 'paid',
          encounterId: 'ENC-1',
          items: [
            {
              id: 'ITEM-1',
              description: 'Amoxicillin',
              type: 'pharmacy',
              price: 100,
              qty: 15,
              prescriptionId: 'RX-1',
              patientCopayAmount: 20
            }
          ]
        }),
        makeInvoice({
          id: 'INV-LAB',
          status: 'unpaid',
          encounterId: 'ENC-1',
          items: [{ id: 'LAB-1', description: 'CBC', type: 'lab', price: 50, qty: 1 }],
          totalAmount: 50
        })
      ])
    ).toMatchObject({
      state: 'awaiting_other_services',
      canDispense: false
    });
  });

  it('keeps station billing local to the pharmacy bill instead of blocking on another station', () => {
    const prescriptionWithEncounter = {
      ...prescription,
      sourceEncounterId: 'ENC-1'
    };
    expect(
      getPrescriptionBillingStatus(prescriptionWithEncounter, [
        makeInvoice({
          paidAmount: 1500,
          status: 'paid',
          encounterId: 'ENC-1',
          billingMode: 'station_by_station'
        }),
        makeInvoice({
          id: 'INV-LAB',
          status: 'unpaid',
          encounterId: 'ENC-1',
          billingMode: 'station_by_station',
          items: [{ id: 'LAB-1', description: 'CBC', type: 'lab', price: 50, qty: 1 }],
          totalAmount: 50
        })
      ])
    ).toMatchObject({ state: 'ready', canDispense: true });
  });

  it('allows an insured prescription after its copay is covered, without claim settlement', () => {
    const insuredInvoice = makeInvoice({
      insuranceProviderId: 'INS-MASM',
      claimStatus: 'pending',
      patientCopayAmount: 300,
      copayPaidAmount: 300
    });
    expect(getPrescriptionBillingStatus(prescription, [insuredInvoice])).toMatchObject({
      state: 'ready',
      canDispense: true
    });
    expect(
      getPrescriptionBillingStatus(prescription, [
        makeInvoice({
          insuranceProviderId: 'INS-MASM',
          claimStatus: 'pending',
          patientCopayAmount: 300,
          copayPaidAmount: 0,
          paidAmount: 100
        })
      ])
    ).toMatchObject({ state: 'awaiting_copay', canDispense: false, amountDue: 200 });
  });

  it('allows prescription payment despite unrelated outstanding invoice items', () => {
    const invoice = makeInvoice({
      items: [
        ...makeInvoice().items,
        { id: 'LAB', description: 'CBC', type: 'lab', price: 700, qty: 1 }
      ],
      totalAmount: 2200,
      paidAmount: 1500,
      status: 'partial'
    });
    expect(getPrescriptionBillingStatus(prescription, [invoice])).toMatchObject({
      state: 'ready',
      canDispense: true
    });
  });

  it('tracks medicine eligibility on a combined consultation and prescription invoice', () => {
    const invoice = makeInvoice({
      items: [
        ...makeInvoice().items,
        {
          id: 'CONSULT',
          description: 'Clinical consultation',
          type: 'consultation',
          price: 1200,
          qty: 1,
          patientCopayAmount: 1200
        }
      ],
      totalAmount: 2700,
      paidAmount: 1500,
      status: 'partial'
    });
    expect(invoice.items).toHaveLength(2);
    expect(getPrescriptionBillingStatus(prescription, [invoice])).toMatchObject({
      state: 'ready',
      canDispense: true
    });
  });

  it('allows a linked zero-charge program prescription after billing is recorded', () => {
    const freePrescription = {
      ...prescription,
      department: 'art' as const,
      price: 0
    };
    const zeroInvoice = makeInvoice({
      items: [
        {
          id: 'ITEM-FREE',
          description: 'ART program supply',
          type: 'pharmacy',
          price: 0,
          qty: 30,
          prescriptionId: 'RX-1'
        }
      ],
      totalAmount: 0,
      status: 'paid'
    });
    expect(getPrescriptionBillingStatus(freePrescription, [zeroInvoice])).toMatchObject({
      state: 'ready',
      canDispense: true
    });
  });

  it('does not use an unrelated invoice for the same patient', () => {
    expect(
      getPrescriptionBillingStatus(
        prescription,
        [makeInvoice({ items: [{ id: 'LAB', description: 'CBC', type: 'lab', price: 1500, qty: 1 }] })]
      )
    ).toMatchObject({ state: 'not_billed', canDispense: false });
  });

  it('blocks linked billing records that omit one of a prescription medicines', () => {
    const multiMedicinePrescription: Prescription = {
      ...prescription,
      medications: [
        ...prescription.medications,
        {
          drugId: 'MED-2',
          drugName: 'Paracetamol',
          dosage: '500 mg',
          frequency: 'As needed',
          duration: '3 days',
          qtyPrescribed: 9,
          qtyDispensed: 0
        }
      ]
    };
    expect(
      getPrescriptionBillingStatus(multiMedicinePrescription, [makeInvoice()])
    ).toMatchObject({ state: 'not_billed', canDispense: false });
  });
});
