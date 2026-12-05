import "server-only";
import { eq, and } from "drizzle-orm";
import { approvalRequests, approvalActions } from "@/db/schema";
import { withWorkspaceTx, type Database } from "@/db/client";
import { evaluateApprovalDecision, type DecisionAction } from "./approval-policy";
import { appendAudit } from "./audit-service";
import { roleHasPermission, PERMISSIONS } from "@/lib/auth/permissions";
import type { Actor, WorkspaceContext } from "@/lib/auth/authorize";

/**
 * Durable, atomic maker-checker approval decision.
 *
 * One transaction does ALL of:
 *   1. lock the approval row (SELECT ... FOR UPDATE) to serialize decisions;
 *   2. run the pure policy (self-approval, reason, version, permission);
 *   3. update the request (status/decider/version+1);
 *   4. insert an approval_action;
 *   5. append an audit event.
 * Any failure rolls back every write. The DB RLS policy additionally scopes all
 * statements to the workspace context set on the transaction.
 */

export type DecisionResult =
  | { ok: true; status: "approved" | "rejected" | "returned" }
  | { ok: false; code: string; message: string };

export async function decideApproval(input: {
  actor: Actor;
  context: WorkspaceContext;
  approvalId: string;
  action: DecisionAction;
  note: string;
  expectedVersion: number;
}): Promise<DecisionResult> {
  const { actor, context, approvalId, action, note, expectedVersion } = input;

  // Permission gate (role must hold the matching approve/reject/return capability).
  const perm =
    action === "approve"
      ? PERMISSIONS.approvalsApprove
      : action === "reject"
        ? PERMISSIONS.approvalsReject
        : PERMISSIONS.approvalsReturn;
  const hasDecisionPermission = roleHasPermission(actor.roleKey, perm);

  return withWorkspaceTx(context.workspaceId, async (tx) => {
    // 1) Lock the row.
    const rows = await tx
      .select()
      .from(approvalRequests)
      .where(
        and(
          eq(approvalRequests.workspaceId, context.workspaceId),
          eq(approvalRequests.id, approvalId),
        ),
      )
      .for("update");
    const req = rows[0];
    if (!req) {
      return { ok: false as const, code: "not_found", message: "Request not found." };
    }

    // 2) Pure policy.
    const outcome = evaluateApprovalDecision({
      request: {
        approvalId: req.id,
        status: req.status,
        requesterUserId: req.requesterUserId,
        version: req.version,
      },
      actor: { userId: actor.userId, roleKey: actor.roleKey },
      action,
      note,
      expectedVersion,
      hasDecisionPermission,
    });
    if (!outcome.ok) {
      return { ok: false as const, code: outcome.code, message: outcome.message };
    }

    // 3) Update request (version+1 for optimistic concurrency).
    await tx
      .update(approvalRequests)
      .set({
        status: outcome.nextStatus,
        decidedByUserId: actor.userId,
        decidedByName: actor.displayName,
        decidedAt: new Date(),
        decisionNote: note || null,
        version: req.version + 1,
      })
      .where(
        and(
          eq(approvalRequests.workspaceId, context.workspaceId),
          eq(approvalRequests.id, approvalId),
        ),
      );

    // 4) Append approval action.
    await tx.insert(approvalActions).values({
      workspaceId: context.workspaceId,
      approvalId,
      action: outcome.nextStatus === "approved" ? "approved" : outcome.nextStatus === "rejected" ? "rejected" : "returned",
      actorUserId: actor.userId,
      actorName: actor.displayName,
      note: note || "",
    });

    // 5) Append audit event (atomic with the above).
    await appendAudit(tx as unknown as Database, {
      workspaceId: context.workspaceId,
      actorUserId: actor.userId,
      actorName: actor.displayName,
      actorRole: actor.roleKey,
      category: "approval",
      action: `approval.${action}`,
      targetType: "Approval",
      targetId: approvalId,
      targetName: req.title,
      entityId: req.entityId,
      summary: `${actor.displayName} ${outcome.nextStatus} the request "${req.title}".`,
      result: "success",
      context: { fromStatus: "pending", toStatus: outcome.nextStatus },
    });

    return { ok: true as const, status: outcome.nextStatus };
  });
}
