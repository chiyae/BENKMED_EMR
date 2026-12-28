import { describe, expect, it } from 'vitest';
import type { Invoice, LabTest } from '../../types';
import {
  getBillingStageLabel,
  getConsultationBillingStatus,
  getEffectiveBillingModel,
  getLabBillingStatus,
} from '../serviceBilling';

const baseInvoice: Invoice = {
  id: 'INV-1',
  patientId: 'P-001',
  patientName: 'Test Patient',
  items: [
    { id: 'ITEM-1', description: 'Consultation Fee', type: 'consultation', price: 1500, qty: 1 },
  ],
  totalAmount: 1500,
  paidAmount: 0,
  status: 'unpaid',
  createdAt: '2026-12-28T10:00:00.000Z',
  encounterId: 'ENC-1',
  billingStage: 'consultation',
};

describe('serviceBilling', () => {
  it('resolves effective billing model from encounter snapshot before clinic settings', () => {
    expect(getEffectiveBillingModel({ billingModel: 'per_service' }, { billingModel: 'one_invoice' })).toBe('per_service');
    expect(getEffectiveBillingModel({}, { billingModel: 'per_service' })).toBe('per_service');
    expect(getEffectiveBillingModel({}, {})).toBe('one_invoice');
  });

  it('allows consultation without payment in one_invoice mode', () => {
    const status = getConsultationBillingStatus('P-001', [baseInvoice], {
      encounterId: 'ENC-1',
      billingModel: 'one_invoice',
    });
    expect(status.canProceed).toBe(true);
    expect(status.state).toBe('ready');
  });

  it('blocks unpaid consultation in per_service mode until paid', () => {
    const unpaid = getConsultationBillingStatus('P-001', [baseInvoice], {
      encounterId: 'ENC-1',
      billingModel: 'per_service',
    });
    expect(unpaid.canProceed).toBe(false);
    expect(unpaid.state).toBe('awaiting_payment');
    expect(unpaid.amountDue).toBe(1500);

    const paid = getConsultationBillingStatus(
      'P-001',
      [{ ...baseInvoice, status: 'paid', paidAmount: 1500 }],
      { encounterId: 'ENC-1', billingModel: 'per_service' }
    );
    expect(paid.canProceed).toBe(true);
    expect(paid.state).toBe('ready');
  });

  it('allows insured bypass when enabled in per_service mode', () => {
    const insuredInv: Invoice = {
      ...baseInvoice,
      insuranceProviderId: 'INS-001',
      claimStatus: 'pending',
      patientCopayAmount: 300,
    };
    const blocked = getConsultationBillingStatus('P-001', [insuredInv], {
      encounterId: 'ENC-1',
      billingModel: 'per_service',
      allowInsuredBypass: false,
    });
    expect(blocked.canProceed).toBe(false);
    expect(blocked.state).toBe('awaiting_copay');

    const bypassed = getConsultationBillingStatus('P-001', [insuredInv], {
      encounterId: 'ENC-1',
      billingModel: 'per_service',
      allowInsuredBypass: true,
    });
    expect(bypassed.canProceed).toBe(true);
    expect(bypassed.state).toBe('ready');
  });

  it('gates lab tests in per_service mode based on matching lab invoice', () => {
    const labTest: Pick<LabTest, 'id' | 'patientId' | 'testName' | 'price'> = {
      id: 'LAB-101',
      patientId: 'P-001',
      testName: 'Malaria RDT',
      price: 2500,
    };
    const labInvoice: Invoice = {
      ...baseInvoice,
      id: 'INV-LAB-101',
      billingStage: 'lab',
      items: [{ id: 'ITEM-LAB-101', description: 'Lab Test: Malaria RDT', type: 'lab', price: 2500, qty: 1 }],
      totalAmount: 2500,
    };

    expect(getLabBillingStatus('P-001', labTest, [labInvoice], { billingModel: 'one_invoice' }).canProceed).toBe(true);
    expect(getLabBillingStatus('P-001', labTest, [labInvoice], { billingModel: 'per_service' }).canProceed).toBe(false);
    expect(getLabBillingStatus('P-001', labTest, [{ ...labInvoice, status: 'paid', paidAmount: 2500 }], { billingModel: 'per_service' }).canProceed).toBe(true);
  });

  it('returns readable stage labels', () => {
    expect(getBillingStageLabel('consultation')).toBe('Consultation');
    expect(getBillingStageLabel('lab')).toBe('Lab Tests');
    expect(getBillingStageLabel('pharmacy')).toBe('Pharmacy');
    expect(getBillingStageLabel('consolidated')).toBe('One Invoice');
  });
});
