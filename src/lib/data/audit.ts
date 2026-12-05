import type { AuditCategory, AuditResult, WorkspaceDataset } from "./types";

/** Audit selectors — pure. Read-only seeded demonstration events. */

export const AUDIT_CATEGORY_META: Record<
  AuditCategory,
  { label: string; tone: "info" | "warning" | "positive" | "danger" | "neutral" }
> = {
  approval: { label: "Approval", tone: "positive" },
  document: { label: "Document", tone: "info" },
  entity: { label: "Entity", tone: "neutral" },
  asset: { label: "Asset", tone: "warning" },
  task: { label: "Task", tone: "info" },
  obligation: { label: "Obligation", tone: "warning" },
  access: { label: "Access", tone: "neutral" },
  admin: { label: "Administration", tone: "neutral" },
  system: { label: "System", tone: "neutral" },
};

export const AUDIT_RESULT_META: Record<
  AuditResult,
  { label: string; tone: "positive" | "warning" | "danger" | "neutral" }
> = {
  success: { label: "Success", tone: "positive" },
  pending: { label: "Pending", tone: "warning" },
  denied: { label: "Denied", tone: "danger" },
  failed: { label: "Failed", tone: "danger" },
};

export const AUDIT_CATEGORY_OPTIONS: { value: AuditCategory | ""; label: string }[] = [
  { value: "", label: "All categories" },
  ...(Object.keys(AUDIT_CATEGORY_META) as AuditCategory[]).map((c) => ({
    value: c,
    label: AUDIT_CATEGORY_META[c].label,
  })),
];

export const AUDIT_RESULT_OPTIONS: { value: AuditResult | ""; label: string }[] = [
  { value: "", label: "All results" },
  { value: "success", label: "Success" },
  { value: "pending", label: "Pending" },
  { value: "denied", label: "Denied" },
  { value: "failed", label: "Failed" },
];

export function getAuditCategories(dataset: WorkspaceDataset): AuditCategory[] {
  return Array.from(new Set(dataset.auditEvents.map((e) => e.category)));
}

export function getAuditActors(dataset: WorkspaceDataset): string[] {
  return Array.from(new Set(dataset.auditEvents.map((e) => e.actor))).sort();
}

export function getAuditTargetTypes(dataset: WorkspaceDataset): string[] {
  return Array.from(new Set(dataset.auditEvents.map((e) => e.targetType))).sort();
}
