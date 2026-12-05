import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * SyntheticNotice — a clear, non-dismissible marker that the figures on screen
 * are synthetic demonstration data, never real client wealth. Used on every
 * data-bearing surface so synthetic data is never mistaken for real figures.
 */
export function SyntheticNotice({
  className,
  tone = "inline",
}: {
  className?: string;
  tone?: "inline" | "banner";
}) {
  if (tone === "banner") {
    return (
      <div
        className={cn(
          "flex items-center gap-2 rounded-md border border-[var(--color-brass-soft)] bg-brass-soft/60 px-3 py-2",
          className,
        )}
        role="note"
      >
        <FlaskConical aria-hidden strokeWidth={1.7} className="size-4 text-brass-ink" />
        <p className="text-caption text-brass-ink">
          <span className="font-semibold">Demonstration data.</span> All figures
          are synthetic and illustrative — not real client wealth.
        </p>
      </div>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-brass-soft px-2 py-0.5 text-[11px] font-medium text-brass-ink ring-1 ring-inset ring-[#e3d5b6]",
        className,
      )}
      role="note"
    >
      <FlaskConical aria-hidden strokeWidth={1.8} className="size-3" />
      Demonstration data
    </span>
  );
}
