"use client";

import { FileWarning } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { DocumentRecord } from "@/lib/data/types";

/**
 * DocumentPreview — a native, accessible synthetic sample of document content.
 * It never represents a real legal certificate, signed record or binary file.
 * Every preview carries a visible SAMPLE DOCUMENT / SYNTHETIC DATA indicator.
 */
export function DocumentPreview({
  doc,
  entityName,
  assetName,
}: {
  doc: DocumentRecord;
  entityName: string;
  assetName?: string;
}) {
  return (
    <div className="overflow-hidden rounded-md border border-line bg-[#fbfaf6]">
      {/* Synthetic-data ribbon */}
      <div className="flex items-center gap-2 border-b border-[#e3d5b6] bg-brass-soft/70 px-3 py-2">
        <FileWarning aria-hidden strokeWidth={1.7} className="size-4 text-brass-ink" />
        <p className="text-[11px] font-semibold uppercase tracking-wide text-brass-ink">
          Sample document / synthetic data
        </p>
      </div>

      <div className="p-4">
        {/* Document letterhead */}
        <div className="flex items-start justify-between border-b border-line pb-3">
          <div>
            <p className="font-display text-[1.05rem] leading-tight text-ink">
              {doc.title}
            </p>
            <p className="mt-0.5 text-[11px] text-faint">
              {doc.type} · {entityName}
              {assetName ? ` · ${assetName}` : ""}
            </p>
          </div>
          <span className="rounded border border-line bg-surface px-1.5 py-0.5 text-[10px] font-mono text-muted">
            {doc.versionLabel}
          </span>
        </div>

        <div className="mt-3 space-y-2.5 text-[12px] leading-relaxed text-body">
          {renderBody(doc, entityName, assetName)}
        </div>

        <p className="mt-4 border-t border-dashed border-line pt-2.5 text-[10.5px] italic text-faint">
          This is a structured demonstration sample. It is not a real legal
          document, does not represent a signed record, and must not be relied upon.
        </p>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-faint">{label}</span>
      <span className="text-right font-medium text-ink-2">{value}</span>
    </div>
  );
}

function renderBody(doc: DocumentRecord, entityName: string, assetName?: string) {
  switch (doc.previewKind) {
    case "title":
      return (
        <>
          <p className="text-muted">
            Extract of a synthetic land title record. Details below are invented for
            demonstration and do not correspond to any real property register.
          </p>
          <div className="space-y-1.5 rounded border border-line bg-surface p-2.5">
            <Row label="Registered proprietor" value={entityName} />
            <Row label="Property" value={assetName ?? "—"} />
            <Row label="Title reference" value={doc.id.toUpperCase().replace(/^DOC-/, "TITLE-")} />
            <Row label="Issue date" value={formatDate(doc.issueDate)} />
            <Row label="Tenure" value="Freehold (demonstration)" />
          </div>
        </>
      );
    case "agreement":
      return (
        <>
          <p className="font-semibold text-ink-2">Parties</p>
          <p className="text-muted">
            {entityName} and the other parties named in this agreement (illustrative).
          </p>
          <p className="font-semibold text-ink-2">Recitals</p>
          <p className="text-muted">
            This sample summarises the intended structure of the arrangement. Clause
            numbering, obligations and remedies are omitted and shown here for layout
            demonstration only.
          </p>
          <div className="space-y-1.5 rounded border border-line bg-surface p-2.5">
            <Row label="Effective date" value={formatDate(doc.issueDate)} />
            <Row label="Governing law" value="Demonstration jurisdiction" />
            <Row label="Execution copy" value="Not executed (sample)" />
          </div>
        </>
      );
    case "policy":
      return (
        <>
          <p className="text-muted">
            Illustrative insurance summary. Coverage, premiums and limits are invented.
          </p>
          <div className="space-y-1.5 rounded border border-line bg-surface p-2.5">
            <Row label="Policyholder" value={entityName} />
            <Row label="Insured interest" value={assetName ?? "—"} />
            <Row label="Policy period" value={doc.expiryDate ? `${formatDate(doc.issueDate)} – ${formatDate(doc.expiryDate)}` : formatDate(doc.issueDate)} />
            <Row label="Status" value={doc.status === "expired" ? "Lapsed (sample)" : "In force (sample)"} />
          </div>
        </>
      );
    case "valuation":
      return (
        <>
          <p className="text-muted">
            Synthetic valuation summary. Figures are illustrative and not a professional
            appraisal.
          </p>
          <div className="space-y-1.5 rounded border border-line bg-surface p-2.5">
            <Row label="Asset" value={assetName ?? "—"} />
            <Row label="Valuation date" value={formatDate(doc.issueDate)} />
            <Row label="Basis" value="Market value (demonstration)" />
            <Row label="Approach" value="Income & comparison (sample)" />
          </div>
        </>
      );
    case "statement":
      return (
        <>
          <p className="text-muted">
            Sample financial/custodian statement layout. All balances are invented.
          </p>
          <div className="space-y-1.5 rounded border border-line bg-surface p-2.5">
            <Row label="Account holder" value={entityName} />
            <Row label="Statement date" value={formatDate(doc.issueDate)} />
            <Row label="Currency" value="IDR (demonstration)" />
            <Row label="Reconciliation" value="Illustrative" />
          </div>
        </>
      );
    default:
      return (
        <>
          <p className="text-muted">
            This is a structured metadata preview. Detailed document content is not
            reproduced for this demonstration record.
          </p>
          <div className="space-y-1.5 rounded border border-line bg-surface p-2.5">
            <Row label="Document" value={doc.type} />
            <Row label="Linked entity" value={entityName} />
            <Row label="Recorded" value={formatDate(doc.recordedDate)} />
          </div>
        </>
      );
  }
}
