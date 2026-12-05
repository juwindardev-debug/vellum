/**
 * VELLUM domain contracts (Workstream 1).
 *
 * These are the typed data contracts shared by fixtures, selectors, and UI.
 * In Workstream 4 the fixtures are replaced by a Neon + Drizzle repository that
 * must conform to these same types — no UI code needs to change.
 */

export type CurrencyCode = "IDR" | "USD" | "SGD";

/** Verification lifecycle for a reported figure / record. */
export type VerificationStatus = "verified" | "needs_review" | "stale";

/** Asset taxonomy used for filtering and allocation. */
export type AssetCategory =
  | "Real estate"
  | "Business holding"
  | "Private investment"
  | "Cash & deposits"
  | "Collectibles";

/** Ownership posture of an entity within the structure. */
export type OwnershipType = "direct" | "indirect";

export type EntityType =
  | "Holding company"
  | "Property group"
  | "Operating group"
  | "Asset entity"
  | "Subsidiary";

/**
 * A legal entity (holding company, group, or asset-owning SPV).
 * `ownershipPercent` is the DIRECT stake held by its parent (edge percentage),
 * not a rolled-up effective figure — effective ownership is computed explicitly
 * in the selectors and shown with its path.
 */
export interface Entity {
  id: string;
  name: string;
  /** Full registered legal name (synthetic). */
  legalName: string;
  type: EntityType;
  ownershipType: OwnershipType;
  ownershipPercent: number;
  /** Parent entity id, or null for the principal holding company. */
  parentId: string | null;
  jurisdiction: string;
  /** Masked, synthetic registration reference, e.g. "SG-2019-•••4821". */
  registrationRef: string;
  /** Incorporation date, ISO `YYYY-MM-DD`. */
  incorporationDate: string;
  status: "active" | "dormant";
  /** Synthetic primary contact label (role, not a real person). */
  primaryContact: string;
  /** Reported currency of the entity. */
  currency: CurrencyCode;
  /** Last metadata update, ISO datetime. */
  updatedAt: string;
  /** Assets under this entity, illustrative count. */
  assetCount: number;
}

/** An ownership party is either a legal entity or a synthetic individual. */
export type OwnerPartyType = "entity" | "individual";

/** A synthetic individual/principal that can hold ownership. */
export interface OwnerParty {
  id: string;
  type: "individual";
  displayName: string;
  /** Role label, e.g. "Principal", "Family office co-investor". */
  role: string;
  jurisdiction: string;
}

export type OwnershipRelationshipType =
  | "ordinary_shares"
  | "preference_shares"
  | "beneficial"
  | "trust";

/**
 * A DIRECT ownership relationship (one edge in the structure). Percentages are
 * direct and must not be summed across unrelated shareholders. Effective
 * (indirect) ownership is derived in selectors via documented path products.
 */
export interface OwnershipRelationship {
  id: string;
  /** Owning party id (an entity id when ownerPartyType === "entity"). */
  ownerPartyId: string;
  ownerPartyType: OwnerPartyType;
  /** The entity being owned. */
  ownedEntityId: string;
  /** Direct ownership percentage of this single relationship. */
  directPercent: number;
  relationshipType: OwnershipRelationshipType;
  /** Effective-from date, ISO `YYYY-MM-DD`. */
  effectiveFrom: string;
  /** Effective-to date (null = current), ISO `YYYY-MM-DD`. */
  effectiveTo: string | null;
  verification: VerificationStatus;
}

export type EntityHistoryKind =
  | "incorporated"
  | "ownership_change"
  | "registered_office"
  | "director_change"
  | "status_change"
  | "document_recorded";

/** An immutable sample of a material entity event (demonstration data). */
export interface EntityHistoryEvent {
  id: string;
  entityId: string;
  /** ISO `YYYY-MM-DD`. */
  date: string;
  actor: string;
  summary: string;
  kind: EntityHistoryKind;
}

// ---------------------------------------------------------------------------
// Document domain
// ---------------------------------------------------------------------------

export type DocumentCategory =
  | "Legal"
  | "Ownership"
  | "Property"
  | "Financial"
  | "Insurance"
  | "Contract"
  | "Compliance";

export type DocumentStatus =
  | "current"
  | "expiring_soon"
  | "expired"
  | "in_review"
  | "archived";

/** Access classification — a label of intent, NOT an enforced permission. */
export type DocumentClassification = "Internal" | "Confidential" | "Restricted";

/** A structured sample-preview template keyed to a document type. */
export type DocumentPreviewKind =
  | "title"
  | "agreement"
  | "policy"
  | "valuation"
  | "statement"
  | "generic";

/** One version in a document's append-only history. */
export interface DocumentVersion {
  id: string;
  versionLabel: string;
  /** ISO `YYYY-MM-DD`. */
  recordedDate: string;
  recordedBy: string;
  changeSummary: string;
  status: "current" | "superseded";
}

/** A document record — metadata only. No binaries or public URLs exist. */
export interface DocumentRecord {
  id: string;
  title: string;
  category: DocumentCategory;
  /** Specific type label, e.g. "Certificate of Title". */
  type: string;
  fileName: string;
  /** File extension / MIME family label, e.g. "PDF". */
  fileExtension: string;
  /** Human-readable size, e.g. "4.2 MB". */
  sizeLabel: string;
  /** Current version label, e.g. "v3". */
  versionLabel: string;
  /** Linked entity id. */
  entityId: string;
  /** Optional linked asset id (Workstream 1 fixtures). */
  assetId: string | null;
  /** ISO `YYYY-MM-DD`. */
  issueDate: string;
  /** ISO `YYYY-MM-DD`, or null if it does not expire. */
  expiryDate: string | null;
  /** ISO `YYYY-MM-DD`. */
  recordedDate: string;
  /** ISO datetime. */
  updatedAt: string;
  status: DocumentStatus;
  classification: DocumentClassification;
  /** Human-readable intended access scope (label of intent only). */
  accessScopeLabel: string;
  /** Recording party label (synthetic). */
  owner: string;
  /** Provenance label, e.g. "Client upload (demonstration)". */
  sourceLabel: string;
  /** Whether a synthetic sample preview is available in the UI. */
  hasSyntheticPreview: boolean;
  /** Preview template to render. */
  previewKind: DocumentPreviewKind;
  /** Append-only version history, newest first. */
  versions: DocumentVersion[];
}

/** One point in an asset's valuation history. Append-only by design. */
export interface ValuationPoint {
  /** Valuation date, ISO `YYYY-MM-DD`. */
  date: string;
  /** Reported value in whole units of the asset currency. */
  value: number;
  source: string;
  status: VerificationStatus;
}

/** A document linked to an asset (metadata only — no public URLs ever). */
export interface AssetDocument {
  id: string;
  title: string;
  /** Document type label, e.g. "Certificate of Title". */
  type: string;
  /** Human-readable size, e.g. "4.2 MB". */
  size: string;
  updatedAt: string;
  access: "Restricted" | "Internal" | "Advisors";
}

/** A registered asset and its reported (illustrative) position. */
export interface Asset {
  id: string;
  name: string;
  category: AssetCategory;
  entityId: string;
  /** Reported value in whole units of `currency`. */
  reportedValue: number;
  currency: CurrencyCode;
  /** Date of the current reported valuation, ISO `YYYY-MM-DD`. */
  valuationDate: string;
  /** Valuation method/source, e.g. "Independent appraisal". */
  valuationSource: string;
  verification: VerificationStatus;
  /** Ownership stake in the asset, percent. */
  ownershipPercent: number;
  /** Headline location or descriptor. */
  location: string;
  /** Short one-line summary for the detail panel. */
  summary: string;
  /** Append-only valuation history, newest first. */
  valuations: ValuationPoint[];
  documents: AssetDocument[];
}

/** A pending approval request (maker-checker). */
export interface ApprovalRequest {
  id: string;
  title: string;
  type: "Valuation update" | "Document access" | "Entity creation" | "Status change";
  submittedBy: string;
  submittedAt: string; // ISO datetime
  targetRecord: string;
  /** For valuation-type requests. */
  previousValue?: number;
  proposedValue?: number;
  currency: CurrencyCode;
}

/** An upcoming obligation / renewal. */
export interface Obligation {
  id: string;
  title: string;
  /** Owning team or entity descriptor. */
  owner: string;
  category: string;
  /** Due date, ISO `YYYY-MM-DD`. */
  dueDate: string;
  priority: "high" | "medium" | "low";
  status: "due_soon" | "scheduled" | "overdue";
}

/** A traceable activity/audit entry. */
export interface ActivityEvent {
  id: string;
  actor: string;
  action: string;
  target: string;
  /** ISO datetime. */
  timestamp: string;
  kind: "submitted" | "approved" | "uploaded" | "updated" | "access";
}

/** A single month in the reported-asset time series. */
export interface ReportSeriesPoint {
  /** Period label, e.g. "Dec 2026". */
  period: string;
  /** ISO date for the period end. */
  date: string;
  /** Approved reported asset value (compact whole value). */
  reportedAssets: number;
  /** Prior-period comparison series (same value basis). */
  priorPeriod: number;
}

// ===========================================================================
// Workstream 3 — Operations & Governance domain
// ===========================================================================

export type Priority = "high" | "medium" | "low";

/** Explicit task lifecycle status (relative overdue is derived, not stored). */
export type TaskStatus =
  | "not_started"
  | "in_progress"
  | "blocked"
  | "completed"
  | "cancelled";

/** A sample of an operational item's activity/comments (immutable demo data). */
export interface ItemActivityEntry {
  id: string;
  date: string; // ISO datetime
  actor: string;
  summary: string;
}

export interface OperationalTask {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  category: string;
  assignee: string;
  entityId: string | null;
  assetId: string | null;
  documentId: string | null;
  /** Due date, ISO `YYYY-MM-DD`. */
  dueDate: string;
  /** Last updated, ISO datetime. */
  updatedAt: string;
  activity: ItemActivityEntry[];
}

/**
 * Base obligation lifecycle. The *relative* status (overdue / due soon /
 * upcoming) is derived from `dueDate` vs. the dataset reference date and this
 * base status — never stored, so counts stay deterministic.
 */
export type ObligationLifecycle = "open" | "completed" | "cancelled";

export interface OperationalObligation {
  id: string;
  title: string;
  category: string;
  entityId: string | null;
  assetId: string | null;
  documentId: string | null;
  owner: string;
  /** Due date, ISO `YYYY-MM-DD`. */
  dueDate: string;
  /** Reminder lead time in days. */
  reminderLeadDays: number;
  status: ObligationLifecycle;
  priority: Priority;
  sourceRef: string;
  updatedAt: string;
}

// --- Approval Center (rich, distinct from the lightweight Overview summary) ---

export type ApprovalStatus = "pending" | "approved" | "rejected" | "returned";

export type ApprovalChangeType =
  | "Asset valuation update"
  | "Ownership record amendment"
  | "Entity profile update"
  | "Document classification change"
  | "Obligation date change";

/** One field-level before/proposed comparison. */
export interface ApprovalChange {
  field: string;
  before: string;
  proposed: string;
}

export interface ApprovalHistoryEntry {
  id: string;
  date: string; // ISO datetime
  actor: string;
  decision: "submitted" | "approved" | "rejected" | "returned" | "commented";
  note: string;
}

export interface ApprovalItem {
  id: string;
  title: string;
  changeType: ApprovalChangeType;
  status: ApprovalStatus;
  priority: Priority;
  requester: string;
  /** ISO datetime. */
  submittedAt: string;
  /** Decision deadline, ISO `YYYY-MM-DD` (optional). */
  decisionDeadline: string | null;
  entityId: string | null;
  assetId: string | null;
  documentId: string | null;
  reason: string;
  changes: ApprovalChange[];
  supportingRefs: string[];
  reviewerGuidance: string;
  history: ApprovalHistoryEntry[];
}

// --- Reports ---

export type ReportId =
  | "consolidated-assets"
  | "entity-ownership"
  | "valuation-register"
  | "document-governance"
  | "operations"
  | "approval-activity"
  | "audit-activity";

export interface ReportDefinition {
  id: ReportId;
  title: string;
  purpose: string;
  dataCoverage: string;
  /** Selectable filters this report supports. */
  filters: string[];
  /** Seeded "last generated" metadata (clearly synthetic). */
  lastGenerated: string;
  limitations: string;
}

export interface ReportColumn {
  key: string;
  label: string;
  align?: "left" | "right";
}

/** A generated report result (rows derived from source records). */
export interface ReportResult {
  id: ReportId;
  title: string;
  columns: ReportColumn[];
  rows: Record<string, string | number>[];
  /** Optional aggregate totals to display above the table. */
  totals: { label: string; value: string }[];
  asOf: string;
  generatedAt: string;
  scope: string;
  warnings: string[];
  /** Applied filters, for display. */
  appliedFilters: string[];
}

// --- Audit & Activity ---

export type AuditCategory =
  | "approval"
  | "document"
  | "entity"
  | "asset"
  | "task"
  | "obligation"
  | "access"
  | "admin"
  | "system";

export type AuditResult = "success" | "pending" | "denied" | "failed";

export interface AuditEvent {
  id: string;
  timestamp: string; // ISO datetime
  actor: string;
  actorRole: string;
  category: AuditCategory;
  action: string;
  targetType: string;
  targetId: string;
  targetName: string;
  entityId: string | null;
  summary: string;
  result: AuditResult;
  context: string;
}

// --- Administration ---

export type MemberStatus = "active" | "invited" | "suspended";

export interface WorkspaceMember {
  id: string;
  name: string;
  role: string;
  email: string;
  status: MemberStatus;
  lastActive: string; // ISO datetime
  mfa: boolean;
}

export interface WorkspaceRole {
  id: string;
  name: string;
  description: string;
}

export type PermissionLevel = "full" | "manage" | "edit" | "view" | "approve" | "none";

export type PermissionModule =
  | "Overview"
  | "Assets"
  | "Entities"
  | "Documents"
  | "Operations"
  | "Approvals"
  | "Reports"
  | "Audit"
  | "Administration";

export interface PermissionMatrixEntry {
  roleId: string;
  module: PermissionModule;
  level: PermissionLevel;
}

export interface WorkspaceProfile {
  name: string;
  legalName: string;
  descriptor: string;
  workspaceId: string;
  region: string;
  plan: string;
  createdAt: string;
  reportingCurrency: string;
  dataResidency: string;
}

export interface IntegrationStatus {
  id: string;
  name: string;
  category: string;
  status: "connected" | "planned" | "not_configured";
  note: string;
}

export interface SecurityChecklistItem {
  id: string;
  label: string;
  status: "implemented_ui" | "pending_backend";
  note: string;
}

/** The full synthetic workspace dataset. */
export interface WorkspaceDataset {
  /** Reference "as at" date all figures are reported against. */
  asOf: string;
  /** Reporting currency for consolidated figures. */
  baseCurrency: CurrencyCode;
  /** Display name of the workspace. */
  workspaceName: string;
  /** Consolidated reported liabilities in whole base-currency units. */
  reportedLiabilities: number;
  /** Human-readable data-freshness descriptor for the banner. */
  freshness: DataFreshness;
  entities: Entity[];
  assets: Asset[];
  approvals: ApprovalRequest[];
  obligations: Obligation[];
  activity: ActivityEvent[];
  /** 12-month reported asset position series. */
  reportSeries: ReportSeriesPoint[];
  /** Workstream 2 — ownership intelligence. */
  ownerParties: OwnerParty[];
  ownership: OwnershipRelationship[];
  entityHistory: EntityHistoryEvent[];
  /** Workstream 2 — document governance. */
  documents: DocumentRecord[];
  /** Workstream 3 — Operations & Governance. */
  tasks: OperationalTask[];
  operationalObligations: OperationalObligation[];
  approvalItems: ApprovalItem[];
  auditEvents: AuditEvent[];
  reportDefinitions: ReportDefinition[];
  members: WorkspaceMember[];
  roles: WorkspaceRole[];
  permissionMatrix: PermissionMatrixEntry[];
  workspaceProfile: WorkspaceProfile;
  integrations: IntegrationStatus[];
  securityChecklist: SecurityChecklistItem[];
}

export interface DataFreshness {
  /** When the dataset was last reconciled, ISO datetime. */
  lastUpdated: string;
  /** Overall freshness of the register. */
  overall: "fresh" | "aging" | "stale";
  /** Records past their review date. */
  staleRecords: number;
  /** Records awaiting first/again review. */
  needsReviewRecords: number;
}

/** Consolidated KPI shape returned by selectors. */
export interface ConsolidatedPosition {
  totalReportedAssets: number;
  reportedLiabilities: number;
  netReportedPosition: number;
  /** Year-on-year change of reported assets, percent. */
  assetsChangePercent: number;
  /** Year-on-year change of net position, percent. */
  netChangePercent: number;
  /** Approved vs. unverified split of reported assets (value). */
  approvedAssetsValue: number;
  unverifiedAssetsValue: number;
}

export interface VerificationBreakdown {
  verified: { count: number; value: number };
  needsReview: { count: number; value: number };
  stale: { count: number; value: number };
  totalCount: number;
}

export interface AllocationSlice {
  category: AssetCategory;
  value: number;
  count: number;
  /** Share of total reported assets, percent. */
  percent: number;
}
