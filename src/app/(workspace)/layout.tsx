import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell/app-shell";
import type { ShellIdentity } from "@/components/app-shell/sidebar-content";
import { requireWorkspaceOrRedirect } from "@/lib/auth/guard";
import { getAuthState, getWorkspaceDisplayName } from "@/lib/auth/server";
import { initialsFrom, roleLabel } from "@/lib/auth/identity";
import { getDataMode } from "@/lib/config/data-mode";

/**
 * Workspace route group — every module shares the persistent app shell.
 *
 * Rendered dynamically: tenant data is session- and workspace-scoped, so these
 * pages must not be statically prerendered. This also keeps the production build
 * independent of a live database connection (pages render per-request).
 *
 * Server-side guard: in database mode this redirects unauthenticated users to
 * sign-in and authenticated-but-no-membership users to onboarding before any
 * tenant data is read. In explicit demo mode it is a no-op.
 */
export const dynamic = "force-dynamic";

/** Static demo identity — used only in explicit fixtures/demo mode (no DB access). */
const DEMO_IDENTITY: ShellIdentity = {
  workspaceName: "Aurelia Holdings Group",
  descriptor: "Private Office Workspace",
  user: {
    displayName: "Alexandra Morgan",
    email: "demo@aurelia.demo",
    initials: "AM",
    roleLabel: "Principal · Workspace owner",
  },
};

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  await requireWorkspaceOrRedirect();

  // Demo/fixtures mode: render the static synthetic identity; never touch the DB.
  if (getDataMode() === "fixtures") {
    return <AppShell identity={DEMO_IDENTITY}>{children}</AppShell>;
  }

  // Database mode: the guard has confirmed an active session + membership.
  // Resolve the display identity from verified server state only.
  const state = await getAuthState();
  if (state.status !== "active") {
    // Guard should have redirected already; render the demo frame as a safe fallback.
    return <AppShell identity={DEMO_IDENTITY}>{children}</AppShell>;
  }

  const workspaceName =
    (await getWorkspaceDisplayName(state.context.workspaceId).catch(() => null)) ?? "Workspace";
  const identity: ShellIdentity = {
    workspaceName,
    descriptor: state.context.isDemo ? "Demonstration Workspace" : "Private Office Workspace",
    user: {
      displayName: state.user.displayName,
      email: state.user.email,
      initials: initialsFrom(state.user.displayName, state.user.email),
      roleLabel: roleLabel(state.roleKey),
    },
  };
  return <AppShell identity={identity}>{children}</AppShell>;
}
