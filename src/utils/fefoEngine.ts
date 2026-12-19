export type ExpirySeverity = 'expired' | '30d' | '60d' | '90d' | 'ok' | 'none';

export interface ExpiryEvaluation {
  expiryDate: string | null;
  daysRemaining: number | null;
  severity: ExpirySeverity;
  isExpired: boolean;
}

export interface FefoBatchCandidate {
  id: string;
  name: string;
  code: string;
  batchNumber?: string | null;
  expiryDate?: string | null;
  dispensaryStock: number;
}

export interface FefoAllocation {
  itemId: string;
  batchNumber: string | null;
  expiryDate: string | null;
  allocatedQty: number;
  daysRemaining: number | null;
  severity: ExpirySeverity;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function evaluateExpiry(expiryDate?: string | null, referenceDate: Date = new Date()): ExpiryEvaluation {
  if (!expiryDate || !expiryDate.trim()) {
    return { expiryDate: null, daysRemaining: null, severity: 'none', isExpired: false };
  }

  const parsed = new Date(expiryDate.trim());
  if (isNaN(parsed.getTime())) {
    return { expiryDate: expiryDate.trim(), daysRemaining: null, severity: 'none', isExpired: false };
  }

  // Compare at UTC date boundary so same-day expiry is treated as expired
  const refUtc = Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate());
  const expUtc = Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate());
  const daysRemaining = Math.floor((expUtc - refUtc) / MS_PER_DAY);

  if (daysRemaining <= 0) {
    return { expiryDate: expiryDate.trim(), daysRemaining, severity: 'expired', isExpired: true };
  }
  if (daysRemaining <= 30) {
    return { expiryDate: expiryDate.trim(), daysRemaining, severity: '30d', isExpired: false };
  }
  if (daysRemaining <= 60) {
    return { expiryDate: expiryDate.trim(), daysRemaining, severity: '60d', isExpired: false };
  }
  if (daysRemaining <= 90) {
    return { expiryDate: expiryDate.trim(), daysRemaining, severity: '90d', isExpired: false };
  }

  return { expiryDate: expiryDate.trim(), daysRemaining, severity: 'ok', isExpired: false };
}

/**
 * Selects stock across candidate batches using First-Expired, First-Out (FEFO),
 * automatically excluding expired batches.
 */
export function selectFefoBatches(
  candidates: FefoBatchCandidate[],
  requestedQty: number,
  referenceDate: Date = new Date()
): { allocations: FefoAllocation[]; remainingUnallocated: number; blockedExpiredCount: number } {
  let remaining = Math.max(0, Math.floor(requestedQty));
  let blockedExpiredCount = 0;

  const valid: Array<{ candidate: FefoBatchCandidate; evalResult: ExpiryEvaluation; sortKey: number }> = [];

  for (const candidate of candidates) {
    if ((candidate.dispensaryStock || 0) <= 0) continue;
    const evalResult = evaluateExpiry(candidate.expiryDate, referenceDate);
    if (evalResult.isExpired) {
      blockedExpiredCount += 1;
      continue;
    }
    const sortKey =
      evalResult.daysRemaining !== null ? evalResult.daysRemaining : Number.MAX_SAFE_INTEGER;
    valid.push({ candidate, evalResult, sortKey });
  }

  valid.sort((a, b) => a.sortKey - b.sortKey);

  const allocations: FefoAllocation[] = [];
  for (const entry of valid) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, entry.candidate.dispensaryStock);
    if (take > 0) {
      allocations.push({
        itemId: entry.candidate.id,
        batchNumber: entry.candidate.batchNumber ?? null,
        expiryDate: entry.evalResult.expiryDate,
        allocatedQty: take,
        daysRemaining: entry.evalResult.daysRemaining,
        severity: entry.evalResult.severity,
      });
      remaining -= take;
    }
  }

  return { allocations, remainingUnallocated: remaining, blockedExpiredCount };
}
