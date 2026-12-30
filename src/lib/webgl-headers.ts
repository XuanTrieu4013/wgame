export interface WebGLFileHeaders {
  contentType: string;
  contentEncoding?: "br" | "gzip";
  cacheControl: string;
}

const MIME_MAP: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".wasm": "application/wasm",
  ".data": "application/octet-stream",
  ".unityweb": "application/octet-stream",
  ".symbols": "application/octet-stream",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

/**
 * Resolves exact Content-Type & Content-Encoding for Unity WebGL build artifacts
 * (including Brotli .br and Gzip .gz compressed .wasm / .data / .framework.js files).
 */
export function getWebGLHeaders(filename: string): WebGLFileHeaders {
  const lower = filename.toLowerCase();
  let contentEncoding: "br" | "gzip" | undefined;
  let effectiveName = lower;

  if (lower.endsWith(".br")) {
    contentEncoding = "br";
    effectiveName = lower.slice(0, -3);
  } else if (lower.endsWith(".gz")) {
    contentEncoding = "gzip";
    effectiveName = lower.slice(0, -3);
  }

  const lastDot = effectiveName.lastIndexOf(".");
  const ext = lastDot >= 0 ? effectiveName.slice(lastDot) : "";
  const contentType = MIME_MAP[ext] ?? "application/octet-stream";

  // Versioned build assets can be cached aggressively; HTML entry stays revalidated.
  // Include no-transform on pre-compressed .br/.gz files so proxies/CDNs never double-encode.
  const cacheControl =
    ext === ".html" || ext === ".htm"
      ? "public, max-age=60, must-revalidate"
      : contentEncoding
        ? "public, max-age=31536000, immutable, no-transform"
        : "public, max-age=31536000, immutable";

  return { contentType, contentEncoding, cacheControl };
}

/**
 * Sanitizes relative paths inside uploaded ZIP archives to prevent path traversal.
 */
export function sanitizeRelativePath(rawPath: string): string | null {
  const normalized = rawPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const segments = normalized.split("/").filter(Boolean);
  if (segments.length === 0) return null;
  for (const seg of segments) {
    if (seg === "." || seg === ".." || seg.includes("\0")) {
      return null;
    }
  }
  return segments.join("/");
}
