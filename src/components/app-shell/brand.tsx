import { cn } from "@/lib/utils";

/**
 * BrandLockup — the VELLUM wordmark + monogram + descriptor.
 * Editorial serif wordmark, brass monogram, uppercase descriptor on its own
 * line so it always fits on one line within the 248px rail.
 */
export function BrandLockup({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col", className)}>
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-md border border-[rgba(200,177,137,0.45)] font-display text-[1.15rem] leading-none text-[var(--color-sidebar-accent)]"
        >
          V
        </span>
        <span className="font-display text-[1.35rem] leading-none tracking-[0.14em] text-[var(--color-sidebar-fg-strong)]">
          VELLUM
        </span>
      </div>
      <div className="mt-2.5 text-[8.5px] font-semibold uppercase tracking-[0.16em] text-[var(--color-sidebar-muted)]">
        Private Office Workspace
      </div>
    </div>
  );
}
