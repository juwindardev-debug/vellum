import type {
  OperationalObligation,
  OperationalTask,
  Priority,
  TaskStatus,
  WorkspaceDataset,
} from "./types";
import { daysBetween } from "@/lib/format";

/**
 * Operations selectors — pure & deterministic.
 *
 * Relative status is derived from the single dataset reference date (`asOf`),
 * never the visitor's clock, so counts and screenshots are stable.
 */

export const DUE_SOON_WINDOW_DAYS = 7;

export const TASK_STATUS_META: Record<
  TaskStatus,
  { label: string; tone: "neutral" | "info" | "warning" | "positive" | "danger" }
> = {
  not_started: { label: "Not started", tone: "neutral" },
  in_progress: { label: "In progress", tone: "info" },
  blocked: { label: "Blocked", tone: "danger" },
  completed: { label: "Completed", tone: "positive" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const TASK_STATUS_OPTIONS: { value: TaskStatus | ""; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "not_started", label: "Not started" },
  { value: "in_progress", label: "In progress" },
  { value: "blocked", label: "Blocked" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export const PRIORITY_META: Record<
  Priority,
  { label: string; tone: "danger" | "warning" | "info"; order: number }
> = {
  high: { label: "High", tone: "danger", order: 0 },
  medium: { label: "Medium", tone: "warning", order: 1 },
  low: { label: "Low", tone: "info", order: 2 },
};

export const PRIORITY_OPTIONS: { value: Priority | ""; label: string }[] = [
  { value: "", label: "All priorities" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

export type DueBucket = "overdue" | "due_soon" | "upcoming" | "closed";

function isTaskOpen(t: OperationalTask): boolean {
  return t.status !== "completed" && t.status !== "cancelled";
}

/** Derived due bucket for a task, from the reference date. */
export function getTaskDueBucket(t: OperationalTask, ref: string): DueBucket {
  if (!isTaskOpen(t)) return "closed";
  const days = daysBetween(ref, t.dueDate); // due - ref
  if (days < 0) return "overdue";
  if (days <= DUE_SOON_WINDOW_DAYS) return "due_soon";
  return "upcoming";
}

export type ObligationRelativeStatus =
  | "overdue"
  | "due_soon"
  | "upcoming"
  | "completed"
  | "cancelled";

export function getObligationRelativeStatus(
  o: OperationalObligation,
  ref: string,
): ObligationRelativeStatus {
  if (o.status === "completed") return "completed";
  if (o.status === "cancelled") return "cancelled";
  const days = daysBetween(ref, o.dueDate);
  if (days < 0) return "overdue";
  if (days <= DUE_SOON_WINDOW_DAYS) return "due_soon";
  return "upcoming";
}

export const OBLIGATION_STATUS_META: Record<
  ObligationRelativeStatus,
  { label: string; tone: "danger" | "warning" | "info" | "positive" | "neutral" }
> = {
  overdue: { label: "Overdue", tone: "danger" },
  due_soon: { label: "Due soon", tone: "warning" },
  upcoming: { label: "Upcoming", tone: "info" },
  completed: { label: "Completed", tone: "positive" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export interface OperationsSummary {
  openTasks: number;
  overdueTasks: number;
  dueSoonTasks: number;
  openObligations: number;
  overdueObligations: number;
  dueSoonObligations: number;
  windowDays: number;
}

export function getOperationsSummary(
  dataset: WorkspaceDataset,
  windowDays = DUE_SOON_WINDOW_DAYS,
): OperationsSummary {
  const ref = dataset.asOf;
  let openTasks = 0;
  let overdueTasks = 0;
  let dueSoonTasks = 0;
  for (const t of dataset.tasks) {
    if (!isTaskOpen(t)) continue;
    openTasks += 1;
    const days = daysBetween(ref, t.dueDate);
    if (days < 0) overdueTasks += 1;
    else if (days <= windowDays) dueSoonTasks += 1;
  }
  let openObligations = 0;
  let overdueObligations = 0;
  let dueSoonObligations = 0;
  for (const o of dataset.operationalObligations) {
    if (o.status !== "open") continue;
    openObligations += 1;
    const days = daysBetween(ref, o.dueDate);
    if (days < 0) overdueObligations += 1;
    else if (days <= windowDays) dueSoonObligations += 1;
  }
  return {
    openTasks,
    overdueTasks,
    dueSoonTasks,
    openObligations,
    overdueObligations,
    dueSoonObligations,
    windowDays,
  };
}

/** Recently updated operational items (tasks + obligations), newest first. */
export function getRecentlyUpdatedItems(
  input: {
    tasks: OperationalTask[];
    operationalObligations: OperationalObligation[];
  },
  limit = 6,
) {
  const items = [
    ...input.tasks.map((t) => ({ id: t.id, kind: "task" as const, title: t.title, updatedAt: t.updatedAt, owner: t.assignee })),
    ...input.operationalObligations.map((o) => ({ id: o.id, kind: "obligation" as const, title: o.title, updatedAt: o.updatedAt, owner: o.owner })),
  ];
  return items.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)).slice(0, limit);
}

/** Workload by assignee (open tasks only). */
export function getWorkloadByAssignee(dataset: WorkspaceDataset) {
  const map = new Map<string, { open: number; overdue: number }>();
  for (const t of dataset.tasks) {
    if (!isTaskOpen(t)) continue;
    const entry = map.get(t.assignee) ?? { open: 0, overdue: 0 };
    entry.open += 1;
    if (daysBetween(dataset.asOf, t.dueDate) < 0) entry.overdue += 1;
    map.set(t.assignee, entry);
  }
  return Array.from(map.entries())
    .map(([assignee, v]) => ({ assignee, ...v }))
    .sort((a, b) => b.open - a.open);
}

export function getTaskCategories(dataset: WorkspaceDataset): string[] {
  return Array.from(new Set(dataset.tasks.map((t) => t.category))).sort();
}

export function getTaskAssignees(dataset: WorkspaceDataset): string[] {
  return Array.from(new Set(dataset.tasks.map((t) => t.assignee))).sort();
}

export function getObligationCategories(dataset: WorkspaceDataset): string[] {
  return Array.from(new Set(dataset.operationalObligations.map((o) => o.category))).sort();
}
