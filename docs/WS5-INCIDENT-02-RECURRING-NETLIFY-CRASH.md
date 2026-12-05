# VELLUM — WS5-INC-02: Recurring Netlify Function Crash (Incident Report)

**Severity:** High (authenticated workspace pages 500 / Netlify "function crashed") · **Status:** ✅ **RESOLVED — verified end-to-end on live staging**
**New incident ID:** `01M9202NXY9244913SCESSE5AG` · **Function:** `___netlify-server-handler`
**Crash site:** authenticated `/overview` (and any DB-backed server render)
**Staging URL:** https://staging--vellum-staging.netlify.app · **Environment:** Next.js 16.5.0 · @netlify/plugin-nextjs (OpenNext) 5.16.10 · Node 22 · Neon PG 18 · Managed Better Auth · Neon **development** branch. Production untouched.

---

## 1. Evidence from the latest incident logs

Pulled with `netlify logs --deploy-id 6b13715fac1e1f353bb99d90 --source functions --since 72h --json` (the previously‑shipped deploy). The **exact same** uncaught exception recurred:

```
[2026-12-05T02:20:57.940Z][error] Uncaught Exception {"errorType":"TypeError","errorMessage":"b.mask is not a function",
  "stack":["TypeError: b.mask is not a function",
   " at a.exports.mask (/var/task/.next/server/chunks/753.js:1:1245)",
   " at r.frame (/var/task/.next/server/chunks/753.js:8:70687)",
   " at r.dispatch (/var/task/.next/server/chunks/753.js:8:73516)",
   " at r.send (/var/task/.next/server/chunks/753.js:8:73049)",
   " at I.send (/var/task/.next/server/chunks/753.js:9:16928)",
   " at Timeout._onTimeout (/var/task/.next/server/chunks/753.js:18:1108)",
   " at listOnTimeout (node:internal/timers:585:17)"]}
[2026-12-05T02:21:11.430Z] … same …
```
I reproduced it myself against the live URL via an authenticated flow (created a throwaway account, then `/onboarding` → the page returned the Next error boundary, digest `450139141`), producing repeat crashes at `02:26:10Z` and, on the redeploy attempt, `02:39:56Z`. The **byte-identical offsets** across deploys (`753.js:1:1245`) proved the running function bundle had **not changed**.

## 2. Proven root cause

The crash is **`ws` (the WebSocket library used by `@neondatabase/serverless` for Neon DB connections) failing to mask outbound frames**, thrown from a **deferred `setTimeout` send** after the response:

- `@neondatabase/serverless` (bundled at `chunks/753.js`) defers `ws.send()` via `setTimeout(()=>{ … this.ws.send(...) })`. That callback runs **after the SSR response completes** (a DB keepalive / pipelined frame). Because the process/serverless context is being torn down (`State transition from InvocationResponse … 403`), a throw here becomes an **uncaught exception → Netlify "unknown error."**
- The throw is `b.mask is not a function`. In `ws`'s `buffer-util`, `module.exports.mask` is **reassigned after export** to call an optional native module: `b=c(39727); a.exports.mask=function(…){ … b.mask(…) }` — i.e. it delegates to bundled `bufferutil`. In the Netlify/OpenNext webpack bundle, module `39727` (the optional `bufferutil` addon) does **not** expose a working `mask`, so the reassigned function throws `b.mask is not a function` for any frame ≥48 bytes (a keepalive frame qualifies).

**Why WS5-INC-01 did not fix it (two independent misses):**
1. **Stale cached function bundle was shipped.** The INC-01 deploy reused Netlify's cached function bundle (`Deploying functions from cache …`) still built from the original `ws@8.23.1`; `--skip-functions-cache` was not used. So even the `ws` pin never reached the running function (identical offsets confirm it).
2. **The `ws` pin was not the real fix.** Even a freshly rebuilt bundle (verified `websocketMask` occurrences = **0**, i.e. `ws@8.18.0` exactly) **still crashed** — because both 8.18.0 and 8.23.1 share the `module.exports.mask → bufferutil.mask` fast-path that webpack mis-bundles. Pinning `ws` was necessary-but-insufficient.

## 3. Difference from WS5-INC-01

| | WS5-INC-01 | WS5-INC-02 |
|---|---|---|
| Symptom | Same `b.mask is not a function` | Same symptom, but **recurred** |
| Believed cause | `ws@8.23.1`'s `http.websocketMask` path | **Real**: ws `bufferutil` fast-path (all versions) + **stale cached function bundle** |
| Fix attempted | Pin `ws@8.18.0` | **`WS_NO_BUFFER_UTIL=1`** (force pure-JS mask) + **`--skip-functions-cache`** redeploy |
| Bundle verification | Not performed on the *deployed* function | Verified on the deployed function + full authenticated live test |

## 4. Files / functions fixed

| File | Change |
|---|---|
| `netlify.toml` | Added `WS_NO_BUFFER_UTIL = "1"` under `[build.environment]` **and** set the same as a Netlify env var (all contexts/scopes, incl. functions runtime). This makes `ws` skip the optional `bufferutil` fast-path and use its **pure-JS** frame masking (the branch that requires no native addon and survives bundling). |
| `package.json` | Kept `ws` pinned to `8.18.0` (deps + `pnpm.overrides`) — correct hygiene, but no longer the sole fix. |
| `src/lib/db/ws-pin.test.ts` | Added a regression test asserting `netlify.toml` sets `WS_NO_BUFFER_UTIL=1` (plus the existing ws-pin + no-`websocketMask` checks). |
| `tests-staging/authenticated-flow.spec.ts` | New **authenticated** live E2E: signup → onboarding → create workspace → Overview → Portfolio → sign-out → sign-in → Overview, asserting no Netlify crash page, no server-error boundary, no 5xx. |

The `repository.ts` fix from WS5-INC-01 (redirect on no workspace context instead of throwing) is present and correct in the deployed bundle; it was not the cause of this crash.

**What was NOT done (per constraints):** Neon Auth not disabled, RLS untouched, server-side authorization/route guards preserved, runtime still uses pooled `vellum_runtime` (no owner credential), no generic catch added, no security-weakening config.

## 5. Regression tests (all PASS on the fixed source)

| Gate | Result |
|---|---|
| `pnpm lint` | **0 / 0** |
| `pnpm typecheck` | **0** |
| `pnpm test:unit` | **54 / 54** (+1 config regression) |
| `pnpm build` | **PASS** |
| `pnpm test:e2e` (demo) | **75 / 75** |
| `playwright test --config=playwright.auth.config.ts` | **8 / 8** |
| Live staging suite (public smoke + authenticated cycle) | **7 / 7** |

## 6. Bundle verification (final deploy `6b137acae847520fa2216a78`)

- Deployed function `.next/server/chunks` `websocketMask` occurrences: **0**
- `.env.local` present inside the function bundle: **False** (owner/migration credentials **not** shipped)
- `postgresql://…@` connection-string literals anywhere in the bundle: **0**
- ws version: `node_modules/ws` = **8.18.0**, no `ws@8.23.1` copy present (`pnpm-lock.yaml` resolves only `ws@8.18.0`)
- Runtime env `WS_NO_BUFFER_UTIL = 1` (verified via `netlify env:get`; forces pure-JS mask via the `!process.env.WS_NO_BUFFER_UTIL` guard in the shipped `753.js`)

## 7. New deployment

- **Deployment ID:** `6b137acae847520fa2216a78` (branch-deploy context, `published=no`), same URL **https://staging--vellum-staging.netlify.app**.
- `netlify deploy --build --alias staging --skip-functions-cache` (never `--prod`), `.env.local` removed during build → **fresh function bundle**.
- Build completed in ~5m44s; bundles the fixed `ws` + `WS_NO_BUFFER_UTIL=1` env.

## 8. Live authenticated route test (success criteria met)

Playwright authenticated cycle against the live URL — **PASS**:
sign-up → **onboarding** → **create workspace** (Sample Workspace) → **Overview** (renders real SSR + DB content: workspace "Sample Workspace", Principal "Incident Two Tester") → **Portfolio** (renders) → **sign-out** → **sign-in** (returning user) → **Overview**. No "This function has crashed", no server-error boundary, no 5xx. Screenshots: `docs/ws5-screenshots/incident02/{01-onboarding,02-overview,03-portfolio,04-overview-after-login}.png`.

Public smoke also PASS: `/auth/sign-in` 200, `/auth/sign-up` 200, `/overview` (unauth) 307→sign-in, `/api/auth/ok` 200, invalid credentials rejected by live Neon Auth, no mobile overflow, no console errors.

## 9. Function error logs after deploy

`netlify logs --source functions --level error --level fatal --since 15m` after the authenticated cycle: **0 error/fatal entries** (previously: repeated `b.mask is not a function` + `Failed query: select * from app_user_workspaces`). No `b.mask`, no uncaught exception, no failed DB query.

## 10. Proof production was not touched

- **Netlify:** every deploy is `branch-deploy` with `published=no`; site `published_deploy = NULL` → **never promoted to production**. No `--prod` used.
- **Neon:** production branch `br-twilight-band-bd75vn6k` intact (default); work only on `development`. RLS remaining ENABLED+FORCED 23/23; runtime = pooled `vellum_runtime`; owner/migration credentials not in the deployment. No schema/role changes; no billing changes (Netlify Free).

## 11. Remaining risks / notes

- **Fragile WS lifecycle:** the deeper architectural point stands — `@neondatabase/serverless` over `ws` issues deferred `send()` callbacks that can outlive the SSR response. `WS_NO_BUFFER_UTIL=1` removes the crashing mask path and is verified, but if a future runtime/bundler change reintroduces incompatibilities, re-test. A longer-term option (evaluate before adopting): a transport that doesn't keep an app-managed socket (e.g. Neon HTTP for read-only server renders), but interactive transactions/RLS context still require the WebSocket `Pool`, so this needs a careful design review (out of scope for the incident fix).
- **E2E test accounts:** the authenticated staging test creates throwaway accounts (`inc02-*@vellum-staging.test`) + workspaces on the dev branch. These are isolated test tenants, blocked by RLS from other tenants; they can be cleaned up later if desired.
- **Middleware (`proxy.ts`)** remains intentionally removed (OpenNext 5.16.10 / Next 16.5 edge-middleware bundling gap); server-side guards enforce protection. Re-add when the adapter supports it.
- **Owner test account** untouched; owner may still sign in on staging for their own verification.

**Conclusion:** Root cause proven from the recurring stack trace — `ws`'s `bufferutil` fast-path mis-bundles under Netlify/OpenNext and a **stale cached function bundle** had masked the earlier pin. Fixed with `WS_NO_BUFFER_UTIL=1` (pure-JS masking) + a forced-fresh (`--skip-functions-cache`) deploy. The complete authenticated user journey (login → onboarding → create workspace → Overview → Portfolio) is verified crash-free on the live staging URL with **0** function error/fatal logs. **Resolved.**

---

## 12. Addendum — secondary bug found by stress testing (WS5-INC-02b)

A deliberate **stress test** (signup → create workspace → visit 8 authenticated DB-backed routes × 3 rounds with delays, to force deferred `ws` timers) confirmed the `b.mask` crash is gone, but surfaced a **separate, real bug** that the demo E2E had never caught:

```
⨯ TypeError: Cannot read properties of undefined (reading 'id')
  at C (…/app/(workspace)/reports/page.js)   ← repeated (once per /reports visit)
```

**Cause:** `src/components/reports/reports-workspace.tsx` did `useState(definitions[0].id)` and `definitions.find(d => d.id === selectedId)!`. For a **freshly-created (empty) workspace**, the DB loader returns `reportDefinitions: []`, so `definitions[0]` is `undefined` → the `/reports` page crashed. The demo E2E missed it because fixtures always contain report definitions.

**Fix (minimal, graceful empty state):** `selectedId` is now nullable with safe lookups (`definitions[0]?.id ?? null`, `.find(...) ?? null`), and the component renders a proper empty state ("No reports available yet") when there are no definitions — no crash, no data loss. Verified other modules (`approval-queue.tsx` already guards `changes.length > 0`).

**Redeploy:** deploy **`6b1384380f4bce2accf96a50`** (staging alias, `--skip-functions-cache`, `.env.local` excluded). Full live staging suite (authenticated cycle + **stress: 24 render round-trips across overview/portfolio/entities/documents/operations/reports/audit/administration** + public smoke) = **8/8 PASS**, and the final deploy's function error/fatal logs (last 12 min, after all testing) = **0**.

## 13. Known gap / recommendations

- **Committed demo E2E runs in fixtures mode** and therefore cannot catch **empty-database** rendering bugs (this is exactly how the `/reports` bug slipped through).
- **WS lifecycle:** `WS_NO_BUFFER_UTIL=1` removes the crash path; the deferred-`send` architecture of `@neondatabase/serverless` remains (a longer-term transport redesign, e.g. Neon HTTP for read-only renders, is a separate, careful piece of work).
- **Middleware (`proxy.ts`)** still intentionally removed pending OpenNext support for Next 16.5 edge middleware; server-side guards enforce protection.

## 14. Follow-up completed (process gap closed + test data purged)

1. **Authenticated DB-mode regression suite (automation added).** New `tests-staging/authenticated.spec.ts` — an authenticated journey (signup → onboarding → create workspace → **sweep of ALL workspace modules, including `/reports`** → Overview/Portfolio → sign-out → sign-in) that runs against a real database and asserts empty workspaces render **without crash / server-error / 5xx**. This is the coverage the fixtures-based demo suite lacked. Wired to `pnpm test:staging` (`playwright test --config=playwright.staging.config.ts`). Re-run on the live staging URL: **8/8 PASS**.
2. **Self-service test-data cleanup (automation added).** `scripts/cleanup-staging-testdata.ts` + `pnpm cleanup:staging-testdata` — purges only `@vellum-staging.test` auth users and "Sample Workspace" workspaces owned exclusively by them (aborts if any non-test member exists; never prints secrets). Proved working (`ok=2 fail=0` after a Windows `shell:true` fix).
3. **Existing test data purged.** Deleted **14** throwaway auth users and **8** test "Sample Workspace" workspaces created during the INC-02 investigation. Verified final state: **1 real user** (`juwindar.dev@gmail.com`) + **1 real workspace** ("New Workspace") preserved; **0 test users**; RLS still **23/23 enabled+forced**; append-only trigger intact.
4. **Gates green:** lint 0 · typecheck 0 · unit 54/54 · build OK · demo E2E 75/75 · auth E2E 8/8 · live staging suite 8/8.

**Status:** WS5-INC-02 fully resolved; the empty-database bug class is now covered by an automated authenticated suite, and the project's test data is clean.

## 15. Automation & transport follow-through

- **CI (offline gates):** `.github/workflows/ci.yml` — runs lint, typecheck, unit, build, and the fixtures-mode demo E2E on every push/PR (no secrets needed).
- **Staging E2E (opt-in):** `.github/workflows/staging-e2e.yml` — nightly/manual live authenticated suite + automatic `cleanup:staging-testdata`; gated by repo variable `RUN_STAGING_E2E` and repo secrets (`STAGING_*`).
- **DB transport decision:** `docs/WS5-DB-TRANSPORT-FEASIBILITY.md` — migrating to the Neon **HTTP** driver to eliminate the post-response WS callback is **not viable** (it cannot express VELLUM's interactive, transaction-local `SET LOCAL` RLS context used at 16 call sites). Adopted: keep pooled WebSocket + `WS_NO_BUFFER_UTIL=1` hardening (+ optional future per-request close, pending load tests).
