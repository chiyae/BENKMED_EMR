import { describe, expect, it } from 'vitest';
import type { InventoryItem } from '../../types';
import { findFamilyPlanningInventoryItem } from '../fpInventory';

function inventoryItem(overrides: Partial<InventoryItem>): InventoryItem {
  return {
    id: 'item-1',
    name: 'Stock item',
    code: 'STOCK-1',
    category: 'Contraceptive',
    unit: 'vial',
    bulkStock: 0,
    dispensaryStock: 0,
    minThreshold: 0,
    unitPrice: 0,
    costPrice: 0,
    ...overrides,
  };
}

describe('findFamilyPlanningInventoryItem', () => {
  it('resolves a selected inventory product by its exact name', () => {
    const stockItem = inventoryItem({
      id: 'depo-stock-id',
      name: 'Medroxyprogesterone Acetate Injection 150mg/mL',
      dosageForm: 'Injection',
      route: 'IM',
    });

    expect(findFamilyPlanningInventoryItem(stockItem.name, [stockItem])).toBe(stockItem);
  });

  it('matches catalogue Depo-Provera to the stocked IM generic by stock ID', () => {
    const stockItem = inventoryItem({
      id: 'medroxy-stock-id',
      name: 'Medroxyprogesterone Acetate 150mg/mL',
      genericName: 'Medroxyprogesterone Acetate',
      dosageForm: 'Injection',
      route: 'Intramuscular',
      strengthValue: 150,
      strengthUnit: 'mg',
      dispensaryStock: 8,
    });

    expect(
      findFamilyPlanningInventoryItem(
        'Depo-Provera (DMPA-IM 150mg / Intramuscular)',
        [stockItem]
      )?.id
    ).toBe('medroxy-stock-id');
  });

  it('does not substitute subcutaneous Sayana stock for Depo-Provera', () => {
    const sayana = inventoryItem({
      id: 'sayana-stock-id',
      name: 'Sayana Press DMPA-SC 104mg',
      genericName: 'Medroxyprogesterone Acetate',
      dosageForm: 'Injection',
      route: 'Subcutaneous',
      strengthValue: 104,
      strengthUnit: 'mg',
    });

    expect(
      findFamilyPlanningInventoryItem(
        'Depo-Provera (DMPA-IM 150mg / Intramuscular)',
        [sayana]
      )
    ).toBeUndefined();
  });
});
