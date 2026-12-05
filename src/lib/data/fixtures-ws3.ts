import type {
  ApprovalItem,
  ApprovalChange,
  ApprovalHistoryEntry,
  ApprovalChangeType,
  ApprovalStatus,
  AuditEvent,
  AuditCategory,
  AuditResult,
  IntegrationStatus,
  OperationalObligation,
  OperationalTask,
  PermissionLevel,
  PermissionMatrixEntry,
  PermissionModule,
  Priority,
  ReportDefinition,
  SecurityChecklistItem,
  TaskStatus,
  WorkspaceMember,
  WorkspaceProfile,
  WorkspaceRole,
} from "./types";

/**
 * Workstream 3 synthetic fixtures — Operations & Governance.
 *
 * Deterministic, referentially valid against WS1/WS2 fixtures. All names,
 * figures, dates and events are invented demonstration data. `REF` is the single
 * reference date; relative statuses (overdue / due soon) are DERIVED from it in
 * selectors so counts and screenshots never drift with the machine clock.
 */

export const REF = "2026-12-04";

/** Add `days` (can be negative) to an ISO date, returning ISO `YYYY-MM-DD`. */
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function dt(isoDate: string, hhmm = "09:00"): string {
  return `${isoDate}T${hhmm}:00`;
}

// Valid ids from WS1 / WS2 (for referential integrity).
const ENT = {
  holding: "ent-holding",
  property: "ent-property",
  industrial: "ent-industrial",
  ventures: "ent-ventures",
  hospitality: "ent-hospitality",
  northquay: "ent-northquay",
  meridian: "ent-meridian",
  senayan: "ent-senayan",
} as const;
const ASSET = {
  meridian: "a-meridian",
  northquay: "a-northquay",
  cendana: "a-cendana",
  senayan: "a-senayan",
  batam: "a-batam",
  kemang: "a-kemang",
  sgbonds: "a-sgbonds",
} as const;
const DOC = {
  title: "doc-title-meridian",
  lease: "doc-lease-senayan",
  insurance: "doc-insurance-northquay",
  valuation: "doc-valuation-cendana",
  aoa: "doc-aoa-holding",
} as const;

// ---------------------------------------------------------------------------
// Members, roles, permission matrix
// ---------------------------------------------------------------------------

export const members: WorkspaceMember[] = [
  { id: "mem-1", name: "Alexandra Morgan", role: "Principal", email: "a.morgan@aurelia.demo", status: "active", lastActive: dt("2026-12-04", "08:12"), mfa: true },
  { id: "mem-2", name: "Priya Nair", role: "Workspace Admin", email: "p.nair@aurelia.demo", status: "active", lastActive: dt("2026-12-04", "07:40"), mfa: true },
  { id: "mem-3", name: "Daniel Lee", role: "Finance Controller", email: "d.lee@aurelia.demo", status: "active", lastActive: dt("2026-12-03", "17:05"), mfa: true },
  { id: "mem-4", name: "Nadia Putri", role: "Asset Manager", email: "n.putri@aurelia.demo", status: "active", lastActive: dt("2026-12-03", "15:22"), mfa: false },
  { id: "mem-5", name: "Rizky Pratama", role: "Operations Manager", email: "r.pratama@aurelia.demo", status: "active", lastActive: dt("2026-12-04", "09:18"), mfa: true },
  { id: "mem-6", name: "Maya Santoso", role: "Advisor", email: "m.santoso@advisor.demo", status: "invited", lastActive: dt("2026-11-28", "11:00"), mfa: false },
  { id: "mem-7", name: "Samuel Ong", role: "Auditor", email: "s.ong@audit.demo", status: "active", lastActive: dt("2026-12-02", "14:31"), mfa: true },
  { id: "mem-8", name: "Grace Tan", role: "Finance Controller", email: "g.tan@aurelia.demo", status: "suspended", lastActive: dt("2026-11-15", "10:09"), mfa: false },
];

export const roles: WorkspaceRole[] = [
  { id: "role-principal", name: "Principal", description: "Workspace owner. Full visibility and authority across the structure." },
  { id: "role-admin", name: "Workspace Admin", description: "Manages members, configuration and governance metadata." },
  { id: "role-finance", name: "Finance Controller", description: "Owns financial records, valuations and reporting accuracy." },
  { id: "role-asset", name: "Asset Manager", description: "Maintains assets, valuations and asset-linked documents." },
  { id: "role-ops", name: "Operations Manager", description: "Runs tasks, obligations and day-to-day follow-ups." },
  { id: "role-advisor", name: "Advisor", description: "External advisor with scoped, read-oriented access." },
  { id: "role-auditor", name: "Auditor", description: "Read-only oversight across governance and financial records." },
];

const MODULES: PermissionModule[] = [
  "Overview", "Assets", "Entities", "Documents", "Operations", "Approvals", "Reports", "Audit", "Administration",
];

type RoleRow = Partial<Record<PermissionModule, PermissionLevel>>;
const matrixByRole: Record<string, RoleRow> = {
  "role-principal": { Overview: "full", Assets: "full", Entities: "full", Documents: "full", Operations: "full", Approvals: "approve", Reports: "full", Audit: "view", Administration: "full" },
  "role-admin": { Overview: "view", Assets: "manage", Entities: "manage", Documents: "manage", Operations: "manage", Approvals: "view", Reports: "view", Audit: "view", Administration: "full" },
  "role-finance": { Overview: "view", Assets: "edit", Entities: "view", Documents: "view", Operations: "edit", Approvals: "approve", Reports: "manage", Audit: "none", Administration: "none" },
  "role-asset": { Overview: "view", Assets: "edit", Entities: "edit", Documents: "edit", Operations: "edit", Approvals: "view", Reports: "view", Audit: "none", Administration: "none" },
  "role-ops": { Overview: "view", Assets: "view", Entities: "view", Documents: "view", Operations: "manage", Approvals: "view", Reports: "view", Audit: "none", Administration: "none" },
  "role-advisor": { Overview: "view", Assets: "view", Entities: "none", Documents: "view", Operations: "none", Approvals: "none", Reports: "view", Audit: "none", Administration: "none" },
  "role-auditor": { Overview: "view", Assets: "view", Entities: "view", Documents: "view", Operations: "view", Approvals: "view", Reports: "view", Audit: "view", Administration: "none" },
};

export const permissionMatrix: PermissionMatrixEntry[] = roles.flatMap((r) =>
  MODULES.map((m) => ({
    roleId: r.id,
    module: m,
    level: (matrixByRole[r.id]?.[m] ?? "none") as PermissionLevel,
  })),
);

export const workspaceProfile: WorkspaceProfile = {
  name: "Aurelia Holdings Group",
  legalName: "Aurelia Holdings Group Pte. Ltd.",
  descriptor: "Private Office Workspace",
  workspaceId: "ws-aurelia-01",
  region: "Asia Pacific / Singapore",
  plan: "Private Office (demonstration)",
  createdAt: "2019-03-14",
  reportingCurrency: "IDR",
  dataResidency: "ap-southeast (demonstration)",
};

export const integrations: IntegrationStatus[] = [
  { id: "int-1", name: "Neon PostgreSQL", category: "Database", status: "planned", note: "Server-side persistence planned for Workstream 4." },
  { id: "int-2", name: "Neon Object Storage", category: "Storage", status: "planned", note: "Private document storage & signed URLs planned for Workstream 4." },
  { id: "int-3", name: "Netlify", category: "Hosting", status: "planned", note: "Deployment target (free tier). Not configured in this workstream." },
  { id: "int-4", name: "Bank / custodian feed", category: "Financial", status: "not_configured", note: "No external financial integrations in this demonstration." },
  { id: "int-5", name: "Email / notifications", category: "Notifications", status: "not_configured", note: "No notification delivery is implemented." },
];

export const securityChecklist: SecurityChecklistItem[] = [
  { id: "sec-1", label: "Role-based access model defined", status: "implemented_ui", note: "Roles and a permission matrix are presented as a design reference." },
  { id: "sec-2", label: "Synthetic-data labelling on records", status: "implemented_ui", note: "Demonstration-data notices shown across workspace pages." },
  { id: "sec-3", label: "Read-only audit presentation", status: "implemented_ui", note: "Seeded events shown read-only; not security-grade." },
  { id: "sec-4", label: "Enforced authentication", status: "pending_backend", note: "Requires Workstream 4 (auth provider + sessions)." },
  { id: "sec-5", label: "Server-side authorization enforcement", status: "pending_backend", note: "Requires Workstream 4. UI roles are not enforced." },
  { id: "sec-6", label: "Immutable, durable audit logging", status: "pending_backend", note: "Requires Workstream 4 persistence." },
  { id: "sec-7", label: "Document storage with signed URLs", status: "pending_backend", note: "Requires Workstream 4 object storage." },
];

// ---------------------------------------------------------------------------
// Operational tasks (~30)
// ---------------------------------------------------------------------------

const taskSeed: Array<{
  t: string; c: string; s: TaskStatus; p: Priority; a: string;
  e?: string; as?: string; d?: string; due: number; desc: string;
}> = [
  { t: "Renew property insurance — Meridian Estate", c: "Insurance", s: "in_progress", p: "high", a: "Nadia Putri", e: ENT.meridian, as: ASSET.meridian, d: DOC.insurance, due: 5, desc: "Coordinate renewal quotes and confirm coverage continuity before expiry." },
  { t: "Complete Q4 entity review — Aurelia Ventures", c: "Review", s: "in_progress", p: "medium", a: "Daniel Lee", e: ENT.ventures, due: 10, desc: "Reconcile ownership records and confirm registered particulars." },
  { t: "Annual audit fieldwork scheduling", c: "Audit", s: "not_started", p: "high", a: "Samuel Ong", e: ENT.holding, due: 14, desc: "Agree fieldwork window with external auditors." },
  { t: "Cendana valuation review", c: "Valuation", s: "blocked", p: "high", a: "Nadia Putri", e: ENT.industrial, as: ASSET.cendana, due: -2, desc: "Awaiting independent appraisal before approving updated valuation." },
  { t: "Shareholder agreement renewal — Ventures", c: "Legal", s: "not_started", p: "medium", a: "Priya Nair", e: ENT.ventures, due: 18, desc: "Prepare renewal pack for the shareholder agreement." },
  { t: "Reconcile custodian statement — Sovereign Bonds", c: "Finance", s: "in_progress", p: "medium", a: "Grace Tan", e: ENT.ventures, as: ASSET.sgbonds, due: 7, desc: "Match positions to custodian statement and resolve breaks." },
  { t: "Update AML/KYC file — Aurelia Capital", c: "Compliance", s: "not_started", p: "high", a: "Priya Nair", e: ENT.holding, d: DOC.aoa, due: 12, desc: "Refresh beneficial ownership declarations." },
  { t: "Senayan head lease review", c: "Contract", s: "in_progress", p: "high", a: "Nadia Putri", e: ENT.senayan, as: ASSET.senayan, d: DOC.lease, due: 3, desc: "Review lease terms ahead of expiry." },
  { t: "Batam data centre maintenance window", c: "Maintenance", s: "not_started", p: "medium", a: "Rizky Pratama", e: ENT.industrial, as: ASSET.batam, due: 21, desc: "Schedule quarterly maintenance with facilities vendor." },
  { t: "Kemang residences handover checklist", c: "Operations", s: "in_progress", p: "low", a: "Rizky Pratama", e: ENT.property, as: ASSET.kemang, due: 9, desc: "Confirm handover documentation completeness." },
  { t: "Property tax filing — Industrial", c: "Compliance", s: "completed", p: "medium", a: "Grace Tan", e: ENT.industrial, due: -6, desc: "Filed annual property tax returns." },
  { t: "Vendor master agreement review", c: "Contract", s: "in_progress", p: "low", a: "Priya Nair", e: ENT.industrial, due: 16, desc: "Legal review of master service agreement." },
  { t: "Quarterly board pack preparation", c: "Reporting", s: "not_started", p: "high", a: "Daniel Lee", e: ENT.holding, due: 8, desc: "Consolidate financials for the quarterly board pack." },
  { t: "Insurance schedule update — Collectibles", c: "Insurance", s: "blocked", p: "medium", a: "Nadia Putri", e: ENT.property, due: 4, desc: "Awaiting updated appraisal before adjusting cover." },
  { t: "North Quay logistics service agreement renewal", c: "Contract", s: "in_progress", p: "medium", a: "Rizky Pratama", e: ENT.northquay, as: ASSET.northquay, due: 11, desc: "Negotiate renewal terms with primary counterparty." },
  { t: "Entity profile update — Meridian Estate", c: "Review", s: "not_started", p: "low", a: "Priya Nair", e: ENT.meridian, due: 25, desc: "Confirm director and registered office details." },
  { t: "Treasury bill ladder roll-over", c: "Finance", s: "completed", p: "medium", a: "Grace Tan", e: ENT.ventures, due: -3, desc: "Executed scheduled T-bill roll-over." },
  { t: "Data centre lease expiry tracking", c: "Contract", s: "not_started", p: "low", a: "Rizky Pratama", e: ENT.industrial, due: 30, desc: "Track data centre lease expiry and renewal options." },
  { t: "Art collection provenance update", c: "Compliance", s: "cancelled", p: "low", a: "Nadia Putri", e: ENT.property, due: 6, desc: "Cancelled pending revised catalogue." },
  { t: "Hospitality licensing review", c: "Compliance", s: "in_progress", p: "high", a: "Rizky Pratama", e: ENT.hospitality, due: 2, desc: "Verify operating licences for hospitality venues." },
  { t: "Valuation register reconciliation", c: "Valuation", s: "not_started", p: "medium", a: "Daniel Lee", e: ENT.holding, due: 13, desc: "Reconcile register totals against approved valuations." },
  { t: "Insurance renewal — Hospitality venues", c: "Insurance", s: "in_progress", p: "high", a: "Nadia Putri", e: ENT.hospitality, due: -1, desc: "Address lapsed public liability cover." },
  { t: "Board resolution filing — Industrial", c: "Legal", s: "not_started", p: "medium", a: "Priya Nair", e: ENT.industrial, due: 17, desc: "File executed board resolutions with the registry." },
  { t: "Vendor payment run approval", c: "Finance", s: "in_progress", p: "medium", a: "Grace Tan", e: ENT.holding, due: 1, desc: "Prepare payment run for approval." },
  { t: "Archive legacy insurance schedules", c: "Operations", s: "completed", p: "low", a: "Rizky Pratama", e: ENT.property, due: -9, desc: "Archived superseded insurance schedules." },
  { t: "Semarang retail plaza review", c: "Review", s: "not_started", p: "low", a: "Nadia Putri", e: ENT.property, due: 28, desc: "Annual review of retail plaza performance." },
  { t: "Document classification audit", c: "Compliance", s: "in_progress", p: "medium", a: "Priya Nair", e: ENT.holding, due: 15, desc: "Review classification labels across the vault." },
  { t: "Trust deed periodic review — Meridian", c: "Legal", s: "not_started", p: "high", a: "Priya Nair", e: ENT.meridian, due: 20, desc: "Periodic review of trust deed terms." },
  { t: "Facilities vendor renegotiation", c: "Operations", s: "blocked", p: "low", a: "Rizky Pratama", e: ENT.industrial, due: 22, desc: "Blocked pending budget sign-off." },
  { t: "KYC refresh — Advisor onboarding", c: "Compliance", s: "not_started", p: "medium", a: "Priya Nair", e: ENT.holding, due: 19, desc: "Complete KYC for incoming advisor." },
];

export const tasks: OperationalTask[] = taskSeed.map((s, i) => {
  const id = `task-${String(i + 1).padStart(2, "0")}`;
  const dueDate = addDays(REF, s.due);
  const updatedAt = dt(addDays(REF, -((i % 6) + 1)), `${9 + (i % 8)}:${String((i * 7) % 60).padStart(2, "0")}`);
  const activity: OperationalTask["activity"] = [
    { id: `${id}-a1`, date: dt(addDays(REF, -((i % 10) + 3))), actor: s.a, summary: "Created and assigned the task." },
    { id: `${id}-a2`, date: updatedAt, actor: s.a, summary: s.s === "blocked" ? "Flagged as blocked pending input." : "Progress note added." },
  ];
  return {
    id,
    title: s.t,
    description: s.desc,
    status: s.s,
    priority: s.p,
    category: s.c,
    assignee: s.a,
    entityId: s.e ?? null,
    assetId: s.as ?? null,
    documentId: s.d ?? null,
    dueDate,
    updatedAt,
    activity,
  };
});

// ---------------------------------------------------------------------------
// Operational obligations (~18)
// ---------------------------------------------------------------------------

const obligationSeed: Array<{
  t: string; c: string; owner: string; e?: string; as?: string; d?: string;
  due: number; lead: number; s: OperationalObligation["status"]; p: Priority; ref: string;
}> = [
  { t: "Property insurance renewal — Meridian Estate", c: "Insurance renewal", owner: "Nadia Putri", e: ENT.meridian, as: ASSET.meridian, d: DOC.insurance, due: 5, lead: 30, s: "open", p: "high", ref: "Policy MRD-2025-118" },
  { t: "Head lease expiry — Senayan Office Tower", c: "Contract renewal", owner: "Nadia Putri", e: ENT.senayan, as: ASSET.senayan, d: DOC.lease, due: 27, lead: 60, s: "open", p: "high", ref: "Lease SNG-2024-07" },
  { t: "Operating licence renewal — Hospitality", c: "Licence / permit expiry", owner: "Rizky Pratama", e: ENT.hospitality, due: -4, lead: 30, s: "open", p: "high", ref: "Licence HOS-2024-33" },
  { t: "Quarterly entity review — Aurelia Ventures", c: "Periodic document review", owner: "Daniel Lee", e: ENT.ventures, due: 10, lead: 14, s: "open", p: "medium", ref: "Review Q4-2026" },
  { t: "Data centre maintenance — Batam", c: "Property / asset maintenance", owner: "Rizky Pratama", e: ENT.industrial, as: ASSET.batam, due: 21, lead: 21, s: "open", p: "medium", ref: "Maint DC-BTM-04" },
  { t: "Public liability insurance — Hospitality", c: "Insurance renewal", owner: "Nadia Putri", e: ENT.hospitality, due: -10, lead: 30, s: "open", p: "high", ref: "Policy HOS-LIA-77" },
  { t: "Tax compliance certificate — Industrial", c: "Licence / permit expiry", owner: "Grace Tan", e: ENT.industrial, due: 16, lead: 30, s: "open", p: "medium", ref: "TaxCert IND-2026" },
  { t: "AML/KYC file refresh — Aurelia Capital", c: "Periodic document review", owner: "Priya Nair", e: ENT.holding, d: DOC.aoa, due: 12, lead: 30, s: "open", p: "high", ref: "KYC CAP-2026" },
  { t: "Vendor master agreement renewal", c: "Contract renewal", owner: "Priya Nair", e: ENT.industrial, due: 34, lead: 45, s: "open", p: "low", ref: "MSA IND-2026" },
  { t: "Marine cargo policy expiry — Timber", c: "Insurance renewal", owner: "Nadia Putri", e: ENT.ventures, due: -1, lead: 30, s: "open", p: "medium", ref: "Policy TMB-CARGO-12" },
  { t: "Trust deed periodic review — Meridian", c: "Periodic document review", owner: "Priya Nair", e: ENT.meridian, due: 45, lead: 60, s: "open", p: "medium", ref: "Trust MRD-TD-01" },
  { t: "Building fire-safety inspection — Kemang", c: "Property / asset maintenance", owner: "Rizky Pratama", e: ENT.property, as: ASSET.kemang, due: 8, lead: 14, s: "open", p: "medium", ref: "Inspection KMG-FS-09" },
  { t: "Property tax filing — Property group", c: "Licence / permit expiry", owner: "Grace Tan", e: ENT.property, due: -20, lead: 30, s: "completed", p: "medium", ref: "Tax PROP-2025" },
  { t: "Board resolution filing — Industrial", c: "Periodic document review", owner: "Priya Nair", e: ENT.industrial, due: 17, lead: 21, s: "open", p: "medium", ref: "BoardRes IND-2026" },
  { t: "Logistics service agreement renewal", c: "Contract renewal", owner: "Rizky Pratama", e: ENT.northquay, as: ASSET.northquay, due: 11, lead: 30, s: "open", p: "medium", ref: "Svc NQ-2026" },
  { t: "Collectibles insurance schedule review", c: "Insurance renewal", owner: "Nadia Putri", e: ENT.property, due: 60, lead: 60, s: "open", p: "low", ref: "Policy ART-SCH-03" },
  { t: "Regulatory annual filing — Ventures", c: "Licence / permit expiry", owner: "Grace Tan", e: ENT.ventures, due: -35, lead: 45, s: "completed", p: "medium", ref: "Filing VEN-2025" },
  { t: "Warehouse safety audit — Cikarang", c: "Property / asset maintenance", owner: "Rizky Pratama", e: ENT.industrial, due: 40, lead: 30, s: "cancelled", p: "low", ref: "Audit CKR-SA-02" },
];

export const operationalObligations: OperationalObligation[] = obligationSeed.map((s, i) => ({
  id: `obl3-${String(i + 1).padStart(2, "0")}`,
  title: s.t,
  category: s.c,
  entityId: s.e ?? null,
  assetId: s.as ?? null,
  documentId: s.d ?? null,
  owner: s.owner,
  dueDate: addDays(REF, s.due),
  reminderLeadDays: s.lead,
  status: s.s,
  priority: s.p,
  sourceRef: s.ref,
  updatedAt: dt(addDays(REF, -((i % 7) + 1)), "10:30"),
}));

// ---------------------------------------------------------------------------
// Approval items (~15)
// ---------------------------------------------------------------------------

type ApprovalSeed = {
  t: string; ct: ApprovalChangeType; st: ApprovalStatus; p: Priority; req: string;
  sub: number; dl?: number; e?: string; as?: string; d?: string; reason: string;
  changes: ApprovalChange[]; refs: string[]; guidance: string;
};

const approvalSeed: ApprovalSeed[] = [
  { t: "Valuation update — Cendana Industrial Park", ct: "Asset valuation update", st: "pending", p: "high", req: "Daniel Lee", sub: -1, dl: 3, e: ENT.industrial, as: ASSET.cendana, reason: "Independent appraisal received; update reported value.", changes: [{ field: "Reported value", before: "Rp 29.8B", proposed: "Rp 31.2B" }, { field: "Valuation source", before: "Management estimate", proposed: "Independent appraisal" }], refs: ["Appraisal ref CND-2026-11"], guidance: "Confirm the appraisal is signed and the valuation date is within policy." },
  { t: "Ownership amendment — Aurelia Ventures", ct: "Ownership record amendment", st: "pending", p: "high", req: "Priya Nair", sub: -2, dl: 2, e: ENT.ventures, reason: "Reflect updated shareholder percentages after transfer.", changes: [{ field: "Principal direct %", before: "70%", proposed: "75%" }, { field: "Co-investor direct %", before: "30%", proposed: "25%" }], refs: ["Share transfer deed STV-2026-04"], guidance: "Cross-check against executed transfer deed." },
  { t: "Entity profile update — Meridian Estate", ct: "Entity profile update", st: "pending", p: "medium", req: "Priya Nair", sub: -3, dl: 5, e: ENT.meridian, reason: "Registered office and director details changed.", changes: [{ field: "Registered office", before: "Jakarta (old)", proposed: "Jakarta (new)" }, { field: "Director", before: "A. Tan", proposed: "J. Wijaya" }], refs: ["Registry filing REG-2026-118"], guidance: "Verify against registry filing." },
  { t: "Document classification — Certificate of Title", ct: "Document classification change", st: "pending", p: "high", req: "Nadia Putri", sub: -4, dl: 4, e: ENT.meridian, as: ASSET.meridian, d: DOC.title, reason: "Raise classification to Restricted.", changes: [{ field: "Classification", before: "Confidential", proposed: "Restricted" }, { field: "Access scope", before: "Advisors", proposed: "Principal, Auditor" }], refs: ["Governance policy v3"], guidance: "Confirm the classification policy applies to title documents." },
  { t: "Obligation date change — Insurance renewal", ct: "Obligation date change", st: "pending", p: "medium", req: "Rizky Pratama", sub: -5, dl: 6, e: ENT.meridian, d: DOC.insurance, reason: "Insurer extended the renewal deadline.", changes: [{ field: "Due date", before: "09 Dec 2026", proposed: "20 Dec 2026" }], refs: ["Insurer notice INS-EXT-77"], guidance: "Confirm the extension notice is on file." },
  { t: "Valuation update — Senayan Office Tower", ct: "Asset valuation update", st: "pending", p: "medium", req: "Daniel Lee", sub: -6, dl: 7, e: ENT.senayan, as: ASSET.senayan, reason: "Annual valuation refresh.", changes: [{ field: "Reported value", before: "Rp 15.4B", proposed: "Rp 15.9B" }], refs: ["Appraisal SNG-2026-11"], guidance: "Routine refresh; verify methodology." },
  { t: "Ownership amendment — Industrial", ct: "Ownership record amendment", st: "approved", p: "high", req: "Priya Nair", sub: -12, e: ENT.industrial, reason: "Finalise co-investor percentage.", changes: [{ field: "Co-investor direct %", before: "15%", proposed: "20%" }], refs: ["Deed IND-ST-09"], guidance: "Approved after deed verification." },
  { t: "Document classification — Lease agreement", ct: "Document classification change", st: "approved", p: "medium", req: "Nadia Putri", sub: -14, e: ENT.senayan, d: DOC.lease, reason: "Downgrade to Confidential.", changes: [{ field: "Classification", before: "Restricted", proposed: "Confidential" }], refs: ["Policy update"], guidance: "Approved per governance review." },
  { t: "Entity profile update — North Quay Co.", ct: "Entity profile update", st: "approved", p: "low", req: "Priya Nair", sub: -18, e: ENT.northquay, reason: "Update primary contact.", changes: [{ field: "Primary contact", before: "Operations Lead", proposed: "Regional Ops Lead" }], refs: ["HR memo"], guidance: "Approved." },
  { t: "Obligation date change — Board resolution", ct: "Obligation date change", st: "approved", p: "medium", req: "Rizky Pratama", sub: -20, e: ENT.industrial, reason: "Reschedule to align with board calendar.", changes: [{ field: "Due date", before: "10 Dec 2026", proposed: "17 Dec 2026" }], refs: ["Board calendar"], guidance: "Approved." },
  { t: "Valuation update — Batam Data Centre", ct: "Asset valuation update", st: "rejected", p: "medium", req: "Daniel Lee", sub: -9, e: ENT.industrial, as: ASSET.batam, reason: "Proposed uplift without supporting appraisal.", changes: [{ field: "Reported value", before: "Rp 12.3B", proposed: "Rp 13.6B" }], refs: ["—"], guidance: "Rejected: no independent appraisal attached." },
  { t: "Document classification — AML/KYC file", ct: "Document classification change", st: "rejected", p: "high", req: "Nadia Putri", sub: -11, e: ENT.holding, d: DOC.aoa, reason: "Requested downgrade of AML file.", changes: [{ field: "Classification", before: "Restricted", proposed: "Internal" }], refs: ["—"], guidance: "Rejected: AML files must remain Restricted." },
  { t: "Entity profile update — Ventures II", ct: "Entity profile update", st: "rejected", p: "low", req: "Priya Nair", sub: -16, reason: "Create subsidiary profile (not yet incorporated).", changes: [{ field: "Status", before: "—", proposed: "Active" }], refs: ["—"], guidance: "Rejected: entity not yet incorporated." },
  { t: "Ownership amendment — Hospitality", ct: "Ownership record amendment", st: "returned", p: "medium", req: "Priya Nair", sub: -7, e: ENT.hospitality, reason: "Update indirect percentage.", changes: [{ field: "Principal effective %", before: "45%", proposed: "48%" }], refs: ["Draft deed"], guidance: "Returned: supporting deed missing signature page." },
  { t: "Valuation update — Kemang Residences", ct: "Asset valuation update", st: "returned", p: "low", req: "Daniel Lee", sub: -8, e: ENT.property, as: ASSET.kemang, reason: "Refresh valuation.", changes: [{ field: "Reported value", before: "Rp 6.5B", proposed: "Rp 6.8B" }], refs: ["Draft appraisal"], guidance: "Returned: appraisal marked draft." },
];

export const approvalItems: ApprovalItem[] = approvalSeed.map((s, i) => {
  const id = `apv-${String(i + 1).padStart(2, "0")}`;
  const submittedAt = dt(addDays(REF, s.sub), `${9 + (i % 8)}:${String((i * 11) % 60).padStart(2, "0")}`);
  const history: ApprovalHistoryEntry[] = [
    { id: `${id}-h1`, date: submittedAt, actor: s.req, decision: "submitted", note: "Request submitted for review." },
  ];
  if (s.st !== "pending") {
    const decider = "Alexandra Morgan";
    const decision = s.st === "approved" ? "approved" : s.st === "rejected" ? "rejected" : "returned";
    history.push({
      id: `${id}-h2`,
      date: dt(addDays(REF, s.sub + 1), "15:20"),
      actor: decider,
      decision,
      note: s.guidance,
    });
  }
  return {
    id,
    title: s.t,
    changeType: s.ct,
    status: s.st,
    priority: s.p,
    requester: s.req,
    submittedAt,
    decisionDeadline: s.dl != null ? addDays(REF, s.dl) : null,
    entityId: s.e ?? null,
    assetId: s.as ?? null,
    documentId: s.d ?? null,
    reason: s.reason,
    changes: s.changes,
    supportingRefs: s.refs,
    reviewerGuidance: s.guidance,
    history,
  };
});

// ---------------------------------------------------------------------------
// Audit events (~50)
// ---------------------------------------------------------------------------

const auditActors: Array<[string, string]> = [
  ["Alexandra Morgan", "Principal"],
  ["Priya Nair", "Workspace Admin"],
  ["Daniel Lee", "Finance Controller"],
  ["Nadia Putri", "Asset Manager"],
  ["Rizky Pratama", "Operations Manager"],
  ["Samuel Ong", "Auditor"],
];

const auditSeed: Array<{
  cat: AuditCategory; action: string; ttype: string; tid: string; tname: string;
  e?: string; summary: string; result: AuditResult; ctx: string;
}> = [
  { cat: "approval", action: "Approved valuation update", ttype: "Approval", tid: "apv-07", tname: "Ownership amendment — Industrial", e: ENT.industrial, summary: "Approved a proposed ownership record amendment.", result: "success", ctx: "Maker-checker review" },
  { cat: "document", action: "Updated document classification", ttype: "Document", tid: DOC.lease, tname: "Head Lease — Senayan Office Tower", e: ENT.senayan, summary: "Classification changed from Restricted to Confidential.", result: "success", ctx: "Governance review" },
  { cat: "asset", action: "Recorded valuation", ttype: "Asset", tid: ASSET.cendana, tname: "Cendana Industrial Park", e: ENT.industrial, summary: "New valuation submitted for approval.", result: "pending", ctx: "Independent appraisal" },
  { cat: "entity", action: "Updated entity profile", ttype: "Entity", tid: ENT.northquay, tname: "North Quay Co.", e: ENT.northquay, summary: "Primary contact updated.", result: "success", ctx: "Profile maintenance" },
  { cat: "task", action: "Changed task status", ttype: "Task", tid: "task-01", tname: "Renew property insurance — Meridian Estate", e: ENT.meridian, summary: "Task moved to In progress.", result: "success", ctx: "Operations" },
  { cat: "obligation", action: "Extended obligation deadline", ttype: "Obligation", tid: "obl3-05", tname: "Data centre maintenance — Batam", e: ENT.industrial, summary: "Due date extended by 7 days.", result: "success", ctx: "Vendor rescheduling" },
  { cat: "access", action: "Viewed restricted document", ttype: "Document", tid: DOC.title, tname: "Certificate of Title — The Meridian Estate", e: ENT.meridian, summary: "Restricted title document opened.", result: "success", ctx: "Auditor session" },
  { cat: "admin", action: "Invited workspace member", ttype: "Member", tid: "mem-6", tname: "Maya Santoso", summary: "Advisor invited to the workspace.", result: "pending", ctx: "Membership" },
  { cat: "system", action: "Scheduled integrity check", ttype: "System", tid: "sys-01", tname: "Nightly integrity check", summary: "Synthetic integrity check completed.", result: "success", ctx: "Automated (demonstration)" },
];

export const auditEvents: AuditEvent[] = Array.from({ length: 50 }, (_, i) => {
  const s = auditSeed[i % auditSeed.length];
  const [actor, role] = auditActors[i % auditActors.length];
  const dayOffset = -(i * 2 + 1);
  const hour = 8 + (i % 10);
  const minute = (i * 7) % 60;
  return {
    id: `evt-${String(i + 1).padStart(3, "0")}`,
    timestamp: dt(addDays(REF, dayOffset), `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`),
    actor,
    actorRole: role,
    category: s.cat,
    action: s.action,
    targetType: s.ttype,
    targetId: s.tid,
    targetName: s.tname,
    entityId: s.e ?? null,
    summary: s.summary,
    result: s.result,
    context: s.ctx,
  } satisfies AuditEvent;
});

// ---------------------------------------------------------------------------
// Report definitions
// ---------------------------------------------------------------------------

export const reportDefinitions: ReportDefinition[] = [
  { id: "consolidated-assets", title: "Consolidated Asset Summary", purpose: "Reported asset position by category with verification status.", dataCoverage: "Asset register (WS1)", filters: ["Category", "Verification status"], lastGenerated: dt(addDays(REF, -1), "18:00"), limitations: "Synthetic valuations; not audited." },
  { id: "entity-ownership", title: "Entity & Ownership Structure", purpose: "Entities with direct parent and effective principal ownership.", dataCoverage: "Entities & ownership (WS2)", filters: ["Entity type", "Jurisdiction"], lastGenerated: dt(addDays(REF, -2), "11:30"), limitations: "Effective ownership derived from demo paths." },
  { id: "valuation-register", title: "Asset Valuation Register", purpose: "Latest reported valuation per asset with source and date.", dataCoverage: "Asset valuations (WS1)", filters: ["Category", "Verification status"], lastGenerated: dt(addDays(REF, -1), "09:00"), limitations: "Illustrative values only." },
  { id: "document-governance", title: "Document Governance Status", purpose: "Documents by status, classification and expiry window.", dataCoverage: "Document vault (WS2)", filters: ["Category", "Status", "Classification"], lastGenerated: dt(addDays(REF, -3), "16:45"), limitations: "Metadata only; no binaries." },
  { id: "operations", title: "Operational Tasks & Obligations", purpose: "Open tasks and obligations with due-date status.", dataCoverage: "Operations (WS3)", filters: ["Status", "Priority", "Assignee"], lastGenerated: dt(addDays(REF, -1), "07:30"), limitations: "Demonstration task/obligation data." },
  { id: "approval-activity", title: "Approval Activity Summary", purpose: "Approval requests by status and change type.", dataCoverage: "Approval Center (WS3)", filters: ["Status", "Change type"], lastGenerated: dt(addDays(REF, -2), "13:15"), limitations: "Decision history is seeded, not live." },
  { id: "audit-activity", title: "Audit Activity Summary", purpose: "Audit events by category and result.", dataCoverage: "Audit & Activity (WS3)", filters: ["Category", "Result"], lastGenerated: dt(addDays(REF, -1), "22:00"), limitations: "Read-only seeded events; not security-grade." },
];
