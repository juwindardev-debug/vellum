/**
 * VELLUM — RLS / tenant-isolation verification.
 *
 * Run against a live Neon dev branch using the LEAST-PRIVILEGE RUNTIME role
 * (DATABASE_URL), NOT the migration owner — because table owners bypass RLS.
 *
 *   DATABASE_URL=postgresql://vellum_app:... pnpm verify:rls
 *
 * This script requires live Neon credentials and is BLOCKED in the offline
 * environment. It is committed so it can be run immediately after setup.
 */
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

neonConfig.webSocketConstructor = ws;

const A = "00000000-0000-4000-8000-000000000001"; // demo workspace
const B = "00000000-0000-4000-8000-000000000002"; // a second (foreign) workspace

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error(
      "DATABASE_URL (runtime role) is required. This verification is blocked until " +
        "Neon is configured. See docs/NEON-MANUAL-SETUP.md.",
    );
    process.exit(1);
  }
  const pool = new Pool({ connectionString: url });
  const client = await pool.connect();
  let failures = 0;
  const check = (name: string, cond: boolean) => {
    console.log(`${cond ? "PASS" : "FAIL"}  ${name}`);
    if (!cond) failures += 1;
  };

  try {
    // 1) No workspace context => zero rows (fail closed).
    await client.query("BEGIN");
    const noCtx = await client.query("select count(*)::int as c from legal_entities");
    await client.query("COMMIT");
    check("no context returns no rows", noCtx.rows[0].c === 0);

    // 2) Context = A => only A rows visible.
    await client.query("BEGIN");
    await client.query("select set_config('app.workspace_id', $1, true)", [A]);
    const inA = await client.query("select distinct workspace_id from legal_entities");
    await client.query("COMMIT");
    check(
      "workspace A context returns only A rows",
      inA.rows.every((r) => r.workspace_id === A),
    );

    // 3) Cross-tenant write is rejected by WITH CHECK.
    let crossWriteRejected = false;
    try {
      await client.query("BEGIN");
      await client.query("select set_config('app.workspace_id', $1, true)", [A]);
      await client.query(
        "insert into legal_entities (workspace_id, name, legal_name, type, jurisdiction, registration_ref, incorporation_date) values ($1,'x','x','Asset entity','x','x', now())",
        [B],
      );
      await client.query("COMMIT");
    } catch {
      crossWriteRejected = true;
      await client.query("ROLLBACK").catch(() => {});
    }
    check("cross-tenant insert rejected", crossWriteRejected);

    // 4) Runtime role cannot UPDATE/DELETE audit events.
    let auditUpdateBlocked = false;
    try {
      await client.query("BEGIN");
      await client.query("select set_config('app.workspace_id', $1, true)", [A]);
      await client.query("update audit_events set summary = 'tamper' where workspace_id = $1", [A]);
      await client.query("COMMIT");
    } catch {
      auditUpdateBlocked = true;
      await client.query("ROLLBACK").catch(() => {});
    }
    check("audit_events UPDATE blocked for runtime role", auditUpdateBlocked);

    console.log(failures === 0 ? "\nALL RLS CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
    process.exit(failures === 0 ? 0 : 1);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error("RLS verification error:", e instanceof Error ? e.message : e);
  process.exit(1);
});
