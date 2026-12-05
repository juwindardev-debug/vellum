import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A single data figure with label, value, and optional foot note / delta. */
export function StatValue({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "font-display text-[1.7rem] leading-none tracking-[-0.01em] text-ink nums",
        className,
      )}
    >
      {value}
    </p>
  );
}

/** Delta/trend chip: pairs a glyph with sign + colour (never colour alone). */
export function Delta({
  value,
  direction,
  className,
}: {
  value: string;
  direction?: "up" | "down" | "flat";
  className?: string;
}) {
  // Infer direction from the formatted value when not supplied ("-1.2%" → down).
  const resolved: "up" | "down" | "flat" =
    direction ?? (value.trim().startsWith("-") ? "down" : value.trim().startsWith("+") ? "up" : "flat");
  const tone =
    resolved === "up"
      ? "text-[color:var(--color-sage-ink)]"
      : resolved === "down"
        ? "text-[color:var(--color-danger-ink)]"
        : "text-faint";
  return (
    <span className={cn("inline-flex items-center gap-1 font-medium", tone, className)}>
      <span aria-hidden="true" className="text-[10px]">
        {resolved === "up" ? "▲" : resolved === "down" ? "▼" : "–"}
      </span>
      {value}
    </span>
  );
}

/** A labelled KPI cell intended for use inside a divided metrics surface. */
export function MetricCell({
  label,
  icon,
  children,
  foot,
  className,
}: {
  label: string;
  icon?: ReactNode;
  children: ReactNode;
  foot?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("p-5", className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow">{label}</p>
        {icon ? (
          <span aria-hidden="true" className="text-line-strong [&_svg]:size-4">
            {icon}
          </span>
        ) : null}
      </div>
      <div className="mt-3">{children}</div>
      {foot ? (
        <div className="mt-2 flex items-center gap-1.5 text-caption text-faint">
          {foot}
        </div>
      ) : null}
    </div>
  );
}
