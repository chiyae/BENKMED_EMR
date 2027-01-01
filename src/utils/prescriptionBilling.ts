import type { Invoice, Prescription } from '../types';

export type PrescriptionBillingState =
  | 'ready'
  | 'not_billed'
  | 'awaiting_payment'
  | 'awaiting_copay'
  | 'awaiting_other_services';

export interface PrescriptionBillingStatus {
  state: PrescriptionBillingState;
  canDispense: boolean;
  invoice?: Invoice;
  amountDue: number;
}

const ACTIVE_CLAIM_STATUSES = new Set(['pending', 'submitted', 'approved', 'settled']);

function lineAmount(price: number, qty: number): number {
  return Math.max(0, Number(price) || 0) * Math.max(0, Number(qty) || 0);
}

function findPrescriptionInvoice(
  prescription: Pick<Prescription, 'id' | 'patientId' | 'medications' | 'sourceEncounterId'>,
  invoices: Invoice[]
): { invoice: Invoice; items: Invoice['items'] } | undefined {
  const eligibleInvoices = invoices
    .filter(invoice => invoice.patientId === prescription.patientId && invoice.status !== 'voided')
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  for (const invoice of eligibleInvoices) {
    const linkedItems = invoice.items.filter(item => item.prescriptionId === prescription.id);
    if (linkedItems.length > 0) {
      const coversEveryMedication = prescription.medications.every((_, index) =>
        linkedItems.some(item => item.prescriptionItemIndex === index)
      );
      const singleLegacyMedication =
        prescription.medications.length === 1 &&
        linkedItems.length === 1 &&
        linkedItems[0].prescriptionItemIndex === undefined;
      return coversEveryMedication || singleLegacyMedication
        ? { invoice, items: linkedItems }
        : undefined;
    }
  }

  const medications = prescription.medications.filter(medication => medication.drugName.trim());
  if (medications.length === 0) return undefined;

  for (const invoice of eligibleInvoices) {
    const pharmacyItems = invoice.items.filter(item => item.type === 'pharmacy');
    const matchesEveryMedication = medications.every(medication =>
      pharmacyItems.some(item =>
        item.description.toLowerCase().includes(medication.drugName.trim().toLowerCase())
      )
    );
    if (matchesEveryMedication) {
      const matchingItems = pharmacyItems.filter(item =>
        medications.some(medication =>
          item.description.toLowerCase().includes(medication.drugName.trim().toLowerCase())
        )
      );
      return { invoice, items: matchingItems };
    }
  }

  return undefined;
}

export function getPrescriptionBillingStatus(
  prescription: Pick<Prescription, 'id' | 'patientId' | 'medications' | 'sourceEncounterId'>,
  invoices: Invoice[]
): PrescriptionBillingStatus {
  const match = findPrescriptionInvoice(prescription, invoices);
  if (!match) {
    return { state: 'not_billed', canDispense: false, amountDue: 0 };
  }

  const { invoice, items } = match;
  const prescriptionAmount = items.reduce((total, item) => total + lineAmount(item.price, item.qty), 0);
  const hasOtherUnsettledVisitInvoices = Boolean(
    invoice.billingMode !== 'station_by_station' &&
    (prescription.sourceEncounterId || invoice.encounterId) &&
    invoices.some(otherInvoice =>
      otherInvoice.id !== invoice.id &&
      otherInvoice.encounterId === (prescription.sourceEncounterId || invoice.encounterId) &&
      !['paid', 'deferred', 'voided'].includes(otherInvoice.status)
    )
  );
  if (invoice.billingReady === false || hasOtherUnsettledVisitInvoices) {
    return { state: 'awaiting_other_services', canDispense: false, invoice, amountDue: 0 };
  }
  if (prescriptionAmount <= 0 || invoice.status === 'paid' || invoice.status === 'deferred') {
    return { state: 'ready', canDispense: true, invoice, amountDue: 0 };
  }

  const isInsuredClaim =
    Boolean(invoice.insuranceProviderId && invoice.insuranceProviderId !== 'INS-CASH') &&
    ACTIVE_CLAIM_STATUSES.has(invoice.claimStatus || '');

  if (isInsuredClaim) {
    const hasItemCopays = items.every(item => item.patientCopayAmount !== undefined);
    const amountDue = hasItemCopays
      ? items.reduce(
          (total, item) => total + lineAmount(item.patientCopayAmount || 0, item.qty),
          0
        )
      : invoice.patientCopayAmount !== undefined && invoice.totalAmount > 0
        ? invoice.patientCopayAmount * Math.min(1, prescriptionAmount / invoice.totalAmount)
        : prescriptionAmount;
    const copayPaid =
      invoice.copayPaidAmount && invoice.copayPaidAmount > 0
        ? invoice.copayPaidAmount
        : Math.min(invoice.paidAmount, invoice.patientCopayAmount ?? invoice.paidAmount);

    if (copayPaid >= amountDue) {
      return { state: 'ready', canDispense: true, invoice, amountDue: 0 };
    }
    return {
      state: 'awaiting_copay',
      canDispense: false,
      invoice,
      amountDue: Math.max(0, amountDue - copayPaid)
    };
  }

  const amountDue = Math.max(0, prescriptionAmount - invoice.paidAmount);
  if (amountDue === 0) {
    return { state: 'ready', canDispense: true, invoice, amountDue: 0 };
  }
  return { state: 'awaiting_payment', canDispense: false, invoice, amountDue };
}
