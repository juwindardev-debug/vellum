# VELLUM — Neon Runtime Role Provisioning Report

**Workstream:** WS4.1 — Neon runtime role provisioning (least privilege)
**Target:** Neon project `vellum`, branch **`development`** (production never touched)
**Baseline preserved:** Next.js 16.5.0 · React 19.3.1 · TypeScript strict · Tailwind v4 · pnpm 9.15.9 · Node 22.23.3
**Scope:** Provision `vellum_runtime` (LOGIN, least privilege), grant `vellum_app` membership, and validate. No migrations changed, no data changed, no RLS disabled, no `BYPASSRLS`, no production access, no credentials displayed.

---

## 1. Branch verification (proven, not assumed)

Branch identity was **not** inferred from the variable name. The live server was queried directly via `pg_settings`:

| Identifier | Value |
|---|---|
| `neon.project_id` | `noisy-wave-22533058` (project id for "vellum"; display name is console-only) |
| `neon.branch_id` | `br-dawn-lab-bd6630ff` |
| `neon.endpoint_id` | `ep-autumn-math-bd3he3zc` (matches the configured migration host) |
| `neon.compute_mode` | `primary` |
| `neon.tenant_id` | `e1559a488b69c882cd84a0b8fc729182` |

**Corroboration against the described development-state fingerprint:** live state matched exactly — 4 migrations recorded (`0000–0003`), 23 public tables, and `vellum_app` in the exact described configuration (LOGIN=false, INHERIT=true, all others false), `vellum_runtime` absent. This confirms the target is the intended pre-production development branch.

> **Residual limitation (transparent):** Mapping the opaque `branch_id` to the display name "development" (vs "production") requires the Neon **control plane** (Console/API key/CLI), none of which is present in this environment. Verification therefore combines (a) authoritative server-reported branch/endpoint identity and (b) an exact match to the development-state fingerprint. No `neonctl`, no API key, and no production endpoint was ever available or contacted. The connection string was read from `.env.local`; **no password or connection string was ever printed.**

## 2. Status — `vellum_runtime` provisioning

- **Pre-check:** role did **not** exist (`SELECT … FROM pg_roles` returned nothing) → created fresh (no duplicate, no blind modification of an existing role).
- **Result:** `vellum_runtime` created successfully.

| Attribute | Required | Actual |
|---|---|---|
| LOGIN | yes | **true** |
| INHERIT | yes | **true** |
| NOSUPERUSER | yes | **true** |
| NOCREATEDB | yes | **true** |
| NOCREATEROLE | yes | **true** |
| NOREPLICATION | yes | **true** |
| NOBYPASSRLS | yes | **true** |

- Created with the **full explicit attribute set in one atomic `CREATE ROLE`** (verified first that `CREATE ROLE … NOSUPERUSER …` is permitted for `neondb_owner`, even though a later `ALTER … NOSUPERUSER` is superuser-only).
- `vellum_app` was **not** changed to LOGIN — it remains **NOLOGIN**, **NOBYPASSRLS**.

### Password handling
- A random temporary password (32 chars, `crypto.randomBytes`, URL/SQL-safe) was supplied as **plaintext once via SQL** (Neon requirement), generated **in memory**, and **never** printed, logged, stored in a file, committed, or shown in chat.
- **Manual step required:** the initial temporary password is unknown to you and must be **reset in the Neon Console** before live use (see §6).

## 3. Membership configuration

Single intended grant:

| Granted role | Member | INHERIT | SET | ADMIN |
|---|---|---|---|---|
| `vellum_app` | `vellum_runtime` | **true** | **false** | **false** |

- Applied with version-correct syntax: `GRANT vellum_app TO vellum_runtime WITH INHERIT TRUE, SET FALSE, ADMIN FALSE` (verified via `pg_auth_members.inherit_option/set_option/admin_option`).
- **No** `neon_superuser` membership was granted. `pg_has_role('vellum_runtime','neon_superuser','USAGE')` = **false**.
- The natural bookkeeping edge **`neondb_owner` → `vellum_runtime`** exists (admin=true, inherit=false, set=false) — this is the standard creator/provisioner relationship (identical to the pre-existing `neondb_owner` → `vellum_app` edge) and is required so the owner can perform future management (e.g., password reset) via SQL. It conveys **no** data privileges (SET-role to `vellum_runtime` is false; RLS still applies).

## 4. Security & privilege audit — ALL PASS

Direct catalog validation (authoritative), all checks green:

**Role attributes:** LOGIN ✓ · INHERIT ✓ · NOSUPERUSER ✓ · NOCREATEDB ✓ · NOCREATEROLE ✓ · NOREPLICATION ✓ · NOBYPASSRLS ✓ · `vellum_app` still NOLOGIN + NOBYPASSRLS ✓.

**Membership/isolation:** member of `vellum_app` ✓ · inherits its privileges (USAGE) ✓ · **cannot `SET ROLE` to `vellum_app`** (`pg_has_role(...,'SET')`=false) ✓ · **not** member of `neon_superuser` ✓ · does not inherit `neon_superuser` ✓.

**Effective privileges (via inheritance only):**
- `legal_entities`: SELECT/INSERT/UPDATE/DELETE ✓
- `audit_events`: SELECT ✓, INSERT ✓, **UPDATE denied ✓, DELETE denied ✓, TRUNCATE denied ✓** (append-only enforced)
- `audit_events_seq_seq`: USAGE ✓
- **0 direct table grants** and **0 direct sequence grants** on `vellum_runtime` → privileges are **inherited only** (least privilege).

**RLS posture:** 23 public tables · **ENABLED 23/23** · **FORCED 23/23** (unchanged from before provisioning).

## 5. Testing — what was actually executed and passed

Using a temporary in-memory password (never stored/displayed):

**A. Real password LOGIN as `vellum_runtime` — PASS**
- Password authentication succeeds; `current_user`=`session_user`=`vellum_runtime`; session `is_superuser=off`.
- Inherited SELECT works but **RLS fails closed with no workspace context → 0 rows** (proves non-bypass + RLS active on a clean DB).
- `SET ROLE vellum_app` is **blocked** (permission denied) and the session stays `vellum_runtime`.

**B. Functional tenant-isolation (rolled-backed transaction; no data persisted) — PASS**
Executed as the `vellum_runtime` role (NOBYPASSRLS + FORCE RLS) against seeded workspaces A and B inside one transaction that was **fully rolled back**:
- No workspace context → **0 rows** (fail closed).
- Context = A → **only A rows visible** (workspaces + legal_entities isolated to A; B invisible).
- Cross-tenant insert into B under context A → **rejected with SQLSTATE 42501 "new row violates row-level security policy"** (proves true RLS WITH CHECK, deliberately with workspace B pre-existing so it is not a foreign-key error).
- Own-tenant insert into A → **allowed** (A then sees 2 rows: seed + own insert).
- `audit_events`: UPDATE **blocked**, DELETE **blocked**, INSERT **allowed** (append-only at the DB layer).
- After `ROLLBACK`: DB confirmed **still empty** (0 workspaces / legal_entities / audit_events) — **no data was created, changed, or left behind.**

> **Honest scope statement:** RLS was validated **functionally at the database layer** with the transaction-local context model (`set_config('app.workspace_id', …, true)`). It was **NOT** validated end-to-end through live authentication / real user identity — Neon Auth credentials and user sessions are not available in this environment. **No claim of "live auth + RLS with real user context" is made.**

> **Neon behavior note (operational finding):** on Neon, role/`GRANT` DDL is forwarded (`neon.forward_ddl=on`) and is **not** rolled back by a transaction `ROLLBACK`, whereas table-data INSERTs are. A temporary session-only grant was used to run the functional test and then explicitly reversed; the final state was re-verified clean and symmetric (see §7). This is why provisioning was done with explicit, idempotent DDL rather than relying on transaction rollback for role changes.

## 6. Manual actions you still must perform (Neon Console)

1. **Reset the `vellum_runtime` password** in the Neon Console → *Branches → development → Roles → `vellum_runtime` → Reset password*. The temp password was intentionally discarded and is not recoverable (correct behavior). ⚠️ Required before any live use.
2. **Assemble the runtime `DATABASE_URL`** using the **pooled** host and user `vellum_runtime` with the password from step 1, e.g. `postgresql://vellum_runtime:<pw>@<endpoint>-pooler.<region>.aws.neon.tech/neondb?sslmode=require&channel_binding=require`. Store it **only** in `.env.local` (never commit).
3. **Optionally confirm** in the Console that branch `development` shows role `vellum_runtime` = LOGIN, and `vellum_app` = No login.
4. *(When enabling Neon Auth — next phase)*: enable **Neon Auth** on the `development` branch, set `NEON_AUTH_BASE_URL` + `NEON_AUTH_COOKIE_SECRET` (≥ 32 chars) for build **and** runtime, and add your app origin as a trusted origin. (See `docs/NEON-MANUAL-SETUP.md`.)
5. Once credentials are set: run `pnpm verify:rls` and `pnpm test:live` with `DATABASE_URL` to complete the **live** (auth + user-context) RLS validation that is out of scope here.

## 7. Final state snapshot (verified)

- `vellum_runtime`: LOGIN ✓, INHERIT ✓, NOSUPERUSER ✓, NOCREATEDB ✓, NOCREATEROLE ✓, NOREPLICATION ✓, NOBYPASSRLS ✓.
- `vellum_app`: NOLOGIN ✓, NOBYPASSRLS ✓ (unchanged).
- Memberships: `vellum_app`→`vellum_runtime` (inherit T / set F / admin F) intended ✓; `neondb_owner`→`{vellum_app, vellum_runtime}` creator-admin edges (admin T / inherit F / set F) — symmetric & standard; `owner SET ROLE` into either role = **false**.
- `vellum_runtime` ∉ `neon_superuser` ✓.
- RLS ENABLED **23/23**, FORCED **23/23** ✓.
- Data: **0 rows** created/changed by this work (all test writes rolled back).

## 8. Regression gates (all green)

| Gate | Result |
|---|---|
| `pnpm lint` | PASS — 0 errors, 0 warnings |
| `pnpm typecheck` | PASS — exit 0 |
| `pnpm build` | PASS |
| `pnpm test:unit` | PASS — 44/44 |
| `pnpm audit` | PASS — no known vulnerabilities |

No application source or migration SQL was modified in this task; the E2E suite (75/75 in the prior task) is unaffected.

## 9. Readiness for live authentication integration

**READY (database side).** The least-privilege runtime identity `vellum_runtime` is provisioned, inherits exactly `vellum_app`'s intended DML (with `audit_events` append-only enforced) and nothing more, cannot escalate (`SET ROLE` denied, not SUPERUSER, not `neon_superuser`, no BYPASSRLS), and RLS is enabled+forced on all 23 tables — **functionally proven** to fail closed and to block cross-tenant access at the DB layer.

**Remaining before full live auth integration (not blockers for the next phase):**
1. **Reset `vellum_runtime` password in the Neon Console** and build the pooled `DATABASE_URL` (§6.1–6.2).
2. Enable **Neon Auth** on the `development` branch and set `NEON_AUTH_BASE_URL` / `NEON_AUTH_COOKIE_SECRET` for build + runtime.
3. Run `pnpm verify:rls` + `pnpm test:live` with the runtime `DATABASE_URL` to validate RLS **through real authentication/user context** (the one layer that could not be exercised here).
