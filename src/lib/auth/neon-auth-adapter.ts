import "server-only";
import { createNeonAuth, type NeonAuth } from "@neon/auth/next/server";
import { getServerEnv, hasAuth } from "@/lib/config/env";

/**
 * Neon Auth (@neon/auth) — server adapter boundary.
 *
 * This is the SINGLE place the live `@neon/auth` SDK is instantiated. Verified
 * against the installed package (v0.8.2): `createNeonAuth({ baseUrl, cookies: {
 * secret } })` returns an instance exposing all Better Auth server methods plus
 * `.handler()` (API route) and `.middleware()` (route protection).
 *
 * IMPORTANT: `createNeonAuth()` validates `cookies.secret` (>= 32 chars) at
 * evaluation time. We therefore instantiate it LAZILY (only when a live request
 * needs it), never at module import, so the offline build/tests stay green when
 * Neon is not configured. When unconfigured we fail closed with a clear error
 * instead of fabricating a session.
 */

let cached: NeonAuth | null = null;

export function isLiveAuthConfigured(): boolean {
  return hasAuth();
}

export function getNeonAuth(): NeonAuth {
  if (cached) return cached;
  const env = getServerEnv();
  if (!env.NEON_AUTH_BASE_URL || !env.NEON_AUTH_COOKIE_SECRET) {
    throw new Error(
      "Neon Auth is not configured (NEON_AUTH_BASE_URL / NEON_AUTH_COOKIE_SECRET). " +
        "See docs/NEON-MANUAL-SETUP.md. Refusing to fabricate a session.",
    );
  }
  cached = createNeonAuth({
    baseUrl: env.NEON_AUTH_BASE_URL,
    cookies: { secret: env.NEON_AUTH_COOKIE_SECRET },
  });
  return cached;
}

export type { NeonAuth };
