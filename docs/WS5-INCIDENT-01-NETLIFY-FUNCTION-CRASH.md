# VELLUM — WS5-INC-01: Netlify Server Function Crash (Incident Report)

**Severity:** High (staging authentication flows) · **Status:** ✅ **RESOLVED & REDEPLOYED** (verified on live staging URL)
**Staging URL:** https://staging--vellum-staging.netlify.app
**Function:** `___netlify-server-handler` · **Netlify internal error ID:** `01M91WY87XWGP7PSM7XNW26VSH`
**Environment:** Next.js 16.5.0 · @netlify/plugin-nextjs (OpenNext) 5.16.10 · Node 22 · Neon PG 18 · Managed Better Auth · Neon **development** branch (`br-dawn-lab-bd6630ff`). Production untouched.

---

## 1. Incident ID & timeline

- Netlify internal error ID: **`01M91WY87XWGP7PSM7XNW26VSH`**; user-facing: *"An unhandled error in the function code triggered an unknown error."*
- Function logs (`___netlify-server-handler`) show the crash window **2026-12-05 ~01:26:08–01:26:20Z** (repeated), preceded by an earlier window of page errors (~01:06–01:23Z).
- Investigation used the authenticated Netlify CLI (`netlify --version` = 27.23.0) and `netlify logs --source functions/server`.

## 2. Root cause (from the actual stack trace)

**Primary (the "unknown error" crash):**

```
Uncaught Exception {"errorType":"TypeError","errorMessage":"b.mask is not a function",
"stack":["TypeError: b.mask is not a function",
  " at a.exports.mask (/var/task/.next/server/chunks/753.js:1:1443)",
  " at s.frame (/var/task/.next/server/chunks/753.js:8:71384)",
  " at s.dispatch (...)", " at s.send (...)", " at K.send (...)",
  " at Timeout._onTimeout (...)" ]}
[ERROR] LAMBDA_RUNTIME Failed to post handler success response. Http response code: 403.
  {"errorMessage":"State transition from InvocationResponse ..."}
```

`a.exports.mask` / `s.frame` / `s.send` is the **`ws` WebSocket library** (frame masking / sender). `@neondatabase/serverless` uses `ws` for its WebSocket transport (we set `neonConfig.webSocketConstructor = ws` in `src/db/client.ts`). A `Timeout._onTimeout` → `send` means a **keepalive/close frame sent after the HTTP response completed**, i.e. the function had already returned, so the late throw became an **uncaught exception → Lambda "unknown error"**.

**Why `mask` was undefined — the version regression:** `package.json` allowed `ws@^8.23.1`. `ws@8.23.1`'s `lib/buffer-util.js` added a Node fast-path:
```js
const { websocketMask, websocketUnmask } = require('http');   // recent-Node APIs
module.exports = { concat, mask: _mask, /* … */ };
if (websocketMask) { module.exports.mask = function (…) { … websocketMask(…) … }; }
```
This **reassigns `module.exports.mask` after the export object** and relies on `require('http').websocketMask`. That pattern does not survive the Netlify/OpenNext bundling of the function, leaving `mask` undefined (or `websocketMask` a non-function) → `b.mask is not a function` when `ws` tries to mask an outbound frame. The earlier `ws@8.18.0` line uses the **pure-JS mask** with no `http` dependency and bundles cleanly.

**Evidence:** the previously-deployed server chunks contained the `websocketMask` fast-path (2 occurrences in `.next/server/chunks`); `node -e "typeof require('http').websocketMask"` on this runtime is `undefined`, so that branch is non-functional/mis-compiled.

**Secondary (logged page error, not the 500 crash):**
```
⨯ Error: No active workspace context (unauthenticated or no membership).
   at async OverviewPage (src\app\(workspace)\overview\page.tsx:17:19)
   at src\lib\data\repository.ts:35  (throw new Error("No active workspace context…"))
```
When `/overview` is hit unauthenticated, the layout guard redirects (307) but the page's data load also runs and **throws** (React render error). It does not produce the function crash, but it is a recurring unhandled server error and a latent concurrency risk (prerender aborting on a shared module). Fixed defensively (§4).

## 3. Files & functions involved

| File | Role |
|---|---|
| `package.json` | `dependencies.ws` was `^8.23.1` (regression introduced by the caret) |
| `src/db/client.ts` | `import ws from "ws"; neonConfig.webSocketConstructor = ws` — the `ws` used by Neon DB |
| `.next/server/chunks/753.js` (deployed) | Bundled `ws` (`buffer-util`/`sender`) — crash site |
| `src/lib/data/repository.ts` | `resolveDataset()` threw on missing workspace context (secondary error) |
| `src/app/(workspace)/overview/page.tsx` | Calls `getWorkspaceDataset()` (secondary error path) |

## 4. Fix (minimal, precise)

1. **Pin `ws` to `8.18.0`** in both `dependencies` and `pnpm.overrides` (forces a single version for all transitive consumers; removes the `http.websocketMask` fast-path). `@neondatabase/serverless@1.2.2` uses the standard WebSocket API and is compatible with 8.18.0 (verified with a live DB round-trip as `vellum_runtime` on `br-dawn-lab-bd6630ff`).
   - *Did not* add a generic try/catch (would hide the crash), did not disable auth/security, did not change DB schema/roles.
2. **`src/lib/data/repository.ts`** — replaced the `throw new Error("No active workspace context…")` with a precise redirect by auth state: `unauthenticated → /auth/sign-in`, `no_workspace → /onboarding`, else load the tenant dataset. This preserves all server-side authorization (session verified server-side; membership resolved server-side) and eliminates the recurring unhandled error.
3. **Regression test** added: `src/lib/db/ws-pin.test.ts` — asserts `ws` is pinned to an **exact** version in deps + overrides, that the installed `ws/lib/buffer-util.js` does **not** reference `websocketMask`/`websocketUnmask`, and that `ws` loads. Fails loudly if a future caret bump reintroduces the fragile path.
4. **Security hardening during redeploy:** the Netlify CLI had been copying the local `.env.local` (which contains owner-only `DATABASE_MIGRATION_URL`/`DATABASE_URL_UNPOOLED`) into the function bundle. Removed `.env.local` for the deploy build (app builds env-free; runtime config comes from Netlify env vars) and confirmed the bundle no longer contains any `postgresql://…@` connection string.

## 5. Regression tests (all PASS on the fixed source)

| Gate | Result |
|---|---|
| `pnpm lint` | **0 / 0** |
| `pnpm typecheck` | **0** |
| `pnpm test:unit` | **53 / 53** (was 50; +3 ws-pin regression) |
| `pnpm build` | **PASS** |
| `pnpm test:e2e` (demo) | **75 / 75** |
| `playwright test --config=playwright.auth.config.ts` | **8 / 8** |
| Live staging smoke (6) | **6 / 6** |

Auth coverage confirmed: sign-in renders, password tab works, email-code tab works, invalid credentials handled, unauthenticated route → 307 redirect, unauthenticated API → 401, **no server-function crash**.

## 6. Redeployment result

- Redeployed to the **staging alias only** via `netlify deploy --build --alias staging` (never `--prod`).
- Live deploy: **`6b13715fac1e1f353bb99d90`** (branch-deploy context, `published=no`), same URL **https://staging--vellum-staging.netlify.app**.
- New function bundle verified: `websocketMask` occurrences = **0**; `.env.local` present in bundle = **False**; connection-string literals = **0**.
- New deploy function logs (error+fatal, 30m): **0** — no `b.mask`, no `Uncaught Exception`, no `No active workspace context`.

## 7. HTTP smoke tests (live URL)

| Route | Method | Status |
|---|---|---|
| `/auth/sign-in` | GET | **200** |
| `/auth/sign-up` | GET | **200** |
| `/overview` (unauth) | GET | **307 → /auth/sign-in** |
| `/portfolio` (unauth) | GET | **307 → /auth/sign-in** |
| `/api/auth/ok` | GET | **200** |
| `/api/auth/get-session` | GET | **200** (`null`) |
| `/api/workspace/create` (no session) | POST | **401** `{"message":"Not authenticated."}` |

Live Playwright smoke (real URL): 6/6 PASS (sign-in UI, sign-up fields, protected redirect, **invalid credentials rejected by live Neon Auth**, no mobile overflow, no console errors).

## 8. Proof production was not changed

- **Netlify:** every deploy is `branch-deploy` context with `published=no`; site `published_deploy = NULL` → **never promoted to production**. No `--prod` used.
- **Neon:** production branch `br-twilight-band-bd75vn6k` intact (default); work only on `development` (`br-dawn-lab-bd6630ff`). Neon Auth trusted domains on development = only `https://staging--vellum-staging.netlify.app` (+ localhost default). No DB schema/role/RLS changes (RLS remains ENABLED+FORCED 23/23; runtime = pooled `vellum_runtime`; owner creds not in the deployment).
- No cost/billing changes (Netlify Free).

## 9. Remaining risks

- **DB WebSocket keepalive after response:** with `ws@8.18.0` the masking bug is gone, but the architectural point remains — `@neondatabase/serverless` over `ws` keeps a socket that can outlive the response. If a future Node runtime changes `http` APIs again, re-verify. The pinned + tested `ws` guards this.
- **Owner-account authenticated flows:** full signed-in workspace rendering (DB-backed pages) still requires the owner to sign in on staging (I did not use/ask for the password). Public auth flows + live DB connectivity are verified; recommend the owner do a signed-in pass (see below).
- **Middleware (`proxy.ts`)** remains intentionally removed (OpenNext 5.16.10 can't bundle Next 16.5 edge middleware); server-side guards enforce protection. Re-add when the adapter supports it.
- **Recommended owner action (no credentials needed in chat):** sign in on the staging URL with the owner's test account and open Overview/Portfolio/etc. to confirm the authenticated DB-backed pages; if any signed-in error appears, share the Netlify function log timestamp (not any password).

**Conclusion:** Root cause identified from the server stack trace (`ws@8.23.1` `b.mask is not a function` on the Neon DB WebSocket keepalive), fixed by pinning `ws@8.18.0` and hardening the data-layer redirect, with a regression test. All gates PASS, staging redeployed to the same URL, function logs clean, and live smoke verified. **Resolved.**
