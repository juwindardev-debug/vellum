import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * DemoNote — a visible, honest marker that a local interaction is an in-memory
 * demonstration only and is NOT persisted, sent, or written to an audit log.
 * Use next to any demo action (task status change, approval decision, etc.).
 */
export function DemoNote({
  children,
  tone = "info",
  className,
  role = "status",
}: {
  children: React.ReactNode;
  tone?: "info" | "warning";
  className?: string;
  role?: "status" | "note";
}) {
  return (
    <div
      role={role}
      className={cn(
        "flex items-start gap-2 rounded-md border px-3 py-2 text-[11px] leading-relaxed",
        tone === "warning"
          ? "border-[#e3d5b6] bg-brass-soft/60 text-brass-ink"
          : "border-line bg-surface-soft/70 text-muted",
        className,
      )}
    >
      <Info aria-hidden strokeWidth={1.7} className="mt-0.5 size-3.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}
