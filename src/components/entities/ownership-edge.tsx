"use client";

import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
  type Edge,
} from "@xyflow/react";
import { cn } from "@/lib/utils";

export type OwnershipEdgeData = {
  directPercent: number;
  relationshipLabel: string;
  /** Emphasised when part of the selected node's ownership path. */
  emphasis?: boolean;
  /** Accessible description for the edge. */
  ariaLabel: string;
} & Record<string, unknown>;
export type OwnershipFlowEdge = Edge<OwnershipEdgeData, "ownership">;

/**
 * OwnershipEdge — an orthogonal (org-chart style) edge labelled with the DIRECT
 * percentage. Read-only: no reconnection handles are rendered. The selected
 * node's ownership path is emphasised with a heavier forest stroke.
 */
export function OwnershipEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
}: EdgeProps<OwnershipFlowEdge>) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 8,
    offset: 18,
  });

  const emphasis = data?.emphasis ?? false;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke: emphasis ? "var(--color-forest)" : "var(--color-line-strong)",
          strokeWidth: emphasis ? 2 : 1.4,
        }}
      />
      <EdgeLabelRenderer>
        <div
          className="pointer-events-none absolute"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
          }}
        >
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9.5px] font-semibold tabular-nums shadow-xs",
              emphasis
                ? "border-forest bg-forest text-[color:var(--color-surface)]"
                : "border-line-strong bg-surface text-body",
            )}
          >
            {data?.directPercent ?? 0}%
          </span>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
