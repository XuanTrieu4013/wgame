"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, SlidersHorizontal } from "lucide-react";
import { GAME_CATEGORIES, type Game } from "@/types";
import { GameCard } from "./GameCard";

export function GameCatalog({ initialGames }: { initialGames: Game[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<
    "newest" | "popular" | "favorites" | "playtime" | "rating"
  >("newest");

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
    } else if (sort === "favorites") {
      list.sort(
        (a, b) =>
          (b.favoriteCount ?? 0) - (a.favoriteCount ?? 0) ||
          b.playCount - a.playCount
      );
    } else if (sort === "playtime") {
      list.sort(
        (a, b) =>
          (b.totalPlayTimeSeconds ?? 0) - (a.totalPlayTimeSeconds ?? 0) ||
          b.playCount - a.playCount
      );
    } else if (sort === "rating") {
      list.sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount);
    } else {
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return list;
  }, [initialGames, search, category, sort]);

  const allCategories = ["All", ...GAME_CATEGORIES];

  const gridColsClass =
    filtered.length === 1
      ? "grid-cols-1 max-w-md"
      : filtered.length === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <section id="catalog" className="scroll-mt-20 space-y-5">
      {/* Header + Compact Search & Sort Bar (Discord Quests pattern) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">
            Kho Game Unity WebGL
          </h2>
          <p className="mt-0.5 text-xs text-zinc-300">
            Bấm Chơi để vào thẳng game trên trình duyệt — {filtered.length} tựa game sẵn sàng
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên game, tag..."
              className="w-full rounded-xl border border-white/10 bg-obsidian-900 py-2 pl-9 pr-3 text-xs text-white placeholder-zinc-400 outline-none transition focus:border-limeplay-500/60"
            />
          </div>

          <div className="relative flex items-center">
            <SlidersHorizontal className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-zinc-400" />
            <select
              value={sort}
              onChange={(e) =>
                setSort(
                  e.target.value as
                    | "newest"
                    | "popular"
                    | "favorites"
                    | "playtime"
                    | "rating"
                )
              }
              aria-label="Sắp xếp game"
              className="rounded-xl border border-white/10 bg-obsidian-900 py-2 pl-8 pr-3 text-xs font-medium text-zinc-100 outline-none transition focus:border-limeplay-500/60"
            >
              <option value="newest">Mới nhất</option>
              <option value="popular">Lượt chơi nhiều nhất</option>
              <option value="favorites">Yêu thích nhiều nhất</option>
              <option value="playtime">Giờ chơi nhiều nhất</option>
              <option value="rating">Đánh giá cao</option>
            </select>
          </div>
        </div>
      </div>

      {/* Animated Category Chips */}
      <div className="flex flex-wrap gap-2">
        {allCategories.map((cat) => {
          const isActive = category === cat;
          return (
            <motion.button
              key={cat}
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 450, damping: 28 }}
              onClick={() => setCategory(cat)}
              aria-pressed={isActive}
              className={`relative rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                isActive
                  ? "border-limeplay-500 text-obsidian-950"
                  : "border-white/[0.09] bg-obsidian-900/80 text-zinc-300 hover:border-white/25 hover:bg-white/[0.06] hover:text-white"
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
            </motion.button>
          );
        })}
      </div>

      {/* Animated Grid */}
      {filtered.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-2xl border border-dashed border-white/15 bg-obsidian-900/50 py-16 text-center text-sm text-zinc-400"
        >
          Không tìm thấy game nào phù hợp với bộ lọc hiện tại.
        </motion.div>
      ) : (
        <motion.div layout className={`grid gap-5 ${gridColsClass}`}>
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
