"use client";

import { useState } from "react";
import JSZip from "jszip";
import { motion } from "framer-motion";
import { CheckCircle2, FileArchive, Loader2, UploadCloud } from "lucide-react";

interface Props {
  slug: string;
  version: string;
  onAutoSlug?: (suggestedSlug: string, suggestedTitle: string) => void;
  onUploaded: (result: { storageBasePath: string; entryFile: string }) => void;
}

const MAX_ZIP_BYTES = 100 * 1024 * 1024; // 100MB

function deriveSlugFromFilename(filename: string): { slug: string; title: string } {
  const base = filename.replace(/\.zip$/i, "").trim();
  const slug = base
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const title = base
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return { slug: slug || "webgl-game", title: title || "WebGL Game" };
}

async function uploadWithRetry(
  url: string,
  headers: Record<string, string>,
  blob: Blob,
  maxAttempts = 3
): Promise<void> {
  let lastError = "Unknown error";
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, {
        method: "PUT",
        headers,
        body: blob,
      });
      if (res.ok) return;
      const bodyText = await res.text().catch(() => "");
      lastError = `HTTP ${res.status}${bodyText ? `: ${bodyText.slice(0, 140)}` : ""}`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Network error";
    }
    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, attempt * 1000));
    }
  }
  throw new Error(lastError);
}

export function AdminZipUploader({ slug, version, onAutoSlug, onUploaded }: Props) {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [uploading, setUploading] = useState(false);
  const [doneInfo, setDoneInfo] = useState<{
    fileCount: number;
    compression: string;
    storageBasePath: string;
  } | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file) return;

    setError(null);
    setDoneInfo(null);
    setProgress(0);

    let cleanSlug = slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const cleanVersion = version.trim().replace(/[^a-zA-Z0-9._-]+/g, "") || "1.0.0";

    if (!cleanSlug) {
      const derived = deriveSlugFromFilename(file.name);
      cleanSlug = derived.slug;
      onAutoSlug?.(derived.slug, derived.title);
    }

    if (file.size > MAX_ZIP_BYTES) {
      setError("File .zip vượt quá giới hạn 100MB.");
      inputEl.value = "";
      return;
    }

    setUploading(true);
    setStatus("Đang đọc và giải nén file .zip trên trình duyệt...");

    try {
      const zip = await JSZip.loadAsync(file);
      const rawEntries: Array<{ path: string; entry: JSZip.JSZipObject }> = [];

      zip.forEach((relativePath, zipEntry) => {
        if (zipEntry.dir) return;
        if (relativePath.startsWith("__MACOSX/") || relativePath.endsWith(".DS_Store")) {
          return;
        }
        rawEntries.push({ path: relativePath.replace(/\\/g, "/"), entry: zipEntry });
      });

      if (rawEntries.length === 0) {
        throw new Error("File .zip rỗng, không có file nào bên trong.");
      }

      const firstSegments = new Set(rawEntries.map((r) => r.path.split("/")[0]));
      let stripPrefix = "";
      if (
        firstSegments.size === 1 &&
        rawEntries.every((r) => r.path.includes("/"))
      ) {
        stripPrefix = `${Array.from(firstSegments)[0]}/`;
      }

      const files = rawEntries.map((r) => ({
        relativePath: stripPrefix ? r.path.slice(stripPrefix.length) : r.path,
        entry: r.entry,
      }));

      const hasIndex = files.some(
        (f) => f.relativePath.toLowerCase() === "index.html"
      );
      if (!hasIndex) {
        throw new Error(
          "Không tìm thấy index.html ở thư mục gốc của bản build WebGL."
        );
      }

      const hasBr = files.some((f) => f.relativePath.toLowerCase().endsWith(".br"));
      const hasGz = files.some((f) => f.relativePath.toLowerCase().endsWith(".gz"));
      const compression = hasBr
        ? "Brotli (.br)"
        : hasGz
        ? "Gzip (.gz)"
        : "Không nén (Uncompressed)";

      const storageBasePath = `games/${cleanSlug}/${cleanVersion}`;
      setStatus(`Đã giải nén ${files.length} file (${compression}). Đang tải lên...`);

      let completed = 0;
      // Keep concurrency modest (2) so large audio/data files upload reliably
      const concurrency = 2;
      let cursor = 0;

      async function worker() {
        while (cursor < files.length) {
          const item = files[cursor++];
          const presignRes = await fetch("/api/admin/presign", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              storageBasePath,
              relativePath: item.relativePath,
            }),
          });
          if (!presignRes.ok) {
            const errJson = (await presignRes.json().catch(() => ({}))) as {
              error?: string;
            };
            throw new Error(
              errJson.error ?? `Lỗi presign (${presignRes.status}) cho ${item.relativePath}`
            );
          }
          const target = (await presignRes.json()) as {
            mode: "r2" | "supabase" | "local";
            uploadUrl: string;
            headers: Record<string, string>;
          };

          const blob = await item.entry.async("blob");
          const putHeaders: Record<string, string> =
            target.mode === "local"
              ? { "Content-Type": "application/octet-stream" }
              : target.headers;

          setStatus(
            `Đang tải (${completed}/${files.length}): ${item.relativePath} (${(
              blob.size /
              (1024 * 1024)
            ).toFixed(1)} MB)`
          );

          try {
            await uploadWithRetry(target.uploadUrl, putHeaders, blob, 3);
          } catch (uploadErr) {
            const detail =
              uploadErr instanceof Error ? uploadErr.message : "Unknown";
            throw new Error(`Upload thất bại (${item.relativePath}): ${detail}`);
          }

          completed += 1;
          setProgress(Math.round((completed / files.length) * 100));
          setStatus(`Đã tải (${completed}/${files.length}): ${item.relativePath}`);
        }
      }

      await Promise.all(Array.from({ length: concurrency }, () => worker()));

      setDoneInfo({
        fileCount: files.length,
        compression,
        storageBasePath,
      });
      setStatus("Tải bản build WebGL hoàn tất!");
      onUploaded({ storageBasePath, entryFile: "index.html" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi xử lý file .zip.");
    } finally {
      setUploading(false);
      inputEl.value = "";
    }
  }

  return (
    <div className="rounded-2xl border border-dashed border-white/15 bg-obsidian-950 p-5 space-y-3">
      <div className="flex items-start gap-3">
        <div className="rounded-xl border border-limeplay-500/20 bg-limeplay-500/10 p-2.5 text-limeplay-400">
          <FileArchive className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-bold text-white">
            Tải lên gói Game WebGL (.zip, tối đa 100MB)
          </h3>
          <p className="mt-0.5 text-xs text-zinc-400">
            Tự giải nén trên trình duyệt, tự thử lại khi mạng chập chờn và gắn đúng header{" "}
            <code className="font-mono text-zinc-300">.br</code> /{" "}
            <code className="font-mono text-zinc-300">.gz</code> /{" "}
            <code className="font-mono text-zinc-300">application/wasm</code>.
          </p>
        </div>
      </div>

      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-white/[0.08] bg-obsidian-900 px-4 py-7 text-center transition hover:border-limeplay-500/50">
        {uploading ? (
          <Loader2 className="h-7 w-7 animate-spin text-limeplay-400" />
        ) : (
          <UploadCloud className="h-7 w-7 text-zinc-400" />
        )}
        <span className="mt-2 text-xs font-semibold text-zinc-200">
          {uploading ? "Đang giải nén & tải lên..." : "Chọn file .zip bản build WebGL"}
        </span>
        <input
          type="file"
          accept=".zip,application/zip"
          disabled={uploading}
          onChange={handleFileChange}
          className="hidden"
        />
      </label>

      {uploading && (
        <div className="space-y-1.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <motion.div
              className="h-full bg-limeplay-500"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ ease: "easeOut", duration: 0.2 }}
            />
          </div>
          <p className="truncate font-mono text-[11px] text-zinc-400">{status}</p>
        </div>
      )}

      {doneInfo && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">
              Đã tải lên thành công {doneInfo.fileCount} file ({doneInfo.compression})
            </p>
            <p className="font-mono text-[11px] text-emerald-400/80">
              {doneInfo.storageBasePath}
            </p>
          </div>
        </motion.div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
          {error}
        </div>
      )}
    </div>
  );
}
