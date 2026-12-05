"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  AlertTriangle,
  ChevronRight,
  Clock,
  FileText,
  RotateCcw,
  Search,
} from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { StatusPill } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import {
  CLASSIFICATION_META,
  DOC_STATUS_META,
  DOCUMENT_CATEGORIES,
  DOC_STATUS_OPTIONS,
  CLASSIFICATION_OPTIONS,
  EXPIRY_WINDOW_OPTIONS,
  getExpiryInfo,
  type DocumentSummary,
  type ExpiryWindow,
} from "@/lib/data/documents";
import { formatDate } from "@/lib/format";
import type { DocumentRecord } from "@/lib/data/types";

export type DocumentDirectoryProps = {
  documents: DocumentRecord[];
  entityNames: Record<string, string>;
  assetNames: Record<string, string>;
  asOf: string;
  summary: DocumentSummary;
  onOpenDoc: (id: string, el: HTMLElement | null) => void;
};

const SAVED_VIEWS: { key: string; label: string; status: string; count: (s: DocumentSummary) => number }[] = [
  { key: "expiring", label: "Expiring soon", status: "expiring_soon", count: (s) => s.expiringSoon },
  { key: "expired", label: "Expired", status: "expired", count: (s) => s.expired },
  { key: "review", label: "In review", status: "in_review", count: (s) => s.inReview },
  { key: "archived", label: "Archived", status: "archived", count: (s) => s.archived },
];

export function DocumentDirectory({
  documents,
  entityNames,
  assetNames,
  asOf,
  summary,
  onOpenDoc,
}: DocumentDirectoryProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [entityId, setEntityId] = useState("");
  const [status, setStatus] = useState("");
  const [classification, setClassification] = useState("");
  const [expiryWindow, setExpiryWindow] = useState<ExpiryWindow>("");

  const entityOptions = useMemo(() => {
    const ids = Array.from(new Set(documents.map((d) => d.entityId)));
    return ids
      .map((id) => ({ id, name: entityNames[id] ?? id }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [documents, entityNames]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (category && d.category !== category) return false;
      if (entityId && d.entityId !== entityId) return false;
      if (status && d.status !== status) return false;
      if (classification && d.classification !== classification) return false;
      if (expiryWindow) {
        const info = getExpiryInfo(d, asOf);
        if (expiryWindow === "expiring" && !info.expiringSoon) return false;
        if (expiryWindow === "expired" && !info.expired) return false;
        if (expiryWindow === "no_expiry" && d.expiryDate) return false;
      }
      if (q) {
        const hay = `${d.title} ${d.fileName} ${d.type} ${d.category} ${entityNames[d.entityId] ?? ""} ${d.assetId ? assetNames[d.assetId] ?? "" : ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [documents, search, category, entityId, status, classification, expiryWindow, asOf, entityNames, assetNames]);

  const columns = useMemo<ColumnDef<DocumentRecord>[]>(
    () => [
      {
        id: "document",
        header: "Document",
        accessorFn: (d) => d.title,
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-[var(--color-brass-soft)] text-brass-ink">
              <FileText aria-hidden strokeWidth={1.6} className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-label font-medium text-ink-2">{row.original.title}</p>
              <p className="truncate text-[11px] text-faint">
                {row.original.type} · {row.original.fileName}
              </p>
            </div>
          </div>
        ),
      },
      {
        id: "entity",
        header: "Linked entity",
        accessorFn: (d) => entityNames[d.entityId] ?? d.entityId,
        cell: ({ getValue }) => <span className="text-caption text-body">{getValue<string>()}</span>,
      },
      {
        id: "asset",
        header: "Linked asset",
        accessorFn: (d) => (d.assetId ? assetNames[d.assetId] ?? d.assetId : "—"),
        cell: ({ row }) => (
          <span className="text-caption text-muted">
            {row.original.assetId ? assetNames[row.original.assetId] ?? "—" : "—"}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorFn: (d) => d.status,
        cell: ({ row }) => {
          const d = row.original;
          const info = getExpiryInfo(d, asOf);
          return (
            <div className="flex flex-col gap-1">
              <StatusPill tone={DOC_STATUS_META[d.status].tone}>
                {DOC_STATUS_META[d.status].label}
              </StatusPill>
              {info.tone !== "neutral" ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 text-[10.5px]",
                    info.expired ? "text-[color:var(--color-danger-ink)]" : "text-brass-ink",
                  )}
                >
                  {info.expired ? (
                    <AlertTriangle aria-hidden strokeWidth={1.8} className="size-3" />
                  ) : (
                    <Clock aria-hidden strokeWidth={1.8} className="size-3" />
                  )}
                  {info.label}
                </span>
              ) : null}
            </div>
          );
        },
      },
      {
        id: "expiry",
        header: "Expiry",
        accessorFn: (d) => d.expiryDate ?? "",
        cell: ({ row }) => {
          const info = getExpiryInfo(row.original, asOf);
          return (
            <span
              className={cn(
                "whitespace-nowrap text-caption",
                info.expired
                  ? "text-[color:var(--color-danger-ink)]"
                  : info.expiringSoon
                    ? "text-brass-ink"
                    : "text-muted",
              )}
            >
              {row.original.expiryDate ? formatDate(row.original.expiryDate) : "—"}
            </span>
          );
        },
      },
      {
        id: "recorded",
        header: "Recorded",
        accessorFn: (d) => d.recordedDate,
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap text-caption text-muted">{formatDate(getValue<string>())}</span>
        ),
      },
      {
        id: "version",
        header: "Version",
        accessorFn: (d) => d.versionLabel,
        cell: ({ getValue }) => (
          <span className="nums text-caption text-muted">{getValue<string>()}</span>
        ),
      },
      {
        id: "classification",
        header: "Classification",
        accessorFn: (d) => d.classification,
        cell: ({ getValue }) => {
          const c = getValue<DocumentRecord["classification"]>();
          return (
            <StatusPill tone={CLASSIFICATION_META[c].tone} withDot={false}>
              {c}
            </StatusPill>
          );
        },
      },
      {
        id: "actions",
        header: "",
        enableHiding: false,
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Open document ${row.original.title}`}
            data-focus-return={`doc-${row.original.id}`}
            onClick={(e) => onOpenDoc(row.original.id, e.currentTarget)}
            className="text-muted"
          >
            Open
            <ChevronRight aria-hidden strokeWidth={1.8} className="size-3.5" />
          </Button>
        ),
        meta: { align: "right" },
      },
    ],
    [entityNames, assetNames, asOf, onOpenDoc],
  );

  const activeFilterCount =
    (category ? 1 : 0) +
    (entityId ? 1 : 0) +
    (status ? 1 : 0) +
    (classification ? 1 : 0) +
    (expiryWindow ? 1 : 0) +
    (search ? 1 : 0);

  function resetFilters() {
    setSearch("");
    setCategory("");
    setEntityId("");
    setStatus("");
    setClassification("");
    setExpiryWindow("");
  }

  return (
    <div>
      {/* Summary + saved views */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <SummaryTile label="Total records" value={summary.total} />
        <SummaryTile label="Current" value={summary.current} tone="positive" />
        <SummaryTile label="Expiring soon" value={summary.expiringSoon} tone="warning" />
        <SummaryTile label="Expired" value={summary.expired} tone="danger" />
        <SummaryTile label="In review" value={summary.inReview} tone="info" />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-faint">
          Saved views
        </span>
        {SAVED_VIEWS.map((v) => {
          const active = status === v.status;
          return (
            <button
              key={v.key}
              type="button"
              aria-pressed={active}
              onClick={() => setStatus(active ? "" : v.status)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-1",
                active
                  ? "border-forest bg-forest text-[color:var(--color-surface)]"
                  : "border-line bg-surface text-muted hover:text-ink-2",
              )}
            >
              {v.label}
              <span className="nums opacity-80">{v.count(summary)}</span>
            </button>
          );
        })}
        {activeFilterCount > 0 ? (
          <Button variant="ghost" size="sm" onClick={resetFilters} className="ml-1">
            <RotateCcw aria-hidden strokeWidth={1.8} />
            Reset
          </Button>
        ) : null}
      </div>

      <DataTable
        data={filtered}
        totalCount={documents.length}
        columns={columns}
        getRowId={(d) => d.id}
        countNoun="documents"
        minTableWidth={920}
        columnVisibilityOptions={[
          { id: "asset", label: "Linked asset" },
          { id: "recorded", label: "Recorded date" },
          { id: "version", label: "Version" },
          { id: "classification", label: "Classification" },
          { id: "expiry", label: "Expiry" },
        ]}
        initialColumnVisibility={{ asset: false, recorded: false }}
        toolbar={
          <>
            <div className="relative flex-1 sm:max-w-xs">
              <Search
                aria-hidden
                strokeWidth={1.7}
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint"
              />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, file, entity or asset…"
                aria-label="Search documents"
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Filter by category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 w-auto min-w-[8rem] text-caption"
              >
                <option value="">All categories</option>
                {DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Filter by entity"
                value={entityId}
                onChange={(e) => setEntityId(e.target.value)}
                className="h-9 w-auto min-w-[8.5rem] text-caption"
              >
                <option value="">All entities</option>
                {entityOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Filter by status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="h-9 w-auto min-w-[8rem] text-caption"
              >
                {DOC_STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Filter by classification"
                value={classification}
                onChange={(e) => setClassification(e.target.value)}
                className="h-9 w-auto min-w-[9rem] text-caption"
              >
                {CLASSIFICATION_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Filter by expiry window"
                value={expiryWindow}
                onChange={(e) => setExpiryWindow(e.target.value as ExpiryWindow)}
                className="h-9 w-auto min-w-[9rem] text-caption"
              >
                {EXPIRY_WINDOW_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>
          </>
        }
        emptyState={
          <EmptyState
            icon={<Search strokeWidth={1.6} className="size-5" />}
            title="No documents match these filters"
            description="Try a different search term, or clear the active filters and saved views to see the full vault."
            action={
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            }
          />
        }
      />
    </div>
  );
}

function SummaryTile({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: number;
  tone?: "neutral" | "positive" | "warning" | "danger" | "info";
}) {
  const dot =
    tone === "positive"
      ? "bg-[#4f7a5e]"
      : tone === "warning"
        ? "bg-[#9a7c43]"
        : tone === "danger"
          ? "bg-[#a85e52]"
          : tone === "info"
            ? "bg-[#547485]"
            : "bg-faint";
  return (
    <div className="rounded-md border border-line bg-surface px-3 py-2.5">
      <div className="flex items-center gap-1.5">
        <span aria-hidden className={cn("size-1.5 rounded-full", dot)} />
        <p className="text-[10.5px] font-medium uppercase tracking-wide text-faint">{label}</p>
      </div>
      <p className="mt-1 font-display text-[1.35rem] leading-none text-ink nums">{value}</p>
    </div>
  );
}
