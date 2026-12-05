"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, KeyRound, ArrowRight, ShieldCheck, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

type Mode = "otp" | "password";

/**
 * VELLUM-styled sign-in. Uses Neon Auth (@neon/auth) client methods directly —
 * no default Better Auth UI markup — so the institutional identity is preserved.
 * Honest failure: when auth is not configured the API returns an error and we
 * show it; we never fake a session.
 */
export function SignInForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("otp");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function errMsg(e: unknown): string {
    const anyE = e as { message?: string; error?: { message?: string; code?: string }; status?: number };
    const raw = anyE?.error?.message ?? anyE?.message ?? "";
    const code = anyE?.error?.code ?? "";
    // Present invalid credentials honestly rather than a generic failure.
    if (/invalid.*(credential|password|email)|credential.*invalid|user not found/i.test(raw) || code === "INVALID_EMAIL_OR_PASSWORD") {
      return "Invalid email or password. Please check your details and try again.";
    }
    return raw || "Something went wrong. Please try again.";
  }

  async function sendOtp() {
    setError(null);
    if (!email) return setError("Enter your email address.");
    setBusy(true);
    try {
      const res = await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
      if ((res as { error?: unknown }).error) throw res;
      setOtpSent(true);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp() {
    setError(null);
    setBusy(true);
    try {
      const res = await authClient.signIn.emailOtp({ email, otp });
      if ((res as { error?: unknown }).error) throw res;
      router.push("/overview");
      router.refresh();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function signInPassword() {
    setError(null);
    setBusy(true);
    try {
      const res = await authClient.signIn.email({ email, password });
      if ((res as { error?: unknown }).error) throw res;
      router.push("/overview");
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
        <h1 className="mt-4 font-display text-[1.8rem] leading-tight text-ink">Sign in to VELLUM</h1>
        <p className="mt-1.5 text-caption text-muted">Private Office Workspace</p>
      </div>

      <div className="rounded-lg border border-line bg-surface p-6 shadow-sm">
        <div className="mb-4 inline-flex items-center gap-0.5 rounded-md border border-line bg-surface-sunken p-0.5">
          {([
            { v: "otp", label: "Email code", icon: <Mail /> },
            { v: "password", label: "Password", icon: <KeyRound /> },
          ] as const).map((t) => (
            <button
              key={t.v}
              type="button"
              aria-pressed={mode === t.v}
              onClick={() => { setMode(t.v); setError(null); }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-label font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-1",
                mode === t.v ? "bg-surface text-ink-2 shadow-xs" : "text-muted hover:text-ink-2",
              )}
            >
              <span aria-hidden className="[&_svg]:size-3.5">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>

        <label htmlFor="email" className="block text-label font-medium text-ink-2">Email address</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="mt-1.5 h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-ui text-body placeholder:text-faint focus-visible:outline-none focus-visible:border-[var(--focus-ring)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]/25"
        />

        {mode === "password" ? (
          <>
            <label htmlFor="password" className="mt-3 block text-label font-medium text-ink-2">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-ui text-body focus-visible:outline-none focus-visible:border-[var(--focus-ring)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]/25"
            />
          </>
        ) : null}

        {mode === "otp" && otpSent ? (
          <>
            <label htmlFor="otp" className="mt-3 block text-label font-medium text-ink-2">Verification code</label>
            <input
              id="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter the code emailed to you"
              className="mt-1.5 h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-ui text-body placeholder:text-faint focus-visible:outline-none focus-visible:border-[var(--focus-ring)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]/25"
            />
          </>
        ) : null}

        {error ? (
          <p role="alert" className="mt-3 rounded-md border border-[#e8cfc8] bg-danger-soft px-3 py-2 text-[11px] text-[color:var(--color-danger-ink)]">
            {error}
          </p>
        ) : null}

        <div className="mt-4">
          {mode === "otp" ? (
            otpSent ? (
              <button type="button" onClick={verifyOtp} disabled={busy} className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-forest px-3 text-label font-medium text-white transition-colors hover:bg-forest-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2">
                {busy ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <ShieldCheck aria-hidden className="size-4" />}
                Verify &amp; sign in
              </button>
            ) : (
              <button type="button" onClick={sendOtp} disabled={busy} className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-forest px-3 text-label font-medium text-white transition-colors hover:bg-forest-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2">
                {busy ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Mail aria-hidden className="size-4" />}
                Send sign-in code
              </button>
            )
          ) : (
            <button type="button" onClick={signInPassword} disabled={busy} className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-forest px-3 text-label font-medium text-white transition-colors hover:bg-forest-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2">
              {busy ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <ArrowRight aria-hidden className="size-4" />}
              Sign in
            </button>
          )}
        </div>

        <p className="mt-4 text-center text-[11px] text-faint">
          New to VELLUM?{" "}
          <Link href="/auth/sign-up" className="font-medium text-brass-ink hover:underline">
            Create an account
          </Link>
        </p>
      </div>

      <p className="mt-4 text-center text-[11px] text-faint">
        <Link href="/" className="hover:text-body">← Back to VELLUM</Link>
      </p>
    </div>
  );
}
