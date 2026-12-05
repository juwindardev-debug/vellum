/**
 * Maker-checker approval decision policy — PURE and unit-tested.
 *
 * The DB service (approval-service.ts) calls this INSIDE a transaction with a
 * row lock; but all the security rules live here so they are testable without a
 * database. Rules:
 *  - only a pending request can be decided;
 *  - the requester may never decide their own request (no self-approval);
 *  - reject / return require a non-empty reason;
 *  - the optimistic version must match what the client saw (double-submit guard);
 *  - decision deadlines are advisory and do not block a valid decision.
 */

export type DecisionAction = "approve" | "reject" | "return";

export interface DecisionRequest {
  approvalId: string;
  /** Current status read from the DB (inside the txn, under lock). */
  status: "pending" | "approved" | "rejected" | "returned";
  requesterUserId: string;
  /** Current row version (optimistic concurrency). */
  version: number;
}

export interface DecisionActor {
  userId: string;
  roleKey: string;
}

export interface EvaluateDecisionInput {
  request: DecisionRequest;
  actor: DecisionActor;
  action: DecisionAction;
  note: string;
  /** Version the client believes it is acting on (from the loaded request). */
  expectedVersion: number;
  /** Whether the actor holds the approve/reject/return permission. */
  hasDecisionPermission: boolean;
}

export type DecisionOutcome =
  | { ok: true; nextStatus: "approved" | "rejected" | "returned" }
  | {
      ok: false;
      code:
        | "not_pending"
        | "self_approval"
        | "reason_required"
        | "version_conflict"
        | "no_permission";
      message: string;
    };

const NEXT_STATUS: Record<DecisionAction, "approved" | "rejected" | "returned"> = {
  approve: "approved",
  reject: "rejected",
  return: "returned",
};

export function evaluateApprovalDecision(
  input: EvaluateDecisionInput,
): DecisionOutcome {
  const { request, actor, action, note, expectedVersion, hasDecisionPermission } = input;

  if (!hasDecisionPermission) {
    return { ok: false, code: "no_permission", message: "Actor lacks decision permission." };
  }
  if (request.status !== "pending") {
    return {
      ok: false,
      code: "not_pending",
      message: `Request is already ${request.status}; only pending requests can be decided.`,
    };
  }
  // Maker-checker: the requester can never decide their own request.
  if (request.requesterUserId === actor.userId) {
    return {
      ok: false,
      code: "self_approval",
      message: "A requester cannot decide their own request (maker-checker).",
    };
  }
  // Optimistic concurrency / double-submit guard.
  if (request.version !== expectedVersion) {
    return {
      ok: false,
      code: "version_conflict",
      message: "This request was already decided or changed; reload and retry.",
    };
  }
  // Reason is mandatory for rejection and return.
  if ((action === "reject" || action === "return") && note.trim().length === 0) {
    return {
      ok: false,
      code: "reason_required",
      message: "A reason is required to reject or request changes.",
    };
  }

  return { ok: true, nextStatus: NEXT_STATUS[action] };
}
