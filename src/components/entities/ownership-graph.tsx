"use client";

import { useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  ReactFlow,
} from "@xyflow/react";
import { OwnershipNode, type OwnershipFlowNode, type OwnershipNodeData } from "./ownership-node";
import { OwnershipEdge, type OwnershipFlowEdge } from "./ownership-edge";
import { PRINCIPAL_PARTY_ID, type OwnershipGraph } from "@/lib/data/ownership";

const nodeTypes = { ownership: OwnershipNode };
const edgeTypes = { ownership: OwnershipEdge };

/**
 * Compute the set of edge ids on the ownership path from the principal to the
 * selected entity (BFS over directed edges). Used to emphasise the path.
 */
function pathEdgeIds(graph: OwnershipGraph, targetId: string | null): Set<string> {
  const result = new Set<string>();
  if (!targetId) return result;
  const bySource = new Map<string, typeof graph.edges>();
  for (const e of graph.edges) {
    const list = bySource.get(e.source) ?? [];
    list.push(e);
    bySource.set(e.source, list);
  }
  // BFS storing the path of edges.
  const queue: { node: string; edges: string[] }[] = [
    { node: PRINCIPAL_PARTY_ID, edges: [] },
  ];
  const seen = new Set<string>();
  while (queue.length > 0) {
    const { node, edges } = queue.shift()!;
    if (node === targetId) {
      edges.forEach((id) => result.add(id));
      return result;
    }
    if (seen.has(node)) continue;
    seen.add(node);
    for (const e of bySource.get(node) ?? []) {
      queue.push({ node: e.target, edges: [...edges, e.id] });
    }
  }
  return result;
}

export function OwnershipGraphView({
  graph,
  selectedId,
  onSelectNode,
  onOpenDetail,
}: {
  graph: OwnershipGraph;
  selectedId: string | null;
  onSelectNode: (id: string | null) => void;
  onOpenDetail: (id: string) => void;
}) {
  const emphasizedEdges = useMemo(
    () => pathEdgeIds(graph, selectedId),
    [graph, selectedId],
  );

  const nodes = useMemo<OwnershipFlowNode[]>(
    () =>
      graph.nodes.map((n) => ({
        id: n.id,
        type: "ownership" as const,
        position: n.position,
        data: n as OwnershipNodeData,
        selected: n.id === selectedId,
        draggable: false,
        connectable: false,
        // Keep nodes focusable/keyboard navigable (a11y).
        focusable: true,
        ariaLabel: `${n.kind === "party" ? "Owner" : "Entity"} ${n.label}, ${n.sublabel}${n.jurisdiction ? `, ${n.jurisdiction}` : ""}`,
      })),
    [graph.nodes, selectedId],
  );

  const edges = useMemo<OwnershipFlowEdge[]>(
    () =>
      graph.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        type: "ownership" as const,
        data: {
          directPercent: e.directPercent,
          relationshipLabel: e.relationshipLabel,
          emphasis: emphasizedEdges.has(e.id),
          ariaLabel: e.ariaLabel,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 14,
          height: 14,
          color: emphasizedEdges.has(e.id)
            ? "var(--color-forest)"
            : "var(--color-line-strong)",
        },
        focusable: true,
        ariaLabel: e.ariaLabel,
      })),
    [graph.edges, emphasizedEdges],
  );

  return (
    <div className="relative">
      <div
        className="h-[520px] w-full overflow-hidden rounded-lg border border-line bg-[var(--color-surface-soft)]/40"
        role="group"
        aria-label="Ownership structure graph. Use the list view for an equivalent, fully accessible table. Select a node to view entity details."
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodeClick={(_, node) => onSelectNode(node.id)}
          onNodeDoubleClick={(_, node) => {
            if (node.data && (node.data as { kind?: string }).kind === "entity") {
              onOpenDetail(node.id);
            }
          }}
          onPaneClick={() => onSelectNode(null)}
          fitView
          fitViewOptions={{ padding: 0.18, maxZoom: 1 }}
          minZoom={0.3}
          maxZoom={1.6}
          nodesDraggable={false}
          nodesConnectable={false}
          edgesFocusable
          nodesFocusable
          elementsSelectable
          proOptions={{ hideAttribution: false }}
          className="[--xy-edge-stroke:var(--color-line-strong)]"
        >
          <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="#d8d5ca" />
          <Controls
            showInteractive={false}
            className="!rounded-md !border !border-line !bg-surface !shadow-sm"
          />
        </ReactFlow>
      </div>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-md border border-line bg-surface px-3 py-2 text-[11px] text-muted">
        <span className="font-semibold text-ink-2">Legend</span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-sm bg-forest" /> Principal
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-sm border border-line bg-surface" /> Legal entity
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-sm border border-[var(--color-brass-soft)] bg-[var(--color-brass-soft)]" /> Individual owner
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-0.5 w-4 bg-[var(--color-line-strong)]" /> Direct %
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-0.5 w-4 bg-forest" /> Selected path
        </span>
      </div>
    </div>
  );
}
