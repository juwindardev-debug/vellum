import type { Asset, DocumentRecord, Entity, WorkspaceDataset } from "./types";
import { computeEffectiveOwnershipMap, getDirectOwners } from "./ownership";

/**
 * Entity directory derivations. Pure and deterministic. All values are computed
 * from the same typed dataset used by the detail panel and the ownership graph.
 */

export interface EntityRow {
  id: string;
  name: string;
  legalName: string;
  type: Entity["type"];
  jurisdiction: string;
  status: Entity["status"];
  updatedAt: string;
  directParentName: string | null;
  ownershipContext: string;
  effectivePercent: number;
  registrationRef: string;
}

export function buildEntityRows(dataset: WorkspaceDataset): EntityRow[] {
  const effective = computeEffectiveOwnershipMap(dataset);
  return dataset.entities.map((entity) => {
    const directOwners = getDirectOwners(dataset, entity.id);
    const primary = directOwners[0];
    const directParentName =
      entity.parentId
        ? dataset.entities.find((e) => e.id === entity.parentId)?.name ?? null
        : null;
    const ownershipContext = primary
      ? `${primary.relationship.directPercent}% direct · ${primary.owner.type === "individual" ? "principal" : "parent"}`
      : "No direct owner recorded";
    return {
      id: entity.id,
      name: entity.name,
      legalName: entity.legalName,
      type: entity.type,
      jurisdiction: entity.jurisdiction,
      status: entity.status,
      updatedAt: entity.updatedAt,
      directParentName,
      ownershipContext,
      effectivePercent: Math.round((effective.get(entity.id)?.percent ?? 0) * 10) / 10,
      registrationRef: entity.registrationRef,
    } satisfies EntityRow;
  });
}

export function getEntityTypeOptions(dataset: WorkspaceDataset): Entity["type"][] {
  return Array.from(new Set(dataset.entities.map((e) => e.type))).sort();
}

export function getJurisdictionOptions(dataset: WorkspaceDataset): string[] {
  return Array.from(new Set(dataset.entities.map((e) => e.jurisdiction))).sort();
}

/** Assets held by an entity (Workstream 1 fixtures). */
export function getAssetsForEntity(
  dataset: WorkspaceDataset,
  entityId: string,
): Asset[] {
  return dataset.assets.filter((a) => a.entityId === entityId);
}

/** Documents linked to an entity (Workstream 2 fixtures). */
export function getDocumentsForEntity(
  dataset: WorkspaceDataset,
  entityId: string,
): DocumentRecord[] {
  return dataset.documents.filter((d) => d.entityId === entityId);
}
