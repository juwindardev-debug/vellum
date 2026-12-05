# VELLUM — WORKSTREAM 4
## Backend, Identity, Multi-Tenant Security & Persistence

**Status:** Execution brief — pending KryptonCode implementation  
**Product:** VELLUM — Private Office & Holdings Intelligence Platform  
**Repository baseline:** Next.js 16.5.0 · React 19.3.1 · TypeScript strict · Tailwind CSS v4 · pnpm  
**Deployment target (later WS5):** GitHub + Netlify Free  
**Backend target:** Neon Free — PostgreSQL + Managed Better Auth + Object Storage  
**ORM / validation:** Drizzle ORM + Drizzle Kit + Zod  
**AI coding configuration:** DeepSeek V4.1 Flash, HIGH reasoning. Use MAX only for a specific complex blocker after HIGH has failed.

---

# 0. EXECUTIVE OBJECTIVE

Turn the completed WS1–WS3 frontend into a real, secure, persistent multi-tenant application while preserving its established design system and user experience.

WS1–WS3 already provide:
- Executive Overview and Asset Register.
- Entity Directory, Entity Detail, Ownership Graph and accessible list alternative.
- Document Vault and document detail/preview UI.
- Operations, tasks and obligations.
- Approval Center.
- Reports and CSV export.
- Audit & Activity.
- Administration, members, roles and permission matrix UI.
- Typed domain contracts, deterministic synthetic fixtures, pure selectors and async repository seam.
- 75 committed Playwright tests.

**Do not rebuild these modules.** Connect their existing contracts and screens to persistent services with minimal visual change.

At the end of WS4, a user should be able to sign in, create or join a workspace, see tenant-scoped data, manage records according to real server-enforced permissions, upload and retrieve private documents, process approvals safely, and generate reports backed by PostgreSQL.

This workstream does not include production deployment or public launch. Do not deploy to Netlify or publish the app. Do not create paid services or enable automatic billing.

# 1. NON-NEGOTIABLE RULES

1. Preserve all approved WS1–WS3 visual identity, layouts, navigation, interaction patterns and existing behavior unless a real backend integration requires a clearly justified change.
2. Do not rebuild the app from scratch.
3. Do not replace the current repository/service seam with direct database queries in UI components.
4. All Neon, Drizzle and storage access must be server-side. No database URL, Neon API key, storage credential, signing secret or privileged token may reach browser code.
5. Every business query and mutation must be scoped to an authenticated user and an authorized workspace.
6. Authorization must be enforced on the server for every read and write. Hiding buttons or filtering client-side is not authorization.
7. PostgreSQL RLS must provide defense in depth for workspace-scoped tables. It must fail closed when workspace context is absent.
8. Use migrations. Do not use `drizzle-kit push` against a persistent shared database as the deployment/migration strategy.
9. Use transactions for approvals, task/obligation mutations that emit audit events, and other multi-table state transitions.
10. Audit events are append-only from the application runtime. Do not claim cryptographic immutability or formal compliance certification.
11. Do not use public object-storage buckets for private VELLUM documents.
12. Never silently fall back to synthetic fixtures in production. Fixtures remain for tests and explicit local/demo setup only.
13. Do not print or expose environment variable values in logs or reports. Do not ask the user to paste secrets into chat.
14. Do not modify or write to Neon’s managed `neon_auth` schema. Treat it as managed identity infrastructure.
15. Do not add paid email, malware-scanning, monitoring, analytics, or storage services. If a capability needs an unavailable paid dependency, document the limitation and fail safely.
16. Keep the target cost at Rp0/month within free-plan quotas. No auto-recharge, paid upgrade, paid domain, or unexpected service provisioning.
17. Do not weaken or delete the existing 75 Playwright tests to make the suite pass.
18. If Neon credentials or account access are not configured, continue only with work that can be completed safely offline. Do not invent credentials, provision a project without authorization, or claim live integration tests passed. Produce a precise manual setup checklist and stop at the relevant gate.

# 2. PREFLIGHT — INSPECT, DO NOT GUESS

Before editing:

1. Read:
   - `docs/WORKSTREAM-1-IMPLEMENTATION-REPORT.md`
   - `docs/WORKSTREAM-2-IMPLEMENTATION-REPORT.md`
   - `docs/WORKSTREAM-3-IMPLEMENTATION-REPORT.md`
   - `docs/architecture/G3-TECHNICAL-ARCHITECTURE-DECISION.md`
   - `README.md`
2. Inspect current source, `package.json`, `pnpm-lock.yaml`, data types, fixtures, selectors, repository functions, server/client component boundaries, Playwright configuration and all 75 tests.
3. Run the existing baseline: lint, typecheck, build, Playwright, and dependency audit. Save exact baseline results.
4. Check if the Neon CLI is installed, whether it is authenticated, and whether this repository is already linked to a Neon project. Only inspect status; never print tokens or secrets.
5. Inspect existing `.env*` filenames without printing values. Confirm `.env.local` is ignored by Git.
6. Read the current official Neon Managed Better Auth Next.js quickstart, Neon Object Storage authentication/usage docs, Drizzle Neon driver docs, Drizzle migration docs, Netlify Next.js docs, and PostgreSQL RLS docs. Use the current stable documented API, not remembered snippets.
7. Create a short preflight section in `docs/WORKSTREAM-4-IMPLEMENTATION-REPORT.md` before implementation.

If the repository differs from this brief, adapt to the actual source and record the discrepancy. Do not assume filenames or signatures that do not exist.

# 3. APPROVED ARCHITECTURE DECISIONS

## 3.1 Runtime and hosting

- Keep Next.js 16.5.0 and React 19.3.1 unless an actual security advisory or compatibility blocker requires a justified patch update.
- Keep TypeScript strict, Tailwind CSS v4 and pnpm.
- Target Node.js 22 LTS for local and future Netlify Node runtime compatibility.
- Netlify supports Next.js App Router, SSR, React Server Components, Server Actions, Route Handlers and streaming through its OpenNext adapter. Verify current compatibility for the exact app before WS5 deployment.
- No deployment in WS4.

## 3.2 Neon backend

Use a single Neon project for the VELLUM demo backend, with separate branches/environments where practical:
- development branch for local integration;
- production branch reserved for WS5;
- optional short-lived test branch only when needed.

Prefer the `aws-ap-southeast-1` region for the database and Object Storage if available for the selected project. Neon Object Storage documentation lists this region as supported. Confirm actual availability in the Neon Console before provisioning.

Current published Neon Free plan details found during research (re-check before provisioning):
- PostgreSQL: 1 GB storage per project and 100 CU-hours per project per month;
- Managed Better Auth: up to 60,000 monthly active users;
- Object Storage: 5 GB per project;
- Neon Functions: 1 million invocations per project per month, with additional capacity-hour limits.

These are quota limits, not a guarantee that every usage pattern will remain free. Monitor actual consumption. Never enable auto-recharge or upgrade automatically.

## 3.3 Authentication provider — Neon Managed Better Auth

Use Neon Managed Better Auth as the identity/session provider, following the current official Neon Next.js API-method quickstart and current package guidance. The current Neon skill documentation identifies `@neondatabase/auth` for auth-only applications and `@neondatabase/neon-js/auth` as the auth export from the combined SDK; verify the current official recommendation and use only the required package.

Required flows:
- Sign up with email/password or email OTP, based on the supported Managed Auth setup.
- Sign in.
- Sign out.
- Verify current session on the server.
- Email verification / OTP where supported.
- Password reset where supported.
- Protected workspace routes and protected server actions.
- Expired / invalid session handling.

Important current constraints:
- Neon Managed Better Auth uses Better Auth APIs and stores identity/session data in the managed `neon_auth` schema.
- The Managed Better Auth Organization plugin is currently marked **partial support** in Neon documentation. Do not make VELLUM workspace authorization depend on its organization plugin.
- Implement VELLUM workspaces, memberships, custom roles and custom permissions in the application schema (`public`) using Drizzle.
- Managed Auth shared SMTP can support development verification/OTP flows; production verification links require custom SMTP per current Neon guidance. Do not add a paid email provider. Prefer supported email OTP for the free/demo implementation and document production SMTP as a later operational requirement if applicable.
- Do not implement password hashing, session cookies or token verification manually. Use the official Neon Managed Better Auth SDK/API.

If Managed Better Auth cannot be configured because Neon credentials/project setup is absent, create the integration boundary and setup guide, but do not fake authentication and do not use a hard-coded demo password.

## 3.4 Database and ORM

- PostgreSQL hosted on Neon.
- Drizzle ORM for schema and query layer.
- Drizzle Kit for checked-in SQL migrations.
- Zod for request, environment and mutation validation.
- Keep domain DTOs separate from raw Drizzle table records.
- Runtime DB access must use a least-privilege runtime role, separate from migration/owner credentials.
- Choose a Neon driver that supports the transaction semantics required by this application. Drizzle documents both `neon-http` and `neon-websockets`; HTTP is suitable for simple single-shot queries, while WebSocket/serverless driver is required where interactive/session transactions are needed. Approval and audit mutations must not be decomposed into unsafe independent writes.
- Verify the selected driver works in the current Next.js 16 + Netlify Node runtime target. Do not assume compatibility.

## 3.5 Object storage

- Use Neon Object Storage, S3-compatible, with a **private** bucket.
- Do not use `public_read` for documents.
- Use server-only Neon storage credentials scoped to the relevant branch and `storage:read` / `storage:write` permissions.
- Use AWS SDK S3 client and presigner only if supported by current Neon docs; store credentials in server-only environment variables.
- Use short-lived presigned URLs after an authorization check; never expose long-lived credentials.
- Use the `aws-ap-southeast-1` Object Storage region if available for the project.
- Verify browser upload CORS support before implementing direct browser-to-S3 uploads. If CORS cannot be configured safely, use a bounded server upload route or leave upload disabled with an honest explanation. Never make the bucket public to bypass CORS.

# 4. DATABASE DOMAIN MODEL

Map the existing WS1–WS3 contracts to normalized PostgreSQL tables. Do not discard or silently rename fields that the current UI expects. Create explicit mapping functions between database rows and the existing domain DTOs.

At minimum, model the following application tables (names can be refined if the schema remains clear and documented):

### Workspace and access
- `workspaces`
- `workspace_memberships`
- `workspace_invitations`
- `workspace_roles`
- `role_permissions`
- `workspace_settings`

### Entities and ownership
- `legal_entities`
- `owner_parties`
- `ownership_relationships`
- `entity_history_events`

### Assets and valuations
- `assets`
- `asset_valuations`
- `liabilities`

### Documents
- `documents`
- `document_versions`
- `document_access_events` (or equivalent auditable access linkage)

### Operations and approvals
- `operational_tasks`
- `operational_obligations`
- `approval_requests`
- `approval_changes`
- `approval_actions`

### Reporting and audit
- `report_runs` (optional persistence if justified)
- `audit_events`

### Auth integration
- Store the Managed Auth user identifier in app membership records. Do not create a second password/user-authentication system. Use the exact ID type returned by the official Neon SDK.
- Do not modify `neon_auth` tables or create duplicate Better Auth user/session tables in `public`.

## 4.1 Tenant isolation schema rules

- Every tenant-owned business table must include a non-null `workspace_id`.
- Add appropriate composite unique constraints and composite foreign keys so records cannot reference assets, entities, documents, tasks, approvals or users from another workspace.
- Index `workspace_id` and common lookup/filter columns.
- Avoid globally unique business names as identifiers; use UUIDs or another robust opaque ID.
- Use `timestamptz` for instants and explicit date-only types for due dates/valuation dates where appropriate.
- Use `numeric`/decimal semantics for percentages and financial amounts; do not store money in floating point.
- Currency is an explicit ISO 4217 code.
- Store valuation source, valuation date, verification status and data freshness.
- Preserve append-only valuation history and document version history.
- Use status enums or checked text constraints consistently; avoid duplicated inconsistent string values.
- Use `created_at`, `updated_at`, `created_by`, and `updated_by` where they add real audit value.
- Add soft-delete/archive semantics for business records where historical integrity matters. Do not hard-delete audit records.

## 4.2 Existing fixture migration and demo workspace

- Keep all existing WS1–WS3 fixtures in the repository for tests and explicit demo-seeding only.
- Create an idempotent seed path that can create a clearly named synthetic demo workspace and import valid WS1–WS3 data into it.
- Seed must be safe to run more than once and must never truncate or overwrite user-created records.
- Use stable deterministic IDs or a reliable ID-remapping map to preserve all cross-references among assets, entities, documents, obligations, tasks, approvals and audit events.
- Clearly mark the workspace and every synthetic record as demonstration data.
- On first authenticated use, provide a safe onboarding flow to create a workspace. Offer an explicit “Create sample workspace” action that seeds the synthetic dataset for that new workspace, or a blank workspace option.
- Do not hardcode demo login credentials or expose a demo user's password in client code.
- Synthetic members that do not have real Managed Auth identities must be clearly represented as sample directory records, not as login-capable memberships.

# 5. REPOSITORY AND SERVICE LAYER

Preserve the repository seam already implemented in WS1–WS3.

- Replace fixture-backed production reads with Drizzle-backed repository implementations.
- Keep existing domain DTO shapes stable wherever practical.
- Add workspace/actor context to repository functions in a controlled way; do not accept a trusted workspace ID from arbitrary client input.
- Derive the actor and workspace from a verified server session plus a database membership lookup.
- The UI must continue to consume domain DTOs, not raw SQL/Drizzle rows.
- Keep pure selectors where useful; move tenant-sensitive filtering and calculations to the server/data layer.
- Fixtures are allowed only in explicit local/test/demo-seed mode. Production must fail closed when database configuration is missing; never silently switch a production deployment to fixtures.
- Organize code by clear boundaries, for example `src/db/`, `src/lib/auth/`, `src/lib/permissions/`, `src/lib/data/`, `src/lib/storage/`, `src/lib/services/`. Adapt to existing structure rather than forcing an unnecessary refactor.
- Mark all secret-using modules with the framework's server-only guard where appropriate.

# 6. AUTHENTICATION, WORKSPACE AND RBAC

## 6.1 Server-side session

- Use Neon Managed Better Auth supported SDK/API for Next.js.
- Create sign-in, sign-up, OTP/verification, password reset and sign-out UI consistent with VELLUM's design system.
- Protect every workspace route at the server boundary. Client-side redirects alone are insufficient.
- Validate session on every server action / route handler that reads or mutates tenant data.
- Use secure cookie/session defaults as provided by the official SDK; use HTTPS in production, HttpOnly, Secure, SameSite and trusted origins as supported.
- Do not store bearer tokens in localStorage.
- Return generic authentication errors where appropriate; never leak whether an unrelated user's email exists.

## 6.2 Workspace onboarding and context

- An authenticated user with no membership is redirected to onboarding.
- User can create a blank workspace or create a synthetic demo workspace.
- Workspace creator receives the `Principal` role.
- Workspace switching must verify membership on the server. A client-supplied workspace ID is only a selector, never proof of access.
- If an active-workspace cookie/context is used, treat it as untrusted input and re-check membership every request. Never store permissions as trusted client state.
- Invitations: implement database-backed, one-time invitation tokens with token hash only, expiry, email binding, role assignment, revocation and acceptance flow. If email delivery requires a custom paid SMTP provider, create a copyable invitation link for the admin and clearly state that delivery is manual; do not claim an email was sent.

## 6.3 Custom VELLUM RBAC

Use the seven existing VELLUM roles as the starting point:
- Principal
- Workspace Admin
- Finance Controller
- Asset Manager
- Operations Manager
- Advisor
- Auditor

Build a permission catalogue from the existing WS3 matrix. Define explicit resource/action permissions, for example:
- `workspace:read`, `workspace:update`
- `members:read`, `members:invite`, `members:update`, `members:remove`
- `roles:read`, `roles:manage`
- `entities:read`, `entities:create`, `entities:update`, `entities:archive`
- `ownership:read`, `ownership:manage`, `ownership:approve`
- `assets:read`, `assets:create`, `assets:update`, `assets:archive`, `assets:approve`
- `documents:read`, `documents:upload`, `documents:download`, `documents:manage`, `documents:review`
- `tasks:read`, `tasks:create`, `tasks:update`, `tasks:assign`, `tasks:complete`
- `obligations:read`, `obligations:manage`
- `approvals:read`, `approvals:request`, `approvals:approve`, `approvals:reject`, `approvals:return`
- `reports:read`, `reports:generate`, `reports:export`
- `audit:read`, `audit:export`
- `integrations:read`, `integrations:manage`

Use the existing role matrix as a baseline, but inspect it and document any semantic mapping. Do not blindly grant every permission to Workspace Admin or Principal without an explicit policy decision. Default deny.

Implement a central authorization API such as:
- `getCurrentActor()`
- `getActiveWorkspaceContext()`
- `requireAuthenticatedActor()`
- `requireWorkspaceMembership(workspaceId)`
- `requirePermission(resource, action, context)`

The exact names can differ, but there must be one auditable server-side policy path. Enforce permissions in service functions/server actions/route handlers before data access or mutation. UI may hide unavailable actions for usability, but the server remains authoritative.

## 6.4 PostgreSQL RLS — defense in depth

- Enable RLS on every tenant-scoped business table.
- Create `USING` and `WITH CHECK` policies that compare row `workspace_id` with a transaction-local workspace context.
- Context must be set only inside an explicit DB transaction after the server verifies the authenticated actor is a member of that workspace.
- Use transaction-local settings (e.g. `SET LOCAL` or safe `set_config(..., true)`) rather than session-level connection state, because serverless connections may be reused.
- If context is missing or invalid, policy must deny access.
- Use a restricted runtime database role that does not own protected tables and does not have `BYPASSRLS` or superuser privileges.
- Use a separate migration/owner connection only for migrations and schema administration. Never expose it to application runtime.
- Consider `FORCE ROW LEVEL SECURITY` where appropriate and verify its interaction with the chosen role design.
- Remember that PostgreSQL table owners and superusers can bypass RLS unless configured otherwise; tests must use the real runtime role, not only the migration owner.
- Keep explicit workspace filters in service queries as a second layer even when RLS is enabled.

Required tenant isolation tests:
1. User A can read their workspace.
2. User A cannot read another workspace by changing an ID in the URL/body.
3. User A cannot update/delete another workspace's record.
4. User A cannot attach an asset/document/entity from workspace B to a record in workspace A.
5. Missing workspace context returns no rows / denies write.
6. RLS remains effective with the actual runtime role and pooled/serverless connection reuse.

# 7. BUSINESS LOGIC AND TRANSACTIONAL INTEGRITY

## 7.1 Ownership calculation correction (carry-over from WS2)

WS2 currently calculates a “single strongest path”. Replace that approximation with an explicitly documented multi-path effective-ownership calculation.

Requirements:
- Ownership edges are direct percentages with effective start/end dates and verification status.
- Build the active ownership graph for a specified `asOf` date.
- Detect cycles and reject invalid ownership graph changes before persistence.
- Enforce each direct ownership percentage in [0, 100].
- Sum known direct ownership stakes per owned entity; reject totals above 100% (with a documented numeric tolerance). If tracked owners sum to less than 100%, preserve the unattributed/unrepresented remainder; do not invent owners or normalize to 100%.
- For an ultimate owner, calculate effective interest through every valid, distinct ownership path in an acyclic graph by multiplying edge percentages along each path and aggregating path contributions.
- Do not sum unrelated owners' interests or duplicate the same ownership edge/path.
- Do not exceed 100% effective ownership; flag invalid source data instead of silently clamping or choosing a maximum path.
- Return a traceable list of contributing paths and their percentage contribution for the UI/report.
- Apply effective dates consistently and test historical `asOf` calculations.
- Document assumptions and limitations, including how indirect cross-holdings are treated. If a real-world graph cannot be represented safely by the current model, surface “requires review” rather than a false precise value.

Add unit tests for: one path, two independent paths, multi-level branch, partial unattributed ownership, direct totals >100%, duplicate edges, expired/future edges, cycle detection, and precision/rounding.

## 7.2 Operations persistence

- Replace in-memory task status changes with persistent server actions.
- Validate allowed status transitions and the actor's permission.
- Persist task update, updater, timestamp and audit event atomically.
- Persist obligation edits/status changes only where the existing UI allows them; do not invent features outside current UX.
- Ensure due/overdue calculations use an explicit server-authoritative business date/timezone. Keep date-only due dates distinct from timestamps.

## 7.3 Maker-checker approval workflow

- Replace demo-only decisions with durable transactions.
- Requester cannot approve/reject/return their own request, even if their role otherwise has approval permission.
- Require rejection/return reason as already required by WS3 UI.
- Persist before/proposed values, requester, reviewer, decision, reason, timestamps and decision history.
- Prevent duplicate/stale decisions with transaction locking or a robust optimistic version check.
- Use one atomic transaction to update the approval request, insert the approval action, and append the audit event.
- If any write fails, all related writes must roll back.
- Define valid state transitions and reject invalid transitions server-side.
- Use idempotency/version checks to prevent double-submit and replay.
- Do not claim maker-checker if requester identity can be spoofed from the client.

Required tests: self-approval denied; authorized independent reviewer succeeds; unauthorized reviewer denied; missing reject/return reason denied; double-submit yields one decision; concurrent decisions cannot both succeed; audit event and approval action are atomic.

## 7.4 Append-only audit

- Every sensitive mutation should append an event containing workspace, actor, action, target type/id, timestamp, outcome, and safe contextual metadata.
- Do not store secrets, full document contents, password/token values, or excessive personal data in the audit payload.
- Runtime application role may `INSERT` and `SELECT` audit events but must not `UPDATE`, `DELETE` or `TRUNCATE` them.
- Add a database trigger that rejects UPDATE/DELETE for audit rows, and revoke mutating grants from the runtime role. Ensure table ownership is held by the migration role, not runtime role.
- Do not describe this as cryptographically immutable or tamper-proof: privileged database owners can still alter schema/privileges. Call it “append-only at application runtime with database guards”.
- Accessing/downloading a document and exporting a report should also create appropriate audit events.

## 7.5 Reports and exports

- Generate reports from tenant-scoped database queries/selectors, not client fixtures.
- Keep existing report definitions and filters where valid.
- Show as-of date, workspace scope, generated timestamp, verification/freshness warnings and synthetic/real data status.
- CSV export must remain safe: RFC-compatible quoting plus spreadsheet formula injection mitigation for cells beginning with `=`, `+`, `-`, `@`, tab or carriage return as appropriate.
- CSV export should be generated server-side or through an authorized handler, re-check permission, and append an audit event.
- PDF generation may remain deferred if it would require an extra dependency or jeopardize the free target. Document that decision.

# 8. DOCUMENT VAULT — REAL PRIVATE STORAGE

Implement real storage behind the existing Document Vault contract.

## 8.1 Bucket and credentials

- Provision one private Neon Object Storage bucket for VELLUM documents only after an authorized project/branch is available.
- Use the Object Storage S3 endpoint for the correct Neon branch.
- Use branch-scoped credentials with the least scopes required (`storage:read` and/or `storage:write`).
- Keep access key and secret key server-side only.
- Use AWS SDK S3 client / presigner following current Neon docs. Use path-style addressing and SigV4 where required by Neon.
- Do not use Neon account API keys as S3 access keys unless Neon explicitly documents that mapping.
- Do not put user-provided filenames directly into object keys. Use opaque random keys (UUIDs) and store the original filename separately.

## 8.2 Upload flow

- User must have `documents:upload` permission and a valid workspace membership.
- Initial MVP allow-list: PDF, JPEG and PNG only. Exclude SVG, HTML, scripts, executables, macro-enabled Office files, archives and unknown types.
- Set a conservative configurable maximum upload size (default 10 MB for the portfolio implementation).
- Validate extension, declared MIME, actual file signature/magic bytes and final object size. Do not trust browser MIME or filename alone.
- Use a short-lived presigned upload URL only after authorizing the user and creating a pending document/version record.
- Verify object existence, size and expected metadata server-side after upload before marking the upload received.
- Store object key, version ID/number, content type, byte size, hash where feasible, uploader, timestamp and verification status in PostgreSQL.
- Store objects privately. A storage key alone is never a public URL.
- If direct browser upload requires CORS and a safe configuration is not available, use a bounded server upload route or mark real upload as blocked pending manual setup. Never change bucket visibility to public.

## 8.3 Quarantine and download rules

- No automated malware-scanning provider is included in this free-tier scope. Do not claim malware scanning.
- New uploads enter `pending_review` / quarantine state.
- Do not expose inline previews or downloadable links for quarantined files.
- Authorized document reviewers may inspect metadata and explicitly approve/reject the file under a documented manual-review policy. The UI must state that no automated malware scan is configured.
- Only after review approval may an authorized user request a short-lived signed download/preview URL.
- Signed URL issuance must check workspace, document permission, classification, current document/version state and audit it.
- Use short expiry (e.g. 60–120 seconds) unless a documented browser/PDF requirement justifies another value.
- Do not store signed URLs in the database or long-lived client state.
- New versions create new immutable object keys and append-only version rows; never overwrite old document versions.
- Document deletion should be a permission-checked archive/soft-delete first. Any physical delete must be separately authorized, audited and handled without breaking version history.

## 8.4 Object Storage availability

Neon Object Storage is S3-compatible and supports private buckets and scoped `storage:read` / `storage:write` credentials. Current Neon documentation lists `aws-ap-southeast-1` among supported storage regions. Re-check the actual project region and current feature/pricing limits before provisioning.

# 9. ADMINISTRATION AND MEMBER LIFECYCLE

- Convert the WS3 role matrix into real server-side policy data.
- Show actual authenticated members and their roles; keep seeded sample profiles separately labelled as synthetic, not login-enabled accounts.
- Implement invite creation, revoke, expiry, acceptance, role assignment and removal with audit records.
- If no email service is configured, allow an authorized admin to copy a one-time invitation URL and clearly say delivery is manual; never show “email sent”.
- Prevent removing/demoting the last Principal/owner unless ownership transfer is completed safely.
- Require step-up confirmation or reauthentication for sensitive actions if supported by the auth provider.
- Enforce role changes on the server and refresh/revoke affected sessions/authorization context as appropriate.
- Integration settings must never store tokens in ordinary text fields or return secrets to client components.

# 10. MIGRATIONS, SEEDING AND ENVIRONMENT MANAGEMENT

## 10.1 Drizzle migrations

- Create a documented Drizzle config and schema folder.
- Generate checked-in SQL migration files using `drizzle-kit generate`.
- Apply migrations using `drizzle-kit migrate` against the correct development branch.
- Do not use `drizzle-kit push` as the persistent schema rollout mechanism.
- Use a distinct migration URL/role and runtime URL/role.
- Before any destructive or data-transforming migration, create/verify a Neon branch or safe backup/restore point and describe the rollback path.
- Avoid editing already-applied migration files; create a new migration.

## 10.2 Environment variables

Create/update `.env.example` with names only and safe placeholder values. Determine exact variable names from the official SDK/docs. Likely groups include:
- Neon database runtime connection URL.
- Neon migration/owner connection URL (local/admin only; never Netlify runtime).
- Neon Managed Auth base URL/project configuration and any required public client config.
- Neon Object Storage endpoint, region, bucket, access key ID and secret access key.
- App origin / trusted origins.
- App-level invite-token hash/signing secret if required.

Rules:
- No credentials in `NEXT_PUBLIC_*` variables.
- Do not log variable values.
- `.env.local` and all secret files remain ignored.
- Provide separate local/development and production variable lists.
- Do not place migration/owner credentials in Netlify environment variables.
- Validate required variables server-side at startup/request boundaries using Zod.
- Missing production credentials must cause a clear fail-closed configuration error, not fixture fallback.

## 10.3 Neon setup gate

If the repo is not linked/authenticated to Neon:
- Do not create an account or project without the user's authorization.
- Do not ask the user to paste tokens into ChatGPT.
- Finish offline code/schema/migration/test work where possible.
- Produce `docs/NEON-MANUAL-SETUP.md` explaining exactly how the user can create/select a Free project, choose region, enable Managed Better Auth, create private Object Storage bucket, create least-privilege storage credentials, configure the database runtime/migration roles, and enter local secrets safely into `.env.local`.
- Stop before claiming live database/auth/storage tests passed.

If an already authorized Neon project is linked and credentials are present, use only that project/branch. Do not provision extra paid resources or change billing.

# 11. TESTING AND ACCEPTANCE CRITERIA

Keep the existing 75 Playwright tests green and extend coverage. Add unit/service tests for pure business/security logic; use the smallest suitable test dependency (Vitest is acceptable as a dev dependency if needed, but justify it).

## 11.1 Authentication tests
- Sign up / sign in / sign out.
- Server session is present for authenticated user and absent after sign-out.
- Protected routes redirect unauthenticated users.
- Expired/invalid session denies access.
- User with no workspace membership cannot view workspace data.
- No password/token appears in client bundle or logs.

## 11.2 Workspace and RBAC tests
- User A sees only workspace A.
- User A cannot query workspace B through URL, query string, body or forged client state.
- Unauthorized create/update/delete/export is denied by server function.
- Every role is tested against the intended capability matrix.
- UI hiding is not accepted as the only security control.
- RLS tests run using the least-privilege runtime role.
- No-context query/write fails closed.

## 11.3 Ownership tests
- Multi-path effective ownership sums distinct active paths correctly.
- Cycles and >100% direct ownership are rejected.
- Unattributed balance is preserved.
- Historical as-of date is correct.

## 11.4 Operations and approvals tests
- Task update persists after reload and creates an audit event.
- Obligation update persists and creates an audit event.
- Requester cannot approve own request.
- Unauthorized reviewer is denied.
- Reject/return requires a reason.
- Concurrent decision attempts cannot produce two decisions.
- Approval state, decision action and audit event commit or roll back atomically.

## 11.5 Document storage tests
- Unauthorized user cannot upload, preview or download.
- Cross-workspace document ID cannot be used to retrieve a file.
- Private bucket cannot be read anonymously.
- Signed upload/download URLs expire.
- Disallowed extensions/MIME/magic bytes/oversized objects are rejected.
- Quarantined documents have no downloadable/preview URL.
- Approved files can be retrieved only by authorized workspace members.
- Every upload/review/download/archive action creates a suitable audit event.

## 11.6 Reports and audit tests
- Report queries are workspace-scoped.
- CSV export permission is checked server-side.
- Formula injection is mitigated.
- Export action is audited.
- Runtime app role cannot update/delete/truncate audit rows.
- Audit event data contains no secrets.

## 11.7 Quality gates
Run and report exact results for:
- `pnpm lint`
- `pnpm typecheck`
- `pnpm build`
- `pnpm exec playwright test`
- `pnpm audit`
- DB migration validation against a development/test Neon branch if configured.
- Runtime smoke tests against the production build.

If live Neon credentials are absent, explicitly separate local/unit/E2E passes from blocked live integration tests. Never report an unrun test as passed.

# 12. PHASES AND HARD GATES (ONE CONSOLIDATED WORKSTREAM)

Execute these phases in order inside one WS4 effort. Keep one working context and avoid repeated discovery. Do not skip gates.

### Phase A — Architecture, schema and migrations
- Preflight and ADR.
- Drizzle schema for all WS1–WS3 business domains.
- Neon auth integration boundaries.
- Workspace/membership/roles/permissions.
- RLS policies and runtime/migration role design.
- Migrations, indexes, constraints and safe seed strategy.
- Multi-path ownership algorithm and tests.

**Gate A:** schema compiles, migration files generate, migration can be applied to a development branch if credentials exist, typecheck/lint pass, tenant design reviewed. If no Neon connection exists, document the exact blocked step and do not pretend migration applied.

### Phase B — Authentication and workspace lifecycle
- Neon Managed Better Auth Next.js integration.
- Sign-in/sign-up/verification/reset/sign-out.
- Protected routes and server session checks.
- Onboarding and workspace context.
- Membership and invitation lifecycle.

**Gate B:** sign-in/out/session and protected route tests pass; no fake auth fallback in production.

### Phase C — Authorization and tenant isolation
- Server-side permission service.
- Custom VELLUM roles and capabilities.
- RLS on tenant tables.
- Runtime least-privilege role.
- Cross-tenant tests.

**Gate C:** all unauthorized and cross-tenant tests fail closed. Do not continue to mutations until this gate passes.

### Phase D — Persistent business workflows
- Replace repository fixture reads with Drizzle-backed reads.
- Persist assets/entities/ownership/documents metadata/tasks/obligations/approvals/reports/audit.
- Task and obligation mutations.
- Atomic maker-checker approvals.
- Append-only audit protections.
- Server-side report generation and audited CSV export.

**Gate D:** transaction, persistence, self-approval and audit atomicity tests pass.

### Phase E — Private document storage
- Private Neon Object Storage bucket integration.
- Upload, verify, quarantine, manual-review, signed retrieval and document-version lifecycle.
- Enforce document classification and workspace permissions.

**Gate E:** no public document access; all storage permissions and expiry tests pass. If safe upload CORS or runtime integration is blocked, disable upload and report the manual setup required instead of weakening privacy.

### Phase F — Final integration and regression
- Preserve VELLUM's institutional-luxury UI.
- Replace demo-only notices with precise real/persisted states; retain demo disclosures for synthetic demo workspace.
- Update loading/empty/error/permission states.
- Run all 75 existing tests plus new tests.
- Responsive/keyboard/focus/contrast QA.
- Dependency/security audit.
- Write final report and screenshots.

**Gate F:** all runnable gates pass; any externally blocked integration is explicitly listed; no deployment performed.

# 13. UI / PRODUCT EXPERIENCE RULES

- Preserve the existing VELLUM institutional-luxury visual language.
- Do not redesign the dashboard or module layouts just because backend data is now real.
- All screens must represent loading, empty, error, forbidden and stale-data conditions honestly.
- Avoid leaking whether a foreign-workspace record exists; return a consistent not-found/forbidden strategy.
- Display “Demonstration data” for the synthetic workspace only. Real workspaces must not carry the demo badge.
- Replace demo-only labels only when the underlying action is genuinely persisted, authorized and audited.
- Do not show fake “sent”, “uploaded”, “approved”, “saved” or “verified” success states.
- Never call a document malware-scanned unless an actual scanner exists and the scan succeeded.
- Use clear confirmation for destructive/sensitive actions.
- Keep graph/list ownership representations consistent after multi-path logic is corrected.

# 14. REQUIRED DELIVERABLES

Create/update:

1. `docs/architecture/WS4-BACKEND-ARCHITECTURE.md`
   - system context, data flow, tenancy, auth, RBAC, RLS, transactions, storage, deployment boundary.
2. `docs/architecture/WS4-DATA-MODEL.md`
   - entity relationship map, tables, tenant keys, constraints, indexes, ownership formula and assumptions.
3. `docs/architecture/WS4-SECURITY-MODEL.md`
   - threat boundaries, server permission model, RLS, session handling, file security, audit guarantees and known gaps.
4. `docs/NEON-MANUAL-SETUP.md` if manual user setup is required.
5. `.env.example` with variable names and placeholders only.
6. Drizzle schema and checked-in SQL migrations.
7. Safe idempotent demo seed scripts.
8. Committed automated tests for auth boundaries, tenancy, RBAC, transactional workflows, ownership and storage as available.
9. `docs/WORKSTREAM-4-IMPLEMENTATION-REPORT.md` with:
   - preflight findings;
   - selected libraries and exact versions/licenses;
   - architecture decisions and why;
   - database tables/migrations;
   - auth/RBAC/RLS behavior;
   - ownership algorithm correction;
   - workflow transaction design;
   - document storage flow and security limitations;
   - exact commands and test outcomes;
   - screenshots;
   - known issues and manual setup requirements;
   - proof that no deployment or paid upgrade occurred.
10. README updates and screenshots under `docs/screenshots/ws4-*`.

# 15. FINAL STOP CONDITION

When WS4 is complete:
- Do not deploy to Netlify.
- Do not start WS5.
- Do not add a public production domain.
- Do not enable paid services or auto-recharge.
- Do not claim SOC 2, ISO 27001, formal WCAG conformance, or production-grade malware scanning.
- Provide a concise implementation summary and the complete report path.
- State separately which tests were run locally and which were run against live Neon.
- Stop and wait for review.

**Success means VELLUM has a real, tenant-isolated, server-authorized backend with persistent workflows and private document handling—not merely a database connection string and a login page.**
