"use client";

import { useMemo, useState } from "react";
import { ChevronRight, Clock, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { StatusPill } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import {
  OBLIGATION_STATUS_META,
  PRIORITY_META,
  getObligationRelativeStatus,
} from "@/lib/data/operations";
import type { OperationalObligation } from "@/lib/data/types";

type View = "all" | "due_soon" | "overdue" | "completed";

const VIEWS: { key: View; label: string }[] = [
  { key: "all", label: "All" },
  { key: "due_soon", label: "Due soon" },
  { key: "overdue", label: "Overdue" },
  { key: "completed", label: "Completed" },
];

export function ObligationRegister({
  obligations,
  entityNames,
  asOf,
  categories,
  onOpenObligation,
}: {
  obligations: OperationalObligation[];
  entityNames: Record<string, string>;
  asOf: string;
  categories: string[];
  onOpenObligation: (id: string, el: HTMLElement | null) => void;
}) {
  const [view, setView] = useState<View>("all");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");

  const withStatus = useMemo(
    () =>
      obligations.map((o) => ({
        obligation: o,
        rel: getObligationRelativeStatus(o, asOf),
      })),
    [obligations, asOf],
  );

  const counts = useMemo(() => {
    const c: Record<View, number> = { all: obligations.length, due_soon: 0, overdue: 0, completed: 0 };
    for (const { rel } of withStatus) {
      if (rel === "due_soon") c.due_soon += 1;
      else if (rel === "overdue") c.overdue += 1;
      else if (rel === "completed") c.completed += 1;
    }
    return c;
  }, [withStatus, obligations.length]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return withStatus.filter(({ obligation: o, rel }) => {
      if (view === "due_soon" && rel !== "due_soon") return false;
      if (view === "overdue" && rel !== "overdue") return false;
      if (view === "completed" && rel !== "completed") return false;
      if (category && o.category !== category) return false;
      if (priority && o.priority !== priority) return false;
      if (q) {
        const hay = `${o.title} ${o.category} ${o.owner} ${entityNames[o.entityId ?? ""] ?? ""} ${o.sourceRef}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [withStatus, view, category, priority, search, entityNames]);

  function reset() {
    setSearch("");
    setCategory("");
    setPriority("");
    setView("all");
  }

  return (
    <div>
      <div className="mb-3 max-w-full overflow-x-auto">
        <div role="group" aria-label="Obligation views" className="inline-flex w-max items-center gap-0.5 rounded-md border border-line bg-surface-sunken p-0.5">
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
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search obligations, owner or reference…"
              aria-label="Search obligations"
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className="h-9 w-auto min-w-[9rem] text-caption">
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
            <Select aria-label="Filter by priority" value={priority} onChange={(e) => setPriority(e.target.value)} className="h-9 w-auto min-w-[7.5rem] text-caption">
              <option value="">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
            {(search || category || priority || view !== "all") ? (
              <Button variant="ghost" size="sm" onClick={reset}>
                <RotateCcw aria-hidden strokeWidth={1.8} />
                Reset
              </Button>
            ) : null}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<Search strokeWidth={1.6} className="size-5" />}
              title="No obligations match this view"
              description="Try another view or clear the active filters to see all obligations."
              action={<Button variant="secondary" size="sm" onClick={reset}>Clear filters</Button>}
            />
          </div>
        ) : (
          <div className="scroll-slim overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <caption className="sr-only">Operational obligations with derived due status</caption>
              <thead>
                <tr className="bg-surface-sunken">
                  {["Obligation", "Category", "Owner", "Due", "Priority", "Status", ""].map((h) => (
                    <th key={h} scope="col" className="whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(({ obligation: o, rel }) => (
                  <tr key={o.id} className="border-t border-line hover:bg-surface-soft/70">
                    <td className="px-4 py-2.5">
                      <p className="text-label font-medium text-ink-2">{o.title}</p>
                      <p className="text-[11px] text-faint">{o.sourceRef}</p>
                    </td>
                    <td className="px-4 py-2.5 text-caption text-muted">{o.category}</td>
                    <td className="px-4 py-2.5 text-caption text-body">{o.owner}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-caption text-body">{formatDate(o.dueDate)}</td>
                    <td className="px-4 py-2.5">
                      <StatusPill tone={PRIORITY_META[o.priority].tone} withDot={false}>
                        {PRIORITY_META[o.priority].label}
                      </StatusPill>
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusPill tone={OBLIGATION_STATUS_META[rel].tone}>
                        {OBLIGATION_STATUS_META[rel].label}
                      </StatusPill>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`View obligation ${o.title}`}
                        data-focus-return={`obl-${o.id}`}
                        onClick={(e) => onOpenObligation(o.id, e.currentTarget)}
                        className="text-muted"
                      >
                        Details
                        <ChevronRight aria-hidden strokeWidth={1.8} className="size-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[11px] text-faint">
          <span className="inline-flex items-center gap-1.5">
            <Clock aria-hidden strokeWidth={1.7} className="size-3.5" />
            Relative status derived from reference date {formatDate(asOf)}
          </span>
          <span>
            {filtered.length} of {obligations.length} obligations
          </span>
        </div>
      </Card>
    </div>
  );
}
