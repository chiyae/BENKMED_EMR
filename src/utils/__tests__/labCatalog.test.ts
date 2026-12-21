import { describe, expect, it } from 'vitest';
import { mergeLabCatalog, resolveLabTestParameters } from '../labCatalog';

describe('labCatalog', () => {
  it('keeps default tests available when no custom catalog is configured', () => {
    expect(mergeLabCatalog()).toHaveLength(7);
  });

  it('lets a custom entry override a default test without duplicating it', () => {
    const catalog = mergeLabCatalog([
      {
        name: 'Complete Blood Count (CBC)',
        price: 1800,
        parameters: [{ name: 'Hemoglobin', range: 'Clinic range', unit: 'g/dL' }],
      },
    ]);

    expect(catalog.filter((test) => test.name === 'Complete Blood Count (CBC)')).toHaveLength(1);
    expect(catalog[0].price).toBe(1800);
    expect(catalog[0].parameters[0].name).toBe('Hemoglobin');
  });

  it('resolves saved result templates and provides a fallback for new tests', () => {
    expect(
      resolveLabTestParameters('Custom Panel', [
        {
          name: 'Custom Panel',
          price: 200,
          parameters: [{ name: 'Panel result', range: 'Expected', unit: 'unit' }],
        },
      ])
    ).toEqual([{ name: 'Panel result', value: '', range: 'Expected', unit: 'unit' }]);

    expect(resolveLabTestParameters('Uncatalogued Test')).toEqual([
      { name: 'Specimen Evaluation', value: '', range: 'Normal', unit: '' },
    ]);
  });
});
