import type { Metadata } from "next";
import { PageHeading } from "@/components/ui/page-heading";
import { SyntheticNotice } from "@/components/ui/synthetic-notice";
import { AdministrationWorkspace } from "@/components/administration/administration-workspace";
import { getWorkspaceDataset } from "@/lib/data/repository";
import { getMemberSummary, getPermissionMatrix } from "@/lib/data/administration";

export const metadata: Metadata = { title: "Administration" };

export default async function AdministrationPage() {
  const dataset = await getWorkspaceDataset();
  const memberCounts: Record<string, number> = {};
  for (const m of dataset.members) memberCounts[m.role] = (memberCounts[m.role] ?? 0) + 1;

  return (
    <div>
      <PageHeading
        eyebrow="Administration / Workspace"
        title="Administration"
        description="Workspace identity, membership, roles and a permission design reference. Roles are illustrative only — no access control is enforced in this demonstration."
        actions={<SyntheticNotice />}
      />
      <AdministrationWorkspace
        profile={dataset.workspaceProfile}
        members={dataset.members}
        roles={dataset.roles}
        matrix={getPermissionMatrix(dataset)}
        memberCounts={memberCounts}
        summary={getMemberSummary(dataset)}
        integrations={dataset.integrations}
        securityChecklist={dataset.securityChecklist}
      />
    </div>
  );
}
