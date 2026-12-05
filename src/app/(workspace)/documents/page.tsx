import type { Metadata } from "next";
import { PageHeading } from "@/components/ui/page-heading";
import { SyntheticNotice } from "@/components/ui/synthetic-notice";
import { DocumentsWorkspace } from "@/components/documents/documents-workspace";
import type { DocumentDetailData } from "@/components/documents/document-detail-panel";
import { getWorkspaceDataset } from "@/lib/data/repository";
import { getDocumentSummary } from "@/lib/data/documents";

export const metadata: Metadata = { title: "Documents · Vault" };

export default async function DocumentsPage() {
  const dataset = await getWorkspaceDataset();

  const entityNames: Record<string, string> = {};
  for (const e of dataset.entities) entityNames[e.id] = e.name;
  const assetNames: Record<string, string> = {};
  for (const a of dataset.assets) assetNames[a.id] = a.name;

  const details: Record<string, DocumentDetailData> = {};
  for (const doc of dataset.documents) {
    details[doc.id] = {
      doc,
      entityName: entityNames[doc.entityId] ?? doc.entityId,
      assetName: doc.assetId ? assetNames[doc.assetId] : undefined,
      asOf: dataset.asOf,
    };
  }

  return (
    <div>
      <PageHeading
        eyebrow="Governance / Documents"
        title="Document vault"
        description="A curated archive of governance records with traceable links to entities and assets, version history and expiry tracking. Metadata and previews are synthetic demonstration data."
        actions={<SyntheticNotice />}
      />
      <DocumentsWorkspace
        documents={dataset.documents}
        entityNames={entityNames}
        assetNames={assetNames}
        asOf={dataset.asOf}
        summary={getDocumentSummary(dataset)}
        details={details}
      />
    </div>
  );
}
