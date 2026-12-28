import type { InsuranceProvider, Invoice, InvoiceItem } from '../types';
import { calculateCopayAndClaim } from './tariffEngine';

interface ConsultationInvoiceInput {
  id: string;
  patientId: string;
  patientName: string;
  createdAt: string;
  consultationItem: InvoiceItem;
  prescriptionItems: InvoiceItem[];
  insuranceProviderId?: string;
  insuranceProviderName?: string;
  insurancePolicyNumber?: string;
  insuranceProvider: InsuranceProvider | null;
}

export function createConsultationInvoice({
  id,
  patientId,
  patientName,
  createdAt,
  consultationItem,
  prescriptionItems,
  insuranceProviderId,
  insuranceProviderName,
  insurancePolicyNumber,
  insuranceProvider
}: ConsultationInvoiceInput): Invoice {
  const items = [consultationItem, ...prescriptionItems];
  const totalAmount = items.reduce((total, item) => total + item.price * item.qty, 0);
  const split = calculateCopayAndClaim(totalAmount, insuranceProvider);

  return {
    id,
    patientId,
    patientName,
    department: 'opd',
    items,
    totalAmount,
    paidAmount: 0,
    status: totalAmount > 0 ? 'unpaid' : 'paid',
    createdAt,
    insuranceProviderId,
    insuranceProviderName,
    insurancePolicyNumber,
    insuranceClaimAmount: split.claimAmount,
    patientCopayAmount: split.copayAmount,
    claimStatus: split.isCovered ? 'pending' : 'not_applicable'
  };
}
