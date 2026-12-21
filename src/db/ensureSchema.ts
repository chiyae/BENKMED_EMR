import { sql } from 'drizzle-orm';
import { db } from './index.ts';

let ensured = false;
let ensurePromise: Promise<void> | null = null;
let consultationColumnsEnsured = false;
let consultationColumnsPromise: Promise<void> | null = null;
let artAccessFeeColumnEnsured = false;
let artAccessFeeColumnPromise: Promise<void> | null = null;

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

export async function ensureArtAccessFeeColumn(): Promise<void> {
  if (artAccessFeeColumnEnsured) return;
  if (artAccessFeeColumnPromise) return artAccessFeeColumnPromise;

  artAccessFeeColumnPromise = (async () => {
    try {
      await db.execute(
        sql.raw(`ALTER TABLE "clinic_settings" ADD COLUMN IF NOT EXISTS "default_art_access_fee" numeric(12, 2);`)
      );
      await db.execute(
        sql.raw(`UPDATE "clinic_settings" SET "default_art_access_fee" = COALESCE("default_consultation_fee", 1500) WHERE "default_art_access_fee" IS NULL;`)
      );
      await db.execute(
        sql.raw(`UPDATE "clinic_settings" SET "default_registration_fee" = 0 WHERE "default_registration_fee" IS DISTINCT FROM 0;`)
      );
      await db.execute(
        sql.raw(`ALTER TABLE "clinic_settings" ALTER COLUMN "default_art_access_fee" SET DEFAULT 1500;`)
      );
      artAccessFeeColumnEnsured = true;
    } finally {
      artAccessFeeColumnPromise = null;
    }
  })();

  return artAccessFeeColumnPromise;
}
