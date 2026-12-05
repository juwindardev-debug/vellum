# VELLUM — Workstream 4 Implementation Report

**Workstream:** Backend, Identity, Multi-Tenant Security & Persistence
**Baseline preserved:** Next.js 16.5.0 · React 19.3.1 · TypeScript strict · Tailwind v4 · pnpm.
**Deployment:** NONE. No Netlify deploy, no public domain, no paid service, no auto-recharge, no WS5.
**Live status:** All offline code, schema, migrations, security model, and pure-logic tests are
**complete and committed**. **Live Neon integration was NOT performed** because no Neon
project/credentials were available in this environment — per the brief we did not create
accounts/projects or ask for secrets in chat. The live gates (auth/RLS/storage against a real
Neon branch) are **blocked on manual setup** and are explicitly **not claimed as passed**.

---

## 1. Preflight findings

- **Repo:** not a git checkout; no unexpected uncommitted user changes. Baseline **green**:
  `lint` 0/0, `typecheck` 0, `build` OK (14 routes), `audit` clean, **75 Playwright tests** present.
- **Neon CLI:** not installed. **No linked Neon project.** No `.env*` files present. `.env*`
  already git-ignored (only `.env.example` tracked). → **No live Neon available**; offline path taken.
- **Existing seams reused, not rebuilt:** `src/lib/data/{types,fixtures,selectors,repository}.ts`,
  the 75 tests, and the entire WS1–WS3 UI/design system. New backend code is additive.

## 2. Libraries added (exact versions · licenses)

| Package | Version | License | Why |
|---|---|---|---|
| `drizzle-orm` | 0.45.4 | Apache-2.0 | ORM + typed schema/queries |
| `drizzle-kit` (dev) | 0.31.11 | Apache-2.0 | SQL migration generation |
| `@neondatabase/serverless` | 1.2.2 | MIT | Neon driver (WebSocket Pool for interactive transactions) |
| `ws` (+`@types/ws` dev) | 8.23.1 | MIT | WebSocket constructor for the Neon driver on Node |
| `zod` | **4.6.7** | MIT | Env + request/mutation validation (upgraded from 3.25 for a patched security advisory) |
| `@aws-sdk/client-s3` | 3.1184.0 | Apache-2.0 | Neon Object Storage (S3-compatible) |
| `@aws-sdk/s3-request-presigner` | 3.1184.0 | Apache-2.0 | Short-lived presigned upload/download URLs |
| `server-only` (dev) | 0.0.1 | MIT | Guard secret-using modules from client bundles |
| `vitest` (dev) | 5.1.2 | MIT | Pure unit/service tests (justified: no browser needed for business logic) |
| `tsx` (dev) | 4.23.15 | MIT | Run seed/verify scripts |

**Security remediation:** initial install pulled `zod@3.25.76` (GHSA-mrhx-c7xc-m3w5, high) and a
transitive `esbuild@0.18.20` via drizzle-kit (GHSA-67mh-4wv8-2f99, moderate). Fixed with a direct
zod upgrade to 4.6.7 **and** pnpm `overrides` (`zod ^4.6.6`, `esbuild ^0.25.0`). `pnpm audit` is
now **clean**. Verified drizzle-kit `generate` and the full build still work under the overrides.

## 3. Architecture decisions (and why)

- **Driver = `neon-serverless` WebSocket Pool, not `neon-http`.** Maker-checker approvals and
  audit-bearing mutations need interactive transactions (`SELECT … FOR UPDATE`, transaction-local
  `set_config`) which `neon-http` cannot provide safely.
- **Repository seam preserved.** `repository.ts` dispatches on `getDataMode()`; DB module is
  **lazily imported** so demo/tests never load Neon. UI keeps consuming the exact WS1–WS3 DTOs.
- **Fail-closed config.** `getDataMode()` throws in production without `DATABASE_URL` unless
  `VELLUM_DEMO_MODE=true` is explicitly set. No silent fixture fallback in production.
- **Tenancy via composite FKs + RLS.** Every tenant table has `unique(workspace_id, id)` so child
  rows cannot reference another workspace; RLS is defense-in-depth.
- **One authorization path.** Pure `authorize.ts` + server-bound `server.ts` guards; the
  Administration matrix is derived from the same policy (`role-matrix.ts`).
- **Ownership corrected to multi-path** (see §5).
- **Auth as a single adapter boundary.** `neon-auth-adapter.ts` is the only live-SDK integration
  point; without credentials it reports `isLive=false` and the server fails closed — no fake auth,
  no hard-coded password.
- **Workspace routes are dynamic** (`export const dynamic = "force-dynamic"`) — tenant data is
  session-scoped; this also keeps the production build independent of a live DB.

## 4. Database tables & migrations

- `src/db/schema.ts` — **23 tables** (workspaces, workspace_settings, workspace_roles,
  role_permissions, workspace_memberships, workspace_invitations, legal_entities, owner_parties,
  ownership_relationships, entity_history_events, assets, asset_valuations, liabilities, documents,
  document_versions, document_access_events, operational_tasks, operational_obligations,
  approval_requests, approval_changes, approval_actions, report_runs, audit_events) + 14 enums.
- `drizzle/migrations/0000_crazy_jigsaw.sql` — generated DDL (tables, enums, indexes, composite FKs).
- `drizzle/migrations/0001_security_rls.sql` — hand-authored: `app_current_workspace_id()`,
  RLS **enabled + FORCE** on all 23 tables, per-table tenant policies (fail-closed on NULL),
  `audit_events` append-only trigger, `vellum_app` least-privilege role + grants
  (audit = SELECT+INSERT only).
- **Migration validation (offline, real engine):** applied 0000 then 0001 to a throwaway
  **PostgreSQL 16** container with `ON_ERROR_STOP=1` — both applied cleanly. Verified: 23 tables,
  **23 RLS-enabled + forced**, 23 policies, append-only trigger present, `vellum_app`
  `NOBYPASSRLS=true`, audit `DELETE=false`/`INSERT=true`.
- **Functional RLS proof** (real non-superuser role, `NOBYPASSRLS`, member of `vellum_app`):
  no-context → **0 rows**; context=A → **only A**; cross-tenant insert → **rejected**;
  audit UPDATE → **permission denied**. (This is genuine engine-level validation, not Neon.)

## 5. Ownership algorithm correction

`src/lib/ownership/effective.ts` replaces WS2's "single strongest path" with a documented
**multi-path** calculation: only active edges; direct % in [0,100]; per-entity direct sum ≤100%
(tolerance 0.01) with **unattributed remainder preserved**; effective interest = **Σ over distinct
simple paths** of the path-product; cycles detected & rejected; duplicate edges de-duplicated;
aggregate >100% → `requiresReview` (never clamped/max-path); returns traceable `paths[]` + a
`primaryPath`. **12 unit tests** cover one path, two paths, multi-level branch, unattributed
remainder, >100%, duplicate edges, expired/future edges, cycle detection, precision, historical asOf.

## 6. Auth / RBAC / RLS behavior

- **RBAC:** default-deny permission catalogue (48 permissions) + explicit per-role grants for the 7
  VELLUM roles (`permissions.ts`); one auditable policy (`authorize.ts`) and server guards
  (`server.ts`). **9 unit tests** cover default-deny, no-context, no-actor, per-role capabilities.
- **Maker-checker:** pure `approval-policy.ts` (**7 tests**) enforces no-self-approval,
  reason-required for reject/return, only-pending, optimistic version (double-submit) guard;
  `approval-service.ts` runs it under a row lock and commits update + action + audit atomically.
- **Task transitions:** `task-policy.ts` explicit state machine (tested) + `task-service.ts`
  transactional, audited.
- **RLS:** transaction-local `app.workspace_id` via `withWorkspaceTx`; fail-closed on NULL; runtime
  role cannot bypass. Proven against real PG (§4).
- **Session (live):** blocked on Managed Better Auth setup; adapter boundary + fail-closed behavior
  documented. No fabricated session, no demo password.

## 7. Workflow transaction design

`withWorkspaceTx(wsId, fn)` sets RLS context then runs `fn` in one transaction. Approval decision:
`SELECT … FOR UPDATE` → pure policy → `UPDATE approval_requests (version+1)` → `INSERT approval_actions`
→ `appendAudit`. Task status: lock → transition check → update → audit. Any failure rolls back all
writes. Audit `appendAudit` sanitizes metadata (strips secret-looking keys, caps length) and inserts
into the append-only table.

## 8. Document storage flow & security limitations

`src/lib/storage/client.ts` (server-only) wraps S3 with path-style addressing; uploads validated by
`file-validation.ts` (extension allow-list PDF/JPEG/PNG + MIME + **magic bytes** + size; **8 tests**),
stored under **opaque UUID keys** (filename stored separately in PG); **90s** presigned GET/PUT
issued only after authorization + document-state checks and each issuance is audited. Bucket is
**private**. **No malware scanner** (free-tier scope) — uploads enter `pending_review` quarantine;
no preview/download until a reviewer approves; UI states this explicitly. **Storage live integration
is blocked** (no Neon Object Storage credentials) — the boundary fails with a clear error so upload
stays disabled rather than exposing anything.

## 9. Commands run & exact results (final code)

| Command | Result |
|---|---|
| `pnpm run lint` | **PASS** — 0 errors, 0 warnings |
| `pnpm run typecheck` (`tsc --noEmit`) | **PASS** — exit 0 |
| `pnpm run build` (Next 16.5 Turbopack) | **PASS** — workspace routes dynamic (ƒ), `/dev` static, `/dev/design-system` 404 in prod |
| `pnpm test:unit` (Vitest) | **PASS — 44/44** (ownership 12, RBAC 9, approval 7, policies 8, file-validation 8) |
| `pnpm exec playwright test` | **PASS — 75/75** (WS1–WS3 unchanged) |
| `pnpm audit` | **No known vulnerabilities** (after zod/esbuild remediation) |
| `drizzle-kit generate` | **PASS** — "No schema changes" (hand-authored 0001 preserved) |
| **Migration validation (PostgreSQL 16, offline)** | 0000 + 0001 applied with `ON_ERROR_STOP=1`; 23 tables, 23 RLS+FORCE, trigger + role verified |
| **Functional RLS proof (real role)** | no-context→0 rows · ctx=A→A-only · cross-tenant insert rejected · audit UPDATE denied |
| **Prod runtime smoke (`next start`, `VELLUM_DEMO_MODE=true`)** | all 9 module routes + `/overview` → **200**, `/dev/design-system` → **404**, **0 console errors** |
| **Fail-closed proof (prod, no DB, no demo flag)** | renders error boundary, **not** a fake dashboard |

**Blocked (live, not run — requires manual Neon setup):** real Managed Better Auth sign-in/session;
live Drizzle reads/writes against Neon; live RLS with the runtime role on a Neon branch; live Object
Storage upload/presign/download. `scripts/verify-rls.ts` and `pnpm db:seed` are committed and
compile-checked, ready to run post-setup.

## 10. Screenshots (`docs/screenshots/`)

| File | View |
|---|---|
| `ws4-overview-1440.png` | Overview (demo build, persistent-backend seam) @ 1440 |
| `ws4-operations-1440.png` | Operations @ 1440 |
| `ws4-administration-1440.png` | Administration / role matrix @ 1440 |

> The UI is intentionally unchanged by WS4 (design preserved). In this environment the app runs in
> explicit demo mode (`VELLUM_DEMO_MODE=true`); production without a DB fails closed by design.

## 11. Known issues & manual setup requirements

1. **Live Neon not configured** → auth/RLS/storage live integration **blocked**. Follow
   `docs/NEON-MANUAL-SETUP.md`. Nothing live was claimed.
2. **Managed Better Auth adapter** must be implemented against `@neondatabase/auth` once credentials
   exist (`src/lib/auth/neon-auth-adapter.ts` + `server.ts`). Until then database mode fails closed.
3. **Email delivery is manual** (copyable invite link); no paid SMTP added.
4. **No malware scanning** (documented); quarantine + manual review.
5. **RLS/transaction-context** must be re-validated on a real Neon branch with the runtime role
   (script provided) — validated here only on local PostgreSQL 16.
6. **Reports in DB mode** currently expose the core dataset; report definitions/integrations/security
   checklist remain fixture-driven until wired to DB tables in a follow-up (documented, honest).

## 12. Proof: no deployment / no paid upgrade

- No `netlify deploy`, no domain, no Neon project created, no billing/auto-recharge enabled.
- No account or service was provisioned on the user's behalf. All secrets remain local-only
  (`.env.example` holds placeholders; `.env.local` is git-ignored and was not created here).

## 13. Recommended next steps (WS5 — do not start yet)

1. Complete `docs/NEON-MANUAL-SETUP.md` (project, roles, auth, storage), apply migrations to a dev
   branch, run `pnpm db:seed` + `pnpm verify:rls`.
2. Wire the live Managed Better Auth UI/session end-to-end; add onboarding (create workspace / seed
   sample).
3. Persist report definitions/integrations into the remaining tables; replace demo notices with
   precise persisted states for the synthetic demo workspace.
4. Then WS5: Netlify Free deploy with runtime-only env vars, OpenNext compatibility check, trusted
   origins/HTTPS. **No deployment in WS4.**

— **Stop after Workstream 4.** No WS5 work begun, pending review.
