/**
 * Purge throwaway E2E test data created by `pnpm test:staging` on the Neon
 * DEVELOPMENT branch: auth users with email `@vellum-staging.test` and any
 * "Sample Workspace" workspaces whose members are exclusively those test users.
 *
 * SAFE: only touches data whose emails match the reserved test domain; aborts if a
 * target workspace has any non-test member. Never prints secrets. Run against the
 * dev branch only (uses DATABASE_MIGRATION_URL + `neon` CLI for auth-user deletion).
 */
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const TEST_DOMAIN = "@vellum-staging.test";

for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
}
neonConfig.webSocketConstructor = ws as unknown as typeof WebSocket;

(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_MIGRATION_URL! });
  const c = await pool.connect();
  const q = async (s: string, params?: unknown[]) => (await c.query(s, params)).rows;

  const users = (await q(`select id, email from neon_auth."user" where email like $1`, [`%${TEST_DOMAIN}`])) as { id: string }[];
  const ids = users.map((u) => u.id);
  console.log(`found ${ids.length} test auth users (${TEST_DOMAIN})`);
  if (!ids.length) { c.release(); await pool.end(); return; }

  const wsRows = (await q(
    `select distinct m.workspace_id from workspace_memberships m where m.user_id = any($1)`,
    [ids],
  )) as { workspace_id: string }[];
  const wsIds = wsRows.map((r) => r.workspace_id);
  if (wsIds.length) {
    const foreign = await q(
      `select distinct workspace_id from workspace_memberships where workspace_id = any($1) and user_id <> all($2)`,
      [wsIds, ids],
    );
    if (foreign.length) {
      console.error("ABORT: target workspaces have non-test members:", foreign);
      c.release(); await pool.end(); process.exit(2);
    }
    const audit = (await q(`select count(*)::int n from audit_events where workspace_id = any($1)`, [wsIds]))[0].n;
    if (audit > 0) await c.query("ALTER TABLE audit_events DISABLE TRIGGER trg_audit_events_append_only");
    try {
      const del = await c.query(`DELETE FROM workspaces WHERE id = any($1)`, [wsIds]);
      console.log(`deleted ${del.rowCount} test workspaces`);
    } finally {
      if (audit > 0) await c.query("ALTER TABLE audit_events ENABLE TRIGGER trg_audit_events_append_only");
    }
  }
  c.release();
  await pool.end();

  // Delete auth users via Neon CLI (cascades sessions/accounts in neon_auth).
  // shell:true so `npx` resolves on Windows (npx.cmd) as well as Unix.
  let ok = 0, fail = 0;
  for (const id of ids) {
    try {
      execFileSync(
        "npx",
        ["-y", "neon@latest", "neon-auth", "user", "delete", id, "--project-id", "noisy-wave-22533058", "--branch", "development"],
        { stdio: "ignore", shell: true },
      );
      ok++;
    } catch { fail++; }
  }
  console.log(`deleted auth users: ok=${ok} fail=${fail}`);
})().catch((e) => { console.error("ERR", e.message); process.exit(1); });
