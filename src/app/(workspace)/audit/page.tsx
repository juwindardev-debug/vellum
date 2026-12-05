import type { Metadata } from "next";
import { PageHeading } from "@/components/ui/page-heading";
import { SyntheticNotice } from "@/components/ui/synthetic-notice";
import { AuditExplorer } from "@/components/audit/audit-explorer";
import { getWorkspaceDataset } from "@/lib/data/repository";
import { getAuditActors } from "@/lib/data/audit";

export const metadata: Metadata = { title: "Audit & Activity" };

export default async function AuditPage() {
  const dataset = await getWorkspaceDataset();
  const entityNames: Record<string, string> = {};
  for (const e of dataset.entities) entityNames[e.id] = e.name;

  return (
    <div>
      <PageHeading
        eyebrow="Governance / Audit"
        title="Audit & activity"
        description="A read-only, searchable timeline of seeded demonstration events. This is not security-grade audit logging; durable, immutable server-side audit arrives in Workstream 4."
        actions={<SyntheticNotice />}
      />
      <AuditExplorer
        events={dataset.auditEvents}
        actors={getAuditActors(dataset)}
        entityNames={entityNames}
        asOf={dataset.asOf}
      />
    </div>
  );
}
