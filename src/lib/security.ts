import crypto from 'crypto';
import { and, desc, eq, isNull, lt } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { ensureStaffModulesColumn } from '../db/ensureSchema.ts';
import { auditLogsTable, authSessionsTable, loginRateLimitsTable, staffUsersTable } from '../db/schema.ts';
import { getDefaultModulesForRole, sanitizeAllowedModules } from '../utils/accessControl.ts';
import type { UserRole } from '../types';

export const IDLE_TIMEOUT_MS = process.env.IDLE_TIMEOUT_MS
  ? parseInt(process.env.IDLE_TIMEOUT_MS, 10)
  : 15 * 60 * 1000; // 15 minutes default idle timeout

export const ABSOLUTE_SESSION_MAX_MS = 12 * 60 * 60 * 1000; // 12 hours max session age

// ======================================================
// 1. DUAL-KEY RATE LIMITING & PROGRESSIVE LOCKOUT
// ======================================================
interface AttemptWindow {
  count: number;
  resetAt: number;
  lockUntil: number;
  consecutiveFailures: number;
}

const ipAttempts = new Map<string, AttemptWindow>();
const accountAttempts = new Map<string, AttemptWindow>();

const IP_MAX_ATTEMPTS = 20;
const IP_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const ACCOUNT_MAX_BEFORE_LOCK = 5;
const ACCOUNT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_LOCK_MS = 30 * 60 * 1000; // 30 minutes max progressive lockout

// Periodically prune expired entries to prevent unbounded memory growth
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of ipAttempts.entries()) {
    if (now > v.resetAt && now > v.lockUntil) ipAttempts.delete(k);
  }
  for (const [k, v] of accountAttempts.entries()) {
    if (now > v.resetAt && now > v.lockUntil) accountAttempts.delete(k);
  }
}, 5 * 60 * 1000).unref();

export interface RateLimitCheckResult {
  allowed: boolean;
  retryAfterSeconds?: number;
  reason?: string;
  remainingAttempts?: number;
}

export function evaluateRateLimitWindows(
  now: number,
  ipRec: AttemptWindow | undefined,
  accRec: AttemptWindow | undefined
): RateLimitCheckResult {
  if (ipRec) {
    if (now < ipRec.lockUntil) {
      const retryAfterSeconds = Math.max(1, Math.ceil((ipRec.lockUntil - now) / 1000));
      return {
        allowed: false,
        retryAfterSeconds,
        reason: `Too many login attempts from this network. Try again in ${retryAfterSeconds}s.`,
      };
    }
    if (now <= ipRec.resetAt && ipRec.count >= IP_MAX_ATTEMPTS) {
      const retryAfterSeconds = Math.max(1, Math.ceil((ipRec.resetAt - now) / 1000));
      return {
        allowed: false,
        retryAfterSeconds,
        reason: `Too many login attempts from this IP. Try again in ${retryAfterSeconds}s.`,
      };
    }
  }

  if (accRec && now < accRec.lockUntil) {
    const retryAfterSeconds = Math.max(1, Math.ceil((accRec.lockUntil - now) / 1000));
    return {
      allowed: false,
      retryAfterSeconds,
      reason: `Account temporarily locked after repeated failed attempts. Try again in ${retryAfterSeconds}s.`,
    };
  }

  const accCount = accRec && now <= accRec.resetAt ? accRec.consecutiveFailures : 0;
  return {
    allowed: true,
    remainingAttempts: Math.max(0, ACCOUNT_MAX_BEFORE_LOCK - accCount),
  };
}

let rateLimitDbAvailable = true;

function toAttemptWindow(row: typeof loginRateLimitsTable.$inferSelect | undefined): AttemptWindow | undefined {
  if (!row) return undefined;
  return {
    count: row.count,
    resetAt: row.resetAt.getTime(),
    lockUntil: row.lockUntil ? row.lockUntil.getTime() : 0,
    consecutiveFailures: row.consecutiveFailures,
  };
}

export async function checkLoginRateLimit(ip: string, identifier?: string): Promise<RateLimitCheckResult> {
  const now = Date.now();
  const normId = identifier ? identifier.trim().toLowerCase() : '';

  if (rateLimitDbAvailable) {
    try {
      const [ipRow] = await db
        .select()
        .from(loginRateLimitsTable)
        .where(eq(loginRateLimitsTable.key, `ip:${ip}`))
        .limit(1);
      const accRow = normId
        ? (
            await db
              .select()
              .from(loginRateLimitsTable)
              .where(eq(loginRateLimitsTable.key, `acct:${normId}`))
              .limit(1)
          )[0]
        : undefined;
      return evaluateRateLimitWindows(now, toAttemptWindow(ipRow), toAttemptWindow(accRow));
    } catch (err: any) {
      if (err?.code === '42P01') {
        rateLimitDbAvailable = false;
        console.warn('login_rate_limits table not found; falling back to in-memory rate limiting.');
      } else {
        console.error('DB rate limit check failed; using in-memory fallback:', err);
      }
    }
  }

  return evaluateRateLimitWindows(
    now,
    ipAttempts.get(ip),
    normId ? accountAttempts.get(normId) : undefined
  );
}

async function upsertRateLimitRow(key: string, win: AttemptWindow): Promise<void> {
  await db
    .insert(loginRateLimitsTable)
    .values({
      key,
      count: win.count,
      consecutiveFailures: win.consecutiveFailures,
      resetAt: new Date(win.resetAt),
      lockUntil: win.lockUntil > 0 ? new Date(win.lockUntil) : null,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: loginRateLimitsTable.key,
      set: {
        count: win.count,
        consecutiveFailures: win.consecutiveFailures,
        resetAt: new Date(win.resetAt),
        lockUntil: win.lockUntil > 0 ? new Date(win.lockUntil) : null,
        updatedAt: new Date(),
      },
    });
}

export async function recordFailedLogin(
  ip: string,
  identifier?: string
): Promise<{ lockedOut: boolean; retryAfterSeconds?: number }> {
  const now = Date.now();
  const normId = identifier ? identifier.trim().toLowerCase() : '';

  if (rateLimitDbAvailable) {
    try {
      const [ipRow] = await db
        .select()
        .from(loginRateLimitsTable)
        .where(eq(loginRateLimitsTable.key, `ip:${ip}`))
        .limit(1);
      const existingIp = toAttemptWindow(ipRow);
      const nextIp: AttemptWindow =
        !existingIp || now > existingIp.resetAt
          ? { count: 1, resetAt: now + IP_WINDOW_MS, lockUntil: 0, consecutiveFailures: 1 }
          : {
              count: existingIp.count + 1,
              resetAt: existingIp.resetAt,
              lockUntil: existingIp.count + 1 >= IP_MAX_ATTEMPTS ? now + IP_WINDOW_MS : existingIp.lockUntil,
              consecutiveFailures: existingIp.consecutiveFailures + 1,
            };
      await upsertRateLimitRow(`ip:${ip}`, nextIp);

      let lockedOut = false;
      let retryAfterSeconds: number | undefined;

      if (normId) {
        const [accRow] = await db
          .select()
          .from(loginRateLimitsTable)
          .where(eq(loginRateLimitsTable.key, `acct:${normId}`))
          .limit(1);
        const existingAcc = toAttemptWindow(accRow);
        let nextAcc: AttemptWindow;
        if (!existingAcc || now > existingAcc.resetAt) {
          nextAcc = { count: 1, resetAt: now + ACCOUNT_WINDOW_MS, lockUntil: 0, consecutiveFailures: 1 };
        } else {
          const consecutiveFailures = existingAcc.consecutiveFailures + 1;
          let lockUntil = existingAcc.lockUntil;
          if (consecutiveFailures >= ACCOUNT_MAX_BEFORE_LOCK) {
            const exponent = consecutiveFailures - ACCOUNT_MAX_BEFORE_LOCK;
            const lockDuration = Math.min(MAX_LOCK_MS, 60_000 * Math.pow(2, exponent));
            lockUntil = now + lockDuration;
            lockedOut = true;
            retryAfterSeconds = Math.ceil(lockDuration / 1000);
          }
          nextAcc = {
            count: existingAcc.count + 1,
            resetAt: now + ACCOUNT_WINDOW_MS,
            lockUntil,
            consecutiveFailures,
          };
        }
        await upsertRateLimitRow(`acct:${normId}`, nextAcc);
      }

      // Periodically prune expired rows opportunistically
      db.delete(loginRateLimitsTable)
        .where(and(lt(loginRateLimitsTable.resetAt, new Date(now)), isNull(loginRateLimitsTable.lockUntil)))
        .catch(() => {});

      return { lockedOut, retryAfterSeconds };
    } catch (err: any) {
      if (err?.code === '42P01') {
        rateLimitDbAvailable = false;
      } else {
        console.error('DB rate limit record failed; using in-memory fallback:', err);
      }
    }
  }

  const existingIp = ipAttempts.get(ip);
  if (!existingIp || now > existingIp.resetAt) {
    ipAttempts.set(ip, { count: 1, resetAt: now + IP_WINDOW_MS, lockUntil: 0, consecutiveFailures: 1 });
  } else {
    existingIp.count += 1;
    existingIp.consecutiveFailures += 1;
    if (existingIp.count >= IP_MAX_ATTEMPTS) {
      existingIp.lockUntil = now + IP_WINDOW_MS;
    }
  }

  let lockedOut = false;
  let retryAfterSeconds: number | undefined;

  if (normId) {
    const existingAcc = accountAttempts.get(normId);
    if (!existingAcc || now > existingAcc.resetAt) {
      accountAttempts.set(normId, {
        count: 1,
        resetAt: now + ACCOUNT_WINDOW_MS,
        lockUntil: 0,
        consecutiveFailures: 1,
      });
    } else {
      existingAcc.count += 1;
      existingAcc.consecutiveFailures += 1;
      existingAcc.resetAt = now + ACCOUNT_WINDOW_MS;

      if (existingAcc.consecutiveFailures >= ACCOUNT_MAX_BEFORE_LOCK) {
        const exponent = existingAcc.consecutiveFailures - ACCOUNT_MAX_BEFORE_LOCK;
        const lockDuration = Math.min(MAX_LOCK_MS, 60_000 * Math.pow(2, exponent));
        existingAcc.lockUntil = now + lockDuration;
        lockedOut = true;
        retryAfterSeconds = Math.ceil(lockDuration / 1000);
      }
    }
  }

  return { lockedOut, retryAfterSeconds };
}

export async function clearLoginFailures(ip: string, identifier?: string): Promise<void> {
  const normId = identifier ? identifier.trim().toLowerCase() : '';
  if (rateLimitDbAvailable) {
    try {
      if (normId) {
        await db.delete(loginRateLimitsTable).where(eq(loginRateLimitsTable.key, `acct:${normId}`));
      }
      await db
        .update(loginRateLimitsTable)
        .set({ consecutiveFailures: 0, lockUntil: null, updatedAt: new Date() })
        .where(eq(loginRateLimitsTable.key, `ip:${ip}`));
    } catch (err: any) {
      if (err?.code === '42P01') {
        rateLimitDbAvailable = false;
      }
    }
  }

  if (normId) {
    accountAttempts.delete(normId);
  }
  const ipRec = ipAttempts.get(ip);
  if (ipRec) {
    ipRec.consecutiveFailures = 0;
    ipRec.lockUntil = 0;
  }
}

// ======================================================
// 2. PASSWORD POLICY
// ======================================================
const COMMON_WEAK_PASSWORDS = new Set([
  'kasinja',
  'password',
  'password123',
  'admin123',
  '12345678',
  '123456789',
  'qwerty123',
  'user@1234',
]);

export function validatePasswordStrength(password: string, username?: string): string | null {
  const trimmed = password.trim();
  if (trimmed.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Za-z]/.test(trimmed) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(trimmed)) {
    return 'Password must include at least one letter and one number or special character.';
  }
  const lower = trimmed.toLowerCase();
  if (COMMON_WEAK_PASSWORDS.has(lower)) {
    return 'This password is too common or a system default. Please choose a stronger password.';
  }
  if (username && lower === username.trim().toLowerCase()) {
    return 'Password cannot be the same as your username.';
  }
  return null;
}

// ======================================================
// 3. PERSISTENT SESSIONS WITH IDLE + ABSOLUTE TIMEOUT
// ======================================================
export const SESSION_COOKIE_NAME = 'opd_session';

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function extractBearerToken(authHeader?: string | string[]): string | null {
  if (!authHeader || Array.isArray(authHeader)) return null;
  const trimmed = authHeader.trim();
  const hexMatch = /^Bearer\s+([a-f0-9]{64})$/i.exec(trimmed);
  if (hexMatch) return hexMatch[1];
  const jwtMatch = /^Bearer\s+([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(trimmed);
  return jwtMatch ? jwtMatch[1] : null;
}

export function extractSessionCookieToken(cookieHeader?: string | string[]): string | null {
  if (!cookieHeader || Array.isArray(cookieHeader)) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key !== SESSION_COOKIE_NAME) continue;
    const rawVal = decodeURIComponent(part.slice(eqIdx + 1).trim());
    if (/^[a-f0-9]{64}$/i.test(rawVal)) {
      return rawVal;
    }
  }
  return null;
}

export function sanitizeUser(user: any) {
  if (!user) return null;
  const { password_hash, password, passwordHash, ...safe } = user;
  return safe;
}

export async function createDbSession(
  user: any,
  meta: { ipAddress?: string; userAgent?: string } = {}
): Promise<{ token: string; idleExpiresAt: Date; absoluteExpiresAt: Date }> {
  const token = crypto.randomBytes(32).toString('hex');
  const sessionId = hashSessionToken(token);
  const now = new Date();
  const idleExpiresAt = new Date(now.getTime() + IDLE_TIMEOUT_MS);
  const absoluteExpiresAt = new Date(now.getTime() + ABSOLUTE_SESSION_MAX_MS);

  await db.insert(authSessionsTable).values({
    id: sessionId,
    userId: user.id,
    userRole: user.role,
    userName: user.name,
    ipAddress: meta.ipAddress || null,
    userAgent: meta.userAgent ? String(meta.userAgent).slice(0, 250) : null,
    lastActivityAt: now,
    idleExpiresAt,
    absoluteExpiresAt,
  });

  return { token, idleExpiresAt, absoluteExpiresAt };
}

export interface ValidatedSession {
  sessionId: string;
  user: any;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
}

export async function validateDbSession(
  rawToken: string,
  options: { slideIdle?: boolean } = { slideIdle: true }
): Promise<{ valid: true; session: ValidatedSession } | { valid: false; reason: string }> {
  await ensureStaffModulesColumn();
  const sessionId = hashSessionToken(rawToken);
  const rows = await db
    .select()
    .from(authSessionsTable)
    .where(eq(authSessionsTable.id, sessionId))
    .limit(1);

  const sess = rows[0];
  if (!sess) {
    return { valid: false, reason: 'Session not found or expired' };
  }
  if (sess.revokedAt) {
    return { valid: false, reason: sess.revokedReason || 'Session has been signed out' };
  }

  const now = new Date();
  if (now > sess.absoluteExpiresAt) {
    await db
      .update(authSessionsTable)
      .set({ revokedAt: now, revokedReason: 'absolute_timeout' })
      .where(eq(authSessionsTable.id, sessionId));
    return { valid: false, reason: 'Session exceeded maximum lifetime. Please sign in again.' };
  }

  if (now > sess.idleExpiresAt) {
    await db
      .update(authSessionsTable)
      .set({ revokedAt: now, revokedReason: 'idle_timeout' })
      .where(eq(authSessionsTable.id, sessionId));
    await writeAuditLog({
      eventType: 'SESSION_IDLE_EXPIRED',
      actorId: sess.userId,
      actorName: sess.userName,
      actorRole: sess.userRole,
      ipAddress: sess.ipAddress || undefined,
      status: 'success',
      details: { sessionId: sessionId.slice(0, 12) },
    });
    return { valid: false, reason: 'Session expired due to inactivity. Please sign in again.' };
  }

  // Verify the backing staff user still exists and is active
  const users = await db
    .select()
    .from(staffUsersTable)
    .where(eq(staffUsersTable.id, sess.userId))
    .limit(1);
  const dbUser = users[0];
  if (!dbUser || dbUser.status === 'inactive') {
    await db
      .update(authSessionsTable)
      .set({ revokedAt: now, revokedReason: 'account_inactive' })
      .where(eq(authSessionsTable.id, sessionId));
    return { valid: false, reason: 'Account is deactivated or unavailable.' };
  }

  let nextIdleExpiresAt = sess.idleExpiresAt;
  if (options.slideIdle !== false && now.getTime() - sess.lastActivityAt.getTime() > 10_000) {
    nextIdleExpiresAt = new Date(now.getTime() + IDLE_TIMEOUT_MS);
    await db
      .update(authSessionsTable)
      .set({ lastActivityAt: now, idleExpiresAt: nextIdleExpiresAt })
      .where(eq(authSessionsTable.id, sessionId));
  }

  return {
    valid: true,
    session: {
      sessionId,
      user: sanitizeUser(dbUser),
      idleExpiresAt: nextIdleExpiresAt,
      absoluteExpiresAt: sess.absoluteExpiresAt,
    },
  };
}

export async function revokeDbSession(rawToken: string, reason = 'manual_logout'): Promise<void> {
  const sessionId = hashSessionToken(rawToken);
  await db
    .update(authSessionsTable)
    .set({ revokedAt: new Date(), revokedReason: reason })
    .where(and(eq(authSessionsTable.id, sessionId), isNull(authSessionsTable.revokedAt)));
}

export async function revokeAllUserSessions(userId: string, reason = 'password_changed'): Promise<void> {
  await db
    .update(authSessionsTable)
    .set({ revokedAt: new Date(), revokedReason: reason })
    .where(and(eq(authSessionsTable.userId, userId), isNull(authSessionsTable.revokedAt)));
}

// ======================================================
// 4. ROLE-BASED ENTITY ACCESS CONTROL (RBAC)
// ======================================================
type AccessAction = 'read' | 'write' | 'delete';

const ALL_ROLES = ['admin', 'doctor', 'nurse', 'lab_tech', 'pharmacist', 'billing', 'stock_manager'];
const CLINICAL_ROLES = ['admin', 'doctor', 'nurse', 'lab_tech', 'pharmacist'];

const ENTITY_ACL: Record<string, { read: string[]; write: string[]; delete: string[] }> = {
  patients: { read: ALL_ROLES, write: ALL_ROLES, delete: ['admin'] },
  encounters: { read: ALL_ROLES, write: ALL_ROLES, delete: ['admin'] },
  vitals: { read: CLINICAL_ROLES, write: ['admin', 'doctor', 'nurse'], delete: ['admin'] },
  consultations: { read: CLINICAL_ROLES, write: ['admin', 'doctor'], delete: ['admin'] },
  lab_tests: { read: CLINICAL_ROLES, write: ['admin', 'doctor', 'lab_tech', 'nurse'], delete: ['admin'] },
  prescriptions: { read: ALL_ROLES, write: ['admin', 'doctor', 'pharmacist', 'nurse', 'billing'], delete: ['admin'] },
  inventory_items: { read: ALL_ROLES, write: ['admin', 'stock_manager', 'pharmacist', 'lab_tech', 'doctor', 'nurse'], delete: ['admin'] },
  inventory_transfers: { read: ALL_ROLES, write: ['admin', 'stock_manager', 'pharmacist'], delete: ['admin'] },
  invoices: { read: ALL_ROLES, write: ALL_ROLES, delete: ['admin'] },
  cashier_shifts: { read: ['admin', 'billing'], write: ['admin', 'billing'], delete: ['admin'] },
  financial_transactions: { read: ['admin', 'billing'], write: ['admin', 'billing', 'pharmacist', 'nurse', 'stock_manager'], delete: ['admin'] },
  staff_members: { read: ['admin'], write: ['admin'], delete: ['admin'] },
  recurring_expenses: { read: ['admin', 'billing'], write: ['admin', 'billing'], delete: ['admin', 'billing'] },
  vendors: { read: ['admin', 'stock_manager', 'pharmacist', 'billing'], write: ['admin', 'stock_manager', 'pharmacist'], delete: ['admin'] },
  vendor_quotes: { read: ['admin', 'stock_manager', 'pharmacist', 'billing'], write: ['admin', 'stock_manager', 'pharmacist'], delete: ['admin', 'stock_manager', 'pharmacist'] },
  local_purchase_orders: { read: ['admin', 'stock_manager', 'pharmacist', 'billing'], write: ['admin', 'stock_manager', 'pharmacist', 'billing'], delete: ['admin'] },
  stocktake_records: { read: ['admin', 'stock_manager', 'pharmacist'], write: ['admin', 'stock_manager', 'pharmacist'], delete: ['admin'] },
  art_clients: { read: CLINICAL_ROLES, write: ['admin', 'doctor', 'nurse', 'pharmacist'], delete: ['admin'] },
  art_visits: { read: CLINICAL_ROLES, write: ['admin', 'doctor', 'nurse', 'pharmacist'], delete: ['admin'] },
  fp_clients: { read: ['admin', 'doctor', 'nurse', 'pharmacist'], write: ['admin', 'doctor', 'nurse', 'pharmacist'], delete: ['admin'] },
  fp_visits: { read: ['admin', 'doctor', 'nurse', 'pharmacist'], write: ['admin', 'doctor', 'nurse', 'pharmacist'], delete: ['admin'] },
  department_messages: { read: ALL_ROLES, write: ALL_ROLES, delete: ALL_ROLES },
  broadcast_announcements: { read: ALL_ROLES, write: ALL_ROLES, delete: ['admin'] },
  staff_users: { read: ALL_ROLES, write: ['admin'], delete: ['admin'] },
};

export function canAccessEntity(role: string, entityName: string, action: AccessAction): boolean {
  const rule = ENTITY_ACL[entityName];
  if (!rule) return false;
  return rule[action].includes(role);
}

export function getEffectiveRolesForUser(user: { role?: string; allowedModules?: unknown } | null | undefined): string[] {
  if (!user || !user.role) return [];
  const role = ALL_ROLES.find((candidate) => candidate === user.role);
  if (!role) return [];
  if (role === 'admin') return [...ALL_ROLES];
  return sanitizeAllowedModules(user.allowedModules) || getDefaultModulesForRole(role as UserRole);
}

export function resolveAuthorizedRole(
  user: { role?: string; allowedModules?: unknown } | null | undefined,
  entityName: string,
  action: AccessAction
): string | null {
  const rule = ENTITY_ACL[entityName];
  if (!rule || !user) return null;
  const effectiveRoles = getEffectiveRolesForUser(user);
  for (const r of effectiveRoles) {
    // Do not escalate staff_users writes via allowedModules
    if (entityName === 'staff_users' && action !== 'read' && user.role !== 'admin') {
      continue;
    }
    if (rule[action].includes(r)) {
      return r;
    }
  }
  return null;
}

// ======================================================
// 5. AUDIT LOGGING
// ======================================================
export async function writeAuditLog(entry: {
  eventType: string;
  actorId?: string;
  actorName?: string;
  actorRole?: string;
  targetEntity?: string;
  targetId?: string;
  ipAddress?: string;
  status?: 'success' | 'failure' | 'blocked';
  details?: Record<string, any>;
}): Promise<void> {
  try {
    await db.insert(auditLogsTable).values({
      id: `AUD-${crypto.randomUUID()}`,
      eventType: entry.eventType,
      actorId: entry.actorId || null,
      actorName: entry.actorName || null,
      actorRole: entry.actorRole || null,
      targetEntity: entry.targetEntity || null,
      targetId: entry.targetId || null,
      ipAddress: entry.ipAddress || null,
      status: entry.status || 'success',
      details: entry.details || null,
    });
  } catch (err) {
    console.warn('Failed to write audit log:', (err as any)?.message);
  }
}

export async function getRecentAuditLogs(limitCount = 100) {
  return await db
    .select()
    .from(auditLogsTable)
    .orderBy(desc(auditLogsTable.createdAt))
    .limit(Math.min(250, Math.max(1, limitCount)));
}
