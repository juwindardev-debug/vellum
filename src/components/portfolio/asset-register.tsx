"use client";

import { useMemo, useState } from "react";
import { useEffect, useRef } from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  Columns3,
  Gem,
  Landmark,
  LayoutGrid,
  RotateCcw,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { StatusPill } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { SyntheticNotice } from "@/components/ui/synthetic-notice";
import { AssetDetailPanel } from "@/components/portfolio/asset-detail-panel";
import {
  formatCurrencyCompact,
  formatDate,
} from "@/lib/format";
import { VERIFICATION_META } from "@/lib/data/selectors";
import type { Asset, AssetCategory, VerificationStatus } from "@/lib/data/types";

export type AssetRegisterProps = {
  assets: Asset[];
  entities: { id: string; name: string }[];
};

const CATEGORY_ICON: Record<AssetCategory, typeof Landmark> = {
  "Real estate": Building2,
  "Business holding": Landmark,
  "Private investment": LayoutGrid,
  "Cash & deposits": Coins,
  Collectibles: Gem,
};

const VERIFICATION_OPTIONS: { value: VerificationStatus | ""; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "verified", label: "Verified" },
  { value: "needs_review", label: "Needs review" },
  { value: "stale", label: "Stale" },
];

/** Columns that can be toggled via the visibility menu. */
const TOGGLEABLE = [
  { id: "category", label: "Category" },
  { id: "currency", label: "Currency" },
  { id: "valuationDate", label: "Valuation date" },
  { id: "ownership", label: "Ownership" },
  { id: "source", label: "Valuation source" },
] as const;

export function AssetRegister({ assets, entities }: AssetRegisterProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [entityId, setEntityId] = useState("");
  const [verification, setVerification] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    // Secondary columns are hidden by default to keep the register readable at
    // desktop width; all remain available via the Columns control and are shown
    // in full on the asset detail panel.
    source: false,
    currency: false,
    ownership: false,
  });
  const [selected, setSelected] = useState<Asset | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  // Restore focus to the row's "Details" trigger when the panel closes.
  function openDetail(asset: Asset, el: HTMLElement | null) {
    triggerRef.current = el;
    setSelected(asset);
  }
  function handlePanelOpenChange(o: boolean) {
    if (!o) {
      setSelected(null);
      // Defer until the dialog has unmounted/returned focus.
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }

  const entityName = useMemo(() => {
    const map = new Map(entities.map((e) => [e.id, e.name]));
    return (id: string) => map.get(id) ?? "—";
  }, [entities]);

  const categories = useMemo(
    () => Array.from(new Set(assets.map((a) => a.category))).sort(),
    [assets],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (category && a.category !== category) return false;
      if (entityId && a.entityId !== entityId) return false;
      if (verification && a.verification !== verification) return false;
      if (q) {
        const hay = `${a.name} ${a.category} ${entityName(a.entityId)} ${a.location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [assets, category, entityId, verification, search, entityName]);

  const columns = useMemo<ColumnDef<Asset>[]>(() => {
    return [
      {
        id: "asset",
        header: "Asset",
        accessorFn: (row) => row.name,
        enableHiding: false,
        cell: ({ row }) => {
          const a = row.original;
          const Icon = CATEGORY_ICON[a.category];
          return (
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-surface-sunken text-[color:var(--color-forest-soft)]">
                <Icon aria-hidden strokeWidth={1.6} className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-label font-medium text-ink-2">{a.name}</p>
                <p className="text-[11px] text-faint">{a.location}</p>
              </div>
            </div>
          );
        },
      },
      {
        id: "entity",
        header: "Owning entity",
        accessorFn: (row) => entityName(row.entityId),
        cell: ({ getValue }) => (
          <span className="text-caption text-body">{getValue<string>()}</span>
        ),
      },
      {
        id: "category",
        header: "Category",
        accessorFn: (row) => row.category,
        cell: ({ getValue }) => (
          <span className="text-caption text-muted">{getValue<string>()}</span>
        ),
      },
      {
        id: "reportedValue",
        header: "Reported value",
        accessorFn: (row) => row.reportedValue,
        sortingFn: "basic",
        cell: ({ row }) => (
          <span className="nums font-medium text-ink-2">
            {formatCurrencyCompact(
              row.original.reportedValue,
              row.original.currency === "IDR" ? "Rp" : row.original.currency,
            )}
          </span>
        ),
        meta: { align: "right" },
      },
      {
        id: "currency",
        header: "Currency",
        accessorFn: (row) => row.currency,
        cell: ({ getValue }) => (
          <span className="text-caption text-muted nums">{getValue<string>()}</span>
        ),
      },
      {
        id: "valuationDate",
        header: "Valuation date",
        accessorFn: (row) => row.valuationDate,
        cell: ({ getValue }) => (
          <span className="text-caption text-muted whitespace-nowrap">
            {formatDate(getValue<string>())}
          </span>
        ),
      },
      {
        id: "verification",
        header: "Verification",
        accessorFn: (row) => row.verification,
        cell: ({ getValue }) => {
          const v = getValue<VerificationStatus>();
          return <StatusPill tone={VERIFICATION_META[v].tone}>{VERIFICATION_META[v].label}</StatusPill>;
        },
      },
      {
        id: "ownership",
        header: "Ownership",
        accessorFn: (row) => row.ownershipPercent,
        cell: ({ getValue }) => (
          <span className="nums text-caption text-muted">{getValue<number>()}%</span>
        ),
      },
      {
        id: "source",
        header: "Valuation source",
        accessorFn: (row) => row.valuationSource,
        cell: ({ getValue }) => (
          <span className="text-caption text-muted">{getValue<string>()}</span>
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
            onClick={(e) => openDetail(row.original, e.currentTarget)}
            className="text-muted"
          >
            Details
            <ChevronRight aria-hidden strokeWidth={1.8} className="size-3.5" />
          </Button>
        ),
        meta: { align: "right" },
      },
    ];
  }, [entityName]);

  // NOTE: TanStack Table's `useReactTable` returns functions that the React
  // Compiler intentionally skips memoizing (known, expected integration). We
  // are not enabling the React Compiler for this build, so this advisory is
  // informational only; state is kept up to date via explicit React state.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10, pageIndex: 0 } },
    autoResetPageIndex: true,
  });

  const activeFilterCount =
    (category ? 1 : 0) + (entityId ? 1 : 0) + (verification ? 1 : 0) + (search ? 1 : 0);

  function resetFilters() {
    setSearch("");
    setCategory("");
    setEntityId("");
    setVerification("");
    table.setPageIndex(0);
  }

  const { pageIndex, pageSize } = table.getState().pagination;
  const totalRows = filtered.length;
  const firstRow = totalRows === 0 ? 0 : pageIndex * pageSize + 1;
  const lastRow = Math.min((pageIndex + 1) * pageSize, totalRows);

  return (
    <div>
      <Card className="overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-xs">
              <Search
                aria-hidden
                strokeWidth={1.7}
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint"
              />
              <Input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  table.setPageIndex(0);
                }}
                placeholder="Search assets, entities or locations…"
                aria-label="Search assets"
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Filter by category"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  table.setPageIndex(0);
                }}
                className="h-9 w-auto min-w-[9rem] text-caption"
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Filter by entity"
                value={entityId}
                onChange={(e) => {
                  setEntityId(e.target.value);
                  table.setPageIndex(0);
                }}
                className="h-9 w-auto min-w-[9rem] text-caption"
              >
                <option value="">All entities</option>
                {entities.map((en) => (
                  <option key={en.id} value={en.id}>
                    {en.name}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Filter by verification status"
                value={verification}
                onChange={(e) => {
                  setVerification(e.target.value);
                  table.setPageIndex(0);
                }}
                className="h-9 w-auto min-w-[8.5rem] text-caption"
              >
                {VERIFICATION_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
              {activeFilterCount > 0 ? (
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  <RotateCcw aria-hidden strokeWidth={1.8} />
                  Reset
                </Button>
              ) : null}
            </div>
          </div>

          {/* Column visibility */}
          <div className="flex items-center justify-between gap-2 xl:justify-end">
            <span className="text-caption text-faint">
              <span className="font-medium text-body nums">{totalRows}</span> of{" "}
              <span className="nums">{assets.length}</span> assets
            </span>
            <div className="relative">
              <ColumnVisibilityMenu
                columns={TOGGLEABLE}
                visibility={columnVisibility}
                onToggle={(id, visible) =>
                  setColumnVisibility((prev) => ({ ...prev, [id]: visible }))
                }
              />
            </div>
          </div>
        </div>

        {/* Table */}
        {totalRows === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<Search strokeWidth={1.6} className="size-5" />}
              title="No assets match these filters"
              description="Try a different search term, or clear the active filters to see the full register."
              action={
                <Button variant="secondary" size="sm" onClick={resetFilters}>
                  Clear filters
                </Button>
              }
            />
          </div>
        ) : (
          <div className="scroll-slim overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id} className="bg-surface-sunken">
                    {hg.headers.map((header) => {
                      const align =
                        (header.column.columnDef.meta as { align?: string } | undefined)
                          ?.align === "right"
                          ? "text-right"
                          : "text-left";
                      const canSort = header.column.getCanSort();
                      const sortDir = header.column.getIsSorted();
                      return (
                        <th
                          key={header.id}
                          scope="col"
                          aria-sort={
                            sortDir === "asc"
                              ? "ascending"
                              : sortDir === "desc"
                                ? "descending"
                                : "none"
                          }
                          className={`whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted ${align}`}
                        >
                          {canSort ? (
                            <button
                              type="button"
                              onClick={header.column.getToggleSortingHandler()}
                              className={`inline-flex items-center gap-1 rounded-sm hover:text-ink-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 ${align === "text-right" ? "flex-row-reverse" : ""}`}
                            >
                              {flexRender(header.column.columnDef.header, header.getContext())}
                              {sortDir === "asc" ? (
                                <ArrowUp aria-hidden strokeWidth={2} className="size-3" />
                              ) : sortDir === "desc" ? (
                                <ArrowDown aria-hidden strokeWidth={2} className="size-3" />
                              ) : (
                                <ArrowUpDown aria-hidden strokeWidth={2} className="size-3 opacity-40" />
                              )}
                            </button>
                          ) : (
                            flexRender(header.column.columnDef.header, header.getContext())
                          )}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-line transition-colors last:border-b-0 hover:bg-surface-soft/70"
                  >
                    {row.getVisibleCells().map((cell) => {
                      const align =
                        (cell.column.columnDef.meta as { align?: string } | undefined)
                          ?.align === "right"
                          ? "text-right"
                          : "text-left";
                      return (
                        <td key={cell.id} className={`px-4 py-2.5 ${align}`}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination footer */}
        {totalRows > 0 ? (
          <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 text-caption text-faint">
              <span>
                Showing{" "}
                <span className="font-medium text-body nums">{firstRow}</span>–
                <span className="font-medium text-body nums">{lastRow}</span> of{" "}
                <span className="font-medium text-body nums">{totalRows}</span>
              </span>
              <span className="hidden h-3 w-px bg-line sm:inline-block" />
              <label className="hidden items-center gap-1.5 sm:inline-flex">
                Rows
                <Select
                  aria-label="Rows per page"
                  value={String(pageSize)}
                  onChange={(e) => table.setPageSize(Number(e.target.value))}
                  className="h-7 w-auto py-0 text-[11px]"
                >
                  {[10, 20, 30].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </Select>
              </label>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-caption text-faint">
                Page{" "}
                <span className="font-medium text-body nums">{pageIndex + 1}</span>{" "}
                of{" "}
                <span className="nums">{Math.max(1, table.getPageCount())}</span>
              </span>
              <Button
                variant="secondary"
                size="icon-sm"
                aria-label="Previous page"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <ChevronLeft aria-hidden strokeWidth={1.8} />
              </Button>
              <Button
                variant="secondary"
                size="icon-sm"
                aria-label="Next page"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <ChevronRight aria-hidden strokeWidth={1.8} />
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      <div className="mt-3 flex items-center justify-between gap-2 text-caption text-faint">
        <SyntheticNotice />
        <span>Register snapshot · illustrative records</span>
      </div>

      <AssetDetailPanel
        asset={selected}
        entityName={selected ? entityName(selected.entityId) : ""}
        open={selected !== null}
        onOpenChange={handlePanelOpenChange}
      />
    </div>
  );
}

/** Lightweight, accessible column-visibility dropdown. */
function ColumnVisibilityMenu({
  columns,
  visibility,
  onToggle,
}: {
  columns: readonly { id: string; label: string }[];
  visibility: VisibilityState;
  onToggle: (id: string, visible: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Close on Escape, restore focus to the trigger, and close on outside click.
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    function onPointerDown(e: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <Button
        variant="secondary"
        size="sm"
        aria-haspopup="true"
        aria-expanded={open}
        ref={triggerRef}
        onClick={() => setOpen((o) => !o)}
      >
        <Columns3 aria-hidden strokeWidth={1.8} />
        Columns
        <ChevronDown aria-hidden strokeWidth={1.8} className="size-3.5" />
      </Button>
      {open ? (
        <>
          <div
            className="fixed inset-0 z-[var(--z-overlay)]"
            aria-hidden
            onClick={() => setOpen(false)}
          />
          <div
            role="group"
            aria-label="Toggle columns"
            className="absolute right-0 z-[var(--z-drawer)] mt-1 w-52 rounded-md border border-line bg-surface p-1.5 shadow-lg"
          >
            <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wide text-faint">
              Visible columns
            </p>
            {columns.map((col) => {
              const checked = visibility[col.id] !== false;
              return (
                <label
                  key={col.id}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-label text-body hover:bg-surface-soft"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => onToggle(col.id, e.target.checked)}
                    className="size-4 rounded-[5px] border border-line-strong accent-forest"
                  />
                  {col.label}
                </label>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
}
