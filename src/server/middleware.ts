import { Request, Response, NextFunction } from 'express';
import { extractBearerToken, validateDbSession, writeAuditLog } from '../lib/security.ts';

export interface AuthenticatedRequest extends Request {
  authUser?: any;
  authToken?: string;
  idleExpiresAt?: Date;
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      return res.status(401).json({
        success: false,
        code: 'AUTH_REQUIRED',
        error: 'Authentication required. Please sign in.',
      });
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
