import { Router } from 'express';
import { desc, eq, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import * as schema from '../../db/schema.ts';
import { getRlsStatus, withRlsContext } from '../../db/rls.ts';
import { hashPassword, verifyPassword, isBcryptHash } from '../../lib/auth.ts';
import {
  ABSOLUTE_SESSION_MAX_MS,
  IDLE_TIMEOUT_MS,
  checkLoginRateLimit,
  clearLoginFailures,
  createDbSession,
  extractBearerToken,
  recordFailedLogin,
  revokeAllUserSessions,
  revokeDbSession,
  sanitizeUser,
  validateDbSession,
  validatePasswordStrength,
  writeAuditLog,
} from '../../lib/security.ts';
import { AuthenticatedRequest, getClientIp, requireAdmin, requireAuth } from '../middleware.ts';

// Precomputed valid bcrypt hash used to equalize response latency on unknown usernames
const DUMMY_BCRYPT_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

export function createAuthRouter(): Router {
  const router = Router();

  // First-time clinic onboarding (only allowed when clinic is unconfigured)
  router.post('/api/onboarding/complete', async (req, res) => {
    const clientIp = getClientIp(req);
    try {
      const existingSettings = await db.select().from(schema.clinicSettingsTable).limit(1);
      if (existingSettings.length > 0 && existingSettings[0].clinicName?.trim()) {
        await writeAuditLog({
          eventType: 'ONBOARDING_BLOCKED',
          ipAddress: clientIp,
          status: 'blocked',
          details: { reason: 'clinic_already_configured' },
        });
        return res.status(403).json({
          success: false,
          error: 'Clinic is already configured. Please sign in as an administrator.',
        });
      }

      const { clinicSettings, initialAdmin } = req.body || {};
      if (!clinicSettings?.clinicName || !initialAdmin?.username || !initialAdmin?.password) {
        return res.status(400).json({
          success: false,
          error: 'Clinic name, admin username, and admin password are required.',
        });
      }

      const passwordError = validatePasswordStrength(String(initialAdmin.password), initialAdmin.username);
      if (passwordError) {
        return res.status(400).json({ success: false, error: passwordError });
      }

      const hashed = await hashPassword(String(initialAdmin.password).trim());
      const adminId = initialAdmin.id || 'STF-001';

      if (existingSettings.length > 0) {
        await db
          .update(schema.clinicSettingsTable)
          .set({ ...clinicSettings, updatedAt: new Date() })
          .where(eq(schema.clinicSettingsTable.id, existingSettings[0].id));
      } else {
        await db.insert(schema.clinicSettingsTable).values({ id: 'default', ...clinicSettings });
      }

      const adminRecord = {
        id: adminId,
        name: String(initialAdmin.name || 'System Administrator').trim(),
        username: String(initialAdmin.username).trim(),
        email: String(initialAdmin.email || 'admin@clinic.mw').trim(),
        phone: String(initialAdmin.phone || '+265 999 000 000').trim(),
        role: 'admin',
        department: initialAdmin.department || 'Administration & Management',
        status: 'active',
        joinedDate: initialAdmin.joinedDate || new Date().toISOString().slice(0, 10),
        password_hash: hashed,
        mustChangePassword: false,
      };

      const existingAdmin = await db
        .select()
        .from(schema.staffUsersTable)
        .where(eq(schema.staffUsersTable.id, adminId))
        .limit(1);

      if (existingAdmin.length > 0) {
        await db.update(schema.staffUsersTable).set(adminRecord).where(eq(schema.staffUsersTable.id, adminId));
      } else {
        await db.insert(schema.staffUsersTable).values(adminRecord);
      }

      const existingMember = await db
        .select()
        .from(schema.staffMembersTable)
        .where(eq(schema.staffMembersTable.id, adminId))
        .limit(1);

      const memberRecord = {
        id: adminId,
        name: adminRecord.name,
        role: 'admin',
        type: 'monthly',
        baseRate: 0,
        phone: adminRecord.phone,
        status: 'active',
        department: adminRecord.department,
      };

      if (existingMember.length > 0) {
        await db.update(schema.staffMembersTable).set(memberRecord).where(eq(schema.staffMembersTable.id, adminId));
      } else {
        await db.insert(schema.staffMembersTable).values(memberRecord);
      }

      const safeUser = sanitizeUser(adminRecord);
      const session = await createDbSession(safeUser, {
        ipAddress: clientIp,
        userAgent: req.headers['user-agent'],
      });

      await writeAuditLog({
        eventType: 'ONBOARDING_COMPLETED',
        actorId: safeUser.id,
        actorName: safeUser.name,
        actorRole: safeUser.role,
        ipAddress: clientIp,
        status: 'success',
      });

      res.json({
        success: true,
        token: session.token,
        user: safeUser,
        idleExpiresAt: session.idleExpiresAt,
        idleTimeoutMs: IDLE_TIMEOUT_MS,
      });
    } catch (err) {
      console.error('Onboarding completion error:', err);
      res.status(500).json({ success: false, error: 'Failed to complete clinic setup.' });
    }
  });

  // POST /api/auth/login
  router.post('/api/auth/login', async (req, res) => {
    const clientIp = getClientIp(req);
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const rateCheck = checkLoginRateLimit(clientIp, identifier);
    if (!rateCheck.allowed) {
      if (rateCheck.retryAfterSeconds) {
        res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds));
      }
      await writeAuditLog({
        eventType: 'LOGIN_RATE_LIMITED',
        targetEntity: 'staff_users',
        targetId: identifier.trim().toLowerCase() || undefined,
        ipAddress: clientIp,
        status: 'blocked',
        details: { retryAfterSeconds: rateCheck.retryAfterSeconds },
      });
      return res.status(429).json({
        success: false,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
        error: rateCheck.reason || 'Too many login attempts. Please wait before trying again.',
      });
    }

    try {
      if (!identifier.trim() || !password.trim()) {
        return res.status(400).json({ success: false, error: 'Identifier and password are required' });
      }

      const trimmedIdentifier = identifier.trim().toLowerCase();
      const trimmedPassword = password.trim();

      const users = await db.select().from(schema.staffUsersTable);
      const matchedUser = users.find(
        (u) =>
          u.username?.toLowerCase() === trimmedIdentifier ||
          u.email?.toLowerCase() === trimmedIdentifier ||
          u.id?.toLowerCase() === trimmedIdentifier ||
          u.name?.toLowerCase() === trimmedIdentifier
      );

      if (!matchedUser) {
        await verifyPassword(trimmedPassword, DUMMY_BCRYPT_HASH);
        const failInfo = recordFailedLogin(clientIp, trimmedIdentifier);
        await writeAuditLog({
          eventType: 'LOGIN_FAILED',
          targetEntity: 'staff_users',
          targetId: trimmedIdentifier,
          ipAddress: clientIp,
          status: 'failure',
          details: { reason: 'user_not_found', lockedOut: failInfo.lockedOut },
        });
        if (failInfo.lockedOut && failInfo.retryAfterSeconds) {
          res.setHeader('Retry-After', String(failInfo.retryAfterSeconds));
          return res.status(429).json({
            success: false,
            retryAfterSeconds: failInfo.retryAfterSeconds,
            error: `Account temporarily locked after repeated failed attempts. Try again in ${failInfo.retryAfterSeconds}s.`,
          });
        }
        return res.status(401).json({ success: false, error: 'Invalid username or password' });
      }

      if (matchedUser.status === 'inactive') {
        recordFailedLogin(clientIp, trimmedIdentifier);
        await writeAuditLog({
          eventType: 'LOGIN_FAILED',
          actorId: matchedUser.id,
          actorName: matchedUser.name,
          actorRole: matchedUser.role,
          ipAddress: clientIp,
          status: 'blocked',
          details: { reason: 'account_inactive' },
        });
        return res.status(403).json({ success: false, error: 'This staff account has been deactivated.' });
      }

      const isValid = await verifyPassword(trimmedPassword, matchedUser.password_hash);
      if (!isValid) {
        const failInfo = recordFailedLogin(clientIp, trimmedIdentifier);
        await writeAuditLog({
          eventType: 'LOGIN_FAILED',
          actorId: matchedUser.id,
          actorName: matchedUser.name,
          actorRole: matchedUser.role,
          ipAddress: clientIp,
          status: 'failure',
          details: { reason: 'invalid_password', lockedOut: failInfo.lockedOut },
        });
        if (failInfo.lockedOut && failInfo.retryAfterSeconds) {
          res.setHeader('Retry-After', String(failInfo.retryAfterSeconds));
          return res.status(429).json({
            success: false,
            retryAfterSeconds: failInfo.retryAfterSeconds,
            error: `Account temporarily locked after repeated failed attempts. Try again in ${failInfo.retryAfterSeconds}s.`,
          });
        }
        return res.status(401).json({ success: false, error: 'Invalid username or password' });
      }

      if (!isBcryptHash(matchedUser.password_hash)) {
        try {
          const newHash = await hashPassword(trimmedPassword);
          await db
            .update(schema.staffUsersTable)
            .set({ password_hash: newHash })
            .where(eq(schema.staffUsersTable.id, matchedUser.id));
        } catch (upgradeErr) {
          console.warn('Failed to auto-upgrade hash:', upgradeErr);
        }
      }

      clearLoginFailures(clientIp, trimmedIdentifier);
      const safeUser = sanitizeUser(matchedUser);
      const session = await createDbSession(safeUser, {
        ipAddress: clientIp,
        userAgent: req.headers['user-agent'],
      });

      await writeAuditLog({
        eventType: 'LOGIN_SUCCESS',
        actorId: safeUser.id,
        actorName: safeUser.name,
        actorRole: safeUser.role,
        ipAddress: clientIp,
        status: 'success',
      });

      res.json({
        success: true,
        token: session.token,
        user: safeUser,
        idleExpiresAt: session.idleExpiresAt,
        idleTimeoutMs: IDLE_TIMEOUT_MS,
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ success: false, error: 'An unexpected error occurred during login.' });
    }
  });

  router.get('/api/auth/session', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      success: true,
      user: req.authUser,
      idleExpiresAt: req.idleExpiresAt,
      idleTimeoutMs: IDLE_TIMEOUT_MS,
    });
  });

  router.post('/api/auth/ping', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      success: true,
      idleExpiresAt: req.idleExpiresAt,
      idleTimeoutMs: IDLE_TIMEOUT_MS,
    });
  });

  router.post('/api/auth/logout', async (req: AuthenticatedRequest, res) => {
    try {
      const token = extractBearerToken(req.headers.authorization);
      const reason = typeof req.body?.reason === 'string' ? req.body.reason : 'manual_logout';
      if (token) {
        const validation = await validateDbSession(token, { slideIdle: false });
        await revokeDbSession(token, reason);
        if (validation.valid) {
          await writeAuditLog({
            eventType: reason === 'idle_timeout' ? 'LOGOUT_IDLE' : 'LOGOUT_MANUAL',
            actorId: validation.session.user.id,
            actorName: validation.session.user.name,
            actorRole: validation.session.user.role,
            ipAddress: getClientIp(req),
            status: 'success',
          });
        }
      }
      res.json({ success: true });
    } catch (err) {
      console.error('Logout error:', err);
      res.json({ success: true });
    }
  });

  router.post('/api/auth/change-password', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { userId, currentPassword, newPassword } = req.body || {};
      const trimmedNew = typeof newPassword === 'string' ? newPassword.trim() : '';
      if (!userId || !trimmedNew) {
        return res.status(400).json({ success: false, error: 'User ID and new password are required' });
      }

      const trimmedId = String(userId).trim();
      const allUsers = await db.select().from(schema.staffUsersTable);
      const targetUser = allUsers.find(
        (u) => u.id === trimmedId || u.username?.toLowerCase() === trimmedId.toLowerCase()
      );

      if (!targetUser) {
        return res.status(404).json({ success: false, error: 'Staff user not found.' });
      }

      const isSelf = targetUser.id === req.authUser.id;
      const isAdmin = req.authUser.role === 'admin';

      if (!isSelf && !isAdmin) {
        await writeAuditLog({
          eventType: 'ACCESS_DENIED',
          actorId: req.authUser.id,
          actorName: req.authUser.name,
          actorRole: req.authUser.role,
          targetEntity: 'staff_users',
          targetId: targetUser.id,
          ipAddress: getClientIp(req),
          status: 'blocked',
          details: { reason: 'unauthorized_password_reset' },
        });
        return res.status(403).json({ success: false, error: 'You can only change your own password.' });
      }

      if (!isAdmin || (isSelf && currentPassword)) {
        if (!currentPassword) {
          return res.status(400).json({ success: false, error: 'Current password is required.' });
        }
        const isValid = await verifyPassword(String(currentPassword).trim(), targetUser.password_hash);
        if (!isValid) {
          await writeAuditLog({
            eventType: 'PASSWORD_CHANGE_FAILED',
            actorId: req.authUser.id,
            actorName: req.authUser.name,
            actorRole: req.authUser.role,
            targetEntity: 'staff_users',
            targetId: targetUser.id,
            ipAddress: getClientIp(req),
            status: 'failure',
          });
          return res.status(401).json({ success: false, error: 'Current password does not match.' });
        }
      }

      const strengthError = validatePasswordStrength(trimmedNew, targetUser.username || undefined);
      if (strengthError) {
        return res.status(400).json({ success: false, error: strengthError });
      }

      const hashed = await hashPassword(trimmedNew);
      await withRlsContext(req.authUser, async (tx) => {
        await tx
          .update(schema.staffUsersTable)
          .set({ password_hash: hashed, mustChangePassword: false })
          .where(eq(schema.staffUsersTable.id, targetUser.id));
      });

      if (!isSelf) {
        await revokeAllUserSessions(targetUser.id, 'admin_password_reset');
      }

      await writeAuditLog({
        eventType: isSelf ? 'PASSWORD_CHANGED' : 'PASSWORD_RESET_BY_ADMIN',
        actorId: req.authUser.id,
        actorName: req.authUser.name,
        actorRole: req.authUser.role,
        targetEntity: 'staff_users',
        targetId: targetUser.id,
        ipAddress: getClientIp(req),
        status: 'success',
      });

      res.json({ success: true, message: 'Password updated successfully' });
    } catch (err) {
      console.error('Password change error:', err);
      res.status(500).json({ success: false, error: 'Failed to update password' });
    }
  });

  router.get('/api/auth/users', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const users = await withRlsContext(req.authUser, async (tx) => {
        return await tx.select().from(schema.staffUsersTable);
      });
      res.json({ success: true, users: users.map(sanitizeUser) });
    } catch (err) {
      console.error('Fetch users error:', err);
      res.status(500).json({ success: false, error: 'Failed to load staff directory' });
    }
  });

  router.get('/api/auth/audit-logs', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const limitParam = req.query.limit ? parseInt(String(req.query.limit), 10) : 100;
      const { logs, totalCount } = await withRlsContext(req.authUser, async (tx) => {
        const rows = await tx
          .select()
          .from(schema.auditLogsTable)
          .orderBy(desc(schema.auditLogsTable.createdAt))
          .limit(Math.min(250, Math.max(1, isNaN(limitParam) ? 100 : limitParam)));
        const countResult = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(schema.auditLogsTable);
        return {
          logs: rows,
          totalCount: Number(countResult[0]?.count ?? rows.length),
        };
      });
      res.json({ success: true, logs, totalCount });
    } catch (err) {
      console.error('Audit logs error:', err);
      res.status(500).json({ success: false, error: 'Failed to fetch audit logs' });
    }
  });

  router.get('/api/auth/rls-status', requireAuth, requireAdmin, async (_req: AuthenticatedRequest, res) => {
    try {
      const rls = await getRlsStatus();
      res.json({
        success: true,
        rls,
        securityPolicy: {
          idleTimeoutMs: IDLE_TIMEOUT_MS,
          absoluteSessionMaxMs: ABSOLUTE_SESSION_MAX_MS,
          rateLimitingEnabled: true,
          auditLoggingEnabled: true,
        },
      });
    } catch (err) {
      console.error('RLS status error:', err);
      res.status(500).json({ success: false, error: 'Failed to inspect RLS status' });
    }
  });

  return router;
}
