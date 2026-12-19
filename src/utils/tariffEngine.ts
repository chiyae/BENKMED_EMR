import { InsuranceProvider, Patient, InvoiceItem } from '../types';

export const DEFAULT_INSURANCE_PROVIDERS: InsuranceProvider[] = [];

/**
 * Resolves the effective unit price for an item based on the active insurance provider tariff rules
 */
export function resolveItemTariffPrice(
  basePrice: number,
  itemCodeOrKey?: string,
  provider?: InsuranceProvider | null,
  itemCustomTariffs?: Record<string, number>
): { price: number; adjustmentNote: string; isTariffApplied: boolean } {
  if (!provider || provider.status !== 'active' || provider.id === 'cash' || provider.id === 'INS-CASH' || provider.type === 'cash') {
    return { price: basePrice, adjustmentNote: 'Cash Base Rate', isTariffApplied: false };
  }

  // 1. Check item-specific tariff map on the item itself
  if (itemCustomTariffs && itemCustomTariffs[provider.id] !== undefined) {
    const customRate = itemCustomTariffs[provider.id];
    return {
      price: customRate,
      adjustmentNote: `${provider.code} Custom Tariff`,
      isTariffApplied: true
    };
  }

  // 2. Check provider's customTariff dictionary using itemCodeOrKey
  if (itemCodeOrKey && provider.customTariffs && provider.customTariffs[itemCodeOrKey] !== undefined) {
    const customRate = provider.customTariffs[itemCodeOrKey];
    return {
      price: customRate,
      adjustmentNote: `${provider.code} Agreed Tariff`,
      isTariffApplied: true
    };
  }

  // 3. Fallback to percentage markup/discount from provider profile
  if (provider.defaultMarkupPercent !== 0) {
    if (basePrice <= 0) {
      return {
        price: 0,
        adjustmentNote: `${provider.code} (Bundled / No Charge)`,
        isTariffApplied: false
      };
    }
    const markupMultiplier = 1 + (provider.defaultMarkupPercent / 100);
    const calculated = Math.round(basePrice * markupMultiplier);
    const sign = provider.defaultMarkupPercent > 0 ? '+' : '';
    return {
      price: Math.max(1, calculated),
      adjustmentNote: `${provider.code} (${sign}${provider.defaultMarkupPercent}%)`,
      isTariffApplied: true
    };
  }

  return { price: basePrice, adjustmentNote: `${provider.code} Standard Rate`, isTariffApplied: false };
}

/**
 * Calculates financial split for an invoice or cart: Insurer Claim Amount vs Patient Copay Amount
 */
export function calculateCopayAndClaim(
  totalAmount: number,
  provider?: InsuranceProvider | null
): { claimAmount: number; copayAmount: number; copayPercent: number; isCovered: boolean } {
  if (!provider || provider.id === 'cash' || provider.type === 'cash') {
    return {
      claimAmount: 0,
      copayAmount: totalAmount,
      copayPercent: 100,
      isCovered: false
    };
  }

  const copayPct = Math.min(100, Math.max(0, provider.copayPercent ?? 0));
  const copayAmount = Math.round(totalAmount * (copayPct / 100));
  const claimAmount = Math.max(0, totalAmount - copayAmount);

  return {
    claimAmount,
    copayAmount,
    copayPercent: copayPct,
    isCovered: true
  };
}

/**
 * Formats a provider name with its badge attributes
 */
export function getProviderBadgeStyle(providerType?: string): { bg: string; text: string; border: string; label: string } {
  switch (providerType) {
    case 'microfinance_scheme':
      return {
        bg: 'bg-teal-50 dark:bg-teal-950/60',
        text: 'text-teal-700 dark:text-teal-300',
        border: 'border-teal-200 dark:border-teal-800',
        label: 'Microfinance Scheme'
      };
    case 'corporate':
      return {
        bg: 'bg-purple-50 dark:bg-purple-950/60',
        text: 'text-purple-700 dark:text-purple-300',
        border: 'border-purple-200 dark:border-purple-800',
        label: 'Corporate Insurance'
      };
    case 'private_insurance':
      return {
        bg: 'bg-blue-50 dark:bg-blue-950/60',
        text: 'text-blue-700 dark:text-blue-300',
        border: 'border-blue-200 dark:border-blue-800',
        label: 'Private Medical Aid'
      };
    case 'community':
      return {
        bg: 'bg-emerald-50 dark:bg-emerald-950/60',
        text: 'text-emerald-700 dark:text-emerald-300',
        border: 'border-emerald-200 dark:border-emerald-800',
        label: 'Community Scheme'
      };
    default:
      return {
        bg: 'bg-slate-100 dark:bg-slate-800',
        text: 'text-slate-700 dark:text-slate-300',
        border: 'border-slate-200 dark:border-slate-700',
        label: 'Cash / Self-Pay'
      };
  }
}
