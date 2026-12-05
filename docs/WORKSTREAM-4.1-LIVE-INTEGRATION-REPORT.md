# VELLUM — Workstream 4.1 Live Integration Report

**Workstream:** Neon Live Integration & Security Validation
**Baseline preserved:** Next.js 16.5.0 · React 19.3.1 · TypeScript strict · Tailwind v4 · pnpm.
**Deployment:** NONE. No Netlify deploy, no domain, no paid plan, no auto-recharge, no WS5.
**Live status (headline):** The **Phase A SDK/documentation refresh and all live-integration
code + committed live test harnesses are complete and validated locally.** Live Neon was
**NOT** connected in this environment — **no Neon project, CLI, or credentials were present** —
so **Phases B–F live execution is BLOCKED on manual setup** and is **not claimed as passed**.
Per the strict rules, nothing live was faked, no secrets were requested in chat, and no
account/project was created.

---

## 1. Preflight findings

- No `NEON_*`/`DATABASE_*` environment variables, no `.env.local`, no Neon CLI, no linked
  project → **live Neon unavailable**. `.env*` git-ignored (only `.env.example` tracked).
- Baseline before WS4.1 was green (WS4): lint/typecheck/build/audit clean, 44 unit + 75 E2E tests.
- Existing WS4 backend (schema, migrations 0000/0001, RLS, RBAC, services, storage boundary,
  repository seam) reused — not rebuilt.

## 2. Phase A — SDK & documentation refresh (COMPLETE, offline)

Audited the **current** official Neon sources and the installed package, not remembered snippets:

- **`@neon/auth` (v0.8.2)** is the current package; **`@neondatabase/auth` (0.7.0-beta) is
  legacy/deprecated**. Migrated the integration boundary to `@neon/auth`. Installed `@neon/auth@0.8.2`
  (peer: next ≥16, react ≥18 — verified).
- Verified **real exports** from the installed `.d.ts`:
  - `createNeonAuth` from **`@neon/auth/next/server`** → `createNeonAuth({ baseUrl, cookies: { secret, sessionDataTtl?, domain? } })`, returning `auth.getSession()`, `auth.handler()`, `auth.middleware()`.
  - `createAuthClient` from **`@neon/auth/next`** (browser).
  - `authApiHandler`/`neonAuthMiddleware` signatures confirmed (`(request, { params })`, `(NextRequest)`).
- Env vars corrected to the documented names: **`NEON_AUTH_BASE_URL`** + **`NEON_AUTH_COOKIE_SECRET`**
  (≥ 32 chars, required at **build and runtime**). Removed the old `NEON_AUTH_SECRET` assumption.
  `.env.example` and the Zod env schema updated accordingly.
- **Better Auth UI 1.7** (`@better-auth-ui/core`/`@better-auth-ui/react` via `shadcn add`): evaluated
  and documented as **optional**. VELLUM deliberately uses its **own VELLUM-styled sign-in UI**
  (`src/components/auth/sign-in-form.tsx`) so default components never override the brand.
- **Build-safety:** because `createNeonAuth()` validates `cookies.secret` at evaluation time, the
  adapter instantiates it **lazily** (request-time only). Verified the production **build succeeds
  with no cookie secret set** (no `Missing required config: cookies.secret` error).

**Code delivered (all build-safe):**
- `src/lib/auth/neon-auth-adapter.ts` — real `@neon/auth` wiring, lazy, fail-closed.
- `src/lib/auth/server.ts` — session from `auth.getSession()`; active workspace resolved from the
  **server-verified membership** (never a raw client workspace id; the cookie is only a selector).
- `src/lib/auth/client.ts`, `src/app/api/auth/[...path]/route.ts` (handler), `src/proxy.ts`
  (middleware), `src/lib/auth/guard.ts` (server route guard in the workspace layout).
- VELLUM-styled `/auth/sign-in` + `/onboarding` + sidebar **Sign out**; `/api/workspace/create`.
- Migrations: **0002** (`app_user_workspaces` SECURITY DEFINER membership bootstrap) and **0003**
  (`app_create_workspace` SECURITY DEFINER workspace bootstrap) — RLS-safe first-membership path.

## 3. Tests PASSED (executed locally — NOT live Neon)

| Command | Result |
|---|---|
| `pnpm run lint` | **PASS** — 0 errors, 0 warnings |
| `pnpm run typecheck` (`tsc --noEmit`, incl. `tests-live`) | **PASS** — exit 0 |
| `pnpm run build` (Next 16.5 Turbopack) | **PASS** — all routes incl. `/auth/sign-in`, `/onboarding`, `/api/auth/[...path]`, `/api/workspace/create`, Proxy (Middleware) |
| `pnpm test:unit` (Vitest, offline) | **PASS — 44/44** |
| `pnpm exec playwright test` | **PASS — 75/75** (WS1–WS3 unchanged) |
| `pnpm audit` | **No known vulnerabilities** |
| **Migration validation — LOCAL PostgreSQL 16 (Docker), NOT Neon** | Migrations **0000→0003 applied cleanly** (`ON_ERROR_STOP=1`); 23 RLS-enabled tables; append-only trigger; `vellum_app` NOBYPASSRLS |
| **SECURITY DEFINER functions — LOCAL PostgreSQL 16** | `app_create_workspace` created a workspace + 7 roles + principal membership; `app_user_workspaces('user-x')`=1, `('user-y')`=0 (isolated); functions `PUBLIC`-execute=**false**, `vellum_app`-execute=**true** |
| **Functional RLS — LOCAL PostgreSQL 16, real non-superuser role** | no-context→0 rows · ctx=A→A-only · cross-tenant insert rejected · audit UPDATE denied |
| **Prod smoke (`next start`, `VELLUM_DEMO_MODE=true`)** | `/auth/sign-in` 200, `/onboarding` 200, `/overview` 200; **0 console errors**; sign-in shows VELLUM identity |

> The local-PostgreSQL checks are **engine-level validation only** and are deliberately
> **NOT** presented as Neon results (see §5). They prove the SQL/functions/RLS behave on a real
> Postgres engine; Neon live remains unverified.

## 4. Tests FAILED

- **None** among the executed local tests.
- The **live Neon suite was SKIPPED, not failed** — see §5.

## 5. Live integration verified — NONE against Neon (blocked)

- **Real Neon DB connection / migration / seed:** **BLOCKED** (no credentials).
- **Real authentication / session / workspace isolation / transactional approval / task
  persistence / audit append-only / private upload-download against Neon:** **BLOCKED**.
- The committed live suite (`pnpm test:live`, `tests-live/*.live.test.ts` — 16 tests) **SKIPS with
  an explicit reason** offline and is **not reported as passed**:
  `Test Files 3 skipped · Tests 16 skipped`. With credentials it must pass (tenancy/RLS negatives,
  approval+audit atomicity, storage privacy/presign/magic-byte).

**Explicit separation:** §3 = local/offline + local-PostgreSQL-engine only. §5 = live Neon
(unverified). The two are not mixed.

## 6. Remaining manual actions (yours)

Follow **`docs/NEON-MANUAL-SETUP.md`** end-to-end:
1. Create the Neon **Free** project (region `aws-ap-southeast-1` if offered); `development` +
   `production` branches (never test production).
2. Give `vellum_app` a login password; build `DATABASE_URL` with the **pooled** runtime role.
3. Enable **Neon Auth**; capture `NEON_AUTH_BASE_URL`; generate **`NEON_AUTH_COOKIE_SECRET`**
   (≥32); add trusted origins; enable email OTP/password.
4. Create the **private** Object Storage bucket + `storage:read/write` scoped creds.
5. Fill `.env.local` (never commit; never chat secrets).
6. `pnpm db:migrate` (owner role, with a branch restore point) then `pnpm db:seed`.
7. `pnpm verify:rls` (runtime role) and `pnpm test:live` — both must pass.
8. `VELLUM_DEMO_MODE=false pnpm dev` → sign in → `/onboarding` → exercise modules.

## 7. Security limitations

- **Live integration unverified** (no credentials). All security claims for Neon are pending the
  manual run above; only local-engine RLS was proven.
- **No malware scanning** (free-tier scope); uploads → `pending_review` quarantine + manual review;
  no preview/download until approved. UI states this explicitly.
- **Email delivery is manual** (copyable invitation link); no paid SMTP added.
- Workspace creation/onboarding is a **live-only** privileged action; offline it returns an honest
  "requires live backend" message (no fake success).
- RLS/transaction-context must be re-confirmed on a real **Neon** branch with the runtime role
  (script + live suite provided). We do **not** claim formal immutability/certifications.

## 8. Free-tier usage

- **Rp0 spent.** No Neon project, branch, bucket, Netlify site, or paid service was created; no
  auto-recharge. Only local tooling (Docker Postgres 16 for offline SQL validation) was used.
- Planning envelope (re-verify before provisioning): Neon Free ~0.5 GB DB, Managed Auth free MAU
  tier, Object Storage ~5 GB, generous CU-hours — the demo dataset is tiny and fits comfortably.

## 9. Screenshots (`docs/screenshots/`)

| File | View |
|---|---|
| `ws4-1-sign-in.png` | VELLUM-styled sign-in (email OTP / password) @ 1440 |
| `ws4-1-sign-in-390.png` | Sign-in @ 390 (mobile) |
| `ws4-1-onboarding.png` | Workspace onboarding (blank / sample) @ 1440 |

The auth UI preserves VELLUM's institutional identity (serif heading, forest/ivory tokens) — no
default Better Auth UI look.

## 10. Dependency changes (WS4.1)

| Package | Version | License | Why |
|---|---|---|---|
| `@neon/auth` | 0.8.2 | Apache-2.0 | Current Neon Auth SDK (replaces legacy `@neondatabase/auth`) |

One benign peer warning (`@better-fetch/fetch` inside `better-auth`) — non-blocking; `pnpm audit`
clean. `@neondatabase/auth` was **not** added.

## 11. Recommendation for WS5

1. Complete the manual setup; confirm `pnpm verify:rls` and `pnpm test:live` pass against the
   `development` branch.
2. Deploy to **Netlify Free** with **runtime-only** env vars (never the owner/migration URL);
   verify OpenNext compatibility, trusted origins, HTTPS, secure cookies.
3. Keep `VELLUM_DEMO_MODE` off in production (fail-closed already enforced).
4. Then optional follow-ups: SMTP for real emails, server-mediated upload wiring, report/
   integration tables persisted (currently core data + admin are DB-backed; report definitions
   remain fixture-driven — documented).

— **Stop after Workstream 4.1.** Live execution awaits your manual Neon setup; no deployment, no WS5.
