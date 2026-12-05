import { describe, it, expect } from "vitest";
import {
  computeEffectiveOwnership,
  validateOwnershipGraph,
  type OwnershipEdge,
} from "./effective";

const ASOF = "2026-12-04";

function edge(
  id: string,
  ownerPartyId: string,
  ownedEntityId: string,
  directPercent: number,
  opts: Partial<OwnershipEdge> = {},
): OwnershipEdge {
  return {
    id,
    ownerPartyId,
    ownerPartyType: opts.ownerPartyType ?? "entity",
    ownedEntityId,
    directPercent,
    effectiveFrom: opts.effectiveFrom ?? "2020-01-01",
    effectiveTo: opts.effectiveTo ?? null,
  };
}

describe("multi-path effective ownership", () => {
  it("single direct path", () => {
    const edges = [edge("e1", "P", "A", 100)];
    const r = computeEffectiveOwnership(edges, ASOF, "P", "A");
    expect(r.percent).toBeCloseTo(100, 6);
    expect(r.paths).toHaveLength(1);
    expect(r.isDirect).toBe(true);
    expect(r.ownedByOwner).toBe(true);
  });

  it("single multi-level path multiplies percentages", () => {
    // P→A 100%, A→B 50% => 50%
    const edges = [edge("e1", "P", "A", 100), edge("e2", "A", "B", 50)];
    const r = computeEffectiveOwnership(edges, ASOF, "P", "B");
    expect(r.percent).toBeCloseTo(50, 6);
    expect(r.paths).toHaveLength(1);
    expect(r.paths[0].steps).toHaveLength(2);
  });

  it("two independent paths to the same target are summed", () => {
    // P→A 100%; A→C 60%; P→B 100%; B→C 40% => 60 + 40 = 100
    const edges = [
      edge("e1", "P", "A", 100),
      edge("e2", "A", "C", 60),
      edge("e3", "P", "B", 100),
      edge("e4", "B", "C", 40),
    ];
    const r = computeEffectiveOwnership(edges, ASOF, "P", "C");
    expect(r.percent).toBeCloseTo(100, 6);
    expect(r.paths).toHaveLength(2);
    expect(r.isDirect).toBe(false);
  });

  it("multi-level branching aggregates distinct path products", () => {
    // P→A 100%, A→B 50%, A→C 100%, B→D 50%, C→D 50%
    // paths to D: P-A-B-D = .5*.5 = .25 ; P-A-C-D = 1*1*.5 = .5  => 75
    const edges = [
      edge("e1", "P", "A", 100),
      edge("e2", "A", "B", 50),
      edge("e3", "A", "C", 100),
      edge("e4", "B", "D", 50),
      edge("e5", "C", "D", 50),
    ];
    const r = computeEffectiveOwnership(edges, ASOF, "P", "D");
    expect(r.percent).toBeCloseTo(75, 6);
    expect(r.paths).toHaveLength(2);
    expect(r.primaryPath?.contribution).toBeCloseTo(50, 6);
  });

  it("preserves unattributed remainder (never normalizes to 100%)", () => {
    // P→A 70%, another owner Q→A 20% (30% unattributed). Effective of P = 30%.
    const edges = [
      edge("e1", "P", "A", 30),
      edge("e2", "Q", "A", 20, { ownerPartyType: "individual" }),
    ];
    const r = computeEffectiveOwnership(edges, ASOF, "P", "A");
    expect(r.percent).toBeCloseTo(30, 6);
  });

  it("rejects direct totals > 100% (flags over-100)", () => {
    const edges = [edge("e1", "P", "A", 80), edge("e2", "Q", "A", 40)];
    const issues = validateOwnershipGraph(edges, ASOF);
    expect(issues.some((i) => i.type === "over_100")).toBe(true);
  });

  it("rejects out-of-range percentages", () => {
    const edges = [edge("e1", "P", "A", 140)];
    const issues = validateOwnershipGraph(edges, ASOF);
    expect(issues.some((i) => i.type === "out_of_range")).toBe(true);
  });

  it("deduplicates identical duplicate edges (no double counting)", () => {
    // Same P→A 100% twice => still 100, not 200.
    const edges = [edge("e1", "P", "A", 100), edge("e1", "P", "A", 100)];
    const r = computeEffectiveOwnership(edges, ASOF, "P", "A");
    expect(r.percent).toBeCloseTo(100, 6);
  });

  it("detects and rejects cycles", () => {
    // A→B 50%, B→C 50%, C→A 50% (cycle)
    const edges = [
      edge("e1", "A", "B", 50),
      edge("e2", "B", "C", 50),
      edge("e3", "C", "A", 50),
    ];
    const issues = validateOwnershipGraph(edges, ASOF);
    expect(issues.some((i) => i.type === "cycle")).toBe(true);
    const r = computeEffectiveOwnership(edges, ASOF, "A", "B");
    expect(r.requiresReview).toBe(true);
    expect(r.percent).toBe(0);
  });

  it("respects effective dates (historical asOf)", () => {
    // Edge A→B active 2020-01-01..2021-01-01; query after => excluded.
    const edges = [edge("e1", "P", "A", 100), edge("e2", "A", "B", 50, { effectiveTo: "2021-01-01" })];
    const now = computeEffectiveOwnership(edges, ASOF, "P", "B");
    expect(now.percent).toBe(0);
    const past = computeEffectiveOwnership(edges, "2020-06-01", "P", "B");
    expect(past.percent).toBeCloseTo(50, 6);
  });

  it("excludes future edges", () => {
    const edges = [edge("e1", "P", "A", 100), edge("e2", "A", "B", 50, { effectiveFrom: "2027-01-01" })];
    const r = computeEffectiveOwnership(edges, ASOF, "P", "B");
    expect(r.percent).toBe(0);
  });

  it("precision/rounding is stable across repeated runs", () => {
    // Three paths of 1/3-ish contributions.
    const edges = [
      edge("e1", "P", "A", 100),
      edge("e2", "A", "T", 33.3333),
      edge("e3", "P", "B", 100),
      edge("e4", "B", "T", 33.3333),
      edge("e5", "P", "C", 100),
      edge("e6", "C", "T", 33.3334),
    ];
    const a = computeEffectiveOwnership(edges, ASOF, "P", "T");
    const b = computeEffectiveOwnership(edges, ASOF, "P", "T");
    expect(a.percent).toBe(b.percent);
    expect(a.percent).toBeCloseTo(100, 2);
  });
});
