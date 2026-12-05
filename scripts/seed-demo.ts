/**
 * VELLUM — idempotent synthetic demo seed.
 *
 * Imports the deterministic WS1–WS3 fixtures into a clearly-labelled demo
 * workspace. Safe to run repeatedly: it uses deterministic UUIDs derived from
 * stable string keys and `ON CONFLICT DO NOTHING`, and never truncates or
 * overwrites user-created records.
 *
 * Run with the MIGRATION/OWNER connection (bypasses RLS, owns tables):
 *   DATABASE_MIGRATION_URL=... pnpm db:seed
 *
 * This script intentionally does NOT import any `server-only` module so it can
 * run under `tsx` in plain Node.
 */
import { createHash } from "node:crypto";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "../src/db/schema";
import { workspaceDataset } from "../src/lib/data/fixtures";
import { ROLE_PERMISSIONS, ROLE_KEYS } from "../src/lib/auth/permissions";

neonConfig.webSocketConstructor = ws;

const DEMO_WORKSPACE_ID = "00000000-0000-4000-8000-000000000001";

/** Deterministic UUID (v4-shaped) from a stable key — same key → same id. */
function stableUuid(namespace: string, key: string): string {
  const h = createHash("sha256").update(`${namespace}:${key}`).digest("hex");
  const variant = ((parseInt(h.slice(16, 18), 16) & 0x3f) | 0x80).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${variant}${h.slice(18, 20)}-${h.slice(20, 32)}`;
}

const NS = "vellum-demo-v1";
const uid = (kind: string, id: string) => stableUuid(NS, `${kind}:${id}`);

const ROLE_NAMES: Record<string, string> = {
  principal: "Principal",
  admin: "Workspace Admin",
  finance: "Finance Controller",
  asset: "Asset Manager",
  ops: "Operations Manager",
  advisor: "Advisor",
  auditor: "Auditor",
};

async function main() {
  const url = process.env.DATABASE_MIGRATION_URL;
  if (!url) {
    console.error(
      "DATABASE_MIGRATION_URL is not set. Provide the Neon owner/migration connection " +
        "string (see docs/NEON-MANUAL-SETUP.md). Nothing was written.",
    );
    process.exit(1);
  }

  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool, { schema });
  const d = workspaceDataset;

  // Pre-compute id maps so cross references resolve deterministically.
  const entityId = (id: string) => uid("entity", id);
  const assetId = (id: string) => uid("asset", id);
  const docId = (id: string) => uid("doc", id);
  const ownerId = (id: string) => uid("owner", id);
  const roleId = (key: string) => uid("role", key);

  console.log("Seeding demo workspace", DEMO_WORKSPACE_ID, "(idempotent)…");

  await db.insert(schema.workspaces).values({
    id: DEMO_WORKSPACE_ID,
    name: d.workspaceName,
    legalName: `${d.workspaceName} Pte. Ltd.`,
    descriptor: "Private Office Workspace",
    reportingCurrency: d.baseCurrency,
    isDemo: true,
  }).onConflictDoNothing();

  await db.insert(schema.workspaceSettings).values({
    workspaceId: DEMO_WORKSPACE_ID,
    asOfDate: d.asOf,
    dataFreshness: d.freshness as unknown as Record<string, unknown>,
  }).onConflictDoNothing();

  // Roles + permissions.
  for (const key of ROLE_KEYS) {
    await db.insert(schema.workspaceRoles).values({
      id: roleId(key),
      workspaceId: DEMO_WORKSPACE_ID,
      key,
      name: ROLE_NAMES[key],
      description: "",
      isSystem: true,
    }).onConflictDoNothing();
    for (const perm of ROLE_PERMISSIONS[key]) {
      await db.insert(schema.rolePermissions).values({
        workspaceId: DEMO_WORKSPACE_ID,
        roleId: roleId(key),
        permission: perm,
      }).onConflictDoNothing();
    }
  }

  // Entities.
  for (const e of d.entities) {
    await db.insert(schema.legalEntities).values({
      id: entityId(e.id),
      workspaceId: DEMO_WORKSPACE_ID,
      name: e.name,
      legalName: e.legalName,
      type: e.type,
      ownershipType: e.ownershipType,
      ownershipPercent: String(e.ownershipPercent),
      parentId: e.parentId ? entityId(e.parentId) : null,
      jurisdiction: e.jurisdiction,
      registrationRef: e.registrationRef,
      incorporationDate: e.incorporationDate,
      status: e.status,
      primaryContact: e.primaryContact,
      currency: e.currency,
    }).onConflictDoNothing();
  }

  // Owner parties.
  for (const p of d.ownerParties) {
    await db.insert(schema.ownerParties).values({
      id: ownerId(p.id),
      workspaceId: DEMO_WORKSPACE_ID,
      type: p.type,
      displayName: p.displayName,
      role: p.role,
      jurisdiction: p.jurisdiction,
    }).onConflictDoNothing();
  }

  // Ownership relationships.
  for (const r of d.ownership) {
    await db.insert(schema.ownershipRelationships).values({
      id: uid("own", r.id),
      workspaceId: DEMO_WORKSPACE_ID,
      ownerPartyId: r.ownerPartyType === "entity" ? entityId(r.ownerPartyId) : ownerId(r.ownerPartyId),
      ownerPartyType: r.ownerPartyType,
      ownedEntityId: entityId(r.ownedEntityId),
      directPercent: String(r.directPercent),
      relationshipType: r.relationshipType,
      effectiveFrom: r.effectiveFrom,
      effectiveTo: r.effectiveTo,
      verification: r.verification,
    }).onConflictDoNothing();
  }

  // Entity history.
  for (const h of d.entityHistory) {
    await db.insert(schema.entityHistoryEvents).values({
      id: uid("hist", h.id),
      workspaceId: DEMO_WORKSPACE_ID,
      entityId: entityId(h.entityId),
      date: h.date,
      actor: h.actor,
      summary: h.summary,
      kind: h.kind,
    }).onConflictDoNothing();
  }

  // Assets + valuations.
  for (const a of d.assets) {
    await db.insert(schema.assets).values({
      id: assetId(a.id),
      workspaceId: DEMO_WORKSPACE_ID,
      name: a.name,
      category: a.category,
      entityId: entityId(a.entityId),
      reportedValue: String(a.reportedValue),
      currency: a.currency,
      valuationDate: a.valuationDate,
      valuationSource: a.valuationSource,
      verification: a.verification,
      ownershipPercent: String(a.ownershipPercent),
      location: a.location,
      summary: a.summary,
    }).onConflictDoNothing();
    for (const v of a.valuations) {
      await db.insert(schema.assetValuations).values({
        id: uid("val", `${a.id}:${v.date}`),
        workspaceId: DEMO_WORKSPACE_ID,
        assetId: assetId(a.id),
        date: v.date,
        value: String(v.value),
        source: v.source,
        status: v.status,
      }).onConflictDoNothing();
    }
  }

  // Documents + versions.
  for (const doc of d.documents) {
    await db.insert(schema.documents).values({
      id: docId(doc.id),
      workspaceId: DEMO_WORKSPACE_ID,
      title: doc.title,
      category: doc.category,
      type: doc.type,
      fileName: doc.fileName,
      fileExtension: doc.fileExtension,
      sizeLabel: doc.sizeLabel,
      versionLabel: doc.versionLabel,
      entityId: doc.entityId ? entityId(doc.entityId) : null,
      assetId: doc.assetId ? assetId(doc.assetId) : null,
      issueDate: doc.issueDate,
      expiryDate: doc.expiryDate,
      recordedDate: doc.recordedDate,
      status: doc.status,
      classification: doc.classification,
      accessScopeLabel: doc.accessScopeLabel,
      owner: doc.owner,
      sourceLabel: doc.sourceLabel,
      hasSyntheticPreview: doc.hasSyntheticPreview,
      previewKind: doc.previewKind,
    }).onConflictDoNothing();
    for (const v of doc.versions) {
      await db.insert(schema.documentVersions).values({
        id: uid("docv", v.id),
        workspaceId: DEMO_WORKSPACE_ID,
        documentId: docId(doc.id),
        versionLabel: v.versionLabel,
        recordedDate: v.recordedDate,
        recordedBy: v.recordedBy,
        changeSummary: v.changeSummary,
        status: v.status,
      }).onConflictDoNothing();
    }
  }

  // Tasks + obligations.
  for (const t of d.tasks) {
    await db.insert(schema.operationalTasks).values({
      id: uid("task", t.id),
      workspaceId: DEMO_WORKSPACE_ID,
      title: t.title,
      description: t.description,
      status: t.status,
      priority: t.priority,
      category: t.category,
      assignee: t.assignee,
      entityId: t.entityId ? entityId(t.entityId) : null,
      assetId: t.assetId ? assetId(t.assetId) : null,
      documentId: t.documentId ? docId(t.documentId) : null,
      dueDate: t.dueDate,
      activity: t.activity as unknown as unknown[],
    }).onConflictDoNothing();
  }
  for (const o of d.operationalObligations) {
    await db.insert(schema.operationalObligations).values({
      id: uid("obl", o.id),
      workspaceId: DEMO_WORKSPACE_ID,
      title: o.title,
      category: o.category,
      entityId: o.entityId ? entityId(o.entityId) : null,
      assetId: o.assetId ? assetId(o.assetId) : null,
      documentId: o.documentId ? docId(o.documentId) : null,
      owner: o.owner,
      dueDate: o.dueDate,
      reminderLeadDays: o.reminderLeadDays,
      status: o.status,
      priority: o.priority,
      sourceRef: o.sourceRef,
    }).onConflictDoNothing();
  }

  // Approval requests + changes + history.
  for (const ap of d.approvalItems) {
    const apId = uid("apv", ap.id);
    await db.insert(schema.approvalRequests).values({
      id: apId,
      workspaceId: DEMO_WORKSPACE_ID,
      title: ap.title,
      changeType: ap.changeType,
      status: ap.status,
      priority: ap.priority,
      requesterUserId: `sample:${ap.requester}`,
      requesterName: ap.requester,
      submittedAt: new Date(ap.submittedAt),
      decisionDeadline: ap.decisionDeadline,
      entityId: ap.entityId ? entityId(ap.entityId) : null,
      assetId: ap.assetId ? assetId(ap.assetId) : null,
      documentId: ap.documentId ? docId(ap.documentId) : null,
      reason: ap.reason,
      reviewerGuidance: ap.reviewerGuidance,
    }).onConflictDoNothing();
    for (const c of ap.changes) {
      await db.insert(schema.approvalChanges).values({
        workspaceId: DEMO_WORKSPACE_ID,
        approvalId: apId,
        field: c.field,
        before: c.before,
        proposed: c.proposed,
      }).onConflictDoNothing();
    }
    for (const h of ap.history) {
      await db.insert(schema.approvalActions).values({
        id: uid("apvact", h.id),
        workspaceId: DEMO_WORKSPACE_ID,
        approvalId: apId,
        action: h.decision,
        actorName: h.actor,
        note: h.note,
        at: new Date(h.date),
      }).onConflictDoNothing();
    }
  }

  // Audit events (append-only).
  for (const ev of d.auditEvents) {
    await db.insert(schema.auditEvents).values({
      id: uid("evt", ev.id),
      workspaceId: DEMO_WORKSPACE_ID,
      actorUserId: null,
      actorName: ev.actor,
      actorRole: ev.actorRole,
      category: ev.category,
      action: ev.action,
      targetType: ev.targetType,
      targetId: ev.targetId,
      targetName: ev.targetName,
      entityId: ev.entityId ? entityId(ev.entityId) : null,
      summary: ev.summary,
      result: ev.result,
      context: ev.context,
      at: new Date(ev.timestamp),
    }).onConflictDoNothing();
  }

  // Members as NON-login sample directory records (isSample=true, no userId).
  for (const m of d.members) {
    await db.insert(schema.workspaceMemberships).values({
      id: uid("member", m.id),
      workspaceId: DEMO_WORKSPACE_ID,
      userId: null,
      roleId: roleId(roleKeyForName(m.role)),
      displayName: m.name,
      email: m.email,
      status: m.status,
      mfa: m.mfa,
      isSample: true,
      lastActiveAt: new Date(m.lastActive),
    }).onConflictDoNothing();
  }

  console.log("Demo seed complete (idempotent).");
  await pool.end();
}

function roleKeyForName(name: string): string {
  const map: Record<string, string> = {
    Principal: "principal",
    "Workspace Admin": "admin",
    "Finance Controller": "finance",
    "Asset Manager": "asset",
    "Operations Manager": "ops",
    Advisor: "advisor",
    Auditor: "auditor",
  };
  return map[name] ?? "advisor";
}

main().catch((err) => {
  console.error("Seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
