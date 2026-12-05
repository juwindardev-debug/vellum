import "server-only";
import { auditEvents } from "@/db/schema";
import type { Database } from "@/db/client";
import { sanitizeAuditMeta } from "./audit-safety";

/**
 * Append-only audit writer. Runs INSIDE the caller's workspace transaction so the
 * audit row commits atomically with the business change it describes.
 *
 * The DB enforces append-only at runtime (trigger rejects UPDATE/DELETE; runtime
 * role lacks UPDATE/DELETE/TRUNCATE grants). We never include secrets in context.
 */
export interface AppendAuditInput {
  workspaceId: string;
  actorUserId: string | null;
  actorName: string;
  actorRole: string;
  category: string;
  action: string;
  targetType: string;
  targetId: string;
  targetName: string;
  entityId?: string | null;
  summary: string;
  result?: "success" | "pending" | "denied" | "failed";
  /** Safe scalar metadata; secret-looking keys are stripped. */
  context?: Record<string, unknown>;
}

export async function appendAudit(tx: Database, input: AppendAuditInput): Promise<void> {
  const safe = sanitizeAuditMeta(input.context);
  const contextStr = Object.entries(safe)
    .map(([k, v]) => `${k}=${String(v)}`)
    .join("; ")
    .slice(0, 1000);
  await tx.insert(auditEvents).values({
    workspaceId: input.workspaceId,
    actorUserId: input.actorUserId,
    actorName: input.actorName,
    actorRole: input.actorRole,
    category: input.category,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    targetName: input.targetName,
    entityId: input.entityId ?? null,
    summary: input.summary,
    result: input.result ?? "success",
    context: contextStr,
  });
}
