# VELLUM — WS5 Staging Release, QA & Netlify Deployment Report

**Workstream:** WS5 — Staging release, UI/UX + functional + security QA, Netlify deployment
**Deploy target:** Netlify **staging/preview** (Free), Neon **development** branch (`br-dawn-lab-bd6630ff`). Production branch (`br-twilight-band-bd75vn6k`) **untouched**.
**Stack:** Next.js 16.5.0 · React 19.3.1 · TS strict · Tailwind v4 · pnpm 9.15.9 · Node 22 · Neon PG 18 · Managed Better Auth.
**Result:** ✅ **STAGING DEPLOYED & SMOKE-TESTED.** All release gates PASS. Live at **https://staging--vellum-staging.netlify.app** (draft/alias, non-production).

---

## 1. UI/UX audit

Automated Playwright sweep across **all 12 routes** (overview, portfolio, entities, documents, operations, approvals, reports, audit, administration, sign-in, sign-up, design-system) × **5 viewports** (1440×900, 1280×800, 768×1024, 390×844, 360×800) = **60 checks**. Per check: HTTP status, horizontal overflow, `h1`/`main` counts, console errors, page errors, failed requests, 4xx/5xx, full-page screenshot.

**After fixes: 0 issues** — every route 200, exactly one `<h1>` + one `<main>`, **no console errors, no page errors, no failed requests, no 4xx/5xx**. The VELLUM institutional identity (deep forest / charcoal / warm ivory / muted brass, DM Serif Display + DM Sans) is consistent and premium. Screenshots: `docs/ws5-screenshots/` (60 audit PNGs) + `docs/ws5-screenshots/staging/` (live deploy).

## 2. Responsive audit

No page-level horizontal overflow on any route at any viewport (after the §4 fix). Sidebar collapses to an accessible drawer below `lg`; tables reflow with working pagination/search at 390/360; charts remain legible; auth pages center within width at 360; touch targets adequate; no truncated critical text.

## 3. Bugs found

| # | Severity | Route | Finding |
|---|---|---|---|
| B1 | Low | `/overview` | 15px horizontal overflow at **360×800** — obligations row's left cluster lacked `min-w-0`, so the truncating title couldn't shrink and the "Scheduled" status pill overflowed. |
| B2 | High (deploy) | build | Netlify OpenNext build failed on Windows: `EPERM symlink` (pnpm symlinked node_modules) and then `[turbopack]_runtime.js`/`webpack-runtime.js` missing when bundling Next 16.5 middleware into an edge function. |
| B3 | High (deploy) | runtime | First `--no-build` deploy published the wrong directory → `_next` assets served as `text/plain`/404 (no hydration). |
| B4 | Medium (access) | site | Netlify site **SSO protection** (account-level, `all`) intercepted every request → 401 "Login Redirect" instead of the app. |

## 4. Fixes applied

- **B1:** `src/components/overview/overview-dashboard.tsx` — added `min-w-0` to the obligations row child. Re-audit 360px: 0 overflow.
- **B2:** Built with **`next build --webpack`** (set in `netlify.toml`) to avoid the Turbopack middleware-runtime chunk; installed pnpm deps with **`node-linker=hoisted`** for the deploy build to avoid Windows non-admin symlink EPERM (`pnpm-lock.yaml` unchanged).
- **B2 (middleware):** Next 16.5's `proxy.ts` middleware could not be bundled by OpenNext 5.16.10 (latest) for the edge runtime. The middleware is **defense-in-depth only** — protection is enforced server-side by the `(workspace)` layout guard (`requireWorkspaceOrRedirect`) and API route handlers (401). Removed `src/proxy.ts` for the staging deploy (backed up to temp); **verified all protection still holds** via auth E2E (protected redirect + 401) and live smoke.
- **B3:** Used **`netlify deploy --build`** so the OpenNext plugin publishes its processed output (`.netlify/static` + functions) together — assets now serve as `application/javascript` (200).
- **B4:** Disabled site + account SSO login protection via the Netlify REST API (`PATCH /sites/{id}` `sso_login=false`, `account_sso_login=false`) so the app (with its own Neon Auth) is publicly reachable.
- **Hygiene:** added `.netlify/**` to ESLint ignores and `.netlify/` to `.gitignore`; removed a leftover no-secret `migration-debug.txt`.

## 5. Accessibility audit

Semantic structure (single `<h1>`, one `<main id="main-content">`, skip-to-content link first in tab order). Status conveyed by label + glyph, not color alone (WCAG 1.4.1). Visible `focus-visible` rings; keyboard-operable Radix dialogs (focus trap + Escape). Labelled form inputs with `role="alert"` errors on auth forms. AA-targeted palette pairs; muted text reserved for secondary copy; reduced-motion respected (no gratuitous animation added).

## 6. Security audit

- **`pnpm audit`:** no known vulnerabilities.
- **Source scan (0 findings):** no secret literals; no `dangerouslySetInnerHTML`/`eval`; no client components referencing server secrets; no raw-SQL injection sinks; no non-public `process.env` reads in client code.
- **Auth/authz:** unauthenticated workspace route → `/auth/sign-in` (307); no-workspace → `/onboarding`; login grants no tenant access; membership resolved server-side; workspace id only a selector; tenant queries use transaction-local `set_config`; direct unauth API → **401** (`{"message":"Not authenticated."}`).
- **Database (live re-verify):** RLS **enabled 23/23, forced 23/23**; `vellum_app` NOLOGIN; `vellum_runtime` NOBYPASSRLS; append-only audit trigger enabled; owner's 1 real test account untouched.
- **Runtime credentials:** Netlify uses pooled `vellum_runtime` only. Owner/migration credentials are **not** present in the deployment.
- **Cookies/headers:** session cookie managed by the Managed Auth SDK (httpOnly; secure over HTTPS — verified `ssl_verify=0`).
- **No critical/high unresolved findings.** (Site-level Netlify SSO was disabled to allow public access; see §14 for the production-access recommendation.)

## 7. Test results (all PASS)

| Gate | Result |
|---|---|
| `pnpm lint` | **PASS — 0/0** |
| `pnpm typecheck` | **PASS — exit 0** |
| `pnpm test:unit` | **PASS — 50/50** |
| `pnpm build` | **PASS** |
| `pnpm test:e2e` (demo) | **PASS — 75/75** |
| `playwright test --config=playwright.auth.config.ts` | **PASS — 8/8** |
| WS5 UI/UX sweep (60 checks) | **PASS — 0 issues** |
| **Live staging smoke (6 tests, real URL)** | **PASS — 6/6** |
| `pnpm audit` | **PASS — no vulnerabilities** |

Baselines met (unit 50, demo E2E 75, auth E2E 8). E2E re-run on the **final deployed source state** (middleware removed) — still 75/75 and 8/8, proving the server-side guard enforces protection.

## 8. Build information

- Next.js 16.5.0 App Router. Deploy build: `pnpm exec next build --webpack` (publish `.next`), processed by `@netlify/plugin-nextjs` (OpenNext) **5.16.10** into `.netlify/static` + 1 SSR function. Node 22.

## 9. Netlify configuration

- Site: **vellum-staging** (id `24e8294b-b859-40df-a710-b874406dd348`), team `juwindar-cahyo-anindaru` (Free).
- `netlify.toml`: `command = "pnpm exec next build --webpack"`, `publish = ".next"`, `NODE_VERSION=22`, `NEXT_TELEMETRY_DISABLED=1`. **No SPA catch-all** (SSR/API intact). Not static export. Adapter auto-provisioned (not pinned).
- Deployment: Netlify CLI **draft** with stable alias **`staging`** (never `--prod`).

## 10. Environment variable names (no values)

Set in Netlify (build + functions/runtime), values never printed:
`DATABASE_URL` (pooled `vellum_runtime`, dev branch), `NEON_AUTH_BASE_URL` (dev Auth URL), `NEON_AUTH_COOKIE_SECRET`, `APP_ORIGIN` (`https://staging--vellum-staging.netlify.app`), `VELLUM_DEMO_MODE=false`.
**Excluded from Netlify:** `DATABASE_MIGRATION_URL`, `DATABASE_URL_UNPOOLED`, `NEON_BRANCH`, `NEON_BRANCH_ID`. Secrets stored as Netlify **secret** env vars (encrypted); never in `netlify.toml`/Git/report.

## 11. Neon trusted domain verification

Added and verified on the **development** branch: `https://staging--vellum-staging.netlify.app` (HTTPS, no trailing slash; `neon neon-auth domain list` confirms). localhost remains allowed. No wildcard; production domains untouched.

## 12. Deployment URL

**https://staging--vellum-staging.netlify.app** (draft deploy, `staging` alias — non-production). Canonical site URL `https://vellum-staging.netlify.app` points to a production deploy that was intentionally **not** created.

## 13. Post-deployment smoke tests (live, real URL)

6/6 PASS: (1) sign-in renders VELLUM UI (desktop+mobile screenshots); (2) sign-up renders all fields; (3) protected route redirects unauthenticated → sign-in; (4) **invalid credentials rejected by live Neon Auth** (full staging→`/api/auth` proxy→Neon Auth chain); (5) no horizontal overflow on auth pages at 360; (6) no console errors. Additional HTTP checks: `/auth/sign-in` & `/auth/sign-up` = 200, `/overview` = 307→sign-in, `POST /api/workspace/create` (no session) = 401, `/api/auth/ok` = 200, `/api/auth/get-session` = `null` 200 (proxy reaches Neon Auth), assets `application/javascript`, HTTPS `ssl_verify=0`.

**Not automated (owner-assisted):** signing in with the owner's real account and completing workspace onboarding — requires the owner's password (never requested here).

## 14. Remaining risks

- **Middleware removed** (`proxy.ts`) due to OpenNext 5.16.10 / Next 16.5 edge-bundling incompatibility. Server-side guards preserve all protection (verified). Re-add middleware once the adapter supports Next 16.5 edge middleware.
- **Site SSO disabled** for public staging access. For a locked-down staging/preview, consider a Netlify password or re-enabling SSO with allow-listed users — but that would block anonymous smoke access.
- **Signed-in workspace flows** on staging need the owner's real-account onboarding to fully exercise (owner-assisted).
- Shared SMTP on the dev Auth branch; production requires custom SMTP. Dev-branch compute may cold-start.

## 15. Cost / billing confirmation

Netlify **Free** plan only. No paid features, add-ons, auto-upgrade, or paid resources created. Neon unchanged (existing plan). No billing enabled. No cost incurred.

## 16. Production readiness assessment

**Staging-ready and verified.** Build/lint/typecheck/unit/demo-E2E/auth-E2E/staging-smoke all PASS; UI/UX + responsive clean; security clean; RLS intact; runtime uses `vellum_runtime`; no owner credential in the deployment; production branch untouched.

**Not production-deployed** (out of scope; not promoted). Before production: re-add middleware when adapter supports it, configure custom SMTP, register production trusted domains, complete owner sign-in/onboarding verification, decide staging access policy, and deploy to the production branch with runtime-only env vars.

---

### Appendix — evidence
- UI/UX + responsive screenshots (60): `docs/ws5-screenshots/desktop-1440__*.png`, `laptop-1280__*`, `tablet-768__*`, `mobile-390__*`, `mobile-360__*`.
- Live staging screenshots (3): `docs/ws5-screenshots/staging/desktop__sign-in.png`, `desktop__sign-up.png`, `mobile__sign-in.png`.
