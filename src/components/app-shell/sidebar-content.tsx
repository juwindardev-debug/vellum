"use client";

import { navigation } from "@/config/navigation";
import { BrandLockup } from "./brand";
import { NavLink } from "@/components/navigation/nav-link";
import { SignOutButton } from "@/components/auth/sign-out-button";

/**
 * Identity shown in the shell, resolved SERVER-SIDE from the verified session +
 * workspace membership (see the (workspace) layout). Never client-supplied.
 */
export type ShellIdentity = {
  workspaceName: string;
  /** "Private Office Workspace", or a demo descriptor. */
  descriptor: string;
  user: {
    displayName: string;
    email: string;
    /** Two-letter monogram for the avatar. */
    initials: string;
    /** Human role label for the active workspace. */
    roleLabel: string;
  };
};

type SidebarContentProps = {
  identity: ShellIdentity;
  /** Called after a navigation link is followed (used to close the drawer). */
  onNavigate?: () => void;
};

/**
 * SidebarContent is the single source of the sidebar's visual structure. It is
 * reused by the persistent desktop rail and the mobile drawer so the two can
 * never drift apart.
 */
export function SidebarContent({ identity, onNavigate }: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col px-4 pb-4 pt-5">
      <BrandLockup className="px-2 pb-6" />

      {/* Workspace context — static label (no workspace selector in G2.1). */}
      <div className="mx-1 mb-6 rounded-md border border-[var(--color-sidebar-line)] bg-[var(--color-sidebar-panel)] px-3 py-2.5">
        <div className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[var(--color-sidebar-muted)]">
          Workspace
        </div>
        <div className="mt-1.5 truncate text-label font-medium text-[var(--color-sidebar-fg-strong)]">
          {identity.workspaceName}
        </div>
      </div>

      <nav aria-label="Primary" className="flex flex-col gap-6">
        {navigation.map((group) => (
          <div key={group.id}>
            {group.label ? (
              <div className="px-3 pb-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-[var(--color-sidebar-muted)]">
                {group.label}
              </div>
            ) : null}
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-auto pt-6">
        <div className="flex items-center gap-3 rounded-md border border-[var(--color-sidebar-line)] bg-[var(--color-sidebar-panel)] px-3 py-2.5">
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--color-sidebar-accent)] font-display text-[0.8rem] leading-none text-[#26352c]"
          >
            {identity.user.initials}
          </span>
          <div className="min-w-0">
            <div className="truncate text-label font-medium text-[var(--color-sidebar-fg-strong)]">
              {identity.user.displayName}
            </div>
            <div className="truncate text-[10px] text-[var(--color-sidebar-muted)]">
              {identity.user.roleLabel}
            </div>
          </div>
        </div>
        <div className="mt-2 flex justify-end">
          <SignOutButton />
        </div>
      </div>
    </div>
  );
}
