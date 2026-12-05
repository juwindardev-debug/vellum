import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  hasLiveDb,
  liveSkipReason,
  runtimePool,
  ownerPool,
  inWorkspaceTx,
  WS_A,
  WS_B,
} from "./harness";
import type { Pool } from "@neondatabase/serverless";

/**
 * LIVE Neon tenancy + RLS negative tests. Skips (with explicit reason) unless
 * real Neon credentials are configured. Runs against the RUNTIME role so RLS is
 * genuinely exercised (owners bypass RLS). Not reported as passed when skipped.
 */
const d = hasLiveDb() ? describe : describe.skip;

d(`Neon live: tenancy & RLS [${"live"}]`, () => {
  let owner: Pool;
  let runtime: Pool;

  beforeAll(async () => {
    owner = ownerPool();
    runtime = runtimePool();
    // Seed two isolated workspaces + one entity each via the OWNER role.
    await owner.query(
      `insert into workspaces (id, name, legal_name) values ($1,'A','A'),($2,'B','B') on conflict do nothing`,
      [WS_A, WS_B],
    );
    for (const [ws, name] of [[WS_A, "A-entity"], [WS_B, "B-entity"]] as const) {
      await owner.query(
        `insert into legal_entities (workspace_id,name,legal_name,type,jurisdiction,registration_ref,incorporation_date)
         values ($1,$2,$2,'Asset entity','SG','x', now()) on conflict do nothing`,
        [ws, name],
      );
    }
  });

  afterAll(async () => {
    await owner?.end();
    await runtime?.end();
  });

  it("missing workspace context returns no rows (fail closed)", async () => {
    const c = await runtime.connect();
    const r = await c.query("select count(*)::int as c from legal_entities");
    c.release();
    expect(r.rows[0].c).toBe(0);
  });

  it("user A context sees only workspace A", async () => {
    const rows = await inWorkspaceTx(runtime, WS_A, (c) =>
      c.query("select distinct workspace_id from legal_entities"),
    );
    expect(rows.rows.every((r) => r.workspace_id === WS_A)).toBe(true);
  });

  it("cross-tenant READ by changing id is blocked", async () => {
    const rows = await inWorkspaceTx(runtime, WS_A, (c) =>
      c.query("select * from legal_entities where workspace_id = $1", [WS_B]),
    );
    expect(rows.rows.length).toBe(0);
  });

  it("cross-tenant INSERT is rejected by RLS WITH CHECK", async () => {
    await expect(
      inWorkspaceTx(runtime, WS_A, (c) =>
        c.query(
          `insert into legal_entities (workspace_id,name,legal_name,type,jurisdiction,registration_ref,incorporation_date)
           values ($1,'evil','e','Asset entity','SG','x',now())`,
          [WS_B],
        ),
      ),
    ).rejects.toThrow();
  });

  it("cross-tenant UPDATE affects zero rows", async () => {
    const r = await inWorkspaceTx(runtime, WS_A, (c) =>
      c.query("update legal_entities set name='hacked' where workspace_id = $1", [WS_B]),
    );
    expect(r.rowCount).toBe(0);
  });

  it("concurrent pooled requests keep isolated contexts", async () => {
    const [a, b] = await Promise.all([
      inWorkspaceTx(runtime, WS_A, (c) => c.query("select distinct workspace_id from legal_entities")),
      inWorkspaceTx(runtime, WS_B, (c) => c.query("select distinct workspace_id from legal_entities")),
    ]);
    expect(a.rows.every((r) => r.workspace_id === WS_A)).toBe(true);
    expect(b.rows.every((r) => r.workspace_id === WS_B)).toBe(true);
  });
});

if (!hasLiveDb()) {
  describe("Neon live: tenancy & RLS (SKIPPED)", () => {
    it.skip(liveSkipReason(), () => {});
  });
}
