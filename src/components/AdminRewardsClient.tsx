"use client";

import { useState } from "react";
import { Eye, EyeOff, Gift, PlusCircle, Trash2 } from "lucide-react";
import type { RewardItem, RewardType } from "@/types";

export function AdminRewardsClient({
  initialRewards,
}: {
  initialRewards: RewardItem[];
}) {
  const [rewards, setRewards] = useState<RewardItem[]>(initialRewards);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<RewardType>("in_game_item");
  const [pointsCost, setPointsCost] = useState("100");
  const [minLevel, setMinLevel] = useState("1");
  const [iconEmoji, setIconEmoji] = useState("🎁");
  const [stock, setStock] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/rewards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          title,
          description,
          type,
          pointsCost: Number(pointsCost),
          minLevel: Number(minLevel),
          iconEmoji,
          stock: stock.trim() ? Number(stock) : null,
        }),
      });
      const json = (await res.json()) as { reward?: RewardItem; error?: string };
      if (!res.ok) {
        setError(json.error ?? "Tạo quà thất bại.");
      } else if (json.reward) {
        setRewards((prev) => [...prev, json.reward!]);
        setCode("");
        setTitle("");
        setDescription("");
        setStock("");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(id: string) {
    const res = await fetch("/api/admin/rewards", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setRewards((prev) =>
        prev.map((r) => (r.id === id ? { ...r, isActive: !r.isActive } : r))
      );
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Xóa vật phẩm quà tặng này khỏi cửa hàng?")) return;
    const res = await fetch(`/api/admin/rewards?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setRewards((prev) => prev.filter((r) => r.id !== id));
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/[0.08] bg-obsidian-950 px-3 py-2 text-xs text-white placeholder-zinc-600 outline-none focus:border-limeplay-500/60";

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      {/* Create Reward Form */}
      <form
        onSubmit={handleCreate}
        className="h-fit space-y-3.5 rounded-2xl border border-white/[0.08] bg-obsidian-900 p-5"
      >
        <h2 className="flex items-center gap-2 text-sm font-bold text-white">
          <PlusCircle className="h-4 w-4 text-limeplay-400" />
          Tạo Quà tặng / Vật phẩm mới
        </h2>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="col-span-2">
            <label className="mb-1 block text-[11px] text-zinc-400">
              Mã SDK (code) *
            </label>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="skin_cyber_sword"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">Icon</label>
            <input
              value={iconEmoji}
              onChange={(e) => setIconEmoji(e.target.value)}
              className={`${inputClass} text-center`}
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-zinc-400">Tên quà *</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="VD: Kiếm Cyber Hoàng Kim"
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-zinc-400">Mô tả</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Công dụng trong game hoặc cách nhận quà..."
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-zinc-400">Loại quà</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as RewardType)}
            className={inputClass}
          >
            <option value="in_game_item">Vật phẩm đồng bộ vào Game Unity</option>
            <option value="avatar_badge">Danh hiệu hồ sơ</option>
            <option value="giftcode">Giftcode tự động sinh mã</option>
          </select>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">Giá (W-PTS)</label>
            <input
              type="number"
              min={0}
              required
              value={pointsCost}
              onChange={(e) => setPointsCost(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">Cấp tối thiểu</label>
            <input
              type="number"
              min={1}
              required
              value={minLevel}
              onChange={(e) => setMinLevel(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">Số lượng</label>
            <input
              type="number"
              min={0}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="∞"
              className={`${inputClass} font-mono`}
            />
          </div>
        </div>

        {error && (
          <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-full bg-limeplay-500 py-2.5 text-xs font-extrabold text-obsidian-950 transition hover:bg-limeplay-400 disabled:opacity-50"
        >
          {saving ? "Đang tạo..." : "Thêm vào Cửa hàng"}
        </button>
      </form>

      {/* Rewards list */}
      <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-obsidian-900 p-5 xl:col-span-2">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white">
          <Gift className="h-4 w-4 text-limeplay-400" />
          Danh sách Quà tặng ({rewards.length})
        </h2>

        <div className="space-y-2.5">
          {rewards.map((r) => (
            <div
              key={r.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                r.isActive
                  ? "border-white/[0.06] bg-obsidian-950"
                  : "border-white/[0.04] bg-obsidian-950/40 opacity-60"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.05] text-xl">
                  {r.iconEmoji}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{r.title}</span>
                    <span className="font-mono text-[11px] text-limeplay-400">
                      {r.pointsCost} W-PTS
                    </span>
                    <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                      LV.{r.minLevel}+
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-zinc-500">
                    code: {r.code} • {r.type}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleToggle(r.id)}
                  className="rounded-lg border border-white/[0.08] bg-obsidian-900 p-2 text-zinc-400 hover:border-amber-500/50 hover:text-amber-400"
                  title={r.isActive ? "Ẩn quà" : "Hiện quà"}
                >
                  {r.isActive ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  onClick={() => handleDelete(r.id)}
                  className="rounded-lg border border-white/[0.08] bg-obsidian-900 p-2 text-zinc-400 hover:border-rose-500/50 hover:text-rose-400"
                  title="Xóa quà"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
