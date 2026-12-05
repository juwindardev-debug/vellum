/**
 * Operational task status transitions — PURE and unit-tested.
 * Allowed transitions are explicit; anything else is rejected server-side.
 */
export type TaskStatus =
  | "not_started"
  | "in_progress"
  | "blocked"
  | "completed"
  | "cancelled";

const ALLOWED: Record<TaskStatus, TaskStatus[]> = {
  not_started: ["in_progress", "blocked", "cancelled"],
  in_progress: ["blocked", "completed", "cancelled"],
  blocked: ["in_progress", "cancelled"],
  completed: [], // terminal (reopening is an explicit separate action, out of scope)
  cancelled: [],
};

export function isValidTaskTransition(from: TaskStatus, to: TaskStatus): boolean {
  return ALLOWED[from]?.includes(to) ?? false;
}

export type TransitionOutcome =
  | { ok: true }
  | { ok: false; message: string };

export function evaluateTaskTransition(from: TaskStatus, to: TaskStatus): TransitionOutcome {
  if (from === to) return { ok: false, message: "Task already has that status." };
  if (!isValidTaskTransition(from, to)) {
    return { ok: false, message: `Invalid transition: ${from} → ${to}.` };
  }
  return { ok: true };
}
