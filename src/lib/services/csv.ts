/**
 * CSV export security — PURE and unit-tested.
 *
 *  - RFC-4180-ish quoting: fields containing `,` `"` CR or LF are quoted and
 *    embedded quotes doubled.
 *  - Spreadsheet formula-injection mitigation: cells beginning with `=`, `+`,
 *    `-`, `@`, a tab (0x09) or a carriage return are prefixed with a single
 *    apostrophe so spreadsheet apps treat them as text, not formulas.
 *
 * Server-side export handlers MUST use this module and re-check permission +
 * emit an audit event (see services in WS4).
 */

const FORMULA_TRIGGERS = ["=", "+", "-", "@", "\t", "\r"];

export function sanitizeCell(value: unknown): string {
  let s = value == null ? "" : String(value);
  if (s.length > 0 && FORMULA_TRIGGERS.includes(s[0])) {
    s = "'" + s;
  }
  return s;
}

export function csvEscape(value: unknown): string {
  const s = sanitizeCell(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildCsv(
  headers: string[],
  rows: Array<Array<unknown>>,
  meta: string[] = [],
): string {
  const lines: string[] = [];
  for (const m of meta) lines.push(csvEscape(m));
  if (meta.length > 0) lines.push("");
  lines.push(headers.map(csvEscape).join(","));
  for (const row of rows) lines.push(row.map(csvEscape).join(","));
  return lines.join("\r\n");
}
