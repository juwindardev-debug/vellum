import "server-only";
import { z } from "zod";

/**
 * Server-only environment configuration, validated with Zod.
 *
 * SECURITY: this module is guarded by `server-only` — importing it from a
 * client component is a build error, so secrets can never reach the browser
 * bundle. Never log the parsed values.
 */

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_ORIGIN: z.string().url().default("http://localhost:3000"),

  /** Explicit fixtures/demo mode. Production must NOT rely on this silently. */
  VELLUM_DEMO_MODE: z.string().optional(),

  // Neon PostgreSQL (Drizzle)
  DATABASE_URL: z.string().min(1).optional(),
  DATABASE_MIGRATION_URL: z.string().min(1).optional(),

  // Neon Managed Better Auth (server-only) — @neon/auth
  NEON_AUTH_BASE_URL: z.string().url().optional(),
  // Cookie secret for session-data signing (>= 32 chars). Required at build/run
  // when auth is enabled; see @neon/auth docs.
  NEON_AUTH_COOKIE_SECRET: z.string().min(32).optional(),
  // Browser-visible auth base path (only when mounting the handler off /api/auth).
  NEXT_PUBLIC_AUTH_URL: z.string().url().optional(),

  // Neon Object Storage (S3-compatible, private bucket)
  NEON_STORAGE_ENDPOINT: z.string().url().optional(),
  NEON_STORAGE_REGION: z.string().optional(),
  NEON_STORAGE_BUCKET: z.string().optional(),
  NEON_STORAGE_ACCESS_KEY_ID: z.string().optional(),
  NEON_STORAGE_SECRET_ACCESS_KEY: z.string().optional(),
  NEON_STORAGE_MAX_UPLOAD_BYTES: z.coerce
    .number()
    .int()
    .positive()
    .default(10 * 1024 * 1024),

  // App secrets
  INVITE_TOKEN_SECRET: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof schema>;

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

let cached: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    // Do NOT include raw values in the message.
    const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new ConfigError(`Invalid environment configuration (fields: ${keys}).`);
  }
  cached = parsed.data;
  return cached;
}

export function hasDatabase(): boolean {
  return Boolean(getServerEnv().DATABASE_URL);
}

export function hasMigrationDatabase(): boolean {
  return Boolean(getServerEnv().DATABASE_MIGRATION_URL);
}

export function hasStorage(): boolean {
  const e = getServerEnv();
  return Boolean(
    e.NEON_STORAGE_ENDPOINT &&
      e.NEON_STORAGE_BUCKET &&
      e.NEON_STORAGE_ACCESS_KEY_ID &&
      e.NEON_STORAGE_SECRET_ACCESS_KEY,
  );
}

export function hasAuth(): boolean {
  const e = getServerEnv();
  return Boolean(e.NEON_AUTH_BASE_URL && e.NEON_AUTH_COOKIE_SECRET);
}

export function isExplicitDemoMode(): boolean {
  return getServerEnv().VELLUM_DEMO_MODE === "true";
}
