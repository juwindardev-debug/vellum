import type { Metadata } from "next";
import { PageHeading } from "@/components/ui/page-heading";
import { SyntheticNotice } from "@/components/ui/synthetic-notice";
import { ReportsWorkspace } from "@/components/reports/reports-workspace";
import { getWorkspaceDataset } from "@/lib/data/repository";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage() {
  const dataset = await getWorkspaceDataset();
  return (
    <div>
      <PageHeading
        eyebrow="Reporting / Executive"
        title="Reports"
        description="Generate demonstration reports from the workspace records — with clear scope, provenance, freshness warnings and CSV export. All figures are synthetic and illustrative."
        actions={<SyntheticNotice />}
      />
      <ReportsWorkspace definitions={dataset.reportDefinitions} dataset={dataset} />
    </div>
  );
}
