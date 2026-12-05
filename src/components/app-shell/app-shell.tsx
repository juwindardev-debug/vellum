import type { ReactNode } from "react";
import { Sidebar, type ShellIdentity } from "./sidebar";
import { Header } from "./header";

/**
 * AppShell — persistent application frame.
 * Desktop: fixed sidebar rail + scrollable content column.
 * Mobile: content column only; navigation lives in the header drawer.
 *
 * `identity` is resolved SERVER-SIDE from the verified session + membership and
 * passed down; nothing here trusts a client-supplied identity.
 */
export function AppShell({ children, identity }: { children: ReactNode; identity: ShellIdentity }) {
  return (
    <div className="min-h-dvh bg-canvas">
      <a
        href="#main-content"
        className="sr-only rounded-md bg-forest px-4 py-2 text-sm font-medium text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[var(--z-toast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
      >
        Skip to main content
      </a>

      <Sidebar identity={identity} />

      <div className="lg:pl-[var(--spacing-sidebar)]">
        <Header identity={identity} />
        <main
          id="main-content"
          tabIndex={-1}
          className="container-content py-8 focus-visible:outline-none lg:py-10"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
