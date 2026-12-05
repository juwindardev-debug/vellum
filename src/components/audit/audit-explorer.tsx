"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, RotateCcw, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { StatusPill } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { formatDateTime } from "@/lib/format";
import { useFocusReturn } from "@/lib/use-focus-return";
import { AUDIT_CATEGORY_META, AUDIT_CATEGORY_OPTIONS, AUDIT_RESULT_META, AUDIT_RESULT_OPTIONS } from "@/lib/data/audit";
import { AuditDetailPanel } from "./audit-detail-panel";
import type { AuditEvent } from "@/lib/data/types";

function csvEscape(v: string) {
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function AuditExplorer({
  events,
  actors,
  entityNames,
  asOf,
}: {
  events: AuditEvent[];
  actors: string[];
  entityNames: Record<string, string>;
  asOf: string;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [actor, setActor] = useState("");
  const [result, setResult] = useState("");
  const [order, setOrder] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(0);
  const pageSize = 15;

  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<AuditEvent | null>(null);
  const capture = useFocusReturn(open);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = events.filter((e) => {
      if (category && e.category !== category) return false;
      if (actor && e.actor !== actor) return false;
      if (result && e.result !== result) return false;
      if (q) {
        const hay = `${e.actor} ${e.action} ${e.targetName} ${e.summary} ${e.targetType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    rows.sort((a, b) => (order === "newest" ? (a.timestamp < b.timestamp ? 1 : -1) : (a.timestamp > b.timestamp ? 1 : -1)));
    return rows;
  }, [events, category, actor, result, search, order]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const activeFilterCount = (category ? 1 : 0) + (actor ? 1 : 0) + (result ? 1 : 0) + (search ? 1 : 0);

  function reset() {
    setSearch("");
    setCategory("");
    setActor("");
    setResult("");
    setPage(0);
  }

  function openEvent(e: AuditEvent, el: HTMLElement | null) {
    capture(el);
    setSelected(e);
    setOpen(true);
  }

  function exportCsv() {
    const header = ["Event ID", "Timestamp", "Actor", "Role", "Category", "Action", "Target type", "Target", "Result", "Summary"];
    const lines = [
      csvEscape("VELLUM — Audit Activity Export"),
      csvEscape("DEMONSTRATION DATA — synthetic, read-only seeded events. Not security-grade."),
      csvEscape(`As-of date: ${asOf}`),
      "",
      header.map(csvEscape).join(","),
      ...filtered.map((e) =>
        [e.id, e.timestamp, e.actor, e.actorRole, AUDIT_CATEGORY_META[e.category].label, e.action, e.targetType, e.targetName, AUDIT_RESULT_META[e.result].label, e.summary]
          .map((v) => csvEscape(String(v)))
          .join(","),
      ),
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vellum-audit-activity-${asOf}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-line p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-xs">
              <Search aria-hidden strokeWidth={1.7} className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
              <Input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search actor, action, target or summary…" aria-label="Search audit events" className="pl-9" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select aria-label="Filter by category" value={category} onChange={(e) => { setCategory(e.target.value); setPage(0); }} className="h-9 w-auto min-w-[8.5rem] text-caption">
                {AUDIT_CATEGORY_OPTIONS.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
              </Select>
              <Select aria-label="Filter by actor" value={actor} onChange={(e) => { setActor(e.target.value); setPage(0); }} className="h-9 w-auto min-w-[8.5rem] text-caption">
                <option value="">All actors</option>
                {actors.map((a) => (<option key={a} value={a}>{a}</option>))}
              </Select>
              <Select aria-label="Filter by result" value={result} onChange={(e) => { setResult(e.target.value); setPage(0); }} className="h-9 w-auto min-w-[7.5rem] text-caption">
                {AUDIT_RESULT_OPTIONS.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
              </Select>
              <Select aria-label="Sort order" value={order} onChange={(e) => setOrder(e.target.value as "newest" | "oldest")} className="h-9 w-auto min-w-[8rem] text-caption">
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </Select>
              {activeFilterCount > 0 ? (
                <Button variant="ghost" size="sm" onClick={reset}><RotateCcw aria-hidden strokeWidth={1.8} /> Reset</Button>
              ) : null}
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={exportCsv} className="shrink-0">
            <Download aria-hidden strokeWidth={1.8} />
            Export CSV
          </Button>
        </div>

        {filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState icon={<Search strokeWidth={1.6} className="size-5" />} title="No audit events match these filters" description="Try a different search term or clear the active filters." action={<Button variant="secondary" size="sm" onClick={reset}>Clear filters</Button>} />
          </div>
        ) : (
          <div className="scroll-slim overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <caption className="sr-only">Read-only audit events</caption>
              <thead>
                <tr className="bg-surface-sunken">
                  {["Timestamp", "Actor", "Category", "Action", "Target", "Result", ""].map((h) => (
                    <th key={h} scope="col" className="whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((e) => (
                  <tr key={e.id} className="border-t border-line hover:bg-surface-soft/70">
                    <td className="whitespace-nowrap px-4 py-2.5 text-caption text-muted">{formatDateTime(e.timestamp)}</td>
                    <td className="px-4 py-2.5 text-caption text-body">
                      <p className="font-medium text-ink-2">{e.actor}</p>
                      <p className="text-[11px] text-faint">{e.actorRole}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusPill tone={AUDIT_CATEGORY_META[e.category].tone} withDot={false}>{AUDIT_CATEGORY_META[e.category].label}</StatusPill>
                    </td>
                    <td className="px-4 py-2.5 text-caption text-body">{e.action}</td>
                    <td className="px-4 py-2.5 text-caption text-muted">{e.targetName}</td>
                    <td className="px-4 py-2.5">
                      <StatusPill tone={AUDIT_RESULT_META[e.result].tone}>{AUDIT_RESULT_META[e.result].label}</StatusPill>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`View audit event ${e.id}`}
                        data-focus-return={`evt-${e.id}`}
                        onClick={(ev) => openEvent(e, ev.currentTarget)}
                        className="text-muted"
                      >
                        View
                        <ChevronRight aria-hidden strokeWidth={1.8} className="size-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > 0 ? (
          <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[11px] text-faint">
              Showing <span className="font-medium text-body nums">{safePage * pageSize + 1}</span>–
              <span className="font-medium text-body nums">{Math.min((safePage + 1) * pageSize, filtered.length)}</span> of{" "}
              <span className="font-medium text-body nums">{filtered.length}</span> · read-only
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-faint">Page <span className="font-medium text-body nums">{safePage + 1}</span> of <span className="nums">{pageCount}</span></span>
              <Button variant="secondary" size="icon-sm" aria-label="Previous page" onClick={() => setPage(Math.max(0, safePage - 1))} disabled={safePage === 0}>
                <ChevronLeft aria-hidden strokeWidth={1.8} />
              </Button>
              <Button variant="secondary" size="icon-sm" aria-label="Next page" onClick={() => setPage(Math.min(pageCount - 1, safePage + 1))} disabled={safePage >= pageCount - 1}>
                <ChevronRight aria-hidden strokeWidth={1.8} />
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      <AuditDetailPanel
        event={selected}
        entityName={selected?.entityId ? entityNames[selected.entityId] : undefined}
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setSelected(null);
        }}
      />
    </div>
  );
}
