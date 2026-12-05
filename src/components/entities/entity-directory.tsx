"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ChevronRight, Network, RotateCcw, Search } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { StatusPill } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { formatDate } from "@/lib/format";
import type { EntityRow } from "@/lib/data/entities";

export type EntityDirectoryProps = {
  rows: EntityRow[];
  typeOptions: string[];
  jurisdictionOptions: string[];
  onOpenEntity: (id: string, el: HTMLElement | null) => void;
};

export function EntityDirectory({
  rows,
  typeOptions,
  jurisdictionOptions,
  onOpenEntity,
}: EntityDirectoryProps) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [status, setStatus] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (type && r.type !== type) return false;
      if (jurisdiction && r.jurisdiction !== jurisdiction) return false;
      if (status && r.status !== status) return false;
      if (q) {
        const hay = `${r.name} ${r.legalName} ${r.type} ${r.jurisdiction} ${r.registrationRef}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, search, type, jurisdiction, status]);

  const columns = useMemo<ColumnDef<EntityRow>[]>(
    () => [
      {
        id: "entity",
        header: "Entity",
        accessorFn: (r) => r.name,
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-surface-sunken text-[color:var(--color-forest-soft)]">
              <Network aria-hidden strokeWidth={1.6} className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-label font-medium text-ink-2">{row.original.name}</p>
              <p className="truncate text-[11px] text-faint">{row.original.legalName}</p>
            </div>
          </div>
        ),
      },
      {
        id: "type",
        header: "Type",
        accessorFn: (r) => r.type,
        cell: ({ getValue }) => <span className="text-caption text-muted">{getValue<string>()}</span>,
      },
      {
        id: "jurisdiction",
        header: "Jurisdiction",
        accessorFn: (r) => r.jurisdiction,
        cell: ({ getValue }) => <span className="text-caption text-muted">{getValue<string>()}</span>,
      },
      {
        id: "context",
        header: "Direct parent / ownership",
        accessorFn: (r) => r.directParentName ?? "",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate text-caption text-body">
              {row.original.directParentName ?? "Principal (root)"}
            </p>
            <p className="text-[11px] text-faint">{row.original.ownershipContext}</p>
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorFn: (r) => r.status,
        cell: ({ getValue }) => {
          const s = getValue<string>();
          return (
            <StatusPill tone={s === "active" ? "positive" : "neutral"} withDot={false}>
              {s === "active" ? "Active" : "Dormant"}
            </StatusPill>
          );
        },
      },
      {
        id: "updatedAt",
        header: "Last updated",
        accessorFn: (r) => r.updatedAt,
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap text-caption text-muted">{formatDate(getValue<string>())}</span>
        ),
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
            aria-label={`View details for ${row.original.name}`}
            data-focus-return={`entity-${row.original.id}`}
            onClick={(e) => onOpenEntity(row.original.id, e.currentTarget)}
            className="text-muted"
          >
            Details
            <ChevronRight aria-hidden strokeWidth={1.8} className="size-3.5" />
          </Button>
        ),
        meta: { align: "right" },
      },
    ],
    [onOpenEntity],
  );

  const activeFilterCount =
    (type ? 1 : 0) + (jurisdiction ? 1 : 0) + (status ? 1 : 0) + (search ? 1 : 0);

  function resetFilters() {
    setSearch("");
    setType("");
    setJurisdiction("");
    setStatus("");
  }

  return (
    <DataTable
      data={filtered}
      totalCount={rows.length}
      columns={columns}
      getRowId={(r) => r.id}
      countNoun="entities"
      columnVisibilityOptions={[
        { id: "type", label: "Type" },
        { id: "jurisdiction", label: "Jurisdiction" },
        { id: "context", label: "Ownership context" },
        { id: "updatedAt", label: "Last updated" },
      ]}
      minTableWidth={760}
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
              placeholder="Search name, jurisdiction or registration…"
              aria-label="Search entities"
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filter by entity type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="h-9 w-auto min-w-[8.5rem] text-caption"
            >
              <option value="">All types</option>
              {typeOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter by jurisdiction"
              value={jurisdiction}
              onChange={(e) => setJurisdiction(e.target.value)}
              className="h-9 w-auto min-w-[8.5rem] text-caption"
            >
              <option value="">All jurisdictions</option>
              {jurisdictionOptions.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-9 w-auto min-w-[7.5rem] text-caption"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="dormant">Dormant</option>
            </Select>
            {activeFilterCount > 0 ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw aria-hidden strokeWidth={1.8} />
                Reset
              </Button>
            ) : null}
          </div>
        </>
      }
      emptyState={
        <EmptyState
          icon={<Search strokeWidth={1.6} className="size-5" />}
          title="No entities match these filters"
          description="Try a different search term, or clear the active filters to see the full entity directory."
          action={
            <Button variant="secondary" size="sm" onClick={resetFilters}>
              Clear filters
            </Button>
          }
        />
      }
    />
  );
}
