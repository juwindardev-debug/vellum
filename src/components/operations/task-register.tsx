"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ChevronRight, RotateCcw, Search } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { StatusPill } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { formatDate } from "@/lib/format";
import {
  PRIORITY_META,
  PRIORITY_OPTIONS,
  TASK_STATUS_META,
  TASK_STATUS_OPTIONS,
  getTaskDueBucket,
} from "@/lib/data/operations";
import type { OperationalTask, TaskStatus } from "@/lib/data/types";

const DUE_OPTIONS = [
  { value: "", label: "Any due date" },
  { value: "overdue", label: "Overdue" },
  { value: "due_soon", label: "Due soon" },
  { value: "upcoming", label: "Upcoming" },
  { value: "closed", label: "Closed" },
];

const DUE_LABEL: Record<string, { label: string; tone: "danger" | "warning" | "info" | "neutral" }> = {
  overdue: { label: "Overdue", tone: "danger" },
  due_soon: { label: "Due soon", tone: "warning" },
  upcoming: { label: "Upcoming", tone: "info" },
  closed: { label: "Closed", tone: "neutral" },
};

export function TaskRegister({
  tasks,
  entityNames,
  asOf,
  categories,
  assignees,
  onOpenTask,
}: {
  tasks: OperationalTask[];
  entityNames: Record<string, string>;
  asOf: string;
  categories: string[];
  assignees: string[];
  onOpenTask: (id: string, el: HTMLElement | null) => void;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [category, setCategory] = useState("");
  const [assignee, setAssignee] = useState("");
  const [due, setDue] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (status && t.status !== status) return false;
      if (priority && t.priority !== priority) return false;
      if (category && t.category !== category) return false;
      if (assignee && t.assignee !== assignee) return false;
      if (due && getTaskDueBucket(t, asOf) !== due) return false;
      if (q) {
        const hay = `${t.title} ${t.description} ${entityNames[t.entityId ?? ""] ?? ""} ${t.assignee} ${t.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, status, priority, category, assignee, due, search, asOf, entityNames]);

  const columns = useMemo<ColumnDef<OperationalTask>[]>(
    () => [
      {
        id: "task",
        header: "Task",
        accessorFn: (t) => t.title,
        enableHiding: false,
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate text-label font-medium text-ink-2">{row.original.title}</p>
            <p className="text-[11px] text-faint">{row.original.category}</p>
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorFn: (t) => t.status,
        cell: ({ getValue }) => {
          const s = getValue<TaskStatus>();
          return <StatusPill tone={TASK_STATUS_META[s].tone}>{TASK_STATUS_META[s].label}</StatusPill>;
        },
      },
      {
        id: "priority",
        header: "Priority",
        accessorFn: (t) => t.priority,
        cell: ({ getValue }) => {
          const p = getValue<OperationalTask["priority"]>();
          return (
            <StatusPill tone={PRIORITY_META[p].tone} withDot={false}>
              {PRIORITY_META[p].label}
            </StatusPill>
          );
        },
      },
      {
        id: "assignee",
        header: "Assignee",
        accessorFn: (t) => t.assignee,
        cell: ({ getValue }) => <span className="text-caption text-body">{getValue<string>()}</span>,
      },
      {
        id: "due",
        header: "Due",
        accessorFn: (t) => t.dueDate,
        cell: ({ row }) => {
          const bucket = getTaskDueBucket(row.original, asOf);
          const meta = DUE_LABEL[bucket];
          return (
            <div className="whitespace-nowrap">
              <p className="text-caption text-body">{formatDate(row.original.dueDate)}</p>
              <span
                className={
                  "text-[10.5px] " +
                  (meta.tone === "danger"
                    ? "text-[color:var(--color-danger-ink)]"
                    : meta.tone === "warning"
                      ? "text-brass-ink"
                      : "text-faint")
                }
              >
                {meta.label}
              </span>
            </div>
          );
        },
      },
      {
        id: "entity",
        header: "Entity",
        accessorFn: (t) => (t.entityId ? entityNames[t.entityId] ?? "—" : "—"),
        cell: ({ getValue }) => <span className="text-caption text-muted">{getValue<string>()}</span>,
      },
      {
        id: "updatedAt",
        header: "Last updated",
        accessorFn: (t) => t.updatedAt,
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap text-caption text-muted">{formatDate(getValue<string>())}</span>
        ),
      },
      {
        id: "actions",
        header: "",
        enableHiding: false,
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            aria-label={`View task ${row.original.title}`}
            data-focus-return={`task-${row.original.id}`}
            onClick={(e) => onOpenTask(row.original.id, e.currentTarget)}
            className="text-muted"
          >
            Details
            <ChevronRight aria-hidden strokeWidth={1.8} className="size-3.5" />
          </Button>
        ),
        meta: { align: "right" },
      },
    ],
    [asOf, entityNames, onOpenTask],
  );

  const activeFilterCount =
    (status ? 1 : 0) + (priority ? 1 : 0) + (category ? 1 : 0) + (assignee ? 1 : 0) + (due ? 1 : 0) + (search ? 1 : 0);

  function reset() {
    setSearch("");
    setStatus("");
    setPriority("");
    setCategory("");
    setAssignee("");
    setDue("");
  }

  return (
    <DataTable
      data={filtered}
      totalCount={tasks.length}
      columns={columns}
      getRowId={(t) => t.id}
      countNoun="tasks"
      minTableWidth={880}
      columnVisibilityOptions={[
        { id: "priority", label: "Priority" },
        { id: "assignee", label: "Assignee" },
        { id: "entity", label: "Entity" },
        { id: "updatedAt", label: "Last updated" },
      ]}
      toolbar={
        <>
          <div className="relative flex-1 sm:max-w-xs">
            <Search aria-hidden strokeWidth={1.7} className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, description, entity or assignee…"
              aria-label="Search tasks"
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select aria-label="Filter by task status" value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 w-auto min-w-[8rem] text-caption">
              {TASK_STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
            <Select aria-label="Filter by priority" value={priority} onChange={(e) => setPriority(e.target.value)} className="h-9 w-auto min-w-[7.5rem] text-caption">
              {PRIORITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
            <Select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className="h-9 w-auto min-w-[8rem] text-caption">
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
            <Select aria-label="Filter by assignee" value={assignee} onChange={(e) => setAssignee(e.target.value)} className="h-9 w-auto min-w-[8rem] text-caption">
              <option value="">All assignees</option>
              {assignees.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </Select>
            <Select aria-label="Filter by due date" value={due} onChange={(e) => setDue(e.target.value)} className="h-9 w-auto min-w-[8rem] text-caption">
              {DUE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
            {activeFilterCount > 0 ? (
              <Button variant="ghost" size="sm" onClick={reset}>
                <RotateCcw aria-hidden strokeWidth={1.8} />
                Reset
              </Button>
            ) : null}
          </div>
        </>
      }
      emptyState={
        <EmptyState
          icon={<Search strokeWidth={1.6} className="size-5" />}
          title="No tasks match these filters"
          description="Try a different search term, or clear the active filters to see all operational tasks."
          action={<Button variant="secondary" size="sm" onClick={reset}>Clear filters</Button>}
        />
      }
    />
  );
}
