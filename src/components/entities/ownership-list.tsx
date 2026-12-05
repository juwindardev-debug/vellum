"use client";

import { User, Building2 } from "lucide-react";
import { StatusPill } from "@/components/ui/badge";
import { VERIFICATION_META } from "@/lib/data/selectors";
import { formatDate } from "@/lib/format";
import type { OwnershipListRow } from "@/lib/data/ownership";

/**
 * OwnershipList — the mandatory accessible alternative to the graph. It conveys
 * exactly the same relationships (owner, owned entity, direct %, relationship,
 * effective dates, verification) as a semantic table.
 */
export function OwnershipList({ rows }: { rows: OwnershipListRow[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="scroll-slim overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <caption className="sr-only">
            Ownership relationships: each row is one direct ownership relationship
            between an owner party and an owned entity.
          </caption>
          <thead>
            <tr className="bg-surface-sunken">
              {["Owner", "Owns", "Direct %", "Relationship", "Effective", "Verified"].map(
                (h) => (
                  <th
                    key={h}
                    scope="col"
                    className="whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted"
                  >
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.relationshipId} className="border-t border-line">
                <td className="px-4 py-2.5">
                  <span className="inline-flex items-center gap-1.5 text-label font-medium text-ink-2">
                    {r.ownerType === "individual" ? (
                      <User aria-hidden strokeWidth={1.7} className="size-3.5 text-faint" />
                    ) : (
                      <Building2 aria-hidden strokeWidth={1.7} className="size-3.5 text-faint" />
                    )}
                    {r.ownerLabel}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-caption text-body">{r.ownedLabel}</td>
                <td className="px-4 py-2.5 text-caption font-semibold text-ink-2 nums">
                  {r.directPercent}%
                </td>
                <td className="px-4 py-2.5 text-caption text-muted">{r.relationshipLabel}</td>
                <td className="whitespace-nowrap px-4 py-2.5 text-caption text-muted">
                  {formatDate(r.effectiveFrom)}
                  {r.effectiveTo ? ` – ${formatDate(r.effectiveTo)}` : " – present"}
                </td>
                <td className="px-4 py-2.5">
                  <StatusPill tone={VERIFICATION_META[r.verification].tone} withDot={false}>
                    {VERIFICATION_META[r.verification].label}
                  </StatusPill>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
