"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/config/navigation";
import { cn } from "@/lib/utils";

type NavLinkProps = {
  item: NavItem;
  onNavigate?: () => void;
};

/**
 * Primary sidebar link. Active, hover and focus states are explicit and the
 * active item is announced via aria-current. The active marker uses a brass
 * accent bar in addition to the background change (not color alone).
 */
export function NavLink({ item, onNavigate }: NavLinkProps) {
  const pathname = usePathname();
  const isActive =
    pathname === item.href || pathname.startsWith(`${item.href}/`);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-md px-3 py-2",
        "text-label font-medium transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-sidebar-accent)] focus-visible:ring-offset-0",
        isActive
          ? "bg-[var(--color-sidebar-active)] text-[var(--color-sidebar-fg-strong)]"
          : "text-[var(--color-sidebar-fg)] hover:bg-[var(--color-sidebar-hover)] hover:text-[var(--color-sidebar-fg-strong)]",
      )}
    >
      {isActive ? (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-[var(--color-sidebar-accent)]"
        />
      ) : null}
      <Icon
        aria-hidden="true"
        strokeWidth={1.6}
        className={cn(
          "size-4 shrink-0 transition-colors",
          isActive
            ? "text-[var(--color-sidebar-accent)]"
            : "text-[var(--color-sidebar-muted)] group-hover:text-[var(--color-sidebar-fg-strong)]",
        )}
      />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}
