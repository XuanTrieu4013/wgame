"use client";

import { useState } from "react";
import { Eye, EyeOff, MessageSquare, Trash2, Trophy } from "lucide-react";
import type { LeaderboardEntry, Review } from "@/types";

interface Props {
  initialReviews: Array<Review & { gameTitle: string }>;
  initialScores: Array<LeaderboardEntry & { gameTitle: string }>;
}

export function AdminModerationClient({ initialReviews, initialScores }: Props) {
  const [reviews, setReviews] = useState(initialReviews);
  const [scores, setScores] = useState(initialScores);

  async function toggleReview(id: string) {
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_review", id }),
    });
    if (res.ok) {
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, isHidden: !r.isHidden } : r))
      );
    }
  }

  async function deleteScore(id: string) {
    if (!confirm("Xóa điểm số này khỏi bảng xếp hạng?")) return;
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_score", id }),
    });
    if (res.ok) {
      setScores((prev) => prev.filter((s) => s.id !== id));
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-obsidian-900 p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white">
          <MessageSquare className="h-4 w-4 text-limeplay-400" />
          Kiểm duyệt Bình luận ({reviews.length})
        </h2>

        <div className="space-y-2.5">
          {reviews.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">Chưa có bình luận nào.</p>
          ) : (
            reviews.map((r) => (
              <div
                key={r.id}
                className={`rounded-xl border p-3.5 text-sm ${
                  r.isHidden
                    ? "border-rose-500/30 bg-rose-500/5 opacity-60"
                    : "border-white/[0.06] bg-obsidian-950"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-white">{r.username}</span>
                    <span className="mx-1.5 text-zinc-600">•</span>
                    <span className="text-xs text-limeplay-400">{r.gameTitle}</span>
                  </div>
                  <button
                    onClick={() => toggleReview(r.id)}
                    className="flex items-center gap-1 rounded-lg border border-white/10 bg-obsidian-900 px-2.5 py-1 text-xs text-zinc-300 transition hover:border-amber-500/50"
                  >
                    {r.isHidden ? (
                      <>
                        <Eye className="h-3.5 w-3.5" /> Hiện lại
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Ẩn
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1.5 text-zinc-300">{r.comment || "(Chỉ chấm sao)"}</p>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-obsidian-900 p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white">
          <Trophy className="h-4 w-4 text-limeplay-400" />
          Điểm số Bảng xếp hạng gần đây ({scores.length})
        </h2>

        <div className="space-y-2">
          {scores.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">Chưa có điểm số nào.</p>
          ) : (
            scores.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-obsidian-950 px-3.5 py-2.5 text-sm"
              >
                <div>
                  <span className="font-semibold text-white">{s.username}</span>
                  <span className="mx-1.5 text-zinc-600">•</span>
                  <span className="text-xs text-limeplay-400">{s.gameTitle}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-limeplay-400">
                    {s.score.toLocaleString("vi-VN")}
                  </span>
                  <button
                    onClick={() => deleteScore(s.id)}
                    className="rounded-lg border border-white/[0.08] bg-obsidian-900 p-1.5 text-zinc-400 transition hover:border-rose-500/50 hover:text-rose-400"
                    title="Xóa điểm bất thường"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
