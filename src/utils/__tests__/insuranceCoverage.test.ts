import { describe, expect, it } from 'vitest';
import type { Encounter, InsuranceProvider, InvoiceItem } from '../../types';
import { allocateInsuranceCoverage, getRemainingEncounterCover } from '../insuranceCoverage';

const provider: InsuranceProvider = {
  id: 'INS-1',
  name: 'Example Cover',
  code: 'EX',
  type: 'private_insurance',
  defaultMarkupPercent: 0,
  copayPercent: 20,
  status: 'active'
};

function makeItem(overrides: Partial<InvoiceItem> = {}): InvoiceItem {
  return {
    id: 'ITEM-1',
    description: 'Consultation',
    type: 'consultation',
    price: 100,
    qty: 1,
    ...overrides
  };
}

describe('allocateInsuranceCoverage', () => {
  it('requires a recorded active verification before allocating insurer claims', () => {
    const allocation = allocateInsuranceCoverage([makeItem()], provider);

    expect(allocation).toMatchObject({
      insuranceClaimAmount: 0,
      patientCopayAmount: 100
    });
  });

  it('caps the insurer share at the verified remaining cover and assigns the excess to the patient', () => {
    const allocation = allocateInsuranceCoverage(
      [makeItem()],
      provider,
      {
        status: 'active',
        checkedAt: '2026-12-29T08:00:00Z',
        checkedBy: 'Reception',
        remainingCoverAmount: 50
      }
    );

    expect(allocation).toMatchObject({
      insuranceClaimAmount: 50,
      patientCopayAmount: 50
    });
    expect(allocation.items[0]).toMatchObject({
      insuranceCoveredAmount: 50,
      patientCopayAmount: 50
    });
  });

  it('bills excluded medicines fully to the patient and applies provider copay to covered items', () => {
    const allocation = allocateInsuranceCoverage(
      [
        makeItem({ id: 'MED', type: 'pharmacy', price: 50, insuranceCoverageStatus: 'excluded' }),
        makeItem({ id: 'CONSULT', type: 'consultation', price: 100 })
      ],
      provider,
      {
        status: 'active',
        checkedAt: '2026-12-29T08:00:00Z',
        checkedBy: 'Reception',
        remainingCoverAmount: 100
      }
    );

    expect(allocation.insuranceClaimAmount).toBe(80);
    expect(allocation.patientCopayAmount).toBe(70);
    expect(allocation.items[0]).toMatchObject({
      insuranceCoveredAmount: 0,
      patientCopayAmount: 50
    });
    expect(allocation.items[1]).toMatchObject({
      insuranceCoveredAmount: 80,
      patientCopayAmount: 20
    });
  });

  it.each(['inactive', 'unverified'] as const)(
    'assigns the full charge to the patient when cover is %s',
    status => {
      const allocation = allocateInsuranceCoverage(
        [makeItem()],
        provider,
        { status, checkedAt: '2026-12-29T08:00:00Z', checkedBy: 'Reception' }
      );

      expect(allocation).toMatchObject({
        insuranceClaimAmount: 0,
        patientCopayAmount: 100
      });
    }
  );
});

describe('getRemainingEncounterCover', () => {
  it('subtracts non-voided claims from the encounter check-in balance', () => {
    const encounter: Encounter = {
      id: 'ENC-1',
      patientId: 'P-1',
      type: 'OPD',
      status: 'in_progress',
      checkInTime: '2026-12-29T08:00:00Z',
      insuranceVerification: {
        status: 'active',
        checkedAt: '2026-12-29T08:00:00Z',
        checkedBy: 'Reception',
        remainingCoverAmount: 150
      }
    };

    expect(
      getRemainingEncounterCover(encounter, [
        {
          id: 'INV-1',
          patientId: 'P-1',
          patientName: 'Patient',
          items: [],
          totalAmount: 100,
          paidAmount: 0,
          status: 'unpaid',
          createdAt: '2026-12-29T08:01:00Z',
          encounterId: 'ENC-1',
          insuranceClaimAmount: 80
        }
      ])
    ).toBe(70);
  });
});
