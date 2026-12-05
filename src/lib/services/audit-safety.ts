/**
 * Audit payload safety — PURE and unit-tested.
 *
 * Ensures audit events never carry secrets or oversized/free-form payloads.
 * We only ever persist a small, allow-listed set of scalar metadata fields.
 */

const SECRET_KEY_RE = /(pass(word)?|secret|token|api[_-]?key|authorization|bearer|credential)/i;

/** Allowed scalar types for audit context metadata. */
export type AuditMeta = Record<string, string | number | boolean | null>;

/**
 * Strip keys that look like secrets and coerce values to safe scalars, capping
 * string length. Returns a new object (never mutates input).
 */
export function sanitizeAuditMeta(input: Record<string, unknown> | undefined | null): AuditMeta {
  const out: AuditMeta = {};
  if (!input) return out;
  for (const [key, value] of Object.entries(input)) {
    if (SECRET_KEY_RE.test(key)) continue;
    if (value == null) {
      out[key] = null;
    } else if (typeof value === "number" || typeof value === "boolean") {
      out[key] = value;
    } else if (typeof value === "string") {
      out[key] = value.slice(0, 500);
    }
    // objects/arrays/functions are dropped intentionally.
  }
  return out;
}

/** True when a metadata object contains no secret-looking keys. */
export function isAuditMetaSafe(input: Record<string, unknown>): boolean {
  return Object.keys(input).every((k) => !SECRET_KEY_RE.test(k));
}
