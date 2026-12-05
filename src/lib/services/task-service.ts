import "server-only";
import { eq, and } from "drizzle-orm";
import { operationalTasks } from "@/db/schema";
import { withWorkspaceTx, type Database } from "@/db/client";
import { evaluateTaskTransition, type TaskStatus } from "./task-policy";
import { appendAudit } from "./audit-service";
import type { Actor, WorkspaceContext } from "@/lib/auth/authorize";

/**
 * Persistent task status change — transactional, permission-checked, audited.
 * The status transition rules live in the pure task-policy module.
 */
export type TaskUpdateResult =
  | { ok: true; status: TaskStatus }
  | { ok: false; code: string; message: string };

export async function updateTaskStatus(input: {
  actor: Actor;
  context: WorkspaceContext;
  taskId: string;
  status: TaskStatus;
}): Promise<TaskUpdateResult> {
  const { actor, context, taskId, status } = input;
  return withWorkspaceTx(context.workspaceId, async (tx) => {
    const rows = await tx
      .select()
      .from(operationalTasks)
      .where(
        and(
          eq(operationalTasks.workspaceId, context.workspaceId),
          eq(operationalTasks.id, taskId),
        ),
      )
      .for("update");
    const task = rows[0];
    if (!task) return { ok: false as const, code: "not_found", message: "Task not found." };

    const transition = evaluateTaskTransition(task.status, status);
    if (!transition.ok) return { ok: false as const, code: "invalid_transition", message: transition.message };

    await tx
      .update(operationalTasks)
      .set({ status, updatedAt: new Date(), updatedBy: actor.userId })
      .where(
        and(
          eq(operationalTasks.workspaceId, context.workspaceId),
          eq(operationalTasks.id, taskId),
        ),
      );

    await appendAudit(tx as unknown as Database, {
      workspaceId: context.workspaceId,
      actorUserId: actor.userId,
      actorName: actor.displayName,
      actorRole: actor.roleKey,
      category: "task",
      action: "task.status_change",
      targetType: "Task",
      targetId: taskId,
      targetName: task.title,
      entityId: task.entityId,
      summary: `${actor.displayName} changed task status to ${status}.`,
      result: "success",
      context: { fromStatus: task.status, toStatus: status },
    });

    return { ok: true as const, status };
  });
}
