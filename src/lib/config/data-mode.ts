import "server-only";
import { ConfigError, getServerEnv, hasDatabase, isExplicitDemoMode } from "./env";

/**
 * Data-mode resolver — decides whether the repository seam reads from the real
 * database or from synthetic fixtures.
 *
 * Fail-closed policy:
 * - Explicit `VELLUM_DEMO_MODE=true` → fixtures (intended for local demo/testing
 *   and explicitly-flagged demo deployments only).
 * - `DATABASE_URL` present → database.
 * - Production with neither → throws (never silently serve fixtures).
 * - Local development/test with neither → fixtures (developer convenience).
 *
 * There is NO path that serves fixtures in production unless the operator has
 * explicitly opted in via `VELLUM_DEMO_MODE=true`.
 */
export type DataMode = "database" | "fixtures";

export function getDataMode(): DataMode {
  const env = getServerEnv();
  if (isExplicitDemoMode()) return "fixtures";
  if (hasDatabase()) return "database";
  if (env.NODE_ENV === "production") {
    throw new ConfigError(
      "No database configured. A production deployment requires DATABASE_URL, " +
        "or set VELLUM_DEMO_MODE=true to explicitly run a synthetic demo build.",
    );
  }
  return "fixtures";
}

export function isDatabaseMode(): boolean {
  return getDataMode() === "database";
}
