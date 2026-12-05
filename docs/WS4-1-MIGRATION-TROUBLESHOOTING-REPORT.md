# VELLUM — WS4.1 Migration Troubleshooting Report

**Workstream:** WS4.1 — Neon live migration bring-up (development branch only)
**Baseline preserved:** Next.js 16.5.0 · React 19.3.1 · TypeScript strict · Tailwind v4 · pnpm 9.15.9 · Node 22.23.3.
**Scope:** Fix `pnpm db:migrate` against the live Neon **development** branch and verify migrations `0000`–`0003` + DB security objects. No seed, no auth live wiring, no storage, no WS5, no deploy.
**Headline status:** ✅ **RESOLVED.** `pnpm db:migrate` now succeeds against Neon. All 4 migrations are recorded, 23 tables exist, RLS is **enabled and forced on all 23**, the append-only audit trigger is present, and the `vellum_app` runtime role is least-privilege. All baseline gates remain green.

---

## 1. Environment & target (no secrets)

| Item | Value |
|---|---|
| Role | `neondb_owner` (schema/migration owner) |
| Database | `neondb` |
| Host | `ep-autumn-math-bd3he3zc.c-8.us-east-2.aws.neon.tech` (direct / non-pooled) |
| Params | `sslmode=require&channel_binding=require` |
| Server version | PostgreSQL 18.7 |
| Secret location | `DATABASE_MIGRATION_URL` in `.env.local` (never printed; only host/db/role shown) |

`neondb_owner` capabilities observed directly from `pg_roles`: `rolsuper=false`, `rolcreaterole=true`, `rolbypassrls=true`.

## 2. Symptom

`pnpm db:migrate` (`drizzle-kit migrate --config=drizzle.config.ts`) failed with a spinner, a benign `@neondatabase/serverless … websocket` warning, and **exit code 1** — **without surfacing the real PostgreSQL error**. drizzle-kit swallows the underlying database exception behind its progress spinner, which is why the failure looked opaque.

## 3. Diagnostic methodology (read-only, temporary scripts — since removed)

1. **Driver connectivity proven.** Connected via `@neondatabase/serverless` both **without** an explicit `ws` constructor (Node 22 native WebSocket) and **with** the `ws` package. Both succeeded → **the websocket warning is not the root cause**; it is expected for the serverless driver and harmless on Neon.
2. **DB state inspection.** `drizzle.__drizzle_migrations` existed but held **0 rows**; `public` had **0** base tables and **0** enum types → nothing had been partially applied, so a clean re-run was safe (no duplicate-apply risk).
3. **Surfaced the swallowed error.** Applied each migration file statement-by-statement inside a single **rolled-back transaction**. `0000` passed (102 statements). Applying `0000..0003` together failed at **`0001_security_rls.sql`** with **SQLSTATE `42501` — `permission denied to alter role`**.
4. **Isolated the exact operation.** Probed each role-DDL capability: `CREATE ROLE` ✅, `ALTER ROLE … NOBYPASSRLS` ✅, `ALTER ROLE … NOCREATEDB NOCREATEROLE` ✅, but **`ALTER ROLE … NOSUPERUSER` ✗ (42501)**.

## 4. Root causes (two independent defects, both required fixing)

### RC-1 — `ALTER ROLE … NOSUPERUSER` is superuser-only on Neon
`0001_security_rls.sql` ran:
```sql
ALTER ROLE vellum_app NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
```
The `SUPERUSER`/`NOSUPERUSER` attribute can **only** be set by a superuser. Neon's managed `neondb_owner` has `CREATEROLE` but is **not** a superuser, so setting `NOSUPERUSER` fails with `42501` and aborts the whole migration. (A freshly `CREATE ROLE`d role is already `NOSUPERUSER` by default, so the clause was redundant on Neon.)

### RC-2 — `drizzle.config.ts` did not load `.env.local`
`dbCredentials.url` read `process.env.DATABASE_MIGRATION_URL`, but drizzle-kit does not auto-load `.env` files, so from a clean shell the URL was `''` and drizzle-kit aborted with `Please provide required params for Postgres driver: [x] url: ''`. No `dotenv` dependency existed in the project.

## 5. Fixes (minimal, no new dependencies, no `push`, no reset)

### Fix 1 — `drizzle/migrations/0001_security_rls.sql`
Dropped `NOSUPERUSER` from the unconditional `ALTER ROLE`; set it only when the migration itself runs as a superuser (so local Docker parity is preserved), with an explanatory comment:
```sql
ALTER ROLE vellum_app NOBYPASSRLS NOCREATEDB NOCREATEROLE;
DO $$
BEGIN
  IF (SELECT rolsuper FROM pg_roles WHERE rolname = current_user) THEN
    EXECUTE 'ALTER ROLE vellum_app NOSUPERUSER';
  END IF;
END $$;
```
All other least-privilege attributes (`NOBYPASSRLS`, `NOCREATEDB`, `NOCREATEROLE`) remain enforced **unconditionally**. `NOBYPASSRLS` is the security-critical one and still always applies.

### Fix 2 — `drizzle.config.ts`
Load `.env.local` (fallback `.env`) via Node's **native `process.loadEnvFile()`** (Node ≥ 20.12; project runs Node 22) — **zero new dependencies** — only when `DATABASE_MIGRATION_URL` is not already set, so real CI/Neon-console env vars still take precedence:
```ts
import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

if (!process.env.DATABASE_MIGRATION_URL) {
  for (const file of [".env.local", ".env"]) {
    if (existsSync(file)) { process.loadEnvFile(file); break; }
  }
}
```

## 6. Verification (live Neon, post-migration)

| Check | Result |
|---|---|
| Migrations recorded in `drizzle.__drizzle_migrations` | **4** (0000–0003) |
| `public` base tables | **23** |
| `public` enum types | **14** |
| RLS **enabled** | **23 / 23** |
| RLS **forced** (`relforcerowsecurity`) | **23 / 23** (none missing) |
| `audit_events` append-only trigger | `trg_audit_events_append_only` ✅ |
| `vellum_app` attributes | `rolcanlogin=false`, `rolsuper=false`, `rolbypassrls=false`, `rolcreatedb=false`, `rolcreaterole=false` ✅ |
| `vellum_app` grants on `audit_events` | **SELECT, INSERT only** (no UPDATE/DELETE/TRUNCATE) ✅ |

## 7. Regression gates (all green)

| Gate | Result |
|---|---|
| `pnpm lint` | **PASS** — 0 errors, 0 warnings |
| `pnpm typecheck` (`tsc --noEmit`) | **PASS** — exit 0 |
| `pnpm build` (Next 16.5) | **PASS** — all routes generated |
| `pnpm test:unit` | **PASS** — 44/44 |
| `pnpm test:e2e` (Playwright) | **PASS** — 75/75 |
| `pnpm audit` | **PASS** — no known vulnerabilities |

## 8. Notes & follow-ups

- **`pnpm verify:rls` not run here** — it requires `DATABASE_URL` (the **runtime** `vellum_app` login role), which is a WS5 provisioning step and is intentionally absent in this environment. This is *not* a regression; the equivalent RLS/role assertions were verified directly against the catalog in §6.
- **WebSocket warning is benign** — the `@neondatabase/serverless` driver legitimately requires a WebSocket transport; on Neon it connects fine (Node 22 native WebSocket, no extra config). It was ruled out as a cause.
- **No `drizzle-kit push`, no reset/drop, no mass dependency upgrade** were used. The migration role was applied to the **development** branch only.
- **Temporary diagnostics removed** — all `scripts/_diag-*.ts` probe files were deleted after use; nothing was left in the repo tree.
