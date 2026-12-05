"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { chartColors } from "@/lib/chart-colors";
import { formatCurrencyCompact, formatMonthYear } from "@/lib/format";
import type { ReportSeriesPoint } from "@/lib/data/types";

type Props = {
  data: ReportSeriesPoint[];
  /** Reporting currency code, for axis + tooltip formatting. */
  currencyPrefix?: string;
};

type TooltipEntry = { value?: number; dataKey?: string | number };

function ChartTooltip({
  active,
  payload,
  label,
  currencyPrefix,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  currencyPrefix: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const current = payload.find((p) => p.dataKey === "reportedAssets");
  const prior = payload.find((p) => p.dataKey === "priorPeriod");
  return (
    <div className="rounded-md border border-[var(--color-sidebar-line)] bg-[var(--color-sidebar)] px-3 py-2 shadow-lg">
      <p className="text-[11px] font-semibold text-white">{label}</p>
      <div className="mt-1.5 space-y-1">
        {current ? (
          <div className="flex items-center gap-2 text-[11px] text-[#dfe6df]">
            <span
              aria-hidden
              className="size-2 rounded-[2px]"
              style={{ backgroundColor: chartColors.forest }}
            />
            <span>Approved · </span>
            <span className="nums font-medium text-white">
              {formatCurrencyCompact(current.value ?? 0, currencyPrefix)}
            </span>
          </div>
        ) : null}
        {prior ? (
          <div className="flex items-center gap-2 text-[11px] text-[#c7d2c7]">
            <span
              aria-hidden
              className="size-2 rounded-[2px]"
              style={{ backgroundColor: chartColors.brass }}
            />
            <span>Prior · </span>
            <span className="nums font-medium text-[#f2f0e8]">
              {formatCurrencyCompact(prior.value ?? 0, currencyPrefix)}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * ReportedAssetChart — a single, purposeful time-series comparing the approved
 * reported asset value against the prior-period baseline over 12 months. It
 * exists to show the *trend and the gap to prior period*, not decoration.
 */
export function ReportedAssetChart({ data, currencyPrefix = "Rp" }: Props) {
  const compactTick = (v: number) =>
    `${(v / 1_000_000_000).toFixed(0)}B`;

  return (
    <div className="h-[260px] w-full" role="img"
      aria-label="Line chart of approved reported asset value over the last 12 months versus the prior-period baseline.">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="vellumArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={chartColors.forest} stopOpacity={0.18} />
              <stop offset="100%" stopColor={chartColors.forest} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={chartColors.grid} vertical={false} />
          <XAxis
            dataKey="period"
            tickFormatter={(v: string) => v.split(" ")[0]}
            tick={{ fill: chartColors.axisText, fontSize: 11 }}
            axisLine={{ stroke: chartColors.grid }}
            tickLine={false}
            minTickGap={16}
          />
          <YAxis
            tickFormatter={compactTick}
            tick={{ fill: chartColors.axisText, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={44}
            domain={["dataMin - 6000000000", "dataMax + 4000000000"]}
          />
          <Tooltip
            content={<ChartTooltip currencyPrefix={currencyPrefix} />}
            cursor={{ stroke: chartColors.axis, strokeDasharray: "3 3" }}
          />
          <Area
            type="monotone"
            dataKey="reportedAssets"
            stroke={chartColors.forest}
            strokeWidth={2.25}
            fill="url(#vellumArea)"
            activeDot={{ r: 3.5, strokeWidth: 2, stroke: chartColors.surface }}
            name="Approved reported assets"
          />
          <Line
            type="monotone"
            dataKey="priorPeriod"
            stroke={chartColors.brass}
            strokeWidth={1.6}
            strokeDasharray="4 4"
            dot={false}
            activeDot={false}
            name="Prior period"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Compact axis/label helper shared by chart consumers. */
export { formatMonthYear };
