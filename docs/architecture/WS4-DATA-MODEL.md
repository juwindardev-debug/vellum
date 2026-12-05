# VELLUM — WS4 Data Model

Drizzle schema: `src/db/schema.ts` · Migration: `drizzle/migrations/0000_crazy_jigsaw.sql`
· Security: `drizzle/migrations/0001_security_rls.sql`.

## 1. Conventions

- **Tenant key:** every business table has non-null `workspace_id uuid` + a
  `unique(workspace_id, id)` constraint enabling **composite FKs** (cross-tenant
  integrity). `workspace_id` and common lookups are indexed.
- **Types:** `timestamptz` for instants; `date` for date-only (due/valuation/
  issue/expiry). `numeric(20,2)` for money/valuations, `numeric(7,4)` for
  percentages (never float). Currency is `char(3)` ISO-4217.
- **Soft delete:** `archived_at` on entities/assets/documents. Audit is never
  hard-deleted.
- **Audit columns:** `created_at`, `updated_at`, `created_by`, `updated_by`
  where meaningful.
- **Enums** (checked at DB): entity_status, ownership_type, verification_status,
  relationship_type, task_status, obligation_status, priority, approval_status,
  approval_action, membership_status, invitation_status, document_status,
  upload_status, audit_result.

## 2. Tables

### Workspace & access
| Table | Purpose | Key columns |
|---|---|---|
| `workspaces` | tenant root | id, name, legal_name, reporting_currency, **is_demo**, created_at |
| `workspace_settings` | per-workspace reporting context | workspace_id (PK), as_of_date, data_freshness (jsonb) |
| `workspace_roles` | role catalogue | workspace_id, key ('principal'…), name, is_system |
| `role_permissions` | role→permission grants | workspace_id, role_id (composite FK), permission ('assets:update') |
| `workspace_memberships` | members | workspace_id, **user_id (managed auth id, nullable for samples)**, role_id, status, mfa, **is_sample** |
| `workspace_invitations` | one-time invites | workspace_id, email, role_id, **token_hash** (hash only), status, expires_at |

### Entities & ownership
| Table | Purpose |
|---|---|
| `legal_entities` | id, name, legal_name, type, ownership_type, ownership_percent, parent_id, jurisdiction, registration_ref, incorporation_date, status, currency |
| `owner_parties` | individual owners (id, type, display_name, role) |
| `ownership_relationships` | direct edges: owner_party_id, owned_entity_id (composite FK), direct_percent, relationship_type, effective_from/to, verification |
| `entity_history_events` | immutable sample events per entity |

### Assets & valuations
| Table | Purpose |
|---|---|
| `assets` | reported_value numeric, currency, valuation_date, valuation_source, verification, ownership_percent, entity_id (composite FK) |
| `asset_valuations` | append-only valuation history (date, value, source, status) |
| `liabilities` | reported liabilities (amount, currency, as_of) |

### Documents
| Table | Purpose |
|---|---|
| `documents` | metadata + `object_key` (opaque), `upload_status` (none/pending_review/approved/rejected), classification, expiry |
| `document_versions` | append-only versions; own `object_key`, content_type, byte_size, sha256, verification_status |
| `document_access_events` | auditable view/download/review/archive linkage |

### Operations & approvals
| Table | Purpose |
|---|---|
| `operational_tasks` | status (enum), priority, assignee, due_date, activity (jsonb) |
| `operational_obligations` | lifecycle status, due_date, reminder_lead_days |
| `approval_requests` | status, requester_user_id, decider fields, **version** (optimistic concurrency), decision_note |
| `approval_changes` | before/proposed rows (composite FK to request) |
| `approval_actions` | append-only decision history |

### Reporting & audit
| Table | Purpose |
|---|---|
| `report_runs` | optional persistence of generated reports (report_id, filters, generated_by, row_count) |
| `audit_events` | **append-only**: id, seq (bigserial), workspace_id, actor, category, action, target, result, context, at. Trigger blocks UPDATE/DELETE; runtime role lacks those grants |

### Auth integration
- Managed auth user id stored in `workspace_memberships.user_id` (text). No
  duplicate password/session tables in `public`; `neon_auth` is untouched.

## 3. Entity relationships (textual ER)

```
workspaces 1─* workspace_memberships *─1 workspace_roles 1─* role_permissions
workspaces 1─* legal_entities 1─* assets 1─* asset_valuations
legal_entities 1─* ownership_relationships *─1 legal_entities (owned)
owner_parties 1─* ownership_relationships
workspaces 1─* documents 1─* document_versions
documents *─1 legal_entities ; documents *─1 assets
workspaces 1─* approval_requests 1─* approval_changes / approval_actions
workspaces 1─* operational_tasks / operational_obligations / audit_events / report_runs
```

## 4. Effective ownership formula & assumptions

See `src/lib/ownership/effective.ts` (unit-tested, 12 cases).

- Active edges only (effective_from ≤ asOf ≤ effective_to).
- Direct percentages constrained to [0,100]; per-owned-entity known direct sum
  must not exceed 100% (tolerance 0.01); the **unattributed remainder is preserved**
  (never normalized/invented).
- Effective interest of an owner in a target = **Σ over distinct simple paths** of
  the product of edge percentages along each path. Paths are simple → cycles are
  impossible within a path; the graph is separately checked for cycles and
  rejected. Duplicate edges are de-duplicated; unrelated owners are never summed.
- Aggregate > 100% ⇒ `requiresReview=true` (never clamped or max-path-chosen).
- Returns traceable `paths[]` with each path's `contribution`, plus a
  `primaryPath` for compact UI. Historical `asOf` supported and tested.

**Limitations:** indirect cross-holdings that create cycles cannot be represented
safely → surfaced as "requires review" rather than a false precise number.

## 5. Migrations

- `pnpm db:generate` (offline) produces checked-in SQL; `pnpm db:migrate` applies
  it to a dev branch via `DATABASE_MIGRATION_URL`. `drizzle-kit push` is **not**
  used for rollout.
- Rollback path: create a Neon branch (restore point) before applying; revert by
  restoring the branch. Never edit applied migrations — add a new one.
