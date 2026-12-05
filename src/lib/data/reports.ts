import type {
  ReportColumn,
  ReportDefinition,
  ReportId,
  ReportResult,
  WorkspaceDataset,
} from "./types";
import {
  formatCurrencyCompact,
  formatDate,
  formatDateTime,
  formatPercent,
} from "@/lib/format";
import { getAllocation, getConsolidatedPosition } from "./selectors";
import { buildEntityRows } from "./entities";
import { computeEffectiveOwnershipMap } from "./ownership";
import { DOC_STATUS_META } from "./documents";
import {
  getObligationRelativeStatus,
  getTaskDueBucket,
  OBLIGATION_STATUS_META,
  TASK_STATUS_META,
} from "./operations";
import { APPROVAL_STATUS_META } from "./approvals";
import { AUDIT_CATEGORY_META, AUDIT_RESULT_META } from "./audit";

/**
 * Reports — pure generation from source records. Rows/totals are DERIVED from
 * the dataset (never hardcoded) and labelled as demonstration data downstream.
 */

export type ReportFilters = Record<string, string>;

export const REPORT_IDS: ReportId[] = [
  "consolidated-assets",
  "entity-ownership",
  "valuation-register",
  "document-governance",
  "operations",
  "approval-activity",
  "audit-activity",
];

function prefix(code: string): string {
  return code === "IDR" ? "Rp" : code;
}

export function generateReport(
  dataset: WorkspaceDataset,
  id: ReportId,
  filters: ReportFilters = {},
): ReportResult {
  const def = dataset.reportDefinitions.find((d) => d.id === id)!;
  const appliedFilters = Object.entries(filters)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v}`);
  const base = {
    id,
    title: def.title,
    asOf: dataset.asOf,
    generatedAt: def.lastGenerated,
    scope: def.dataCoverage,
    appliedFilters,
  };

  switch (id) {
    case "consolidated-assets":
      return { ...base, ...buildConsolidated(dataset, filters) };
    case "valuation-register":
      return { ...base, ...buildValuationRegister(dataset, filters) };
    case "entity-ownership":
      return { ...base, ...buildEntityOwnership(dataset, filters) };
    case "document-governance":
      return { ...base, ...buildDocumentGovernance(dataset, filters) };
    case "operations":
      return { ...base, ...buildOperations(dataset, filters) };
    case "approval-activity":
      return { ...base, ...buildApprovalActivity(dataset, filters) };
    case "audit-activity":
      return { ...base, ...buildAuditActivity(dataset, filters) };
  }
}

type Part = Pick<ReportResult, "columns" | "rows" | "totals" | "warnings">;

function buildConsolidated(dataset: WorkspaceDataset, f: ReportFilters): Part {
  const pos = getConsolidatedPosition(dataset);
  const all = getAllocation(dataset);
  const rows = all
    .filter((s) => !f.category || s.category === f.category)
    .map((s) => ({
      category: s.category,
      assets: s.count,
      value: formatCurrencyCompact(s.value, prefix(dataset.baseCurrency)),
      share: formatPercent(s.percent),
    }));
  const columns: ReportColumn[] = [
    { key: "category", label: "Category" },
    { key: "assets", label: "Assets", align: "right" },
    { key: "value", label: "Reported value", align: "right" },
    { key: "share", label: "Share", align: "right" },
  ];
  return {
    columns,
    rows,
    totals: [
      { label: "Total reported assets", value: formatCurrencyCompact(pos.totalReportedAssets, prefix(dataset.baseCurrency)) },
      { label: "Reported liabilities", value: formatCurrencyCompact(pos.reportedLiabilities, prefix(dataset.baseCurrency)) },
      { label: "Net reported position", value: formatCurrencyCompact(pos.netReportedPosition, prefix(dataset.baseCurrency)) },
    ],
    warnings:
      pos.unverifiedAssetsValue > 0
        ? [`Includes ${formatCurrencyCompact(pos.unverifiedAssetsValue, prefix(dataset.baseCurrency))} of unverified / unapproved asset value.`]
        : [],
  };
}

function buildValuationRegister(dataset: WorkspaceDataset, f: ReportFilters): Part {
  const rows = dataset.assets
    .filter((a) => (!f.category || a.category === f.category) && (!f.verification || a.verification === f.verification))
    .map((a) => {
      const entity = dataset.entities.find((e) => e.id === a.entityId);
      return {
        asset: a.name,
        entity: entity?.name ?? "—",
        category: a.category,
        value: formatCurrencyCompact(a.reportedValue, prefix(a.currency)),
        valuationDate: formatDate(a.valuationDate),
        source: a.valuationSource,
        verification: a.verification === "verified" ? "Verified" : a.verification === "needs_review" ? "Needs review" : "Stale",
      };
    });
  const stale = dataset.assets.filter((a) => a.verification !== "verified").length;
  return {
    columns: [
      { key: "asset", label: "Asset" },
      { key: "entity", label: "Owning entity" },
      { key: "category", label: "Category" },
      { key: "value", label: "Reported value", align: "right" },
      { key: "valuationDate", label: "Valuation date" },
      { key: "source", label: "Source" },
      { key: "verification", label: "Verification" },
    ],
    rows,
    totals: [{ label: "Assets in scope", value: String(rows.length) }],
    warnings: stale > 0 ? [`${stale} asset(s) are not yet verified — treat figures as indicative.`] : [],
  };
}

function buildEntityOwnership(dataset: WorkspaceDataset, f: ReportFilters): Part {
  const eff = computeEffectiveOwnershipMap(dataset);
  const rows = buildEntityRows(dataset)
    .filter((r) => (!f.type || r.type === f.type) && (!f.jurisdiction || r.jurisdiction === f.jurisdiction))
    .map((r) => ({
      entity: r.name,
      type: r.type,
      jurisdiction: r.jurisdiction,
      parent: r.directParentName ?? "Principal (root)",
      effective: r.effectivePercent > 0 ? formatPercent(r.effectivePercent, 1) : "—",
      status: r.status === "active" ? "Active" : "Dormant",
    }));
  return {
    columns: [
      { key: "entity", label: "Entity" },
      { key: "type", label: "Type" },
      { key: "jurisdiction", label: "Jurisdiction" },
      { key: "parent", label: "Direct parent" },
      { key: "effective", label: "Effective %", align: "right" },
      { key: "status", label: "Status" },
    ],
    rows,
    totals: [{ label: "Entities in scope", value: String(rows.length) }, { label: "Reachable from principal", value: String(eff.size) }],
    warnings: [],
  };
}

function buildDocumentGovernance(dataset: WorkspaceDataset, f: ReportFilters): Part {
  const rows = dataset.documents
    .filter((d) => (!f.category || d.category === f.category) && (!f.status || d.status === f.status) && (!f.classification || d.classification === f.classification))
    .map((d) => {
      const entity = dataset.entities.find((e) => e.id === d.entityId);
      return {
        title: d.title,
        category: d.category,
        entity: entity?.name ?? "—",
        status: DOC_STATUS_META[d.status].label,
        classification: d.classification,
        expiry: d.expiryDate ? formatDate(d.expiryDate) : "No expiry",
      };
    });
  const expired = dataset.documents.filter((d) => d.status === "expired").length;
  const expiring = dataset.documents.filter((d) => d.status === "expiring_soon").length;
  const warnings: string[] = [];
  if (expired > 0) warnings.push(`${expired} document(s) are expired.`);
  if (expiring > 0) warnings.push(`${expiring} document(s) are expiring soon.`);
  return {
    columns: [
      { key: "title", label: "Document" },
      { key: "category", label: "Category" },
      { key: "entity", label: "Entity" },
      { key: "status", label: "Status" },
      { key: "classification", label: "Classification" },
      { key: "expiry", label: "Expiry" },
    ],
    rows,
    totals: [{ label: "Documents in scope", value: String(rows.length) }],
    warnings,
  };
}

function buildOperations(dataset: WorkspaceDataset, f: ReportFilters): Part {
  const taskRows = dataset.tasks
    .filter((t) => t.status !== "completed" && t.status !== "cancelled")
    .filter((t) => (!f.priority || t.priority === f.priority) && (!f.assignee || t.assignee === f.assignee))
    .map((t) => {
      const bucket = getTaskDueBucket(t, dataset.asOf);
      return {
        item: t.title,
        kind: "Task",
        owner: t.assignee,
        priority: t.priority[0].toUpperCase() + t.priority.slice(1),
        due: formatDate(t.dueDate),
        status: bucket === "overdue" ? "Overdue" : bucket === "due_soon" ? "Due soon" : TASK_STATUS_META[t.status].label,
      };
    });
  const oblRows = dataset.operationalObligations
    .filter((o) => o.status === "open")
    .filter((o) => (!f.priority || o.priority === f.priority) && (!f.assignee || o.owner === f.assignee))
    .map((o) => {
      const rel = getObligationRelativeStatus(o, dataset.asOf);
      return {
        item: o.title,
        kind: "Obligation",
        owner: o.owner,
        priority: o.priority[0].toUpperCase() + o.priority.slice(1),
        due: formatDate(o.dueDate),
        status: OBLIGATION_STATUS_META[rel].label,
      };
    });
  const rows = [...taskRows, ...oblRows];
  const overdue = rows.filter((r) => r.status === "Overdue").length;
  return {
    columns: [
      { key: "item", label: "Item" },
      { key: "kind", label: "Type" },
      { key: "owner", label: "Owner" },
      { key: "priority", label: "Priority" },
      { key: "due", label: "Due" },
      { key: "status", label: "Status" },
    ],
    rows,
    totals: [
      { label: "Open items", value: String(rows.length) },
      { label: "Overdue", value: String(overdue) },
    ],
    warnings: overdue > 0 ? [`${overdue} open item(s) are overdue.`] : [],
  };
}

function buildApprovalActivity(dataset: WorkspaceDataset, f: ReportFilters): Part {
  const rows = dataset.approvalItems
    .filter((a) => (!f.status || a.status === f.status) && (!f.changeType || a.changeType === f.changeType))
    .map((a) => ({
      request: a.title,
      changeType: a.changeType,
      requester: a.requester,
      submitted: formatDate(a.submittedAt),
      status: APPROVAL_STATUS_META[a.status].label,
    }));
  const pending = dataset.approvalItems.filter((a) => a.status === "pending").length;
  return {
    columns: [
      { key: "request", label: "Request" },
      { key: "changeType", label: "Change type" },
      { key: "requester", label: "Requester" },
      { key: "submitted", label: "Submitted" },
      { key: "status", label: "Status" },
    ],
    rows,
    totals: [{ label: "Requests in scope", value: String(rows.length) }, { label: "Pending", value: String(pending) }],
    warnings: pending > 0 ? [`${pending} request(s) are pending decision.`] : [],
  };
}

function buildAuditActivity(dataset: WorkspaceDataset, f: ReportFilters): Part {
  const rows = dataset.auditEvents
    .filter((e) => (!f.category || e.category === f.category) && (!f.result || e.result === f.result))
    .map((e) => ({
      timestamp: formatDateTime(e.timestamp),
      actor: e.actor,
      category: AUDIT_CATEGORY_META[e.category].label,
      action: e.action,
      target: e.targetName,
      result: AUDIT_RESULT_META[e.result].label,
    }));
  return {
    columns: [
      { key: "timestamp", label: "Timestamp" },
      { key: "actor", label: "Actor" },
      { key: "category", label: "Category" },
      { key: "action", label: "Action" },
      { key: "target", label: "Target" },
      { key: "result", label: "Result" },
    ],
    rows,
    totals: [{ label: "Events in scope", value: String(rows.length) }],
    warnings: [],
  };
}

// ---------------------------------------------------------------------------
// CSV export — native, safe, deterministic
// ---------------------------------------------------------------------------

function csvEscape(value: string | number): string {
  const s = String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** Build a safe, demonstration-labelled CSV for a report result. */
export function reportToCsv(result: ReportResult): string {
  const lines: string[] = [];
  // Header metadata block (demonstration disclosure + provenance).
  lines.push(csvEscape(`VELLUM — ${result.title}`));
  lines.push(csvEscape("DEMONSTRATION DATA — synthetic, illustrative only. Not real client wealth."));
  lines.push(csvEscape(`As-of date: ${result.asOf}`));
  lines.push(csvEscape(`Generated: ${result.generatedAt}`));
  lines.push(csvEscape(`Scope: ${result.scope}`));
  if (result.appliedFilters.length > 0) {
    lines.push(csvEscape(`Filters: ${result.appliedFilters.join("; ")}`));
  }
  lines.push(""); // blank separator
  // Column headers.
  lines.push(result.columns.map((c) => csvEscape(c.label)).join(","));
  // Rows.
  for (const row of result.rows) {
    lines.push(result.columns.map((c) => csvEscape(row[c.key] ?? "")).join(","));
  }
  return lines.join("\r\n");
}

/** Deterministic, filesystem-safe filename. */
export function reportCsvFilename(result: ReportResult): string {
  const slug = result.id.replace(/[^a-z0-9-]/gi, "-").toLowerCase();
  return `vellum-${slug}-${result.asOf}.csv`;
}

export function getReportDefinition(
  dataset: WorkspaceDataset,
  id: ReportId,
): ReportDefinition | undefined {
  return dataset.reportDefinitions.find((d) => d.id === id);
}

export interface ReportFilterSpec {
  key: string;
  label: string;
  options: string[];
}

/** Selectable filters for a report, with option lists derived from the data. */
export function getReportFilters(
  dataset: WorkspaceDataset,
  id: ReportId,
): ReportFilterSpec[] {
  const uniq = (xs: string[]) => Array.from(new Set(xs)).sort();
  switch (id) {
    case "consolidated-assets":
      return [
        { key: "category", label: "Category", options: uniq(dataset.assets.map((a) => a.category)) },
      ];
    case "valuation-register":
      return [
        { key: "category", label: "Category", options: uniq(dataset.assets.map((a) => a.category)) },
        { key: "verification", label: "Verification status", options: ["verified", "needs_review", "stale"] },
      ];
    case "entity-ownership":
      return [
        { key: "type", label: "Entity type", options: uniq(dataset.entities.map((e) => e.type)) },
        { key: "jurisdiction", label: "Jurisdiction", options: uniq(dataset.entities.map((e) => e.jurisdiction)) },
      ];
    case "document-governance":
      return [
        { key: "category", label: "Category", options: uniq(dataset.documents.map((d) => d.category)) },
        { key: "status", label: "Status", options: ["current", "expiring_soon", "expired", "in_review", "archived"] },
        { key: "classification", label: "Classification", options: ["Internal", "Confidential", "Restricted"] },
      ];
    case "operations":
      return [
        { key: "priority", label: "Priority", options: ["high", "medium", "low"] },
        { key: "assignee", label: "Assignee", options: uniq([...dataset.tasks.map((t) => t.assignee), ...dataset.operationalObligations.map((o) => o.owner)]) },
      ];
    case "approval-activity":
      return [
        { key: "status", label: "Status", options: ["pending", "approved", "rejected", "returned"] },
        { key: "changeType", label: "Change type", options: uniq(dataset.approvalItems.map((a) => a.changeType)) },
      ];
    case "audit-activity":
      return [
        { key: "category", label: "Category", options: uniq(dataset.auditEvents.map((e) => e.category)) },
        { key: "result", label: "Result", options: ["success", "pending", "denied", "failed"] },
      ];
  }
}
