import { sql } from 'drizzle-orm';
import { db } from './index.ts';

export interface RlsActorContext {
  id: string;
  role: string;
  department?: string | null;
}

const APP_ROLE_NAME = 'opd_app_user';

const ALL_RLS_TABLES = [
  'clinic_settings',
  'staff_users',
  'patients',
  'encounters',
  'vitals',
  'lab_tests',
  'prescriptions',
  'consultations',
  'inventory_items',
  'inventory_transfers',
  'invoices',
  'cashier_shifts',
  'financial_transactions',
  'staff_members',
  'recurring_expenses',
  'vendors',
  'vendor_quotes',
  'local_purchase_orders',
  'stocktake_records',
  'art_clients',
  'art_visits',
  'fp_clients',
  'fp_visits',
  'department_messages',
  'broadcast_announcements',
  'auth_sessions',
  'audit_logs',
] as const;

interface PolicyDef {
  table: (typeof ALL_RLS_TABLES)[number];
  name: string;
  cmd: 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE' | 'ALL';
  using?: string;
  withCheck?: string;
}

const UID = `NULLIF(current_setting('app.current_user_id', true), '')`;
const UROLE = `NULLIF(current_setting('app.current_user_role', true), '')`;

const CLINICAL_ROLES = `('admin', 'doctor', 'nurse', 'pharmacist', 'lab_tech')`;
const ALL_STAFF_ROLES = `('admin', 'doctor', 'nurse', 'pharmacist', 'lab_tech', 'billing')`;

const RLS_POLICIES: PolicyDef[] = [
  // Clinic settings: any authenticated staff can read; only admin can modify
  { table: 'clinic_settings', name: 'rls_clinic_settings_select', cmd: 'SELECT', using: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'clinic_settings', name: 'rls_clinic_settings_insert', cmd: 'INSERT', withCheck: `${UROLE} = 'admin'` },
  { table: 'clinic_settings', name: 'rls_clinic_settings_update', cmd: 'UPDATE', using: `${UROLE} = 'admin'`, withCheck: `${UROLE} = 'admin'` },
  { table: 'clinic_settings', name: 'rls_clinic_settings_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  // Staff users: authenticated users can read directory; admin manages all; user can update own record
  { table: 'staff_users', name: 'rls_staff_users_select', cmd: 'SELECT', using: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'staff_users', name: 'rls_staff_users_insert', cmd: 'INSERT', withCheck: `${UROLE} = 'admin'` },
  {
    table: 'staff_users',
    name: 'rls_staff_users_update',
    cmd: 'UPDATE',
    using: `${UROLE} = 'admin' OR id = ${UID}`,
    withCheck: `${UROLE} = 'admin' OR id = ${UID}`,
  },
  { table: 'staff_users', name: 'rls_staff_users_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  // Patients & Encounters: all active OPD staff can read/create/update; only admin can delete
  { table: 'patients', name: 'rls_patients_select', cmd: 'SELECT', using: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'patients', name: 'rls_patients_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'patients', name: 'rls_patients_update', cmd: 'UPDATE', using: `${UROLE} IN ${ALL_STAFF_ROLES}`, withCheck: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'patients', name: 'rls_patients_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  { table: 'encounters', name: 'rls_encounters_select', cmd: 'SELECT', using: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'encounters', name: 'rls_encounters_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'encounters', name: 'rls_encounters_update', cmd: 'UPDATE', using: `${UROLE} IN ${ALL_STAFF_ROLES}`, withCheck: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'encounters', name: 'rls_encounters_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  // Vitals: clinical roles read; nurse/doctor/admin write
  { table: 'vitals', name: 'rls_vitals_select', cmd: 'SELECT', using: `${UROLE} IN ${CLINICAL_ROLES}` },
  { table: 'vitals', name: 'rls_vitals_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'doctor', 'nurse')` },
  { table: 'vitals', name: 'rls_vitals_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'doctor', 'nurse')`, withCheck: `${UROLE} IN ('admin', 'doctor', 'nurse')` },
  { table: 'vitals', name: 'rls_vitals_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  // Consultations: clinical roles read; doctor/admin write
  { table: 'consultations', name: 'rls_consultations_select', cmd: 'SELECT', using: `${UROLE} IN ${CLINICAL_ROLES}` },
  { table: 'consultations', name: 'rls_consultations_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'doctor')` },
  { table: 'consultations', name: 'rls_consultations_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'doctor')`, withCheck: `${UROLE} IN ('admin', 'doctor')` },
  { table: 'consultations', name: 'rls_consultations_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  // Lab tests: clinical roles read; doctor/lab_tech/nurse/admin write
  { table: 'lab_tests', name: 'rls_lab_tests_select', cmd: 'SELECT', using: `${UROLE} IN ${CLINICAL_ROLES}` },
  { table: 'lab_tests', name: 'rls_lab_tests_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'doctor', 'lab_tech', 'nurse')` },
  { table: 'lab_tests', name: 'rls_lab_tests_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'doctor', 'lab_tech', 'nurse')`, withCheck: `${UROLE} IN ('admin', 'doctor', 'lab_tech', 'nurse')` },
  { table: 'lab_tests', name: 'rls_lab_tests_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  // Prescriptions: clinical + billing read & OTC/invoice linking write; admin delete
  { table: 'prescriptions', name: 'rls_prescriptions_select', cmd: 'SELECT', using: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'prescriptions', name: 'rls_prescriptions_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'doctor', 'pharmacist', 'nurse', 'billing')` },
  { table: 'prescriptions', name: 'rls_prescriptions_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'doctor', 'pharmacist', 'nurse', 'billing')`, withCheck: `${UROLE} IN ('admin', 'doctor', 'pharmacist', 'nurse', 'billing')` },
  { table: 'prescriptions', name: 'rls_prescriptions_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  // Sensitive HIV/ART records: strictly clinical roles (denied to billing)
  { table: 'art_clients', name: 'rls_art_clients_select', cmd: 'SELECT', using: `${UROLE} IN ${CLINICAL_ROLES}` },
  { table: 'art_clients', name: 'rls_art_clients_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'doctor', 'nurse', 'pharmacist')` },
  { table: 'art_clients', name: 'rls_art_clients_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'doctor', 'nurse', 'pharmacist')`, withCheck: `${UROLE} IN ('admin', 'doctor', 'nurse', 'pharmacist')` },
  { table: 'art_clients', name: 'rls_art_clients_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  { table: 'art_visits', name: 'rls_art_visits_select', cmd: 'SELECT', using: `${UROLE} IN ${CLINICAL_ROLES}` },
  { table: 'art_visits', name: 'rls_art_visits_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'doctor', 'nurse', 'pharmacist')` },
  { table: 'art_visits', name: 'rls_art_visits_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'doctor', 'nurse', 'pharmacist')`, withCheck: `${UROLE} IN ('admin', 'doctor', 'nurse', 'pharmacist')` },
  { table: 'art_visits', name: 'rls_art_visits_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  // Sensitive Family Planning records: clinical roles (denied to billing & lab_tech)
  { table: 'fp_clients', name: 'rls_fp_clients_select', cmd: 'SELECT', using: `${UROLE} IN ('admin', 'doctor', 'nurse', 'pharmacist')` },
  { table: 'fp_clients', name: 'rls_fp_clients_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'doctor', 'nurse', 'pharmacist')` },
  { table: 'fp_clients', name: 'rls_fp_clients_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'doctor', 'nurse', 'pharmacist')`, withCheck: `${UROLE} IN ('admin', 'doctor', 'nurse', 'pharmacist')` },
  { table: 'fp_clients', name: 'rls_fp_clients_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  { table: 'fp_visits', name: 'rls_fp_visits_select', cmd: 'SELECT', using: `${UROLE} IN ('admin', 'doctor', 'nurse', 'pharmacist')` },
  { table: 'fp_visits', name: 'rls_fp_visits_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'doctor', 'nurse', 'pharmacist')` },
  { table: 'fp_visits', name: 'rls_fp_visits_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'doctor', 'nurse', 'pharmacist')`, withCheck: `${UROLE} IN ('admin', 'doctor', 'nurse', 'pharmacist')` },
  { table: 'fp_visits', name: 'rls_fp_visits_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  // Inventory & Transfers
  { table: 'inventory_items', name: 'rls_inventory_items_select', cmd: 'SELECT', using: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'inventory_items', name: 'rls_inventory_items_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'pharmacist', 'lab_tech', 'doctor', 'nurse')` },
  { table: 'inventory_items', name: 'rls_inventory_items_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'pharmacist', 'lab_tech', 'doctor', 'nurse')`, withCheck: `${UROLE} IN ('admin', 'pharmacist', 'lab_tech', 'doctor', 'nurse')` },
  { table: 'inventory_items', name: 'rls_inventory_items_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  { table: 'inventory_transfers', name: 'rls_inventory_transfers_select', cmd: 'SELECT', using: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'inventory_transfers', name: 'rls_inventory_transfers_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'pharmacist')` },
  { table: 'inventory_transfers', name: 'rls_inventory_transfers_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'pharmacist')`, withCheck: `${UROLE} IN ('admin', 'pharmacist')` },
  { table: 'inventory_transfers', name: 'rls_inventory_transfers_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  // Invoices: all staff can read/create/update (point-of-care billing); only admin can delete
  { table: 'invoices', name: 'rls_invoices_select', cmd: 'SELECT', using: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'invoices', name: 'rls_invoices_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'invoices', name: 'rls_invoices_update', cmd: 'UPDATE', using: `${UROLE} IN ${ALL_STAFF_ROLES}`, withCheck: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'invoices', name: 'rls_invoices_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  // Financial Ledger & Payroll: restricted to admin and billing (with nurse/pharmacist POS inserts)
  { table: 'financial_transactions', name: 'rls_financial_tx_select', cmd: 'SELECT', using: `${UROLE} IN ('admin', 'billing')` },
  { table: 'financial_transactions', name: 'rls_financial_tx_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'billing', 'pharmacist', 'nurse')` },
  { table: 'financial_transactions', name: 'rls_financial_tx_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'billing')`, withCheck: `${UROLE} IN ('admin', 'billing')` },
  { table: 'financial_transactions', name: 'rls_financial_tx_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  { table: 'cashier_shifts', name: 'rls_cashier_shifts_select', cmd: 'SELECT', using: `${UROLE} IN ('admin', 'billing')` },
  { table: 'cashier_shifts', name: 'rls_cashier_shifts_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'billing')` },
  { table: 'cashier_shifts', name: 'rls_cashier_shifts_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'billing')`, withCheck: `${UROLE} IN ('admin', 'billing')` },
  { table: 'cashier_shifts', name: 'rls_cashier_shifts_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  { table: 'recurring_expenses', name: 'rls_recurring_expenses_select', cmd: 'SELECT', using: `${UROLE} IN ('admin', 'billing')` },
  { table: 'recurring_expenses', name: 'rls_recurring_expenses_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'billing')` },
  { table: 'recurring_expenses', name: 'rls_recurring_expenses_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'billing')`, withCheck: `${UROLE} IN ('admin', 'billing')` },
  { table: 'recurring_expenses', name: 'rls_recurring_expenses_delete', cmd: 'DELETE', using: `${UROLE} IN ('admin', 'billing')` },

  { table: 'staff_members', name: 'rls_staff_members_select', cmd: 'SELECT', using: `${UROLE} IN ('admin', 'billing')` },
  { table: 'staff_members', name: 'rls_staff_members_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'billing')` },
  { table: 'staff_members', name: 'rls_staff_members_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'billing')`, withCheck: `${UROLE} IN ('admin', 'billing')` },
  { table: 'staff_members', name: 'rls_staff_members_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  // Procurement & Stocktakes: admin, pharmacist, billing
  { table: 'vendors', name: 'rls_vendors_select', cmd: 'SELECT', using: `${UROLE} IN ('admin', 'pharmacist', 'billing')` },
  { table: 'vendors', name: 'rls_vendors_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'pharmacist')` },
  { table: 'vendors', name: 'rls_vendors_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'pharmacist')`, withCheck: `${UROLE} IN ('admin', 'pharmacist')` },
  { table: 'vendors', name: 'rls_vendors_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  { table: 'vendor_quotes', name: 'rls_vendor_quotes_select', cmd: 'SELECT', using: `${UROLE} IN ('admin', 'pharmacist', 'billing')` },
  { table: 'vendor_quotes', name: 'rls_vendor_quotes_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'pharmacist')` },
  { table: 'vendor_quotes', name: 'rls_vendor_quotes_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'pharmacist')`, withCheck: `${UROLE} IN ('admin', 'pharmacist')` },
  { table: 'vendor_quotes', name: 'rls_vendor_quotes_delete', cmd: 'DELETE', using: `${UROLE} IN ('admin', 'pharmacist')` },

  { table: 'local_purchase_orders', name: 'rls_lpos_select', cmd: 'SELECT', using: `${UROLE} IN ('admin', 'pharmacist', 'billing')` },
  { table: 'local_purchase_orders', name: 'rls_lpos_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'pharmacist', 'billing')` },
  { table: 'local_purchase_orders', name: 'rls_lpos_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'pharmacist', 'billing')`, withCheck: `${UROLE} IN ('admin', 'pharmacist', 'billing')` },
  { table: 'local_purchase_orders', name: 'rls_lpos_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  { table: 'stocktake_records', name: 'rls_stocktake_select', cmd: 'SELECT', using: `${UROLE} IN ('admin', 'pharmacist')` },
  { table: 'stocktake_records', name: 'rls_stocktake_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ('admin', 'pharmacist')` },
  { table: 'stocktake_records', name: 'rls_stocktake_update', cmd: 'UPDATE', using: `${UROLE} IN ('admin', 'pharmacist')`, withCheck: `${UROLE} IN ('admin', 'pharmacist')` },
  { table: 'stocktake_records', name: 'rls_stocktake_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  // Department Messages: true row-level privacy for direct messages
  {
    table: 'department_messages',
    name: 'rls_messages_select',
    cmd: 'SELECT',
    using: `${UROLE} = 'admin' OR recipient_staff_id IS NULL OR recipient_staff_id = '' OR sender_id = ${UID} OR recipient_staff_id = ${UID}`,
  },
  {
    table: 'department_messages',
    name: 'rls_messages_insert',
    cmd: 'INSERT',
    withCheck: `${UROLE} IN ${ALL_STAFF_ROLES} AND sender_id = ${UID}`,
  },
  {
    table: 'department_messages',
    name: 'rls_messages_update',
    cmd: 'UPDATE',
    using: `${UROLE} = 'admin' OR recipient_staff_id IS NULL OR recipient_staff_id = '' OR sender_id = ${UID} OR recipient_staff_id = ${UID}`,
    withCheck: `${UROLE} = 'admin' OR recipient_staff_id IS NULL OR recipient_staff_id = '' OR sender_id = ${UID} OR recipient_staff_id = ${UID}`,
  },
  {
    table: 'department_messages',
    name: 'rls_messages_delete',
    cmd: 'DELETE',
    using: `${UROLE} = 'admin' OR sender_id = ${UID}`,
  },

  // Broadcast Announcements
  { table: 'broadcast_announcements', name: 'rls_announcements_select', cmd: 'SELECT', using: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'broadcast_announcements', name: 'rls_announcements_insert', cmd: 'INSERT', withCheck: `${UROLE} IN ${ALL_STAFF_ROLES}` },
  { table: 'broadcast_announcements', name: 'rls_announcements_update', cmd: 'UPDATE', using: `${UROLE} = 'admin'`, withCheck: `${UROLE} = 'admin'` },
  { table: 'broadcast_announcements', name: 'rls_announcements_delete', cmd: 'DELETE', using: `${UROLE} = 'admin'` },

  // Auth sessions: users manage only their own sessions; admin can inspect/revoke all
  {
    table: 'auth_sessions',
    name: 'rls_auth_sessions_all',
    cmd: 'ALL',
    using: `${UROLE} = 'admin' OR user_id = ${UID}`,
    withCheck: `${UROLE} = 'admin' OR user_id = ${UID}`,
  },

  // Audit logs: append-only (admin reads; authenticated actors insert; nobody updates/deletes)
  { table: 'audit_logs', name: 'rls_audit_logs_select', cmd: 'SELECT', using: `${UROLE} = 'admin'` },
  { table: 'audit_logs', name: 'rls_audit_logs_insert', cmd: 'INSERT', withCheck: `${UID} IS NOT NULL` },
];

let rlsInitialized = false;
let rlsRoleEnabled = false;
let rlsInitPromise: Promise<void> | null = null;

/**
 * Ensures the non-superuser NOBYPASSRLS database role and all PostgreSQL RLS
 * policies are configured when the active database user has DDL & ownership privileges.
 * When running under a managed non-owner data role (such as Cloud SQL's runtime user),
 * skips DDL cleanly without triggering failed queries and relies on transaction-scoped
 * session context plus application-layer RBAC.
 */
export async function ensurePostgresRls(): Promise<void> {
  if (rlsInitialized) return;
  if (rlsInitPromise) return rlsInitPromise;

  rlsInitPromise = (async () => {
    try {
      const privRes = await db.execute(sql.raw(`
        SELECT
          r.rolsuper AS is_super,
          r.rolcreaterole AS can_create_role,
          EXISTS (
            SELECT 1
            FROM pg_tables t
            WHERE t.schemaname = 'public'
              AND t.tablename = 'clinic_settings'
              AND t.tableowner = current_user
          ) AS owns_tables,
          EXISTS (
            SELECT 1
            FROM pg_roles app_r
            WHERE app_r.rolname = '${APP_ROLE_NAME}'
              AND pg_has_role(current_user, app_r.oid, 'MEMBER')
          ) AS can_assume_app_role
        FROM pg_roles r
        WHERE r.rolname = current_user
        LIMIT 1;
      `));

      const row = (privRes.rows?.[0] || {}) as {
        is_super?: boolean;
        can_create_role?: boolean;
        owns_tables?: boolean;
        can_assume_app_role?: boolean;
      };

      const canRunRlsDdl = Boolean(row.is_super || (row.can_create_role && row.owns_tables));

      if (!canRunRlsDdl) {
        rlsRoleEnabled = Boolean(row.can_assume_app_role);
        rlsInitialized = true;
        return;
      }

      await db.execute(sql.raw(`
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${APP_ROLE_NAME}') THEN
            CREATE ROLE ${APP_ROLE_NAME} NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
          ELSE
            ALTER ROLE ${APP_ROLE_NAME} NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
          END IF;
        END
        $$;
      `));

      await db.execute(sql.raw(`GRANT USAGE ON SCHEMA public TO ${APP_ROLE_NAME};`));
      await db.execute(sql.raw(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${APP_ROLE_NAME};`));

      for (const table of ALL_RLS_TABLES) {
        await db.execute(sql.raw(`ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY;`));
        await db.execute(sql.raw(`ALTER TABLE "${table}" FORCE ROW LEVEL SECURITY;`));
      }

      for (const p of RLS_POLICIES) {
        await db.execute(sql.raw(`DROP POLICY IF EXISTS "${p.name}" ON "${p.table}";`));
        const usingClause = p.using ? ` USING (${p.using})` : '';
        const checkClause = p.withCheck ? ` WITH CHECK (${p.withCheck})` : '';
        await db.execute(
          sql.raw(`CREATE POLICY "${p.name}" ON "${p.table}" FOR ${p.cmd} TO ${APP_ROLE_NAME}${usingClause}${checkClause};`)
        );
      }

      rlsRoleEnabled = true;
      rlsInitialized = true;
      console.log(`PostgreSQL Row Level Security active on ${ALL_RLS_TABLES.length} tables (${RLS_POLICIES.length} policies enforced under role ${APP_ROLE_NAME}).`);
    } catch (err: any) {
      rlsInitialized = true;
      rlsRoleEnabled = false;
      console.error('PostgreSQL RLS inspection error:', err?.message || err);
    } finally {
      rlsInitPromise = null;
    }
  })();

  return rlsInitPromise;
}

/**
 * Executes a callback inside a PostgreSQL transaction bound to the authenticated
 * user's RLS identity and role.
 */
export async function withRlsContext<T>(
  actor: RlsActorContext,
  fn: (tx: typeof db) => Promise<T>
): Promise<T> {
  if (!rlsInitialized) {
    await ensurePostgresRls();
  }

  return await db.transaction(async (tx) => {
    await tx.execute(sql`
      SELECT
        set_config('app.current_user_id', ${actor.id}, true),
        set_config('app.current_user_role', ${actor.role}, true),
        set_config('app.current_user_dept', ${actor.department || ''}, true)
    `);
    if (rlsRoleEnabled) {
      await tx.execute(sql.raw(`SET LOCAL ROLE ${APP_ROLE_NAME}`));
    }
    return await fn(tx as unknown as typeof db);
  });
}

/**
 * Returns live PostgreSQL RLS enforcement metrics for the admin security panel.
 */
export async function getRlsStatus() {
  const tablesRes = await db.execute(sql.raw(`
    SELECT
      c.relname AS table_name,
      c.relrowsecurity AS rls_enabled,
      c.relforcerowsecurity AS rls_forced
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
    ORDER BY c.relname;
  `));

  const policiesRes = await db.execute(sql.raw(`
    SELECT COUNT(*)::int AS policy_count
    FROM pg_policies
    WHERE schemaname = 'public';
  `));

  let roleRow: any = null;
  try {
    const roleRes = await db.execute(sql.raw(`
      SELECT rolname, rolsuper, rolbypassrls
      FROM pg_roles
      WHERE rolname = '${APP_ROLE_NAME}';
    `));
    roleRow = roleRes.rows?.[0] || null;
  } catch {
    roleRow = null;
  }

  const tableRows = (tablesRes.rows || []) as Array<{
    table_name: string;
    rls_enabled: boolean;
    rls_forced: boolean;
  }>;

  return {
    role: roleRow,
    totalTables: tableRows.length,
    rlsEnabledTables: tableRows.filter((t) => t.rls_enabled && t.rls_forced).length,
    policyCount: Number((policiesRes.rows?.[0] as any)?.policy_count || 0),
    tables: tableRows,
  };
}
