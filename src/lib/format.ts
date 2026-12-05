/**
 * Formatting helpers — deterministic and locale-stable so server and client
 * output match (no hydration drift). All financial figures are illustrative
 * synthetic values.
 */

const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
] as const;

/**
 * Compact currency, English suffixes (K/M/B/T) to match the VELLUM reference:
 * `Rp 248.6B`. Negative values are rendered with a leading minus.
 */
export function formatCurrencyCompact(value: number, prefix = "Rp"): string {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  let magnitude: string;
  if (abs >= 1e12) magnitude = `${trimZero(abs / 1e12)}T`;
  else if (abs >= 1e9) magnitude = `${trimZero(abs / 1e9)}B`;
  else if (abs >= 1e6) magnitude = `${trimZero(abs / 1e6)}M`;
  else if (abs >= 1e3) magnitude = `${trimZero(abs / 1e3)}K`;
  else magnitude = trimZero(abs);
  return `${sign}${prefix} ${magnitude}`;
}

function trimZero(n: number): string {
  // One decimal place; drop a trailing ".0".
  const fixed = n.toFixed(1);
  return fixed.endsWith(".0") ? fixed.slice(0, -2) : fixed;
}

/** Full grouped currency, e.g. `Rp 48.500.000.000`. */
export function formatCurrencyFull(value: number, prefix = "Rp"): string {
  const sign = value < 0 ? "-" : "";
  const groups = Math.round(Math.abs(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}${prefix} ${groups}`;
}

/** Thousands-grouped integer, e.g. `1.480`. */
export function formatNumber(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Percentage with a sign, e.g. `+4.8%` / `-1.2%`. */
export function formatSignedPercent(value: number, digits = 1): string {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}${Math.abs(value).toFixed(digits)}%`;
}

export function formatPercent(value: number, digits = 0): string {
  return `${value.toFixed(digits)}%`;
}

/** Parse an ISO date `YYYY-MM-DD` into UTC components (timezone-safe). */
function parseISO(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return { y, m, d };
}

/** `04 Dec 2026` */
export function formatDate(iso: string): string {
  const { y, m, d } = parseISO(iso);
  return `${String(d).padStart(2, "0")} ${MONTHS_SHORT[m - 1]} ${y}`;
}

/** `4 December 2026` */
export function formatDateLong(iso: string): string {
  const { y, m, d } = parseISO(iso);
  return `${d} ${MONTHS_LONG[m - 1]} ${y}`;
}

/** `Dec 2026` — for period labels. */
export function formatMonthYear(iso: string): string {
  const { y, m } = parseISO(iso);
  return `${MONTHS_SHORT[m - 1]} ${y}`;
}

/** `04 Dec 2026, 09:42` from an ISO datetime. */
export function formatDateTime(iso: string): string {
  const date = iso.slice(0, 10);
  const time = iso.length >= 16 ? iso.slice(11, 16) : "";
  return time ? `${formatDate(date)}, ${time}` : formatDate(date);
}

/** `2 days ago` / `Today` style relative label from a fixed reference date. */
export function formatRelative(
  iso: string,
  referenceISO: string,
): string {
  const a = new Date(`${iso.slice(0, 10)}T00:00:00Z`).getTime();
  const b = new Date(`${referenceISO.slice(0, 10)}T00:00:00Z`).getTime();
  const days = Math.round((b - a) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return formatDate(iso);
}

/** Days between two ISO dates (b - a). */
export function daysBetween(aISO: string, bISO: string): number {
  const a = new Date(`${aISO.slice(0, 10)}T00:00:00Z`).getTime();
  const b = new Date(`${bISO.slice(0, 10)}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}
