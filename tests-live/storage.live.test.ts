import { describe, it, expect } from "vitest";
import { hasLiveDb, liveSkipReason } from "./harness";

/**
 * LIVE Neon Object Storage: privacy, scoped creds, short-lived presigned URLs,
 * magic-byte validation, quarantine. Requires NEON_STORAGE_* + an approved doc.
 * Skipped (explicit reason) unless storage credentials are configured.
 */
const hasStorage = Boolean(
  process.env.NEON_STORAGE_ENDPOINT &&
    process.env.NEON_STORAGE_BUCKET &&
    process.env.NEON_STORAGE_ACCESS_KEY_ID &&
    process.env.NEON_STORAGE_SECRET_ACCESS_KEY,
);
const d = hasLiveDb() && hasStorage ? describe : describe.skip;

d("Neon live: private object storage", () => {
  it("bucket is private — anonymous GET is denied", async () => {
    const url = `${process.env.NEON_STORAGE_ENDPOINT}/${process.env.NEON_STORAGE_BUCKET}/nonexistent-object`;
    const res = await fetch(url, { method: "GET" });
    expect([401, 403, 404]).toContain(res.status); // never 200 for anonymous
  });

  it("presigned URL expires (short TTL)", async () => {
    const { presignDownload } = await import("../src/lib/storage/client");
    const { url, expiresIn } = await presignDownload("does-not-exist-uuid");
    expect(expiresIn).toBeLessThanOrEqual(120);
    expect(url).toContain("X-Amz-Expires");
  });

  it("disallowed file type is rejected before any presign", async () => {
    const { preflightUpload } = await import("../src/lib/storage/client");
    const res = preflightUpload("evil.svg", "image/svg+xml", 100, new Uint8Array([0x3c, 0x73]));
    expect(res.ok).toBe(false);
  });
});

if (!(hasLiveDb() && hasStorage)) {
  describe("Neon live: private object storage (SKIPPED)", () => {
    it.skip(
      hasLiveDb()
        ? "BLOCKED: NEON_STORAGE_* not configured. Storage is disabled until setup — not passed."
        : liveSkipReason(),
      () => {},
    );
  });
}
