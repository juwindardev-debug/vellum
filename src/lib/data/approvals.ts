import type { ApprovalItem, ApprovalStatus, WorkspaceDataset } from "./types";
import { daysBetween } from "@/lib/format";

/** Approval selectors — pure & deterministic. */

export const APPROVAL_STATUS_META: Record<
  ApprovalStatus,
  { label: string; tone: "warning" | "positive" | "danger" | "info" }
> = {
  pending: { label: "Pending", tone: "warning" },
  approved: { label: "Approved", tone: "positive" },
  rejected: { label: "Rejected", tone: "danger" },
  returned: { label: "Returned", tone: "info" },
};

export const APPROVAL_STATUS_OPTIONS: { value: ApprovalStatus | ""; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "returned", label: "Returned" },
];

export interface ApprovalSummary {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  returned: number;
}

export function getApprovalSummary(dataset: WorkspaceDataset): ApprovalSummary {
  const count = (s: ApprovalStatus) =>
    dataset.approvalItems.filter((a) => a.status === s).length;
  return {
    total: dataset.approvalItems.length,
    pending: count("pending"),
    approved: count("approved"),
    rejected: count("rejected"),
    returned: count("returned"),
  };
}

export function getApprovalChangeTypes(dataset: WorkspaceDataset): string[] {
  return Array.from(new Set(dataset.approvalItems.map((a) => a.changeType))).sort();
}

export function getApprovalRequesters(dataset: WorkspaceDataset): string[] {
  return Array.from(new Set(dataset.approvalItems.map((a) => a.requester))).sort();
}

/** Age of the request in whole days relative to the reference date. */
export function getApprovalAgeDays(a: ApprovalItem, ref: string): number {
  return Math.max(0, daysBetween(a.submittedAt.slice(0, 10), ref));
}

/** Whether the request is past its decision deadline (pending only). */
export function isPastDeadline(a: ApprovalItem, ref: string): boolean {
  return a.status === "pending" && a.decisionDeadline != null && a.decisionDeadline < ref;
}
