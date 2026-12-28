"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Eye, EyeOff, Pencil, Search, Trash2 } from "lucide-react";
import type { Game } from "@/types";

export function AdminGamesTable({ initialGames }: { initialGames: Game[] }) {
  const [games, setGames] = useState<Game[]>(initialGames);
  const [query, setQuery] = useState("");

  const visibleGames = query.trim()
    ? games.filter(
        (g) =>
          g.title.toLowerCase().includes(query.toLowerCase()) ||
          g.slug.toLowerCase().includes(query.toLowerCase())
      )
    : games;

  async function handleToggleStatus(game: Game) {
    const nextStatus = game.status === "published" ? "hidden" : "published";
    const res = await fetch(`/api/admin/games/${game.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setGames((prev) =>
        prev.map((g) => (g.id === game.id ? { ...g, status: nextStatus } : g))
      );
    }
  }

  async function handleDelete(game: Game) {
    if (!confirm(`Bạn có chắc muốn xóa game "${game.title}" không?`)) return;
    const res = await fetch(`/api/admin/games/${game.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setGames((prev) => prev.filter((g) => g.id !== game.id));
    }
  }

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm game theo tên hoặc slug..."
          className="w-full rounded-xl border border-white/[0.08] bg-obsidian-900 py-2 pl-9 pr-3 text-xs text-white placeholder-zinc-500 outline-none focus:border-limeplay-500/60"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-obsidian-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.06] bg-obsidian-950/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-4 py-3.5">Game</th>
                <th className="px-4 py-3.5">Thể loại</th>
                <th className="px-4 py-3.5">Phiên bản</th>
                <th className="px-4 py-3.5">Lượt chơi</th>
                <th className="px-4 py-3.5">Trạng thái</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {visibleGames.map((g) => (
                <tr key={g.id} className="transition hover:bg-white/[0.02]">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-white">{g.title}</div>
                    <div className="font-mono text-[11px] text-zinc-500">/{g.slug}</div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-zinc-300">{g.category}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-zinc-300">
                    v{g.version}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-zinc-300">
                    {g.playCount.toLocaleString("vi-VN")}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        g.status === "published"
                          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400"
                          : g.status === "draft"
                          ? "border-amber-500/25 bg-amber-500/10 text-amber-400"
                          : "border-white/10 bg-white/[0.05] text-zinc-400"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          g.status === "published"
                            ? "bg-emerald-400"
                            : g.status === "draft"
                            ? "bg-amber-400"
                            : "bg-zinc-500"
                        }`}
                      />
                      {g.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        href={`/games/${g.slug}`}
                        target="_blank"
                        className="rounded-lg border border-white/[0.08] bg-obsidian-950 p-2 text-zinc-400 transition hover:border-limeplay-500/50 hover:text-limeplay-400"
                        title="Mở trang chơi game"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        onClick={() => handleToggleStatus(g)}
                        className="rounded-lg border border-white/[0.08] bg-obsidian-950 p-2 text-zinc-400 transition hover:border-amber-500/50 hover:text-amber-400"
                        title={g.status === "published" ? "Ẩn game" : "Công khai game"}
                      >
                        {g.status === "published" ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <Link
                        href={`/admin/games/${g.id}/edit`}
                        className="rounded-lg border border-white/[0.08] bg-obsidian-950 p-2 text-zinc-400 transition hover:border-white/25 hover:text-white"
                        title="Chỉnh sửa"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        onClick={() => handleDelete(g)}
                        className="rounded-lg border border-white/[0.08] bg-obsidian-950 p-2 text-zinc-400 transition hover:border-rose-500/50 hover:text-rose-400"
                        title="Xóa game"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {visibleGames.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-xs text-zinc-500">
                    Không có game nào phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
