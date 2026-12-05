import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "positive" | "warning" | "danger" | "info";

const DOT: Record<Tone, string> = {
  neutral: "bg-faint",
  positive: "bg-[#4f7a5e]",
  warning: "bg-[#9a7c43]",
  danger: "bg-[#a85e52]",
  info: "bg-[#547485]",
};

export type SummaryItem = {
  label: string;
  value: ReactNode;
  tone?: Tone;
  hint?: string;
};

/**
 * SummaryStrip — a compact, divided row of derived counts (not decorative KPI
 * tiles). Each figure is labelled and optionally tone-cued with a dot + text.
 */
export function SummaryStrip({
  items,
  className,
}: {
  items: SummaryItem[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3 lg:grid-cols-6",
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="bg-surface px-4 py-3">
          <div className="flex items-center gap-1.5">
            {item.tone ? (
              <span aria-hidden className={cn("size-1.5 rounded-full", DOT[item.tone])} />
            ) : null}
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-faint">
              {item.label}
            </p>
          </div>
          <p className="mt-1 font-display text-[1.5rem] leading-none text-ink nums">
            {item.value}
          </p>
          {item.hint ? <p className="mt-1 text-[11px] text-faint">{item.hint}</p> : null}
        </div>
      ))}
    </div>
  );
}
