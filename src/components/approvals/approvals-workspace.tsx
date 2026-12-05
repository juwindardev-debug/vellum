"use client";

import { useState } from "react";
import { ApprovalQueue } from "./approval-queue";
import { ApprovalDetailPanel, type ApprovalDetailData, type DemoDecision } from "./approval-detail-panel";
import { useFocusReturn } from "@/lib/use-focus-return";

export type ApprovalsWorkspaceProps = {
  details: Record<string, ApprovalDetailData>;
  asOf: string;
  entityNames: Record<string, string>;
  changeTypes: string[];
  requesters: string[];
};

export function ApprovalsWorkspace({
  details,
  asOf,
  entityNames,
  changeTypes,
  requesters,
}: ApprovalsWorkspaceProps) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState<string | null>(null);
  const [decisions, setDecisions] = useState<Record<string, DemoDecision>>({});
  const capture = useFocusReturn(open);

  const items = Object.values(details).map((d) => d.approval);

  function openDetail(approvalId: string, el: HTMLElement | null) {
    capture(el);
    setId(approvalId);
    setOpen(true);
  }

  function handleDecision(approvalId: string, decision: DemoDecision) {
    setDecisions((prev) => ({ ...prev, [approvalId]: decision }));
  }

  return (
    <div>
      <ApprovalQueue
        items={items}
        decisions={decisions}
        asOf={asOf}
        entityNames={entityNames}
        changeTypes={changeTypes}
        requesters={requesters}
        onOpen={openDetail}
      />
      <ApprovalDetailPanel
        data={id ? details[id] ?? null : null}
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setId(null);
        }}
        decision={id ? decisions[id] ?? null : null}
        onDecide={handleDecision}
      />
    </div>
  );
}
