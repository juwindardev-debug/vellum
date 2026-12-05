import "server-only";
import { eq, asc, desc, inArray } from "drizzle-orm";
import { withWorkspaceTx } from "@/db/client";
import {
  legalEntities,
  ownerParties,
  ownershipRelationships,
  entityHistoryEvents,
  assets,
  assetValuations,
  documents,
  documentVersions,
  operationalTasks,
  operationalObligations,
  approvalRequests,
  approvalChanges,
  approvalActions,
  auditEvents,
  workspaceMemberships,
  workspaceRoles,
  workspaces,
  workspaceSettings,
} from "@/db/schema";
import type {
  Asset,
  AuditEvent,
  DocumentRecord,
  Entity,
  EntityHistoryEvent,
  OperationalObligation,
  OperationalTask,
  OwnerParty,
  OwnershipRelationship,
  WorkspaceDataset,
} from "@/lib/data/types";

/**
 * Drizzle-backed repository reads (production path).
 *
 * Every read runs inside `withWorkspaceTx` so the RLS transaction-local workspace
 * context is set; explicit `eq(table.workspaceId, wsId)` filters provide a second
 * layer of tenant scoping even with RLS enabled.
 *
 * Row → DTO mappers preserve the exact shapes the WS1–WS3 UI already consumes.
 * Numeric columns arrive as strings from PG and are coerced here.
 */

function n(v: string | number | null): number {
  return v == null ? 0 : typeof v === "number" ? v : Number(v);
}

export interface WorkspaceCore {
  asOf: string;
  baseCurrency: string;
  workspaceName: string;
  isDemo: boolean;
}

export async function loadWorkspaceCore(workspaceId: string): Promise<WorkspaceCore> {
  return withWorkspaceTx(workspaceId, async (tx) => {
    const [ws] = await tx.select().from(workspaces).where(eq(workspaces.id, workspaceId));
    const [settings] = await tx
      .select()
      .from(workspaceSettings)
      .where(eq(workspaceSettings.workspaceId, workspaceId));
    return {
      asOf: settings?.asOfDate ?? new Date().toISOString().slice(0, 10),
      baseCurrency: ws?.reportingCurrency ?? "IDR",
      workspaceName: ws?.name ?? "Workspace",
      isDemo: ws?.isDemo ?? false,
    };
  });
}

export async function loadEntities(workspaceId: string): Promise<Entity[]> {
  return withWorkspaceTx(workspaceId, async (tx) => {
    const rows = await tx
      .select()
      .from(legalEntities)
      .where(eq(legalEntities.workspaceId, workspaceId));
    const assetRows = await tx.select().from(assets).where(eq(assets.workspaceId, workspaceId));
    const assetCount = new Map<string, number>();
    for (const a of assetRows) assetCount.set(a.entityId, (assetCount.get(a.entityId) ?? 0) + 1);
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      legalName: r.legalName,
      type: r.type as Entity["type"],
      ownershipType: r.ownershipType,
      ownershipPercent: n(r.ownershipPercent),
      parentId: r.parentId,
      jurisdiction: r.jurisdiction,
      registrationRef: r.registrationRef,
      incorporationDate: r.incorporationDate,
      status: r.status,
      primaryContact: r.primaryContact,
      currency: r.currency as Entity["currency"],
      updatedAt: r.updatedAt.toISOString(),
      assetCount: assetCount.get(r.id) ?? 0,
    }));
  });
}

export async function loadOwnerParties(workspaceId: string): Promise<OwnerParty[]> {
  return withWorkspaceTx(workspaceId, async (tx) => {
    const rows = await tx.select().from(ownerParties).where(eq(ownerParties.workspaceId, workspaceId));
    return rows.map((r) => ({
      id: r.id,
      type: "individual" as const,
      displayName: r.displayName,
      role: r.role,
      jurisdiction: r.jurisdiction,
    }));
  });
}

export async function loadOwnership(workspaceId: string): Promise<OwnershipRelationship[]> {
  return withWorkspaceTx(workspaceId, async (tx) => {
    const rows = await tx
      .select()
      .from(ownershipRelationships)
      .where(eq(ownershipRelationships.workspaceId, workspaceId));
    return rows.map((r) => ({
      id: r.id,
      ownerPartyId: r.ownerPartyId,
      ownerPartyType: r.ownerPartyType as "entity" | "individual",
      ownedEntityId: r.ownedEntityId,
      directPercent: n(r.directPercent),
      relationshipType: r.relationshipType,
      effectiveFrom: r.effectiveFrom,
      effectiveTo: r.effectiveTo,
      verification: r.verification,
    }));
  });
}

export async function loadEntityHistory(workspaceId: string): Promise<EntityHistoryEvent[]> {
  return withWorkspaceTx(workspaceId, async (tx) => {
    const rows = await tx
      .select()
      .from(entityHistoryEvents)
      .where(eq(entityHistoryEvents.workspaceId, workspaceId));
    return rows.map((r) => ({
      id: r.id,
      entityId: r.entityId,
      date: r.date,
      actor: r.actor,
      summary: r.summary,
      kind: r.kind as EntityHistoryEvent["kind"],
    }));
  });
}

export async function loadAssets(workspaceId: string): Promise<Asset[]> {
  return withWorkspaceTx(workspaceId, async (tx) => {
    const rows = await tx.select().from(assets).where(eq(assets.workspaceId, workspaceId));
    const vals = await tx.select().from(assetValuations).where(eq(assetValuations.workspaceId, workspaceId));
    const byAsset = new Map<string, typeof vals>();
    for (const v of vals) {
      const list = byAsset.get(v.assetId) ?? [];
      list.push(v);
      byAsset.set(v.assetId, list);
    }
    const docs = await tx.select().from(documents).where(eq(documents.workspaceId, workspaceId));
    return rows.map((r) => {
      const valuations = (byAsset.get(r.id) ?? [])
        .slice()
        .sort((a, b) => (a.date < b.date ? 1 : -1))
        .map((v) => ({ date: v.date, value: n(v.value), source: v.source, status: v.status }));
      const relatedDocs = docs
        .filter((d) => d.assetId === r.id)
        .map((d) => ({
          id: d.id,
          title: d.title,
          type: d.type,
          size: d.sizeLabel,
          updatedAt: d.updatedAt.toISOString().slice(0, 10),
          access: "Internal" as const,
        }));
      return {
        id: r.id,
        name: r.name,
        category: r.category as Asset["category"],
        entityId: r.entityId,
        reportedValue: n(r.reportedValue),
        currency: r.currency as Asset["currency"],
        valuationDate: r.valuationDate,
        valuationSource: r.valuationSource,
        verification: r.verification,
        ownershipPercent: n(r.ownershipPercent),
        location: r.location,
        summary: r.summary,
        valuations,
        documents: relatedDocs,
      };
    });
  });
}

export async function loadDocuments(workspaceId: string): Promise<DocumentRecord[]> {
  return withWorkspaceTx(workspaceId, async (tx) => {
    const rows = await tx.select().from(documents).where(eq(documents.workspaceId, workspaceId));
    const vers = await tx
      .select()
      .from(documentVersions)
      .where(eq(documentVersions.workspaceId, workspaceId));
    const byDoc = new Map<string, typeof vers>();
    for (const v of vers) {
      const list = byDoc.get(v.documentId) ?? [];
      list.push(v);
      byDoc.set(v.documentId, list);
    }
    return rows.map((r) => {
      const versions = (byDoc.get(r.id) ?? [])
        .slice()
        .sort((a, b) => (a.recordedDate < b.recordedDate ? 1 : -1))
        .map((v) => ({
          id: v.id,
          versionLabel: v.versionLabel,
          recordedDate: v.recordedDate,
          recordedBy: v.recordedBy,
          changeSummary: v.changeSummary,
          status: v.status as "current" | "superseded",
        }));
      return {
        id: r.id,
        title: r.title,
        category: r.category as DocumentRecord["category"],
        type: r.type,
        fileName: r.fileName,
        fileExtension: r.fileExtension,
        sizeLabel: r.sizeLabel,
        versionLabel: r.versionLabel,
        entityId: r.entityId ?? "",
        assetId: r.assetId,
        issueDate: r.issueDate,
        expiryDate: r.expiryDate,
        recordedDate: r.recordedDate,
        updatedAt: r.updatedAt.toISOString(),
        status: r.status,
        classification: r.classification as DocumentRecord["classification"],
        accessScopeLabel: r.accessScopeLabel,
        owner: r.owner,
        sourceLabel: r.sourceLabel,
        hasSyntheticPreview: r.hasSyntheticPreview,
        previewKind: r.previewKind as DocumentRecord["previewKind"],
        versions,
      };
    });
  });
}

export async function loadTasks(workspaceId: string): Promise<OperationalTask[]> {
  return withWorkspaceTx(workspaceId, async (tx) => {
    const rows = await tx
      .select()
      .from(operationalTasks)
      .where(eq(operationalTasks.workspaceId, workspaceId));
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      status: r.status,
      priority: r.priority,
      category: r.category,
      assignee: r.assignee,
      entityId: r.entityId,
      assetId: r.assetId,
      documentId: r.documentId,
      dueDate: r.dueDate,
      updatedAt: r.updatedAt.toISOString(),
      activity: (r.activity as OperationalTask["activity"]) ?? [],
    }));
  });
}

export async function loadObligations(workspaceId: string): Promise<OperationalObligation[]> {
  return withWorkspaceTx(workspaceId, async (tx) => {
    const rows = await tx
      .select()
      .from(operationalObligations)
      .where(eq(operationalObligations.workspaceId, workspaceId));
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      entityId: r.entityId,
      assetId: r.assetId,
      documentId: r.documentId,
      owner: r.owner,
      dueDate: r.dueDate,
      reminderLeadDays: r.reminderLeadDays,
      status: r.status,
      priority: r.priority,
      sourceRef: r.sourceRef,
      updatedAt: r.updatedAt.toISOString(),
    }));
  });
}

export async function loadApprovals(workspaceId: string): Promise<import("@/lib/data/types").ApprovalItem[]> {
  return withWorkspaceTx(workspaceId, async (tx) => {
    const rows = await tx
      .select()
      .from(approvalRequests)
      .where(eq(approvalRequests.workspaceId, workspaceId));
    if (rows.length === 0) return [];
    const ids = rows.map((r) => r.id);
    const changes = await tx
      .select()
      .from(approvalChanges)
      .where(inArray(approvalChanges.approvalId, ids));
    const actions = await tx
      .select()
      .from(approvalActions)
      .where(inArray(approvalActions.approvalId, ids));
    return rows.map((r) => {
      const ch = changes
        .filter((c) => c.approvalId === r.id)
        .map((c) => ({ field: c.field, before: c.before, proposed: c.proposed }));
      const history = actions
        .filter((a) => a.approvalId === r.id)
        .sort((a, b) => (a.at < b.at ? -1 : 1))
        .map((a) => ({
          id: a.id,
          date: a.at.toISOString(),
          actor: a.actorName,
          decision: a.action as "submitted" | "approved" | "rejected" | "returned" | "commented",
          note: a.note,
        }));
      return {
        id: r.id,
        title: r.title,
        changeType: r.changeType as import("@/lib/data/types").ApprovalChangeType,
        status: r.status,
        priority: r.priority,
        requester: r.requesterName,
        submittedAt: r.submittedAt.toISOString(),
        decisionDeadline: r.decisionDeadline,
        entityId: r.entityId,
        assetId: r.assetId,
        documentId: r.documentId,
        reason: r.reason,
        changes: ch,
        supportingRefs: [],
        reviewerGuidance: r.reviewerGuidance,
        history,
      };
    });
  });
}

export async function loadAudit(workspaceId: string): Promise<AuditEvent[]> {
  return withWorkspaceTx(workspaceId, async (tx) => {
    const rows = await tx
      .select()
      .from(auditEvents)
      .where(eq(auditEvents.workspaceId, workspaceId))
      .orderBy(desc(auditEvents.at));
    return rows.map((r) => ({
      id: r.id,
      timestamp: r.at.toISOString(),
      actor: r.actorName,
      actorRole: r.actorRole,
      category: r.category as AuditEvent["category"],
      action: r.action,
      targetType: r.targetType,
      targetId: r.targetId,
      targetName: r.targetName,
      entityId: r.entityId,
      summary: r.summary,
      result: r.result,
      context: r.context,
    }));
  });
}

/** Assemble the full tenant-scoped dataset the UI consumes. */
export async function loadWorkspaceDataset(workspaceId: string): Promise<WorkspaceDataset> {
  const core = await loadWorkspaceCore(workspaceId);
  const [entities, owners, ownership, history, assetsData, documentsData, tasks, obligations, approvals, audit, memberRows, roleRows] =
    await Promise.all([
      loadEntities(workspaceId),
      loadOwnerParties(workspaceId),
      loadOwnership(workspaceId),
      loadEntityHistory(workspaceId),
      loadAssets(workspaceId),
      loadDocuments(workspaceId),
      loadTasks(workspaceId),
      loadObligations(workspaceId),
      loadApprovals(workspaceId),
      loadAudit(workspaceId),
      loadMembers(workspaceId),
      loadRoles(workspaceId),
    ]);

  const { buildPermissionMatrixFromPolicy } = await import("@/lib/auth/role-matrix");
  const matrixByRoleKey = buildPermissionMatrixFromPolicy();

  const roles = roleRows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    key: r.key,
  }));

  const members = memberRows.map((m) => ({
    id: m.id,
    name: m.displayName,
    role: m.roleName ?? "—",
    email: m.email,
    status: m.status,
    lastActive: (m.lastActiveAt ?? new Date()).toISOString(),
    mfa: m.mfa,
    isSample: false,
  }));

  const permissionMatrix = roleRows.flatMap((r) => {
    const row = matrixByRoleKey[r.key];
    if (!row) return [];
    return Object.entries(row).map(([module, level]) => ({
      roleId: r.id,
      module: module as WorkspaceDataset["permissionMatrix"][number]["module"],
      level,
    }));
  });

  return {
    asOf: core.asOf,
    baseCurrency: core.baseCurrency as WorkspaceDataset["baseCurrency"],
    workspaceName: core.workspaceName,
    reportedLiabilities: 0,
    freshness: { lastUpdated: new Date().toISOString(), overall: "fresh", staleRecords: 0, needsReviewRecords: 0 },
    entities,
    assets: assetsData,
    approvals: [],
    obligations: [],
    activity: [],
    reportSeries: [],
    ownerParties: owners,
    ownership,
    entityHistory: history,
    documents: documentsData,
    tasks,
    operationalObligations: obligations,
    approvalItems: approvals,
    auditEvents: audit,
    reportDefinitions: [],
    members: members as unknown as WorkspaceDataset["members"],
    roles: roles as unknown as WorkspaceDataset["roles"],
    permissionMatrix,
    workspaceProfile: {
      name: core.workspaceName,
      legalName: core.workspaceName,
      descriptor: "Private Office Workspace",
      workspaceId,
      region: "—",
      plan: "—",
      createdAt: core.asOf,
      reportingCurrency: core.baseCurrency,
      dataResidency: "—",
    },
    integrations: [],
    securityChecklist: [],
  };
}

export async function loadRoles(workspaceId: string) {
  return withWorkspaceTx(workspaceId, async (tx) => {
    return tx
      .select({
        id: workspaceRoles.id,
        key: workspaceRoles.key,
        name: workspaceRoles.name,
        description: workspaceRoles.description,
      })
      .from(workspaceRoles)
      .where(eq(workspaceRoles.workspaceId, workspaceId))
      .orderBy(asc(workspaceRoles.name));
  });
}

export async function loadMembers(workspaceId: string) {
  return withWorkspaceTx(workspaceId, async (tx) => {
    const rows = await tx
      .select({
        id: workspaceMemberships.id,
        displayName: workspaceMemberships.displayName,
        email: workspaceMemberships.email,
        status: workspaceMemberships.status,
        mfa: workspaceMemberships.mfa,
        lastActiveAt: workspaceMemberships.lastActiveAt,
        roleKey: workspaceRoles.key,
        roleName: workspaceRoles.name,
      })
      .from(workspaceMemberships)
      .leftJoin(workspaceRoles, eq(workspaceMemberships.roleId, workspaceRoles.id))
      .where(eq(workspaceMemberships.workspaceId, workspaceId))
      .orderBy(asc(workspaceMemberships.displayName));
    return rows;
  });
}
