# VELLUM — WS4 Security Model

**Scope:** what WS4 implements, what it deliberately does not, and known gaps.
No formal certification (SOC 2 / ISO 27001 / WCAG) is claimed.

## 1. Threat boundaries

| Boundary | Control |
|---|---|
| Browser ↔ server | Server session (Managed Better Auth, HttpOnly secure cookie). No bearer tokens in localStorage. All tenant reads/writes go through server actions/components/route handlers. |
| Server ↔ database | Least-privilege runtime role `vellum_app` (NOBYPASSRLS, not owner). Owner/migration role used only for DDL. RLS defense-in-depth. |
| Server ↔ storage | Private bucket; branch-scoped `storage:read`/`storage:write` keys server-only; short-lived presigned URLs only after authorization. |
| Client input | Treated as untrusted. Workspace id from client is only a selector; membership re-checked server-side every request. Zod validates every mutation boundary. |
| Secrets | `server-only` guards on all secret-using modules; no secrets in `NEXT_PUBLIC_*`; env validated with Zod; values never logged. |

## 2. Server permission model

- Default-deny permission catalogue (`src/lib/auth/permissions.ts`).
- One auditable policy path (`authorize.ts` → `server.ts`). Every service/server
  action calls `requirePermission*` before data access. UI hiding is a usability
  aid only, never the control.
- Actor & workspace are derived **only** from verified session + DB membership —
  never from client-supplied identity.
- Maker-checker: the requester can never decide their own request (enforced in
  `approval-policy.ts` and again under a row lock in `approval-service.ts`).

## 3. Row-Level Security

- RLS + `FORCE` on all tenant tables. Policy compares `workspace_id` to the
  **transaction-local** `app.workspace_id`; missing context ⇒ deny (fail closed).
- `set_config(..., true)` (transaction-scoped) — safe with pooled/serverless
  connections; no cross-request leakage.
- Runtime role cannot bypass RLS; explicit `workspace_id` filters are a second
  layer. Verification script (`scripts/verify-rls.ts`) runs as the runtime role:
  no-context→no rows, cross-tenant insert rejected, audit UPDATE blocked.

## 4. Session handling

- Managed Better Auth owns sessions (no custom cookie/token handling).
- Protected workspace routes render dynamically and must verify session +
  membership server-side; unauthenticated users are redirected to onboarding.
- Generic auth errors only; never reveal whether an unrelated email exists.
- **Live status:** the auth adapter is a documented boundary; in database mode
  without configured Neon auth the server **fails closed** (no fabricated session,
  no demo password). In explicit demo mode a labelled synthetic actor is used.

## 5. File security (documents)

- Private bucket only; never `public_read`. Object keys are opaque UUIDs; original
  filename stored separately.
- Upload validation: extension allow-list (PDF/JPEG/PNG) + declared MIME +
  **magic-byte signature** + size limit (default 10 MB). SVG/HTML/scripts/exe/
  archives/macro-Office rejected.
- **No malware scanner** in the free scope — uploads enter `pending_review`
  quarantine; no preview/download URL until a reviewer approves. UI states this
  explicitly. We never claim a file was "scanned".
- Signed GET/PUT URLs are short-lived (90s), issued only after authorization +
  document-state checks, and each issuance is audited. URLs are never persisted.

## 6. Audit guarantees

- `audit_events` is **append-only at application runtime with database guards**:
  a trigger rejects UPDATE/DELETE; the runtime role lacks UPDATE/DELETE/TRUNCATE
  grants. Audit rows commit atomically with the business change they describe.
- Audit payloads never contain secrets/tokens/passwords/document contents; a
  `sanitizeAuditMeta` helper strips secret-looking keys and caps lengths.
- We do **not** claim cryptographic immutability or tamper-proofness — a
  privileged DB owner can still alter schema/privileges.

## 7. Reports & exports

- Report data is tenant-scoped (RLS + explicit filters). CSV export is
  formula-injection safe (`=`,`+`,`-`,`@`,tab,CR prefixed with `'`) and RFC
  quoted; export must re-check permission and append an audit event. PDF deferred.

## 8. Known gaps / not-yet-implemented (live gate)

- **Live Neon not configured in this environment** → auth/RBAC/RLS/storage live
  integration tests are **blocked** and not claimed as passed. The code paths,
  migrations, and pure-logic tests are complete and committed; see
  `docs/NEON-MANUAL-SETUP.md`.
- Email delivery for invitations/verification is **manual** (copyable link) until
  a custom SMTP provider is configured — no paid email service added.
- No automated malware scanning (documented; quarantine + manual review instead).
- No rate-limiting/WAF in app (deployment-layer concern for WS5).
- RLS + transaction-context behavior must be validated against a real Neon branch
  with the runtime role (script provided) before production.
