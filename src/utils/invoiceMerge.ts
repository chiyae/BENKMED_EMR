import type { Invoice, InvoiceItem } from '../types';

interface MergeEncounterInvoiceOptions {
  billingReady: boolean;
  billingStation?: Invoice['billingStation'];
}

export function mergeEncounterInvoice(
  existing: Invoice | undefined,
  incoming: Invoice,
  options: MergeEncounterInvoiceOptions
): Invoice {
  if (!existing) {
    return {
      ...incoming,
      billingReady: options.billingReady,
      billingStation: options.billingStation ?? incoming.billingStation
    };
  }

  const itemIds = new Set(existing.items.map(item => item.id));
  const items: InvoiceItem[] = [
    ...existing.items,
    ...incoming.items.filter(item => !itemIds.has(item.id))
  ];
  const subtotal = items.reduce((total, item) => total + item.price * item.qty, 0);
  const discountAmount = existing.discountAmount ?? 0;
  const totalAmount = Math.max(0, subtotal - discountAmount);
  const paidAmount = existing.paidAmount;
  const status: Invoice['status'] = existing.status === 'deferred'
    ? 'deferred'
    : paidAmount >= totalAmount
      ? 'paid'
      : paidAmount > 0
        ? 'partial'
        : 'unpaid';

  return {
    ...existing,
    ...incoming,
    id: existing.id,
    createdAt: existing.createdAt,
    items,
    totalAmount,
    paidAmount,
    discountAmount,
    status,
    paidAt: status === 'paid' ? existing.paidAt : undefined,
    paymentHistory: existing.paymentHistory,
    billingReady: options.billingReady,
    billingStation: options.billingStation ?? existing.billingStation ?? incoming.billingStation
  };
}
