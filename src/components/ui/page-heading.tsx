import * as React from "react";
import { cn } from "@/lib/utils";

export type PageHeadingProps = {
  /** Small uppercase overline, e.g. "PRIVATE OFFICE / OVERVIEW". */
  eyebrow: string;
  title: string;
  description?: string;
  /** Right-aligned actions cluster (buttons). Omit if none are functional. */
  actions?: React.ReactNode;
  className?: string;
  /** Heading level — pages use h1 (default). */
  as?: "h1" | "h2";
};

/**
 * PageHeading — consistent page title block used across every route.
 * The title uses the editorial serif; everything else stays sans.
 */
export function PageHeading({
  eyebrow,
  title,
  description,
  actions,
  className,
  as: Heading = "h1",
}: PageHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 pb-6 sm:flex-row sm:items-end sm:justify-between sm:gap-6",
        className,
      )}
    >
      <div className="min-w-0">
        <p className="eyebrow">{eyebrow}</p>
        <Heading className="mt-2 font-display text-[1.7rem] leading-[1.1] tracking-[-0.01em] text-ink sm:text-[2rem]">
          {title}
        </Heading>
        {description ? (
          <p className="mt-2.5 max-w-2xl text-lead text-muted text-pretty">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
