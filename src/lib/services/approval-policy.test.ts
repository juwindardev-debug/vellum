import { describe, it, expect } from "vitest";
import { evaluateApprovalDecision, type EvaluateDecisionInput } from "./approval-policy";

function base(overrides: Partial<EvaluateDecisionInput> = {}): EvaluateDecisionInput {
  return {
    request: { approvalId: "a1", status: "pending", requesterUserId: "u-requester", version: 3 },
    actor: { userId: "u-reviewer", roleKey: "finance" },
    action: "approve",
    note: "",
    expectedVersion: 3,
    hasDecisionPermission: true,
    ...overrides,
  };
}

describe("maker-checker approval policy", () => {
  it("authorized independent reviewer can approve", () => {
    const r = evaluateApprovalDecision(base());
    expect(r).toEqual({ ok: true, nextStatus: "approved" });
  });

  it("requester cannot decide their own request (self-approval denied)", () => {
    const r = evaluateApprovalDecision(base({ actor: { userId: "u-requester", roleKey: "principal" } }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("self_approval");
  });

  it("denies when actor lacks decision permission", () => {
    const r = evaluateApprovalDecision(base({ hasDecisionPermission: false }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("no_permission");
  });

  it("reject and return require a reason", () => {
    for (const action of ["reject", "return"] as const) {
      const r = evaluateApprovalDecision(base({ action, note: "   " }));
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.code).toBe("reason_required");
    }
  });

  it("reject with a reason succeeds", () => {
    const r = evaluateApprovalDecision(base({ action: "reject", note: "Missing appraisal." }));
    expect(r).toEqual({ ok: true, nextStatus: "rejected" });
  });

  it("only pending requests can be decided", () => {
    const r = evaluateApprovalDecision(
      base({ request: { approvalId: "a1", status: "approved", requesterUserId: "x", version: 3 } }),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("not_pending");
  });

  it("stale version is rejected (double-submit guard)", () => {
    const r = evaluateApprovalDecision(base({ expectedVersion: 2 }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("version_conflict");
  });
});
