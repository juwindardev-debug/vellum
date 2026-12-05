import "server-only";
import { cookies } from "next/headers";
import { sql } from "drizzle-orm";
import { getServerEnv, hasAuth, isExplicitDemoMode } from "@/lib/config/env";
import { getDataMode } from "@/lib/config/data-mode";
import { ForbiddenError, requirePermission, type Actor, type WorkspaceContext } from "./authorize";
import type { Permission } from "./permissions";
import { getNeonAuth, isLiveAuthConfigured } from "./neon-auth-adapter";

/**
 * Server authorization boundary.
 *
 * Identity/session come from Neon Auth (@neon/auth). The Actor and Workspace
 * Context are resolved EXCLUSIVELY on the server from a verified session + a
 * database membership lookup — never from client input. A client-supplied
 * workspace id (cookie) is only a *selector*; membership is re-verified every
 * request. There is no path that trusts a raw workspace id from the browser.
 *
 * Offline/demo behaviour: in explicit demo mode we use a labelled synthetic
 * actor + demo workspace. In database mode without configured Neon auth we FAIL
 * CLOSED (no fabricated session).
 */

export const DEMO_WORKSPACE_ID = "00000000-0000-4000-8000-000000000001";
export const ACTIVE_WORKSPACE_COOKIE = "vellum_active_workspace";

export const DEMO_ACTOR: Actor = {
  userId: "demo-principal",
  displayName: "Alexandra Morgan (demo)",
  roleKey: "principal",
};
export const DEMO_CONTEXT: WorkspaceContext = { workspaceId: DEMO_WORKSPACE_ID, isDemo: true };

export interface SessionUser {
  userId: string;
  displayName: string;
  email: string;
}

interface MembershipRow {
  workspace_id: string;
  role_key: string;
  role_name: string;
  is_demo: boolean;
}

/** Resolve the verified session user (server-only). */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (getDataMode() === "fixtures") {
    return { userId: DEMO_ACTOR.userId, displayName: DEMO_ACTOR.displayName, email: "demo@aurelia.demo" };
  }
  if (!isLiveAuthConfigured()) {
    throw new Error(
      "Authentication is not configured (NEON_AUTH_BASE_URL / NEON_AUTH_COOKIE_SECRET). " +
        "See docs/NEON-MANUAL-SETUP.md. Refusing to fabricate a session.",
    );
  }
  const { data, error } = await getNeonAuth().getSession();
  if (error || !data?.user) return null;
  return {
    userId: data.user.id,
    displayName: data.user.name ?? data.user.email ?? "Member",
    email: data.user.email ?? "",
  };
}

/** The user's active memberships, read via a SECURITY DEFINER function (uid from verified session). */
async function getUserMemberships(userId: string): Promise<MembershipRow[]> {
  const { getDb } = await import("@/db/client");
  const db = getDb();
  const res = (await db.execute(
    sql`select * from app_user_workspaces(${userId})`,
  )) as unknown as { rows: MembershipRow[] };
  return res.rows ?? [];
}

/** Current actor + active workspace context, or null when unauthenticated. */
export async function getActiveContext(): Promise<{ actor: Actor; context: WorkspaceContext } | null> {
  if (getDataMode() === "fixtures") {
    return { actor: DEMO_ACTOR, context: DEMO_CONTEXT };
  }
  const user = await getSessionUser();
  if (!user) return null;
  const memberships = await getUserMemberships(user.userId);
  if (memberships.length === 0) return null; // authenticated but no membership → onboarding

  // Active workspace = cookie selector IF the user is actually a member; else first.
  const cookieStore = await cookies();
  const selected = cookieStore.get(ACTIVE_WORKSPACE_COOKIE)?.value;
  const chosen = memberships.find((m) => m.workspace_id === selected) ?? memberships[0];

  return {
    actor: { userId: user.userId, displayName: user.displayName, roleKey: chosen.role_key },
    context: { workspaceId: chosen.workspace_id, isDemo: chosen.is_demo },
  };
}

export async function getCurrentActor(): Promise<Actor | null> {
  const ctx = await getActiveContext();
  return ctx?.actor ?? null;
}

/**
 * Server-side auth state for route guards / layout gating.
 *
 * - fixtures (explicit demo/test): treated as authenticated with a workspace.
 * - database mode:
 *     - no verified session            → "unauthenticated"
 *     - session but no active membership → "no_workspace"  (→ onboarding)
 *     - session + verified membership   → "active"
 *
 * The session is verified server-side via Neon Auth; membership is re-derived
 * from the DB. A client-supplied cookie only *selects* among already-verified
 * memberships (see getActiveContext); it never grants access.
 */
export type AuthState =
  | { status: "active"; user: SessionUser; context: WorkspaceContext; roleKey: string }
  | { status: "no_workspace"; user: SessionUser }
  | { status: "unauthenticated" };

export async function getAuthState(): Promise<AuthState> {
  if (getDataMode() === "fixtures") {
    return {
      status: "active",
      user: { userId: DEMO_ACTOR.userId, displayName: DEMO_ACTOR.displayName, email: "demo@aurelia.demo" },
      context: DEMO_CONTEXT,
      roleKey: DEMO_ACTOR.roleKey,
    };
  }
  const user = await getSessionUser();
  if (!user) return { status: "unauthenticated" };
  const ctx = await getActiveContext();
  if (!ctx) return { status: "no_workspace", user };
  return { status: "active", user, context: ctx.context, roleKey: ctx.actor.roleKey };
}

export async function getActiveWorkspaceContext(): Promise<WorkspaceContext | null> {
  const ctx = await getActiveContext();
  return ctx?.context ?? null;
}

export async function requireAuthenticatedActor(): Promise<Actor> {
  const actor = await getCurrentActor();
  if (!actor) throw new ForbiddenError("not_authenticated");
  return actor;
}

export async function requireWorkspaceMembership(
  workspaceId: string,
): Promise<{ actor: Actor; context: WorkspaceContext }> {
  const ctx = await getActiveContext();
  if (!ctx) throw new ForbiddenError("not_authenticated");
  // Re-verify the requested workspace equals the verified active workspace.
  if (ctx.context.workspaceId !== workspaceId) throw new ForbiddenError("no_workspace");
  return ctx;
}

/** One auditable server-side authorization gate for read/write actions. */
export async function requirePermissionFor(
  permission: Permission,
): Promise<{ actor: Actor; context: WorkspaceContext }> {
  const ctx = await getActiveContext();
  if (!ctx) throw new ForbiddenError("not_authenticated");
  requirePermission(ctx.actor, ctx.context, permission);
  return ctx;
}

export function envSummaryForDiagnostics(): { dataMode: string; auth: boolean; demo: boolean } {
  getServerEnv();
  return { dataMode: getDataMode(), auth: hasAuth(), demo: isExplicitDemoMode() };
}

/**
 * Display name of a workspace the caller is already a verified member of.
 * Runs inside a transaction with the RLS workspace context set (runtime role,
 * NOBYPASSRLS), so it can only ever read the active tenant's own row.
 */
export async function getWorkspaceDisplayName(workspaceId: string): Promise<string | null> {
  const { withWorkspaceTx } = await import("@/db/client");
  const { sql } = await import("drizzle-orm");
  return withWorkspaceTx(workspaceId, async (tx) => {
    const res = (await tx.execute(
      sql`select name from workspaces where id = ${workspaceId}`,
    )) as unknown as { rows: { name: string }[] };
    return res.rows?.[0]?.name ?? null;
  });
}
