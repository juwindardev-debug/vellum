import "server-only";
import { redirect } from "next/navigation";
import { workspaceDataset } from "./fixtures";
import type {
  ApprovalItem,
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
} from "./types";
import { getDataMode } from "@/lib/config/data-mode";

/**
 * Repository seam — the single boundary between the UI and its data source.
 *
 * Two backends behind one stable interface:
 *   - "fixtures"  → deterministic synthetic dataset (explicit demo / local / tests)
 *   - "database"  → Drizzle + Neon, tenant-scoped by the authenticated workspace
 *
 * Mode is decided by `getDataMode()` (fail-closed in production; see
 * lib/config/data-mode.ts). The DB module is imported LAZILY so that demo/tests
 * never load the DB client. The workspace id in database mode is derived from the
 * verified server session/membership — never from client input.
 */

async function resolveDataset(): Promise<WorkspaceDataset> {
  if (getDataMode() === "fixtures") return workspaceDataset;
  const { getAuthState } = await import("@/lib/auth/server");
  const state = await getAuthState();
  if (state.status === "unauthenticated") redirect("/auth/sign-in");
  if (state.status === "no_workspace") redirect("/onboarding");
  const { loadWorkspaceDataset } = await import("./repository.db");
  return loadWorkspaceDataset(state.context.workspaceId);
}

export async function getWorkspaceDataset(): Promise<WorkspaceDataset> {
  return resolveDataset();
}

export async function getAssets(): Promise<Asset[]> {
  return (await resolveDataset()).assets;
}

export async function getAssetById(id: string): Promise<Asset | undefined> {
  return (await resolveDataset()).assets.find((a) => a.id === id);
}

export async function getEntities(): Promise<Entity[]> {
  return (await resolveDataset()).entities;
}

export async function getEntityById(id: string): Promise<Entity | undefined> {
  return (await resolveDataset()).entities.find((e) => e.id === id);
}

export async function getOwnerParties(): Promise<OwnerParty[]> {
  return (await resolveDataset()).ownerParties;
}

export async function getOwnershipRelationships(): Promise<OwnershipRelationship[]> {
  return (await resolveDataset()).ownership;
}

export async function getEntityHistory(entityId?: string): Promise<EntityHistoryEvent[]> {
  const all = (await resolveDataset()).entityHistory;
  return entityId ? all.filter((e) => e.entityId === entityId) : all;
}

export async function getDocuments(): Promise<DocumentRecord[]> {
  return (await resolveDataset()).documents;
}

export async function getDocumentById(id: string): Promise<DocumentRecord | undefined> {
  return (await resolveDataset()).documents.find((d) => d.id === id);
}

export async function getTasks(): Promise<OperationalTask[]> {
  return (await resolveDataset()).tasks;
}

export async function getOperationalObligations(): Promise<OperationalObligation[]> {
  return (await resolveDataset()).operationalObligations;
}

export async function getApprovalItems(): Promise<ApprovalItem[]> {
  return (await resolveDataset()).approvalItems;
}

export async function getAuditEvents(): Promise<AuditEvent[]> {
  return (await resolveDataset()).auditEvents;
}
