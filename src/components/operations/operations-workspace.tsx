"use client";

import { useMemo, useState } from "react";
import { ListChecks } from "lucide-react";
import { SegmentedControl } from "@/components/ui/segmented";
import { SummaryStrip } from "@/components/ui/summary-strip";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { useFocusReturn } from "@/lib/use-focus-return";
import { TaskRegister } from "./task-register";
import { ObligationRegister } from "./obligation-register";
import { TaskDetailPanel, type TaskDetailData } from "./task-detail-panel";
import { ObligationDetailPanel, type ObligationDetailData } from "./obligation-detail-panel";
import {
  getRecentlyUpdatedItems,
  getTaskDueBucket,
  type OperationsSummary,
} from "@/lib/data/operations";
import type { OperationalObligation, OperationalTask, TaskStatus } from "@/lib/data/types";

type Tab = "tasks" | "obligations";

export type OperationsWorkspaceProps = {
  summary: OperationsSummary;
  asOf: string;
  tasks: OperationalTask[];
  obligations: OperationalObligation[];
  entityNames: Record<string, string>;
  taskCategories: string[];
  taskAssignees: string[];
  obligationCategories: string[];
  taskDetails: Record<string, TaskDetailData>;
  obligationDetails: Record<string, ObligationDetailData>;
};

export function OperationsWorkspace(props: OperationsWorkspaceProps) {
  const { summary, asOf, tasks, obligations, entityNames } = props;
  const [tab, setTab] = useState<Tab>("tasks");
  // Local, ephemeral demo status overrides (not persisted).
  const [statusOverrides, setStatusOverrides] = useState<Record<string, TaskStatus>>({});
  const tasksWithOverrides = useMemo(
    () => tasks.map((t) => (statusOverrides[t.id] ? { ...t, status: statusOverrides[t.id] } : t)),
    [tasks, statusOverrides],
  );

  const [taskOpen, setTaskOpen] = useState(false);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [oblOpen, setOblOpen] = useState(false);
  const [oblId, setOblId] = useState<string | null>(null);
  const captureTask = useFocusReturn(taskOpen);
  const captureObl = useFocusReturn(oblOpen);

  function openTask(id: string, el: HTMLElement | null) {
    captureTask(el);
    setTaskId(id);
    setTaskOpen(true);
  }
  function openObligation(id: string, el: HTMLElement | null) {
    captureObl(el);
    setOblId(id);
    setOblOpen(true);
  }

  const taskData: TaskDetailData | null = useMemo(() => {
    if (!taskId) return null;
    const base = props.taskDetails[taskId];
    if (!base) return null;
    const override = statusOverrides[taskId];
    return override ? { ...base, task: { ...base.task, status: override } } : base;
  }, [taskId, props.taskDetails, statusOverrides]);

  // Derived "recently updated" list reflecting demo overrides.
  const recent = useMemo(
    () =>
      getRecentlyUpdatedItems(
        { tasks: tasksWithOverrides, operationalObligations: obligations },
        6,
      ),
    [tasksWithOverrides, obligations],
  );

  return (
    <div>
      <SummaryStrip
        items={[
          { label: "Open tasks", value: summary.openTasks, tone: "info" },
          { label: "Overdue tasks", value: summary.overdueTasks, tone: "danger" },
          { label: "Tasks due soon", value: summary.dueSoonTasks, tone: "warning", hint: `within ${summary.windowDays} days` },
          { label: "Open obligations", value: summary.openObligations, tone: "info" },
          { label: "Overdue obligations", value: summary.overdueObligations, tone: "danger" },
          { label: "Obligations due soon", value: summary.dueSoonObligations, tone: "warning", hint: `within ${summary.windowDays} days` },
        ]}
        className="mb-5"
      />

      <div className="mb-5 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {/* Recent operational items */}
        <Card className="min-w-0">
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <h2 className="text-label font-semibold text-ink-2">Recently updated</h2>
            <span className="text-[11px] text-faint">Reference {formatDate(asOf)}</span>
          </div>
          <ul className="divide-y divide-line px-5 pb-3">
            {recent.map((r) => (
              <li key={`${r.kind}-${r.id}`} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-label font-medium text-ink-2">{r.title}</p>
                  <p className="text-[11px] text-faint">
                    {r.kind === "task" ? "Task" : "Obligation"} · {r.owner}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-faint">{formatDate(r.updatedAt)}</span>
              </li>
            ))}
          </ul>
        </Card>

        {/* Workload by assignee */}
        <Card className="min-w-0">
          <div className="px-5 pt-4 pb-2">
            <h2 className="text-label font-semibold text-ink-2">Open workload</h2>
            <p className="text-[11px] text-faint">Open tasks by assignee</p>
          </div>
          <ul className="space-y-1 px-5 pb-4">
            {props.taskAssignees
              .map((a) => {
                const open = tasksWithOverrides.filter((t) => t.assignee === a && t.status !== "completed" && t.status !== "cancelled");
                const overdue = open.filter((t) => getTaskDueBucket(t, asOf) === "overdue").length;
                return { a, open: open.length, overdue };
              })
              .filter((x) => x.open > 0)
              .sort((x, y) => y.open - x.open)
              .slice(0, 6)
              .map((x) => (
                <li key={x.a} className="flex items-center justify-between gap-2 text-caption">
                  <span className="truncate text-body">{x.a}</span>
                  <span className="shrink-0 nums text-muted">
                    {x.open} open{x.overdue > 0 ? ` · ${x.overdue} overdue` : ""}
                  </span>
                </li>
              ))}
          </ul>
        </Card>
      </div>

      {/* Register tabs */}
      <div className="mb-3 flex items-center justify-between gap-3">
        <SegmentedControl<Tab>
          ariaLabel="Select operations register"
          value={tab}
          onChange={setTab}
          options={[
            { value: "tasks", label: "Tasks", icon: <ListChecks /> },
            { value: "obligations", label: "Obligations", icon: <ListChecks /> },
          ]}
        />
      </div>

      {tab === "tasks" ? (
        <TaskRegister
          tasks={tasksWithOverrides}
          entityNames={entityNames}
          asOf={asOf}
          categories={props.taskCategories}
          assignees={props.taskAssignees}
          onOpenTask={openTask}
        />
      ) : (
        <ObligationRegister
          obligations={obligations}
          entityNames={entityNames}
          asOf={asOf}
          categories={props.obligationCategories}
          onOpenObligation={openObligation}
        />
      )}

      <TaskDetailPanel
        data={taskData}
        open={taskOpen}
        onOpenChange={(o) => {
          setTaskOpen(o);
          if (!o) setTaskId(null);
        }}
        onChangeStatus={(id, status) => setStatusOverrides((prev) => ({ ...prev, [id]: status }))}
      />
      <ObligationDetailPanel
        data={oblId ? props.obligationDetails[oblId] ?? null : null}
        open={oblOpen}
        onOpenChange={(o) => {
          setOblOpen(o);
          if (!o) setOblId(null);
        }}
      />
    </div>
  );
}
