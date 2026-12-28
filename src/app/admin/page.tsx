import Link from "next/link";
import { Gamepad2, MessageSquare, Play, PlusCircle, Trophy, Users } from "lucide-react";
import { getAdminStats, listGames } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [stats, recentGames] = await Promise.all([
    getAdminStats(),
    listGames({ includeAllStatuses: true, sort: "newest" }),
  ]);

  const cards = [
    { label: "Tổng số Game", sub: `${stats.publishedGames} đang công khai`, value: stats.totalGames, icon: Gamepad2 },
    { label: "Tổng lượt chơi", sub: "Tất cả người chơi", value: stats.totalPlays, icon: Play },
    { label: "Tài khoản", sub: "Đã đăng ký", value: stats.totalUsers, icon: Users },
    { label: "Bình luận & BXH", sub: `${stats.totalScores} lượt ghi điểm`, value: stats.totalReviews, icon: Trophy },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Tổng quan Studio
          </h1>
          <p className="text-xs text-zinc-400">
            Theo dõi hoạt động cổng game và xuất bản bản build Unity WebGL mới
          </p>
        </div>
        <Link
          href="/admin/games/new"
          className="inline-flex items-center gap-2 rounded-full bg-limeplay-500 px-4 py-2.5 text-xs font-extrabold text-obsidian-950 transition hover:bg-limeplay-400"
        >
          <PlusCircle className="h-4 w-4" /> Đăng Game Unity mới
        </Link>
      </div>

      {/* Midday-style 4 monochrome KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-2xl border border-white/[0.08] bg-obsidian-900 p-5 transition hover:border-white/15"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400">{c.label}</span>
              <c.icon className="h-4 w-4 text-zinc-500" />
            </div>
            <div className="mt-3 font-mono text-3xl font-bold text-white">
              {c.value.toLocaleString("vi-VN")}
            </div>
            <p className="mt-1 text-[11px] text-zinc-500">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Recent games */}
      <div className="rounded-2xl border border-white/[0.08] bg-obsidian-900 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Game cập nhật gần đây</h2>
          <Link
            href="/admin/games"
            className="text-xs font-medium text-limeplay-400 hover:underline"
          >
            Xem tất cả →
          </Link>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {recentGames.slice(0, 6).map((g) => (
            <div
              key={g.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
            >
              <div>
                <Link
                  href={`/games/${g.slug}`}
                  className="font-semibold text-white hover:text-limeplay-400"
                >
                  {g.title}
                </Link>
                <p className="font-mono text-[11px] text-zinc-500">
                  /{g.slug} • v{g.version} • {g.playCount} lượt chơi
                </p>
              </div>
              <div className="flex items-center gap-2.5">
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
                <Link
                  href={`/admin/games/${g.id}/edit`}
                  className="rounded-lg border border-white/10 bg-obsidian-950 px-3 py-1 text-xs font-medium text-zinc-200 transition hover:border-limeplay-500/50"
                >
                  Chỉnh sửa
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
