import fs from "node:fs/promises";
import path from "node:path";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getWebGLHeaders, sanitizeRelativePath } from "./webgl-headers";

const LOCAL_STORAGE_ROOT = path.join(process.cwd(), "data", "storage");

export function isR2Configured(): boolean {
  return (
    process.env.STORAGE_DRIVER === "r2" &&
    Boolean(process.env.R2_ACCOUNT_ID) &&
    Boolean(process.env.R2_ACCESS_KEY_ID) &&
    Boolean(process.env.R2_SECRET_ACCESS_KEY) &&
    Boolean(process.env.R2_BUCKET_NAME) &&
    Boolean(process.env.NEXT_PUBLIC_R2_PUBLIC_URL)
  );
}

function getR2Client(): S3Client {
  return new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  });
}

/**
 * Returns the public URL to load a game's index.html in an iframe.
 */
export function getGamePlayUrl(storageBasePath: string, entryFile = "index.html"): string {
  const cleanBase = storageBasePath.replace(/^\/+|\/+$/g, "");
  const cleanEntry = entryFile.replace(/^\/+/, "");

  if (isR2Configured()) {
    const publicBase = process.env.NEXT_PUBLIC_R2_PUBLIC_URL!.replace(/\/+$/, "");
    return `${publicBase}/${cleanBase}/${cleanEntry}`;
  }
  return `/api/play-files/${cleanBase}/${cleanEntry}`;
}

/**
 * Generates a presigned PUT URL for Cloudflare R2 (production)
 * or returns the local upload API endpoint (dev).
 */
export async function createUploadTarget(
  storageBasePath: string,
  relativeFilePath: string
): Promise<{
  mode: "r2" | "local";
  uploadUrl: string;
  key: string;
  headers: Record<string, string>;
}> {
  const safeBase = sanitizeRelativePath(storageBasePath);
  const safeRel = sanitizeRelativePath(relativeFilePath);
  if (!safeBase || !safeRel) {
    throw new Error("Invalid file path");
  }

  const key = `${safeBase}/${safeRel}`;
  const webglHeaders = getWebGLHeaders(safeRel);
  const headers: Record<string, string> = {
    "Content-Type": webglHeaders.contentType,
    "Cache-Control": webglHeaders.cacheControl,
  };
  if (webglHeaders.contentEncoding) {
    headers["Content-Encoding"] = webglHeaders.contentEncoding;
  }

  if (isR2Configured()) {
    const client = getR2Client();
    const command = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key: key,
      ContentType: webglHeaders.contentType,
      ContentEncoding: webglHeaders.contentEncoding,
      CacheControl: webglHeaders.cacheControl,
    });
    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 600 });
    return { mode: "r2", uploadUrl, key, headers };
  }

  return {
    mode: "local",
    uploadUrl: `/api/admin/upload-file?key=${encodeURIComponent(key)}`,
    key,
    headers,
  };
}

/**
 * Writes a file directly to local dev storage.
 */
export async function saveLocalStorageFile(key: string, data: Buffer): Promise<void> {
  const safeKey = sanitizeRelativePath(key);
  if (!safeKey) throw new Error("Invalid storage key");
  const fullPath = path.join(LOCAL_STORAGE_ROOT, ...safeKey.split("/"));
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, data);
}

/**
 * Reads a file from local dev storage.
 */
export async function readLocalStorageFile(
  segments: string[]
): Promise<{ data: Buffer; filePath: string } | null> {
  const safeKey = sanitizeRelativePath(segments.join("/"));
  if (!safeKey) return null;
  const fullPath = path.join(LOCAL_STORAGE_ROOT, ...safeKey.split("/"));
  try {
    const data = await fs.readFile(fullPath);
    return { data, filePath: safeKey };
  } catch {
    return null;
  }
}
