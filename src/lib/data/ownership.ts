import type {
  Entity,
  OwnershipRelationship,
  OwnershipRelationshipType,
  WorkspaceDataset,
} from "./types";

/**
 * Ownership intelligence — pure, deterministic derivation.
 *
 * IMPORTANT modelling rules (documented, per the WS2 brief):
 * - Edge percentages are DIRECT and are never summed across unrelated
 *   shareholders to imply a single figure.
 * - Effective (indirect) ownership of the PRINCIPAL in an entity is computed as
 *   the product of direct percentages along the ownership path from the
 *   principal down to the entity (DFS). Only paths originating from the
 *   principal are counted; unrelated shareholders do not affect it.
 * - The path is returned so the UI can show exactly how a figure was derived.
 */

export const PRINCIPAL_PARTY_ID = "party-principal";

export const RELATIONSHIP_LABEL: Record<OwnershipRelationshipType, string> = {
  ordinary_shares: "Ordinary shares",
  preference_shares: "Preference shares",
  beneficial: "Beneficial ownership",
  trust: "Trust",
};

export interface OwnerRef {
  id: string;
  label: string;
  type: "entity" | "individual";
}

export function resolveOwnerRef(
  dataset: WorkspaceDataset,
  rel: OwnershipRelationship,
): OwnerRef {
  if (rel.ownerPartyType === "entity") {
    const e = dataset.entities.find((x) => x.id === rel.ownerPartyId);
    return { id: rel.ownerPartyId, label: e?.name ?? rel.ownerPartyId, type: "entity" };
  }
  const p = dataset.ownerParties.find((x) => x.id === rel.ownerPartyId);
  return { id: rel.ownerPartyId, label: p?.displayName ?? rel.ownerPartyId, type: "individual" };
}

export interface OwnershipPathStep {
  fromLabel: string;
  toLabel: string;
  directPercent: number;
}

export interface EffectiveOwnership {
  /** Effective percentage held by the principal (0 if not owned). */
  percent: number;
  /** Ordered path principal → … → entity. */
  path: OwnershipPathStep[];
  /** True when the principal owns the entity directly (single edge). */
  isDirect: boolean;
  /** True when the entity is reachable from the principal at all. */
  ownedByPrincipal: boolean;
}

/** Build an adjacency list of entity→entity ownership edges. */
function entityAdjacency(dataset: WorkspaceDataset): Map<string, OwnershipRelationship[]> {
  const map = new Map<string, OwnershipRelationship[]>();
  for (const rel of dataset.ownership) {
    if (rel.ownerPartyType !== "entity") continue;
    const list = map.get(rel.ownerPartyId) ?? [];
    list.push(rel);
    map.set(rel.ownerPartyId, list);
  }
  return map;
}

/**
 * DFS from the principal through entity→entity edges, returning the effective
 * stake and path for every reachable entity.
 */
export function computeEffectiveOwnershipMap(
  dataset: WorkspaceDataset,
  principalPartyId = PRINCIPAL_PARTY_ID,
): Map<string, EffectiveOwnership> {
  const entityById = new Map(dataset.entities.map((e) => [e.id, e]));
  const adj = entityAdjacency(dataset);
  const result = new Map<string, EffectiveOwnership>();

  // Root edges: relationships where the owner is the principal individual.
  const rootEdges = dataset.ownership.filter(
    (r) => r.ownerPartyType === "individual" && r.ownerPartyId === principalPartyId,
  );

  const principalName =
    dataset.ownerParties.find((p) => p.id === principalPartyId)?.displayName ??
    "Principal";

  function visit(
    entityId: string,
    percent: number,
    path: OwnershipPathStep[],
  ) {
    const existing = result.get(entityId);
    // Keep the strongest path if multiple exist.
    if (existing && existing.percent >= percent) return;
    result.set(entityId, {
      percent,
      path,
      isDirect: path.length === 1,
      ownedByPrincipal: true,
    });
    const children = adj.get(entityId) ?? [];
    for (const child of children) {
      const toLabel = entityById.get(child.ownedEntityId)?.name ?? child.ownedEntityId;
      visit(
        child.ownedEntityId,
        percent * (child.directPercent / 100),
        [...path, { fromLabel: entityById.get(entityId)?.name ?? entityId, toLabel, directPercent: child.directPercent }],
      );
    }
  }

  for (const root of rootEdges) {
    const toLabel = entityById.get(root.ownedEntityId)?.name ?? root.ownedEntityId;
    visit(root.ownedEntityId, root.directPercent, [
      { fromLabel: principalName, toLabel, directPercent: root.directPercent },
    ]);
  }
  return result;
}

export function getEffectiveOwnership(
  dataset: WorkspaceDataset,
  entityId: string,
): EffectiveOwnership {
  const map = computeEffectiveOwnershipMap(dataset);
  return (
    map.get(entityId) ?? {
      percent: 0,
      path: [],
      isDirect: false,
      ownedByPrincipal: false,
    }
  );
}

/** Direct owners of an entity (every relationship pointing at it). */
export function getDirectOwners(dataset: WorkspaceDataset, entityId: string) {
  return dataset.ownership
    .filter((r) => r.ownedEntityId === entityId)
    .map((r) => ({ relationship: r, owner: resolveOwnerRef(dataset, r) }));
}

/** Entities directly owned by a given entity. */
export function getDirectSubsidiaries(dataset: WorkspaceDataset, ownerEntityId: string) {
  return dataset.ownership
    .filter((r) => r.ownerPartyType === "entity" && r.ownerPartyId === ownerEntityId)
    .map((r) => ({
      relationship: r,
      owned: dataset.entities.find((e) => e.id === r.ownedEntityId),
    }));
}

// ---------------------------------------------------------------------------
// Graph + list builders (shared dataset → two equivalent presentations)
// ---------------------------------------------------------------------------

export interface OwnershipGraphNode {
  id: string;
  kind: "entity" | "party";
  label: string;
  sublabel: string;
  jurisdiction?: string;
  status?: Entity["status"];
  entityType?: Entity["type"];
  role?: string;
  isPrincipal?: boolean;
  position: { x: number; y: number };
}

export interface OwnershipGraphEdge {
  id: string;
  source: string;
  target: string;
  directPercent: number;
  relationshipLabel: string;
  /** Accessible description of the edge (screen readers). */
  ariaLabel: string;
}

/** Deterministic, hand-tuned positions — avoids overlap without a layout dep. */
const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  "party-principal": { x: 410, y: 0 },
  "party-coinvestor": { x: 760, y: 0 },
  "ent-holding": { x: 410, y: 150 },
  "ent-property": { x: 60, y: 330 },
  "ent-industrial": { x: 380, y: 330 },
  "ent-ventures": { x: 700, y: 330 },
  "ent-meridian": { x: 10, y: 520 },
  "ent-senayan": { x: 220, y: 520 },
  "ent-hospitality": { x: 600, y: 520 },
  "ent-northquay": { x: 820, y: 520 },
};

export interface OwnershipGraph {
  nodes: OwnershipGraphNode[];
  edges: OwnershipGraphEdge[];
}

export function buildOwnershipGraph(dataset: WorkspaceDataset): OwnershipGraph {
  const nodes: OwnershipGraphNode[] = [];

  for (const party of dataset.ownerParties) {
    nodes.push({
      id: party.id,
      kind: "party",
      label: party.displayName,
      sublabel: party.role,
      jurisdiction: party.jurisdiction,
      role: party.role,
      isPrincipal: party.id === PRINCIPAL_PARTY_ID,
      position: NODE_POSITIONS[party.id] ?? { x: 0, y: 0 },
    });
  }

  for (const entity of dataset.entities) {
    nodes.push({
      id: entity.id,
      kind: "entity",
      label: entity.name,
      sublabel: entity.type,
      jurisdiction: entity.jurisdiction,
      status: entity.status,
      entityType: entity.type,
      position: NODE_POSITIONS[entity.id] ?? { x: 0, y: 0 },
    });
  }

  const edges: OwnershipGraphEdge[] = dataset.ownership.map((rel) => {
    const owner = resolveOwnerRef(dataset, rel);
    const owned = dataset.entities.find((e) => e.id === rel.ownedEntityId);
    const relationshipLabel = RELATIONSHIP_LABEL[rel.relationshipType];
    return {
      id: rel.id,
      source: rel.ownerPartyId,
      target: rel.ownedEntityId,
      directPercent: rel.directPercent,
      relationshipLabel,
      ariaLabel: `${owner.label} holds ${rel.directPercent}% of ${owned?.name ?? rel.ownedEntityId} (${relationshipLabel}, direct)`,
    };
  });

  return { nodes, edges };
}

export interface OwnershipListRow {
  relationshipId: string;
  ownerLabel: string;
  ownerType: "entity" | "individual";
  ownedLabel: string;
  directPercent: number;
  relationshipLabel: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  verification: OwnershipRelationship["verification"];
}

/** Flat list alternative carrying the same information as the graph. */
export function buildOwnershipList(dataset: WorkspaceDataset): OwnershipListRow[] {
  return dataset.ownership
    .map((rel) => {
      const owner = resolveOwnerRef(dataset, rel);
      const owned = dataset.entities.find((e) => e.id === rel.ownedEntityId);
      return {
        relationshipId: rel.id,
        ownerLabel: owner.label,
        ownerType: owner.type,
        ownedLabel: owned?.name ?? rel.ownedEntityId,
        directPercent: rel.directPercent,
        relationshipLabel: RELATIONSHIP_LABEL[rel.relationshipType],
        effectiveFrom: rel.effectiveFrom,
        effectiveTo: rel.effectiveTo,
        verification: rel.verification,
      } satisfies OwnershipListRow;
    })
    .sort((a, b) => b.directPercent - a.directPercent);
}
