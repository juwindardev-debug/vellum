import type {
  DocumentCategory,
  DocumentClassification,
  DocumentRecord,
  DocumentStatus,
  WorkspaceDataset,
} from "./types";
import { daysBetween, formatDate } from "@/lib/format";

/** Lifecycle status presentation (dot + text, never colour alone). */
export const DOC_STATUS_META: Record<
  DocumentStatus,
  { label: string; tone: "positive" | "warning" | "danger" | "info" | "neutral" }
> = {
  current: { label: "Current", tone: "positive" },
  expiring_soon: { label: "Expiring soon", tone: "warning" },
  expired: { label: "Expired", tone: "danger" },
  in_review: { label: "In review", tone: "info" },
  archived: { label: "Archived", tone: "neutral" },
};

/** Access classification presentation. These are LABELS OF INTENT only. */
export const CLASSIFICATION_META: Record<
  DocumentClassification,
  { tone: "neutral" | "warning" | "danger" }
> = {
  Internal: { tone: "neutral" },
  Confidential: { tone: "warning" },
  Restricted: { tone: "danger" },
};

export interface ExpiryInfo {
  /** Human-readable expiry descriptor. */
  label: string;
  tone: "neutral" | "warning" | "danger";
  /** Days until expiry (negative = overdue), or null if no expiry. */
  days: number | null;
  /** True when within the 30-day expiring window (and not yet expired). */
  expiringSoon: boolean;
  expired: boolean;
}

export function getExpiryInfo(doc: DocumentRecord, asOf: string): ExpiryInfo {
  if (!doc.expiryDate) {
    return { label: "No expiry", tone: "neutral", days: null, expiringSoon: false, expired: false };
  }
  const days = daysBetween(asOf, doc.expiryDate);
  if (days < 0) {
    return {
      label: `Expired ${Math.abs(days)}d ago`,
      tone: "danger",
      days,
      expiringSoon: false,
      expired: true,
    };
  }
  if (days <= 30) {
    return {
      label: `Expires in ${days}d`,
      tone: "warning",
      days,
      expiringSoon: true,
      expired: false,
    };
  }
  return {
    label: `Expires ${formatDate(doc.expiryDate)}`,
    tone: "neutral",
    days,
    expiringSoon: false,
    expired: false,
  };
}

export interface DocumentSummary {
  total: number;
  current: number;
  expiringSoon: number;
  expired: number;
  inReview: number;
  archived: number;
}

/** Summary counts derived from the fixture set (never hardcoded in UI). */
export function getDocumentSummary(dataset: WorkspaceDataset): DocumentSummary {
  const docs = dataset.documents;
  const count = (s: DocumentStatus) => docs.filter((d) => d.status === s).length;
  return {
    total: docs.length,
    current: count("current"),
    expiringSoon: count("expiring_soon"),
    expired: count("expired"),
    inReview: count("in_review"),
    archived: count("archived"),
  };
}

export const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  "Legal",
  "Ownership",
  "Property",
  "Financial",
  "Insurance",
  "Contract",
  "Compliance",
];

export const DOC_STATUS_OPTIONS: { value: DocumentStatus | ""; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "current", label: "Current" },
  { value: "expiring_soon", label: "Expiring soon" },
  { value: "expired", label: "Expired" },
  { value: "in_review", label: "In review" },
  { value: "archived", label: "Archived" },
];

export const CLASSIFICATION_OPTIONS: { value: DocumentClassification | ""; label: string }[] = [
  { value: "", label: "All classifications" },
  { value: "Internal", label: "Internal" },
  { value: "Confidential", label: "Confidential" },
  { value: "Restricted", label: "Restricted" },
];

export type ExpiryWindow = "" | "expiring" | "expired" | "no_expiry";

export const EXPIRY_WINDOW_OPTIONS: { value: ExpiryWindow; label: string }[] = [
  { value: "", label: "Any expiry" },
  { value: "expiring", label: "Expiring in 30 days" },
  { value: "expired", label: "Expired" },
  { value: "no_expiry", label: "No expiry" },
];

/** Intended role access — presented for information, NOT enforced. */
export const ROLE_ACCESS: { role: string; intended: string }[] = [
  { role: "Principal", intended: "Full visibility across all classifications and entities." },
  { role: "Administrator", intended: "Manage metadata, versions and access requests across the workspace." },
  { role: "Finance Controller", intended: "Financial and valuation records; restricted legal files excluded." },
  { role: "Asset Manager", intended: "Property, insurance and asset-linked documents." },
  { role: "External Advisor", intended: "Only explicitly shared, time-bound document scopes." },
  { role: "Auditor", intended: "Read-only access to governance, ownership and financial records." },
];
