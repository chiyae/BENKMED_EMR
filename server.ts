import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import * as schema from './src/db/schema.ts';
import { ensurePostgresRls } from './src/db/rls.ts';
import { hashPassword } from './src/lib/auth.ts';
import { createAuthRouter } from './src/server/routes/authRoutes.ts';
import { createClinicRouter } from './src/server/routes/clinicRoutes.ts';
import { createEntityRouter } from './src/server/routes/entityRoutes.ts';

async function ensureDefaultStaffUser() {
  try {
    const existing = await db.select().from(schema.staffUsersTable).limit(1);
    if (existing.length === 0) {
      const defaultHash = await hashPassword('Kasinja');
      await db.insert(schema.staffUsersTable).values({
        id: 'STF-001',
        name: 'System Administrator',
        username: 'Kasinja',
        email: 'admin@clinic.mw',
        phone: '+265 999 100 200',
        role: 'admin',
        department: 'Administration & Management',
        status: 'active',
        joinedDate: new Date().toISOString().slice(0, 10),
        password_hash: defaultHash,
        mustChangePassword: true,
      });
      console.log('Seeded initial administrator account with secure bcrypt hash.');
    }
  } catch (err) {
    console.warn('Staff user initialization check skipped (DB connection pending):', (err as any)?.message);
  }
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });

  app.use(express.json({ limit: '10mb' }));

  await ensurePostgresRls().catch((err) => {
    console.warn('PostgreSQL RLS setup skipped (DB connection pending):', (err as any)?.message);
  });
  await ensureDefaultStaffUser();

  app.use(createAuthRouter());
  app.use(createClinicRouter());
  app.use(createEntityRouter());

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
