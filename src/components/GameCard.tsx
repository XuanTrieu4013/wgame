"use client";

import Link from "next/link";
import { motion, useMotionTemplate, useMotionValue } from "framer-motion";
import { Clock, Heart, Play, Star } from "lucide-react";
import type { Game } from "@/types";

function formatCompactDuration(totalSeconds?: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0m";
  if (totalSeconds < 3600) {
    return `${Math.max(1, Math.round(totalSeconds / 60))}m`;
  }
  return `${(totalSeconds / 3600).toFixed(1)}h`;
}

export function GameCard({ game, index = 0 }: { game: Game; index?: number }) {
  const mouseX = useMotionValue(-200);
  const mouseY = useMotionValue(-200);
  const glow = useMotionTemplate`radial-gradient(280px circle at ${mouseX}px ${mouseY}px, rgba(198, 255, 0, 0.16), transparent 72%)`;

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  }

  function handleMouseLeave() {
    mouseX.set(-200);
    mouseY.set(-200);
  }

  return (
    <motion.div
      layout
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        duration: 0.28,
        delay: Math.min(index * 0.04, 0.2),
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -6 }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-obsidian-850 transition-colors hover:border-limeplay-500/45 hover:shadow-[0_18px_44px_-16px_rgba(198,255,0,0.22)] will-change-transform"
    >
      {/* Pointer-following neon spotlight */}
      <motion.div
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: glow }}
      />

      <Link href={`/games/${game.slug}`} className="relative z-20 flex flex-1 flex-col">
        {/* Edge-to-edge Artwork */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-obsidian-950">
          <img
            src={game.thumbnailUrl || "/demo-thumb.svg"}
            alt={game.title}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian-850 via-transparent to-transparent opacity-80" />

          {/* Top Pills */}
          <div className="absolute left-3 right-3 top-3 flex items-center justify-between">
            <span className="rounded-full border border-white/10 bg-obsidian-950/75 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 backdrop-blur-md transition-colors group-hover:border-white/25">
              {game.category}
            </span>
            <span className="flex items-center gap-1 rounded-full border border-white/10 bg-obsidian-950/75 px-2.5 py-1 text-[11px] font-semibold text-amber-400 backdrop-blur-md">
              <Star className="h-3 w-3 fill-amber-400 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12" />
              {game.avgRating > 0 ? game.avgRating.toFixed(1) : "Mới"}
            </span>
          </div>
        </div>

        {/* Bottom info + Play CTA */}
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-bold text-white transition-colors group-hover:text-limeplay-400">
              {game.title}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-zinc-400">
              <span>{game.playCount.toLocaleString("vi-VN")} lượt chơi</span>
              <span className="inline-flex items-center gap-0.5 text-rose-300/90">
                <Heart className="h-3 w-3" />
                {(game.favoriteCount ?? 0).toLocaleString("vi-VN")}
              </span>
              <span className="inline-flex items-center gap-0.5 text-cyan-300/90">
                <Clock className="h-3 w-3" />
                {formatCompactDuration(game.totalPlayTimeSeconds)}
              </span>
            </div>
          </div>

          <span className="btn-sheen inline-flex shrink-0 items-center gap-1 rounded-full bg-limeplay-500 px-3.5 py-1.5 text-xs font-extrabold text-obsidian-950 transition group-hover:bg-limeplay-400 group-hover:shadow-[0_0_18px_rgba(198,255,0,0.4)]">
            <Play className="h-3 w-3 fill-current transition-transform duration-200 group-hover:translate-x-0.5" />
            Chơi
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
