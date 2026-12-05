import type {
  PermissionLevel,
  PermissionModule,
  WorkspaceDataset,
} from "./types";

/** Administration selectors — pure. Roles/matrix are a DESIGN REFERENCE only. */

export const PERMISSION_LEVEL_META: Record<
  PermissionLevel,
  { label: string; tone: "positive" | "info" | "warning" | "neutral" | "danger"; short: string }
> = {
  full: { label: "Full control", tone: "positive", short: "Full" },
  manage: { label: "Manage", tone: "info", short: "Manage" },
  edit: { label: "Edit", tone: "info", short: "Edit" },
  view: { label: "View", tone: "neutral", short: "View" },
  approve: { label: "Approve", tone: "warning", short: "Approve" },
  none: { label: "No access", tone: "danger", short: "—" },
};

export const PERMISSION_MODULES: PermissionModule[] = [
  "Overview", "Assets", "Entities", "Documents", "Operations", "Approvals", "Reports", "Audit", "Administration",
];

/** Matrix lookup: roleId → module → level. */
export function getPermissionMatrix(
  dataset: WorkspaceDataset,
): Record<string, Record<string, PermissionLevel>> {
  const out: Record<string, Record<string, PermissionLevel>> = {};
  for (const entry of dataset.permissionMatrix) {
    (out[entry.roleId] ??= {})[entry.module] = entry.level;
  }
  return out;
}

export interface MemberSummary {
  total: number;
  active: number;
  invited: number;
  suspended: number;
}

export function getMemberSummary(dataset: WorkspaceDataset): MemberSummary {
  const count = (s: string) => dataset.members.filter((m) => m.status === s).length;
  return {
    total: dataset.members.length,
    active: count("active"),
    invited: count("invited"),
    suspended: count("suspended"),
  };
}

export function getMembersByRole(dataset: WorkspaceDataset, roleName: string): number {
  return dataset.members.filter((m) => m.role === roleName).length;
}
