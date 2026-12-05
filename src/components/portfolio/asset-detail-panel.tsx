"use client";

import * as Dialog from "@radix-ui/react-dialog";
import {
  BadgeCheck,
  Building2,
  FileText,
  Percent,
  ShieldAlert,
  Clock,
  X,
} from "lucide-react";
import { StatusPill } from "@/components/ui/badge";
import { VERIFICATION_META } from "@/lib/data/selectors";
import {
  formatCurrencyCompact,
  formatCurrencyFull,
  formatDate,
} from "@/lib/format";
import type { Asset } from "@/lib/data/types";

export type AssetDetailPanelProps = {
  asset: Asset | null;
  entityName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function currencyPrefix(code: Asset["currency"]): string {
  return code === "IDR" ? "Rp" : code;
}

const ACCESS_TONE: Record<
  Asset["documents"][number]["access"],
  "danger" | "warning" | "info"
> = {
  Restricted: "danger",
  Internal: "warning",
  Advisors: "info",
};

/** Metadata detail sheet for a single asset (read-only in this workstream). */
export function AssetDetailPanel({
  asset,
  entityName,
  open,
  onOpenChange,
}: AssetDetailPanelProps) {
  const prefix = asset ? currencyPrefix(asset.currency) : "Rp";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[var(--z-overlay)] bg-[#101a15]/40 backdrop-blur-[1px] data-[state=open]:animate-[vellum-overlay-in_180ms_var(--ease-standard)]" />
        <Dialog.Content
          className="fixed inset-y-0 right-0 z-[var(--z-drawer)] flex w-full max-w-[480px] flex-col bg-surface shadow-lg outline-none data-[state=open]:animate-[vellum-drawer-in-right_240ms_var(--ease-emphasized)]"
          aria-describedby={undefined}
        >
          {asset ? (
            <>
              <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                <div className="min-w-0">
                  <Dialog.Title className="font-display text-[1.35rem] leading-tight text-ink">
                    {asset.name}
                  </Dialog.Title>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StatusPill tone={VERIFICATION_META[asset.verification].tone}>
                      {VERIFICATION_META[asset.verification].label}
                    </StatusPill>
                    <span className="inline-flex items-center gap-1 text-[11px] text-faint">
                      <Building2 aria-hidden strokeWidth={1.6} className="size-3.5" />
                      {asset.category}
                    </span>
                  </div>
                </div>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close asset details"
                    className="grid size-8 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-surface-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                  >
                    <X aria-hidden strokeWidth={1.7} className="size-4" />
                  </button>
                </Dialog.Close>
              </div>

              <div className="scroll-slim flex-1 overflow-y-auto px-5 py-4">
                <p className="text-caption leading-relaxed text-muted text-pretty">
                  {asset.summary}
                </p>

                {/* Reported position */}
                <div className="mt-4 rounded-lg border border-line bg-surface-soft/60 p-4">
                  <p className="eyebrow">Reported value</p>
                  <p className="mt-1.5 font-display text-[1.7rem] leading-none text-ink nums">
                    {formatCurrencyCompact(asset.reportedValue, prefix)}
                  </p>
                  <p className="mt-1 text-caption text-faint nums">
                    {formatCurrencyFull(asset.reportedValue, prefix)}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 text-caption">
                    <div>
                      <p className="text-faint">Valuation date</p>
                      <p className="mt-0.5 font-medium text-body">
                        {formatDate(asset.valuationDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-faint">Currency</p>
                      <p className="mt-0.5 font-medium text-body nums">
                        {asset.currency}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Identity */}
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-caption">
                  <div>
                    <dt className="text-faint">Owning entity</dt>
                    <dd className="mt-0.5 font-medium text-body">{entityName}</dd>
                  </div>
                  <div>
                    <dt className="text-faint">Ownership</dt>
                    <dd className="mt-0.5 inline-flex items-center gap-1 font-medium text-body nums">
                      <Percent aria-hidden strokeWidth={1.7} className="size-3 text-faint" />
                      {asset.ownershipPercent}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-faint">Location</dt>
                    <dd className="mt-0.5 font-medium text-body">{asset.location}</dd>
                  </div>
                  <div>
                    <dt className="text-faint">Valuation source</dt>
                    <dd className="mt-0.5 font-medium text-body">
                      {asset.valuationSource}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-faint">Asset reference</dt>
                    <dd className="mt-0.5 font-mono text-[11px] uppercase text-muted">
                      {asset.id}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-faint">Verification</dt>
                    <dd className="mt-0.5">
                      <StatusPill tone={VERIFICATION_META[asset.verification].tone}>
                        {VERIFICATION_META[asset.verification].label}
                      </StatusPill>
                    </dd>
                  </div>
                </dl>

                {/* Valuation history */}
                <section className="mt-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-label font-semibold text-ink-2">
                      Valuation history
                    </h3>
                    <span className="text-[11px] text-faint">
                      {asset.valuations.length} records · append-only
                    </span>
                  </div>
                  <div className="mt-2 overflow-hidden rounded-md border border-line">
                    <table className="w-full border-collapse text-caption">
                      <thead>
                        <tr className="bg-surface-sunken text-left text-[11px] text-faint">
                          <th scope="col" className="px-3 py-2 font-medium">Date</th>
                          <th scope="col" className="px-3 py-2 text-right font-medium">Value</th>
                          <th scope="col" className="px-3 py-2 font-medium">Method</th>
                          <th scope="col" className="px-3 py-2 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {asset.valuations.map((v, i) => (
                          <tr
                            key={`${v.date}-${i}`}
                            className={i === 0 ? "bg-sage/30" : undefined}
                          >
                            <td className="whitespace-nowrap px-3 py-2 text-body">
                              {formatDate(v.date)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right font-medium text-ink-2 nums">
                              {formatCurrencyCompact(v.value, prefix)}
                            </td>
                            <td className="px-3 py-2 text-muted">{v.source}</td>
                            <td className="px-3 py-2">
                              <StatusPill tone={VERIFICATION_META[v.status].tone} withDot={false}>
                                {VERIFICATION_META[v.status].label}
                              </StatusPill>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {asset.verification !== "verified" ? (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-brass-ink">
                      <ShieldAlert aria-hidden strokeWidth={1.7} className="size-3.5" />
                      Latest valuation is not yet approved — treat as indicative.
                    </p>
                  ) : (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-[color:var(--color-sage-ink)]">
                      <BadgeCheck aria-hidden strokeWidth={1.7} className="size-3.5" />
                      Latest valuation is verified.
                    </p>
                  )}
                </section>

                {/* Related documents */}
                <section className="mt-6">
                  <h3 className="text-label font-semibold text-ink-2">
                    Related documents
                  </h3>
                  <ul className="mt-2 space-y-2">
                    {asset.documents.map((doc) => (
                      <li
                        key={doc.id}
                        className="flex items-center justify-between gap-3 rounded-md border border-line px-3 py-2"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-[var(--color-brass-soft)] text-brass-ink">
                            <FileText aria-hidden strokeWidth={1.6} className="size-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-label font-medium text-ink-2">
                              {doc.type}
                            </p>
                            <p className="text-[11px] text-faint">
                              {doc.size} · Updated {formatDate(doc.updatedAt)}
                            </p>
                          </div>
                        </div>
                        <StatusPill tone={ACCESS_TONE[doc.access]} withDot={false}>
                          {doc.access}
                        </StatusPill>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              <div className="flex items-center gap-2 border-t border-line px-5 py-3 text-[11px] text-faint">
                <Clock aria-hidden strokeWidth={1.7} className="size-3.5 shrink-0" />
                Document metadata only. Secure signed-URL access is delivered in a
                later phase; no public links are exposed.
              </div>
            </>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
