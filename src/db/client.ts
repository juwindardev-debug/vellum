import "server-only";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { sql } from "drizzle-orm";
import ws from "ws";
import * as schema from "./schema";
import { getServerEnv } from "@/lib/config/env";

/**
 * Neon PostgreSQL client (server-only).
 *
 * We use the WebSocket `Pool` (neon-serverless) driver — NOT neon-http — because
 * maker-checker approvals and audit-bearing mutations require interactive
 * transactions with row locking (SELECT ... FOR UPDATE) and transaction-local
 * `SET LOCAL` settings. neon-http cannot do interactive multi-statement
 * transactions safely.
 *
 * The pool is created lazily and only when a DATABASE_URL is configured, so the
 * module can be imported in fixtures/demo mode without opening a connection.
 */

neonConfig.webSocketConstructor = ws;

export type Database = ReturnType<typeof drizzle<typeof schema>>;

let pool: Pool | null = null;
let db: Database | null = null;

export function getDb(): Database {
  if (db) return db;
  const url = getServerEnv().DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured; cannot access the database.");
  }
  pool = new Pool({ connectionString: url });
  db = drizzle(pool, { schema });
  return db;
}

/**
 * Run `fn` inside a transaction with the transaction-local workspace context set,
 * which the RLS policies read via app_current_workspace_id(). Context is set with
 * `set_config(..., true)` (transaction-local) so pooled connections never leak
 * workspace state across requests.
 *
 * SECURITY: the caller must have ALREADY verified that the authenticated actor is
 * a member of `workspaceId`. This function only scopes the DB session; it does
 * not authorize.
 */
export async function withWorkspaceTx<T>(
  workspaceId: string,
  fn: (tx: Database) => Promise<T>,
): Promise<T> {
  const database = getDb();
  return database.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.workspace_id', ${workspaceId}, true)`);
    return fn(tx as unknown as Database);
  });
}

/** Close the pool (tests / graceful shutdown). */
export async function closeDb(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
    db = null;
  }
}
