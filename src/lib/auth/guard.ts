import "server-only";
import { redirect } from "next/navigation";
import { getAuthState } from "./server";

/**
 * Server-side route guard for workspace pages.
 *
 * In database mode this enforces a real, verified session + membership:
 *   - unauthenticated            → /auth/sign-in
 *   - authenticated, no membership → /onboarding (create/first workspace)
 *   - authenticated + member      → allow
 * In explicit demo/fixtures mode it is a no-op (synthetic demo actor).
 *
 * This complements — it does not replace — per-action authorization: Server
 * Actions/route handlers still call `requirePermissionFor(...)`.
 */
export async function requireWorkspaceOrRedirect(): Promise<void> {
  const state = await getAuthState();
  if (state.status === "active") return;
  if (state.status === "no_workspace") redirect("/onboarding");
  redirect("/auth/sign-in");
}

export async function requireOnboardingOrRedirect(): Promise<void> {
  const state = await getAuthState();
  if (state.status === "active") redirect("/overview"); // already has a workspace
  if (state.status === "unauthenticated") redirect("/auth/sign-in");
  // "no_workspace" → stay on onboarding.
}
