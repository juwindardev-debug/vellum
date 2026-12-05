import type {
  ActivityEvent,
  ApprovalRequest,
  Asset,
  AssetCategory,
  AssetDocument,
  CurrencyCode,
  DocumentCategory,
  DocumentClassification,
  DocumentPreviewKind,
  DocumentRecord,
  DocumentStatus,
  DocumentVersion,
  Entity,
  EntityHistoryEvent,
  Obligation,
  OwnerParty,
  OwnershipRelationship,
  OwnershipRelationshipType,
  ReportSeriesPoint,
  ValuationPoint,
  VerificationStatus,
  WorkspaceDataset,
} from "./types";
import {
  tasks,
  operationalObligations,
  approvalItems,
  auditEvents,
  reportDefinitions,
  members,
  roles,
  permissionMatrix,
  workspaceProfile,
  integrations,
  securityChecklist,
} from "./fixtures-ws3";

/**
 * VELLUM synthetic demonstration dataset.
 *
 * IMPORTANT: every figure, name, registration number, date and person here is
 * ILLUSTRATIVE. This is deterministic fixture data used to exercise the UI. In
 * Workstream 4 these arrays are replaced by a server-side Neon + Drizzle
 * repository that returns the same typed shapes.
 *
 * Consolidated figures are DERIVED from these records in `selectors.ts` — never
 * hardcoded in components.
 */

const B = 1_000_000_000; // one billion rupiah

/** Reported-asset values are stored in whole currency units. */
function val(billions: number): number {
  return Math.round(billions * B);
}

function shiftMonths(iso: string, deltaMonths: number): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const base = new Date(Date.UTC(y, m - 1 + deltaMonths, d));
  const yy = base.getUTCFullYear();
  const mm = String(base.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(base.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

// ---------------------------------------------------------------------------
// Entities (8 legal entities, one multi-level chain)
// ---------------------------------------------------------------------------

const entitySeeds: Entity[] = [
  {
    id: "ent-holding",
    name: "Aurelia Capital",
    legalName: "Aurelia Capital Holdings Pte. Ltd.",
    type: "Holding company",
    ownershipType: "direct",
    ownershipPercent: 100,
    parentId: null,
    jurisdiction: "Singapore",
    registrationRef: "SG-2019-•••4821",
    incorporationDate: "2019-03-14",
    status: "active",
    primaryContact: "Principal / Family Office",
    currency: "IDR",
    updatedAt: "2026-11-28T10:12:00",
    assetCount: 0,
  },
  {
    id: "ent-property",
    name: "Aurelia Property Co.",
    legalName: "Aurelia Property Company Pte. Ltd.",
    type: "Property group",
    ownershipType: "direct",
    ownershipPercent: 100,
    parentId: "ent-holding",
    jurisdiction: "Indonesia",
    registrationRef: "ID-2020-•••1177",
    incorporationDate: "2020-06-02",
    status: "active",
    primaryContact: "Head of Property",
    currency: "IDR",
    updatedAt: "2026-11-25T14:40:00",
    assetCount: 0,
  },
  {
    id: "ent-industrial",
    name: "Aurelia Industrial",
    legalName: "Aurelia Industrial Assets Pte. Ltd.",
    type: "Property group",
    ownershipType: "direct",
    ownershipPercent: 80,
    parentId: "ent-holding",
    jurisdiction: "Indonesia",
    registrationRef: "ID-2021-•••0392",
    incorporationDate: "2021-01-20",
    status: "active",
    primaryContact: "Head of Industrial",
    currency: "IDR",
    updatedAt: "2026-11-22T09:05:00",
    assetCount: 0,
  },
  {
    id: "ent-ventures",
    name: "Aurelia Ventures",
    legalName: "Aurelia Ventures Pte. Ltd.",
    type: "Operating group",
    ownershipType: "direct",
    ownershipPercent: 75,
    parentId: "ent-holding",
    jurisdiction: "Singapore",
    registrationRef: "SG-2020-•••8850",
    incorporationDate: "2020-09-11",
    status: "active",
    primaryContact: "Managing Director",
    currency: "IDR",
    updatedAt: "2026-11-30T16:22:00",
    assetCount: 0,
  },
  {
    id: "ent-hospitality",
    name: "Aurelia Hospitality",
    legalName: "Aurelia Hospitality Group Pte. Ltd.",
    type: "Subsidiary",
    ownershipType: "indirect",
    ownershipPercent: 60,
    parentId: "ent-ventures",
    jurisdiction: "Indonesia",
    registrationRef: "ID-2022-•••5541",
    incorporationDate: "2022-02-18",
    status: "active",
    primaryContact: "General Manager",
    currency: "IDR",
    updatedAt: "2026-11-19T11:48:00",
    assetCount: 0,
  },
  {
    id: "ent-northquay",
    name: "North Quay Co.",
    legalName: "North Quay Logistics Pte. Ltd.",
    type: "Asset entity",
    ownershipType: "indirect",
    ownershipPercent: 100,
    parentId: "ent-ventures",
    jurisdiction: "Singapore",
    registrationRef: "SG-2021-•••6620",
    incorporationDate: "2021-07-07",
    status: "active",
    primaryContact: "Operations Lead",
    currency: "IDR",
    updatedAt: "2026-11-27T08:30:00",
    assetCount: 0,
  },
  {
    id: "ent-meridian",
    name: "Meridian Estate",
    legalName: "Meridian Estate Holdings Pte. Ltd.",
    type: "Asset entity",
    ownershipType: "indirect",
    ownershipPercent: 100,
    parentId: "ent-property",
    jurisdiction: "Indonesia",
    registrationRef: "ID-2020-•••7712",
    incorporationDate: "2020-11-23",
    status: "active",
    primaryContact: "Asset Manager",
    currency: "IDR",
    updatedAt: "2026-11-24T13:15:00",
    assetCount: 0,
  },
  {
    id: "ent-senayan",
    name: "Senayan Tower Co.",
    legalName: "Senayan Tower Company Pte. Ltd.",
    type: "Asset entity",
    ownershipType: "indirect",
    ownershipPercent: 100,
    parentId: "ent-property",
    jurisdiction: "Indonesia",
    registrationRef: "ID-2021-•••9034",
    incorporationDate: "2021-04-05",
    status: "dormant",
    primaryContact: "Asset Manager",
    currency: "IDR",
    updatedAt: "2026-10-30T15:02:00",
    assetCount: 0,
  },
];

// ---------------------------------------------------------------------------
// Owner parties (synthetic individuals)
// ---------------------------------------------------------------------------

const ownerParties: OwnerParty[] = [
  {
    id: "party-principal",
    type: "individual",
    displayName: "Alexandra Morgan",
    role: "Principal",
    jurisdiction: "Singapore",
  },
  {
    id: "party-coinvestor",
    type: "individual",
    displayName: "Jonathan Rees",
    role: "Family office co-investor",
    jurisdiction: "United Kingdom",
  },
];

// ---------------------------------------------------------------------------
// Ownership relationships (direct edges only; effective % is derived)
// ---------------------------------------------------------------------------

function rel(
  id: string,
  ownerPartyId: string,
  ownerPartyType: "entity" | "individual",
  ownedEntityId: string,
  directPercent: number,
  relationshipType: OwnershipRelationshipType,
  verification: VerificationStatus = "verified",
): OwnershipRelationship {
  return {
    id,
    ownerPartyId,
    ownerPartyType,
    ownedEntityId,
    directPercent,
    relationshipType,
    effectiveFrom: "2021-01-01",
    effectiveTo: null,
    verification,
  };
}

const ownership: OwnershipRelationship[] = [
  // Principal → root holding
  rel("own-principal-holding", "party-principal", "individual", "ent-holding", 100, "beneficial"),
  // Holding → groups
  rel("own-holding-property", "ent-holding", "entity", "ent-property", 100, "ordinary_shares"),
  rel("own-holding-industrial", "ent-holding", "entity", "ent-industrial", 80, "ordinary_shares"),
  rel("own-holding-ventures", "ent-holding", "entity", "ent-ventures", 75, "ordinary_shares"),
  // Ventures → subsidiaries
  rel("own-ventures-hospitality", "ent-ventures", "entity", "ent-hospitality", 60, "ordinary_shares"),
  rel("own-ventures-northquay", "ent-ventures", "entity", "ent-northquay", 100, "ordinary_shares"),
  // Property → asset entities
  rel("own-property-meridian", "ent-property", "entity", "ent-meridian", 100, "ordinary_shares"),
  rel("own-property-senayan", "ent-property", "entity", "ent-senayan", 100, "ordinary_shares"),
  // Co-investor minority positions (individuals, not companies)
  rel("own-coinvestor-industrial", "party-coinvestor", "individual", "ent-industrial", 20, "ordinary_shares"),
  rel("own-coinvestor-ventures", "party-coinvestor", "individual", "ent-ventures", 25, "ordinary_shares"),
  rel("own-coinvestor-hospitality", "party-coinvestor", "individual", "ent-hospitality", 40, "ordinary_shares"),
];

// ---------------------------------------------------------------------------
// Assets — compact seeds; valuations & documents are generated below.
// ---------------------------------------------------------------------------

type AssetSeed = {
  id: string;
  name: string;
  category: AssetCategory;
  entityId: string;
  billions: number;
  currency: CurrencyCode;
  valuationDate: string;
  valuationSource: string;
  verification: VerificationStatus;
  ownershipPercent: number;
  location: string;
  summary: string;
};

const assetSeeds: AssetSeed[] = [
  { id: "a-meridian", name: "The Meridian Estate", category: "Real estate", entityId: "ent-meridian", billions: 48.5, currency: "IDR", valuationDate: "2026-11-30", valuationSource: "Independent appraisal", verification: "verified", ownershipPercent: 100, location: "Jakarta, Indonesia", summary: "Grade-A commercial estate held via Meridian Estate." },
  { id: "a-northquay", name: "North Quay Logistics", category: "Business holding", entityId: "ent-northquay", billions: 36.2, currency: "IDR", valuationDate: "2026-11-15", valuationSource: "Independent appraisal", verification: "verified", ownershipPercent: 100, location: "Singapore", summary: "Regional logistics operating business." },
  { id: "a-cendana", name: "Cendana Industrial Park", category: "Real estate", entityId: "ent-industrial", billions: 29.8, currency: "IDR", valuationDate: "2026-10-28", valuationSource: "Management estimate", verification: "needs_review", ownershipPercent: 80, location: "Bekasi, Indonesia", summary: "Industrial park under revaluation." },
  { id: "a-hospitality", name: "Aurelia Hospitality Group", category: "Business holding", entityId: "ent-hospitality", billions: 24.1, currency: "IDR", valuationDate: "2026-11-20", valuationSource: "Independent appraisal", verification: "verified", ownershipPercent: 60, location: "Bali, Indonesia", summary: "Hospitality operating subsidiary." },
  { id: "a-privatecredit", name: "Private Credit Notes", category: "Private investment", entityId: "ent-ventures", billions: 18.7, currency: "IDR", valuationDate: "2026-10-15", valuationSource: "Counterparty statement", verification: "needs_review", ownershipPercent: 75, location: "Singapore", summary: "Diversified private credit portfolio." },
  { id: "a-senayan", name: "Senayan Office Tower", category: "Real estate", entityId: "ent-senayan", billions: 15.9, currency: "IDR", valuationDate: "2026-11-25", valuationSource: "Independent appraisal", verification: "verified", ownershipPercent: 100, location: "Jakarta, Indonesia", summary: "CBD office tower, strata-owned." },
  { id: "a-batam", name: "Batam Data Centre", category: "Real estate", entityId: "ent-industrial", billions: 12.3, currency: "IDR", valuationDate: "2026-11-10", valuationSource: "Independent appraisal", verification: "verified", ownershipPercent: 80, location: "Batam, Indonesia", summary: "Tier-III data centre facility." },
  { id: "a-sgbonds", name: "Sovereign Bond Portfolio", category: "Cash & deposits", entityId: "ent-ventures", billions: 9.4, currency: "IDR", valuationDate: "2026-11-28", valuationSource: "Custodian statement", verification: "verified", ownershipPercent: 75, location: "Singapore", summary: "Short-duration sovereign bonds." },
  { id: "a-opcash", name: "Operating Cash — Property", category: "Cash & deposits", entityId: "ent-property", billions: 6.2, currency: "IDR", valuationDate: "2026-11-30", valuationSource: "Bank statement", verification: "verified", ownershipPercent: 100, location: "Jakarta, Indonesia", summary: "Consolidated operating cash." },
  { id: "a-art", name: "Modern Art Collection", category: "Collectibles", entityId: "ent-property", billions: 4.8, currency: "IDR", valuationDate: "2026-09-20", valuationSource: "Auction estimate", verification: "needs_review", ownershipPercent: 100, location: "Jakarta, Indonesia", summary: "Curated modern & contemporary works." },
  { id: "a-plantation", name: "Sumatra Plantation Estate", category: "Real estate", entityId: "ent-industrial", billions: 8.6, currency: "IDR", valuationDate: "2025-09-15", valuationSource: "Independent appraisal", verification: "stale", ownershipPercent: 80, location: "Medan, Indonesia", summary: "Agricultural land holding." },
  { id: "a-vcfund", name: "Early-Stage Venture Fund", category: "Private investment", entityId: "ent-ventures", billions: 7.5, currency: "IDR", valuationDate: "2026-11-05", valuationSource: "Fund NAV statement", verification: "verified", ownershipPercent: 75, location: "Singapore", summary: "Diversified early-stage fund holding." },
  { id: "a-warehouse", name: "Cikarang Warehouse Portfolio", category: "Real estate", entityId: "ent-industrial", billions: 8.1, currency: "IDR", valuationDate: "2026-10-30", valuationSource: "Management estimate", verification: "needs_review", ownershipPercent: 80, location: "Cikarang, Indonesia", summary: "Four logistics warehouses." },
  { id: "a-semarang", name: "Semarang Retail Plaza", category: "Real estate", entityId: "ent-property", billions: 5.6, currency: "IDR", valuationDate: "2025-11-01", valuationSource: "Independent appraisal", verification: "stale", ownershipPercent: 80, location: "Semarang, Indonesia", summary: "Suburban retail plaza." },
  { id: "a-timber", name: "Sustainable Timber Holdings", category: "Private investment", entityId: "ent-ventures", billions: 4.2, currency: "IDR", valuationDate: "2026-11-12", valuationSource: "Independent appraisal", verification: "verified", ownershipPercent: 75, location: "Kalimantan, Indonesia", summary: "Certified sustainable forestry." },
  { id: "a-kemang", name: "Kemang Residences", category: "Real estate", entityId: "ent-property", billions: 6.8, currency: "IDR", valuationDate: "2026-11-18", valuationSource: "Independent appraisal", verification: "verified", ownershipPercent: 100, location: "Jakarta, Indonesia", summary: "Prime residential development." },
  { id: "a-mezz", name: "Mezzanine Notes Series B", category: "Private investment", entityId: "ent-ventures", billions: 3.9, currency: "IDR", valuationDate: "2026-10-08", valuationSource: "Counterparty statement", verification: "needs_review", ownershipPercent: 75, location: "Singapore", summary: "Mezzanine debt series B." },
  { id: "a-gold", name: "Allocated Gold Vault", category: "Collectibles", entityId: "ent-ventures", billions: 3.2, currency: "IDR", valuationDate: "2026-11-22", valuationSource: "Custodian statement", verification: "verified", ownershipPercent: 75, location: "Singapore", summary: "Allocated bullion, vaulted." },
  { id: "a-surabaya", name: "Surabaya Logistics Hub", category: "Real estate", entityId: "ent-industrial", billions: 5.9, currency: "IDR", valuationDate: "2026-11-08", valuationSource: "Independent appraisal", verification: "verified", ownershipPercent: 80, location: "Surabaya, Indonesia", summary: "Regional distribution hub." },
  { id: "a-medan", name: "Medan Commercial Block", category: "Real estate", entityId: "ent-property", billions: 4.7, currency: "IDR", valuationDate: "2025-08-10", valuationSource: "Management estimate", verification: "stale", ownershipPercent: 80, location: "Medan, Indonesia", summary: "Mixed-use commercial block." },
  { id: "a-tbill", name: "Treasury Bill Ladder", category: "Cash & deposits", entityId: "ent-ventures", billions: 5.1, currency: "IDR", valuationDate: "2026-11-27", valuationSource: "Custodian statement", verification: "verified", ownershipPercent: 75, location: "Singapore", summary: "Rolling T-bill ladder." },
  { id: "a-balikpapan", name: "Balikpapan Industrial Land", category: "Real estate", entityId: "ent-industrial", billions: 6.4, currency: "IDR", valuationDate: "2026-11-03", valuationSource: "Independent appraisal", verification: "verified", ownershipPercent: 80, location: "Balikpapan, Indonesia", summary: "Industrial land bank." },
];

const DOC_TYPES: Record<AssetCategory, string[]> = {
  "Real estate": ["Certificate of Title", "Valuation Report", "Insurance Policy"],
  "Business holding": ["Shareholder Agreement", "Articles of Association", "Audited Financials"],
  "Private investment": ["Subscription Agreement", "Capital Statement", "Side Letter"],
  "Cash & deposits": ["Custodian Statement", "Bank Confirmation", "Reconciliation"],
  Collectibles: ["Provenance Record", "Appraisal Certificate", "Insurance Schedule"],
};

const DOC_SIZES = ["980 KB", "1.8 MB", "2.1 MB", "3.4 MB", "4.2 MB", "5.6 MB"];

function buildDocuments(seed: AssetSeed, index: number): AssetDocument[] {
  const types = DOC_TYPES[seed.category];
  return types.map((type, i) => ({
    id: `${seed.id}-doc-${i + 1}`,
    title: `${seed.name} — ${type}`,
    type,
    size: DOC_SIZES[(index + i) % DOC_SIZES.length],
    updatedAt: shiftMonths(seed.valuationDate, -(i + 1)),
    access: i === 0 ? "Restricted" : i === 1 ? "Internal" : "Advisors",
  }));
}

// Deterministic valuation momentum so histories trend upward toward today.
const MOMENTUM = [0.86, 0.9, 0.95, 1];

function buildValuations(seed: AssetSeed, index: number): ValuationPoint[] {
  return MOMENTUM.map((factor, i) => {
    const monthsAgo = (MOMENTUM.length - 1 - i) * 3;
    const wobble = index % 2 === 0 ? 0 : 0.01 * (i - 1);
    const value = val(seed.billions * (factor + wobble));
    return {
      date: shiftMonths(seed.valuationDate, -monthsAgo),
      value,
      source: i === MOMENTUM.length - 1 ? seed.valuationSource : "Prior appraisal",
      status: i === MOMENTUM.length - 1 ? seed.verification : "verified",
    } satisfies ValuationPoint;
  }).reverse();
}

const assets: Asset[] = assetSeeds.map((seed, index) => ({
  id: seed.id,
  name: seed.name,
  category: seed.category,
  entityId: seed.entityId,
  reportedValue: val(seed.billions),
  currency: seed.currency,
  valuationDate: seed.valuationDate,
  valuationSource: seed.valuationSource,
  verification: seed.verification,
  ownershipPercent: seed.ownershipPercent,
  location: seed.location,
  summary: seed.summary,
  valuations: buildValuations(seed, index),
  documents: buildDocuments(seed, index),
}));

// Compute asset counts per entity.
const assetsByEntity = new Map<string, number>();
for (const a of assets) {
  assetsByEntity.set(a.entityId, (assetsByEntity.get(a.entityId) ?? 0) + 1);
}
const entities: Entity[] = entitySeeds.map((e) => ({
  ...e,
  assetCount: assetsByEntity.get(e.id) ?? 0,
}));

// ---------------------------------------------------------------------------
// Entity history (immutable demonstration events)
// ---------------------------------------------------------------------------

const HISTORY_ACTORS = ["Alexandra Morgan", "Priya Nair", "Maya Santoso", "Company Secretary"];

function buildHistory(entity: Entity, index: number): EntityHistoryEvent[] {
  const events: EntityHistoryEvent[] = [
    {
      id: `${entity.id}-hist-1`,
      entityId: entity.id,
      date: entity.incorporationDate,
      actor: "Company Secretary",
      summary: `Incorporated in ${entity.jurisdiction} as ${entity.legalName}.`,
      kind: "incorporated",
    },
    {
      id: `${entity.id}-hist-2`,
      entityId: entity.id,
      date: shiftMonths(entity.incorporationDate, 8),
      actor: HISTORY_ACTORS[index % HISTORY_ACTORS.length],
      summary:
        entity.parentId
          ? `Ownership recorded: ${entity.ownershipPercent}% held by parent structure.`
          : "Founding principal ownership recorded at 100%.",
      kind: "ownership_change",
    },
    {
      id: `${entity.id}-hist-3`,
      entityId: entity.id,
      date: shiftMonths(entity.incorporationDate, 20),
      actor: "Priya Nair",
      summary:
        entity.status === "dormant"
          ? "Entity marked dormant pending reactivation review."
          : "Registered office confirmed during annual entity review.",
      kind: entity.status === "dormant" ? "status_change" : "registered_office",
    },
  ];
  return events.sort((a, b) => (a.date < b.date ? 1 : -1));
}

const entityHistory: EntityHistoryEvent[] = entities.flatMap((e, i) =>
  buildHistory(e, i),
);

// ---------------------------------------------------------------------------
// Documents (metadata only — ~24 records across categories & statuses)
// ---------------------------------------------------------------------------

type DocSeed = {
  id: string;
  title: string;
  category: DocumentCategory;
  type: string;
  entityId: string;
  assetId: string | null;
  issueDate: string;
  expiryDate: string | null;
  status: DocumentStatus;
  classification: DocumentClassification;
  accessScopeLabel: string;
  previewKind: DocumentPreviewKind;
  versionCount: number;
  hasSyntheticPreview?: boolean;
};

const RECORDERS = ["Priya Nair", "Maya Santoso", "Nadia Putri", "Daniel Lee"];

const docSeeds: DocSeed[] = [
  { id: "doc-aoa-holding", title: "Articles of Association — Aurelia Capital", category: "Legal", type: "Articles of Association", entityId: "ent-holding", assetId: null, issueDate: "2019-03-14", expiryDate: null, status: "current", classification: "Confidential", accessScopeLabel: "Principal, Administrator, Auditor", previewKind: "agreement", versionCount: 3 },
  { id: "doc-shareholders-ventures", title: "Shareholder Agreement — Aurelia Ventures", category: "Ownership", type: "Shareholder Agreement", entityId: "ent-ventures", assetId: null, issueDate: "2020-09-11", expiryDate: null, status: "current", classification: "Restricted", accessScopeLabel: "Principal, Administrator", previewKind: "agreement", versionCount: 2 },
  { id: "doc-board-resolution-industrial", title: "Board Resolution — Aurelia Industrial", category: "Legal", type: "Board Resolution", entityId: "ent-industrial", assetId: null, issueDate: "2026-10-01", expiryDate: null, status: "in_review", classification: "Confidential", accessScopeLabel: "Administrator, Finance Controller", previewKind: "generic", versionCount: 1 },
  { id: "doc-register-holding", title: "Shareholding Register — Aurelia Capital", category: "Ownership", type: "Shareholding Register", entityId: "ent-holding", assetId: null, issueDate: "2026-11-01", expiryDate: null, status: "current", classification: "Restricted", accessScopeLabel: "Principal, Administrator, Auditor", previewKind: "statement", versionCount: 4 },
  { id: "doc-nominee-senayan", title: "Nominee Agreement — Senayan Tower Co.", category: "Ownership", type: "Nominee Agreement", entityId: "ent-senayan", assetId: null, issueDate: "2021-04-05", expiryDate: null, status: "current", classification: "Restricted", accessScopeLabel: "Principal, Administrator", previewKind: "agreement", versionCount: 2 },
  { id: "doc-trust-meridian", title: "Trust Deed — Meridian Estate", category: "Ownership", type: "Trust Deed", entityId: "ent-meridian", assetId: null, issueDate: "2020-11-23", expiryDate: null, status: "current", classification: "Restricted", accessScopeLabel: "Principal, Auditor", previewKind: "agreement", versionCount: 2 },
  { id: "doc-title-meridian", title: "Certificate of Title — The Meridian Estate", category: "Property", type: "Certificate of Title", entityId: "ent-meridian", assetId: "a-meridian", issueDate: "2018-05-12", expiryDate: null, status: "current", classification: "Restricted", accessScopeLabel: "Principal, Asset Manager, Auditor", previewKind: "title", versionCount: 2 },
  { id: "doc-lease-senayan", title: "Head Lease — Senayan Office Tower", category: "Contract", type: "Lease Agreement", entityId: "ent-senayan", assetId: "a-senayan", issueDate: "2024-01-01", expiryDate: "2026-12-31", status: "expiring_soon", classification: "Confidential", accessScopeLabel: "Administrator, Asset Manager", previewKind: "agreement", versionCount: 3 },
  { id: "doc-valuation-cendana", title: "Valuation Report — Cendana Industrial Park", category: "Property", type: "Valuation Report", entityId: "ent-industrial", assetId: "a-cendana", issueDate: "2026-10-28", expiryDate: "2027-10-28", status: "in_review", classification: "Confidential", accessScopeLabel: "Finance Controller, Asset Manager", previewKind: "valuation", versionCount: 2 },
  { id: "doc-financials-holding", title: "Audited Financial Statements FY2025 — Aurelia Capital", category: "Financial", type: "Audited Financial Statements", entityId: "ent-holding", assetId: null, issueDate: "2026-03-31", expiryDate: null, status: "current", classification: "Confidential", accessScopeLabel: "Principal, Finance Controller, Auditor", previewKind: "statement", versionCount: 2 },
  { id: "doc-mgmt-accounts-ventures", title: "Management Accounts Q3 2026 — Aurelia Ventures", category: "Financial", type: "Management Accounts", entityId: "ent-ventures", assetId: null, issueDate: "2026-10-15", expiryDate: null, status: "current", classification: "Confidential", accessScopeLabel: "Finance Controller, Asset Manager", previewKind: "statement", versionCount: 1 },
  { id: "doc-custodian-sgbonds", title: "Custodian Statement — Sovereign Bond Portfolio", category: "Financial", type: "Custodian Statement", entityId: "ent-ventures", assetId: "a-sgbonds", issueDate: "2026-11-28", expiryDate: null, status: "current", classification: "Confidential", accessScopeLabel: "Finance Controller, Auditor", previewKind: "statement", versionCount: 1 },
  { id: "doc-insurance-northquay", title: "Property Insurance Policy — North Quay", category: "Insurance", type: "Insurance Policy", entityId: "ent-northquay", assetId: "a-northquay", issueDate: "2025-12-15", expiryDate: "2026-12-15", status: "expiring_soon", classification: "Confidential", accessScopeLabel: "Administrator, Asset Manager", previewKind: "policy", versionCount: 2 },
  { id: "doc-liability-hospitality", title: "Public Liability Insurance — Aurelia Hospitality", category: "Insurance", type: "Liability Insurance", entityId: "ent-hospitality", assetId: "a-hospitality", issueDate: "2025-11-01", expiryDate: "2026-11-01", status: "expired", classification: "Internal", accessScopeLabel: "Administrator, Asset Manager", previewKind: "policy", versionCount: 1 },
  { id: "doc-marine-cargo", title: "Marine Cargo Insurance — Timber Holdings", category: "Insurance", type: "Marine Cargo Policy", entityId: "ent-ventures", assetId: "a-timber", issueDate: "2025-06-01", expiryDate: "2026-06-01", status: "expired", classification: "Internal", accessScopeLabel: "Administrator", previewKind: "policy", versionCount: 1 },
  { id: "doc-pm-contract-property", title: "Property Management Contract — Aurelia Property", category: "Contract", type: "Service Contract", entityId: "ent-property", assetId: null, issueDate: "2024-07-01", expiryDate: "2027-06-30", status: "current", classification: "Confidential", accessScopeLabel: "Administrator, Asset Manager", previewKind: "agreement", versionCount: 2 },
  { id: "doc-logistics-northquay", title: "Logistics Service Agreement — North Quay", category: "Contract", type: "Service Agreement", entityId: "ent-northquay", assetId: "a-northquay", issueDate: "2025-02-01", expiryDate: "2027-01-31", status: "current", classification: "Confidential", accessScopeLabel: "Administrator, Asset Manager", previewKind: "agreement", versionCount: 3 },
  { id: "doc-vendor-master", title: "Vendor Master Agreement — Aurelia Industrial", category: "Contract", type: "Master Agreement", entityId: "ent-industrial", assetId: null, issueDate: "2026-11-20", expiryDate: null, status: "in_review", classification: "Internal", accessScopeLabel: "Administrator, Finance Controller", previewKind: "agreement", versionCount: 1 },
  { id: "doc-aml-holding", title: "AML / KYC File — Aurelia Capital", category: "Compliance", type: "AML / KYC File", entityId: "ent-holding", assetId: null, issueDate: "2026-01-15", expiryDate: "2027-01-15", status: "current", classification: "Restricted", accessScopeLabel: "Principal, Administrator, Auditor", previewKind: "generic", versionCount: 2 },
  { id: "doc-tax-industrial", title: "Tax Compliance Certificate — Aurelia Industrial", category: "Compliance", type: "Tax Certificate", entityId: "ent-industrial", assetId: null, issueDate: "2025-12-20", expiryDate: "2026-12-20", status: "expiring_soon", classification: "Internal", accessScopeLabel: "Finance Controller, Auditor", previewKind: "statement", versionCount: 1 },
  { id: "doc-regulatory-filing", title: "Annual Regulatory Filing 2024 — Aurelia Ventures", category: "Compliance", type: "Regulatory Filing", entityId: "ent-ventures", assetId: null, issueDate: "2025-04-30", expiryDate: null, status: "archived", classification: "Internal", accessScopeLabel: "Administrator, Auditor", previewKind: "generic", versionCount: 1 },
  { id: "doc-ubo-ventures", title: "Beneficial Ownership Declaration — Aurelia Ventures", category: "Ownership", type: "Beneficial Ownership Declaration", entityId: "ent-ventures", assetId: null, issueDate: "2026-11-10", expiryDate: "2027-11-10", status: "in_review", classification: "Restricted", accessScopeLabel: "Principal, Administrator", previewKind: "generic", versionCount: 1 },
  { id: "doc-legacy-insurance", title: "Legacy Insurance Schedule — Semarang Retail Plaza", category: "Insurance", type: "Insurance Schedule", entityId: "ent-property", assetId: "a-semarang", issueDate: "2024-11-01", expiryDate: "2025-11-01", status: "archived", classification: "Internal", accessScopeLabel: "Administrator", previewKind: "policy", versionCount: 1 },
  { id: "doc-valuation-senayan", title: "Valuation Report — Senayan Office Tower", category: "Property", type: "Valuation Report", entityId: "ent-senayan", assetId: "a-senayan", issueDate: "2026-11-25", expiryDate: "2027-11-25", status: "current", classification: "Confidential", accessScopeLabel: "Finance Controller, Asset Manager, Auditor", previewKind: "valuation", versionCount: 2 },
];

const VERSION_SUMMARIES = [
  "Annual review — no material change.",
  "Metadata corrections and re-filing.",
  "Superseded by an updated execution copy.",
  "Initial recording of the document.",
];

function buildVersions(seed: DocSeed, index: number): DocumentVersion[] {
  const n = Math.max(1, seed.versionCount);
  const currentNum = n;
  const versions: DocumentVersion[] = [];
  for (let i = 0; i < n; i += 1) {
    const vNum = currentNum - i;
    const isCurrent = i === 0;
    versions.push({
      id: `${seed.id}-v${vNum}`,
      versionLabel: `v${vNum}`,
      recordedDate: shiftMonths(seed.issueDate, -(i * 5)),
      recordedBy: RECORDERS[(index + i) % RECORDERS.length],
      changeSummary: isCurrent
        ? VERSION_SUMMARIES[0]
        : VERSION_SUMMARIES[(index + i) % VERSION_SUMMARIES.length],
      status: isCurrent ? "current" : "superseded",
    });
  }
  return versions;
}

const documents: DocumentRecord[] = docSeeds.map((seed, index) => {
  const versions = buildVersions(seed, index);
  return {
    id: seed.id,
    title: seed.title,
    category: seed.category,
    type: seed.type,
    fileName: `${seed.id.replace(/^doc-/, "")}.pdf`,
    fileExtension: "PDF",
    sizeLabel: DOC_SIZES[index % DOC_SIZES.length],
    versionLabel: versions[0]?.versionLabel ?? "v1",
    entityId: seed.entityId,
    assetId: seed.assetId,
    issueDate: seed.issueDate,
    expiryDate: seed.expiryDate,
    recordedDate: versions[versions.length - 1]?.recordedDate ?? seed.issueDate,
    updatedAt: `${versions[0]?.recordedDate ?? seed.issueDate}T09:00:00`,
    status: seed.status,
    classification: seed.classification,
    accessScopeLabel: seed.accessScopeLabel,
    owner: RECORDERS[index % RECORDERS.length],
    sourceLabel: "Client upload (demonstration)",
    hasSyntheticPreview: seed.hasSyntheticPreview ?? true,
    previewKind: seed.previewKind,
    versions,
  } satisfies DocumentRecord;
});

// ---------------------------------------------------------------------------
// Approvals, obligations, activity
// ---------------------------------------------------------------------------

const approvals: ApprovalRequest[] = [
  {
    id: "apr-1",
    title: "Valuation update · Cendana Industrial Park",
    type: "Valuation update",
    submittedBy: "Daniel Lee",
    submittedAt: "2026-12-04T09:42:00",
    targetRecord: "Cendana Industrial Park",
    previousValue: val(29.8),
    proposedValue: val(31.2),
    currency: "IDR",
  },
  {
    id: "apr-2",
    title: "Document access · External legal advisor",
    type: "Document access",
    submittedBy: "Nadia Putri",
    submittedAt: "2026-12-03T14:12:00",
    targetRecord: "Meridian Estate · Certificate of Title",
    currency: "IDR",
  },
  {
    id: "apr-3",
    title: "New legal entity · Aurelia Ventures II",
    type: "Entity creation",
    submittedBy: "Maya Santoso",
    submittedAt: "2026-12-02T11:08:00",
    targetRecord: "Aurelia Ventures II",
    currency: "IDR",
  },
  {
    id: "apr-4",
    title: "Reclassification · North Quay Logistics",
    type: "Status change",
    submittedBy: "Rizky Pratama",
    submittedAt: "2026-12-01T16:30:00",
    targetRecord: "North Quay Logistics",
    currency: "IDR",
  },
];

const obligations: Obligation[] = [
  { id: "obl-1", title: "Property insurance renewal", owner: "Legal & Compliance", category: "Insurance", dueDate: "2026-12-09", priority: "high", status: "due_soon" },
  { id: "obl-2", title: "Quarterly entity review", owner: "Finance", category: "Review", dueDate: "2026-12-14", priority: "medium", status: "scheduled" },
  { id: "obl-3", title: "Annual audit fieldwork", owner: "Finance", category: "Audit", dueDate: "2026-12-18", priority: "high", status: "scheduled" },
  { id: "obl-4", title: "Cendana valuation review", owner: "Asset Management", category: "Valuation", dueDate: "2026-12-06", priority: "high", status: "overdue" },
  { id: "obl-5", title: "Shareholder agreement renewal", owner: "Legal", category: "Legal", dueDate: "2026-12-22", priority: "low", status: "scheduled" },
];

const activity: ActivityEvent[] = [
  { id: "act-1", actor: "Daniel Lee", action: "submitted a valuation update for", target: "Cendana Industrial Park", timestamp: "2026-12-04T09:42:00", kind: "submitted" },
  { id: "act-2", actor: "Alexandra Morgan", action: "approved document access for", target: "Meridian Estate · Certificate of Title", timestamp: "2026-12-03T16:18:00", kind: "approved" },
  { id: "act-3", actor: "Nadia Putri", action: "uploaded a new document for", target: "North Quay Property Insurance", timestamp: "2026-12-02T13:06:00", kind: "uploaded" },
  { id: "act-4", actor: "Maya Santoso", action: "updated entity ownership for", target: "Aurelia Ventures II", timestamp: "2026-12-01T10:31:00", kind: "updated" },
  { id: "act-5", actor: "Rizky Pratama", action: "requested a status change for", target: "North Quay Logistics", timestamp: "2026-11-30T15:20:00", kind: "submitted" },
  { id: "act-6", actor: "Priya Nair", action: "exported the Q3 consolidated report", target: "Executive Report · Q3 2026", timestamp: "2026-11-28T11:05:00", kind: "access" },
];

// ---------------------------------------------------------------------------
// 12-month reported asset series (values in whole rupiah)
// ---------------------------------------------------------------------------

const seriesSeed: Array<[string, number, number]> = [
  ["2026-01-31", 262.9, 259.4],
  ["2026-02-28", 263.8, 259.9],
  ["2026-03-31", 265.1, 260.5],
  ["2026-04-30", 264.7, 260.1],
  ["2026-05-31", 266.4, 261.0],
  ["2026-06-30", 267.9, 261.8],
  ["2026-07-31", 268.8, 262.3],
  ["2026-08-31", 269.9, 262.9],
  ["2026-09-30", 271.2, 263.6],
  ["2026-10-31", 272.8, 264.4],
  ["2026-11-30", 274.1, 265.1],
  ["2026-12-04", 275.9, 265.9],
];

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const reportSeries: ReportSeriesPoint[] = seriesSeed.map(([date, cur, prior], i) => ({
  period: `${MONTH_LABELS[i]} ${date.slice(0, 4)}`,
  date,
  reportedAssets: val(cur),
  priorPeriod: val(prior),
}));

// ---------------------------------------------------------------------------
// Assembled dataset
// ---------------------------------------------------------------------------

export const workspaceDataset: WorkspaceDataset = {
  asOf: "2026-12-04",
  baseCurrency: "IDR",
  workspaceName: "Aurelia Holdings Group",
  reportedLiabilities: val(21.4),
  freshness: {
    lastUpdated: "2026-12-04T08:00:00",
    overall: "aging",
    staleRecords: 3,
    needsReviewRecords: 5,
  },
  entities,
  assets,
  approvals,
  obligations,
  activity,
  reportSeries,
  ownerParties,
  ownership,
  entityHistory,
  documents,
  // Workstream 3 — Operations & Governance
  tasks,
  operationalObligations,
  approvalItems,
  auditEvents,
  reportDefinitions,
  members,
  roles,
  permissionMatrix,
  workspaceProfile,
  integrations,
  securityChecklist,
};
