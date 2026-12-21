import { sql } from 'drizzle-orm';
import { db } from './index.ts';

let ensured = false;
let ensurePromise: Promise<void> | null = null;

/**
 * Ensures additive columns introduced after initial deployment exist on
 * existing PostgreSQL/Neon databases without requiring manual migrations.
 */
export async function ensureStaffModulesColumn(): Promise<void> {
  if (ensured) return;
  if (ensurePromise) return ensurePromise;

  ensurePromise = (async () => {
    try {
      await db.execute(
        sql.raw(`ALTER TABLE "staff_users" ADD COLUMN IF NOT EXISTS "allowed_modules" jsonb;`)
      );
      ensured = true;
    } finally {
      ensurePromise = null;
    }
  })();

  return ensurePromise;
}
