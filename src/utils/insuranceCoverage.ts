import type {
  Encounter,
  InsuranceProvider,
  InsuranceVerification,
  Invoice,
  InvoiceItem
} from '../types';

const roundMoney = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100;

export interface InsuranceAllocation {
  items: InvoiceItem[];
  insuranceClaimAmount: number;
  patientCopayAmount: number;
}

export function allocateInsuranceCoverage(
  items: InvoiceItem[],
  provider?: InsuranceProvider | null,
  verification?: InsuranceVerification,
  availableCoverAmount?: number
): InsuranceAllocation {
  const copayPercent = Math.min(100, Math.max(0, provider?.copayPercent ?? 100));
  const canClaim = Boolean(
    provider &&
    provider.status === 'active' &&
    provider.type !== 'cash' &&
    provider.id !== 'INS-CASH' &&
    verification?.status === 'active'
  );
  let remainingCover = canClaim
    ? Math.max(
        0,
        availableCoverAmount ??
          (verification ? verification.remainingCoverAmount ?? 0 : Number.POSITIVE_INFINITY)
      )
    : 0;

  let insuranceClaimAmount = 0;
  let patientCopayAmount = 0;
  const allocatedItems = items.map(item => {
    const lineTotal = roundMoney(Math.max(0, item.price * item.qty));
    const isExcluded = item.insuranceCoverageStatus === 'excluded';
    const eligibleAmount = canClaim && !isExcluded
      ? roundMoney(lineTotal * (1 - copayPercent / 100))
      : 0;
    const coveredAmount = roundMoney(Math.min(eligibleAmount, remainingCover));
    const patientAmount = roundMoney(lineTotal - coveredAmount);
    remainingCover = Math.max(0, remainingCover - coveredAmount);
    insuranceClaimAmount = roundMoney(insuranceClaimAmount + coveredAmount);
    patientCopayAmount = roundMoney(patientCopayAmount + patientAmount);

    return {
      ...item,
      insuranceCoveredAmount: item.qty > 0 ? roundMoney(coveredAmount / item.qty) : 0,
      patientCopayAmount: item.qty > 0 ? roundMoney(patientAmount / item.qty) : 0
    };
  });

  return { items: allocatedItems, insuranceClaimAmount, patientCopayAmount };
}

export function getRemainingEncounterCover(
  encounter: Encounter | undefined,
  invoices: Invoice[],
  excludingInvoiceId?: string
): number | undefined {
  const verification = encounter?.insuranceVerification;
  if (!encounter || verification?.status !== 'active') return 0;

  const alreadyClaimed = invoices
    .filter(invoice =>
      invoice.encounterId === encounter.id &&
      invoice.id !== excludingInvoiceId &&
      invoice.status !== 'voided'
    )
    .reduce((total, invoice) => total + (invoice.insuranceClaimAmount ?? 0), 0);

  return Math.max(0, (verification.remainingCoverAmount ?? 0) - alreadyClaimed);
}
