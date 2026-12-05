import { z } from "zod";

/**
 * Zod validation schemas for WS4 request/mutation boundaries. Server actions and
 * route handlers validate inputs with these before any DB access.
 */

export const uuidSchema = z.string().uuid();

export const approvalDecisionSchema = z.object({
  approvalId: uuidSchema,
  action: z.enum(["approve", "reject", "return"]),
  note: z.string().max(2000).default(""),
  expectedVersion: z.number().int().nonnegative(),
});

export const taskStatusSchema = z.object({
  taskId: uuidSchema,
  status: z.enum(["not_started", "in_progress", "blocked", "completed", "cancelled"]),
});

export const createWorkspaceSchema = z.object({
  name: z.string().min(1).max(120),
  seedSampleData: z.boolean().default(false),
});

export const inviteSchema = z.object({
  email: z.string().email(),
  roleKey: z.enum(["principal", "admin", "finance", "asset", "ops", "advisor", "auditor"]),
});

export const documentUploadInitSchema = z.object({
  documentId: uuidSchema.optional(),
  title: z.string().min(1).max(200),
  fileName: z.string().min(1).max(255),
  declaredMime: z.string().min(1).max(120),
  size: z.number().int().positive(),
  classification: z.enum(["Internal", "Confidential", "Restricted"]).default("Internal"),
});

export type ApprovalDecisionInput = z.infer<typeof approvalDecisionSchema>;
export type TaskStatusInput = z.infer<typeof taskStatusSchema>;
export type DocumentUploadInitInput = z.infer<typeof documentUploadInitSchema>;
