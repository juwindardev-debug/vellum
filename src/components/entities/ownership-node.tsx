"use client";

import { Handle, Position, type NodeProps, type Node } from "@xyflow/react";
import { Building2, User } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OwnershipGraphNode } from "@/lib/data/ownership";

export type OwnershipNodeData = OwnershipGraphNode &
  Record<string, unknown> & { selectedPath?: boolean };
export type OwnershipFlowNode = Node<OwnershipNodeData, "ownership">;

/**
 * OwnershipNode — compact VELLUM-styled node for a legal entity or owner party.
 * Read-only: no source/target connection handles are interactive.
 */
export function OwnershipNode({ data, selected }: NodeProps<OwnershipFlowNode>) {
  const isParty = data.kind === "party";
  const isPrincipal = data.isPrincipal;

  return (
    <div
      className={cn(
        "w-[178px] rounded-md border px-3 py-2.5 text-left shadow-sm transition-shadow",
        isPrincipal
          ? "border-forest bg-forest text-[color:var(--color-surface)]"
          : isParty
            ? "border-[var(--color-brass-soft)] bg-[var(--color-brass-soft)]/40"
            : "border-line bg-surface",
        selected && "ring-2 ring-[var(--color-forest-soft)] ring-offset-1 ring-offset-[var(--color-canvas)]",
      )}
    >
      <Handle
        type="target"
        position={Position.Top}
        isConnectable={false}
        className="!h-1.5 !w-1.5 !border-0 !bg-transparent"
      />
      <div className="flex items-center gap-1.5">
        {isParty ? (
          <User
            aria-hidden
            strokeWidth={1.7}
            className={cn("size-3.5 shrink-0", isPrincipal ? "text-[var(--color-sidebar-accent)]" : "text-brass-ink")}
          />
        ) : (
          <Building2
            aria-hidden
            strokeWidth={1.7}
            className="size-3.5 shrink-0 text-[var(--color-forest-soft)]"
          />
        )}
        <p
          className={cn(
            "truncate text-[12px] font-semibold leading-tight",
            isPrincipal ? "text-[color:var(--color-surface)]" : "text-ink-2",
          )}
        >
          {data.label}
        </p>
      </div>
      <p
        className={cn(
          "mt-1 truncate text-[10px] leading-tight",
          isPrincipal ? "text-[#cdd8cf]" : "text-faint",
        )}
      >
        {data.sublabel}
      </p>
      <div className="mt-1 flex items-center justify-between gap-1">
        <span
          className={cn(
            "truncate text-[9.5px] uppercase tracking-wide",
            isPrincipal ? "text-[#aeb9b1]" : "text-faint",
          )}
        >
          {data.jurisdiction}
        </span>
        {data.status ? (
          <span
            className={cn(
              "inline-flex items-center gap-1 text-[9.5px]",
              isPrincipal ? "text-[#cdd8cf]" : "text-muted",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "size-1.5 rounded-full",
                data.status === "active" ? "bg-[#4f7a5e]" : "bg-[#9a7c43]",
              )}
            />
            {data.status === "active" ? "Active" : "Dormant"}
          </span>
        ) : null}
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        isConnectable={false}
        className="!h-1.5 !w-1.5 !border-0 !bg-transparent"
      />
    </div>
  );
}
