"use client";

import {
  Building2,
  FileText,
  GitBranch,
  History,
  Landmark,
  Percent,
  ShieldCheck,
  User,
} from "lucide-react";
import { StatusPill } from "@/components/ui/badge";
import {
  Sheet,
  SheetBody,
  SheetFooter,
  SheetHeader,
} from "@/components/ui/sheet";
import { VERIFICATION_META } from "@/lib/data/selectors";
import type { EffectiveOwnership } from "@/lib/data/ownership";
import { DOC_STATUS_META } from "@/lib/data/documents";
import { formatCurrencyCompact, formatDate } from "@/lib/format";
import type {
  Asset,
  DocumentRecord,
  Entity,
  EntityHistoryEvent,
  VerificationStatus,
} from "@/lib/data/types";

export type EntityDirectOwner = {
  id: string;
  ownerLabel: string;
  ownerType: "entity" | "individual";
  directPercent: number;
  relationshipLabel: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  verification: VerificationStatus;
};

export type EntitySubsidiaryRow = {
  id: string;
  name: string;
  directPercent: number;
};

export type EntityDetailData = {
  entity: Entity;
  effective: EffectiveOwnership;
  directOwners: EntityDirectOwner[];
  subsidiaries: EntitySubsidiaryRow[];
  assets: Pick<Asset, "id" | "name" | "category" | "reportedValue" | "currency">[];
  documents: Pick<DocumentRecord, "id" | "title" | "type" | "status">[];
  history: EntityHistoryEvent[];
};

export function EntityDetailPanel({
  data,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: {
  data: EntityDetailData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      widthClassName="max-w-[540px]"
      closeLabel="Close entity details"
      onCloseAutoFocus={onCloseAutoFocus}
    >
      {data ? <EntityDetailBody data={data} /> : null}
    </Sheet>
  );
}

function EntityDetailBody({ data }: { data: EntityDetailData }) {
  const { entity, effective, directOwners, subsidiaries, assets, documents, history } = data;

  return (
    <>
      <SheetHeader
        eyebrow="Entity"
        title={entity.name}
        meta={
          <>
            <StatusPill tone={entity.status === "active" ? "positive" : "neutral"}>
              {entity.status === "active" ? "Active" : "Dormant"}
            </StatusPill>
            <span className="inline-flex items-center gap-1 text-[11px] text-faint">
              <Building2 aria-hidden strokeWidth={1.6} className="size-3.5" />
              {entity.type}
            </span>
          </>
        }
      />
      <SheetBody>
        <p className="text-caption leading-relaxed text-muted text-pretty">
          {entity.legalName}
        </p>

        {/* Identity */}
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-caption">
          <Field label="Jurisdiction" value={entity.jurisdiction} />
          <Field label="Incorporated" value={formatDate(entity.incorporationDate)} />
          <Field label="Registration (masked)" value={entity.registrationRef} mono />
          <Field label="Reporting currency" value={entity.currency} />
          <Field label="Primary contact" value={entity.primaryContact} />
          <Field label="Last updated" value={formatDate(entity.updatedAt)} />
        </dl>

        {/* Direct ownership */}
        <section className="mt-6">
          <h3 className="flex items-center gap-2 text-label font-semibold text-ink-2">
            <Percent aria-hidden strokeWidth={1.7} className="size-4 text-faint" />
            Direct ownership
          </h3>
          <div className="mt-2 overflow-hidden rounded-md border border-line">
            {directOwners.length === 0 ? (
              <p className="px-3 py-3 text-caption text-faint">
                No direct owner recorded for this entity.
              </p>
            ) : (
              <table className="w-full border-collapse text-caption">
                <thead>
                  <tr className="bg-surface-sunken text-left text-[11px] text-muted">
                    <th scope="col" className="px-3 py-2 font-medium">Owner</th>
                    <th scope="col" className="px-3 py-2 font-medium">Relationship</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Direct</th>
                    <th scope="col" className="px-3 py-2 font-medium">Verified</th>
                  </tr>
                </thead>
                <tbody>
                  {directOwners.map((o) => (
                    <tr key={o.id} className="border-t border-line">
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink-2">
                          {o.ownerType === "individual" ? (
                            <User aria-hidden strokeWidth={1.7} className="size-3.5 text-faint" />
                          ) : (
                            <Building2 aria-hidden strokeWidth={1.7} className="size-3.5 text-faint" />
                          )}
                          {o.ownerLabel}
                        </span>
                        <p className="mt-0.5 text-[10px] text-faint">
                          from {formatDate(o.effectiveFrom)}
                          {o.effectiveTo ? ` · to ${formatDate(o.effectiveTo)}` : ""}
                        </p>
                      </td>
                      <td className="px-3 py-2 text-muted">{o.relationshipLabel}</td>
                      <td className="px-3 py-2 text-right font-medium text-ink-2 nums">
                        {o.directPercent}%
                      </td>
                      <td className="px-3 py-2">
                        <StatusPill tone={VERIFICATION_META[o.verification].tone} withDot={false}>
                          {VERIFICATION_META[o.verification].label}
                        </StatusPill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Effective ownership of the principal, with path */}
          <div className="mt-3 rounded-md border border-line bg-surface-soft/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-faint">
                <GitBranch aria-hidden strokeWidth={1.7} className="size-3.5" />
                Effective ownership — principal
              </span>
              <span className="nums text-label font-semibold text-ink-2">
                {effective.ownedByPrincipal
                  ? `${Math.round(effective.percent * 10) / 10}%`
                  : "Not held"}
              </span>
            </div>
            {effective.ownedByPrincipal ? (
              <>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                  {effective.isDirect
                    ? "Held directly by the principal."
                    : "Calculated as the product of direct percentages along the path below."}
                </p>
                <ol className="mt-2 flex flex-wrap items-center gap-1 text-[11px] text-body">
                  {effective.path.map((step, i) => (
                    <li key={i} className="inline-flex items-center gap-1">
                      {i > 0 ? <span className="text-faint">→</span> : null}
                      <span className="rounded bg-surface px-1.5 py-0.5 ring-1 ring-inset ring-line">
                        {step.toLabel}
                        <span className="ml-1 text-faint nums">({step.directPercent}%)</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <p className="mt-1.5 text-[11px] text-muted">
                Not held through the principal structure in this demonstration dataset.
              </p>
            )}
          </div>
        </section>

        {/* Owned subsidiaries */}
        <section className="mt-6">
          <h3 className="text-label font-semibold text-ink-2">Owned subsidiaries</h3>
          <ul className="mt-2 space-y-1.5">
            {subsidiaries.length === 0 ? (
              <li className="text-caption text-faint">No subsidiary holdings recorded.</li>
            ) : (
              subsidiaries.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-line px-3 py-2 text-caption"
                >
                  <span className="inline-flex items-center gap-1.5 text-body">
                    <Building2 aria-hidden strokeWidth={1.6} className="size-3.5 text-faint" />
                    {s.name}
                  </span>
                  <span className="nums font-medium text-ink-2">{s.directPercent}% direct</span>
                </li>
              ))
            )}
          </ul>
        </section>

        {/* Related assets */}
        <section className="mt-6">
          <h3 className="flex items-center gap-2 text-label font-semibold text-ink-2">
            <Landmark aria-hidden strokeWidth={1.7} className="size-4 text-faint" />
            Related assets
          </h3>
          <ul className="mt-2 space-y-1.5">
            {assets.length === 0 ? (
              <li className="text-caption text-faint">No registered assets held directly.</li>
            ) : (
              assets.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-line px-3 py-2 text-caption"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink-2">{a.name}</p>
                    <p className="text-[11px] text-faint">{a.category}</p>
                  </div>
                  <span className="nums text-body">
                    {formatCurrencyCompact(a.reportedValue, a.currency === "IDR" ? "Rp" : a.currency)}
                  </span>
                </li>
              ))
            )}
          </ul>
        </section>

        {/* Related documents */}
        <section className="mt-6">
          <h3 className="flex items-center gap-2 text-label font-semibold text-ink-2">
            <FileText aria-hidden strokeWidth={1.7} className="size-4 text-faint" />
            Related documents
          </h3>
          <ul className="mt-2 space-y-1.5">
            {documents.length === 0 ? (
              <li className="text-caption text-faint">No documents linked to this entity.</li>
            ) : (
              documents.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-line px-3 py-2 text-caption"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink-2">{d.title}</p>
                    <p className="text-[11px] text-faint">{d.type}</p>
                  </div>
                  <StatusPill tone={DOC_STATUS_META[d.status].tone} withDot={false}>
                    {DOC_STATUS_META[d.status].label}
                  </StatusPill>
                </li>
              ))
            )}
          </ul>
        </section>

        {/* History */}
        <section className="mt-6">
          <h3 className="flex items-center gap-2 text-label font-semibold text-ink-2">
            <History aria-hidden strokeWidth={1.7} className="size-4 text-faint" />
            Recent entity history
          </h3>
          <ol className="mt-2 space-y-2.5">
            {history.map((h) => (
              <li key={h.id} className="flex gap-2.5">
                <span aria-hidden className="mt-1 size-2 shrink-0 rounded-full bg-[var(--color-forest-soft)]" />
                <div className="min-w-0">
                  <p className="text-caption text-body text-pretty">{h.summary}</p>
                  <p className="mt-0.5 text-[11px] text-faint">
                    {formatDate(h.date)} · {h.actor}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </SheetBody>
      <SheetFooter>
        <p className="inline-flex items-center gap-1.5 text-[11px] text-faint">
          <ShieldCheck aria-hidden strokeWidth={1.7} className="size-3.5 shrink-0" />
          Source: workspace register (synthetic). Figures are illustrative demonstration data.
        </p>
      </SheetFooter>
    </>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-faint">{label}</dt>
      <dd className={mono ? "mt-0.5 font-mono text-[11px] text-body" : "mt-0.5 font-medium text-body"}>
        {value}
      </dd>
    </div>
  );
}
