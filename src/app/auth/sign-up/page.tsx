import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = { title: "Create account" };
export const dynamic = "force-dynamic";

/** VELLUM-styled registration route. Renders without the app shell. */
export default function SignUpPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas px-4 py-10">
      <SignUpForm />
    </main>
  );
}
