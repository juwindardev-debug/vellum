import { describe, it, expect } from "vitest";
import { can } from "./authorize";
import {
  ROLE_KEYS,
  PERMISSIONS,
  roleHasPermission,
  permissionsForRole,
} from "./permissions";
import type { Actor, WorkspaceContext } from "./authorize";

const ctx: WorkspaceContext = { workspaceId: "ws-1", isDemo: false };
function actor(roleKey: string): Actor {
  return { userId: "u-1", displayName: "Test", roleKey };
}

describe("RBAC policy", () => {
  it("default-denies an unknown role", () => {
    expect(roleHasPermission("wizard", PERMISSIONS.assetsRead)).toBe(false);
    expect(can(actor("wizard"), ctx, PERMISSIONS.assetsRead).allowed).toBe(false);
  });

  it("denies when there is no workspace context", () => {
    expect(can(actor("principal"), null, PERMISSIONS.assetsRead).allowed).toBe(false);
  });

  it("denies when there is no actor", () => {
    expect(can(null, ctx, PERMISSIONS.assetsRead).allowed).toBe(false);
  });

  it("principal can approve ownership but admin cannot approve assets by default", () => {
    expect(can(actor("principal"), ctx, PERMISSIONS.approvalsApprove).allowed).toBe(true);
    expect(roleHasPermission("admin", PERMISSIONS.assetsApprove)).toBe(false);
  });

  it("advisor has read-only assets/documents and no mutations", () => {
    expect(roleHasPermission("advisor", PERMISSIONS.assetsRead)).toBe(true);
    expect(roleHasPermission("advisor", PERMISSIONS.assetsUpdate)).toBe(false);
    expect(roleHasPermission("advisor", PERMISSIONS.documentsUpload)).toBe(false);
    expect(roleHasPermission("advisor", PERMISSIONS.entitiesRead)).toBe(false);
  });

  it("auditor can read audit + export but cannot mutate business data", () => {
    expect(roleHasPermission("auditor", PERMISSIONS.auditRead)).toBe(true);
    expect(roleHasPermission("auditor", PERMISSIONS.auditExport)).toBe(true);
    expect(roleHasPermission("auditor", PERMISSIONS.assetsUpdate)).toBe(false);
    expect(roleHasPermission("auditor", PERMISSIONS.membersInvite)).toBe(false);
  });

  it("ops can manage tasks/obligations but not approve", () => {
    expect(roleHasPermission("ops", PERMISSIONS.tasksUpdate)).toBe(true);
    expect(roleHasPermission("ops", PERMISSIONS.obligationsManage)).toBe(true);
    expect(roleHasPermission("ops", PERMISSIONS.approvalsApprove)).toBe(false);
  });

  it("finance can approve approvals but cannot manage members", () => {
    expect(roleHasPermission("finance", PERMISSIONS.approvalsApprove)).toBe(true);
    expect(roleHasPermission("finance", PERMISSIONS.membersInvite)).toBe(false);
  });

  it("every role is covered and permissions are from the catalogue", () => {
    for (const r of ROLE_KEYS) {
      const perms = permissionsForRole(r);
      expect(perms.length).toBeGreaterThan(0);
      for (const p of perms) {
        expect(Object.values(PERMISSIONS)).toContain(p);
      }
    }
  });
});
