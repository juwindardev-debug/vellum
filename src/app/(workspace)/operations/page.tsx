import type { Metadata } from "next";
import { PageHeading } from "@/components/ui/page-heading";
import { SyntheticNotice } from "@/components/ui/synthetic-notice";
import { OperationsWorkspace } from "@/components/operations/operations-workspace";
import type { TaskDetailData } from "@/components/operations/task-detail-panel";
import type { ObligationDetailData } from "@/components/operations/obligation-detail-panel";
import { getWorkspaceDataset } from "@/lib/data/repository";
import {
  getObligationCategories,
  getOperationsSummary,
  getTaskAssignees,
  getTaskCategories,
} from "@/lib/data/operations";

export const metadata: Metadata = { title: "Operations" };

export default async function OperationsPage() {
  const dataset = await getWorkspaceDataset();
  const entityNames: Record<string, string> = {};
  for (const e of dataset.entities) entityNames[e.id] = e.name;
  const assetNames: Record<string, string> = {};
  for (const a of dataset.assets) assetNames[a.id] = a.name;
  const documentNames: Record<string, string> = {};
  for (const d of dataset.documents) documentNames[d.id] = d.title;

  const taskDetails: Record<string, TaskDetailData> = {};
  for (const t of dataset.tasks) {
    taskDetails[t.id] = {
      task: t,
      entityName: t.entityId ? entityNames[t.entityId] : undefined,
      assetName: t.assetId ? assetNames[t.assetId] : undefined,
      documentName: t.documentId ? documentNames[t.documentId] : undefined,
      asOf: dataset.asOf,
    };
  }
  const obligationDetails: Record<string, ObligationDetailData> = {};
  for (const o of dataset.operationalObligations) {
    obligationDetails[o.id] = {
      obligation: o,
      entityName: o.entityId ? entityNames[o.entityId] : undefined,
      assetName: o.assetId ? assetNames[o.assetId] : undefined,
      documentName: o.documentId ? documentNames[o.documentId] : undefined,
      asOf: dataset.asOf,
    };
  }

  return (
    <div>
      <PageHeading
        eyebrow="Operations / Oversight"
        title="Operations"
        description="Tasks, operational follow-ups and obligations across the structure — prioritized and tracked against a single reference date. Demonstration data only."
        actions={<SyntheticNotice />}
      />
      <OperationsWorkspace
        summary={getOperationsSummary(dataset)}
        asOf={dataset.asOf}
        tasks={dataset.tasks}
        obligations={dataset.operationalObligations}
        entityNames={entityNames}
        taskCategories={getTaskCategories(dataset)}
        taskAssignees={getTaskAssignees(dataset)}
        obligationCategories={getObligationCategories(dataset)}
        taskDetails={taskDetails}
        obligationDetails={obligationDetails}
      />
    </div>
  );
}
