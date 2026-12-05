"use client";

import { useMemo, useState } from "react";
import { ChevronRight, RotateCcw, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { StatusPill } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import {
  APPROVAL_STATUS_META,
  getApprovalAgeDays,
} from "@/lib/data/approvals";
import { PRIORITY_META } from "@/lib/data/operations";
import type { ApprovalItem } from "@/lib/data/types";
import type { DemoDecision } from "./approval-detail-panel";

type StatusView = "pending" | "approved" | "rejected" | "returned" | "all";
const VIEWS: { key: StatusView; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "returned", label: "Returned" },
  { key: "all", label: "All" },
];

export function ApprovalQueue({
  items,
  decisions,
  asOf,
  entityNames,
  changeTypes,
  requesters,
  onOpen,
}: {
  items: ApprovalItem[];
  decisions: Record<string, DemoDecision>;
  asOf: string;
  entityNames: Record<string, string>;
  changeTypes: string[];
  requesters: string[];
  onOpen: (id: string, el: HTMLElement | null) => void;
}) {
  const [view, setView] = useState<StatusView>("pending");
  const [search, setSearch] = useState("");
  const [changeType, setChangeType] = useState("");
  const [requester, setRequester] = useState("");
  const [priority, setPriority] = useState("");

  const effective = useMemo(
    () => items.map((a) => ({ ...a, status: decisions[a.id]?.status ?? a.status })),
    [items, decisions],
  );

  const counts = useMemo(() => {
    const c: Record<StatusView, number> = { pending: 0, approved: 0, rejected: 0, returned: 0, all: effective.length };
    for (const a of effective) {
      if (a.status === "pending") c.pending += 1;
      else if (a.status === "approved") c.approved += 1;
      else if (a.status === "rejected") c.rejected += 1;
      else if (a.status === "returned") c.returned += 1;
    }
    return c;
  }, [effective]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return effective.filter((a) => {
      if (view !== "all" && a.status !== view) return false;
      if (changeType && a.changeType !== changeType) return false;
      if (requester && a.requester !== requester) return false;
      if (priority && a.priority !== priority) return false;
      if (q) {
        const hay = `${a.title} ${a.changeType} ${a.requester} ${entityNames[a.entityId ?? ""] ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [effective, view, changeType, requester, priority, search, entityNames]);

  function reset() {
    setSearch("");
    setChangeType("");
    setRequester("");
    setPriority("");
  }

  return (
    <div>
      <div className="mb-3 max-w-full overflow-x-auto">
        <div role="group" aria-label="Approval status views" className="inline-flex w-max items-center gap-0.5 rounded-md border border-line bg-surface-sunken p-0.5">
          {VIEWS.map((v) => {
            const active = view === v.key;
            return (
              <button
                key={v.key}
                type="button"
                aria-pressed={active}
                onClick={() => setView(v.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-[5px] px-2.5 py-1.5 text-label font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-1",
                  active ? "bg-surface text-ink-2 shadow-xs" : "text-muted hover:text-ink-2",
                )}
              >
                {v.label}
                <span className="nums opacity-70">{counts[v.key]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-line p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search aria-hidden strokeWidth={1.7} className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search request, entity or requester…" aria-label="Search approvals" className="pl-9" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select aria-label="Filter by change type" value={changeType} onChange={(e) => setChangeType(e.target.value)} className="h-9 w-auto min-w-[10rem] text-caption">
              <option value="">All change types</option>
              {changeTypes.map((c) => (<option key={c} value={c}>{c}</option>))}
            </Select>
            <Select aria-label="Filter by requester" value={requester} onChange={(e) => setRequester(e.target.value)} className="h-9 w-auto min-w-[9rem] text-caption">
              <option value="">All requesters</option>
              {requesters.map((r) => (<option key={r} value={r}>{r}</option>))}
            </Select>
            <Select aria-label="Filter by priority" value={priority} onChange={(e) => setPriority(e.target.value)} className="h-9 w-auto min-w-[7.5rem] text-caption">
              <option value="">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
            {(search || changeType || requester || priority) ? (
              <Button variant="ghost" size="sm" onClick={reset}><RotateCcw aria-hidden strokeWidth={1.8} /> Reset</Button>
            ) : null}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<Search strokeWidth={1.6} className="size-5" />}
              title="No approval requests in this view"
              description="Try another status view or clear the active filters."
              action={<Button variant="secondary" size="sm" onClick={() => { reset(); setView("all"); }}>Show all</Button>}
            />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {filtered.map((a) => {
              const age = getApprovalAgeDays(a, asOf);
              return (
                <li key={a.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-label font-medium text-ink-2">{a.title}</p>
                      <StatusPill tone={APPROVAL_STATUS_META[a.status].tone}>{APPROVAL_STATUS_META[a.status].label}</StatusPill>
                      <StatusPill tone={PRIORITY_META[a.priority].tone} withDot={false}>{PRIORITY_META[a.priority].label}</StatusPill>
                    </div>
                    <p className="mt-1 text-[11px] text-faint">
                      {a.changeType} · {a.requester} · submitted {formatDate(a.submittedAt)} · {age}d old
                      {a.decisionDeadline ? ` · deadline ${formatDate(a.decisionDeadline)}` : ""}
                    </p>
                    {a.changes.length > 0 ? (
                      <p className="mt-1 text-[11px] text-muted">
                        {a.changes[0].field}: <span className="line-through">{a.changes[0].before}</span> → <span className="font-medium text-ink-2">{a.changes[0].proposed}</span>
                      </p>
                    ) : null}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label={`Review approval ${a.title}`}
                    data-focus-return={`apv-${a.id}`}
                    onClick={(e) => onOpen(a.id, e.currentTarget)}
                    className="shrink-0 self-start sm:self-center"
                  >
                    Review
                    <ChevronRight aria-hidden strokeWidth={1.8} className="size-3.5" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
