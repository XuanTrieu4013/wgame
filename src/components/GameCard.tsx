"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Play, Star } from "lucide-react";
import type { Game } from "@/types";

export function GameCard({ game, index = 0 }: { game: Game; index?: number }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        duration: 0.32,
        delay: Math.min(index * 0.04, 0.24),
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -5 }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-obsidian-850 transition-colors hover:border-limeplay-500/40 hover:shadow-[0_14px_40px_-14px_rgba(198,255,0,0.16)]"
    >
      <Link href={`/games/${game.slug}`} className="flex flex-1 flex-col">
        {/* Edge-to-edge Artwork */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-obsidian-950">
          <img
            src={game.thumbnailUrl || "/demo-thumb.svg"}
            alt={game.title}
            className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian-850 via-transparent to-transparent opacity-80" />

          {/* Top Pills */}
          <div className="absolute left-3 right-3 top-3 flex items-center justify-between">
            <span className="rounded-full border border-white/10 bg-obsidian-950/75 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 backdrop-blur-md">
              {game.category}
            </span>
            <span className="flex items-center gap-1 rounded-full border border-white/10 bg-obsidian-950/75 px-2.5 py-1 text-[11px] font-semibold text-amber-400 backdrop-blur-md">
              <Star className="h-3 w-3 fill-amber-400" />
              {game.avgRating > 0 ? game.avgRating.toFixed(1) : "Mới"}
            </span>
          </div>
        </div>

        {/* Bottom Higgsfield-style info + Play CTA */}
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-bold text-white transition-colors group-hover:text-limeplay-400">
              {game.title}
            </h3>
            <p className="mt-0.5 truncate text-xs text-zinc-400">
              v{game.version} • {game.playCount.toLocaleString("vi-VN")} lượt chơi
            </p>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-limeplay-500 px-3.5 py-1.5 text-xs font-extrabold text-obsidian-950 transition group-hover:bg-limeplay-400 group-hover:shadow-[0_0_16px_rgba(198,255,0,0.35)]">
            <Play className="h-3 w-3 fill-current" />
            Chơi
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
