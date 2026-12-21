import { describe, expect, it } from 'vitest';
import {
  canUserAccessModule,
  getDefaultModulesForRole,
  getUserAllowedModules,
  sanitizeAllowedModules,
} from '../accessControl';

describe('accessControl', () => {
  it('uses the established doctor module defaults', () => {
    expect(getDefaultModulesForRole('doctor')).toEqual(['doctor', 'nurse', 'lab_tech']);
    expect(getUserAllowedModules({ role: 'doctor' })).toEqual(['doctor', 'nurse', 'lab_tech']);
  });

  it('uses explicit module assignments and rejects admin elevation', () => {
    expect(getUserAllowedModules({ role: 'nurse', allowedModules: ['billing'] })).toEqual(['billing']);
    expect(sanitizeAllowedModules(['billing', 'admin', 'unknown'])).toEqual(['billing']);
    expect(canUserAccessModule({ role: 'nurse', allowedModules: ['billing'] }, 'billing')).toBe(true);
    expect(canUserAccessModule({ role: 'nurse', allowedModules: ['billing'] }, 'nurse')).toBe(false);
  });
});
