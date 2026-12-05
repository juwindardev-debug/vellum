/**
 * Pure identity-display helpers for the app shell. No I/O, no framework imports —
 * unit-tested and safe to reuse. The identity VALUES come from the verified
 * server session + workspace membership (see the (workspace) layout); these
 * helpers only format them for presentation.
 */

export const ROLE_LABELS: Record<string, string> = {
  principal: "Principal",
  admin: "Workspace Admin",
  finance: "Finance Controller",
  asset: "Asset Manager",
  ops: "Operations Manager",
  advisor: "Advisor",
  auditor: "Auditor",
};

/** Two-letter monogram from a display name, falling back to the email local part. */
export function initialsFrom(name: string, email: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  const local = (email.split("@")[0] ?? "").replace(/[^a-zA-Z0-9]/g, "");
  if (local.length >= 2) return local.slice(0, 2).toUpperCase();
  return (local[0] ?? "V").toUpperCase();
}

/** Human role label for a canonical role key (defaults to "Member"). */
export function roleLabel(roleKey: string): string {
  return ROLE_LABELS[roleKey] ?? "Member";
}
