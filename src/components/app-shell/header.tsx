"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { ChevronRight } from "lucide-react";
import { findNavItem } from "@/config/navigation";
import { MobileNav } from "./mobile-nav";
import type { ShellIdentity } from "./sidebar-content";

/**
 * Header — the sticky top bar. Contains only controls with real behavior:
 * the mobile navigation trigger and a breadcrumb. There are no dead search
 * boxes, notification buttons, or fake avatar menus.
 */
export function Header({ identity }: { identity: ShellIdentity }) {
  // Signal that the client bundle has hydrated (used by E2E tests to avoid
  // clicking before interactive handlers are attached). Set on <html> directly
  // to avoid a re-render.
  useEffect(() => {
    document.documentElement.setAttribute("data-hydrated", "true");
  }, []);
  const pathname = usePathname();
  const current = findNavItem(pathname);
  const currentLabel =
    current?.label ??
    (pathname.startsWith("/dev/design-system") ? "Design System" : "Workspace");

  return (
    <header className="sticky top-0 z-[var(--z-topbar)] border-b border-line bg-[color-mix(in_srgb,var(--color-surface)_82%,transparent)] backdrop-blur-md">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:h-[4.25rem] lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <MobileNav identity={identity} />
          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex items-center gap-1.5 text-caption">
              <li className="hidden sm:block">
                <Link
                  href="/overview"
                  className="rounded-sm text-faint transition-colors hover:text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2"
                >
                  {identity.workspaceName}
                </Link>
              </li>
              <li aria-hidden="true" className="hidden sm:block">
                <ChevronRight strokeWidth={1.8} className="size-3.5 text-line-strong" />
              </li>
              <li>
                <span
                  aria-current="page"
                  className="truncate text-label font-semibold text-ink-2"
                >
                  {currentLabel}
                </span>
              </li>
            </ol>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden text-[10px] font-semibold uppercase tracking-[0.16em] text-faint md:inline">
            {identity.descriptor}
          </span>
        </div>
      </div>
    </header>
  );
}
