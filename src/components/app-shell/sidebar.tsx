import { SidebarContent, type ShellIdentity } from "./sidebar-content";

export type { ShellIdentity } from "./sidebar-content";

/**
 * Sidebar — the persistent desktop navigation rail (hidden below `lg`).
 * The rail itself never scrolls the page; only its inner content can scroll if
 * the viewport is short, keeping the shell stable.
 */
export function Sidebar({ identity }: { identity: ShellIdentity }) {
  return (
    <aside
      aria-label="Sidebar"
      className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-[var(--z-sidebar)] lg:block lg:w-[var(--spacing-sidebar)] lg:border-r lg:border-[var(--color-sidebar-line)] lg:bg-[var(--color-sidebar)]"
    >
      <div className="scroll-slim h-dvh overflow-y-auto">
        <SidebarContent identity={identity} />
      </div>
    </aside>
  );
}
