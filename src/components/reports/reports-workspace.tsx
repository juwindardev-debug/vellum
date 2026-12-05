"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileBarChart,
  FileText,
  FlaskConical,
  Info,
  TriangleAlert,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { StatusPill } from "@/components/ui/badge";
import { DemoNote } from "@/components/ui/demo-note";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import {
  generateReport,
  getReportFilters,
  reportCsvFilename,
  reportToCsv,
  type ReportFilters,
  type ReportFilterSpec,
} from "@/lib/data/reports";
import type { ReportDefinition, ReportId, ReportResult, WorkspaceDataset } from "@/lib/data/types";

export type ReportsWorkspaceProps = {
  definitions: ReportDefinition[];
  dataset: WorkspaceDataset;
};

export function ReportsWorkspace({ definitions, dataset }: ReportsWorkspaceProps) {
  const [selectedId, setSelectedId] = useState<ReportId | null>(definitions[0]?.id ?? null);
  const [filters, setFilters] = useState<ReportFilters>({});
  const [result, setResult] = useState<ReportResult | null>(null);
  const [generated, setGenerated] = useState(false);
  const [showCsv, setShowCsv] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const selectedDef = definitions.find((d) => d.id === selectedId) ?? null;
  const filterSpecs: ReportFilterSpec[] = useMemo(
    () => (selectedId ? getReportFilters(dataset, selectedId) : []),
    [dataset, selectedId],
  );

  function chooseReport(id: ReportId) {
    setSelectedId(id);
    setFilters({});
    setResult(null);
    setGenerated(false);
    setShowCsv(false);
    setDownloaded(false);
  }

  function generate() {
    if (!selectedId) return;
    setResult(generateReport(dataset, selectedId, filters));
    setGenerated(true);
    setShowCsv(false);
    setDownloaded(false);
  }

  function downloadCsv() {
    if (!result) return;
    const csv = reportToCsv(result);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = reportCsvFilename(result);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloaded(true);
  }

  const csvPreview = useMemo(() => (result ? reportToCsv(result) : ""), [result]);

  // Empty state: a new workspace with no records/definitions yet must not crash.
  if (definitions.length === 0 || !selectedDef) {
    return (
      <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="mb-3 grid size-11 place-items-center rounded-lg border border-line bg-surface-soft text-muted">
          <FileText aria-hidden strokeWidth={1.6} className="size-5" />
        </span>
        <p className="text-ui font-semibold text-ink-2">No reports available yet</p>
        <p className="mt-1 max-w-sm text-caption text-faint">
          Reports become available once this workspace has records to report on. Add assets, entities and documents to get started.
        </p>
      </Card>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      {/* Catalogue */}
      <Card className="h-fit overflow-hidden">
        <div className="border-b border-line px-4 py-3">
          <h2 className="flex items-center gap-2 text-label font-semibold text-ink-2">
            <FileBarChart aria-hidden strokeWidth={1.7} className="size-4 text-faint" />
            Report catalogue
          </h2>
          <p className="mt-0.5 text-[11px] text-faint">Select a report to configure and generate.</p>
        </div>
        <ul className="divide-y divide-line">
          {definitions.map((d) => {
            const active = d.id === selectedId;
            return (
              <li key={d.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => chooseReport(d.id)}
                  className={cn(
                    "w-full px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]",
                    active ? "bg-forest-tint" : "hover:bg-surface-soft",
                  )}
                >
                  <p className={cn("text-label font-medium", active ? "text-forest" : "text-ink-2")}>{d.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-faint">{d.purpose}</p>
                  <p className="mt-1 text-[10.5px] text-faint">Last generated {formatDate(d.lastGenerated)}</p>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      {/* Detail */}
      <div className="min-w-0">
        <Card className="mb-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-[1.4rem] leading-tight text-ink">{selectedDef.title}</h2>
              <p className="mt-1 max-w-2xl text-caption text-muted text-pretty">{selectedDef.purpose}</p>
            </div>
            <StatusPill tone="warning" withDot={false}>Demonstration data</StatusPill>
          </div>

          <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-[11px] sm:grid-cols-2">
            <div className="flex gap-1"><dt className="text-faint">Data coverage:</dt><dd className="text-body">{selectedDef.dataCoverage}</dd></div>
            <div className="flex gap-1"><dt className="text-faint">Last generated:</dt><dd className="text-body">{formatDate(selectedDef.lastGenerated)} (seeded)</dd></div>
            <div className="flex gap-1"><dt className="text-faint">Reference date:</dt><dd className="text-body">{formatDate(dataset.asOf)}</dd></div>
            <div className="flex gap-1"><dt className="text-faint">Limitations:</dt><dd className="text-body">{selectedDef.limitations}</dd></div>
          </dl>

          {/* Filters + generate */}
          <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4">
            {filterSpecs.map((f) => (
              <label key={f.key} className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-muted">{f.label}</span>
                <Select
                  aria-label={`Report filter: ${f.label}`}
                  value={filters[f.key] ?? ""}
                  onChange={(e) => setFilters((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  className="h-9 w-auto min-w-[10rem] text-caption"
                >
                  <option value="">All</option>
                  {f.options.map((o) => (<option key={o} value={o}>{o}</option>))}
                </Select>
              </label>
            ))}
            <Button variant="primary" size="md" onClick={generate}>
              <FileBarChart aria-hidden strokeWidth={1.8} />
              Generate report
            </Button>
          </div>
        </Card>

        {!generated || !result ? (
          <Card className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="mb-3 grid size-11 place-items-center rounded-lg border border-line bg-surface-soft text-muted">
              <FileText aria-hidden strokeWidth={1.6} className="size-5" />
            </span>
            <p className="text-ui font-semibold text-ink-2">No report generated yet</p>
            <p className="mt-1 max-w-sm text-caption text-faint">
              Choose filters above and select “Generate report” to build a demonstration report from the current records.
            </p>
          </Card>
        ) : (
          <div>
            {/* Meta + warnings */}
            <Card className="mb-4 p-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1.5 font-medium text-ink-2">
                  <CheckCircle2 aria-hidden strokeWidth={1.8} className="size-3.5 text-[color:var(--color-sage-ink)]" />
                  Generated · {formatDate(result.generatedAt)}
                </span>
                <span>As-of {formatDate(result.asOf)}</span>
                <span>Scope: {result.scope}</span>
                <span>{result.appliedFilters.length ? `Filters — ${result.appliedFilters.join("; ")}` : "No filters applied"}</span>
              </div>
              {result.warnings.length > 0 ? (
                <div className="mt-2 space-y-1">
                  {result.warnings.map((w) => (
                    <p key={w} className="inline-flex items-start gap-1.5 text-[11px] text-brass-ink">
                      <TriangleAlert aria-hidden strokeWidth={1.8} className="mt-0.5 size-3.5 shrink-0" />
                      {w}
                    </p>
                  ))}
                </div>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-4 border-t border-line pt-3">
                {result.totals.map((t) => (
                  <div key={t.label}>
                    <p className="text-[10.5px] uppercase tracking-wide text-faint">{t.label}</p>
                    <p className="font-display text-[1.15rem] leading-none text-ink nums">{t.value}</p>
                  </div>
                ))}
              </div>
            </Card>

            {/* Table */}
            <Card className="overflow-hidden">
              <div className="scroll-slim overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <caption className="sr-only">{result.title} — demonstration report rows</caption>
                  <thead>
                    <tr className="bg-surface-sunken">
                      {result.columns.map((c) => (
                        <th key={c.key} scope="col" className={cn("whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted", c.align === "right" && "text-right")}>
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.length === 0 ? (
                      <tr><td colSpan={result.columns.length} className="px-4 py-8 text-center text-caption text-faint">No records in the selected scope.</td></tr>
                    ) : (
                      result.rows.map((row, i) => (
                        <tr key={i} className="border-t border-line">
                          {result.columns.map((c) => (
                            <td key={c.key} className={cn("px-4 py-2.5 text-caption text-body", c.align === "right" && "text-right nums")}>
                              {String(row[c.key] ?? "")}
                            </td>
                          ))}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
                <span className="text-[11px] text-faint">{result.rows.length} rows · demonstration data</span>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setShowCsv((s) => !s)}>
                    {showCsv ? "Hide CSV preview" : "Preview CSV"}
                  </Button>
                  <Button variant="primary" size="sm" onClick={downloadCsv}>
                    <Download aria-hidden strokeWidth={1.8} />
                    Download CSV
                  </Button>
                </div>
              </div>
            </Card>

            {showCsv ? (
              <Card className="mt-3 overflow-hidden">
                <div className="flex items-center gap-2 border-b border-line bg-surface-soft/60 px-4 py-2 text-[11px] text-muted">
                  <FlaskConical aria-hidden strokeWidth={1.7} className="size-3.5" />
                  CSV export preview (demonstration data)
                </div>
                <pre className="scroll-slim max-h-64 overflow-auto px-4 py-3 font-mono text-[10.5px] leading-relaxed text-body">{csvPreview}</pre>
              </Card>
            ) : null}

            {downloaded ? (
              <DemoNote className="mt-3">
                CSV generated in your browser from synthetic records — demonstration data, not an official report.
              </DemoNote>
            ) : null}

            <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-faint">
              <Info aria-hidden strokeWidth={1.7} className="size-3.5" />
              Exports contain only records in the selected scope. PDF export is deferred; no PDF library is installed.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
