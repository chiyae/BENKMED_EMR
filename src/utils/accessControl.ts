import type { StaffUser, UserRole } from '../types';

export interface ModuleDefinition {
  role: UserRole;
  label: string;
  shortLabel: string;
  description: string;
}

export const MODULE_DEFINITIONS: ModuleDefinition[] = [
  {
    role: 'nurse',
    label: 'Reception & Triage',
    shortLabel: 'Reception',
    description: 'Patient registration, queue routing & vitals',
  },
  {
    role: 'doctor',
    label: 'Consultation',
    shortLabel: 'Consultation',
    description: 'Diagnoses, lab orders & prescriptions',
  },
  {
    role: 'lab_tech',
    label: 'Laboratory',
    shortLabel: 'Labs',
    description: 'Run tests, log results & manage test catalog',
  },
  {
    role: 'billing',
    label: 'Billing & Cashier',
    shortLabel: 'Billing',
    description: 'Invoices, payments, shifts & insurance claims',
  },
  {
    role: 'pharmacist',
    label: 'Dispensary',
    shortLabel: 'Dispensary',
    description: 'Dispense prescriptions & stock tracking',
  },
  {
    role: 'stock_manager',
    label: 'Stock Management',
    shortLabel: 'Stock',
    description: 'Bulk inventory, transfers, procurement & stocktakes',
  },
  {
    role: 'admin',
    label: 'Clinic Admin',
    shortLabel: 'Admin',
    description: 'Settings, staff & payroll, users & reports',
  },
];

export const ALL_MODULE_KEYS: UserRole[] = MODULE_DEFINITIONS.map((m) => m.role);

const VALID_MODULE_SET = new Set<string>(ALL_MODULE_KEYS);

export function getDefaultModulesForRole(role: UserRole): UserRole[] {
  if (role === 'admin') return [...ALL_MODULE_KEYS];
  if (role === 'doctor') return ['doctor', 'nurse', 'lab_tech'];
  return VALID_MODULE_SET.has(role) ? [role] : ['nurse'];
}

export function sanitizeAllowedModules(raw: unknown): UserRole[] | null {
  if (!Array.isArray(raw)) return null;
  const seen = new Set<UserRole>();
  for (const item of raw) {
    if (typeof item === 'string' && item !== 'admin' && VALID_MODULE_SET.has(item)) {
      seen.add(item as UserRole);
    }
  }
  return seen.size > 0 ? Array.from(seen) : null;
}

export function getUserAllowedModules(
  user?: Pick<StaffUser, 'role' | 'allowedModules'> | null
): UserRole[] {
  if (!user) return [...ALL_MODULE_KEYS];
  if (user.role === 'admin') return [...ALL_MODULE_KEYS];
  const explicit = sanitizeAllowedModules(user.allowedModules);
  if (explicit && explicit.length > 0) {
    return explicit;
  }
  return getDefaultModulesForRole(user.role);
}

export function canUserAccessModule(
  user: Pick<StaffUser, 'role' | 'allowedModules'> | null | undefined,
  targetModule: UserRole
): boolean {
  if (!user) return true;
  if (user.role === 'admin') return true;
  return getUserAllowedModules(user).includes(targetModule);
}

export function hasCustomModules(
  user?: Pick<StaffUser, 'role' | 'allowedModules'> | null
): boolean {
  if (!user || user.role === 'admin') return false;
  const explicit = sanitizeAllowedModules(user.allowedModules);
  if (!explicit || explicit.length === 0) return false;
  const defaults = new Set(getDefaultModulesForRole(user.role));
  if (explicit.length !== defaults.size) return true;
  return explicit.some((m) => !defaults.has(m));
}

export function getModuleLabel(role: UserRole): string {
  return MODULE_DEFINITIONS.find((m) => m.role === role)?.shortLabel || role;
}
