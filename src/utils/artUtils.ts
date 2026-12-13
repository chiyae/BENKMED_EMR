// ART Utility Functions and Standard Regimen Codes
import { ArtAdherenceStatus } from '../types';

export interface ArtRegimenOption {
  code: string;
  name: string;
  category: 'Adult' | 'Paediatric' | 'Prevention';
  line: '1st Line' | '2nd Line' | '3rd Line' | 'PrEP' | 'PEP' | 'Paediatric';
  description: string;
  defaultTabletsPerBottle?: number;
}

export const ART_REGIMENS: ArtRegimenOption[] = [
  // --- Adult Regimens (A) ---
  {
    code: '15A',
    name: '15A: TLD (Tenofovir 300mg + Lamivudine 300mg + Dolutegravir 50mg)',
    category: 'Adult',
    line: '1st Line',
    description: 'Preferred 1st Line Adult fixed-dose combination',
    defaultTabletsPerBottle: 30
  },
  {
    code: '5A',
    name: '5A: TEE (Tenofovir 300mg + Lamivudine/Emtricitabine + Efavirenz 600mg)',
    category: 'Adult',
    line: '1st Line',
    description: 'Alternative 1st Line Adult regimen',
    defaultTabletsPerBottle: 30
  },
  {
    code: '4A',
    name: '4A: AZT + 3TC + NVP (Zidovudine 300mg + Lamivudine 150mg + Nevirapine 200mg)',
    category: 'Adult',
    line: '1st Line',
    description: 'Adult AZT-based 1st Line',
    defaultTabletsPerBottle: 60
  },
  {
    code: '7A',
    name: '7A: TDF + 3TC + NVP (Tenofovir 300mg + Lamivudine 300mg + Nevirapine 200mg)',
    category: 'Adult',
    line: '1st Line',
    description: 'Adult TDF/NVP 1st Line',
    defaultTabletsPerBottle: 30
  },
  {
    code: '8A',
    name: '8A: AZT + 3TC + EFV (Zidovudine 300mg + Lamivudine 150mg + Efavirenz 600mg)',
    category: 'Adult',
    line: '1st Line',
    description: 'Adult AZT/EFV 1st Line',
    defaultTabletsPerBottle: 60
  },
  {
    code: '9A',
    name: '9A: ABC + 3TC + EFV (Abacavir 600mg + Lamivudine 300mg + Efavirenz 600mg)',
    category: 'Adult',
    line: '1st Line',
    description: 'Adult ABC-based 1st Line (Renal spare)',
    defaultTabletsPerBottle: 30
  },
  {
    code: '10A',
    name: '10A: D4T + 3TC + NVP (Stavudine 30mg + Lamivudine 150mg + Nevirapine 200mg)',
    category: 'Adult',
    line: '1st Line',
    description: 'Legacy Stavudine regimen',
    defaultTabletsPerBottle: 60
  },
  {
    code: '11A',
    name: '11A: TDF + 3TC + LPV/r (Tenofovir 300mg + Lamivudine 300mg + Lopinavir/r 200/50mg)',
    category: 'Adult',
    line: '2nd Line',
    description: 'Adult 2nd Line PI-boosted regimen',
    defaultTabletsPerBottle: 60
  },
  {
    code: '12A',
    name: '12A: AZT + 3TC + LPV/r (Zidovudine 300mg + Lamivudine 150mg + Lopinavir/r 200/50mg)',
    category: 'Adult',
    line: '2nd Line',
    description: 'Adult 2nd Line AZT/LPV/r',
    defaultTabletsPerBottle: 60
  },
  {
    code: '13A',
    name: '13A: TDF + 3TC + ATV/r (Tenofovir 300mg + Lamivudine 300mg + Atazanavir/r 300/100mg)',
    category: 'Adult',
    line: '2nd Line',
    description: 'Adult 2nd Line Atazanavir/Ritonavir based',
    defaultTabletsPerBottle: 30
  },
  {
    code: '14A',
    name: '14A: AZT + 3TC + ATV/r (Zidovudine 300mg + Lamivudine 150mg + Atazanavir/r 300/100mg)',
    category: 'Adult',
    line: '2nd Line',
    description: 'Adult 2nd Line AZT/ATV/r',
    defaultTabletsPerBottle: 60
  },
  {
    code: '17A',
    name: '17A: TDF + 3TC + DRV/r (Tenofovir 300mg + Lamivudine 300mg + Darunavir/r 800/100mg)',
    category: 'Adult',
    line: '3rd Line',
    description: 'Adult 3rd Line Darunavir-boosted specialist regimen',
    defaultTabletsPerBottle: 30
  },

  // --- Paediatric Regimens (P) ---
  {
    code: '14P',
    name: '14P: ABC + 3TC (120/60mg) + DTG 10mg Dispersible',
    category: 'Paediatric',
    line: 'Paediatric',
    description: 'Preferred Paediatric 1st Line dispersible',
    defaultTabletsPerBottle: 60
  },
  {
    code: '15P',
    name: '15P: TDF + 3TC (300/300mg) + DTG 50mg (Adolescent)',
    category: 'Paediatric',
    line: 'Paediatric',
    description: 'Paediatric / Adolescent Transition fixed-dose',
    defaultTabletsPerBottle: 30
  },
  {
    code: '4P',
    name: '4P: AZT + 3TC + NVP Paediatric (60/30/50mg)',
    category: 'Paediatric',
    line: 'Paediatric',
    description: 'Paediatric AZT-based baseline formulation',
    defaultTabletsPerBottle: 60
  },
  {
    code: '9P',
    name: '9P: ABC + 3TC (120/60mg) + LPV/r Pellets (40/10mg)',
    category: 'Paediatric',
    line: 'Paediatric',
    description: 'Paediatric Abacavir + Lopinavir pellets/oral solution',
    defaultTabletsPerBottle: 60
  },
  {
    code: '11P',
    name: '11P: ABC + 3TC (120/60mg) + EFV 200mg',
    category: 'Paediatric',
    line: 'Paediatric',
    description: 'Paediatric Abacavir + Efavirenz (>3 yrs)',
    defaultTabletsPerBottle: 60
  },
  {
    code: '12P',
    name: '12P: AZT + 3TC (60/30mg) + LPV/r (40/10mg)',
    category: 'Paediatric',
    line: 'Paediatric',
    description: 'Paediatric 2nd Line AZT-based',
    defaultTabletsPerBottle: 60
  },
  {
    code: '17P',
    name: '17P: LPV/r + 3TC + RAL (Raltegravir 100mg Paediatric)',
    category: 'Paediatric',
    line: 'Paediatric',
    description: 'Paediatric 3rd Line Specialist regimen',
    defaultTabletsPerBottle: 60
  },

  // --- Prevention (PrEP & PEP) ---
  {
    code: 'PrEP',
    name: 'PrEP: Tenofovir / Emtricitabine (TDF 300mg / FTC 200mg)',
    category: 'Prevention',
    line: 'PrEP',
    description: 'Pre-Exposure Prophylaxis for HIV-negative clients',
    defaultTabletsPerBottle: 30
  },
  {
    code: 'PEP',
    name: 'PEP: TLD 28-day Post-Exposure Prophylaxis Course',
    category: 'Prevention',
    line: 'PEP',
    description: '28-day emergency post-exposure regimen',
    defaultTabletsPerBottle: 30
  }
];

/**
 * Calculates next appointment date strictly according to the formula:
 * Total Tablets = Remaining Pills + Number of Tablets Supplied
 * Next Appointment = Visit Date + (Total Tablets - 3) days
 */
export function calculateNextAppointment(
  visitDateStr: string,
  remainingPills: number,
  tabletsSupplied: number
): {
  nextAppointmentDate: string;
  totalTablets: number;
  daysToAdd: number;
  formulaDescription: string;
} {
  const rem = Math.max(0, Math.round(remainingPills || 0));
  const sup = Math.max(0, Math.round(tabletsSupplied || 0));
  const totalTablets = rem + sup;

  // Formula: total tablets minus 3 days buffer
  const daysToAdd = Math.max(1, totalTablets - 3);

  const baseDate = visitDateStr ? new Date(visitDateStr) : new Date();
  if (isNaN(baseDate.getTime())) {
    const today = new Date();
    today.setDate(today.getDate() + daysToAdd);
    return {
      nextAppointmentDate: today.toISOString().split('T')[0],
      totalTablets,
      daysToAdd,
      formulaDescription: `Total: ${totalTablets} tabs (${rem} remaining + ${sup} supplied) - 3 days buffer = ${daysToAdd} days`
    };
  }

  const targetDate = new Date(baseDate.getTime());
  targetDate.setDate(targetDate.getDate() + daysToAdd);
  const nextAppointmentDate = targetDate.toISOString().split('T')[0];

  return {
    nextAppointmentDate,
    totalTablets,
    daysToAdd,
    formulaDescription: `Total: ${totalTablets} tabs (${rem} rem + ${sup} supplied) - 3 days buffer = ${daysToAdd} days`
  };
}

/**
 * Evaluates appointment urgency/status relative to today
 */
export function getAppointmentUrgency(nextAppointmentDate: string): {
  status: 'missed' | 'today' | 'due_soon' | 'scheduled';
  label: string;
  badgeClass: string;
  daysDiff: number;
  isMissed: boolean;
} {
  if (!nextAppointmentDate) {
    return {
      status: 'scheduled',
      label: 'Scheduled',
      badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
      daysDiff: 0,
      isMissed: false
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const target = new Date(nextAppointmentDate);
  target.setHours(0, 0, 0, 0);

  const diffMs = target.getTime() - today.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const daysOverdue = Math.abs(diffDays);
    return {
      status: 'missed',
      label: `Missed (${daysOverdue}d overdue)`,
      badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-300 dark:border-rose-800 animate-pulse',
      daysDiff: diffDays,
      isMissed: true
    };
  }

  if (diffDays === 0) {
    return {
      status: 'today',
      label: 'Due Today',
      badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-bold',
      daysDiff: 0,
      isMissed: false
    };
  }

  if (diffDays <= 7) {
    return {
      status: 'due_soon',
      label: `Due in ${diffDays}d`,
      badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
      daysDiff: diffDays,
      isMissed: false
    };
  }

  return {
    status: 'scheduled',
    label: `In ${diffDays} days`,
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
    daysDiff: diffDays,
    isMissed: false
  };
}

/**
 * Calculates adherence score from missed doses
 */
export function calculateAdherence(missedDoses: number, expectedDosesInPeriod: number = 30): {
  percent: number;
  status: ArtAdherenceStatus;
} {
  const missed = Math.max(0, missedDoses || 0);
  const expected = Math.max(1, expectedDosesInPeriod || 30);
  const taken = Math.max(0, expected - missed);
  const percent = Math.min(100, Math.max(0, Math.round((taken / expected) * 100)));

  let status: ArtAdherenceStatus = 'good';
  if (percent < 85) {
    status = 'poor';
  } else if (percent < 95) {
    status = 'fair';
  }

  return { percent, status };
}
