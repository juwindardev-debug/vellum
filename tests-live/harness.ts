import { createHash } from "node:crypto";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

/**
 * Live-Neon test harness utilities (server/Node only). These tests run ONLY when
 * real Neon credentials are present and are otherwise SKIPPED with an explicit
 * reason — never reported as passed. They never print secrets.
 */
export const NEON_TEST_MARKER = "WS4.1-LIVE";

export function hasLiveDb(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_MIGRATION_URL);
}

export function liveSkipReason(): string {
  return "BLOCKED: live Neon credentials not configured (DATABASE_URL/DATABASE_MIGRATION_URL). " +
    "This is a LIVE integration test and is skipped offline — not passed. See docs/NEON-MANUAL-SETUP.md.";
}

export function stableUuid(namespace: string, key: string): string {
  const h = createHash("sha256").update(`${namespace}:${key}`).digest("hex");
  const variant = ((parseInt(h.slice(16, 18), 16) & 0x3f) | 0x80).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${variant}${h.slice(18, 20)}-${h.slice(20, 32)}`;
}

/** Pool using the RUNTIME role (least privilege; must NOT bypass RLS). */
export function runtimePool(): Pool {
  neonConfig.webSocketConstructor = ws;
  return new Pool({ connectionString: process.env.DATABASE_URL! });
}

/** Pool using the MIGRATION/OWNER role (DDL + RLS-bypassing setup). */
export function ownerPool(): Pool {
  neonConfig.webSocketConstructor = ws;
  return new Pool({ connectionString: process.env.DATABASE_MIGRATION_URL! });
}

/** Run fn inside a transaction with transaction-local workspace context. */
export async function inWorkspaceTx<T>(
  pool: Pool,
  workspaceId: string,
  fn: (c: import("@neondatabase/serverless").PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("select set_config('app.workspace_id', $1, true)", [workspaceId]);
    const out = await fn(client);
    await client.query("COMMIT");
    return out;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

export const WS_A = "00000000-0000-4000-8000-0000000000a1";
export const WS_B = "00000000-0000-4000-8000-0000000000b2";
