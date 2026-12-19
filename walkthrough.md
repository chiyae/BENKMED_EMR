# Security Summary

**Reviewed Files**: 31 server, database, auth, and frontend files (`server.ts`, `src/server/*`, `src/lib/*`, `src/db/*`, `src/App.tsx`, and primary clinical/admin modules) + `bun audit` dependency scan
**Issues Resolved**: 11

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Legacy Plaintext Password Fallback | `src/lib/auth.ts` | 15 | `verifyPassword` accepted a legacy plaintext match whenever a stored password was not formatted as a bcrypt hash. | High | Fixed | Removed plaintext comparison so only valid bcrypt hashes can authenticate. |
| Hardcoded Default Admin Seed | `src/server/routes/authRoutes.ts` | 50 | When `staff_users` was empty, login automatically seeded a predictable default administrator account and password. | Critical | Fixed | Replaced automatic seeding with an optional `ADMIN_BOOTSTRAP_PASSWORD` environment configuration or an explicit `403` directing staff to complete first-time setup. |
| Self-Provisioned Firebase Staff Accounts | `src/db/users.ts` | 31 | Any external Firebase user who signed in was automatically provisioned as an active clinical `nurse` (or `admin`), bypassing invitation controls. | Critical | Fixed | Restricted Firebase sign-in to pre-registered staff accounts (`firebaseUid` or matching staff `email`), returning an uninvited access error (`403`) once the clinic is configured. |
| Firebase JWT Bearer Parsing | `src/lib/security.ts` | 193 | `extractBearerToken` only accepted 64-character hex tokens, causing Firebase JWT tokens to be dropped during server session checks. | Medium | Fixed | Updated `extractBearerToken` to accept both 64-character session tokens and valid three-segment JWT bearer tokens. |
| Self-Password Check Bypass for Admins | `src/server/routes/authRoutes.ts` | 480 | `/api/auth/change-password` skipped current-password verification whenever the caller held the `admin` role—even when changing their own password on an unlocked terminal. | Medium | Fixed | Changed the check to `if (isSelf \|\| !isAdmin)` so any user changing their own password must verify `currentPassword`. |
| Mass Assignment & Unverified Message/Ledger Edits | `src/server/routes/entityRoutes.ts` | 46 | `/api/entity/:entityName` passed arbitrary request body keys straight into Drizzle inserts/updates and trusted client-supplied message senders, announcement authors, invoice void/claim states, and ledger edits. | High | Fixed | Added Drizzle `getTableColumns` allowlisting, stripped password fields, bound `department_messages` and `broadcast_announcements` author fields to `req.authUser`, limited non-senders to `readBy` updates, and locked invoice voids, claim adjudication, and ledger/announcement edits to authorized roles. |
| Unallowlisted Clinic Settings Updates | `src/server/routes/clinicRoutes.ts` | 121 | `POST /api/clinic-settings` spread `req.body` directly into the database update. | Medium | Fixed | Filtered incoming payloads strictly against `clinic_settings` schema columns (excluding `id` and `updatedAt`). |
| Client-Spoofable IP Rate Limit & Partial Factory Reset | `server.ts`, `src/server/routes/clinicRoutes.ts` | 14, 269 | The server read raw `X-Forwarded-For` headers without `trust proxy`, allowing login rate-limit spoofing; `/api/reset-all` ran deletes outside a transaction and left `staff_users` and `auth_sessions` intact. | Medium | Fixed | Enabled `app.set('trust proxy', 1)` with `req.ip`, wrapped factory reset inside `db.transaction(...)`, and cleared `staff_users`, `auth_sessions`, and the session cookie. |
| Browser Storage Auth Token & Stale PHI on Logout | `src/lib/api.ts`, `src/server/middleware.ts`, `src/App.tsx` | 3, 26, 576 | Session tokens were stored in `sessionStorage`, and clinical `opd_*` records remained cached in `localStorage` and React memory after logout on shared clinic workstations. | High | Fixed | Switched to `HttpOnly` session cookies (with CSRF origin/header protection) plus in-memory bearer token, cleared `opd_*` PHI keys and clinical state on logout, and guarded local persistence effects behind an active signed-in session. |
| Unauthenticated PHI Cache Hydration | `src/App.tsx` | 564 | `App` initially hydrated `currentUser` and `staffUsers` directly from `localStorage` without waiting for server session verification. | High | Fixed | Removed `localStorage` identity hydration and verified the active user exclusively against `/api/auth/session` on startup. |
| Raw Style Injection Pattern | `src/components/PatientStickerModal.tsx` | — | Print styling used a raw HTML string attribute (`dangerouslySetInnerHTML`) inside `<style>`. | Low | Fixed | Replaced with standard safe JSX text content inside `<style>`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Password Hashing | `src/lib/auth.ts` | Staff passwords are stored and verified exclusively with salted `bcryptjs` (cost factor 10). |
| Session Lifecycle & Storage | `src/lib/security.ts`, `src/server/middleware.ts` | Server sessions store only SHA-256 token hashes in PostgreSQL with sliding 15-minute idle and 12-hour absolute timeouts, delivered via `HttpOnly` cookies with `X-Requested-With` / origin checks on mutations. |
| Brute-Force Protection | `src/lib/security.ts`, `src/server/routes/authRoutes.ts` | Dual-key IP + progressive account lockout (`checkLoginRateLimit`) paired with constant-time dummy bcrypt checks for unknown identifiers. |
| Parameterized Database Access | `src/server/routes/entityRoutes.ts`, `src/server/routes/clinicRoutes.ts` | All data reads and mutations use Drizzle ORM parameterized builders with role-based ACLs (`canAccessEntity`) and audit logging (`audit_logs`). |
| Row-Level Isolation Design | `src/db/rls.ts` | Wraps authenticated queries in `withRlsContext` setting transaction-local actor ID/role variables (`set_config(..., true)`) and enforcing PostgreSQL policies under `NOBYPASSRLS` role `opd_app_user` when database ownership allows DDL. |
| Security Response Headers | `server.ts` | Applies `X-Content-Type-Options: nosniff`, `Referrer-Policy`, restrictive `Permissions-Policy`, and `X-Frame-Options: DENY` + `Cache-Control: no-store` on `/api/*` endpoints. |

---

## PoC Verification

### 1. Predictable Default Admin Seed & Plaintext Password Fallback
#### Summary
| Field | Value |
|---|---|
| Issue Type | Hardcoded Default Credentials & Weak Password Verification |
| Impact | Critical |
| Affected File | `src/server/routes/authRoutes.ts:50`, `src/lib/auth.ts:15` |
| Test Scenario | `POST /api/auth/login` with `{"identifier": "Kasinja", "password": "<legacy-default>"}` on an empty database |

#### How It Was Fixed
Removed the automatic creation of a default `'Kasinja'` admin user during login and removed plaintext equality fallback in `verifyPassword`. Empty instances now require first-time setup (`/api/onboarding/complete`) or an explicit `ADMIN_BOOTSTRAP_PASSWORD` environment variable.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Login payload reaches `/api/auth/login` at `src/server/routes/authRoutes.ts:203` | Enters login handler |
| 2 | `ensureEnvBootstrapAdminIfEmpty()` checks `staff_users` and `process.env.ADMIN_BOOTSTRAP_PASSWORD` at `src/server/routes/authRoutes.ts:50-57` | Returns `false` when unconfigured |
| 3 | Route returns HTTP `403` prompting clinic setup at `src/server/routes/authRoutes.ts:237-241` (and `verifyPassword` rejects non-bcrypt strings at `src/lib/auth.ts:22-24`) | **Handled Safely** |

#### Conclusion
**Fix Verified** - No hardcoded default password or legacy plaintext password can ever authenticate against the clinic portal.

---

### 2. Uninvited Firebase Account Auto-Provisioning
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unrestricted Self-Registration Privilege Escalation |
| Impact | Critical |
| Affected File | `src/db/users.ts:31`, `src/server/middleware.ts:109` |
| Test Scenario | Sign in with an external Firebase account (`outsider@example.com`) bearing a valid Firebase ID token on an already-configured clinic |

#### How It Was Fixed
`syncFirebaseStaffUser` now matches incoming Firebase users strictly against existing `staff_users` rows by `firebaseUid` or staff `email`. Once any staff user exists or the clinic is configured, uninvited users are flagged with `isUninvited: true` and blocked from accessing routes or receiving clinical roles.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `Authorization: Bearer <firebase-jwt>` arrives at `requireAuth` (`src/server/middleware.ts:101`) or `/api/auth/firebase` | Token verified with Firebase Admin |
| 2 | `syncFirebaseStaffUser` checks `allStaff` and `clinic_settings` at `src/db/users.ts:27-41` | Returns `{ isUninvited: true, staffUser: null }` |
| 3 | Middleware rejects with HTTP `403` (`ACCOUNT_UNINVITED`) at `src/server/middleware.ts:109-115` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Uninvited third-party accounts cannot self-provision clinical or administrative access after clinic setup.

---

### 3. Arbitrary Column Overwrites & Unauthorized Message / Financial Ledger Tampering
#### Summary
| Field | Value |
|---|---|
| Issue Type | Mass Assignment & Missing Ownership / Role Checks |
| Impact | High |
| Affected File | `src/server/routes/entityRoutes.ts:46-212` |
| Test Scenario | `POST /api/entity/department_messages` signed in as `nurse` impersonating `"senderId": "STF-DOC-01"`, or `POST /api/entity/invoices` attempting to set `"claimStatus": "settled"` or `"status": "voided"` |

#### How It Was Fixed
Added `filterToSchemaColumns` backed by Drizzle `getTableColumns(table)`, stripped client-supplied password hashes, overwrote message/announcement sender metadata with `req.authUser` on creation, restricted non-sender message edits strictly to `readBy`, and blocked non-billing/non-admin roles from voiding invoices, adjudicating claims, or modifying existing ledger entries and broadcasts.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Payload arrives at `POST /api/entity/:entityName` (`src/server/routes/entityRoutes.ts:101`) | Role passes initial entity check |
| 2 | `filterToSchemaColumns` (`src/server/routes/entityRoutes.ts:46-55`) strips unknown properties; sender fields are pinned to `req.authUser` (`lines 148-158`); invoice void/claim adjudication checks `isFinanceOrAdmin` (`lines 163-167`) | Unknown fields stripped; impersonation overwritten; restricted invoice transitions blocked |
| 3 | Existing row ownership/role guards execute inside `withRlsContext` (`src/server/routes/entityRoutes.ts:174-196`) | Returns HTTP `403` for unauthorized ledger/broadcast/private-message updates (**Handled Safely**) |

#### Conclusion
**Fix Verified** - Attackers cannot inject unallowlisted columns, spoof clinical message senders, alter other staff members' messages, or adjudicate claims/void invoices without billing or admin authorization.

---

### 4. Admin Self-Password Change Bypass & Stale Client Session / PHI Persistence
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Current-Password Check & Shared-Terminal PHI Exposure |
| Impact | High |
| Affected File | `src/server/routes/authRoutes.ts:480`, `src/lib/api.ts:3`, `src/App.tsx:610-677` |
| Test Scenario | Call `POST /api/auth/change-password` targeting own admin ID with no `currentPassword`, or inspect `localStorage`/`sessionStorage` after a clinician clicks Sign Out on a shared reception computer |

#### How It Was Fixed
Updated `/api/auth/change-password` to require `currentPassword` whenever `isSelf || !isAdmin`, moved session authentication to `HttpOnly` cookies paired with JS memory tokens, removed `localStorage` identity hydration, cleared all `opd_*` PHI keys and in-memory clinical state arrays on logout, and guarded client cache writes behind an active signed-in session.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Self-password change arrives at `src/server/routes/authRoutes.ts:444` without `currentPassword` | `isSelf` triggers `if (isSelf \|\| !isAdmin)` at line 480 and returns HTTP `400` |
| 2 | User signs out or hits idle timeout in `src/App.tsx:638-677` | `clearAuthToken()`, `clearCachedClinicData()`, `resetInMemoryClinicalState()`, and `POST /api/auth/logout` clear server cookie + DB session + browser PHI |
| 3 | Persistence `useEffect` hooks in `src/App.tsx:1080` & `src/App.tsx:1121` check `if (!currentUser) return;` | **Handled Safely** — no PHI or bearer token remains written to browser storage after logout |

#### Conclusion
**Fix Verified** - Self-password changes enforce current-password proof, and shared workstations purge auth tokens and patient records upon sign-out.
