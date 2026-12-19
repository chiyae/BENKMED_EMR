import { describe, expect, it } from 'vitest';
import { calculateCopayAndClaim, resolveItemTariffPrice } from '../tariffEngine';
import type { InsuranceProvider } from '../../types';

const mockProvider: InsuranceProvider = {
  id: 'INS-MASM',
  name: 'MASM Medical Aid',
  code: 'MASM',
  type: 'private_insurance',
  defaultMarkupPercent: 15,
  copayPercent: 20,
  status: 'active',
  customTariffs: {
    'LAB-CBC': 8500,
  },
};

describe('tariffEngine', () => {
  it('returns cash base rate when provider is null or cash', () => {
    expect(resolveItemTariffPrice(5000, 'CONSULT', null)).toEqual({
      price: 5000,
      adjustmentNote: 'Cash Base Rate',
      isTariffApplied: false,
    });
  });

  it('applies item-specific tariff override before provider dictionary or markup', () => {
    const res = resolveItemTariffPrice(5000, 'LAB-CBC', mockProvider, { 'INS-MASM': 9200 });
    expect(res.price).toBe(9200);
    expect(res.isTariffApplied).toBe(true);
  });

  it('applies provider customTariffs dictionary when item code matches', () => {
    const res = resolveItemTariffPrice(5000, 'LAB-CBC', mockProvider);
    expect(res.price).toBe(8500);
    expect(res.isTariffApplied).toBe(true);
  });

  it('applies percentage markup when no custom tariff exists', () => {
    const res = resolveItemTariffPrice(10000, 'CONSULT-GEN', mockProvider);
    expect(res.price).toBe(11500);
    expect(res.adjustmentNote).toBe('MASM (+15%)');
    expect(res.isTariffApplied).toBe(true);
  });

  it('splits copay and insurer claim amount accurately', () => {
    expect(calculateCopayAndClaim(10000, mockProvider)).toEqual({
      claimAmount: 8000,
      copayAmount: 2000,
      copayPercent: 20,
      isCovered: true,
    });
  });

  it('assigns 100% to patient copay for cash', () => {
    expect(calculateCopayAndClaim(10000, null)).toEqual({
      claimAmount: 0,
      copayAmount: 10000,
      copayPercent: 100,
      isCovered: false,
    });
  });
});
