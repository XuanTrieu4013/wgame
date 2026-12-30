"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, Heart, Play, Trophy } from "lucide-react";
import type { Game } from "@/types";

type RankingMetric = "plays" | "favorites" | "playtime";

function formatPlayTimeShort(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0 phút";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes} phút`;
  return `${totalSeconds} giây`;
}

const RANKING_TABS: Array<{
  key: RankingMetric;
  label: string;
  icon: typeof Play;
  accent: string;
}> = [
  { key: "plays", label: "Lượt chơi", icon: Play, accent: "text-limeplay-400" },
  { key: "favorites", label: "Lượt yêu thích", icon: Heart, accent: "text-rose-400" },
  { key: "playtime", label: "Giờ chơi", icon: Clock, accent: "text-cyan-300" },
];

export function GameRankings({ games }: { games: Game[] }) {
  const [metric, setMetric] = useState<RankingMetric>("plays");

  const ranked = useMemo(() => {
    const list = [...games];
    if (metric === "favorites") {
      list.sort(
        (a, b) =>
          (b.favoriteCount ?? 0) - (a.favoriteCount ?? 0) ||
          b.playCount - a.playCount
      );
    } else if (metric === "playtime") {
      list.sort(
        (a, b) =>
          (b.totalPlayTimeSeconds ?? 0) - (a.totalPlayTimeSeconds ?? 0) ||
          b.playCount - a.playCount
      );
    } else {
      list.sort((a, b) => b.playCount - a.playCount);
    }
    return list.slice(0, 5);
  }, [games, metric]);

  if (games.length === 0) return null;

  return (
    <section className="rounded-[24px] border border-white/[0.08] bg-obsidian-900/90 p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-400/10 text-amber-400">
            <Trophy className="h-4.5 w-4.5" />
          </span>
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-white">
              Bảng Xếp Hạng Game
            </h2>
            <p className="text-xs text-zinc-400">
              Top game nổi bật theo lượt chơi, lượt yêu thích và tổng giờ chơi
            </p>
          </div>
        </div>

        {/* 3 Ranking Metric Tabs */}
        <div className="flex flex-wrap gap-1.5 rounded-full border border-white/[0.08] bg-obsidian-950 p-1">
          {RANKING_TABS.map((t) => {
            const active = metric === t.key;
            const Icon = t.icon;
            return (
              <motion.button
                key={t.key}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setMetric(t.key)}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  active ? "text-obsidian-950" : "text-zinc-300 hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="gameRankingTab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-limeplay-500"
                  />
                )}
                <Icon
                  className={`relative z-10 h-3.5 w-3.5 ${
                    active ? "text-obsidian-950" : t.accent
                  }`}
                />
                <span className="relative z-10">{t.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Ranked List */}
      <AnimatePresence mode="wait">
        <motion.div
          key={metric}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="mt-5 space-y-2.5"
        >
          {ranked.map((game, idx) => {
            const rank = idx + 1;
            const rankStyle =
              rank === 1
                ? "border-amber-400/40 bg-amber-400/15 text-amber-300"
                : rank === 2
                  ? "border-zinc-300/30 bg-zinc-300/10 text-zinc-200"
                  : rank === 3
                    ? "border-orange-400/35 bg-orange-400/15 text-orange-300"
                    : "border-white/10 bg-white/[0.04] text-zinc-400";

            const primaryMetric =
              metric === "favorites"
                ? `${(game.favoriteCount ?? 0).toLocaleString("vi-VN")} yêu thích`
                : metric === "playtime"
                  ? formatPlayTimeShort(game.totalPlayTimeSeconds ?? 0)
                  : `${game.playCount.toLocaleString("vi-VN")} lượt chơi`;

            const primaryColor =
              metric === "favorites"
                ? "text-rose-400"
                : metric === "playtime"
                  ? "text-cyan-300"
                  : "text-limeplay-400";

            return (
              <motion.div
                key={game.id}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.03 }}
                whileHover={{ x: 3 }}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-obsidian-950/75 p-3 transition-colors hover:border-limeplay-500/40 hover:bg-obsidian-950"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-extrabold ${rankStyle}`}
                  >
                    #{rank}
                  </span>

                  <Link
                    href={`/games/${game.slug}`}
                    className="h-11 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-obsidian-900"
                  >
                    <img
                      src={game.thumbnailUrl || "/demo-thumb.svg"}
                      alt={game.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/games/${game.slug}`}
                        className="truncate text-sm font-bold text-white transition-colors group-hover:text-limeplay-400"
                      >
                        {game.title}
                      </Link>
                      <span className="hidden rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold text-zinc-300 sm:inline">
                        {game.category}
                      </span>
                    </div>

                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] text-zinc-400">
                      <span className="inline-flex items-center gap-1">
                        <Play className="h-3 w-3 text-limeplay-400" />
                        {game.playCount.toLocaleString("vi-VN")}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3 w-3 text-rose-400" />
                        {(game.favoriteCount ?? 0).toLocaleString("vi-VN")}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-cyan-300" />
                        {formatPlayTimeShort(game.totalPlayTimeSeconds ?? 0)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span
                    className={`hidden font-mono text-xs font-extrabold sm:inline ${primaryColor}`}
                  >
                    {primaryMetric}
                  </span>
                  <Link
                    href={`/games/${game.slug}`}
                    className="btn-sheen inline-flex items-center gap-1 rounded-full bg-limeplay-500 px-3.5 py-1.5 text-xs font-extrabold text-obsidian-950 transition hover:bg-limeplay-400"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Chơi
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
