import { sql } from 'drizzle-orm';
import { db } from './index.ts';

let ensured = false;
let ensurePromise: Promise<void> | null = null;
let consultationColumnsEnsured = false;
let consultationColumnsPromise: Promise<void> | null = null;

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

export async function ensureConsultationAmendmentColumns(): Promise<void> {
  if (consultationColumnsEnsured) return;
  if (consultationColumnsPromise) return consultationColumnsPromise;

  consultationColumnsPromise = (async () => {
    try {
      await db.execute(
        sql.raw(`ALTER TABLE "consultations" ADD COLUMN IF NOT EXISTS "diagnosis_notes" text;`)
      );
      await db.execute(
        sql.raw(`ALTER TABLE "consultations" ADD COLUMN IF NOT EXISTS "amends_consultation_id" text;`)
      );
      await db.execute(
        sql.raw(`ALTER TABLE "consultations" ADD COLUMN IF NOT EXISTS "amendment_reason" text;`)
      );
      await db.execute(
        sql.raw(`ALTER TABLE "consultations" ADD COLUMN IF NOT EXISTS "amended_at" text;`)
      );
      await db.execute(
        sql.raw(`ALTER TABLE "consultations" ADD COLUMN IF NOT EXISTS "amended_by" text;`)
      );
      consultationColumnsEnsured = true;
    } finally {
      consultationColumnsPromise = null;
    }
  })();

  return consultationColumnsPromise;
}
