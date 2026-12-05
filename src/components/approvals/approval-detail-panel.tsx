"use client";

import { useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileText,
  Landmark,
  MessageSquare,
  RotateCcw,
  Undo2,
  XCircle,
} from "lucide-react";
import { Sheet, SheetBody, SheetFooter, SheetHeader } from "@/components/ui/sheet";
import { StatusPill } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { DemoNote } from "@/components/ui/demo-note";
import { formatDate, formatDateTime } from "@/lib/format";
import { APPROVAL_STATUS_META, getApprovalAgeDays } from "@/lib/data/approvals";
import { PRIORITY_META } from "@/lib/data/operations";
import type { ApprovalItem, ApprovalStatus } from "@/lib/data/types";

export type ApprovalDetailData = {
  approval: ApprovalItem;
  entityName?: string;
  assetName?: string;
  documentName?: string;
  asOf: string;
};

export type DemoDecision = {
  status: ApprovalStatus;
  note: string;
  decidedAt: string;
  actor: string;
};

type DecisionKind = "approve" | "reject" | "return";

export function ApprovalDetailPanel({
  data,
  open,
  onOpenChange,
  decision,
  onDecide,
  onCloseAutoFocus,
}: {
  data: ApprovalDetailData | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  decision: DemoDecision | null;
  onDecide: (id: string, decision: DemoDecision) => void;
  onCloseAutoFocus?: (e: Event) => void;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      widthClassName="max-w-[600px]"
      closeLabel="Close approval details"
      onCloseAutoFocus={onCloseAutoFocus}
    >
      {data ? <Body data={data} decision={decision} onDecide={onDecide} /> : null}
    </Sheet>
  );
}

function Body({
  data,
  decision,
  onDecide,
}: {
  data: ApprovalDetailData;
  decision: DemoDecision | null;
  onDecide: (id: string, decision: DemoDecision) => void;
}) {
  const { approval: a, entityName, assetName, documentName, asOf } = data;
  const effectiveStatus: ApprovalStatus = decision?.status ?? a.status;
  const age = getApprovalAgeDays(a, asOf);
  const [kind, setKind] = useState<DecisionKind | null>(null);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState(false);

  const reasonRequired = kind === "reject" || kind === "return";

  function submit() {
    if (!kind) return;
    if (reasonRequired && note.trim().length === 0) {
      setNoteError(true);
      return;
    }
    const status: ApprovalStatus =
      kind === "approve" ? "approved" : kind === "reject" ? "rejected" : "returned";
    onDecide(a.id, {
      status,
      note: note.trim() || "Decision recorded in demo.",
      decidedAt: `${asOf}T12:00:00`,
      actor: "You (demo reviewer)",
    });
    setKind(null);
    setNote("");
    setNoteError(false);
  }

  const canDecide = effectiveStatus === "pending";

  return (
    <>
      <SheetHeader
        eyebrow={`Approval · ${a.id}`}
        title={a.title}
        meta={
          <>
            <StatusPill tone={APPROVAL_STATUS_META[effectiveStatus].tone}>
              {APPROVAL_STATUS_META[effectiveStatus].label}
            </StatusPill>
            <StatusPill tone={PRIORITY_META[a.priority].tone} withDot={false}>
              {PRIORITY_META[a.priority].label} priority
            </StatusPill>
            <span className="text-[11px] text-faint">{a.changeType}</span>
          </>
        }
      />
      <SheetBody>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-caption">
          <Field label="Requester" value={a.requester} />
          <Field label="Submitted" value={formatDate(a.submittedAt)} />
          <Field label="Age" value={`${age} day${age === 1 ? "" : "s"}`} />
          <Field label="Decision deadline" value={a.decisionDeadline ? formatDate(a.decisionDeadline) : "—"} />
        </dl>

        <p className="mt-3 text-caption leading-relaxed text-muted text-pretty">
          <span className="font-semibold text-ink-2">Reason. </span>
          {a.reason}
        </p>

        {/* Related records */}
        <section className="mt-3 space-y-1.5">
          {entityName ? <Rel icon={<Building2 />} label="Entity" value={entityName} /> : null}
          {assetName ? <Rel icon={<Landmark />} label="Asset" value={assetName} /> : null}
          {documentName ? <Rel icon={<FileText />} label="Document" value={documentName} /> : null}
        </section>

        {/* Before / proposed comparison */}
        <section className="mt-5">
          <h3 className="text-label font-semibold text-ink-2">Proposed change</h3>
          <div className="mt-2 overflow-hidden rounded-md border border-line">
            <table className="w-full border-collapse text-caption">
              <thead>
                <tr className="bg-surface-sunken text-left text-[11px] text-muted">
                  <th scope="col" className="px-3 py-2 font-medium">Field</th>
                  <th scope="col" className="px-3 py-2 font-medium">Before</th>
                  <th scope="col" className="px-3 py-2 font-medium">Proposed</th>
                </tr>
              </thead>
              <tbody>
                {a.changes.map((c) => (
                  <tr key={c.field} className="border-t border-line">
                    <td className="px-3 py-2 font-medium text-ink-2">{c.field}</td>
                    <td className="px-3 py-2 text-muted line-through decoration-line-strong">{c.before}</td>
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-1 font-medium text-ink-2">
                        <ArrowRight aria-hidden strokeWidth={2} className="size-3 text-[color:var(--color-forest-soft)]" />
                        {c.proposed}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Supporting refs + guidance */}
        <section className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-md border border-line bg-surface-soft/50 p-3">
            <p className="eyebrow">Supporting references</p>
            <ul className="mt-1.5 space-y-1 text-[11px] text-body">
              {a.supportingRefs.map((r) => (
                <li key={r} className="truncate">{r}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-md border border-line bg-surface-soft/50 p-3">
            <p className="eyebrow">Reviewer guidance</p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{a.reviewerGuidance}</p>
          </div>
        </section>

        {/* Decision history */}
        <section className="mt-5">
          <h3 className="flex items-center gap-2 text-label font-semibold text-ink-2">
            <MessageSquare aria-hidden strokeWidth={1.7} className="size-4 text-faint" />
            Decision history
          </h3>
          <ol className="mt-2 space-y-2.5">
            {a.history.map((h) => (
              <li key={h.id} className="flex gap-2.5">
                <span aria-hidden className="mt-1 size-2 shrink-0 rounded-full bg-[var(--color-forest-soft)]" />
                <div className="min-w-0">
                  <p className="text-caption text-body text-pretty">
                    <span className="font-semibold text-ink-2">{h.actor}</span>{" "}
                    {h.decision === "submitted" ? "submitted the request" : `${h.decision} the request`}.
                  </p>
                  <p className="mt-0.5 text-[11px] text-faint">{formatDateTime(h.date)} · {h.note}</p>
                </div>
              </li>
            ))}
            {decision ? (
              <li className="flex gap-2.5">
                <span aria-hidden className="mt-1 size-2 shrink-0 rounded-full bg-brass" />
                <div className="min-w-0">
                  <p className="text-caption text-body text-pretty">
                    <span className="font-semibold text-ink-2">{decision.actor}</span> recorded a demo decision.
                  </p>
                  <p className="mt-0.5 text-[11px] text-faint">{decision.note}</p>
                </div>
              </li>
            ) : null}
          </ol>
        </section>

        {/* Decision interaction */}
        <section className="mt-5 rounded-md border border-line bg-surface-soft/50 p-3">
          <p className="text-label font-semibold text-ink-2">Review decision (demo)</p>
          {canDecide ? (
            <>
              <p className="mt-0.5 text-[11px] text-faint">
                This is a demonstration. Approve / reject / return only updates this session; no
                authorization, notification, or audit write occurs.
              </p>
              {kind === null ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" variant="primary" onClick={() => setKind("approve")}>
                    <CheckCircle2 aria-hidden strokeWidth={1.9} /> Approve
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => setKind("reject")}>
                    <XCircle aria-hidden strokeWidth={1.9} /> Reject
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setKind("return")}>
                    <Undo2 aria-hidden strokeWidth={1.9} /> Request changes
                  </Button>
                </div>
              ) : (
                <div className="mt-2">
                  <p className="text-[11px] font-medium text-ink-2">
                    {kind === "approve" ? "Confirm approval" : kind === "reject" ? "Confirm rejection" : "Confirm request for changes"}
                    {reasonRequired ? " — a reason is required." : " — add an optional note."}
                  </p>
                  <label htmlFor="decision-note" className="sr-only">Decision note</label>
                  <Textarea
                    id="decision-note"
                    value={note}
                    onChange={(e) => {
                      setNote(e.target.value);
                      setNoteError(false);
                    }}
                    aria-invalid={noteError}
                    aria-describedby={noteError ? "decision-note-error" : undefined}
                    placeholder={reasonRequired ? "Reason (required)…" : "Optional note…"}
                    className="mt-1.5"
                  />
                  {noteError ? (
                    <p id="decision-note-error" className="mt-1 text-[11px] text-[color:var(--color-danger-ink)]">
                      A reason is required to reject or request changes.
                    </p>
                  ) : null}
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" variant="primary" onClick={submit}>
                      Confirm demo decision
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => { setKind(null); setNote(""); setNoteError(false); }}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="mt-0.5 text-[11px] text-faint">
              This request is already {APPROVAL_STATUS_META[effectiveStatus].label.toLowerCase()} in this demo session.
            </p>
          )}

          {decision ? (
            <DemoNote tone="warning" className="mt-2">
              Demo decision recorded in this session only — not persisted. No audit event or
              notification was created.
            </DemoNote>
          ) : null}
        </section>
      </SheetBody>
      <SheetFooter>
        <p className="inline-flex items-center gap-1.5 text-[11px] text-faint">
          <RotateCcw aria-hidden strokeWidth={1.7} className="size-3.5 shrink-0" />
          Real maker-checker authorization and durable approvals arrive in Workstream 4.
        </p>
      </SheetFooter>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-faint">{label}</dt>
      <dd className="mt-0.5 font-medium text-body">{value}</dd>
    </div>
  );
}

function Rel({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-caption">
      <span aria-hidden className="text-faint [&_svg]:size-3.5">{icon}</span>
      <span className="text-faint">{label}</span>
      <span className="ml-auto truncate font-medium text-ink-2">{value}</span>
    </div>
  );
}
