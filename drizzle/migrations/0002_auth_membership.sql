-- =============================================================================
-- VELLUM WS4.1 — Auth membership bootstrap (SECURITY DEFINER).
--
-- Problem: to resolve a user's active workspace we must read their memberships
-- BEFORE any workspace_id RLS context exists. A tenant RLS policy would return
-- zero rows in that bootstrap step.
--
-- Solution: a narrowly-scoped SECURITY DEFINER function that returns ONLY the
-- calling user's own active memberships. The `uid` argument MUST be the managed
-- auth user id taken from the server-verified session — never a value from the
-- browser. The function is owned by the migration/owner role (so it can read
-- across RLS) but filters strictly by `uid`, and the runtime role may EXECUTE it.
-- =============================================================================

CREATE OR REPLACE FUNCTION app_user_workspaces(uid text)
RETURNS TABLE (workspace_id uuid, role_key text, role_name text, is_demo boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT m.workspace_id, r.key, r.name, w.is_demo
  FROM workspace_memberships m
  JOIN workspace_roles r ON r.id = m.role_id
  JOIN workspaces w ON w.id = m.workspace_id
  WHERE m.user_id = uid
    AND m.status = 'active'
  ORDER BY m.created_at ASC;
$$;

-- Lock down execution: only the runtime role (and owner) may call it.
REVOKE ALL ON FUNCTION app_user_workspaces(text) FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vellum_app') THEN
    GRANT EXECUTE ON FUNCTION app_user_workspaces(text) TO vellum_app;
  END IF;
END $$;
