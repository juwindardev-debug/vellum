"use client";

import {
  AlertTriangle,
  Building2,
  CalendarClock,
  FileText,
  History,
  Info,
  Landmark,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { StatusPill } from "@/components/ui/badge";
import {
  Sheet,
  SheetBody,
  SheetFooter,
  SheetHeader,
} from "@/components/ui/sheet";
import { DocumentPreview } from "./document-preview";
import {
  CLASSIFICATION_META,
  DOC_STATUS_META,
  ROLE_ACCESS,
  getExpiryInfo,
} from "@/lib/data/documents";
import { formatDate } from "@/lib/format";
import type { DocumentRecord } from "@/lib/data/types";

export type DocumentDetailData = {
  doc: DocumentRecord;
  entityName: string;
  assetName?: string;
  asOf: string;
};

export function DocumentDetailPanel({
  data,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: {
  data: DocumentDetailData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      widthClassName="max-w-[560px]"
      closeLabel="Close document details"
      onCloseAutoFocus={onCloseAutoFocus}
    >
      {data ? <DocumentDetailBody data={data} /> : null}
    </Sheet>
  );
}

function DocumentDetailBody({ data }: { data: DocumentDetailData }) {
  const { doc, entityName, assetName, asOf } = data;
  const expiry = getExpiryInfo(doc, asOf);
  const classificationTone = CLASSIFICATION_META[doc.classification].tone;

  return (
    <>
      <SheetHeader
        eyebrow="Document"
        title={doc.title}
        meta={
          <>
            <StatusPill tone={DOC_STATUS_META[doc.status].tone}>
              {DOC_STATUS_META[doc.status].label}
            </StatusPill>
            <StatusPill tone={classificationTone} withDot={false}>
              {doc.classification}
            </StatusPill>
            <span className="inline-flex items-center gap-1 text-[11px] text-faint">
              <FileText aria-hidden strokeWidth={1.6} className="size-3.5" />
              {doc.type}
            </span>
          </>
        }
      />
      <SheetBody>
        {/* Expiry banner */}
        {expiry.tone !== "neutral" ? (
          <div
            className={
              expiry.expired
                ? "mb-4 flex items-center gap-2 rounded-md border border-[#e8cfc8] bg-danger-soft px-3 py-2 text-[11px] text-[color:var(--color-danger-ink)]"
                : "mb-4 flex items-center gap-2 rounded-md border border-[#e3d5b6] bg-brass-soft px-3 py-2 text-[11px] text-brass-ink"
            }
          >
            <CalendarClock aria-hidden strokeWidth={1.7} className="size-4 shrink-0" />
            <span>
              <strong className="font-semibold">{expiry.label}.</strong>{" "}
              {expiry.expired
                ? "This document is past its expiry date."
                : "This document expires within 30 days."}
            </span>
          </div>
        ) : null}

        {/* Metadata */}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-caption">
          <Meta label="Category" value={doc.category} />
          <Meta label="File" value={`${doc.fileName}`} mono />
          <Meta label="Format / size" value={`${doc.fileExtension} · ${doc.sizeLabel}`} />
          <Meta label="Version" value={doc.versionLabel} />
          <Meta label="Issue date" value={formatDate(doc.issueDate)} />
          <Meta label="Expiry" value={doc.expiryDate ? formatDate(doc.expiryDate) : "No expiry"} />
          <Meta label="Recorded" value={formatDate(doc.recordedDate)} />
          <Meta label="Last updated" value={formatDate(doc.updatedAt)} />
          <Meta label="Recording party" value={doc.owner} />
          <Meta label="Source" value={doc.sourceLabel} />
        </dl>

        {/* Linked records */}
        <section className="mt-4 space-y-1.5">
          <p className="eyebrow">Linked records</p>
          <div className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-caption">
            <Building2 aria-hidden strokeWidth={1.6} className="size-3.5 text-faint" />
            <span className="text-faint">Entity</span>
            <span className="ml-auto font-medium text-ink-2">{entityName}</span>
          </div>
          {assetName ? (
            <div className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-caption">
              <Landmark aria-hidden strokeWidth={1.6} className="size-3.5 text-faint" />
              <span className="text-faint">Asset</span>
              <span className="ml-auto font-medium text-ink-2">{assetName}</span>
            </div>
          ) : null}
        </section>

        {/* Access & classification (intended only) */}
        <section className="mt-4">
          <p className="eyebrow">Access &amp; classification</p>
          <div className="mt-1.5 rounded-md border border-line bg-surface-soft/60 p-3">
            <div className="flex items-start gap-2">
              <Lock aria-hidden strokeWidth={1.7} className="mt-0.5 size-3.5 shrink-0 text-faint" />
              <div className="text-[11px] leading-relaxed text-muted">
                <p>
                  <span className="font-semibold text-ink-2">{doc.classification}</span> ·
                  intended access: <span className="text-body">{doc.accessScopeLabel}</span>.
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-brass-ink">
                  <Info aria-hidden strokeWidth={1.7} className="size-3.5 shrink-0" />
                  Demo preview only — not an access-control boundary.
                </p>
              </div>
            </div>
            <details className="mt-2.5 border-t border-line pt-2.5">
              <summary className="cursor-pointer text-[11px] font-medium text-body marker:text-faint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-1">
                Intended role access (informational)
              </summary>
              <ul className="mt-2 space-y-1.5">
                {ROLE_ACCESS.map((r) => (
                  <li key={r.role} className="text-[11px] leading-relaxed">
                    <span className="font-semibold text-ink-2">{r.role}</span>
                    <span className="text-muted"> — {r.intended}</span>
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </section>

        {/* Version history (read-only) */}
        <section className="mt-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-label font-semibold text-ink-2">
              <History aria-hidden strokeWidth={1.7} className="size-4 text-faint" />
              Version history
            </h3>
            <span className="text-[11px] text-faint">
              {doc.versions.length} versions · append-only
            </span>
          </div>
          <div className="mt-2 overflow-hidden rounded-md border border-line">
            <table className="w-full border-collapse text-caption">
              <thead>
                <tr className="bg-surface-sunken text-left text-[11px] text-muted">
                  <th scope="col" className="px-3 py-2 font-medium">Version</th>
                  <th scope="col" className="px-3 py-2 font-medium">Recorded</th>
                  <th scope="col" className="px-3 py-2 font-medium">By</th>
                  <th scope="col" className="px-3 py-2 font-medium">Change</th>
                  <th scope="col" className="px-3 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {doc.versions.map((v) => (
                  <tr key={v.id} className={v.status === "current" ? "bg-sage/30" : undefined}>
                    <td className="whitespace-nowrap px-3 py-2 font-medium text-ink-2 nums">
                      {v.versionLabel}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-muted">{formatDate(v.recordedDate)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-muted">{v.recordedBy}</td>
                    <td className="px-3 py-2 text-muted">{v.changeSummary}</td>
                    <td className="px-3 py-2">
                      <StatusPill
                        tone={v.status === "current" ? "positive" : "neutral"}
                        withDot={false}
                      >
                        {v.status === "current" ? "Current" : "Superseded"}
                      </StatusPill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-faint">
            <ShieldCheck aria-hidden strokeWidth={1.7} className="size-3.5" />
            Historical versions are read-only and cannot be edited.
          </p>
        </section>

        {/* Synthetic preview */}
        <section className="mt-5">
          <h3 className="mb-2 text-label font-semibold text-ink-2">Preview</h3>
          {doc.hasSyntheticPreview ? (
            <DocumentPreview doc={doc} entityName={entityName} assetName={assetName} />
          ) : (
            <div className="flex items-center gap-2 rounded-md border border-dashed border-line px-3 py-3 text-[11px] text-faint">
              <AlertTriangle aria-hidden strokeWidth={1.7} className="size-4 shrink-0" />
              No synthetic preview is available for this record.
            </div>
          )}
        </section>
      </SheetBody>
      <SheetFooter>
        <p className="inline-flex items-center gap-1.5 text-[11px] text-faint">
          <Info aria-hidden strokeWidth={1.7} className="size-3.5 shrink-0" />
          Document metadata only. Secure download &amp; signed-URL access arrive in
          Workstream 4 — no file is downloaded here.
        </p>
      </SheetFooter>
    </>
  );
}

function Meta({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-faint">{label}</dt>
      <dd className={mono ? "mt-0.5 truncate font-mono text-[11px] text-body" : "mt-0.5 font-medium text-body"}>
        {value}
      </dd>
    </div>
  );
}
