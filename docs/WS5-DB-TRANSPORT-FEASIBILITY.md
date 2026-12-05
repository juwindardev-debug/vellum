# VELLUM — DB Transport Feasibility & WS Lifecycle Hardening

**Purpose:** Decide whether to migrate the serverless database transport away from the Neon WebSocket driver to *fundamentally* eliminate the post-response WebSocket callback that caused the WS5-INC-02 crash class, and define the safe hardening that is adopted now.
**Status:** **Decision: KEEP the pooled WebSocket driver + `WS_NO_BUFFER_UTIL=1` hardening.** Migrating to the HTTP driver is **not viable** without redesigning the RLS/transaction model. No risky transport change is made.

---

## 1. The problem being solved

`@neondatabase/serverless` over the **WebSocket** transport keeps an app-managed socket; some frame writes (and the close frame) are flushed from a `setTimeout`, which can fire **after** the SSR/route response completes. When the mask path was broken (INC-02), that deferred `send()` threw uncaught → Netlify "function crashed". `WS_NO_BUFFER_UTIL=1` fixed the throw; the deferred-callback *pattern* remains as a latent risk if the runtime/bundler changes again.

## 2. Current architecture (evidence)

- Driver: `drizzle-orm/neon-serverless` over `@neondatabase/serverless` `Pool` (WebSocket) — `src/db/client.ts`.
- RLS enforcement is **transaction-local**: every tenant read/write runs in `withWorkspaceTx(workspaceId, fn)` which opens an **interactive transaction**, runs `select set_config('app.workspace_id', $1, true)` (`true` = `SET LOCAL`, transaction-scoped), then executes queries **in the same transaction/connection** so the RLS policies (`workspace_id = app_current_workspace_id()`) apply.
- **Coupling is pervasive:** `withWorkspaceTx(...)` is used in **16 call sites** (`repository.db.ts` ~12, `server.ts`, `approval-service.ts`, `task-service.ts`), plus 3 direct `.transaction()`/`set_config` uses. Writes (maker-checker approvals, audit) also require `SELECT … FOR UPDATE` row locking **inside** the transaction.

## 3. Options evaluated

| Option | Eliminates post-response WS callback? | Works with the RLS/transaction model? | Verdict |
|---|---|---|---|
| **A. Neon HTTP driver** (`neon()` + `drizzle-orm/neon-http`) | ✅ Yes — stateless, no socket, no deferred `send()` | ❌ **No.** HTTP is non-interactive: cannot open a transaction, run `SET LOCAL app.workspace_id`, and then run dependent queries on the same connection. `db.transaction()` over HTTP is a **non-interactive batch** (all statements queued up-front, no result-dependent control flow, no row locks). | **Not viable** without redesigning RLS context propagation |
| **B. Redesign RLS to not need `SET LOCAL`** (e.g., pass `workspace_id` as an explicit predicate to every query, or verify a per-request JWT claim inside policies) | ✅ (enables HTTP) | ⚠️ Large, high-risk: touches every query + the RLS policies; risk of a policy gap = cross-tenant leak. Directly conflicts with "don't weaken RLS / minimal change". | **Reject for now** |
| **C. Split transports** (HTTP for read-only dataset loads, WS for interactive writes) | Partial | ⚠️ Two data paths, double maintenance, RLS context handled two ways; read-only loads still need the workspace context. | **Not worth the complexity** |
| **D. Keep pooled WS + harden lifecycle** | N/A (mitigate) | ✅ Full compatibility | **Adopt** |

## 4. Decision & rationale

**Keep the pooled WebSocket driver.** The RLS security model depends on **interactive, transaction-local `SET LOCAL` context + row locking**; the HTTP driver cannot express that. Rewriting RLS to fit HTTP is a high-risk cross-cutting change that could introduce tenant-isolation gaps — unacceptable for a security-critical app to save a hardening step. Therefore the *fundamental* post-response-callback elimination is **not** pursued; instead we harden the WS lifecycle so a deferred callback can neither crash nor be triggered by a broken mask.

## 5. Hardening adopted (in production now)

1. **`WS_NO_BUFFER_UTIL=1`** (env, all scopes/contexts + `netlify.toml`): forces `ws`'s **pure-JS** frame masking — removes the `bufferutil` fast-path that mis-bundles and threw `b.mask is not a function`. Verified: `websocketMask` = 0 in the deployed bundle; authenticated + stress tests clean.
2. **`ws` pinned `8.18.0`** (deps + `pnpm.overrides`) with a regression test asserting the pin and the `WS_NO_BUFFER_UTIL` config (`src/lib/db/ws-pin.test.ts`).
3. **No owner/migration credentials in the function bundle** (deploy builds with `.env.local` excluded; bundle verified free of `postgresql://…@` literals). Runtime uses pooled `vellum_runtime` only.
4. **Function build pinned to Node 22** and built with `--webpack` (Turbopack middleware chunk is incompatible with the current OpenNext edge bundler).

## 6. Optional future work (documented, not done — requires load/perf validation)

- **Deterministic per-request connection close:** wrap serverless DB work so the Neon `Pool` is `.end()`ed in a `finally` at request end, guaranteeing the socket closes *within* the request rather than during Lambda freeze. Trade-off: loses warm connection reuse (Neon proxy already pools, so impact is modest). Would need load testing before adopting; **not applied now** because the crash is already resolved and this changes proven connection behavior.
- **Re-add `proxy.ts` middleware** once `@netlify/plugin-nextjs` supports Next 16.5 edge middleware (defense-in-depth; server-side guards already enforce protection).
- **Revisit HTTP** only if the RLS model is ever refactored to a per-request signed workspace claim — a dedicated, security-reviewed project.

## 7. Conclusion

The WS5-INC-02 crash class is addressed at the masking layer (`WS_NO_BUFFER_UTIL=1`) and verified end-to-end. A transport migration to Neon HTTP would remove the post-response callback entirely but is **incompatible with VELLUM's transaction-local RLS model** and is therefore **not recommended**. The current pooled-WebSocket + hardening posture is the correct, safe choice; the lifecycle-close optimization is noted for future, load-tested work.
