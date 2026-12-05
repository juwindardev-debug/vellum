import type { Metadata } from "next";
import { notFound } from "next/navigation";
import * as React from "react";
import { ArrowRight, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, StatusPill } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox, FieldHint, Input, Label, Select, Textarea } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Design System",
  robots: { index: false, follow: false },
};

function Section({
  index,
  title,
  description,
  children,
}: {
  index: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="scroll-mt-24" id={index}>
      <div className="mb-5 flex items-baseline gap-3">
        <span className="font-display text-caption text-brass">{index}</span>
        <div>
          <h2 className="font-display text-[1.4rem] leading-tight text-ink">{title}</h2>
          <p className="mt-1 text-caption text-faint">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Swatch({
  name,
  token,
  value,
  className,
  border,
}: {
  name: string;
  token: string;
  value: string;
  className: string;
  border?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-md border border-line bg-surface">
      <div
        className={cn(
          "h-14 w-full",
          border && "border-b border-line",
          className,
        )}
      />
      <div className="px-3 py-2">
        <div className="text-label font-medium text-ink-2">{name}</div>
        <div className="mt-0.5 font-mono text-[10px] text-faint">{token}</div>
        <div className="font-mono text-[10px] text-faint">{value}</div>
      </div>
    </div>
  );
}

const brandColors = [
  { name: "Forest", token: "--color-forest", value: "#1D342B", className: "bg-forest" },
  { name: "Forest hover", token: "--color-forest-hover", value: "#29483B", className: "bg-forest-hover" },
  { name: "Forest soft", token: "--color-forest-soft", value: "#3D6653", className: "bg-forest-soft" },
  { name: "Brass", token: "--color-brass", value: "#A88E67", className: "bg-brass" },
];

const surfaceColors = [
  { name: "Canvas", token: "--color-canvas", value: "#F4F3EE", className: "bg-canvas", border: true },
  { name: "Surface", token: "--color-surface", value: "#FFFEFB", className: "bg-surface", border: true },
  { name: "Surface soft", token: "--color-surface-soft", value: "#F1F0E9", className: "bg-surface-soft", border: true },
  { name: "Surface sunken", token: "--color-surface-sunken", value: "#EAE8DF", className: "bg-surface-sunken", border: true },
  { name: "Line", token: "--color-line", value: "#E4E2D9", className: "bg-line", border: true },
  { name: "Line strong", token: "--color-line-strong", value: "#D5D2C6", className: "bg-line-strong", border: true },
];

const textColors = [
  { name: "Ink", token: "--color-ink", value: "#1C2822", className: "bg-ink" },
  { name: "Ink 2", token: "--color-ink-2", value: "#2C3A32", className: "bg-ink-2" },
  { name: "Body", token: "--color-body", value: "#46524B", className: "bg-body" },
  { name: "Muted", token: "--color-muted", value: "#59645D", className: "bg-muted" },
  { name: "Faint", token: "--color-faint", value: "#656F68", className: "bg-faint" },
];

export default function DesignSystemPage() {
  // Restrict to development: 404 in production builds. Evaluated at render so
  // the production build emits a 404 for this route instead of failing.
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <div className="mx-auto max-w-[72rem] px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="border-b border-line pb-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid size-9 place-items-center rounded-md border border-[rgba(200,177,137,0.5)] font-display text-lg text-brass">
            V
          </span>
          <Badge variant="accent">Development only</Badge>
        </div>
        <h1 className="mt-5 font-display text-[2.2rem] leading-none tracking-[-0.01em] text-ink">
          VELLUM Design System
        </h1>
        <p className="mt-3 max-w-2xl text-lead text-muted text-pretty">
          A visual QA reference for the G2.1 design foundation — tokens,
          typography, spacing, and reusable primitives. This route is not part
          of the product navigation and is unavailable in production builds.
        </p>
      </header>

      <div className="mt-10 space-y-14">
        {/* 01 — Color: brand */}
        <Section
          index="01"
          title="Brand & surfaces"
          description="Forest anchors the identity; ivory surfaces carry the workspace."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {brandColors.map((c) => (
              <Swatch key={c.token} {...c} />
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {surfaceColors.map((c) => (
              <Swatch key={c.token} {...c} />
            ))}
          </div>
        </Section>

        {/* 02 — Color: text */}
        <Section
          index="02"
          title="Text hierarchy"
          description="Five text roles tuned for WCAG AA contrast on the ivory canvas."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {textColors.map((c) => (
              <Swatch key={c.token} {...c} />
            ))}
          </div>
        </Section>

        {/* 03 — Semantic states */}
        <Section
          index="03"
          title="Semantic states"
          description="Every state pairs a glyph/label with color — never color alone."
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <StatusPill tone="positive">Verified</StatusPill>
                <StatusPill tone="warning">Review due</StatusPill>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <StatusPill tone="info">Scheduled</StatusPill>
                <StatusPill tone="danger">Overdue</StatusPill>
              </div>
              <div className="mt-4">
                <StatusPill tone="neutral">Draft</StatusPill>
              </div>
            </Card>
            <Card className="p-4">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-label text-body">
                  <span className="size-2.5 rounded-full bg-[#4f7a5e]" /> Success · muted green
                </div>
                <div className="flex items-center gap-2 text-label text-body">
                  <span className="size-2.5 rounded-full bg-[#9a7c43]" /> Warning · muted amber
                </div>
                <div className="flex items-center gap-2 text-label text-body">
                  <span className="size-2.5 rounded-full bg-[#547485]" /> Info · blue-gray
                </div>
                <div className="flex items-center gap-2 text-label text-body">
                  <span className="size-2.5 rounded-full bg-[#a85e52]" /> Danger · restrained red
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <p className="eyebrow">Contrast notes</p>
              <ul className="mt-3 space-y-1.5 text-caption text-body">
                <li>Body & muted text ≥ 4.5:1 on canvas</li>
                <li>Status text uses tinted surfaces + ink</li>
                <li>Focus ring: #3D6653 (2px offset)</li>
              </ul>
            </Card>
          </div>
        </Section>

        {/* 04 — Typography */}
        <Section
          index="04"
          title="Typography specimens"
          description="DM Serif Display for editorial titles; DM Sans for interface and data."
        >
          <Card className="divide-y divide-line">
            <div className="p-6">
              <p className="eyebrow">Display · DM Serif Display</p>
              <p className="mt-3 font-display text-[2.6rem] leading-[1.06] tracking-[-0.01em] text-ink">
                A considered view of everything.
              </p>
            </div>
            <div className="grid gap-6 p-6 sm:grid-cols-2">
              <div>
                <p className="eyebrow">UI roles · DM Sans</p>
                <div className="mt-3 space-y-2">
                  <p className="text-lead text-body">Lead paragraph — 15px / 1.55</p>
                  <p className="text-ui text-body">Interface body — 14px / 1.35</p>
                  <p className="text-label text-body">Label & nav — 13px / 1.15</p>
                  <p className="text-caption text-faint">Caption & meta — 12px</p>
                  <p className="eyebrow">Overline · metadata</p>
                </div>
              </div>
              <div>
                <p className="eyebrow">Financial figures · tabular</p>
                <div className="mt-3 space-y-2">
                  <div className="flex items-baseline justify-between border-b border-line pb-2">
                    <span className="text-caption text-faint">Reported assets</span>
                    <span className="nums font-display text-lg text-ink">Rp 248.600.000.000</span>
                  </div>
                  <div className="flex items-baseline justify-between border-b border-line pb-2">
                    <span className="text-caption text-faint">Liabilities</span>
                    <span className="nums font-display text-lg text-ink">Rp 21.400.000.000</span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-caption text-faint">Net position</span>
                    <span className="nums font-display text-lg text-ink">Rp 227.200.000.000</span>
                  </div>
                </div>
                <p className="mt-3 text-caption text-faint">
                  Illustrative figures — demonstration only.
                </p>
              </div>
            </div>
          </Card>
        </Section>

        {/* 05 — Spacing & radius */}
        <Section
          index="05"
          title="Spacing & radius"
          description="4px base scale. Small, controlled radii — not every element is a rounded card."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <p className="eyebrow mb-4">Spacing scale</p>
              <div className="space-y-3">
                {[4, 8, 12, 16, 24, 32, 48].map((space) => (
                  <div key={space} className="flex items-center gap-3">
                    <span className="w-10 shrink-0 font-mono text-[11px] text-faint">
                      {space}px
                    </span>
                    <div
                      className="h-3 rounded-sm bg-forest-soft"
                      style={{ width: `${space * 3}px` }}
                    />
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-6">
              <p className="eyebrow mb-4">Radius scale</p>
              <div className="flex flex-wrap items-end gap-4">
                {[
                  { label: "xs · 4", cls: "rounded-xs" },
                  { label: "sm · 6", cls: "rounded-sm" },
                  { label: "md · 8", cls: "rounded-md" },
                  { label: "lg · 12", cls: "rounded-lg" },
                  { label: "xl · 16", cls: "rounded-xl" },
                ].map((r) => (
                  <div key={r.label} className="text-center">
                    <div
                      className={cn(
                        "size-16 border border-line-strong bg-surface-soft",
                        r.cls,
                      )}
                    />
                    <p className="mt-2 font-mono text-[10px] text-faint">{r.label}</p>
                  </div>
                ))}
              </div>
              <Separator className="my-5" />
              <p className="eyebrow mb-3">Elevation</p>
              <div className="grid grid-cols-4 gap-3">
                {["shadow-xs", "shadow-sm", "shadow-md", "shadow-lg"].map((s) => (
                  <div
                    key={s}
                    className={cn("grid h-14 place-items-center rounded-md border border-line bg-surface text-[10px] text-faint", s)}
                  >
                    {s.replace("shadow-", "")}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </Section>

        {/* 06 — Buttons */}
        <Section
          index="06"
          title="Buttons"
          description="Five variants, four sizes, with explicit hover, focus, and disabled states."
        >
          <Card className="space-y-6 p-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary action</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="subtle">Subtle</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">
                <Trash2 aria-hidden="true" /> Delete
              </Button>
            </div>
            <Separator />
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">Large</Button>
              <Button size="icon" aria-label="Search" variant="secondary">
                <Search aria-hidden="true" />
              </Button>
              <Button variant="primary">
                <Plus aria-hidden="true" /> New record
              </Button>
            </div>
            <Separator />
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" disabled>
                Disabled primary
              </Button>
              <Button disabled>Disabled</Button>
              <Button variant="primary">
                Continue <ArrowRight aria-hidden="true" />
              </Button>
            </div>
            <p className="text-caption text-faint">
              Focus: use Tab to see the 2px forest focus ring with a 2px offset.
            </p>
          </Card>
        </Section>

        {/* 07 — Form controls */}
        <Section
          index="07"
          title="Form controls"
          description="Native semantics with token styling; labels are always associated."
        >
          <Card className="grid gap-6 p-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ds-name">Workspace name</Label>
              <Input id="ds-name" defaultValue="Aurelia Holdings Group" />
              <FieldHint>Shown in the sidebar and on reports.</FieldHint>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ds-currency">Reporting currency</Label>
              <Select id="ds-currency" defaultValue="IDR">
                <option value="IDR">IDR — Indonesian Rupiah</option>
                <option value="USD">USD — US Dollar</option>
                <option value="SGD">SGD — Singapore Dollar</option>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ds-disabled">Disabled field</Label>
              <Input id="ds-disabled" defaultValue="Read-only value" disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ds-invalid">Invalid field</Label>
              <Input
                id="ds-invalid"
                defaultValue="not-an-email"
                aria-invalid="true"
                className="border-danger focus-visible:border-danger focus-visible:ring-danger/25"
              />
              <FieldHint className="text-[color:var(--color-danger-ink)]">
                Enter a valid email address.
              </FieldHint>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="ds-notes">Notes</Label>
              <Textarea id="ds-notes" placeholder="Add a short description…" />
            </div>
            <div className="flex items-center gap-2.5 md:col-span-2">
              <Checkbox id="ds-check" defaultChecked />
              <Label htmlFor="ds-check" className="font-normal">
                Require approval for sensitive changes
              </Label>
            </div>
          </Card>
        </Section>

        {/* 08 — Badges */}
        <Section
          index="08"
          title="Badges & labels"
          description="Compact metadata. Status pills lead with a dot for redundant encoding."
        >
          <Card className="flex flex-wrap items-center gap-3 p-6">
            <Badge variant="neutral">Neutral</Badge>
            <Badge variant="outline">Outline</Badge>
            <Badge variant="accent">Accent</Badge>
            <span className="mx-1 h-5 w-px bg-line" />
            <StatusPill tone="positive">Verified</StatusPill>
            <StatusPill tone="warning">Needs review</StatusPill>
            <StatusPill tone="info">In progress</StatusPill>
            <StatusPill tone="danger">Overdue</StatusPill>
            <StatusPill tone="neutral" withDot={false}>
              Draft
            </StatusPill>
          </Card>
        </Section>

        {/* 09 — Surfaces & focus */}
        <Section
          index="09"
          title="Surfaces, separators & focus"
          description="Borders and surface contrast do the work; shadows stay restrained."
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <Card className="p-5">
              <CardTitle>Default surface</CardTitle>
              <CardDescription>Border + soft shadow</CardDescription>
            </Card>
            <div className="rounded-lg border border-line bg-surface-soft p-5">
              <p className="text-label font-semibold text-ink-2">Secondary surface</p>
              <p className="mt-1 text-caption text-faint">surface-soft</p>
            </div>
            <div className="rounded-lg border border-line bg-surface-sunken p-5">
              <p className="text-label font-semibold text-ink-2">Sunken surface</p>
              <p className="mt-1 text-caption text-faint">surface-sunken</p>
            </div>
          </div>
          <Card className="mt-3 p-5">
            <p className="eyebrow mb-3">Focus ring example</p>
            <div className="flex flex-wrap gap-3">
              <span className="rounded-md border border-line bg-surface px-3 py-2 text-label text-body ring-2 ring-[var(--focus-ring)] ring-offset-2">
                Focused control
              </span>
              <span className="rounded-md border border-line bg-surface px-3 py-2 text-label text-body">
                Unfocused control
              </span>
            </div>
          </Card>
          <Card className="mt-3">
            <CardHeader>
              <div>
                <CardTitle>Card composition</CardTitle>
                <CardDescription>Header, content, footer primitives</CardDescription>
              </div>
              <StatusPill tone="positive">Ready</StatusPill>
            </CardHeader>
            <CardContent>
              <p className="text-ui text-body">
                Cards represent a meaningful grouped unit — never an identical
                repeated tile on every screen.
              </p>
            </CardContent>
            <CardFooter>
              <Button size="sm">Footer action</Button>
              <Button size="sm" variant="ghost">
                Cancel
              </Button>
            </CardFooter>
          </Card>
        </Section>

        {/* 10 — Motion */}
        <Section
          index="10"
          title="Motion tokens"
          description="Restrained durations and easings; all disabled under prefers-reduced-motion."
        >
          <Card className="grid gap-4 p-6 sm:grid-cols-3">
            {[
              { label: "Fast", value: "120ms", note: "Hover, focus" },
              { label: "Base", value: "180ms", note: "Color, borders" },
              { label: "Slow", value: "280ms", note: "Drawer, layout" },
            ].map((m) => (
              <div key={m.label} className="rounded-md border border-line bg-surface-soft p-4">
                <p className="text-label font-semibold text-ink-2">{m.label}</p>
                <p className="mt-1 font-mono text-caption text-faint">{m.value}</p>
                <p className="mt-1 text-caption text-faint">{m.note}</p>
              </div>
            ))}
          </Card>
        </Section>
      </div>

      <footer className="mt-16 border-t border-line pt-6 text-caption text-faint">
        VELLUM Design System · G2.1 · Development preview. Do not expose in production navigation.
      </footer>
    </div>
  );
}
