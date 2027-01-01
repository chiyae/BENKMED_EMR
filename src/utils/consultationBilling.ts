import type { InsuranceProvider, InsuranceVerification, Invoice, InvoiceItem } from '../types';
import { allocateInsuranceCoverage } from './insuranceCoverage';

interface ConsultationInvoiceInput {
  id: string;
  patientId: string;
  patientName: string;
  createdAt: string;
  consultationItem: InvoiceItem;
  prescriptionItems: InvoiceItem[];
  procedureItems?: InvoiceItem[];
  insuranceProviderId?: string;
  insuranceProviderName?: string;
  insurancePolicyNumber?: string;
  insuranceProvider: InsuranceProvider | null;
  insuranceVerification?: InsuranceVerification;
  remainingCoverAmount?: number;
  encounterId?: string;
}

export function createConsultationInvoice({
  id,
  patientId,
  patientName,
  createdAt,
  consultationItem,
  prescriptionItems,
  procedureItems = [],
  insuranceProviderId,
  insuranceProviderName,
  insurancePolicyNumber,
  insuranceProvider,
  insuranceVerification,
  remainingCoverAmount,
  encounterId
}: ConsultationInvoiceInput): Invoice {
  const allocation = allocateInsuranceCoverage(
    [consultationItem, ...procedureItems, ...prescriptionItems],
    insuranceProvider,
    insuranceVerification,
    remainingCoverAmount
  );
  const items = allocation.items;
  const totalAmount = items.reduce((total, item) => total + item.price * item.qty, 0);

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
    encounterId,
    insuranceProviderId,
    insuranceProviderName,
    insurancePolicyNumber,
    insuranceClaimAmount: allocation.insuranceClaimAmount,
    patientCopayAmount: allocation.patientCopayAmount,
    claimStatus: allocation.insuranceClaimAmount > 0 ? 'pending' : 'not_applicable'
  };
}
