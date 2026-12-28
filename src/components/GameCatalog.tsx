"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, SlidersHorizontal } from "lucide-react";
import { GAME_CATEGORIES, type Game } from "@/types";
import { GameCard } from "./GameCard";

export function GameCatalog({ initialGames }: { initialGames: Game[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<"newest" | "popular" | "rating">("newest");

  const filtered = useMemo(() => {
    let list = [...initialGames];
    if (category !== "All") {
      list = list.filter((g) => g.category.toLowerCase() === category.toLowerCase());
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.shortDescription.toLowerCase().includes(q) ||
          g.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    if (sort === "popular") {
      list.sort((a, b) => b.playCount - a.playCount);
    } else if (sort === "rating") {
      list.sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount);
    } else {
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return list;
  }, [initialGames, search, category, sort]);

  const allCategories = ["All", ...GAME_CATEGORIES];

  return (
    <section className="space-y-5">
      {/* Header + Compact Search & Sort Bar (Discord Quests pattern) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">
            Kho Game Unity WebGL
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Bấm Chơi để vào thẳng game trên trình duyệt — {filtered.length} tựa game sẵn sàng
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên game, tag..."
              className="w-full rounded-xl border border-white/[0.08] bg-obsidian-900 py-2 pl-9 pr-3 text-xs text-white placeholder-zinc-500 outline-none transition focus:border-limeplay-500/60"
            />
          </div>

          <div className="relative flex items-center">
            <SlidersHorizontal className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-zinc-500" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "newest" | "popular" | "rating")}
              className="rounded-xl border border-white/[0.08] bg-obsidian-900 py-2 pl-8 pr-3 text-xs font-medium text-zinc-200 outline-none transition focus:border-limeplay-500/60"
            >
              <option value="newest">Mới nhất</option>
              <option value="popular">Chơi nhiều nhất</option>
              <option value="rating">Đánh giá cao</option>
            </select>
          </div>
        </div>
      </div>

      {/* Animated Category Chips */}
      <div className="flex flex-wrap gap-1.5">
        {allCategories.map((cat) => {
          const isActive = category === cat;
          return (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                isActive ? "text-obsidian-950" : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="activeCategoryPill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-limeplay-500"
                />
              )}
              <span className="relative z-10">{cat === "All" ? "Tất cả" : cat}</span>
            </button>
          );
        })}
      </div>

      {/* Animated Grid */}
      {filtered.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-2xl border border-dashed border-white/10 bg-obsidian-900/50 py-16 text-center text-sm text-zinc-500"
        >
          Không tìm thấy game nào phù hợp với bộ lọc hiện tại.
        </motion.div>
      ) : (
        <motion.div
          layout
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {filtered.map((game, idx) => (
              <GameCard key={game.id} game={game} index={idx} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </section>
  );
}
