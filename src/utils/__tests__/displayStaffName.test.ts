import { describe, expect, it } from 'vitest';
import { displayStaffName } from '../displayStaffName';

describe('displayStaffName', () => {
  it('keeps a configured staff name', () => {
    expect(displayStaffName('  Alex Banda  ')).toBe('Alex Banda');
  });

  it('does not display blank or built-in sample names as real staff', () => {
    expect(displayStaffName('')).toBe('Not recorded');
    expect(displayStaffName('Dr. Joseph')).toBe('Not recorded');
    expect(displayStaffName('Chief Pharmacist Chisomo')).toBe('Not recorded');
    expect(displayStaffName('Procurement Officer')).toBe('Not recorded');
  });
});
