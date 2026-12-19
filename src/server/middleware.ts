import { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { syncFirebaseStaffUser } from '../db/users.ts';
import {
  ABSOLUTE_SESSION_MAX_MS,
  SESSION_COOKIE_NAME,
  extractBearerToken,
  extractSessionCookieToken,
  validateDbSession,
  writeAuditLog,
} from '../lib/security.ts';

export interface AuthenticatedRequest extends Request {
  authUser?: any;
  firebaseUser?: DecodedIdToken;
  authToken?: string;
  idleExpiresAt?: Date;
}

export function getClientIp(req: Request): string {
  // Relies on Express `app.set('trust proxy', 1)` so clients cannot spoof X-Forwarded-For directly
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function setSessionCookie(res: Response, req: Request, token: string): void {
  const maxAgeSeconds = Math.floor(ABSOLUTE_SESSION_MAX_MS / 1000);
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res: Response, req: Request): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isHttps) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function isSameOriginMutation(req: Request): boolean {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return true;
  }
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
    return true;
  }
  const expectedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().toLowerCase();
  const originHeader = req.headers.origin;
  if (originHeader && expectedHost) {
    try {
      return new URL(originHeader).host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }
  return false;
}

export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const bearerToken = extractBearerToken(req.headers.authorization);
    const cookieToken = !bearerToken ? extractSessionCookieToken(req.headers.cookie) : null;
    const token = bearerToken || cookieToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        code: 'AUTH_REQUIRED',
        error: 'Authentication required. Please sign in.',
      });
    }

    if (!bearerToken && cookieToken && !isSameOriginMutation(req)) {
      return res.status(403).json({
        success: false,
        code: 'CSRF_BLOCKED',
        error: 'Cross-origin request rejected.',
      });
    }

    // Verify Firebase ID token (JWT) when provided
    if (token.split('.').length === 3) {
      try {
        const decoded = await adminAuth.verifyIdToken(token);
        const synced = await syncFirebaseStaffUser(
          decoded.uid,
          decoded.email ?? '',
          typeof decoded.name === 'string' ? decoded.name : undefined
        );
        if (synced.isUninvited) {
          return res.status(403).json({
            success: false,
            code: 'ACCOUNT_UNINVITED',
            error: 'Your account is not registered as clinic staff. Please contact your administrator.',
          });
        }
        if (synced.isInactive) {
          return res.status(403).json({
            success: false,
            code: 'ACCOUNT_INACTIVE',
            error: 'This staff account has been deactivated.',
          });
        }
        req.firebaseUser = decoded;
        req.authUser = synced.staffUser;
        req.authToken = token;
        next();
        return;
      } catch (err) {
        console.error('Error verifying Firebase ID token:', err);
        return res.status(401).json({
          success: false,
          code: 'SESSION_EXPIRED',
          error: 'Unauthorized: Invalid token',
        });
      }
    }

    const validation = await validateDbSession(token, { slideIdle: true });
    if (!validation.valid) {
      return res.status(401).json({
        success: false,
        code: 'SESSION_EXPIRED',
        error: 'reason' in validation ? validation.reason : 'Session expired. Please sign in again.',
      });
    }

    req.authUser = validation.session.user;
    req.authToken = token;
    req.idleExpiresAt = validation.session.idleExpiresAt;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    return res.status(500).json({ success: false, error: 'Authentication verification failed.' });
  }
}

export async function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.authUser || req.authUser.role !== 'admin') {
    await writeAuditLog({
      eventType: 'ACCESS_DENIED',
      actorId: req.authUser?.id,
      actorName: req.authUser?.name,
      actorRole: req.authUser?.role,
      targetEntity: req.path,
      ipAddress: getClientIp(req),
      status: 'blocked',
      details: { reason: 'admin_role_required' },
    });
    return res.status(403).json({
      success: false,
      error: 'Administrator privileges are required for this action.',
    });
  }
  next();
}
