/**
 * Multi-path effective ownership (WS4 correction of the WS2 "single strongest
 * path" approximation).
 *
 * MODEL & ASSUMPTIONS
 * - Ownership edges are DIRECT percentages with effective-from/effective-to
 *   dates and a verification status. Only edges active at `asOf` are used.
 * - Each direct percentage must be within [0, 100].
 * - For a given owned entity, the sum of KNOWN direct stakes must not exceed
 *   100% (tolerance applied). If tracked owners sum to < 100%, the unattributed
 *   remainder is preserved — we never invent owners or normalize to 100%.
 * - Effective interest of an ultimate owner in a target entity = SUM over every
 *   DISTINCT simple ownership path (owner → … → target) of the product of the
 *   edge percentages along that path. Paths are simple (no repeated node), which
 *   also guarantees termination and excludes cycles.
 * - If the aggregate would exceed 100% (invalid source data), we do NOT clamp or
 *   pick a max path; we flag `requiresReview` and report the computed value.
 * - Cycles in the active graph are detected and rejected before any calculation
 *   is trusted.
 *
 * This module is pure and unit-tested; the DB/service layer calls it after
 * loading edges for a workspace.
 */

export interface OwnershipEdge {
  id: string;
  ownerPartyId: string;
  ownerPartyType: "entity" | "individual";
  ownedEntityId: string;
  directPercent: number;
  effectiveFrom: string; // ISO YYYY-MM-DD
  effectiveTo: string | null; // ISO YYYY-MM-DD or null
}

export interface PathStep {
  fromId: string;
  toId: string;
  directPercent: number;
}

export interface OwnershipPath {
  /** Ordered steps from the root owner to the target entity. */
  steps: PathStep[];
  /** Product of the edge percentages along the path (0–100). */
  contribution: number;
}

export interface EffectiveOwnershipResult {
  /** Sum of all path contributions for the target (0–100). */
  percent: number;
  paths: OwnershipPath[];
  /** Highest-contribution path (for compact UI display). */
  primaryPath: OwnershipPath | null;
  isDirect: boolean;
  ownedByOwner: boolean;
  requiresReview: boolean;
  reviewReasons: string[];
}

export const PERCENT_TOLERANCE = 0.01; // percentage-point tolerance
const MAX_PATHS = 20000; // combinatorial guard

function isActive(edge: OwnershipEdge, asOf: string): boolean {
  if (edge.effectiveFrom > asOf) return false;
  if (edge.effectiveTo != null && edge.effectiveTo < asOf) return false;
  return true;
}

export interface ValidationIssue {
  type: "out_of_range" | "over_100" | "cycle";
  message: string;
  /** Entities/edges involved. */
  refs: string[];
}

/**
 * Validate the active ownership graph: percentage ranges, per-entity direct sum
 * <= 100% (tolerance), and acyclicity.
 */
export function validateOwnershipGraph(
  edges: OwnershipEdge[],
  asOf: string,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const active = edges.filter((e) => isActive(e, asOf));

  // Range check.
  for (const e of active) {
    if (!Number.isFinite(e.directPercent) || e.directPercent < 0 || e.directPercent > 100) {
      issues.push({
        type: "out_of_range",
        message: `Direct percentage ${e.directPercent} for edge ${e.id} is outside [0,100].`,
        refs: [e.id],
      });
    }
  }

  // Per-entity direct sum check (only entity-owned edges contribute to a known
  // ownership total for a target entity).
  const sumByOwned = new Map<string, number>();
  for (const e of active) {
    sumByOwned.set(e.ownedEntityId, (sumByOwned.get(e.ownedEntityId) ?? 0) + e.directPercent);
  }
  for (const [owned, total] of sumByOwned) {
    if (total > 100 + PERCENT_TOLERANCE) {
      issues.push({
        type: "over_100",
        message: `Known direct stakes for ${owned} sum to ${total.toFixed(2)}% (>100%).`,
        refs: [owned],
      });
    }
  }

  // Cycle detection over the entity→entity subgraph.
  const adj = new Map<string, string[]>();
  for (const e of active) {
    if (e.ownerPartyType !== "entity") continue;
    const list = adj.get(e.ownerPartyId) ?? [];
    list.push(e.ownedEntityId);
    adj.set(e.ownerPartyId, list);
  }
  const WHITE = 0,
    GRAY = 1,
    BLACK = 2;
  const color = new Map<string, number>();
  const stack: string[] = [];
  const state: { cycle: string[] | null } = { cycle: null };

  function dfs(node: string): void {
    color.set(node, GRAY);
    stack.push(node);
    for (const next of adj.get(node) ?? []) {
      const c = color.get(next) ?? WHITE;
      if (c === GRAY) {
        const idx = stack.indexOf(next);
        state.cycle = stack.slice(idx).concat(next);
        return;
      }
      if (c === WHITE) {
        dfs(next);
        if (state.cycle) return;
      }
    }
    color.set(node, BLACK);
    stack.pop();
  }

  for (const node of adj.keys()) {
    if ((color.get(node) ?? WHITE) === WHITE) {
      dfs(node);
      if (state.cycle) break;
    }
  }
  if (state.cycle) {
    issues.push({
      type: "cycle",
      message: `Ownership cycle detected: ${state.cycle.join(" → ")}.`,
      refs: state.cycle,
    });
  }

  return issues;
}

/**
 * Compute the effective ownership of `rootOwnerId` in `targetEntityId` across all
 * distinct simple paths, using edges active at `asOf`.
 */
export function computeEffectiveOwnership(
  edges: OwnershipEdge[],
  asOf: string,
  rootOwnerId: string,
  targetEntityId: string,
): EffectiveOwnershipResult {
  const active = edges.filter((e) => isActive(e, asOf));
  const reviewReasons: string[] = [];

  const graphIssues = validateOwnershipGraph(edges, asOf);
  const cycle = graphIssues.find((i) => i.type === "cycle");
  if (cycle) {
    return {
      percent: 0,
      paths: [],
      primaryPath: null,
      isDirect: false,
      ownedByOwner: false,
      requiresReview: true,
      reviewReasons: [cycle.message],
    };
  }

  // Adjacency: ownerId → edges it originates.
  const out = new Map<string, OwnershipEdge[]>();
  for (const e of active) {
    const list = out.get(e.ownerPartyId) ?? [];
    list.push(e);
    out.set(e.ownerPartyId, list);
  }

  const paths: OwnershipPath[] = [];
  let guard = 0;

  function walk(node: string, steps: PathStep[], visited: Set<string>): void {
    if (guard++ > MAX_PATHS) {
      reviewReasons.push("Path enumeration exceeded safety limit; result may be incomplete.");
      return;
    }
    for (const edge of out.get(node) ?? []) {
      if (visited.has(edge.ownedEntityId)) continue; // avoid cycles in path
      const step: PathStep = {
        fromId: node,
        toId: edge.ownedEntityId,
        directPercent: edge.directPercent,
      };
      const nextSteps = [...steps, step];
      if (edge.ownedEntityId === targetEntityId) {
        const contribution = nextSteps.reduce((acc, s) => acc * (s.directPercent / 100), 100);
        paths.push({ steps: nextSteps, contribution });
      } else {
        const nextVisited = new Set(visited);
        nextVisited.add(edge.ownedEntityId);
        walk(edge.ownedEntityId, nextSteps, nextVisited);
      }
    }
  }

  walk(rootOwnerId, [], new Set([rootOwnerId]));

  // De-duplicate identical paths (same ordered edge set) defensively.
  const seen = new Set<string>();
  const uniquePaths = paths.filter((p) => {
    const key = p.steps.map((s) => `${s.fromId}>${s.toId}`).join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const total = uniquePaths.reduce((acc, p) => acc + p.contribution, 0);
  const primaryPath =
    uniquePaths.length === 0
      ? null
      : [...uniquePaths].sort((a, b) => b.contribution - a.contribution)[0];

  let requiresReview = reviewReasons.length > 0;
  if (total > 100 + PERCENT_TOLERANCE) {
    requiresReview = true;
    reviewReasons.push(`Aggregate effective ownership ${total.toFixed(2)}% exceeds 100%.`);
  }

  return {
    percent: Math.round(total * 10000) / 10000,
    paths: uniquePaths,
    primaryPath,
    isDirect: uniquePaths.some((p) => p.steps.length === 1),
    ownedByOwner: uniquePaths.length > 0,
    requiresReview,
    reviewReasons,
  };
}
