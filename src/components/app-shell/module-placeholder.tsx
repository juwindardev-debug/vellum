import { Check, Compass, Hourglass } from "lucide-react";
import { PageHeading } from "@/components/ui/page-heading";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { NavItem } from "@/config/navigation";

/**
 * ModulePlaceholder — an honest, polished state for a module that is planned
 * for a later phase. It contains no fabricated operational data and no dead
 * action buttons. It communicates scope and what the screen is not yet doing.
 */
export function ModulePlaceholder({ item }: { item: NavItem }) {
  const Icon = item.icon;

  return (
    <div>
      <PageHeading
        eyebrow={item.eyebrow}
        title={item.label}
        description={item.description}
        actions={<Badge variant="outline">Planned for a later phase</Badge>}
      />

      <Card className="overflow-hidden">
        <div className="h-[3px] w-full bg-forest" aria-hidden="true" />
        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-lg border border-line bg-surface-soft text-forest">
                <Icon aria-hidden="true" strokeWidth={1.6} className="size-5" />
              </span>
              <div>
                <p className="text-label font-semibold text-ink-2">
                  {item.label}
                </p>
                <p className="text-caption text-faint">
                  Module foundation reserved
                </p>
              </div>
            </div>

            <p className="mt-5 max-w-md text-ui text-body text-pretty">
              This workspace route is set up and navigable, but the module
              itself is intentionally not built yet. The foundation below —
              shell, navigation, tokens, and primitives — is complete and ready
              for it to be built on.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-md border border-line bg-surface-soft px-3 py-2 text-caption text-muted">
              <Hourglass aria-hidden="true" strokeWidth={1.7} className="size-4 text-brass" />
              No operational data is shown here by design.
            </div>
          </div>

          <div className="rounded-lg border border-line bg-surface-soft/70 p-5">
            <p className="eyebrow">Planned scope</p>
            <ul className="mt-4 space-y-3">
              {item.planned.map((line) => (
                <li key={line} className="flex items-start gap-3 text-ui text-body">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-sage text-[color:var(--color-sage-ink)]">
                    <Check aria-hidden="true" strokeWidth={2.4} className="size-3" />
                  </span>
                  <span className="text-pretty">{line}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-caption text-faint">
              <Compass aria-hidden="true" strokeWidth={1.7} className="size-4" />
              Delivered in a later G2 increment.
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
