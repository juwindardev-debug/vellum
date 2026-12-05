"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Workspace onboarding for an authenticated user with no membership.
 * Creating a workspace/seed is a privileged backend action (server action) that
 * is NOT enabled in this offline workstream — we surface it honestly rather than
 * faking success. See docs/NEON-MANUAL-SETUP.md.
 */
export function OnboardingForm({ displayName }: { displayName?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function create(kind: "blank" | "sample") {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/workspace/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message ?? "Workspace creation is not available yet.");
      }
      router.push("/overview");
      router.refresh();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Workspace creation is not available yet.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-lg">
      <div className="mb-6 text-center">
        <h1 className="font-display text-[1.7rem] leading-tight text-ink">
          {displayName ? `Welcome, ${displayName.split(/\s+/)[0]}` : "Create your workspace"}
        </h1>
        <p className="mt-1.5 text-caption text-muted">
          You&apos;re signed in but not yet a member of a workspace. Create one to begin.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => create("blank")}
          className="rounded-lg border border-line bg-surface p-5 text-left transition-colors hover:bg-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:opacity-60"
        >
          <span className="grid size-9 place-items-center rounded-md bg-surface-sunken text-muted"><Building2 aria-hidden className="size-4" /></span>
          <p className="mt-3 text-ui font-semibold text-ink-2">Blank workspace</p>
          <p className="mt-1 text-caption text-faint">Start with an empty register and invite your team.</p>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => create("sample")}
          className="rounded-lg border border-line bg-surface p-5 text-left transition-colors hover:bg-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:opacity-60"
        >
          <span className="grid size-9 place-items-center rounded-md bg-brass-soft text-brass-ink"><Sparkles aria-hidden className="size-4" /></span>
          <p className="mt-3 text-ui font-semibold text-ink-2">Sample workspace</p>
          <p className="mt-1 text-caption text-faint">Explore with clearly-labelled synthetic demonstration data.</p>
        </button>
      </div>
      {notice ? (
        <p role="status" className="mt-4 rounded-md border border-[#e3d5b6] bg-brass-soft/60 px-3 py-2 text-[11px] text-brass-ink">
          {notice}
        </p>
      ) : null}
      <div className="mt-5 text-center">
        <Button variant="ghost" size="sm" onClick={() => router.push("/auth/sign-in")}>
          {busy ? <Loader2 aria-hidden className="size-3.5 animate-spin" /> : null}
          Back to sign in
        </Button>
      </div>
    </div>
  );
}
