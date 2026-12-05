import type { Metadata } from "next";
import { getWorkspaceDataset } from "@/lib/data/repository";
import {
  getAllocation,
  getConsolidatedPosition,
  getEntityRollup,
  getVerificationBreakdown,
} from "@/lib/data/selectors";
import {
  OverviewDashboard,
  type OverviewData,
} from "@/components/overview/overview-dashboard";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const dataset = await getWorkspaceDataset();

  const data: OverviewData = {
    workspaceName: dataset.workspaceName,
    asOf: dataset.asOf,
    currencyPrefix: dataset.baseCurrency === "IDR" ? "Rp" : dataset.baseCurrency,
    consolidated: getConsolidatedPosition(dataset),
    verification: getVerificationBreakdown(dataset),
    allocation: getAllocation(dataset),
    entityRollup: getEntityRollup(dataset),
    approvals: dataset.approvals,
    obligations: dataset.obligations,
    activity: dataset.activity,
    freshness: dataset.freshness,
    reportSeries: dataset.reportSeries,
    assetsCount: dataset.assets.length,
    entitiesCount: dataset.entities.length,
  };

  return <OverviewDashboard data={data} />;
}
