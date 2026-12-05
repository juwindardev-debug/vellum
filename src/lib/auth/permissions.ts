/**
 * VELLUM custom RBAC — permission catalogue + role→permission policy.
 *
 * Pure, dependency-free, and unit-tested. This is the single source of truth
 * for "who may do what". The server authorizes every read/write against it
 * (see src/lib/auth/authorize.ts); the UI may additionally hide actions for
 * usability, but the server is authoritative.
 *
 * Policy is DEFAULT-DENY: a role only has the permissions explicitly granted
 * below. The mapping is derived from (and documents a semantic mapping of) the
 * WS3 role–permission matrix; it is intentionally NOT "everything for admin".
 */

export const PERMISSIONS = {
  workspaceRead: "workspace:read",
  workspaceUpdate: "workspace:update",
  membersRead: "members:read",
  membersInvite: "members:invite",
  membersUpdate: "members:update",
  membersRemove: "members:remove",
  rolesRead: "roles:read",
  rolesManage: "roles:manage",
  entitiesRead: "entities:read",
  entitiesCreate: "entities:create",
  entitiesUpdate: "entities:update",
  entitiesArchive: "entities:archive",
  ownershipRead: "ownership:read",
  ownershipManage: "ownership:manage",
  ownershipApprove: "ownership:approve",
  assetsRead: "assets:read",
  assetsCreate: "assets:create",
  assetsUpdate: "assets:update",
  assetsArchive: "assets:archive",
  assetsApprove: "assets:approve",
  documentsRead: "documents:read",
  documentsUpload: "documents:upload",
  documentsDownload: "documents:download",
  documentsManage: "documents:manage",
  documentsReview: "documents:review",
  tasksRead: "tasks:read",
  tasksCreate: "tasks:create",
  tasksUpdate: "tasks:update",
  tasksAssign: "tasks:assign",
  tasksComplete: "tasks:complete",
  obligationsRead: "obligations:read",
  obligationsManage: "obligations:manage",
  approvalsRead: "approvals:read",
  approvalsRequest: "approvals:request",
  approvalsApprove: "approvals:approve",
  approvalsReject: "approvals:reject",
  approvalsReturn: "approvals:return",
  reportsRead: "reports:read",
  reportsGenerate: "reports:generate",
  reportsExport: "reports:export",
  auditRead: "audit:read",
  auditExport: "audit:export",
  integrationsRead: "integrations:read",
  integrationsManage: "integrations:manage",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: Permission[] = Object.values(PERMISSIONS);

/** Canonical VELLUM role keys (stored on workspace_roles.key). */
export const ROLE_KEYS = [
  "principal",
  "admin",
  "finance",
  "asset",
  "ops",
  "advisor",
  "auditor",
] as const;
export type RoleKey = (typeof ROLE_KEYS)[number];

export function isRoleKey(value: string): value is RoleKey {
  return (ROLE_KEYS as readonly string[]).includes(value);
}

const P = PERMISSIONS;

/**
 * Role → permission grants. Default-deny: only what is listed here is allowed.
 * Maker-checker (no self-approval) is enforced separately at the workflow layer,
 * not by this catalogue.
 */
export const ROLE_PERMISSIONS: Record<RoleKey, ReadonlySet<Permission>> = {
  principal: new Set<Permission>([
    P.workspaceRead, P.workspaceUpdate,
    P.membersRead, P.membersInvite, P.membersUpdate, P.membersRemove,
    P.rolesRead, P.rolesManage,
    P.entitiesRead, P.entitiesCreate, P.entitiesUpdate, P.entitiesArchive,
    P.ownershipRead, P.ownershipManage, P.ownershipApprove,
    P.assetsRead, P.assetsCreate, P.assetsUpdate, P.assetsArchive, P.assetsApprove,
    P.documentsRead, P.documentsUpload, P.documentsDownload, P.documentsManage, P.documentsReview,
    P.tasksRead, P.tasksCreate, P.tasksUpdate, P.tasksAssign, P.tasksComplete,
    P.obligationsRead, P.obligationsManage,
    P.approvalsRead, P.approvalsRequest, P.approvalsApprove, P.approvalsReject, P.approvalsReturn,
    P.reportsRead, P.reportsGenerate, P.reportsExport,
    P.auditRead, P.auditExport,
    P.integrationsRead, P.integrationsManage,
  ]),
  admin: new Set<Permission>([
    P.workspaceRead, P.workspaceUpdate,
    P.membersRead, P.membersInvite, P.membersUpdate, P.membersRemove,
    P.rolesRead, P.rolesManage,
    P.entitiesRead, P.entitiesCreate, P.entitiesUpdate, P.entitiesArchive,
    P.ownershipRead, P.ownershipManage,
    P.assetsRead, P.assetsCreate, P.assetsUpdate, P.assetsArchive,
    P.documentsRead, P.documentsUpload, P.documentsDownload, P.documentsManage, P.documentsReview,
    P.tasksRead, P.tasksCreate, P.tasksUpdate, P.tasksAssign, P.tasksComplete,
    P.obligationsRead, P.obligationsManage,
    P.approvalsRead, P.approvalsRequest,
    P.reportsRead,
    P.auditRead,
    P.integrationsRead, P.integrationsManage,
  ]),
  finance: new Set<Permission>([
    P.workspaceRead,
    P.entitiesRead, P.ownershipRead,
    P.assetsRead, P.assetsUpdate, P.assetsApprove,
    P.documentsRead, P.documentsDownload,
    P.tasksRead, P.tasksUpdate, P.tasksComplete,
    P.obligationsRead, P.obligationsManage,
    P.approvalsRead, P.approvalsRequest, P.approvalsApprove, P.approvalsReject, P.approvalsReturn,
    P.reportsRead, P.reportsGenerate, P.reportsExport,
  ]),
  asset: new Set<Permission>([
    P.workspaceRead,
    P.entitiesRead, P.entitiesUpdate,
    P.ownershipRead,
    P.assetsRead, P.assetsCreate, P.assetsUpdate,
    P.documentsRead, P.documentsUpload, P.documentsDownload, P.documentsManage,
    P.tasksRead, P.tasksUpdate,
    P.obligationsRead, P.obligationsManage,
    P.approvalsRead, P.approvalsRequest,
    P.reportsRead,
  ]),
  ops: new Set<Permission>([
    P.workspaceRead,
    P.entitiesRead,
    P.assetsRead,
    P.documentsRead,
    P.tasksRead, P.tasksCreate, P.tasksUpdate, P.tasksAssign, P.tasksComplete,
    P.obligationsRead, P.obligationsManage,
    P.approvalsRead, P.approvalsRequest,
    P.reportsRead,
  ]),
  advisor: new Set<Permission>([
    P.workspaceRead,
    P.assetsRead,
    P.documentsRead,
    P.reportsRead,
  ]),
  auditor: new Set<Permission>([
    P.workspaceRead,
    P.membersRead, P.rolesRead,
    P.entitiesRead, P.ownershipRead,
    P.assetsRead,
    P.documentsRead,
    P.tasksRead, P.obligationsRead,
    P.approvalsRead,
    P.reportsRead,
    P.auditRead, P.auditExport,
  ]),
};

export function isPermission(value: string): value is Permission {
  return (ALL_PERMISSIONS as string[]).includes(value);
}

/** Does the role hold this exact permission? Default-deny. */
export function roleHasPermission(roleKey: string, permission: Permission): boolean {
  if (!isRoleKey(roleKey)) return false;
  return ROLE_PERMISSIONS[roleKey].has(permission);
}

/** Convenience resource/action form: roleHas(role, "assets", "update"). */
export function roleHas(
  roleKey: string,
  resource: string,
  action: string,
): boolean {
  const permission = `${resource}:${action}`;
  return isPermission(permission) ? roleHasPermission(roleKey, permission) : false;
}

export function permissionsForRole(roleKey: string): Permission[] {
  if (!isRoleKey(roleKey)) return [];
  return [...ROLE_PERMISSIONS[roleKey]];
}
