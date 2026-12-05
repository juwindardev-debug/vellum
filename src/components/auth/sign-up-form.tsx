"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, KeyRound, User, ArrowRight, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth/client";

/**
 * VELLUM-styled sign-up. Uses the Managed Better Auth client (@neon/auth)
 * directly — `signUp.email({ email, password, name })` — so the institutional
 * identity is preserved (no generic Better Auth UI markup). Honest failure: we
 * surface the provider error and never fabricate a session.
 *
 * After a successful sign-up the session is established (email verification is
 * not required on this branch); we route to onboarding so the new user can
 * create their first workspace and be linked to a membership.
 */
export function SignUpForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function errMsg(e: unknown): string {
    const anyE = e as { message?: string; error?: { message?: string } };
    return anyE?.error?.message ?? anyE?.message ?? "Something went wrong. Please try again.";
  }

  async function submit() {
    setError(null);
    if (!name.trim()) return setError("Enter your full name.");
    if (!email) return setError("Enter your email address.");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");
    setBusy(true);
    try {
      const res = await authClient.signUp.email({ email, password, name: name.trim() });
      if ((res as { error?: unknown }).error) throw res;
      router.push("/onboarding");
      router.refresh();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="mb-6 flex flex-col items-center text-center">
        <span aria-hidden className="grid size-11 place-items-center rounded-md border border-[rgba(200,177,137,0.5)] font-display text-lg text-brass">
          V
        </span>
        <h1 className="mt-4 font-display text-[1.8rem] leading-tight text-ink">Create your VELLUM account</h1>
        <p className="mt-1.5 text-caption text-muted">Private Office Workspace</p>
      </div>

      <div className="rounded-lg border border-line bg-surface p-6 shadow-sm">
        <label htmlFor="name" className="block text-label font-medium text-ink-2">Full name</label>
        <div className="relative mt-1.5">
          <User aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            id="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alexandra Morgan"
            className="h-9 w-full rounded-md border border-line-strong bg-surface pl-9 pr-3 text-ui text-body placeholder:text-faint focus-visible:outline-none focus-visible:border-[var(--focus-ring)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]/25"
          />
        </div>

        <label htmlFor="email" className="mt-3 block text-label font-medium text-ink-2">Email address</label>
        <div className="relative mt-1.5">
          <Mail aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-9 w-full rounded-md border border-line-strong bg-surface pl-9 pr-3 text-ui text-body placeholder:text-faint focus-visible:outline-none focus-visible:border-[var(--focus-ring)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]/25"
          />
        </div>

        <label htmlFor="password" className="mt-3 block text-label font-medium text-ink-2">Password</label>
        <div className="relative mt-1.5">
          <KeyRound aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="h-9 w-full rounded-md border border-line-strong bg-surface pl-9 pr-3 text-ui text-body placeholder:text-faint focus-visible:outline-none focus-visible:border-[var(--focus-ring)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]/25"
          />
        </div>

        <label htmlFor="confirm" className="mt-3 block text-label font-medium text-ink-2">Confirm password</label>
        <input
          id="confirm"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
          className="mt-1.5 h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-ui text-body focus-visible:outline-none focus-visible:border-[var(--focus-ring)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]/25"
        />

        {error ? (
          <p role="alert" className="mt-3 rounded-md border border-[#e8cfc8] bg-danger-soft px-3 py-2 text-[11px] text-[color:var(--color-danger-ink)]">
            {error}
          </p>
        ) : null}

        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="mt-4 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-forest px-3 text-label font-medium text-white transition-colors hover:bg-forest-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2"
        >
          {busy ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <ArrowRight aria-hidden className="size-4" />}
          Create account
        </button>

        <p className="mt-4 text-center text-[11px] text-faint">
          Already have an account?{" "}
          <Link href="/auth/sign-in" className="font-medium text-brass-ink hover:underline">Sign in</Link>
        </p>
      </div>

      <p className="mt-4 text-center text-[11px] text-faint">
        <Link href="/" className="hover:text-body">← Back to VELLUM</Link>
      </p>
    </div>
  );
}
