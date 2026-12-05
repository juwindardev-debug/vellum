"use client";

import { useState } from "react";
import {
  CalendarClock,
  Building2,
  FileText,
  Landmark,
  MessageSquare,
  User,
} from "lucide-react";
import { Sheet, SheetBody, SheetFooter, SheetHeader } from "@/components/ui/sheet";
import { StatusPill } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { DemoNote } from "@/components/ui/demo-note";
import { formatDate, formatDateTime } from "@/lib/format";
import {
  PRIORITY_META,
  TASK_STATUS_META,
  TASK_STATUS_OPTIONS,
  getTaskDueBucket,
} from "@/lib/data/operations";
import type { OperationalTask, TaskStatus } from "@/lib/data/types";

export type TaskDetailData = {
  task: OperationalTask;
  entityName?: string;
  assetName?: string;
  documentName?: string;
  asOf: string;
};

const DUE_LABEL: Record<string, { label: string; tone: "danger" | "warning" | "info" | "neutral" }> = {
  overdue: { label: "Overdue", tone: "danger" },
  due_soon: { label: "Due soon", tone: "warning" },
  upcoming: { label: "Upcoming", tone: "info" },
  closed: { label: "Closed", tone: "neutral" },
};

export function TaskDetailPanel({
  data,
  open,
  onOpenChange,
  onChangeStatus,
  onCloseAutoFocus,
}: {
  data: TaskDetailData | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onChangeStatus: (id: string, status: TaskStatus) => void;
  onCloseAutoFocus?: (e: Event) => void;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      widthClassName="max-w-[540px]"
      closeLabel="Close task details"
      onCloseAutoFocus={onCloseAutoFocus}
    >
      {data ? <TaskDetailBody data={data} onChangeStatus={onChangeStatus} /> : null}
    </Sheet>
  );
}

function TaskDetailBody({
  data,
  onChangeStatus,
}: {
  data: TaskDetailData;
  onChangeStatus: (id: string, status: TaskStatus) => void;
}) {
  const { task, entityName, assetName, documentName, asOf } = data;
  const [pending, setPending] = useState<TaskStatus>(task.status);
  const [changed, setChanged] = useState(false);
  const bucket = getTaskDueBucket(task, asOf);
  const due = DUE_LABEL[bucket];

  return (
    <>
      <SheetHeader
        eyebrow="Task"
        title={task.title}
        meta={
          <>
            <StatusPill tone={TASK_STATUS_META[task.status].tone}>
              {TASK_STATUS_META[task.status].label}
            </StatusPill>
            <StatusPill tone={PRIORITY_META[task.priority].tone} withDot={false}>
              {PRIORITY_META[task.priority].label} priority
            </StatusPill>
            <StatusPill tone={due.tone} withDot={false}>
              {due.label}
            </StatusPill>
          </>
        }
      />
      <SheetBody>
        <p className="text-caption leading-relaxed text-muted text-pretty">
          {task.description}
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-caption">
          <div>
            <dt className="text-faint">Assignee</dt>
            <dd className="mt-0.5 inline-flex items-center gap-1 font-medium text-body">
              <User aria-hidden strokeWidth={1.7} className="size-3 text-faint" />
              {task.assignee}
            </dd>
          </div>
          <div>
            <dt className="text-faint">Category</dt>
            <dd className="mt-0.5 font-medium text-body">{task.category}</dd>
          </div>
          <div>
            <dt className="text-faint">Due date</dt>
            <dd className="mt-0.5 inline-flex items-center gap-1 font-medium text-body">
              <CalendarClock aria-hidden strokeWidth={1.7} className="size-3 text-faint" />
              {formatDate(task.dueDate)}
            </dd>
          </div>
          <div>
            <dt className="text-faint">Last updated</dt>
            <dd className="mt-0.5 font-medium text-body">{formatDate(task.updatedAt)}</dd>
          </div>
        </dl>

        {/* Related records */}
        <section className="mt-4 space-y-1.5">
          <p className="eyebrow">Related records</p>
          {entityName ? (
            <RelatedRow icon={<Building2 />} label="Entity" value={entityName} />
          ) : null}
          {assetName ? <RelatedRow icon={<Landmark />} label="Asset" value={assetName} /> : null}
          {documentName ? (
            <RelatedRow icon={<FileText />} label="Document" value={documentName} />
          ) : null}
          {!entityName && !assetName && !documentName ? (
            <p className="text-caption text-faint">No related records linked to this task.</p>
          ) : null}
        </section>

        {/* Demo status change */}
        <section className="mt-5 rounded-md border border-line bg-surface-soft/50 p-3">
          <p className="text-label font-semibold text-ink-2">Change status (demo)</p>
          <p className="mt-0.5 text-[11px] text-faint">
            Updates this view only. The change is not saved or audited.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Select
              aria-label="Set task status"
              value={pending}
              onChange={(e) => setPending(e.target.value as TaskStatus)}
              className="h-8 w-auto min-w-[9rem] text-caption"
            >
              {TASK_STATUS_OPTIONS.filter((o) => o.value).map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
            <Button
              size="sm"
              variant="primary"
              disabled={pending === task.status}
              onClick={() => {
                onChangeStatus(task.id, pending);
                setChanged(true);
              }}
            >
              Update status
            </Button>
          </div>
          {changed ? (
            <DemoNote tone="warning" className="mt-2">
              Demo status change recorded in this session only — not persisted.
            </DemoNote>
          ) : null}
        </section>

        {/* Activity */}
        <section className="mt-5">
          <h3 className="flex items-center gap-2 text-label font-semibold text-ink-2">
            <MessageSquare aria-hidden strokeWidth={1.7} className="size-4 text-faint" />
            Activity &amp; comments
          </h3>
          <ol className="mt-2 space-y-2.5">
            {task.activity.map((a) => (
              <li key={a.id} className="flex gap-2.5">
                <span aria-hidden className="mt-1 size-2 shrink-0 rounded-full bg-[var(--color-forest-soft)]" />
                <div className="min-w-0">
                  <p className="text-caption text-body text-pretty">{a.summary}</p>
                  <p className="mt-0.5 text-[11px] text-faint">
                    {formatDateTime(a.date)} · {a.actor}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </SheetBody>
      <SheetFooter>
        <p className="text-[11px] text-faint">
          Demonstration task record. No assignment email or notification is sent.
        </p>
      </SheetFooter>
    </>
  );
}

function RelatedRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-caption">
      <span aria-hidden className="text-faint [&_svg]:size-3.5">
        {icon}
      </span>
      <span className="text-faint">{label}</span>
      <span className="ml-auto truncate font-medium text-ink-2">{value}</span>
    </div>
  );
}
