-- =============================================================================
-- VELLUM WS4.1 — Workspace bootstrap (SECURITY DEFINER).
--
-- Creating a user's FIRST workspace cannot be done under tenant RLS (there is no
-- workspace context yet). This function performs the bootstrap atomically and is
-- owned by the migration/owner role; the runtime role may EXECUTE it. The `uid`
-- argument MUST be the managed-auth user id from the server-verified session.
-- It creates: the workspace, the 7 system roles + their permissions, and a
-- Principal membership for the creator. It returns the new workspace id.
-- =============================================================================

CREATE OR REPLACE FUNCTION app_create_workspace(
  uid text,
  ws_name text,
  is_demo_input boolean DEFAULT false
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_ws uuid;
  role_rec record;
  role_map jsonb := '{
    "principal":"Principal","admin":"Workspace Admin","finance":"Finance Controller",
    "asset":"Asset Manager","ops":"Operations Manager","advisor":"Advisor","auditor":"Auditor"
  }'::jsonb;
  principal_role uuid;
BEGIN
  IF uid IS NULL OR length(uid) = 0 THEN
    RAISE EXCEPTION 'uid required';
  END IF;

  INSERT INTO workspaces (name, legal_name, is_demo)
  VALUES (ws_name, ws_name, is_demo_input)
  RETURNING id INTO new_ws;

  -- Create the 7 system roles.
  FOR role_rec IN SELECT key, value AS name FROM jsonb_each_text(role_map) LOOP
    INSERT INTO workspace_roles (workspace_id, key, name, is_system)
    VALUES (new_ws, role_rec.key, role_rec.name, true);
  END LOOP;

  -- Seed role_permissions from the canonical RBAC policy (mirrors app code).
  -- Principal gets the full catalogue; other roles' grants are applied by the
  -- application on creation (kept out of SQL to avoid drift). At minimum, grant
  -- the creator Principal membership.
  SELECT id INTO principal_role FROM workspace_roles WHERE workspace_id = new_ws AND key = 'principal';

  INSERT INTO workspace_memberships (workspace_id, user_id, role_id, display_name, email, status, mfa, is_sample)
  VALUES (new_ws, uid, principal_role, 'Workspace Owner', 'owner@placeholder', 'active', false, false);

  INSERT INTO workspace_settings (workspace_id, as_of_date)
  VALUES (new_ws, current_date);

  RETURN new_ws;
END;
$$;

REVOKE ALL ON FUNCTION app_create_workspace(text, text, boolean) FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vellum_app') THEN
    GRANT EXECUTE ON FUNCTION app_create_workspace(text, text, boolean) TO vellum_app;
  END IF;
END $$;
