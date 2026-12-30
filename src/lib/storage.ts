import fs from "node:fs/promises";
import path from "node:path";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import WebSocket from "ws";
import { createClient } from "@supabase/supabase-js";
import { getWebGLHeaders, sanitizeRelativePath } from "./webgl-headers";

const LOCAL_STORAGE_ROOT = path.join(process.cwd(), "data", "storage");
const DEFAULT_SUPABASE_BUCKET = "wgame-builds";

export type StorageDriver = "r2" | "supabase" | "local";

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

export function isSupabaseStorageConfigured(): boolean {
  return (
    process.env.STORAGE_DRIVER !== "local" &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
}

export function getSupabasePublicFileUrl(segments: string[]): string | null {
  if (getActiveStorageDriver() !== "supabase") return null;
  const safeKey = sanitizeRelativePath(segments.join("/"));
  if (!safeKey) return null;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || DEFAULT_SUPABASE_BUCKET;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/+$/, "");
  const encodedKey = safeKey
    .split("/")
    .map((s) => encodeURIComponent(s))
    .join("/");
  return `${base}/storage/v1/object/public/${bucket}/${encodedKey}`;
}

export function getActiveStorageDriver(): StorageDriver {
  if (isR2Configured()) return "r2";
  if (isSupabaseStorageConfigured()) return "supabase";
  return "local";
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

function getSupabaseStorageClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: {
        transport: (typeof globalThis.WebSocket !== "undefined"
          ? globalThis.WebSocket
          : WebSocket) as unknown as typeof globalThis.WebSocket,
      },
    }
  );
}

/**
 * Returns the public URL to load a game's index.html in an iframe.
 */
export function getGamePlayUrl(storageBasePath: string, entryFile = "index.html"): string {
  const cleanBase = storageBasePath.replace(/^\/+|\/+$/g, "");
  const cleanEntry = entryFile.replace(/^\/+/, "");

  if (getActiveStorageDriver() === "r2") {
    const publicBase = process.env.NEXT_PUBLIC_R2_PUBLIC_URL!.replace(/\/+$/, "");
    return `${publicBase}/${cleanBase}/${cleanEntry}`;
  }
  // Both "supabase" and "local" serve via /api/play-files so Unity .br / .gz / .wasm headers are guaranteed exact
  return `/api/play-files/${cleanBase}/${cleanEntry}`;
}

/**
 * Generates an upload target for Cloudflare R2, Supabase Storage, or local dev disk.
 */
export async function createUploadTarget(
  storageBasePath: string,
  relativeFilePath: string
): Promise<{
  mode: StorageDriver;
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

  const driver = getActiveStorageDriver();

  if (driver === "r2") {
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

  if (driver === "supabase") {
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || DEFAULT_SUPABASE_BUCKET;
    const sb = getSupabaseStorageClient();
    const { data, error } = await sb.storage
      .from(bucket)
      .createSignedUploadUrl(key, { upsert: true });
    if (error || !data?.signedUrl) {
      throw new Error(error?.message || "Không thể tạo signed upload URL trên Supabase Storage.");
    }
    return {
      mode: "supabase",
      uploadUrl: data.signedUrl,
      key,
      headers: {
        "Content-Type": webglHeaders.contentType,
        "x-upsert": "true",
      },
    };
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
 * Saves a profile media asset (avatar or banner) to the active storage driver
 * and returns a publicly loadable URL.
 */
export async function saveProfileAsset(
  userId: string,
  kind: "avatar" | "banner",
  ext: string,
  contentType: string,
  data: Buffer
): Promise<string> {
  const safeExt = ext.replace(/[^a-z0-9]/gi, "").toLowerCase() || "webp";
  const filename = `${kind}-${Date.now()}.${safeExt}`;
  const key = sanitizeRelativePath(`profiles/${userId}/${filename}`);
  if (!key) throw new Error("Invalid profile asset key");

  const driver = getActiveStorageDriver();

  if (driver === "r2") {
    const client = getR2Client();
    await client.send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME!,
        Key: key,
        Body: data,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );
    const publicBase = process.env.NEXT_PUBLIC_R2_PUBLIC_URL!.replace(/\/+$/, "");
    return `${publicBase}/${key}`;
  }

  if (driver === "supabase") {
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || DEFAULT_SUPABASE_BUCKET;
    const sb = getSupabaseStorageClient();
    const { error } = await sb.storage.from(bucket).upload(key, data, {
      contentType,
      upsert: true,
      cacheControl: "31536000",
    });
    if (error) {
      throw new Error(error.message || "Không thể tải ảnh lên Supabase Storage.");
    }
    return `/api/play-files/${key}`;
  }

  await saveLocalStorageFile(key, data);
  return `/api/play-files/${key}`;
}

/**
 * Reads a file from active storage (Supabase Storage or local dev disk).
 */
export async function readStorageFile(
  segments: string[]
): Promise<{ data: Buffer; filePath: string } | null> {
  const safeKey = sanitizeRelativePath(segments.join("/"));
  if (!safeKey) return null;

  if (getActiveStorageDriver() === "supabase") {
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || DEFAULT_SUPABASE_BUCKET;
    const sb = getSupabaseStorageClient();
    const { data, error } = await sb.storage.from(bucket).download(safeKey);
    if (error || !data) return null;
    const arr = await data.arrayBuffer();
    return { data: Buffer.from(arr), filePath: safeKey };
  }

  const fullPath = path.join(LOCAL_STORAGE_ROOT, ...safeKey.split("/"));
  try {
    const data = await fs.readFile(fullPath);
    return { data, filePath: safeKey };
  } catch {
    return null;
  }
}
