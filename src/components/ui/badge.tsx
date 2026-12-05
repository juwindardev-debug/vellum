import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "positive" | "warning" | "info" | "danger";

/**
 * StatusPill communicates a state with a leading glyph + text label, so status
 * is never conveyed by color alone (WCAG 1.4.1). Used for verification states,
 * priorities, and record statuses throughout the workspace.
 */
const statusStyles: Record<Tone, { wrap: string; dot: string }> = {
  neutral: {
    wrap: "bg-surface-sunken text-body ring-line-strong",
    dot: "bg-faint",
  },
  positive: {
    wrap: "bg-sage text-[color:var(--color-sage-ink)] ring-[#cadac9]",
    dot: "bg-[#4f7a5e]",
  },
  warning: {
    wrap: "bg-brass-soft text-[color:var(--color-brass-ink)] ring-[#e3d5b6]",
    dot: "bg-[#9a7c43]",
  },
  info: {
    wrap: "bg-info-soft text-[color:var(--color-info-ink)] ring-[#cfdcdf]",
    dot: "bg-[#547485]",
  },
  danger: {
    wrap: "bg-danger-soft text-[color:var(--color-danger-ink)] ring-[#e8cfc8]",
    dot: "bg-[#a85e52]",
  },
};

export type StatusPillProps = {
  tone?: Tone;
  children: React.ReactNode;
  /** Hide the leading dot when a monochrome label is enough. */
  withDot?: boolean;
  className?: string;
};

export function StatusPill({
  tone = "neutral",
  children,
  withDot = true,
  className,
}: StatusPillProps) {
  const styles = statusStyles[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5",
        "text-[11px] font-medium leading-[1.1rem] ring-1 ring-inset",
        styles.wrap,
        className,
      )}
    >
      {withDot ? (
        <span
          aria-hidden="true"
          className={cn("size-1.5 rounded-full", styles.dot)}
        />
      ) : null}
      {children}
    </span>
  );
}

/** Generic Badge — compact, non-status metadata label. */
const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[11px] font-medium leading-tight ring-1 ring-inset",
  {
    variants: {
      variant: {
        neutral: "bg-surface-sunken text-body ring-line-strong",
        outline: "bg-transparent text-muted ring-line-strong",
        accent: "bg-brass-soft text-[color:var(--color-brass-ink)] ring-[#e3d5b6]",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
