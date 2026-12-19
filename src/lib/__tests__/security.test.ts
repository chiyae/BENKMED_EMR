import { describe, expect, it } from 'vitest';
import { evaluateRateLimitWindows } from '../security';

describe('evaluateRateLimitWindows', () => {
  const now = 1_700_000_000_000;

  it('allows login when no prior attempts exist', () => {
    const res = evaluateRateLimitWindows(now, undefined, undefined);
    expect(res).toEqual({ allowed: true, remainingAttempts: 5 });
  });

  it('blocks when IP is actively locked', () => {
    const res = evaluateRateLimitWindows(
      now,
      { count: 20, resetAt: now + 60_000, lockUntil: now + 30_000, consecutiveFailures: 20 },
      undefined
    );
    expect(res.allowed).toBe(false);
    expect(res.retryAfterSeconds).toBe(30);
  });

  it('blocks when account has an active progressive lockout', () => {
    const res = evaluateRateLimitWindows(
      now,
      undefined,
      { count: 5, resetAt: now + 600_000, lockUntil: now + 120_000, consecutiveFailures: 6 }
    );
    expect(res.allowed).toBe(false);
    expect(res.retryAfterSeconds).toBe(120);
  });

  it('decrements remainingAttempts within active account window', () => {
    const res = evaluateRateLimitWindows(
      now,
      undefined,
      { count: 3, resetAt: now + 300_000, lockUntil: 0, consecutiveFailures: 3 }
    );
    expect(res).toEqual({ allowed: true, remainingAttempts: 2 });
  });
});
