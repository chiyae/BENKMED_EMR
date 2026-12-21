import { describe, expect, it } from 'vitest';
import { getArtAccessFee } from '../artBilling';

describe('getArtAccessFee', () => {
  it('uses the configured ART access fee instead of the general consultation fee', () => {
    expect(getArtAccessFee({ defaultArtAccessFee: 1800, defaultConsultationFee: 1500 })).toBe(1800);
  });

  it('falls back to the existing consultation fee for legacy clinic settings', () => {
    expect(getArtAccessFee({ defaultConsultationFee: 1500 })).toBe(1500);
  });

  it('does not charge an access fee for exempt visits', () => {
    expect(getArtAccessFee({ defaultArtAccessFee: 1800 }, 'exempted')).toBe(0);
  });
});
