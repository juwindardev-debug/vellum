"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth/client";

/**
 * Sign out — calls Neon Auth signOut then returns to the sign-in page.
 * In demo/offline mode the auth API is unavailable; we still return the user to
 * sign-in without claiming a session change.
 */
export function SignOutButton() {
  const router = useRouter();
  async function onClick() {
    try {
      await authClient.signOut();
    } catch {
      // Auth not configured (demo) — ignore.
    }
    router.push("/auth/sign-in");
    router.refresh();
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium text-[var(--color-sidebar-muted)] transition-colors hover:bg-[var(--color-sidebar-hover)] hover:text-[var(--color-sidebar-fg-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-sidebar-accent)]"
    >
      <LogOut aria-hidden strokeWidth={1.7} className="size-3.5" />
      Sign out
    </button>
  );
}
