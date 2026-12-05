import { describe, it, expect } from "vitest";
import {
  validateUpload,
  detectKind,
  DEFAULT_MAX_UPLOAD_BYTES,
  type UploadCandidate,
} from "./file-validation";

const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0]);
const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const SVG = new Uint8Array([0x3c, 0x73, 0x76, 0x67]); // "<svg"

function c(fileName: string, declaredMime: string, header: Uint8Array, size = 1024): UploadCandidate {
  return { fileName, declaredMime, header, size };
}

describe("upload validation", () => {
  it("accepts a valid PDF", () => {
    expect(validateUpload(c("doc.pdf", "application/pdf", PDF)).ok).toBe(true);
  });
  it("accepts valid PNG and JPEG", () => {
    expect(validateUpload(c("img.png", "image/png", PNG)).ok).toBe(true);
    expect(validateUpload(c("img.jpg", "image/jpeg", JPG)).ok).toBe(true);
    expect(validateUpload(c("img.jpeg", "image/jpeg", JPG)).ok).toBe(true);
  });
  it("rejects disallowed extensions (svg/html/exe/zip)", () => {
    for (const name of ["x.svg", "x.html", "x.exe", "x.zip", "x.docx"]) {
      expect(validateUpload(c(name, "application/octet-stream", SVG)).code).toBe("bad_extension");
    }
  });
  it("rejects MIME that does not match the extension", () => {
    expect(validateUpload(c("doc.pdf", "text/html", PDF)).code).toBe("bad_mime");
  });
  it("rejects when magic bytes do not match (disguised file)", () => {
    // .pdf extension + application/pdf MIME but SVG bytes.
    expect(validateUpload(c("doc.pdf", "application/pdf", SVG)).code).toBe("bad_signature");
  });
  it("rejects signature/extension mismatch (png bytes in .pdf)", () => {
    expect(validateUpload(c("doc.pdf", "application/pdf", PNG)).code).toBe("bad_signature");
  });
  it("rejects empty and oversized files", () => {
    expect(validateUpload(c("a.pdf", "application/pdf", PDF, 0)).code).toBe("empty");
    expect(
      validateUpload(c("a.pdf", "application/pdf", PDF, DEFAULT_MAX_UPLOAD_BYTES + 1)).code,
    ).toBe("too_large");
  });
  it("detectKind identifies signatures", () => {
    expect(detectKind(PDF)).toBe("pdf");
    expect(detectKind(PNG)).toBe("png");
    expect(detectKind(JPG)).toBe("jpeg");
    expect(detectKind(SVG)).toBeNull();
  });
});
