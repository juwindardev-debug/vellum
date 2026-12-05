# VELLUM — Neon Runtime Connection Verification Report

**Task:** Verify the live runtime connection using `DATABASE_URL` (role `vellum_runtime`, pooled endpoint).
**Mode:** **Read-only.** No source code, schema, role, migration, or data was changed. `.env.local` and `DATABASE_URL` were not modified. No credentials were printed (only host/user/db/sslmode metadata).
**Result:** ✅ **ALL CHECKS PASSED.** The runtime connection is verified against the `development` branch and is **ready for application use**.

---

## 1. Environment validation

| Check | Result | Detail (safe metadata only) |
|---|---|---|
| `DATABASE_URL` present in `.env.local` | **PASS** | — |
| Has password component | **PASS** | (not shown) |
| Username is `vellum_runtime` | **PASS** | `vellum_runtime` |
| Database is `neondb` | **PASS** | `neondb` |
| Hostname uses **pooled** endpoint (`-pooler`) | **PASS** | `ep-autumn-math-bd3he3zc-pooler.c-8.us-east-2.aws.neon.tech` |
| SSL enforced | **PASS** | `sslmode=require` |

## 2. Real connection test (via `DATABASE_URL`)

| Check | Result | Value |
|---|---|---|
| `current_user` | **PASS** | `vellum_runtime` |
| `session_user` | **PASS** | `vellum_runtime` |
| `current_database()` | **PASS** | `neondb` |
| `version()` | **PASS** | `PostgreSQL 18.7 (3190d2f)` |
| `neon.project_id` | **PASS** | `noisy-wave-22533058` (VELLUM) |
| `neon.branch_id` | **PASS** | **`br-dawn-lab-bd6630ff`** (development) |
| Not production | **PASS** | branch = `br-dawn-lab-bd6630ff` (the dev branch, not prod) |
| `neon.endpoint_id` | **PASS** | `ep-autumn-math-bd3he3zc` (matches pooled host) |
| `neon.compute_mode` | **PASS** | `primary` |
| Connection via **pooled** endpoint | **PASS** | host contains `-pooler` |
| SSL active on the wire | **PASS** | TLS handshake to pooled endpoint **TLSv1.3 / TLS_AES_256_GCM_SHA384**, certificate authorized |

> **Note on `pg_stat_ssl`:** the compute backend reports `ssl=false` and `inet_server_addr=::1` because **Neon terminates TLS at the pooler/proxy**; the client→pooler hop is encrypted (`@neondatabase/serverless` uses `wss://`, `sslmode=require`). Verified independently with a credential-free TLS handshake to the pooled endpoint (TLSv1.3, authorized). This is expected Neon architecture, not a security gap.

## 3. Security smoke test (connected **as** `vellum_runtime`)

| Check | Result | Detail |
|---|---|---|
| Session not superuser | **PASS** | `is_superuser = off` |
| Role not SUPERUSER | **PASS** | `rolsuper = false` |
| Role not BYPASSRLS | **PASS** | `rolbypassrls = false` |
| Not a direct member of `neon_superuser` | **PASS** | 0 memberships |
| Does not inherit `neon_superuser` | **PASS** | `pg_has_role(...,'USAGE') = false` |
| Is member of `vellum_app` | **PASS** | `pg_has_role(...,'MEMBER') = true` |
| Inherits `vellum_app` privileges | **PASS** | `USAGE = true` |
| Inherited SELECT on `legal_entities` works | **PASS** | — |
| Inherited INSERT on `audit_events` works | **PASS** | — |
| `audit_events` UPDATE not permitted (append-only) | **PASS** | denied |
| Cannot `SET ROLE vellum_app` (catalog) | **PASS** | `pg_has_role(...,'SET') = false` |
| Actual `SET ROLE vellum_app` blocked | **PASS** | SQLSTATE `42501`; session stays `vellum_runtime` |
| RLS ENABLED on 23 tables | **PASS** | 23 / 23 |
| RLS FORCED on 23 tables | **PASS** | 23 / 23 |
| RLS fail-closed with no workspace context | **PASS** | 0 rows |

## 4. Regression gates

| Command | Result |
|---|---|
| `pnpm lint` | **PASS** — 0 errors, 0 warnings |
| `pnpm typecheck` | **PASS** — exit 0 |
| `pnpm test:unit` | **PASS** — 44/44 |

Neon Auth–dependent tests were **not** run (authentication not yet configured), per instruction.

## 5. Branch verified

- **Project:** VELLUM (`noisy-wave-22533058`)
- **Branch:** **`br-dawn-lab-bd6630ff`** — the **development** branch (same branch used for the successful migrations `0000–0003` and runtime-role provisioning).
- **Not production.** Connection is through the **pooled** endpoint `ep-autumn-math-bd3he3zc-pooler…` with role `vellum_runtime`.

## 6. Readiness

**READY.** The pooled `DATABASE_URL` authenticates as the least-privilege `vellum_runtime` on the development branch over TLS, inherits exactly `vellum_app`'s intended privileges (with `audit_events` append-only enforced) and nothing more, cannot escalate (`SET ROLE` blocked, not SUPERUSER/BYPASSRLS, not `neon_superuser`), and RLS is enabled+forced on all 23 tables. The application can use this runtime connection.

**Remaining for full live auth integration (out of scope here):** enable Neon Auth on the `development` branch (`NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`) and run `pnpm verify:rls` / `pnpm test:live` to validate RLS through real authenticated user context.
