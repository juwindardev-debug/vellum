"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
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
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { cn } from "@/lib/utils";

export type ColumnVisibilityOption = { id: string; label: string };

export type DataTableProps<T> = {
  columns: ColumnDef<T>[];
  /** Already-filtered rows. */
  data: T[];
  /** Total before filtering (for the "x of y" count). */
  totalCount: number;
  getRowId: (row: T) => string;
  /** Toolbar content (search + filters), rendered above the table. */
  toolbar?: ReactNode;
  /** Trailing count label, e.g. "entities". */
  countNoun: string;
  /** Column-visibility toggles. Omit to hide the Columns control. */
  columnVisibilityOptions?: ColumnVisibilityOption[];
  initialColumnVisibility?: VisibilityState;
  /** Shown when there are no rows. */
  emptyState: ReactNode;
  pageSizeOptions?: number[];
  /** Minimum table width so the contained horizontal scroll is intentional. */
  minTableWidth?: number;
  className?: string;
};

/**
 * DataTable — a reusable, accessible table shell built on TanStack Table v8.
 * Owns sorting, pagination, column visibility and the empty state; the parent
 * owns domain filters (passed pre-filtered via `data`) and supplies `toolbar`.
 */
export function DataTable<T>({
  columns,
  data,
  totalCount,
  getRowId,
  toolbar,
  countNoun,
  columnVisibilityOptions,
  initialColumnVisibility,
  emptyState,
  pageSizeOptions = [10, 20, 30],
  minTableWidth = 820,
  className,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
    initialColumnVisibility ?? {},
  );

  // NOTE: TanStack Table's `useReactTable` returns functions the React Compiler
  // intentionally skips memoizing (known integration; compiler not enabled).
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowId,
    initialState: { pagination: { pageSize: 10, pageIndex: 0 } },
    autoResetPageIndex: true,
  });

  const { pageIndex, pageSize } = table.getState().pagination;
  const totalRows = data.length;
  const firstRow = totalRows === 0 ? 0 : pageIndex * pageSize + 1;
  const lastRow = Math.min((pageIndex + 1) * pageSize, totalRows);

  return (
    <div className={className}>
      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            {toolbar}
          </div>
          <div className="flex items-center justify-between gap-2 xl:justify-end">
            <span className="text-caption text-faint">
              <span className="font-medium text-body nums">{totalRows}</span> of{" "}
              <span className="nums">{totalCount}</span> {countNoun}
            </span>
            {columnVisibilityOptions ? (
              <ColumnVisibilityMenu
                columns={columnVisibilityOptions}
                visibility={columnVisibility}
                onToggle={(id, visible) =>
                  setColumnVisibility((prev) => ({ ...prev, [id]: visible }))
                }
              />
            ) : null}
          </div>
        </div>

        {/* Table / empty */}
        {totalRows === 0 ? (
          <div className="p-4">{emptyState}</div>
        ) : (
          <div className="scroll-slim overflow-x-auto">
            <table
              className="w-full border-collapse text-left"
              style={{ minWidth: minTableWidth }}
            >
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
                          className={cn(
                            "whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted",
                            align,
                          )}
                        >
                          {canSort ? (
                            <button
                              type="button"
                              onClick={header.column.getToggleSortingHandler()}
                              className={cn(
                                "inline-flex items-center gap-1 rounded-sm hover:text-ink-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2",
                                align === "text-right" && "flex-row-reverse",
                              )}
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
                        <td key={cell.id} className={cn("px-4 py-2.5", align)}>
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

        {/* Pagination */}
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
                  {pageSizeOptions.map((n) => (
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
                of <span className="nums">{Math.max(1, table.getPageCount())}</span>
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
      </div>
    </div>
  );
}

/** Accessible column-visibility dropdown. */
function ColumnVisibilityMenu({
  columns,
  visibility,
  onToggle,
}: {
  columns: ColumnVisibilityOption[];
  visibility: VisibilityState;
  onToggle: (id: string, visible: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    function onPointerDown(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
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
