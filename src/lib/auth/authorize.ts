import { isPermission, roleHasPermission, type Permission } from "./permissions";

/**
 * Pure authorization core. Given an already-resolved actor + workspace context
 * (both MUST be derived server-side from a verified session and DB membership,
 * never from client input), decide whether an action is permitted.
 *
 * The server-bound helpers in ./server.ts are the only place that builds an
 * ActorContext; this module never trusts client-supplied identity.
 */

export interface Actor {
  /** Managed Auth user id (from verified session). */
  userId: string;
  displayName: string;
  /** Canonical role key for the active workspace. */
  roleKey: string;
}

export interface WorkspaceContext {
  workspaceId: string;
  /** True when operating on the explicitly-flagged synthetic demo workspace. */
  isDemo: boolean;
}

export type AuthzResult =
  | { allowed: true }
  | { allowed: false; reason: "no_permission" | "not_authenticated" | "no_workspace" };

export function can(
  actor: Actor | null,
  ctx: WorkspaceContext | null,
  permission: Permission,
): AuthzResult {
  if (!actor) return { allowed: false, reason: "not_authenticated" };
  if (!ctx) return { allowed: false, reason: "no_workspace" };
  if (!isPermission(permission)) return { allowed: false, reason: "no_permission" };
  return roleHasPermission(actor.roleKey, permission)
    ? { allowed: true }
    : { allowed: false, reason: "no_permission" };
}

export function canAll(
  actor: Actor | null,
  ctx: WorkspaceContext | null,
  permissions: Permission[],
): AuthzResult {
  for (const p of permissions) {
    const r = can(actor, ctx, p);
    if (!r.allowed) return r;
  }
  return { allowed: true };
}

export class ForbiddenError extends Error {
  reason: string;
  constructor(reason: string) {
    super("Forbidden");
    this.name = "ForbiddenError";
    this.reason = reason;
  }
}

/** Throw a ForbiddenError unless permitted. Use inside service/server actions. */
export function requirePermission(
  actor: Actor | null,
  ctx: WorkspaceContext | null,
  permission: Permission,
): void {
  const r = can(actor, ctx, permission);
  if (!r.allowed) throw new ForbiddenError(r.reason);
}
