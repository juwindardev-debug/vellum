"use client";

import { Building2, CalendarClock, FileText, Landmark, Link2, User } from "lucide-react";
import { Sheet, SheetBody, SheetFooter, SheetHeader } from "@/components/ui/sheet";
import { StatusPill } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { OBLIGATION_STATUS_META, PRIORITY_META, getObligationRelativeStatus } from "@/lib/data/operations";
import type { OperationalObligation } from "@/lib/data/types";

export type ObligationDetailData = {
  obligation: OperationalObligation;
  entityName?: string;
  assetName?: string;
  documentName?: string;
  asOf: string;
};

export function ObligationDetailPanel({
  data,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: {
  data: ObligationDetailData | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCloseAutoFocus?: (e: Event) => void;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      widthClassName="max-w-[520px]"
      closeLabel="Close obligation details"
      onCloseAutoFocus={onCloseAutoFocus}
    >
      {data ? <Body data={data} /> : null}
    </Sheet>
  );
}

function Body({ data }: { data: ObligationDetailData }) {
  const { obligation: o, entityName, assetName, documentName, asOf } = data;
  const rel = getObligationRelativeStatus(o, asOf);
  const meta = OBLIGATION_STATUS_META[rel];
  return (
    <>
      <SheetHeader
        eyebrow="Obligation"
        title={o.title}
        meta={
          <>
            <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
            <StatusPill tone={PRIORITY_META[o.priority].tone} withDot={false}>
              {PRIORITY_META[o.priority].label} priority
            </StatusPill>
            <span className="text-[11px] text-faint">{o.category}</span>
          </>
        }
      />
      <SheetBody>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-caption">
          <div>
            <dt className="text-faint">Owner</dt>
            <dd className="mt-0.5 inline-flex items-center gap-1 font-medium text-body">
              <User aria-hidden strokeWidth={1.7} className="size-3 text-faint" />
              {o.owner}
            </dd>
          </div>
          <div>
            <dt className="text-faint">Due date</dt>
            <dd className="mt-0.5 inline-flex items-center gap-1 font-medium text-body">
              <CalendarClock aria-hidden strokeWidth={1.7} className="size-3 text-faint" />
              {formatDate(o.dueDate)}
            </dd>
          </div>
          <div>
            <dt className="text-faint">Reminder lead time</dt>
            <dd className="mt-0.5 font-medium text-body">{o.reminderLeadDays} days</dd>
          </div>
          <div>
            <dt className="text-faint">Last updated</dt>
            <dd className="mt-0.5 font-medium text-body">{formatDate(o.updatedAt)}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-faint">Source / evidence reference</dt>
            <dd className="mt-0.5 inline-flex items-center gap-1 font-medium text-body">
              <Link2 aria-hidden strokeWidth={1.7} className="size-3 text-faint" />
              {o.sourceRef}
            </dd>
          </div>
        </dl>

        <section className="mt-4 space-y-1.5">
          <p className="eyebrow">Related records</p>
          {entityName ? <Row icon={<Building2 />} label="Entity" value={entityName} /> : null}
          {assetName ? <Row icon={<Landmark />} label="Asset" value={assetName} /> : null}
          {documentName ? <Row icon={<FileText />} label="Document" value={documentName} /> : null}
          {!entityName && !assetName && !documentName ? (
            <p className="text-caption text-faint">No related records linked to this obligation.</p>
          ) : null}
        </section>

        <p className="mt-4 rounded-md border border-line bg-surface-soft/60 px-3 py-2 text-[11px] text-faint">
          Obligation tracking is illustrative. No automatic compliance or legal conclusion is drawn,
          and reminder delivery is not implemented in this demonstration.
        </p>
      </SheetBody>
      <SheetFooter>
        <p className="text-[11px] text-faint">Demonstration obligation record — read-only.</p>
      </SheetFooter>
    </>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-caption">
      <span aria-hidden className="text-faint [&_svg]:size-3.5">{icon}</span>
      <span className="text-faint">{label}</span>
      <span className="ml-auto truncate font-medium text-ink-2">{value}</span>
    </div>
  );
}
