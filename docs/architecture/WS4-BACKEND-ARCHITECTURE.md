# VELLUM — WS4 Backend Architecture

**Status:** Implemented (offline). Live Neon integration is gated on manual setup
(see `docs/NEON-MANUAL-SETUP.md`). No deployment performed.

## 1. System context

```
Browser (React 19 / Next 16 App Router)
   │  server components + server actions + route handlers
   ▼
Next.js server (Node 22)  ──────────────────────────────┐
   │  src/lib/auth/*      (session, RBAC policy)          │
   │  src/lib/services/*  (transactions, audit, csv)      │
   │  src/lib/storage/*   (S3 presign, validation)        │
   │  src/lib/data/*      (repository seam + DTOs)        │
   ▼                                                       │
src/db/client.ts  ── Drizzle (neon-serverless WebSocket Pool)
   │                                                       │
   ├──► Neon PostgreSQL  (public schema, RLS)             │
   │      • tenant tables (workspace_id, composite FKs)   │
   │      • audit_events (append-only trigger)            │
   └──► Neon Object Storage (S3-compatible, PRIVATE bucket) ┘
        • presigned PUT/GET, short-lived
Neon Managed Better Auth  ──► managed `neon_auth` schema (identity only)
```

**Boundaries:** all Neon/Drizzle/storage access is server-only (`import
"server-only"` guards). No connection string, storage key, or signing secret is
ever bundled to the client. The UI consumes **domain DTOs** from the repository
seam, never raw SQL rows.

## 2. Data flow & repository seam

`src/lib/data/repository.ts` is the single boundary the UI uses
(`getWorkspaceDataset()`). It dispatches on `getDataMode()`:

- **`database`** → `src/lib/data/repository.db.ts` (Drizzle reads inside
  `withWorkspaceTx`, row→DTO mappers). The workspace id comes from the verified
  server session + DB membership — never from client input.
- **`fixtures`** → the deterministic synthetic dataset (explicit demo/testing).

The DB module is **lazily imported** so demo/tests never load the Neon client.
`getDataMode()` **fails closed in production** when no `DATABASE_URL` is present
unless `VELLUM_DEMO_MODE=true` is explicitly set. There is no silent fallback.

## 3. Tenancy

- Every tenant table carries a non-null `workspace_id`.
- Each such table has `unique(workspace_id, id)` so **composite foreign keys**
  enforce that child rows can never reference a parent in another workspace.
- Two isolation layers: (a) explicit `eq(table.workspace_id, ctx.workspaceId)`
  filters in every service/repository query; (b) **PostgreSQL RLS** as defense
  in depth, scoped by a transaction-local `app.workspace_id` setting.

## 4. Authentication (Neon Managed Better Auth)

- Identity/session live in the managed `neon_auth` schema — **never modified**.
- We store only the managed auth **user id** in `workspace_memberships.user_id`.
- The live SDK is wired at exactly one boundary: `src/lib/auth/neon-auth-adapter.ts`.
  Because no Neon project is configured in this environment, that adapter is
  implemented to report `isLive=false` and the server boundary
  (`src/lib/auth/server.ts`) **fails closed** in database mode rather than
  fabricating a session. In explicit demo mode it uses a clearly-labelled
  synthetic demo actor. There is no hard-coded password anywhere.

## 5. RBAC (custom, server-authoritative)

- Permission catalogue + role→permission grants: `src/lib/auth/permissions.ts`
  (default-deny; derived from and documenting the WS3 matrix).
- Central policy: `src/lib/auth/authorize.ts` (`can`, `requirePermission`) — one
  auditable path. Server-bound guards in `src/lib/auth/server.ts`
  (`requireAuthenticatedActor`, `requireWorkspaceMembership`,
  `requirePermissionFor`) build the Actor/Context from verified session +
  membership only.
- The Administration matrix UI is derived from the **same** policy
  (`src/lib/auth/role-matrix.ts`), so what users see equals what is enforced.

## 6. Row-Level Security

- RLS enabled + `FORCE` on all 23 tenant tables (`drizzle/migrations/0001_security_rls.sql`).
- Policy: `workspace_id = app_current_workspace_id()` for USING and WITH CHECK;
  `workspaces` uses `id = app_current_workspace_id()`.
- Context set **transaction-locally** via `set_config('app.workspace_id', …, true)`
  inside `withWorkspaceTx` — never session-level (pooled connections are reused).
- Missing context → `NULL` → no rows / denied writes (fail closed).
- Runtime role `vellum_app` is `NOBYPASSRLS NOSUPERUSER`, does **not** own tables,
  and cannot UPDATE/DELETE/TRUNCATE `audit_events`.

## 7. Transactions

`withWorkspaceTx(workspaceId, fn)` runs `fn` in a single Drizzle transaction after
setting the RLS context. Maker-checker approvals (`approval-service.ts`) and task
status changes (`task-service.ts`) each perform, atomically:
`SELECT … FOR UPDATE` → pure policy check → UPDATE → INSERT action/audit. Any
failure rolls back every write.

## 8. Object storage

`src/lib/storage/client.ts` (server-only) wraps the S3-compatible Neon Object
Storage with path-style addressing. Uploads are validated
(`file-validation.ts`: allow-list + MIME + **magic bytes** + size) then stored
under **opaque UUID keys**; the original filename is stored separately in PG.
Downloads are short-lived (90s) presigned GET URLs issued only after an
authorization + document-state check, and each issuance is audited. The bucket is
private; a key is never a public URL.

## 9. Deployment boundary (WS5, not now)

- Target: GitHub + Netlify Free; Neon dev/prod branches; runtime role for the
  app, owner role for migrations only (never on Netlify).
- Node 22 LTS; Netlify OpenNext adapter compatibility to be verified in WS5.
- **No deployment, domain, paid service, or auto-recharge in WS4.**
