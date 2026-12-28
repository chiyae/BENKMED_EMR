import type { BillingModel, BillingStage, ClinicSettings, Encounter, Invoice, LabTest } from '../types';

export type ServiceBillingState =
  | 'ready'
  | 'not_billed'
  | 'awaiting_payment'
  | 'awaiting_copay';

export interface ServiceBillingStatus {
  state: ServiceBillingState;
  canProceed: boolean;
  invoice?: Invoice;
  amountDue: number;
}

const ACTIVE_CLAIM_STATUSES = new Set(['pending', 'submitted', 'approved', 'settled']);

function lineAmount(price: number, qty: number): number {
  return Math.max(0, Number(price) || 0) * Math.max(0, Number(qty) || 0);
}

export function getEffectiveBillingModel(
  encounter?: Pick<Encounter, 'billingModel'>,
  clinicSettings?: Pick<ClinicSettings, 'billingModel'>
): BillingModel {
  if (encounter?.billingModel === 'per_service' || encounter?.billingModel === 'one_invoice') {
    return encounter.billingModel;
  }
  if (clinicSettings?.billingModel === 'per_service' || clinicSettings?.billingModel === 'one_invoice') {
    return clinicSettings.billingModel;
  }
  return 'one_invoice';
}

export function isInsuredInvoice(invoice: Invoice): boolean {
  return (
    Boolean(invoice.insuranceProviderId && invoice.insuranceProviderId !== 'INS-CASH' && invoice.insuranceProviderId !== 'cash') &&
    ACTIVE_CLAIM_STATUSES.has(invoice.claimStatus || '')
  );
}

export function checkInvoiceClearance(
  invoice: Invoice,
  options?: { allowInsuredBypass?: boolean; itemTypes?: Invoice['items'][number]['type'][] }
): ServiceBillingStatus {
  const relevantItems = options?.itemTypes
    ? invoice.items.filter(item => options.itemTypes!.includes(item.type))
    : invoice.items;
  const relevantAmount = relevantItems.reduce((sum, item) => sum + lineAmount(item.price, item.qty), 0);

  if (relevantAmount <= 0 || invoice.status === 'paid' || invoice.status === 'deferred') {
    return { state: 'ready', canProceed: true, invoice, amountDue: 0 };
  }

  if (isInsuredInvoice(invoice)) {
    if (options?.allowInsuredBypass) {
      return { state: 'ready', canProceed: true, invoice, amountDue: 0 };
    }
    const hasItemCopays = relevantItems.length > 0 && relevantItems.every(item => item.patientCopayAmount !== undefined);
    const amountDue = hasItemCopays
      ? relevantItems.reduce((sum, item) => sum + lineAmount(item.patientCopayAmount || 0, item.qty), 0)
      : invoice.patientCopayAmount !== undefined && invoice.totalAmount > 0
        ? invoice.patientCopayAmount * Math.min(1, relevantAmount / invoice.totalAmount)
        : relevantAmount;
    const copayPaid =
      invoice.copayPaidAmount && invoice.copayPaidAmount > 0
        ? invoice.copayPaidAmount
        : Math.min(invoice.paidAmount, invoice.patientCopayAmount ?? invoice.paidAmount);

    if (copayPaid >= amountDue) {
      return { state: 'ready', canProceed: true, invoice, amountDue: 0 };
    }
    return {
      state: 'awaiting_copay',
      canProceed: false,
      invoice,
      amountDue: Math.max(0, amountDue - copayPaid),
    };
  }

  const paid = Math.max(0, Number(invoice.paidAmount) || 0);
  const amountDue = Math.max(0, relevantAmount - paid);
  if (amountDue === 0) {
    return { state: 'ready', canProceed: true, invoice, amountDue: 0 };
  }
  return { state: 'awaiting_payment', canProceed: false, invoice, amountDue };
}

export function getConsultationBillingStatus(
  patientId: string,
  invoices: Invoice[],
  options?: {
    encounterId?: string;
    billingModel?: BillingModel;
    allowInsuredBypass?: boolean;
  }
): ServiceBillingStatus {
  const model = options?.billingModel ?? 'one_invoice';
  if (model !== 'per_service') {
    return { state: 'ready', canProceed: true, amountDue: 0 };
  }

  const candidates = invoices
    .filter(inv => inv.patientId === patientId && inv.status !== 'voided')
    .filter(inv => {
      if (options?.encounterId && inv.encounterId) {
        return inv.encounterId === options.encounterId;
      }
      return true;
    })
    .filter(inv => inv.billingStage === 'consultation' || inv.items.some(i => i.type === 'consultation'))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  if (candidates.length === 0) {
    // No consultation invoice created yet (e.g., legacy patient or non-consult check-in)
    return { state: 'ready', canProceed: true, amountDue: 0 };
  }

  return checkInvoiceClearance(candidates[0], {
    allowInsuredBypass: options?.allowInsuredBypass,
    itemTypes: ['consultation'],
  });
}

export function getLabBillingStatus(
  patientId: string,
  labTest: Pick<LabTest, 'id' | 'patientId' | 'testName' | 'price'>,
  invoices: Invoice[],
  options?: {
    billingModel?: BillingModel;
    allowInsuredBypass?: boolean;
  }
): ServiceBillingStatus {
  const model = options?.billingModel ?? 'one_invoice';
  if (model !== 'per_service') {
    return { state: 'ready', canProceed: true, amountDue: 0 };
  }

  if ((Number(labTest.price) || 0) <= 0) {
    return { state: 'ready', canProceed: true, amountDue: 0 };
  }

  const eligibleInvoices = invoices
    .filter(inv => inv.patientId === patientId && inv.status !== 'voided')
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const matchedInvoice = eligibleInvoices.find(inv =>
    inv.items.some(item =>
      item.type === 'lab' && (
        item.id.includes(labTest.id) ||
        item.description.toLowerCase().includes(labTest.testName.trim().toLowerCase())
      )
    )
  ) || eligibleInvoices.find(inv => inv.billingStage === 'lab');

  if (!matchedInvoice) {
    return { state: 'not_billed', canProceed: false, amountDue: Number(labTest.price) || 0 };
  }

  return checkInvoiceClearance(matchedInvoice, {
    allowInsuredBypass: options?.allowInsuredBypass,
    itemTypes: ['lab'],
  });
}

export function getBillingStageLabel(stage?: BillingStage): string {
  switch (stage) {
    case 'consultation':
      return 'Consultation';
    case 'lab':
      return 'Lab Tests';
    case 'pharmacy':
      return 'Pharmacy';
    case 'procedure':
      return 'Procedure';
    case 'consolidated':
      return 'One Invoice';
    default:
      return '';
  }
}

export function getBillingStageBadgeClasses(stage?: BillingStage): string {
  switch (stage) {
    case 'consultation':
      return 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-200 dark:border-sky-800';
    case 'lab':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-200 dark:border-indigo-800';
    case 'pharmacy':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-800';
    case 'procedure':
      return 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/40 dark:text-purple-200 dark:border-purple-800';
    case 'consolidated':
      return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-700/60 dark:text-slate-200 dark:border-slate-600';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-700/60 dark:text-slate-200 dark:border-slate-600';
  }
}
