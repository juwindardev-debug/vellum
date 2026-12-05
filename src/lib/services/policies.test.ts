import { describe, it, expect } from "vitest";
import { evaluateTaskTransition, isValidTaskTransition } from "./task-policy";
import { buildCsv, csvEscape, sanitizeCell } from "./csv";
import { sanitizeAuditMeta, isAuditMetaSafe } from "./audit-safety";

describe("task status transitions", () => {
  it("allows valid forward transitions", () => {
    expect(isValidTaskTransition("not_started", "in_progress")).toBe(true);
    expect(isValidTaskTransition("in_progress", "completed")).toBe(true);
    expect(isValidTaskTransition("blocked", "in_progress")).toBe(true);
  });
  it("rejects invalid / terminal transitions", () => {
    expect(isValidTaskTransition("completed", "in_progress")).toBe(false);
    expect(isValidTaskTransition("cancelled", "in_progress")).toBe(false);
    expect(evaluateTaskTransition("completed", "in_progress").ok).toBe(false);
  });
  it("same-status is a no-op", () => {
    expect(evaluateTaskTransition("in_progress", "in_progress").ok).toBe(false);
  });
});

describe("CSV security", () => {
  it("quotes commas, quotes and newlines", () => {
    expect(csvEscape("a,b")).toBe('"a,b"');
    expect(csvEscape('he said "hi"')).toBe('"he said ""hi"""');
    expect(csvEscape("line1\nline2")).toBe('"line1\nline2"');
  });
  it("mitigates spreadsheet formula injection", () => {
    expect(sanitizeCell("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(sanitizeCell("+1")).toBe("'+1");
    expect(sanitizeCell("-1")).toBe("'-1");
    expect(sanitizeCell("@cmd")).toBe("'@cmd");
    expect(csvEscape("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    // Normal text is untouched.
    expect(sanitizeCell("Rp 48.5B")).toBe("Rp 48.5B");
  });
  it("buildCsv assembles metadata, header and rows", () => {
    const csv = buildCsv(["A", "B"], [[1, "=x"], [2, "ok"]], ["DEMO", "asOf 2026"]);
    expect(csv).toContain("DEMO");
    expect(csv).toContain("A,B");
    expect(csv).toContain("'=x");
  });
});

describe("audit payload safety", () => {
  it("strips secret-looking keys and caps strings", () => {
    const meta = sanitizeAuditMeta({
      password: "x",
      token: "y",
      apiKey: "z",
      authorization: "b",
      action: "approve",
      count: 3,
      long: "a".repeat(1000),
      nested: { a: 1 },
    });
    expect(meta.password).toBeUndefined();
    expect(meta.token).toBeUndefined();
    expect(meta.apiKey).toBeUndefined();
    expect(meta.authorization).toBeUndefined();
    expect(meta.action).toBe("approve");
    expect(meta.count).toBe(3);
    expect((meta.long as string).length).toBe(500);
    expect(meta.nested).toBeUndefined();
  });
  it("isAuditMetaSafe flags secret keys", () => {
    expect(isAuditMetaSafe({ ok: "v" })).toBe(true);
    expect(isAuditMetaSafe({ secretValue: "x" })).toBe(false);
  });
});
