"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Building2, GitBranch, List, Network, Table2 } from "lucide-react";
import { SegmentedControl } from "@/components/ui/segmented";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/badge";
import { EntityDirectory } from "./entity-directory";
import { OwnershipGraphView } from "./ownership-graph";
import { OwnershipList } from "./ownership-list";
import { EntityDetailPanel, type EntityDetailData } from "./entity-detail-panel";
import type { EntityRow } from "@/lib/data/entities";
import type { OwnershipGraph, OwnershipListRow } from "@/lib/data/ownership";

type View = "directory" | "ownership";
type OwnershipView = "graph" | "list";

/** Hydration-safe media query (server snapshot = false → graph default). */
function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export type EntitiesWorkspaceProps = {
  rows: EntityRow[];
  typeOptions: string[];
  jurisdictionOptions: string[];
  graph: OwnershipGraph;
  list: OwnershipListRow[];
  details: Record<string, EntityDetailData>;
};

export function EntitiesWorkspace({
  rows,
  typeOptions,
  jurisdictionOptions,
  graph,
  list,
  details,
}: EntitiesWorkspaceProps) {
  const [view, setView] = useState<View>("directory");
  const [ownershipOverride, setOwnershipOverride] = useState<OwnershipView | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const returnFocusIdRef = useRef<string | null>(null);

  // Default the ownership view to the accessible list on narrow screens, while
  // still letting the user opt into the graph (contained canvas) if desired.
  const isNarrow = useMediaQuery("(max-width: 1023px)");
  const effectiveOwnershipView: OwnershipView =
    ownershipOverride ?? (isNarrow ? "list" : "graph");

  const selectedNode = useMemo(
    () => graph.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [graph.nodes, selectedNodeId],
  );

  function openDetail(id: string, el: HTMLElement | null = null) {
    returnFocusIdRef.current = el?.getAttribute("data-focus-return") ?? null;
    setDetailId(id);
    setOpen(true);
  }

  function handleOpenChange(o: boolean) {
    setOpen(o);
    if (!o) setDetailId(null);
  }

  // Restore focus to the opening trigger after the sheet closes. The trigger DOM
  // node can be re-created by table re-renders, so we re-query it by its stable
  // data attribute and retry past Radix's own close-focus (which targets <body>).
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) {
      const id = returnFocusIdRef.current;
      if (id) {
        const timers = [0, 120, 300, 500].map((ms) =>
          setTimeout(() => {
            const el = document.querySelector<HTMLElement>(
              `[data-focus-return="${id}"]`,
            );
            if (el && document.activeElement !== el) el.focus();
          }, ms),
        );
        return () => timers.forEach(clearTimeout);
      }
    }
    wasOpen.current = open;
  }, [open]);

  const activeCount = rows.filter((r) => r.status === "active").length;
  const jurisdictionCount = new Set(rows.map((r) => r.jurisdiction)).size;

  return (
    <div>
      {/* Summary + view switch */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-caption text-muted">
          <span>
            <span className="font-semibold text-ink-2 nums">{rows.length}</span> legal entities
          </span>
          <span className="hidden h-3 w-px bg-line sm:inline-block" />
          <span>
            <span className="font-semibold text-ink-2 nums">{activeCount}</span> active
          </span>
          <span className="hidden h-3 w-px bg-line sm:inline-block" />
          <span>
            <span className="font-semibold text-ink-2 nums">{jurisdictionCount}</span> jurisdictions
          </span>
        </div>
        <SegmentedControl<View>
          ariaLabel="Select entity workspace view"
          value={view}
          onChange={setView}
          options={[
            { value: "directory", label: "Directory", icon: <Table2 /> },
            { value: "ownership", label: "Ownership", icon: <Network /> },
          ]}
        />
      </div>

      {view === "directory" ? (
        <EntityDirectory
          rows={rows}
          typeOptions={typeOptions}
          jurisdictionOptions={jurisdictionOptions}
          onOpenEntity={openDetail}
        />
      ) : (
        <div>
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-2xl text-caption text-faint text-pretty">
              Arrows point from an owner to the entity it holds. Percentages are{" "}
              <strong className="font-semibold text-muted">direct holdings</strong> and are not
              additive across unrelated shareholders. Select a node to trace the principal&apos;s path.
            </p>
            <SegmentedControl<OwnershipView>
              ariaLabel="Select ownership presentation"
              value={effectiveOwnershipView}
              onChange={setOwnershipOverride}
              options={[
                { value: "graph", label: "Graph", icon: <GitBranch /> },
                { value: "list", label: "List", icon: <List /> },
              ]}
            />
          </div>

          {effectiveOwnershipView === "graph" ? (
            <div>
              <OwnershipGraphView
                graph={graph}
                selectedId={selectedNodeId}
                onSelectNode={setSelectedNodeId}
                onOpenDetail={openDetail}
              />
              <SelectedNodePanel
                node={selectedNode}
                onOpenDetail={openDetail}
              />
            </div>
          ) : (
            <OwnershipList rows={list} />
          )}
        </div>
      )}

      <EntityDetailPanel
        data={detailId ? details[detailId] ?? null : null}
        open={open}
        onOpenChange={handleOpenChange}
      />
    </div>
  );
}

function SelectedNodePanel({
  node,
  onOpenDetail,
}: {
  node: OwnershipGraph["nodes"][number] | null;
  onOpenDetail: (id: string, el: HTMLElement | null) => void;
}) {
  if (!node) {
    return (
      <p className="mt-2 rounded-md border border-dashed border-line bg-surface/60 px-3 py-2 text-[11px] text-faint">
        Select a node in the graph to see a contextual summary and open full details.
      </p>
    );
  }
  const isEntity = node.kind === "entity";
  return (
    <div className="mt-2 flex flex-col gap-2 rounded-md border border-line bg-surface px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-md bg-surface-sunken text-[color:var(--color-forest-soft)]">
          <Building2 aria-hidden strokeWidth={1.6} className="size-4" />
        </span>
        <div>
          <p className="text-label font-semibold text-ink-2">{node.label}</p>
          <p className="text-[11px] text-faint">
            {node.sublabel}
            {node.jurisdiction ? ` · ${node.jurisdiction}` : ""}
          </p>
        </div>
        {node.status ? (
          <StatusPill tone={node.status === "active" ? "positive" : "neutral"} withDot={false} className="ml-1">
            {node.status === "active" ? "Active" : "Dormant"}
          </StatusPill>
        ) : null}
      </div>
      {isEntity ? (
        <Button
          variant="secondary"
          size="sm"
          data-focus-return={`graph-${node.id}`}
          onClick={(e) => onOpenDetail(node.id, e.currentTarget)}
        >
          Open full details
        </Button>
      ) : (
        <span className="text-[11px] text-faint">Individual owner party</span>
      )}
    </div>
  );
}
