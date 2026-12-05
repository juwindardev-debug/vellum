import {
  ROLE_PERMISSIONS,
  isRoleKey,
  type Permission,
} from "./permissions";

/**
 * Derive a module-level permission matrix (the shape the WS3 Administration UI
 * renders) from the authoritative RBAC policy. Pure. This keeps the displayed
 * matrix in lockstep with real enforcement rather than a separate stored copy.
 */
export type PermissionLevel = "full" | "manage" | "edit" | "view" | "approve" | "none";
export type PermissionModule =
  | "Overview" | "Assets" | "Entities" | "Documents" | "Operations"
  | "Approvals" | "Reports" | "Audit" | "Administration";

const MODULE_OF: Record<string, PermissionModule> = {
  workspace: "Overview",
  members: "Administration",
  roles: "Administration",
  integrations: "Administration",
  entities: "Entities",
  ownership: "Entities",
  assets: "Assets",
  documents: "Documents",
  tasks: "Operations",
  obligations: "Operations",
  approvals: "Approvals",
  reports: "Reports",
  audit: "Audit",
};

function levelFromActions(resource: string, perms: ReadonlySet<Permission>): PermissionLevel {
  const has = (a: string) => perms.has(`${resource}:${a}` as Permission);
  if (has("approve")) return "approve";
  if (has("manage") || has("update") || has("create")) {
    // full vs manage: full if it can also archive/remove or manage roles.
    if (has("archive") || has("remove") || resource === "roles" || resource === "integrations") {
      return "full";
    }
    return "manage";
  }
  if (has("read") || has("export") || has("download")) return "view";
  return "none";
}

export function buildPermissionMatrixFromPolicy(): Record<string, Record<PermissionModule, PermissionLevel>> {
  const out: Record<string, Record<PermissionModule, PermissionLevel>> = {};
  for (const [roleKey, perms] of Object.entries(ROLE_PERMISSIONS)) {
    const row: Record<PermissionModule, PermissionLevel> = {
      Overview: "none", Assets: "none", Entities: "none", Documents: "none",
      Operations: "none", Approvals: "none", Reports: "none", Audit: "none",
      Administration: "none",
    };
    // Group held permissions by their module.
    const byModule = new Map<PermissionModule, Set<Permission>>();
    for (const p of perms) {
      const [resource] = p.split(":");
      const mod = MODULE_OF[resource];
      if (!mod) continue;
      const set = byModule.get(mod) ?? new Set<Permission>();
      set.add(p);
      byModule.set(mod, set);
    }
    for (const [mod, set] of byModule) {
      // Determine level using the dominant resource for that module.
      const resource = [...set][0].split(":")[0];
      row[mod] = levelFromActions(resource, set);
    }
    // Approval actions imply at least "approve" on the Approvals module.
    if (perms.has("approvals:approve")) row.Approvals = "approve";
    else if (perms.has("approvals:request")) row.Approvals = "manage";
    out[roleKey] = row;
  }
  return out;
}

export function roleMatrixRow(roleKey: string): Record<PermissionModule, PermissionLevel> {
  if (!isRoleKey(roleKey)) {
    return {
      Overview: "none", Assets: "none", Entities: "none", Documents: "none",
      Operations: "none", Approvals: "none", Reports: "none", Audit: "none",
      Administration: "none",
    };
  }
  return buildPermissionMatrixFromPolicy()[roleKey];
}
