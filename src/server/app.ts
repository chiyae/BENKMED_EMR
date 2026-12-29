import express from 'express';
import { createAuthRouter } from './routes/authRoutes.ts';
import { createBackupRouter } from './routes/backupRoutes.ts';
import { createClinicRouter } from './routes/clinicRoutes.ts';
import { createEntityRouter } from './routes/entityRoutes.ts';
import { createInventoryRouter } from './routes/inventoryRoutes.ts';
import { createReportingRouter } from './routes/reportingRoutes.ts';
import { ensureArtAccessFeeColumn, ensureInsuranceCoverageColumns } from '../db/ensureSchema.ts';

export function createExpressApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const isProd = process.env.NODE_ENV === 'production';
  const cspDirectives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"} https://apis.google.com`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    `connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com wss://*.firebaseio.com${isProd ? '' : ' ws: wss:'}`,
    "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

  app.use((req, res, next) => {
    res.setHeader('Content-Security-Policy', cspDirectives);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    if (req.path.startsWith('/api/')) {
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });

  app.use(express.json({ limit: '10mb' }));

  app.use('/api', async (_req, res, next) => {
    try {
      await ensureArtAccessFeeColumn();
      await ensureInsuranceCoverageColumns();
      next();
    } catch (err) {
      console.error('Database schema preparation error:', err);
      res.status(500).json({ error: 'Failed to prepare the clinic database.' });
    }
  });

  app.use(createAuthRouter());
  app.use(createBackupRouter());
  app.use(createClinicRouter());
  app.use(createEntityRouter());
  app.use(createInventoryRouter());
  app.use(createReportingRouter());

  return app;
}
