import { describe, it, expect } from "vitest";
import { initialsFrom, roleLabel, ROLE_LABELS } from "./identity";

describe("identity display helpers", () => {
  it("derives a monogram from a two-part name", () => {
    expect(initialsFrom("Alexandra Morgan", "am@x.com")).toBe("AM");
    expect(initialsFrom("Jane Q. Public", "jq@x.com")).toBe("JP");
  });

  it("uses the first two letters for a single-word name", () => {
    expect(initialsFrom("Prince", "p@x.com")).toBe("PR");
  });

  it("falls back to the email local part when the name is empty", () => {
    expect(initialsFrom("", "kwan@example.com")).toBe("KW");
  });

  it("never returns empty and uppercases", () => {
    expect(initialsFrom("", "")).toBe("V");
    expect(initialsFrom("a b", "")).toBe("AB");
  });

  it("maps every canonical role to a non-empty human label", () => {
    for (const key of Object.keys(ROLE_LABELS)) {
      expect(roleLabel(key)).toBe(ROLE_LABELS[key]);
      expect(roleLabel(key).length).toBeGreaterThan(0);
    }
  });

  it("defaults unknown roles to 'Member'", () => {
    expect(roleLabel("wizard")).toBe("Member");
  });
});
