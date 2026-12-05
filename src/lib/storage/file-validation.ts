/**
 * Document upload validation — PURE and unit-tested.
 *
 * MVP allow-list: PDF, JPEG, PNG only. We validate, in order:
 *  1. extension allow-list,
 *  2. declared MIME allow-list,
 *  3. actual file signature (magic bytes) — never trust browser MIME/filename,
 *  4. byte size within the configured maximum.
 *
 * SVG / HTML / scripts / executables / archives / macro Office files and unknown
 * types are rejected. This does NOT perform malware scanning; there is no scanner
 * in the free-tier scope. Uploads enter `pending_review` quarantine regardless.
 */

export const ALLOWED = {
  pdf: { extensions: [".pdf"], mime: ["application/pdf"] },
  jpeg: { extensions: [".jpg", ".jpeg"], mime: ["image/jpeg"] },
  png: { extensions: [".png"], mime: ["image/png"] },
} as const;

export type AllowedKind = keyof typeof ALLOWED;

export const DEFAULT_MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export interface UploadCandidate {
  fileName: string;
  declaredMime: string;
  size: number;
  /** First bytes of the file (e.g. first 16). */
  header: Uint8Array;
}

export type ValidationCode =
  | "ok"
  | "bad_extension"
  | "bad_mime"
  | "bad_signature"
  | "too_large"
  | "empty";

export interface ValidationResult {
  ok: boolean;
  code: ValidationCode;
  kind?: AllowedKind;
  message: string;
}

function extOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i).toLowerCase() : "";
}

function startsWith(header: Uint8Array, sig: number[]): boolean {
  if (header.length < sig.length) return false;
  return sig.every((b, i) => header[i] === b);
}

/** Detect kind from magic bytes. */
export function detectKind(header: Uint8Array): AllowedKind | null {
  // PDF: %PDF- (25 50 44 46 2D)
  if (startsWith(header, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (startsWith(header, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  // JPEG: FF D8 FF
  if (startsWith(header, [0xff, 0xd8, 0xff])) return "jpeg";
  return null;
}

export function validateUpload(
  candidate: UploadCandidate,
  maxBytes: number = DEFAULT_MAX_UPLOAD_BYTES,
): ValidationResult {
  if (candidate.size <= 0) {
    return { ok: false, code: "empty", message: "File is empty." };
  }
  if (candidate.size > maxBytes) {
    return {
      ok: false,
      code: "too_large",
      message: `File exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB limit.`,
    };
  }
  const ext = extOf(candidate.fileName);
  const extMatch = (Object.keys(ALLOWED) as AllowedKind[]).find((k) =>
    (ALLOWED[k].extensions as readonly string[]).includes(ext),
  );
  if (!extMatch) {
    return {
      ok: false,
      code: "bad_extension",
      message: "Only PDF, JPEG and PNG files are permitted.",
    };
  }
  const mimeMatch = (ALLOWED[extMatch].mime as readonly string[]).includes(
    candidate.declaredMime,
  );
  if (!mimeMatch) {
    return {
      ok: false,
      code: "bad_mime",
      message: "Declared content type is not permitted for this extension.",
    };
  }
  const kind = detectKind(candidate.header);
  if (kind === null) {
    return {
      ok: false,
      code: "bad_signature",
      message: "File signature does not match a permitted document type.",
    };
  }
  // Signature kind must agree with the extension family.
  if (kind !== extMatch) {
    return {
      ok: false,
      code: "bad_signature",
      message: "File signature does not match its extension.",
    };
  }
  return { ok: true, code: "ok", kind, message: "Valid." };
}
