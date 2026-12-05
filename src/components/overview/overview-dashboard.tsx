"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CircleDollarSign,
  Clock,
  Database,
  Landmark,
  Layers,
  ShieldAlert,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusPill } from "@/components/ui/badge";
import { Select } from "@/components/ui/form";
import { Delta, MetricCell, StatValue } from "@/components/ui/stat";
import { SyntheticNotice } from "@/components/ui/synthetic-notice";
import { PageHeading } from "@/components/ui/page-heading";
import { ReportedAssetChart } from "@/components/charts/reported-asset-chart";
import { AllocationBarChart } from "@/components/charts/allocation-bar-chart";
import { categoryColors } from "@/lib/chart-colors";
import {
  formatCurrencyCompact,
  formatDate,
  formatDateTime,
  formatPercent,
  formatSignedPercent,
} from "@/lib/format";
import type { EntityRollup } from "@/lib/data/selectors";
import type {
  ActivityEvent,
  AllocationSlice,
  ApprovalRequest,
  ConsolidatedPosition,
  DataFreshness,
  Obligation,
  ReportSeriesPoint,
  VerificationBreakdown,
} from "@/lib/data/types";

export type OverviewData = {
  workspaceName: string;
  asOf: string;
  currencyPrefix: string;
  consolidated: ConsolidatedPosition;
  verification: VerificationBreakdown;
  allocation: AllocationSlice[];
  entityRollup: EntityRollup[];
  approvals: ApprovalRequest[];
  obligations: Obligation[];
  activity: ActivityEvent[];
  freshness: DataFreshness;
  reportSeries: ReportSeriesPoint[];
  assetsCount: number;
  entitiesCount: number;
};

const PERIOD_OPTIONS = [
  { value: "3", label: "Last 3 months" },
  { value: "6", label: "Last 6 months" },
  { value: "12", label: "Last 12 months" },
] as const;

function SectionShell({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <Card className={className ? `min-w-0 ${className}` : "min-w-0"}>
      <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
        <div className="min-w-0">
          <h2 className="text-label font-semibold text-ink-2">{title}</h2>
          {subtitle ? (
            <p className="mt-1 text-caption text-faint">{subtitle}</p>
          ) : null}
        </div>
        {action}
      </div>
      <div className={bodyClassName}>{children}</div>
    </Card>
  );
}

/** 12 — Data Freshness Indicator (rendered as a slim header strip). */
function FreshnessBar({
  freshness,
  asOf,
}: {
  freshness: DataFreshness;
  asOf: string;
}) {
  const { overall, lastUpdated, staleRecords, needsReviewRecords } = freshness;
  const tone =
    overall === "fresh"
      ? { dot: "bg-[#4f7a5e]", label: "Fresh" }
      : overall === "aging"
        ? { dot: "bg-[#9a7c43]", label: "Aging" }
        : { dot: "bg-[#a85e52]", label: "Stale" };
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-caption text-muted">
        <span className="inline-flex items-center gap-2 font-medium text-ink-2">
          <span aria-hidden className={`size-2 rounded-full ${tone.dot}`} />
          Data {tone.label.toLowerCase()} · as at {formatDate(asOf)}
        </span>
        <span className="hidden h-3 w-px bg-line sm:inline-block" />
        <span className="inline-flex items-center gap-1.5">
          <Clock aria-hidden strokeWidth={1.7} className="size-3.5 text-faint" />
          Last reconciled {formatDateTime(lastUpdated).split(", ")[1] ?? ""}
        </span>
        <span className="text-faint">
          <span className="font-semibold text-body nums">{staleRecords}</span> stale
          ·{" "}
          <span className="font-semibold text-body nums">
            {needsReviewRecords}
          </span>{" "}
          need review
        </span>
      </div>
      <SyntheticNotice />
    </div>
  );
}

/** 2–5 — Executive summary headline metrics (one divided surface). */
function ExecutiveMetrics({ data }: { data: OverviewData }) {
  const { consolidated, assetsCount, entitiesCount } = data;
  const prefix = data.currencyPrefix;
  return (
    <Card className="overflow-hidden">
      <div className="grid grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x divide-y lg:divide-y-0">
        <MetricCell
          label="Total reported assets"
          icon={<Landmark strokeWidth={1.6} />}
          foot={
            <>
              <Delta value={formatSignedPercent(consolidated.assetsChangePercent)} />
              <span>vs. 12 months ago</span>
            </>
          }
        >
          <StatValue value={formatCurrencyCompact(consolidated.totalReportedAssets, prefix)} />
        </MetricCell>
        <MetricCell
          label="Reported liabilities"
          icon={<Wallet strokeWidth={1.6} />}
          foot={<span>Consolidated across the structure</span>}
        >
          <StatValue value={formatCurrencyCompact(consolidated.reportedLiabilities, prefix)} />
        </MetricCell>
        <MetricCell
          label="Net reported position"
          icon={<TrendingUp strokeWidth={1.6} />}
          foot={
            <>
              <Delta value={formatSignedPercent(consolidated.netChangePercent)} />
              <span>based on approved records</span>
            </>
          }
        >
          <StatValue value={formatCurrencyCompact(consolidated.netReportedPosition, prefix)} />
        </MetricCell>
        <MetricCell
          label="Registered assets"
          icon={<Layers strokeWidth={1.6} />}
          foot={<span>Across {entitiesCount} legal entities</span>}
        >
          <div className="flex items-baseline gap-2">
            <StatValue value={String(assetsCount)} />
            <span className="text-caption text-faint">records</span>
          </div>
        </MetricCell>
      </div>
    </Card>
  );
}

/** 5 — Data Verification Summary. */
function VerificationSummary({
  verification,
  currencyPrefix,
}: {
  verification: VerificationBreakdown;
  currencyPrefix: string;
}) {
  const rows = [
    {
      key: "verified" as const,
      label: "Verified records",
      caption: "Reviewed and approved",
      icon: <BadgeCheck strokeWidth={1.7} className="size-4" />,
      cls: "bg-sage text-[color:var(--color-sage-ink)]",
    },
    {
      key: "needsReview" as const,
      label: "Needs review",
      caption: "Awaiting controller review",
      icon: <ShieldAlert strokeWidth={1.7} className="size-4" />,
      cls: "bg-brass-soft text-brass-ink",
    },
    {
      key: "stale" as const,
      label: "Stale information",
      caption: "Past review date",
      icon: <Clock strokeWidth={1.7} className="size-4" />,
      cls: "bg-danger-soft text-[color:var(--color-danger-ink)]",
    },
  ];
  const total = verification.totalCount || 1;
  return (
    <SectionShell
      title="Data verification"
      subtitle="Status of records in this workspace"
      bodyClassName="px-5 pb-4"
    >
      <div className="space-y-1">
        {rows.map((row) => {
          const entry = verification[row.key];
          const pct = (entry.count / total) * 100;
          return (
            <div
              key={row.key}
              className="flex items-center justify-between gap-3 border-t border-line py-3 first:border-t-0"
            >
              <div className="flex items-center gap-3">
                <span className={`grid size-8 place-items-center rounded-md ${row.cls}`}>
                  {row.icon}
                </span>
                <div>
                  <p className="text-label font-medium text-ink-2">{row.label}</p>
                  <p className="text-caption text-faint">
                    {row.caption} · {formatPercent(pct)} of records
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-display text-[1.1rem] leading-none text-ink-2 nums">
                  {entry.count}
                </p>
                <p className="mt-1 text-caption text-faint nums">
                  {formatCurrencyCompact(entry.value, currencyPrefix)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between rounded-md bg-surface-soft px-3 py-2.5">
        <span className="text-caption text-muted">
          Approved share of reported assets
        </span>
        <span className="text-label font-semibold text-ink-2 nums">
          {formatPercent((verification.verified.value / (verification.verified.value + verification.needsReview.value + verification.stale.value || 1)) * 100)}
        </span>
      </div>
    </SectionShell>
  );
}

/** 7 — Asset Valuation History (purposeful time series, working period filter). */
function ValuationHistory({ data }: { data: OverviewData }) {
  const [period, setPeriod] = useState<string>("12");
  const series = useMemo(() => {
    const n = Number(period);
    return data.reportSeries.slice(Math.max(0, data.reportSeries.length - n));
  }, [data.reportSeries, period]);

  const first = series[0];
  const last = series[series.length - 1];
  const change =
    first && last
      ? ((last.reportedAssets - first.reportedAssets) / first.reportedAssets) * 100
      : 0;

  return (
    <SectionShell
      title="Reported asset position"
      subtitle={`Approved valuations · illustrative data · ${data.currencyPrefix}`}
      action={
        <Select
          aria-label="Select chart period"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="h-8 w-auto text-caption"
        >
          {PERIOD_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      }
      bodyClassName="px-3 pb-4"
    >
      <div className="px-2">
        <ReportedAssetChart data={series} currencyPrefix={data.currencyPrefix} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line px-4 pt-3 text-caption text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-[2px]" style={{ backgroundColor: "#294b3d" }} />
          Approved asset value
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-[2px]" style={{ backgroundColor: "#b79a6b" }} />
          Prior-period comparison
        </span>
        <span className="inline-flex items-center gap-1.5 sm:ml-auto">
          <Delta value={formatSignedPercent(change)} />
          <span>over {PERIOD_OPTIONS.find((o) => o.value === period)?.label.toLowerCase()}</span>
        </span>
      </div>
    </SectionShell>
  );
}

/** 6 — Asset Allocation (category magnitude comparison). */
function AllocationSection({ data }: { data: OverviewData }) {
  const total = data.allocation.reduce((t, s) => t + s.value, 0);
  return (
    <SectionShell
      title="Asset allocation"
      subtitle="Reported value by category"
      bodyClassName="px-3 pb-4"
    >
      <div className="px-1">
        <AllocationBarChart data={data.allocation} currencyPrefix={data.currencyPrefix} />
      </div>
      <ul className="mt-1 grid grid-cols-1 gap-x-4 gap-y-1.5 border-t border-line px-4 pt-3 sm:grid-cols-2">
        {data.allocation.map((slice) => (
          <li key={slice.category} className="flex items-center justify-between gap-2 text-caption">
            <span className="inline-flex items-center gap-2 text-muted">
              <span aria-hidden className="size-2 rounded-[2px]" style={{ backgroundColor: categoryColors[slice.category] }} />
              {slice.category}
            </span>
            <span className="nums text-body">
              {formatPercent((slice.value / (total || 1)) * 100)}
            </span>
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

/** 8 — Entity Overview. */
function EntityOverview({ data }: { data: OverviewData }) {
  return (
    <SectionShell
      title="Entity overview"
      subtitle="Reported assets by owning entity"
      action={
        <Link
          href="/entities"
          className="inline-flex items-center gap-1 rounded-sm text-caption font-medium text-muted hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2"
        >
          Structure <ArrowRight aria-hidden strokeWidth={1.8} className="size-3.5" />
        </Link>
      }
      bodyClassName="px-5 pb-3"
    >
      <ul className="divide-y divide-line">
        {data.entityRollup.slice(0, 6).map(({ entity, assetValue, assetCount }) => (
          <li key={entity.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-label font-medium text-ink-2">{entity.name}</p>
              <p className="text-caption text-faint">
                {entity.type} · {entity.ownershipPercent}% owned · {assetCount} assets
              </p>
            </div>
            <span className="shrink-0 text-label font-medium text-body nums">
              {formatCurrencyCompact(assetValue, data.currencyPrefix)}
            </span>
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

/** 9 — Pending Approvals (read-only summary; navigation to module). */
function PendingApprovals({ data }: { data: OverviewData }) {
  return (
    <SectionShell
      title="Pending approvals"
      subtitle={`${data.approvals.length} awaiting review`}
      action={
        <Link
          href="/approvals"
          className="inline-flex items-center gap-1 rounded-sm text-caption font-medium text-muted hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2"
        >
          Approval center <ArrowRight aria-hidden strokeWidth={1.8} className="size-3.5" />
        </Link>
      }
      bodyClassName="px-5 pb-3"
    >
      <ul className="divide-y divide-line">
        {data.approvals.slice(0, 4).map((apr) => (
          <li key={apr.id} className="py-2.5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-label font-medium text-ink-2">{apr.title}</p>
              <StatusPill tone="warning" className="shrink-0">
                Awaiting
              </StatusPill>
            </div>
            <p className="mt-1 text-caption text-faint">
              {apr.submittedBy} · {formatDateTime(apr.submittedAt)}
            </p>
            {typeof apr.proposedValue === "number" &&
            typeof apr.previousValue === "number" ? (
              <p className="mt-1 text-caption text-muted">
                Proposed{" "}
                <span className="nums font-medium text-ink-2">
                  {formatCurrencyCompact(apr.proposedValue, data.currencyPrefix)}
                </span>{" "}
                · was{" "}
                <span className="nums">
                  {formatCurrencyCompact(apr.previousValue, data.currencyPrefix)}
                </span>
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

/** 10 — Upcoming Obligations. */
function UpcomingObligations({ data }: { data: OverviewData }) {
  const statusTone: Record<Obligation["status"], { tone: "warning" | "info" | "danger"; label: string }> = {
    due_soon: { tone: "warning", label: "Due soon" },
    scheduled: { tone: "info", label: "Scheduled" },
    overdue: { tone: "danger", label: "Overdue" },
  };
  const sorted = [...data.obligations].sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
  return (
    <SectionShell
      title="Upcoming obligations"
      subtitle="Next 30 days"
      action={
        <Link
          href="/operations"
          className="inline-flex items-center gap-1 rounded-sm text-caption font-medium text-muted hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2"
        >
          Operations <ArrowRight aria-hidden strokeWidth={1.8} className="size-3.5" />
        </Link>
      }
      bodyClassName="px-5 pb-3"
    >
      <ul className="divide-y divide-line">
        {sorted.slice(0, 5).map((o) => {
          const [day, mon] = formatDate(o.dueDate).split(" ");
          const tone = statusTone[o.status];
          return (
            <li key={o.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid size-9 shrink-0 place-items-center rounded-md border border-line text-center">
                  <span className="font-display text-sm leading-none text-ink-2">{day}</span>
                  <span className="text-[8px] uppercase tracking-wide text-brass-ink">{mon}</span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-label font-medium text-ink-2">{o.title}</p>
                  <p className="text-caption text-faint">{o.owner}</p>
                </div>
              </div>
              <StatusPill tone={tone.tone} className="shrink-0">
                {tone.label}
              </StatusPill>
            </li>
          );
        })}
      </ul>
    </SectionShell>
  );
}

/** 11 — Recent Activity. */
function RecentActivity({ data }: { data: OverviewData }) {
  const kindTone: Record<ActivityEvent["kind"], "positive" | "info" | "warning"> = {
    submitted: "warning",
    approved: "positive",
    uploaded: "info",
    updated: "info",
    access: "info",
  };
  return (
    <SectionShell
      title="Recent activity"
      subtitle="A traceable record of workspace changes"
      action={
        <Link
          href="/audit"
          className="inline-flex items-center gap-1 rounded-sm text-caption font-medium text-muted hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2"
        >
          Audit log <ArrowRight aria-hidden strokeWidth={1.8} className="size-3.5" />
        </Link>
      }
      bodyClassName="px-5 pb-3"
    >
      <ul className="space-y-3">
        {data.activity.slice(0, 5).map((a) => (
          <li key={a.id} className="flex gap-3">
            <span
              className={`mt-1 size-2 shrink-0 rounded-full ${kindTone[a.kind] === "positive" ? "bg-[#4f7a5e]" : kindTone[a.kind] === "warning" ? "bg-[#9a7c43]" : "bg-[#547485]"}`}
              aria-hidden
            />
            <div className="min-w-0">
              <p className="text-caption leading-relaxed text-muted text-pretty">
                <span className="font-semibold text-ink-2">{a.actor}</span>{" "}
                {a.action}{" "}
                <span className="font-medium text-body">{a.target}</span>.
              </p>
              <p className="mt-0.5 text-[11px] text-faint">{formatDateTime(a.timestamp)}</p>
            </div>
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

function relativeToAsOfLabel(asOf: string): string {
  return formatDate(asOf);
}

export function OverviewDashboard({ data }: { data: OverviewData }) {
  const { consolidated, currencyPrefix } = data;
  // 1 — Executive Summary sentence, generated from derived figures.
  const summary = (
    <>
      Across <strong className="font-semibold text-ink-2">{data.entitiesCount} legal entities</strong>{" "}
      and{" "}
      <strong className="font-semibold text-ink-2">{data.assetsCount} registered assets</strong>,
      approved reported assets stand at{" "}
      <strong className="font-semibold text-ink-2">
        {formatCurrencyCompact(consolidated.totalReportedAssets, currencyPrefix)}
      </strong>
      , giving a net reported position of{" "}
      <strong className="font-semibold text-ink-2">
        {formatCurrencyCompact(consolidated.netReportedPosition, currencyPrefix)}
      </strong>{" "}
      after{" "}
      {formatCurrencyCompact(consolidated.reportedLiabilities, currencyPrefix)} in
      reported liabilities.
    </>
  );

  return (
    <div>
      <PageHeading
        eyebrow="Private Office / Overview"
        title="A considered view of everything."
        description="A consolidated view of reported assets, entities and outstanding actions. Every figure is illustrative demonstration data derived from the workspace register."
        actions={
          <span className="inline-flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-1.5 text-caption text-muted">
            <CalendarClock aria-hidden strokeWidth={1.7} className="size-4 text-faint" />
            As at {relativeToAsOfLabel(data.asOf)}
          </span>
        }
      />

      <div className="space-y-5">
        <FreshnessBar freshness={data.freshness} asOf={data.asOf} />

        {/* Executive summary band */}
        <div className="rounded-lg border border-line bg-surface-soft/60 px-5 py-4">
          <p className="eyebrow mb-2">Executive summary</p>
          <p className="max-w-4xl text-lead leading-relaxed text-body text-pretty">
            {summary}
          </p>
        </div>

        <ExecutiveMetrics data={data} />

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <ValuationHistory data={data} />
          <VerificationSummary
            verification={data.verification}
            currencyPrefix={currencyPrefix}
          />
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <AllocationSection data={data} />
          <EntityOverview data={data} />
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <PendingApprovals data={data} />
          <UpcomingObligations data={data} />
          <RecentActivity data={data} />
        </div>

        <div className="flex flex-col items-start justify-between gap-2 pt-1 text-caption text-faint sm:flex-row sm:items-center">
          <span className="inline-flex items-center gap-1.5">
            <Database aria-hidden strokeWidth={1.7} className="size-3.5" />
            Source: workspace register (synthetic) · reporting currency {currencyPrefix}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CircleDollarSign aria-hidden strokeWidth={1.7} className="size-3.5" />
            All values illustrative · not audited
          </span>
        </div>
      </div>
    </div>
  );
}
