import {
  pgTable,
  pgEnum,
  uuid,
  text,
  char,
  boolean,
  integer,
  numeric,
  date,
  timestamp,
  jsonb,
  bigserial,
  index,
  unique,
  foreignKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * VELLUM — Drizzle schema (public schema).
 *
 * Tenant isolation rules:
 * - Every tenant-owned business table has a NON-NULL `workspace_id`.
 * - Each such table exposes a `unique(workspace_id, id)` constraint so composite
 *   foreign keys can enforce that records never reference rows in another
 *   workspace (cross-tenant referential integrity at the DB level).
 * - `workspace_id` is indexed; common lookup columns are indexed too.
 * - Money/percentages use `numeric`; instants use `timestamptz`; date-only
 *   values use `date`. Currency is an explicit ISO-4217 `char(3)`.
 *
 * The managed auth schema (`neon_auth`) is NOT modelled here and must not be
 * modified. We store only the managed auth user id in membership/actor columns.
 */

// --- Enums -----------------------------------------------------------------
export const entityStatusEnum = pgEnum("entity_status", ["active", "dormant"]);
export const ownershipTypeEnum = pgEnum("ownership_type", ["direct", "indirect"]);
export const verificationEnum = pgEnum("verification_status", ["verified", "needs_review", "stale"]);
export const relationshipTypeEnum = pgEnum("relationship_type", [
  "ordinary_shares",
  "preference_shares",
  "beneficial",
  "trust",
]);
export const taskStatusEnum = pgEnum("task_status", [
  "not_started",
  "in_progress",
  "blocked",
  "completed",
  "cancelled",
]);
export const obligationStatusEnum = pgEnum("obligation_status", ["open", "completed", "cancelled"]);
export const priorityEnum = pgEnum("priority", ["high", "medium", "low"]);
export const approvalStatusEnum = pgEnum("approval_status", ["pending", "approved", "rejected", "returned"]);
export const approvalActionEnum = pgEnum("approval_action", [
  "submitted",
  "approved",
  "rejected",
  "returned",
  "commented",
]);
export const membershipStatusEnum = pgEnum("membership_status", ["active", "invited", "suspended"]);
export const invitationStatusEnum = pgEnum("invitation_status", ["pending", "accepted", "revoked", "expired"]);
export const documentStatusEnum = pgEnum("document_status", [
  "current",
  "expiring_soon",
  "expired",
  "in_review",
  "archived",
]);
export const uploadStatusEnum = pgEnum("upload_status", ["none", "pending_review", "approved", "rejected"]);
export const auditResultEnum = pgEnum("audit_result", ["success", "pending", "denied", "failed"]);

// --- Workspace & access ----------------------------------------------------
export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  legalName: text("legal_name").notNull(),
  descriptor: text("descriptor").notNull().default("Private Office Workspace"),
  region: text("region").notNull().default("Asia Pacific / Singapore"),
  plan: text("plan").notNull().default("Private Office (demonstration)"),
  reportingCurrency: char("reporting_currency", { length: 3 }).notNull().default("IDR"),
  dataResidency: text("data_residency").notNull().default("ap-southeast (demonstration)"),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const workspaceSettings = pgTable("workspace_settings", {
  workspaceId: uuid("workspace_id")
    .primaryKey()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  asOfDate: date("as_of_date").notNull(),
  dataFreshness: jsonb("data_freshness").$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const workspaceRoles = pgTable(
  "workspace_roles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    key: text("key").notNull(), // e.g. 'principal'
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    isSystem: boolean("is_system").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("uq_workspace_roles_ws_id").on(t.workspaceId, t.id),
    unique("uq_workspace_roles_ws_key").on(t.workspaceId, t.key),
    index("ix_workspace_roles_ws").on(t.workspaceId),
  ],
);

export const rolePermissions = pgTable(
  "role_permissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull(),
    roleId: uuid("role_id").notNull(),
    permission: text("permission").notNull(), // e.g. 'assets:update'
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.roleId],
      foreignColumns: [workspaceRoles.workspaceId, workspaceRoles.id],
      name: "fk_role_permissions_role",
    }).onDelete("cascade"),
    unique("uq_role_permissions").on(t.workspaceId, t.roleId, t.permission),
    index("ix_role_permissions_ws").on(t.workspaceId),
  ],
);

export const workspaceMemberships = pgTable(
  "workspace_memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    // Managed Auth user id (exact id type from the Neon SDK; stored as text).
    userId: text("user_id"),
    roleId: uuid("role_id").notNull(),
    displayName: text("display_name").notNull(),
    email: text("email").notNull(),
    status: membershipStatusEnum("status").notNull().default("active"),
    mfa: boolean("mfa").notNull().default(false),
    /** True for seeded directory-only profiles that are NOT login-capable. */
    isSample: boolean("is_sample").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastActiveAt: timestamp("last_active_at", { withTimezone: true }),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.roleId],
      foreignColumns: [workspaceRoles.workspaceId, workspaceRoles.id],
      name: "fk_memberships_role",
    }),
    unique("uq_memberships_ws_user").on(t.workspaceId, t.userId),
    index("ix_memberships_ws").on(t.workspaceId),
    index("ix_memberships_user").on(t.userId),
  ],
);

export const workspaceInvitations = pgTable(
  "workspace_invitations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    roleId: uuid("role_id").notNull(),
    tokenHash: text("token_hash").notNull(), // hash only — never the raw token
    status: invitationStatusEnum("status").notNull().default("pending"),
    invitedByUserId: text("invited_by_user_id"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.roleId],
      foreignColumns: [workspaceRoles.workspaceId, workspaceRoles.id],
      name: "fk_invitations_role",
    }),
    unique("uq_invitations_token_hash").on(t.tokenHash),
    index("ix_invitations_ws").on(t.workspaceId),
  ],
);

// --- Entities & ownership --------------------------------------------------
export const legalEntities = pgTable(
  "legal_entities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    legalName: text("legal_name").notNull(),
    type: text("type").notNull(),
    ownershipType: ownershipTypeEnum("ownership_type").notNull().default("direct"),
    ownershipPercent: numeric("ownership_percent", { precision: 7, scale: 4 }).notNull().default("0"),
    parentId: uuid("parent_id"),
    jurisdiction: text("jurisdiction").notNull(),
    registrationRef: text("registration_ref").notNull(),
    incorporationDate: date("incorporation_date").notNull(),
    status: entityStatusEnum("status").notNull().default("active"),
    primaryContact: text("primary_contact").notNull().default(""),
    currency: char("currency", { length: 3 }).notNull().default("IDR"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: text("created_by"),
    updatedBy: text("updated_by"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (t) => [
    unique("uq_legal_entities_ws_id").on(t.workspaceId, t.id),
    index("ix_legal_entities_ws").on(t.workspaceId),
  ],
);

export const ownerParties = pgTable(
  "owner_parties",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    type: text("type").notNull().default("individual"),
    displayName: text("display_name").notNull(),
    role: text("role").notNull().default(""),
    jurisdiction: text("jurisdiction").notNull().default(""),
  },
  (t) => [
    unique("uq_owner_parties_ws_id").on(t.workspaceId, t.id),
    index("ix_owner_parties_ws").on(t.workspaceId),
  ],
);

export const ownershipRelationships = pgTable(
  "ownership_relationships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    ownerPartyId: uuid("owner_party_id").notNull(),
    ownerPartyType: text("owner_party_type").notNull().default("entity"), // 'entity' | 'individual'
    ownedEntityId: uuid("owned_entity_id").notNull(),
    directPercent: numeric("direct_percent", { precision: 7, scale: 4 }).notNull(),
    relationshipType: relationshipTypeEnum("relationship_type").notNull().default("ordinary_shares"),
    effectiveFrom: date("effective_from").notNull(),
    effectiveTo: date("effective_to"),
    verification: verificationEnum("verification").notNull().default("verified"),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.ownedEntityId],
      foreignColumns: [legalEntities.workspaceId, legalEntities.id],
      name: "fk_ownership_owned_entity",
    }),
    unique("uq_ownership_ws_id").on(t.workspaceId, t.id),
    index("ix_ownership_ws").on(t.workspaceId),
    index("ix_ownership_owned").on(t.workspaceId, t.ownedEntityId),
    index("ix_ownership_owner").on(t.workspaceId, t.ownerPartyId),
  ],
);

export const entityHistoryEvents = pgTable(
  "entity_history_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    entityId: uuid("entity_id").notNull(),
    date: date("date").notNull(),
    actor: text("actor").notNull(),
    summary: text("summary").notNull(),
    kind: text("kind").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.entityId],
      foreignColumns: [legalEntities.workspaceId, legalEntities.id],
      name: "fk_entity_history_entity",
    }).onDelete("cascade"),
    index("ix_entity_history_ws").on(t.workspaceId, t.entityId),
  ],
);

// --- Assets & valuations ---------------------------------------------------
export const assets = pgTable(
  "assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    category: text("category").notNull(),
    entityId: uuid("entity_id").notNull(),
    reportedValue: numeric("reported_value", { precision: 20, scale: 2 }).notNull(),
    currency: char("currency", { length: 3 }).notNull().default("IDR"),
    valuationDate: date("valuation_date").notNull(),
    valuationSource: text("valuation_source").notNull().default(""),
    verification: verificationEnum("verification").notNull().default("verified"),
    ownershipPercent: numeric("ownership_percent", { precision: 7, scale: 4 }).notNull().default("100"),
    location: text("location").notNull().default(""),
    summary: text("summary").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: text("created_by"),
    updatedBy: text("updated_by"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.entityId],
      foreignColumns: [legalEntities.workspaceId, legalEntities.id],
      name: "fk_assets_entity",
    }),
    unique("uq_assets_ws_id").on(t.workspaceId, t.id),
    index("ix_assets_ws").on(t.workspaceId),
    index("ix_assets_entity").on(t.workspaceId, t.entityId),
  ],
);

export const assetValuations = pgTable(
  "asset_valuations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    assetId: uuid("asset_id").notNull(),
    date: date("date").notNull(),
    value: numeric("value", { precision: 20, scale: 2 }).notNull(),
    source: text("source").notNull().default(""),
    status: verificationEnum("status").notNull().default("verified"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.assetId],
      foreignColumns: [assets.workspaceId, assets.id],
      name: "fk_valuations_asset",
    }).onDelete("cascade"),
    index("ix_valuations_ws_asset").on(t.workspaceId, t.assetId),
  ],
);

export const liabilities = pgTable(
  "liabilities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    entityId: uuid("entity_id"),
    amount: numeric("amount", { precision: 20, scale: 2 }).notNull(),
    currency: char("currency", { length: 3 }).notNull().default("IDR"),
    asOf: date("as_of").notNull(),
    source: text("source").notNull().default(""),
  },
  (t) => [index("ix_liabilities_ws").on(t.workspaceId)],
);

// --- Documents -------------------------------------------------------------
export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    category: text("category").notNull(),
    type: text("type").notNull(),
    fileName: text("file_name").notNull(),
    fileExtension: text("file_extension").notNull().default("PDF"),
    sizeLabel: text("size_label").notNull().default(""),
    versionLabel: text("version_label").notNull().default("v1"),
    entityId: uuid("entity_id"),
    assetId: uuid("asset_id"),
    issueDate: date("issue_date").notNull(),
    expiryDate: date("expiry_date"),
    recordedDate: date("recorded_date").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    status: documentStatusEnum("status").notNull().default("current"),
    classification: text("classification").notNull().default("Internal"),
    accessScopeLabel: text("access_scope_label").notNull().default(""),
    owner: text("owner").notNull().default(""),
    sourceLabel: text("source_label").notNull().default(""),
    hasSyntheticPreview: boolean("has_synthetic_preview").notNull().default(true),
    previewKind: text("preview_kind").notNull().default("generic"),
    /** Opaque object key for the current stored file (never a filename). */
    objectKey: text("object_key"),
    uploadStatus: uploadStatusEnum("upload_status").notNull().default("none"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.entityId],
      foreignColumns: [legalEntities.workspaceId, legalEntities.id],
      name: "fk_documents_entity",
    }),
    foreignKey({
      columns: [t.workspaceId, t.assetId],
      foreignColumns: [assets.workspaceId, assets.id],
      name: "fk_documents_asset",
    }),
    unique("uq_documents_ws_id").on(t.workspaceId, t.id),
    index("ix_documents_ws").on(t.workspaceId),
    index("ix_documents_entity").on(t.workspaceId, t.entityId),
  ],
);

export const documentVersions = pgTable(
  "document_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    documentId: uuid("document_id").notNull(),
    versionLabel: text("version_label").notNull(),
    recordedDate: date("recorded_date").notNull(),
    recordedBy: text("recorded_by").notNull().default(""),
    changeSummary: text("change_summary").notNull().default(""),
    status: text("status").notNull().default("current"), // 'current' | 'superseded'
    objectKey: text("object_key"),
    contentType: text("content_type"),
    byteSize: integer("byte_size"),
    sha256: text("sha256"),
    verificationStatus: uploadStatusEnum("verification_status").notNull().default("none"),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.documentId],
      foreignColumns: [documents.workspaceId, documents.id],
      name: "fk_document_versions_document",
    }).onDelete("cascade"),
    unique("uq_document_versions_ws_id").on(t.workspaceId, t.id),
    index("ix_document_versions_ws_doc").on(t.workspaceId, t.documentId),
  ],
);

export const documentAccessEvents = pgTable(
  "document_access_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    documentId: uuid("document_id").notNull(),
    userId: text("user_id"),
    action: text("action").notNull(), // 'view' | 'download' | 'review' | 'archive'
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.documentId],
      foreignColumns: [documents.workspaceId, documents.id],
      name: "fk_document_access_document",
    }).onDelete("cascade"),
    index("ix_document_access_ws_doc").on(t.workspaceId, t.documentId),
  ],
);

// --- Operations ------------------------------------------------------------
export const operationalTasks = pgTable(
  "operational_tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    status: taskStatusEnum("status").notNull().default("not_started"),
    priority: priorityEnum("priority").notNull().default("medium"),
    category: text("category").notNull().default(""),
    assignee: text("assignee").notNull().default(""),
    entityId: uuid("entity_id"),
    assetId: uuid("asset_id"),
    documentId: uuid("document_id"),
    dueDate: date("due_date").notNull(),
    activity: jsonb("activity").$type<unknown[]>().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: text("created_by"),
    updatedBy: text("updated_by"),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.entityId],
      foreignColumns: [legalEntities.workspaceId, legalEntities.id],
      name: "fk_tasks_entity",
    }),
    unique("uq_tasks_ws_id").on(t.workspaceId, t.id),
    index("ix_tasks_ws").on(t.workspaceId),
    index("ix_tasks_assignee").on(t.workspaceId, t.assignee),
  ],
);

export const operationalObligations = pgTable(
  "operational_obligations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    category: text("category").notNull().default(""),
    entityId: uuid("entity_id"),
    assetId: uuid("asset_id"),
    documentId: uuid("document_id"),
    owner: text("owner").notNull().default(""),
    dueDate: date("due_date").notNull(),
    reminderLeadDays: integer("reminder_lead_days").notNull().default(30),
    status: obligationStatusEnum("status").notNull().default("open"),
    priority: priorityEnum("priority").notNull().default("medium"),
    sourceRef: text("source_ref").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.entityId],
      foreignColumns: [legalEntities.workspaceId, legalEntities.id],
      name: "fk_obligations_entity",
    }),
    unique("uq_obligations_ws_id").on(t.workspaceId, t.id),
    index("ix_obligations_ws").on(t.workspaceId),
  ],
);

// --- Approvals -------------------------------------------------------------
export const approvalRequests = pgTable(
  "approval_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    changeType: text("change_type").notNull(),
    status: approvalStatusEnum("status").notNull().default("pending"),
    priority: priorityEnum("priority").notNull().default("medium"),
    requesterUserId: text("requester_user_id").notNull(),
    requesterName: text("requester_name").notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
    decisionDeadline: date("decision_deadline"),
    entityId: uuid("entity_id"),
    assetId: uuid("asset_id"),
    documentId: uuid("document_id"),
    reason: text("reason").notNull().default(""),
    reviewerGuidance: text("reviewer_guidance").notNull().default(""),
    /** Optimistic concurrency version for double-submit protection. */
    version: integer("version").notNull().default(0),
    decidedByUserId: text("decided_by_user_id"),
    decidedByName: text("decided_by_name"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decisionNote: text("decision_note"),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.entityId],
      foreignColumns: [legalEntities.workspaceId, legalEntities.id],
      name: "fk_approvals_entity",
    }),
    unique("uq_approvals_ws_id").on(t.workspaceId, t.id),
    index("ix_approvals_ws").on(t.workspaceId),
    index("ix_approvals_status").on(t.workspaceId, t.status),
  ],
);

export const approvalChanges = pgTable(
  "approval_changes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull(),
    approvalId: uuid("approval_id").notNull(),
    field: text("field").notNull(),
    before: text("before").notNull().default(""),
    proposed: text("proposed").notNull().default(""),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.approvalId],
      foreignColumns: [approvalRequests.workspaceId, approvalRequests.id],
      name: "fk_approval_changes_request",
    }).onDelete("cascade"),
    index("ix_approval_changes_ws_apv").on(t.workspaceId, t.approvalId),
  ],
);

export const approvalActions = pgTable(
  "approval_actions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull(),
    approvalId: uuid("approval_id").notNull(),
    action: approvalActionEnum("action").notNull(),
    actorUserId: text("actor_user_id"),
    actorName: text("actor_name").notNull().default(""),
    note: text("note").notNull().default(""),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      columns: [t.workspaceId, t.approvalId],
      foreignColumns: [approvalRequests.workspaceId, approvalRequests.id],
      name: "fk_approval_actions_request",
    }).onDelete("cascade"),
    index("ix_approval_actions_ws_apv").on(t.workspaceId, t.approvalId),
  ],
);

// --- Reporting & audit -----------------------------------------------------
export const reportRuns = pgTable(
  "report_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    reportId: text("report_id").notNull(),
    filters: jsonb("filters").$type<Record<string, string>>().notNull().default({}),
    generatedByUserId: text("generated_by_user_id"),
    generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
    rowCount: integer("row_count").notNull().default(0),
  },
  (t) => [index("ix_report_runs_ws").on(t.workspaceId)],
);

/**
 * Append-only audit events. Runtime role may INSERT + SELECT only. UPDATE/DELETE
 * are blocked by a trigger (see migration 0001) and by revoked grants.
 * `seq` gives a monotonic ordering independent of timestamp ties.
 */
export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    seq: bigserial("seq", { mode: "number" }).notNull(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id"),
    actorName: text("actor_name").notNull().default(""),
    actorRole: text("actor_role").notNull().default(""),
    category: text("category").notNull(),
    action: text("action").notNull(),
    targetType: text("target_type").notNull().default(""),
    targetId: text("target_id").notNull().default(""),
    targetName: text("target_name").notNull().default(""),
    entityId: uuid("entity_id"),
    summary: text("summary").notNull().default(""),
    result: auditResultEnum("result").notNull().default("success"),
    context: text("context").notNull().default(""),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("ix_audit_events_ws").on(t.workspaceId),
    index("ix_audit_events_ws_at").on(t.workspaceId, t.at),
    index("ix_audit_events_category").on(t.workspaceId, t.category),
  ],
);

// Re-export `sql` so scripts can build raw fragments consistently.
export { sql };
