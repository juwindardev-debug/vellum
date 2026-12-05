-- =============================================================================
-- VELLUM WS4 — Security migration: RLS, append-only audit, runtime role grants.
-- Hand-authored (not generated) and applied AFTER 0000 via drizzle-kit migrate.
--
-- Tenancy model:
--   * Each request runs inside a transaction that sets a TRANSACTION-LOCAL
--     workspace context:  select set_config('app.workspace_id', '<uuid>', true);
--   * RLS policies compare row.workspace_id against that context and FAIL CLOSED
--     when the context is missing (NULL) or mismatched.
--   * The application runtime role (vellum_app) is least-privilege: not owner,
--     no BYPASSRLS, and cannot UPDATE/DELETE/TRUNCATE audit_events.
-- =============================================================================

-- 1) Transaction-local workspace context accessor (STABLE, fail-closed on NULL).
CREATE OR REPLACE FUNCTION app_current_workspace_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.workspace_id', true), '')::uuid;
$$;

-- 2) Append-only guard for audit_events: reject UPDATE / DELETE at the DB layer.
CREATE OR REPLACE FUNCTION audit_events_block_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'audit_events is append-only; % is not permitted', TG_OP
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_events_append_only ON audit_events;
CREATE TRIGGER trg_audit_events_append_only
  BEFORE UPDATE OR DELETE ON audit_events
  FOR EACH ROW EXECUTE FUNCTION audit_events_block_mutation();

-- 3) Enable + FORCE Row Level Security on every tenant-scoped table.
--    `workspaces` is keyed by its own id; all others by workspace_id.

ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspaces FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS p_workspaces_tenant ON workspaces;
CREATE POLICY p_workspaces_tenant ON workspaces
  USING (id = app_current_workspace_id())
  WITH CHECK (id = app_current_workspace_id());

DO $$
DECLARE
  t text;
  tenant_tables text[] := ARRAY[
    'workspace_settings','workspace_roles','role_permissions','workspace_memberships',
    'workspace_invitations','legal_entities','owner_parties','ownership_relationships',
    'entity_history_events','assets','asset_valuations','liabilities','documents',
    'document_versions','document_access_events','operational_tasks',
    'operational_obligations','approval_requests','approval_changes','approval_actions',
    'report_runs','audit_events'
  ];
BEGIN
  FOREACH t IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I;', 'p_'||t||'_tenant', t);
    EXECUTE format(
      'CREATE POLICY %I ON %I USING (workspace_id = app_current_workspace_id()) WITH CHECK (workspace_id = app_current_workspace_id());',
      'p_'||t||'_tenant', t
    );
  END LOOP;
END $$;

-- 4) Least-privilege runtime role (idempotent). Owner remains the migration role.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vellum_app') THEN
    CREATE ROLE vellum_app NOLOGIN;  -- login is granted per-environment (Neon)
  END IF;
END $$;

-- Runtime role must NOT own tables and must NOT bypass RLS.
-- NOTE: the SUPERUSER attribute can only be toggled by a superuser. Neon's
-- managed "neondb_owner" role has CREATEROLE but is NOT a superuser, and every
-- managed role is NOSUPERUSER by default, so setting NOSUPERUSER here would fail
-- with 42501 "permission denied to alter role". All other least-privilege
-- attributes are enforced unconditionally below; NOSUPERUSER is applied only
-- when the migration itself runs as a superuser (e.g. local Docker Postgres).
ALTER ROLE vellum_app NOBYPASSRLS NOCREATEDB NOCREATEROLE;
DO $$
BEGIN
  IF (SELECT rolsuper FROM pg_roles WHERE rolname = current_user) THEN
    EXECUTE 'ALTER ROLE vellum_app NOSUPERUSER';
  END IF;
END $$;

-- 5) Grants: broad DML on business tables, but audit_events is SELECT+INSERT only.
GRANT USAGE ON SCHEMA public TO vellum_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO vellum_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO vellum_app;
-- Explicitly restrict audit_events (append-only at application runtime).
REVOKE UPDATE, DELETE, TRUNCATE ON audit_events FROM vellum_app;
GRANT SELECT, INSERT ON audit_events TO vellum_app;

-- Ensure future tables created by the owner default to sane privileges.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO vellum_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO vellum_app;
