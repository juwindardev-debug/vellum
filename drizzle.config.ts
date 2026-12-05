import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// drizzle-kit does not load .env files on its own. Load .env.local (dev) so
// DATABASE_MIGRATION_URL is available to `migrate`/`generate` locally, while
// still letting real environment variables (CI, Neon console) take precedence.
if (!process.env.DATABASE_MIGRATION_URL) {
  for (const file of [".env.local", ".env"]) {
    if (existsSync(file)) {
      process.loadEnvFile(file);
      break;
    }
  }
}

/**
 * Drizzle Kit configuration.
 *
 * `generate` is OFFLINE (schema → SQL). `migrate` requires DATABASE_MIGRATION_URL
 * (the schema-owner/migration role — never the runtime role, never on Netlify).
 * We deliberately use generated SQL migrations + `drizzle-kit migrate`, not
 * `drizzle-kit push`.
 */
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle/migrations",
  dialect: "postgresql",
  strict: true,
  verbose: true,
  dbCredentials: {
    url: process.env.DATABASE_MIGRATION_URL ?? "",
  },
});
