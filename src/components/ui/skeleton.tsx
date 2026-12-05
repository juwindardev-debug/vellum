import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Skeleton — loading placeholder. Uses a slow, low-contrast pulse that is
 * disabled automatically under prefers-reduced-motion (see globals.css).
 */
export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-md bg-surface-sunken",
        className,
      )}
      {...props}
    />
  );
}
