import "server-only";
import {
  S3Client,
  PutObjectCommand,
  HeadObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getServerEnv, hasStorage } from "@/lib/config/env";
import { validateUpload, DEFAULT_MAX_UPLOAD_BYTES, type ValidationResult } from "./file-validation";

/**
 * Neon Object Storage (S3-compatible, PRIVATE bucket) — server-only boundary.
 *
 * - Credentials are branch-scoped, server-side only, and never exposed.
 * - Objects are private; a key is never a public URL.
 * - Uploads are validated (allow-list + MIME + magic bytes + size) then stored
 *   under an opaque UUID key; the original filename is stored separately in PG.
 * - Downloads are short-lived presigned GET URLs issued only AFTER authorization
 *   + document-state checks, and every issuance is audited by the caller.
 *
 * If storage is not configured, the functions FAIL with a clear error so callers
 * can disable upload honestly rather than expose anything.
 */

const PRESIGN_EXPIRY_SECONDS = 90; // 60–120s per policy

let client: S3Client | null = null;

function requireStorage() {
  if (!hasStorage()) {
    throw new Error(
      "Object storage is not configured (NEON_STORAGE_*). Uploads are disabled " +
        "until setup is completed (see docs/NEON-MANUAL-SETUP.md).",
    );
  }
  return getServerEnv();
}

export function getS3Client(): S3Client {
  if (client) return client;
  const env = requireStorage();
  client = new S3Client({
    region: env.NEON_STORAGE_REGION ?? "aws-ap-southeast-1",
    endpoint: env.NEON_STORAGE_ENDPOINT,
    // Neon Object Storage requires path-style addressing + SigV4 (default).
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.NEON_STORAGE_ACCESS_KEY_ID!,
      secretAccessKey: env.NEON_STORAGE_SECRET_ACCESS_KEY!,
    },
  });
  return client;
}

export function maxUploadBytes(): number {
  return getServerEnv().NEON_STORAGE_MAX_UPLOAD_BYTES ?? DEFAULT_MAX_UPLOAD_BYTES;
}

/** Validate a candidate before creating DB records / presigned URL. */
export function preflightUpload(
  fileName: string,
  declaredMime: string,
  size: number,
  header: Uint8Array,
): ValidationResult {
  return validateUpload({ fileName, declaredMime, size, header }, maxUploadBytes());
}

/** Presign a PUT URL for a specific opaque object key. */
export async function presignUpload(
  objectKey: string,
  contentType: string,
): Promise<{ url: string; expiresIn: number }> {
  const env = requireStorage();
  const command = new PutObjectCommand({
    Bucket: env.NEON_STORAGE_BUCKET,
    Key: objectKey,
    ContentType: contentType,
  });
  const url = await getSignedUrl(getS3Client(), command, {
    expiresIn: PRESIGN_EXPIRY_SECONDS,
  });
  return { url, expiresIn: PRESIGN_EXPIRY_SECONDS };
}

/** Verify an object exists + its size server-side after upload. */
export async function verifyObject(
  objectKey: string,
): Promise<{ exists: boolean; contentLength?: number; contentType?: string }> {
  const env = requireStorage();
  try {
    const res = await getS3Client().send(
      new HeadObjectCommand({ Bucket: env.NEON_STORAGE_BUCKET, Key: objectKey }),
    );
    return {
      exists: true,
      contentLength: res.ContentLength,
      contentType: res.ContentType,
    };
  } catch {
    return { exists: false };
  }
}

/** Presign a short-lived GET URL for an APPROVED document (caller authorizes). */
export async function presignDownload(
  objectKey: string,
): Promise<{ url: string; expiresIn: number }> {
  const env = requireStorage();
  const command = new GetObjectCommand({
    Bucket: env.NEON_STORAGE_BUCKET,
    Key: objectKey,
  });
  const url = await getSignedUrl(getS3Client(), command, {
    expiresIn: PRESIGN_EXPIRY_SECONDS,
  });
  return { url, expiresIn: PRESIGN_EXPIRY_SECONDS };
}

/** Server-side fetch of object bytes (for magic-byte re-verification). */
export async function getObjectBytes(
  objectKey: string,
): Promise<Uint8Array> {
  const env = requireStorage();
  const res = await getS3Client().send(
    new GetObjectCommand({ Bucket: env.NEON_STORAGE_BUCKET, Key: objectKey }),
  );
  const body = res.Body as { transformToByteArray?: () => Promise<Uint8Array> };
  if (!body?.transformToByteArray) throw new Error("Unable to read object body.");
  return body.transformToByteArray();
}
