# VELLUM — WS4.2 Managed Better Auth Report

**Workstream:** WS4.2 — Managed Better Auth provisioning & integration
**Target:** Neon project `vellum` (`noisy-wave-22533058`), branch **`development`** (`br-dawn-lab-bd6630ff`) — production (`br-twilight-band-bd75vn6k`) never touched.
**Baseline preserved:** Next.js 16.5.0 · React 19.3.1 · TypeScript strict · Tailwind v4 · pnpm 9.15.9 · Node 22.23.3.
**Headline:** ✅ Managed Better Auth (Neon Auth) is **live on the development branch**, email/password is enabled, the VELLUM app implements sign-up / sign-in / sign-out / session / current-user / protected routes / server-side authorization / onboarding + membership linkage with the premium VELLUM design. **Database URL, roles, RLS, and data were preserved** (`.env.local` `DATABASE_URL` restored to pooled `vellum_runtime` after `neon init` overwrote it). All offline gates green; auth E2E green. **The real-user lifecycle is pending your sign-up with an email you control** (not fabricated, not claimed).

---

## 1. Branch & project verified

Verified from the CLI **by ID**, not name:

| Item | Value |
|---|---|
| CLI account | `juwindar.dev` (OAuth, profile DEFAULT) |
| Organization | `org-little-bonus-95470006` |
| Project | `vellum` = `noisy-wave-22533058` (AWS `aws-us-east-2`, PG 18) |
| Target branch | **`development` = `br-dawn-lab-bd6630ff`** (default=false, protected=false) |
| Production branch | `production` = `br-twilight-band-bd75vn6k` (default=true) — **not touched** |
| Managed Auth eligibility | AWS ✓, `allowed_ips=[]` (no IP Allow) ✓, `block_vpc_connections=false` (no Private Networking) ✓, `hipaa=false` ✓ |

Preflight also confirmed Managed Auth was **not** configured before this task ("Neon Auth is not configured for this branch").

## 2. Managed Better Auth deployment result

- Linked project/branch via `neon init -y --no-agent-setup --org-id … --project-id … --branch development --services postgres,auth --package-manager pnpm` → wrote `.neon` and `neon.ts`.
- `neon.ts` declares **only** `auth: true` (+ a harmless branch-TTL policy that returns `{}` for existing branches). No Data API / Object Storage / Realtime / Functions / AI Gateway.
- **`neon config plan`** preview: `+ Neon Auth` — *Utilized services: Postgres, Neon Auth*. **No changes** to database, roles, branch, compute, or region.
- **`neon deploy --no-env-pull`**: `Applied changes: + Neon Auth`. Postgres untouched.
- `neon neon-auth status`:
  - Auth Provider: `better_auth`
  - Branch: `development (br-dawn-lab-bd6630ff)`, Database `neondb`
  - Base URL: `https://ep-autumn-math-bd3he3zc.neonauth.c-8.us-east-2.aws.neon.tech/neondb/auth`
  - JWKS URL present
- Managed auth schema created: `neon_auth` (tables: `user, session, account, verification, jwks, organization, member, invitation, project_config`). `neon_auth.user` count = 0 (clean baseline).

## 3. Status & email-password configuration

`neon neon-auth config email-password get`:

| Setting | Value |
|---|---|
| Enabled | **true** |
| Verification Method | `otp` |
| **Require Verification** | **false** |
| Auto Sign In After Verify | true |
| Send Email On Sign Up / Sign In | false / false |
| Disable Sign Up | false |
| Revoke Sessions On Reset | false |

→ Email/password sign-up is enabled and **does not require email verification** on this branch. Localhost is pre-approved (`allow-localhost: true`); no extra trusted domain needed for `http://localhost:*`.

## 4. Dependencies & files changed

**Dependencies (via `neon init`, pnpm — lockfile preserved):**
- Added `@neon/config ^1.14.17`, `@neon/env ^2.1.20` (Neon IaC/typing for `neon.ts`).
- `@neon/auth 0.8.2` and `@neondatabase/serverless 1.2.2` unchanged (correct Managed SDK — **not** replaced).
- Note: pnpm reported a pre-existing peer warning (`@better-fetch/fetch` 1.3.2 vs 1.3.3) — non-blocking; no `overrides`/pinning added.

**New files:**
- `neon.ts`, `.neon` (git-ignored) — Neon project link + service config.
- `src/app/auth/sign-up/page.tsx`, `src/components/auth/sign-up-form.tsx` — VELLUM-styled registration.
- `src/lib/auth/identity.ts` (+ `identity.test.ts`) — pure initials/role-label helpers.
- `playwright.auth.config.ts`, `tests-auth/auth-flows.spec.ts` — live-auth E2E (database mode).

**Modified files:**
- `src/lib/auth/server.ts` — added `getAuthState()` (server-verified `active`/`no_workspace`/`unauthenticated`) and `getWorkspaceDisplayName()` (RLS-scoped read).
- `src/lib/auth/guard.ts` — **fixed**: authenticated-but-no-membership now redirects to `/onboarding` (previously to sign-in).
- `src/app/(workspace)/layout.tsx` — resolves real identity server-side (workspace name + user name/email/initials/role) and passes it to the shell; demo branch never touches the DB.
- `src/components/app-shell/{app-shell,sidebar,sidebar-content,header,mobile-nav}.tsx` — thread the server-resolved `identity` (current-user display).
- `src/components/auth/sign-in-form.tsx` — added "Create an account" link + honest invalid-credentials message.
- `src/components/auth/onboarding-form.tsx` — personalized greeting + real error surfacing.
- `src/app/onboarding/page.tsx` — server guard (redirects active members to `/overview`, unauthenticated to sign-in).
- `src/proxy.ts` — (a) bypass live auth in explicit demo/fixtures mode; (b) exclude `/api` from the middleware matcher so route handlers return proper 401 JSON.
- `playwright.config.ts` — regression suite forces `VELLUM_DEMO_MODE=true` (fixtures), isolating it from live DB/auth.

## 5. Environment variable names (no values)

`.env.local` final keys: `APP_ORIGIN`, `VELLUM_DEMO_MODE`, `DATABASE_MIGRATION_URL`, `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEON_BRANCH`, `NEON_BRANCH_ID`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`.

- **`DATABASE_URL`** = pooled host + **`vellum_runtime`** (restored after `neon init` overwrote it to `neondb_owner`; verified equal to the pre-task baseline).
- **`DATABASE_MIGRATION_URL`** = direct host + `neondb_owner` (unchanged).
- `NEON_AUTH_BASE_URL` = development branch Auth URL.
- `NEON_AUTH_COOKIE_SECRET` = generated `crypto.randomBytes(32)` → 43 chars (≥32). **Never printed/stored in source/Git/logs/report.**
- `DATABASE_URL_UNPOOLED`, `NEON_BRANCH`, `NEON_BRANCH_ID` — added by `neon init` (kept).
- Secrets were never displayed; the temporary `.env.local` backup used to restore `DATABASE_URL` was **deleted** after verification.

## 6. Sign-up / sign-in / session implementation

Uses the Managed Better Auth SDK (`@neon/auth`) through the **existing WS4.1 wrapper** — no second Better Auth server, no duplicate handler, no DB adapter, no `betterAuth()`:

- **Sign-up** (`/auth/sign-up` → `signUp.email({ email, password, name })`): name + email + password + confirm, client-side validation (≥8 chars, match), loading + error states, premium VELLUM styling (deep forest / charcoal / warm ivory / muted brass; DM Serif Display + DM Sans). On success → `/onboarding`.
- **Sign-in** (`/auth/sign-in`): password + email-code modes; honest invalid-credentials message; link to sign-up.
- **Sign-out**: `authClient.signOut()` → `/auth/sign-in` (existing `SignOutButton`, wired into the shell).
- **Session restoration**: server `auth.getSession()` via the single `/api/auth/[...path]` handler; `proxy.ts` middleware enforces the session for page routes.
- **Current-user profile**: the `(workspace)` layout reads the verified session + membership and renders the user's name, monogram initials, and role label in the sidebar (real identity, not the static demo label).
- **Protected routes / server-side authorization**: server guard in the layout + per-action `requirePermissionFor(...)` (WS4.1 RBAC, default-deny) unchanged.
- **Error/loading states**: form-level alerts; existing per-route `loading.tsx`/`error.tsx` retained.
- **Onboarding + membership linkage**: `/onboarding` → `POST /api/workspace/create` → `app_create_workspace(uid, name, is_demo)` (SECURITY DEFINER) creates the workspace + 7 roles + a **Principal** membership for the verified `uid`. Membership resolution uses `app_user_workspaces(uid)` — **uid always from the server-verified session, never the browser**.

## 7. Workspace membership & authorization

- Identity ≠ authorization: a successful login grants **no** tenant data. The actor/workspace context is derived **server-side** from a verified session + a DB membership lookup (`getActiveContext`).
- The active-workspace cookie is only a **selector** among already-verified memberships; it never grants access.
- Tenant reads run through `withWorkspaceTx(workspaceId, …)` which sets a **transaction-local** `app.workspace_id` via `set_config(..., true)` (no cross-request leakage) under the runtime role (NOBYPASSRLS).
- RBAC (7 roles, default-deny) is enforced per action; maker-checker preserved.

## 8. Test results

| Suite | Command | Result |
|---|---|---|
| Lint | `pnpm lint` | **PASS** — 0/0 |
| Typecheck | `pnpm typecheck` | **PASS** — exit 0 |
| Unit | `pnpm test:unit` | **PASS — 50/50** (incl. 6 new identity tests) |
| Build | `pnpm build` | **PASS** — includes `/auth/sign-in`, `/auth/sign-up`, `/onboarding`, `/api/auth/[...path]` |
| Regression E2E (demo/fixtures) | `pnpm test:e2e` | **PASS — 75/75** (unchanged) |
| Auth E2E (database + live auth) | `playwright test --config=playwright.auth.config.ts` | **PASS — 8/8** |

**Auth E2E coverage (8, all real live Neon Auth):**
1. Protected `/overview` redirects unauthenticated → `/auth/sign-in`.
2. `/onboarding` requires authentication → sign-in.
3. **Direct `POST /api/workspace/create` without session → 401.**
4. Sign-in UI renders (brand-preserving) with sign-up link.
5. Sign-up UI renders all fields.
6. Sign-in ↔ sign-up links work.
7. Sign-up rejects mismatched passwords (client-side).
8. **Wrong password → honest "Invalid email or password"** (against live Auth).

**Not automated (requires a real email the owner controls):** sign-up → session → reload persistence → sign-out. See §10.

## 9. RLS & tenant-isolation proof (live Neon, runtime role)

Executed against live Neon as **`vellum_runtime`** (NOBYPASSRLS), seeding two isolated workspaces via the owner role, asserting, then deleting them (net-zero). **All 10 checks PASSED:**

- runtime connects as `vellum_runtime`, session not superuser;
- no workspace context ⇒ **0 rows** (fail closed);
- context A ⇒ only A's rows;
- cross-tenant READ of B under A ⇒ **0 rows**;
- cross-tenant INSERT into B under A ⇒ **rejected, SQLSTATE 42501** (RLS WITH CHECK);
- cross-tenant UPDATE of B under A ⇒ **0 rows**;
- concurrent pooled A/B contexts stay isolated;
- `audit_events` UPDATE **blocked** and DELETE **blocked** for the runtime role (append-only).

Cleanup restored **net-zero**: 0 test workspaces, 0 audit events; the append-only trigger is **re-enabled** (`tgenabled='O'`) and bound to `audit_events_block_mutation`. (Note: the append-only trigger also blocks cascade deletes, so cleanup temporarily disabled **only that trigger** to remove the test rows, then re-enabled it.)

## 10. Manual steps still required

1. **Real-user lifecycle (you):** open the running app, go to `/auth/sign-up`, and register **using an email you control**. Because "Require Verification" is **false**, sign-up establishes a session immediately. Then verify: sign-up success → current user shown in the sidebar → **reload** (session persists) → **sign-out** → sign-in again. (Do **not** send any password here.)
2. **Trusted domains for production/preview:** register your future app origins with `neon neon-auth domain add https://<your-app-origin>` before pointing users at them (localhost is already allowed for dev).
3. **Production SMTP (before production):** the branch uses shared SMTP; production requires custom SMTP per Neon's production checklist (verification **links** need custom SMTP; **codes** work on shared).
4. **(Optional) verification:** if you later enable "Require Verification", set the UI's `requireEmailVerification` accordingly and add a verify-email view.

## 11. Readiness for deployment

**Ready for the authentication integration phase.** Managed Better Auth is provisioned and verified on `development`; the app implements the full email/password flow with server-side session verification, server-side authorization, membership linkage, and RLS-safe tenant scoping; offline + auth E2E suites are green; database URL/roles/RLS/data are intact.

**Before a production deploy:** complete the real-user verification (§10.1), register production trusted domains, configure custom SMTP, and deploy to the target host with **runtime-only** env vars (never `DATABASE_MIGRATION_URL`/owner credentials in the app runtime). Production branch remains untouched.
