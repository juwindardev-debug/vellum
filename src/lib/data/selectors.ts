import type {
  AllocationSlice,
  Asset,
  AssetCategory,
  ConsolidatedPosition,
  Entity,
  VerificationBreakdown,
  VerificationStatus,
  WorkspaceDataset,
} from "./types";

/**
 * Pure derivation layer. Every consolidated figure shown in the UI is computed
 * here from the underlying records — components never hardcode totals.
 */

export const VERIFICATION_META: Record<
  VerificationStatus,
  { label: string; tone: "positive" | "warning" | "danger" }
> = {
  verified: { label: "Verified", tone: "positive" },
  needs_review: { label: "Needs review", tone: "warning" },
  stale: { label: "Stale", tone: "danger" },
};

const CATEGORY_ORDER: AssetCategory[] = [
  "Real estate",
  "Business holding",
  "Private investment",
  "Cash & deposits",
  "Collectibles",
];

export function sumAssetValue(assets: Asset[]): number {
  return assets.reduce((total, asset) => total + asset.reportedValue, 0);
}

/** Consolidated headline position derived from assets + reported liabilities. */
export function getConsolidatedPosition(
  dataset: WorkspaceDataset,
): ConsolidatedPosition {
  const totalReportedAssets = sumAssetValue(dataset.assets);
  const approvedAssetsValue = dataset.assets
    .filter((a) => a.verification === "verified")
    .reduce((t, a) => t + a.reportedValue, 0);

  const first = dataset.reportSeries[0];
  const last = dataset.reportSeries[dataset.reportSeries.length - 1];
  const assetsChangePercent = first
    ? ((last.reportedAssets - first.reportedAssets) / first.reportedAssets) * 100
    : 0;

  const netNow = totalReportedAssets - dataset.reportedLiabilities;
  const netFirst = first
    ? first.reportedAssets - dataset.reportedLiabilities
    : netNow;
  const netChangePercent = netFirst
    ? ((netNow - netFirst) / netFirst) * 100
    : 0;

  return {
    totalReportedAssets,
    reportedLiabilities: dataset.reportedLiabilities,
    netReportedPosition: netNow,
    assetsChangePercent,
    netChangePercent,
    approvedAssetsValue,
    unverifiedAssetsValue: totalReportedAssets - approvedAssetsValue,
  };
}

/** Verified / needs-review / stale counts and value splits. */
export function getVerificationBreakdown(
  dataset: WorkspaceDataset,
): VerificationBreakdown {
  const acc: VerificationBreakdown = {
    verified: { count: 0, value: 0 },
    needsReview: { count: 0, value: 0 },
    stale: { count: 0, value: 0 },
    totalCount: dataset.assets.length,
  };
  for (const asset of dataset.assets) {
    if (asset.verification === "verified") {
      acc.verified.count += 1;
      acc.verified.value += asset.reportedValue;
    } else if (asset.verification === "needs_review") {
      acc.needsReview.count += 1;
      acc.needsReview.value += asset.reportedValue;
    } else {
      acc.stale.count += 1;
      acc.stale.value += asset.reportedValue;
    }
  }
  return acc;
}

/** Reported value grouped by asset category, sorted by value desc. */
export function getAllocation(dataset: WorkspaceDataset): AllocationSlice[] {
  const total = sumAssetValue(dataset.assets) || 1;
  const map = new Map<AssetCategory, { value: number; count: number }>();
  for (const asset of dataset.assets) {
    const entry = map.get(asset.category) ?? { value: 0, count: 0 };
    entry.value += asset.reportedValue;
    entry.count += 1;
    map.set(asset.category, entry);
  }
  return CATEGORY_ORDER.filter((c) => map.has(c))
    .map((category) => {
      const { value, count } = map.get(category)!;
      return {
        category,
        value,
        count,
        percent: (value / total) * 100,
      } satisfies AllocationSlice;
    })
    .sort((a, b) => b.value - a.value);
}

export interface EntityRollup {
  entity: Entity;
  assetValue: number;
  assetCount: number;
}

/** Per-entity asset rollup, sorted by value desc. */
export function getEntityRollup(dataset: WorkspaceDataset): EntityRollup[] {
  return dataset.entities
    .map((entity) => {
      const owned = dataset.assets.filter((a) => a.entityId === entity.id);
      return {
        entity,
        assetValue: sumAssetValue(owned),
        assetCount: owned.length,
      } satisfies EntityRollup;
    })
    .filter((row) => row.assetCount > 0)
    .sort((a, b) => b.assetValue - a.assetValue);
}

/** Assets sorted by most recent valuation date. */
export function getRecentlyUpdatedAssets(
  dataset: WorkspaceDataset,
  limit = 5,
): Asset[] {
  return [...dataset.assets]
    .sort((a, b) => (a.valuationDate < b.valuationDate ? 1 : -1))
    .slice(0, limit);
}

/** Highest reported-value assets. */
export function getTopAssets(dataset: WorkspaceDataset, limit = 5): Asset[] {
  return [...dataset.assets]
    .sort((a, b) => b.reportedValue - a.reportedValue)
    .slice(0, limit);
}

export function getAssetById(
  dataset: WorkspaceDataset,
  id: string,
): Asset | undefined {
  return dataset.assets.find((a) => a.id === id);
}

export function getEntityById(
  dataset: WorkspaceDataset,
  id: string,
): Entity | undefined {
  return dataset.entities.find((e) => e.id === id);
}

/** Distinct categories present in the dataset (for filters). */
export function getCategories(dataset: WorkspaceDataset): AssetCategory[] {
  const present = new Set(dataset.assets.map((a) => a.category));
  return CATEGORY_ORDER.filter((c) => present.has(c));
}
