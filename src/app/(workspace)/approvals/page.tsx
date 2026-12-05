import type { Metadata } from "next";
import { PageHeading } from "@/components/ui/page-heading";
import { SyntheticNotice } from "@/components/ui/synthetic-notice";
import { ApprovalsWorkspace } from "@/components/approvals/approvals-workspace";
import type { ApprovalDetailData } from "@/components/approvals/approval-detail-panel";
import { getWorkspaceDataset } from "@/lib/data/repository";
import {
  getApprovalChangeTypes,
  getApprovalRequesters,
} from "@/lib/data/approvals";

export const metadata: Metadata = { title: "Approval Center" };

export default async function ApprovalsPage() {
  const dataset = await getWorkspaceDataset();
  const entityNames: Record<string, string> = {};
  for (const e of dataset.entities) entityNames[e.id] = e.name;
  const assetNames: Record<string, string> = {};
  for (const a of dataset.assets) assetNames[a.id] = a.name;
  const documentNames: Record<string, string> = {};
  for (const d of dataset.documents) documentNames[d.id] = d.title;

  const details: Record<string, ApprovalDetailData> = {};
  for (const a of dataset.approvalItems) {
    details[a.id] = {
      approval: a,
      entityName: a.entityId ? entityNames[a.entityId] : undefined,
      assetName: a.assetId ? assetNames[a.assetId] : undefined,
      documentName: a.documentId ? documentNames[a.documentId] : undefined,
      asOf: dataset.asOf,
    };
  }

  return (
    <div>
      <PageHeading
        eyebrow="Governance / Control"
        title="Approval Center"
        description="A maker-checker review queue for proposed changes to records. Decisions here are a demonstration and are not persisted or authorized. Demonstration data only."
        actions={<SyntheticNotice />}
      />
      <ApprovalsWorkspace
        details={details}
        asOf={dataset.asOf}
        entityNames={entityNames}
        changeTypes={getApprovalChangeTypes(dataset)}
        requesters={getApprovalRequesters(dataset)}
      />
    </div>
  );
}
