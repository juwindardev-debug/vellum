import type { Metadata } from "next";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import { requireOnboardingOrRedirect } from "@/lib/auth/guard";
import { getAuthState } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Create workspace" };
export const dynamic = "force-dynamic";

/**
 * Onboarding — for an authenticated user who is not yet a member of any
 * workspace. Guarded server-side: active members go to /overview and
 * unauthenticated visitors go to sign-in.
 */
export default async function OnboardingPage() {
  await requireOnboardingOrRedirect();
  const state = await getAuthState();
  const displayName =
    state.status === "no_workspace" || state.status === "active" ? state.user.displayName : undefined;

  return (
    <main className="grid min-h-dvh place-items-center bg-canvas px-4 py-10">
      <OnboardingForm displayName={displayName} />
    </main>
  );
}
