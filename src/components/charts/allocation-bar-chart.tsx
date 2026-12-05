"use client";

import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { categoryColors, chartColors } from "@/lib/chart-colors";
import { formatCurrencyCompact, formatPercent } from "@/lib/format";
import type { AllocationSlice } from "@/lib/data/types";

type Props = {
  data: AllocationSlice[];
  currencyPrefix?: string;
};

type TooltipEntry = { payload?: AllocationSlice };

function AllocationTooltip({
  active,
  payload,
  currencyPrefix,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  currencyPrefix: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const slice = payload[0]?.payload;
  if (!slice) return null;
  return (
    <div className="rounded-md border border-[var(--color-sidebar-line)] bg-[var(--color-sidebar)] px-3 py-2 shadow-lg">
      <p className="text-[11px] font-semibold text-white">{slice.category}</p>
      <p className="mt-1 text-[11px] text-[#dfe6df]">
        <span className="nums font-medium text-white">
          {formatCurrencyCompact(slice.value, currencyPrefix)}
        </span>{" "}
        · {formatPercent(slice.percent)} of reported assets
      </p>
      <p className="text-[10px] text-[#aab7ac]">{slice.count} assets</p>
    </div>
  );
}

/**
 * AllocationBarChart — reported asset value by category as a horizontal bar
 * chart. Chosen over a donut because comparing category magnitudes (and the
 * relative share) is the actual analytical task.
 */
export function AllocationBarChart({ data, currencyPrefix = "Rp" }: Props) {
  return (
    <div
      className="h-[228px] w-full"
      role="img"
      aria-label="Bar chart of reported asset value by category."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 12, left: 0, bottom: 0 }}
          barCategoryGap={10}
        >
          <XAxis
            type="number"
            hide
            domain={[0, "dataMax"]}
          />
          <YAxis
            type="category"
            dataKey="category"
            width={116}
            tick={{ fill: chartColors.axisText, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(41,75,61,0.05)" }}
            content={<AllocationTooltip currencyPrefix={currencyPrefix} />}
          />
          <Bar dataKey="value" radius={[2, 3, 3, 2]} barSize={18}>
            {data.map((slice) => (
              <Cell key={slice.category} fill={categoryColors[slice.category]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
