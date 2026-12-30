"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  GAME_CATEGORIES,
  type AspectRatio,
  type Game,
  type GameStatus,
} from "@/types";
import { AdminZipUploader } from "./AdminZipUploader";

interface Props {
  initialGame?: Game;
}

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function AdminGameForm({ initialGame }: Props) {
  const router = useRouter();
  const isEdit = Boolean(initialGame);

  const [title, setTitle] = useState(initialGame?.title ?? "");
  const [slug, setSlug] = useState(initialGame?.slug ?? "");
  const [shortDescription, setShortDescription] = useState(
    initialGame?.shortDescription ?? ""
  );
  const [description, setDescription] = useState(initialGame?.description ?? "");
  const [controlsGuide, setControlsGuide] = useState(
    initialGame?.controlsGuide ?? ""
  );
  const [category, setCategory] = useState(initialGame?.category ?? "Action");
  const [tagsText, setTagsText] = useState((initialGame?.tags ?? []).join(", "));
  const [thumbnailUrl, setThumbnailUrl] = useState(
    initialGame?.thumbnailUrl ?? "/demo-thumb.svg"
  );
  const [version, setVersion] = useState(initialGame?.version ?? "1.0.0");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(
    initialGame?.aspectRatio ?? "16:9"
  );
  const [status, setStatus] = useState<GameStatus>(
    initialGame?.status ?? "published"
  );
  const [maxScoreLimit, setMaxScoreLimit] = useState(
    initialGame?.maxScoreLimit ? String(initialGame.maxScoreLimit) : ""
  );
  const [storageBasePath, setStorageBasePath] = useState(
    initialGame?.storageBasePath ?? ""
  );
  const [entryFile, setEntryFile] = useState(
    initialGame?.entryFile ?? "index.html"
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleTitleChange(val: string) {
    setTitle(val);
    if (!isEdit) {
      setSlug(slugify(val));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!storageBasePath.trim()) {
      setError("Bạn cần tải lên file .zip bản build Unity WebGL trước khi lưu.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        slug,
        shortDescription,
        description,
        controlsGuide,
        category,
        tags: tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        thumbnailUrl,
        version,
        aspectRatio,
        status,
        maxScoreLimit: maxScoreLimit.trim() ? Number(maxScoreLimit) : null,
        storageBasePath,
        entryFile,
      };

      const url = isEdit
        ? `/api/admin/games/${initialGame!.id}`
        : "/api/admin/games";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };

      if (!res.ok) {
        setError(json.error ?? "Lưu game thất bại.");
        setSaving(false);
        return;
      }

      router.push("/admin/games");
      router.refresh();
    } catch {
      setError("Lỗi kết nối máy chủ.");
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/[0.08] bg-obsidian-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition focus:border-limeplay-500/60";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-obsidian-900 p-6 xl:col-span-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Tên Game *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="VD: Chiến Binh Không Gian"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Đường dẫn (Slug) *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="chien-binh-khong-gian"
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Mô tả ngắn
            </label>
            <input
              type="text"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Hiển thị trên thẻ game ở trang chủ..."
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Mô tả chi tiết
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Giới thiệu cốt truyện, tính năng nổi bật..."
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Hướng dẫn điều khiển
            </label>
            <textarea
              rows={2}
              value={controlsGuide}
              onChange={(e) => setControlsGuide(e.target.value)}
              placeholder="VD: WASD để di chuyển, Chuột trái để bắn, Space để nhảy..."
              className={inputClass}
            />
          </div>

          <AdminZipUploader
            slug={slug}
            version={version}
            onAutoSlug={(suggestedSlug, suggestedTitle) => {
              if (!slug.trim()) setSlug(suggestedSlug);
              if (!title.trim()) setTitle(suggestedTitle);
            }}
            onUploaded={({ storageBasePath: base, entryFile: entry }) => {
              setStorageBasePath(base);
              setEntryFile(entry);
            }}
          />

          {storageBasePath && (
            <p className="text-xs text-zinc-400">
              Bản build hiện tại:{" "}
              <code className="font-mono text-limeplay-400">
                {storageBasePath}/{entryFile}
              </code>
            </p>
          )}
        </div>

        <div className="h-fit space-y-4 rounded-2xl border border-white/[0.08] bg-obsidian-900 p-6">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Thể loại
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
            >
              {GAME_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Tags (cách nhau bằng dấu phẩy)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="unity, 3d, shooter"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Phiên bản
              </label>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="1.0.0"
                className={`${inputClass} font-mono`}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Tỉ lệ khung hình
              </label>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                className={inputClass}
              >
                <option value="16:9">16:9 (Ngang)</option>
                <option value="9:16">9:16 (Dọc)</option>
                <option value="4:3">4:3</option>
                <option value="1:1">1:1 (Vuông)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Ảnh bìa (URL)
            </label>
            <input
              type="text"
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              placeholder="/demo-thumb.svg hoặc https://..."
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Giới hạn điểm tối đa (chống gian lận BXH)
            </label>
            <input
              type="number"
              min={0}
              value={maxScoreLimit}
              onChange={(e) => setMaxScoreLimit(e.target.value)}
              placeholder="Để trống nếu không giới hạn"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Trạng thái hiển thị
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as GameStatus)}
              className={inputClass}
            >
              <option value="published">Công khai (Published)</option>
              <option value="draft">Bản nháp (Draft)</option>
              <option value="hidden">Đang ẩn (Hidden)</option>
            </select>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-limeplay-500 py-3 text-sm font-extrabold text-obsidian-950 transition hover:bg-limeplay-400 disabled:opacity-50"
          >
            {saving
              ? "Đang lưu..."
              : isEdit
              ? "Lưu thay đổi"
              : "Xuất bản Game"}
          </button>
        </div>
      </div>
    </form>
  );
}
