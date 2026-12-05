import {
  LayoutDashboard,
  Landmark,
  Network,
  FolderLock,
  ClipboardList,
  ShieldCheck,
  FileBarChart,
  Clock,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  /** Route href, e.g. "/overview" */
  href: string;
  /** Visible label in the sidebar and breadcrumb */
  label: string;
  /** One-line module description used by the placeholder pages */
  description: string;
  /** Consistent 1.6-stroke Lucide icon */
  icon: LucideIcon;
  /** Short page-level eyebrow, e.g. "PRIVATE OFFICE / OVERVIEW" */
  eyebrow: string;
  /** Honest, high-level capabilities this module will deliver (no fake data). */
  planned: string[];
};

export type NavGroup = {
  id: string;
  /** Section overline in the sidebar. Omitted for the primary group. */
  label?: string;
  items: NavItem[];
};

/**
 * Navigation is configuration, not markup. The sidebar renders whatever is
 * declared here, so routes and labels stay in one place.
 *
 * Note: badges/notification counters are intentionally omitted in G2.1 — the
 * brief forbids placeholder badges or invented counters. Counts belong to a
 * later phase once real data exists.
 */
export const navigation: NavGroup[] = [
  {
    id: "workspace",
    items: [
      {
        href: "/overview",
        label: "Overview",
        description:
          "A considered, consolidated view of the workspace — reported position, entities, and outstanding actions.",
        icon: LayoutDashboard,
        eyebrow: "Private Office / Overview",
        planned: [
          "Workspace context and reporting-period selection",
          "Reported position, with approved vs. unverified figures",
          "Data-integrity and upcoming-obligation summaries",
        ],
      },
      {
        href: "/portfolio",
        label: "Portfolio",
        description:
          "A governed inventory of assets, reported values, currencies, and supporting records.",
        icon: Landmark,
        eyebrow: "Portfolio / Register",
        planned: [
          "Search, category, status, and entity filters",
          "Reported value, currency, valuation date, and source",
          "Asset detail with valuation history and audit trail",
        ],
      },
      {
        href: "/entities",
        label: "Entities",
        description:
          "Understand how legal entities relate to one another and to the assets they hold.",
        icon: Network,
        eyebrow: "Structure / Entities",
        planned: [
          "Ownership graph with custom, readable nodes",
          "Direct vs. indirect ownership and effective dates",
          "Accessible list alternative for narrow screens",
        ],
      },
      {
        href: "/documents",
        label: "Documents",
        description:
          "A permissioned archive with traceable links to the assets and entities they belong to.",
        icon: FolderLock,
        eyebrow: "Governance / Documents",
        planned: [
          "Folder, category, and linked-record filtering",
          "Version history and expiry metadata",
          "Access-controlled, signed-URL delivery",
        ],
      },
      {
        href: "/operations",
        label: "Operations",
        description:
          "Keep recurring obligations, renewals, and assigned work visible and on schedule.",
        icon: ClipboardList,
        eyebrow: "Operations / Oversight",
        planned: [
          "Prioritized task and obligation list",
          "Owner, due date, and related entity or asset",
          "Accessible status and priority labels",
        ],
      },
      {
        href: "/approvals",
        label: "Approval Center",
        description:
          "Review proposed changes before they are reflected in approved reports and positions.",
        icon: ShieldCheck,
        eyebrow: "Governance / Control",
        planned: [
          "Old vs. new value with supporting source",
          "Maker-checker enforcement in the UI",
          "Approve / reject with mandatory reason",
        ],
      },
      {
        href: "/reports",
        label: "Reports",
        description:
          "A clear record of what is included, when it was prepared, and where the data came from.",
        icon: FileBarChart,
        eyebrow: "Reporting / Executive",
        planned: [
          "Report catalog with a selected-report preview",
          "Scope, period, currency, and data freshness",
          "PDF / CSV generation with real loading states",
        ],
      },
    ],
  },
  {
    id: "governance",
    label: "Governance",
    items: [
      {
        href: "/audit",
        label: "Audit & Activity",
        description:
          "A chronological, read-only record of important changes and access events.",
        icon: Clock,
        eyebrow: "Governance / Audit",
        planned: [
          "Chronological events with actor and target record",
          "Filters by user, event type, record, and date",
          "Immutable, read-only presentation",
        ],
      },
      {
        href: "/administration",
        label: "Administration",
        description:
          "Manage workspace membership, roles, permission scopes, and security preferences.",
        icon: Settings,
        eyebrow: "Administration / Workspace",
        planned: [
          "Workspace profile and reporting preferences",
          "Membership, roles, and permission scopes",
          "Security preferences and access policy",
        ],
      },
    ],
  },
];

/** Flat lookup used by the header breadcrumb and route pages. */
export const navItems: NavItem[] = navigation.flatMap((group) => group.items);

export function findNavItem(pathname: string): NavItem | undefined {
  return navItems.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
}

/** Type-safe lookup for route pages; fails the build if an href drifts. */
export function getNavItem(href: string): NavItem {
  const item = navItems.find((i) => i.href === href);
  if (!item) {
    throw new Error(`No navigation item configured for "${href}"`);
  }
  return item;
}

/** Workspace identity shown in the sidebar/footer (static, illustrative). */
export const workspaceContext = {
  name: "Aurelia Holdings Group",
  descriptor: "Private Office Workspace",
  principal: {
    initials: "AM",
    name: "Alexandra Morgan",
    role: "Principal · Workspace owner",
  },
} as const;
