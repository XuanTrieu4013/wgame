"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  Calendar,
  Camera,
  Check,
  Clock,
  Cloud,
  Copy,
  Edit3,
  Gamepad2,
  Heart,
  Image as ImageIcon,
  Loader2,
  Play,
  Trash2,
  Trophy,
  Upload,
  X,
} from "lucide-react";
import type { Game } from "@/types";
import { GameCard } from "./GameCard";

export interface ProfileStats {
  totalPlayTimeSeconds: number;
  totalPlays: number;
  gamesPlayedCount: number;
  favoritesCount: number;
  cloudSavesCount: number;
  bestScoresCount: number;
  level: number;
  xpCurrent: number;
  xpNext: number;
}

export interface ProfileHistoryItem {
  game: Game;
  playCount: number;
  playTimeSeconds: number;
  lastPlayedAt: string;
}

export interface ProfileCloudSaveItem {
  game: Game;
  updatedAt: string;
  sizeBytes: number;
  version: number;
}

export interface ProfileBestScoreItem {
  game: Game;
  score: number;
  rank: number;
  achievedAt: string;
}

interface Props {
  isOwner: boolean;
  initialTab?: TabKey;
  player: {
    id: string;
    email?: string;
    username: string;
    bio?: string;
    avatarUrl?: string;
    bannerUrl?: string;
    avatarColor?: string;
    role: string;
    createdAt: string;
  };
  stats: ProfileStats;
  history: ProfileHistoryItem[];
  favorites: Game[];
  bestScores: ProfileBestScoreItem[];
  cloudSaves?: ProfileCloudSaveItem[];
}

const AVATAR_COLORS = [
  "#C6FF00",
  "#38BDF8",
  "#A855F7",
  "#FB7185",
  "#F59E0B",
  "#10B981",
];

function formatPlayTime(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0 phút";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours} giờ ${minutes} phút`;
  if (minutes > 0) return `${minutes} phút ${seconds} giây`;
  return `${seconds} giây`;
}

function formatCompactHours(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0.0h";
  if (totalSeconds < 3600) {
    return `${Math.max(1, Math.round(totalSeconds / 60))}m`;
  }
  return `${(totalSeconds / 3600).toFixed(1)}h`;
}

type TabKey = "history" | "favorites" | "scores" | "cloud";

export function PlayerProfileClient({
  isOwner,
  initialTab = "history",
  player: initialPlayer,
  stats,
  history,
  favorites,
  bestScores,
  cloudSaves: initialCloudSaves = [],
}: Props) {
  const router = useRouter();
  const [player, setPlayer] = useState(initialPlayer);
  const [cloudSaves, setCloudSaves] = useState(initialCloudSaves);
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Edit modal state
  const [editing, setEditing] = useState(false);
  const [editUsername, setEditUsername] = useState(player.username);
  const [editBio, setEditBio] = useState(player.bio ?? "");
  const [editColor, setEditColor] = useState(player.avatarColor || "#C6FF00");
  const [editAvatarUrl, setEditAvatarUrl] = useState(player.avatarUrl ?? "");
  const [editBannerUrl, setEditBannerUrl] = useState(player.bannerUrl ?? "");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  async function handleImageUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "avatar" | "banner"
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setEditError(null);

    if (kind === "avatar") setUploadingAvatar(true);
    else setUploadingBanner(true);

    try {
      const form = new FormData();
      form.append("file", file);
      form.append("kind", kind);
      const res = await fetch("/api/profile/upload", {
        method: "POST",
        body: form,
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        setEditError(json.error ?? "Không thể tải ảnh lên.");
        return;
      }
      if (kind === "avatar") setEditAvatarUrl(json.url);
      else setEditBannerUrl(json.url);
    } catch {
      setEditError("Lỗi kết nối khi tải ảnh lên.");
    } finally {
      if (kind === "avatar") setUploadingAvatar(false);
      else setUploadingBanner(false);
    }
  }

  const maxGameSeconds = Math.max(
    1,
    ...history.map((h) => h.playTimeSeconds || 0)
  );

  const tabs: Array<{ key: TabKey; label: string; count: number; icon: typeof Clock }> = [
    { key: "history", label: "Game đã chơi & Giờ chơi", count: history.length, icon: Clock },
    { key: "favorites", label: "Yêu thích", count: favorites.length, icon: Heart },
    { key: "scores", label: "Bảng xếp hạng", count: bestScores.length, icon: Trophy },
    ...(isOwner
      ? [{ key: "cloud" as TabKey, label: "Cloud Save", count: cloudSaves.length, icon: Cloud }]
      : []),
  ];

  async function handleCopyShareLink() {
    const url = `${window.location.origin}/u/${encodeURIComponent(player.username)}`;
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setEditError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: editUsername,
          bio: editBio,
          avatarColor: editColor,
          avatarUrl: editAvatarUrl,
          bannerUrl: editBannerUrl,
        }),
      });
      const json = (await res.json()) as {
        user?: typeof player;
        error?: string;
      };
      if (!res.ok) {
        setEditError(json.error ?? "Không thể cập nhật hồ sơ.");
      } else if (json.user) {
        setPlayer(json.user);
        setEditing(false);
        router.refresh();
      }
    } catch {
      setEditError("Lỗi kết nối máy chủ.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleDeleteCloudSave(gameId: string, title: string) {
    if (!confirm(`Xóa dữ liệu Cloud Save của game "${title}"?`)) return;
    const res = await fetch(`/api/games/${gameId}/save`, { method: "DELETE" });
    if (res.ok) {
      setCloudSaves((prev) => prev.filter((c) => c.game.id !== gameId));
    }
  }

  const avatarColor = player.avatarColor || "#C6FF00";
  const initials = player.username.slice(0, 2).toUpperCase();

  return (
    <div className="space-y-8">
      {/* Gamer Profile Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-obsidian-900 p-6 sm:p-8"
      >
        {player.bannerUrl ? (
          <>
            <img
              src={player.bannerUrl}
              alt={`Ảnh nền của ${player.username}`}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian-950/95 via-obsidian-950/70 to-obsidian-950/40" />
          </>
        ) : (
          <>
            <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-45" />
            <div
              className="animate-ambient-float pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full blur-[90px]"
              style={{ background: avatarColor }}
            />
          </>
        )}

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            {/* Avatar */}
            <motion.div
              whileHover={{ scale: 1.06, rotate: -3 }}
              transition={{ type: "spring", stiffness: 360, damping: 22 }}
              className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-3xl border-2 border-white/20 text-2xl font-extrabold text-obsidian-950 shadow-xl"
              style={{
                backgroundColor: player.avatarUrl ? "#09090b" : avatarColor,
                boxShadow: `0 0 32px ${avatarColor}40`,
              }}
            >
              {player.avatarUrl ? (
                <img
                  src={player.avatarUrl}
                  alt={player.username}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </motion.div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {player.username}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-limeplay-500/30 bg-limeplay-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-limeplay-400 backdrop-blur-md">
                  <Award className="h-3.5 w-3.5" /> LV.{stats.level}
                </span>
                {player.role === "admin" && (
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase text-amber-400 backdrop-blur-md">
                    Admin
                  </span>
                )}
              </div>

              <p className="max-w-xl text-sm text-zinc-200">
                {player.bio || "Người chơi tại WGAME Unity WebGL Arcade."}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-300">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> Tham gia:{" "}
                  {new Date(player.createdAt).toLocaleDateString("vi-VN")}
                </span>
              </div>

              {/* XP Bar */}
              <div className="max-w-xs pt-1">
                <div className="mb-1 flex justify-between font-mono text-[10px] text-zinc-400">
                  <span>Kinh nghiệm Level {stats.level}</span>
                  <span>
                    {stats.xpCurrent}/{stats.xpNext} XP
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(stats.xpCurrent / stats.xpNext) * 100}%` }}
                    transition={{ duration: 0.7, ease: "easeOut" }}
                    className="h-full rounded-full bg-limeplay-500"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-obsidian-950 px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:border-white/25"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" /> Đã sao chép link
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Chia sẻ hồ sơ
                </>
              )}
            </motion.button>

            {isOwner && (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setEditing(true)}
                className="btn-sheen inline-flex items-center gap-1.5 rounded-full bg-limeplay-500 px-4 py-2 text-xs font-extrabold text-obsidian-950 transition hover:bg-limeplay-400"
              >
                <Edit3 className="h-3.5 w-3.5" /> Chỉnh sửa hồ sơ
              </motion.button>
            )}
          </div>
        </div>
      </motion.section>

      {/* 4 KPI Stat Cards (Midday-style monochrome) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <motion.div
          whileHover={{ y: -4 }}
          transition={{ type: "spring", stiffness: 360, damping: 24 }}
          className="rounded-2xl border border-white/[0.08] bg-obsidian-900 p-5 transition-colors hover:border-limeplay-500/35"
        >
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Tổng thời gian chơi</span>
            <Clock className="h-4 w-4 text-limeplay-400" />
          </div>
          <div className="mt-3 font-mono text-2xl font-bold text-white sm:text-3xl">
            {formatCompactHours(stats.totalPlayTimeSeconds)}
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">
            {formatPlayTime(stats.totalPlayTimeSeconds)}
          </p>
        </motion.div>

        <motion.div
          whileHover={{ y: -4 }}
          transition={{ type: "spring", stiffness: 360, damping: 24 }}
          className="rounded-2xl border border-white/[0.08] bg-obsidian-900 p-5 transition-colors hover:border-white/20"
        >
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Game đã chơi</span>
            <Gamepad2 className="h-4 w-4 text-zinc-400" />
          </div>
          <div className="mt-3 font-mono text-2xl font-bold text-white sm:text-3xl">
            {stats.gamesPlayedCount}
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">
            Tổng cộng {stats.totalPlays} lượt vào game
          </p>
        </motion.div>

        <motion.div
          whileHover={{ y: -4 }}
          transition={{ type: "spring", stiffness: 360, damping: 24 }}
          className="rounded-2xl border border-white/[0.08] bg-obsidian-900 p-5 transition-colors hover:border-amber-500/35"
        >
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Xếp hạng BXH</span>
            <Trophy className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-3 font-mono text-2xl font-bold text-white sm:text-3xl">
            {stats.bestScoresCount}
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">
            Game đã ghi danh điểm số
          </p>
        </motion.div>

        <motion.div
          whileHover={{ y: -4 }}
          transition={{ type: "spring", stiffness: 360, damping: 24 }}
          className="rounded-2xl border border-white/[0.08] bg-obsidian-900 p-5 transition-colors hover:border-rose-500/35"
        >
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Yêu thích & Save</span>
            <Heart className="h-4 w-4 text-rose-400" />
          </div>
          <div className="mt-3 font-mono text-2xl font-bold text-white sm:text-3xl">
            {stats.favoritesCount}
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">
            {stats.cloudSavesCount} bản Cloud Save đã đồng bộ
          </p>
        </motion.div>
      </div>

      {/* Animated Tab Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-white/[0.06] pb-3">
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                active ? "text-obsidian-950" : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="profileTabPill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-limeplay-500"
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">{tab.label}</span>
              <span
                className={`relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                  active ? "bg-obsidian-950/15 text-obsidian-950" : "bg-white/[0.06] text-zinc-400"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === "history" && (
          <motion.div
            key="history"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="space-y-3"
          >
            {history.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 bg-obsidian-900/40 py-14 text-center text-sm text-zinc-500">
                Chưa có lịch sử chơi game. Hãy vào chơi một game để hệ thống tự động ghi nhận giờ chơi!
              </div>
            ) : (
              history.map((item) => {
                const ratioPct = Math.max(
                  4,
                  Math.round(((item.playTimeSeconds || 0) / maxGameSeconds) * 100)
                );
                return (
                  <div
                    key={item.game.id}
                    className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-obsidian-900 p-4 transition hover:border-limeplay-500/35 sm:flex-row sm:items-center"
                  >
                    <img
                      src={item.game.thumbnailUrl || "/demo-thumb.svg"}
                      alt={item.game.title}
                      className="h-20 w-full rounded-xl object-cover sm:w-36"
                    />

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <Link
                            href={`/games/${item.game.slug}`}
                            className="text-base font-bold text-white hover:text-limeplay-400"
                          >
                            {item.game.title}
                          </Link>
                          <p className="text-xs text-zinc-400">
                            {item.game.category} • {item.playCount} lượt chơi • Lần cuối:{" "}
                            {new Date(item.lastPlayedAt).toLocaleString("vi-VN")}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-sm font-bold text-limeplay-400">
                            {formatPlayTime(item.playTimeSeconds)}
                          </div>
                          <div className="text-[11px] text-zinc-500">Thời gian đã chơi</div>
                        </div>
                      </div>

                      {/* Playtime proportion bar */}
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${ratioPct}%` }}
                          transition={{ duration: 0.6, ease: "easeOut" }}
                          className="h-full rounded-full bg-gradient-to-r from-limeplay-500 to-emerald-400"
                        />
                      </div>
                    </div>

                    <Link
                      href={`/games/${item.game.slug}`}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-limeplay-500 px-4 py-2 text-xs font-extrabold text-obsidian-950 transition hover:bg-limeplay-400"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" /> Chơi tiếp
                    </Link>
                  </div>
                );
              })
            )}
          </motion.div>
        )}

        {activeTab === "favorites" && (
          <motion.div
            key="favorites"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
          >
            {favorites.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 bg-obsidian-900/40 py-14 text-center text-sm text-zinc-500">
                Chưa có game yêu thích nào.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {favorites.map((game, idx) => (
                  <GameCard key={game.id} game={game} index={idx} />
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === "scores" && (
          <motion.div
            key="scores"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="grid grid-cols-1 gap-3 md:grid-cols-2"
          >
            {bestScores.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-white/10 bg-obsidian-900/40 py-14 text-center text-sm text-zinc-500">
                Chưa có điểm số nào trên bảng xếp hạng.
              </div>
            ) : (
              bestScores.map((item) => (
                <Link
                  key={item.game.id}
                  href={`/games/${item.game.slug}`}
                  className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-obsidian-900 p-4 transition hover:border-limeplay-500/40"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl font-mono text-sm font-extrabold ${
                        item.rank === 1
                          ? "bg-limeplay-500 text-obsidian-950"
                          : item.rank === 2
                          ? "bg-zinc-200 text-obsidian-950"
                          : item.rank === 3
                          ? "bg-amber-600 text-white"
                          : "bg-white/[0.07] text-zinc-300"
                      }`}
                    >
                      #{item.rank}
                    </span>
                    <div>
                      <h3 className="font-bold text-white">{item.game.title}</h3>
                      <p className="font-mono text-[11px] text-zinc-500">
                        Đạt ngày {new Date(item.achievedAt).toLocaleDateString("vi-VN")}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-lg font-extrabold text-limeplay-400">
                      {item.score.toLocaleString("vi-VN")}
                    </div>
                    <div className="text-[10px] uppercase text-zinc-500">Điểm cao nhất</div>
                  </div>
                </Link>
              ))
            )}
          </motion.div>
        )}

        {activeTab === "cloud" && isOwner && (
          <motion.div
            key="cloud"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="grid grid-cols-1 gap-3 md:grid-cols-2"
          >
            {cloudSaves.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-white/10 bg-obsidian-900/40 py-14 text-center text-sm text-zinc-500">
                Chưa có dữ liệu Cloud Save nào được đồng bộ.
              </div>
            ) : (
              cloudSaves.map((item) => (
                <div
                  key={item.game.id}
                  className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-obsidian-900 p-4"
                >
                  <div>
                    <Link
                      href={`/games/${item.game.slug}`}
                      className="font-bold text-white hover:text-limeplay-400"
                    >
                      {item.game.title}
                    </Link>
                    <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                      Bản lưu v{item.version} • {(item.sizeBytes / 1024).toFixed(1)} KB •{" "}
                      {new Date(item.updatedAt).toLocaleString("vi-VN")}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteCloudSave(item.game.id, item.game.title)}
                    className="rounded-lg border border-white/[0.08] bg-obsidian-950 p-2 text-zinc-400 transition hover:border-rose-500/50 hover:text-rose-400"
                    title="Xóa bản lưu Cloud Save"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Profile Modal */}
      <AnimatePresence>
        {editing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/10 bg-obsidian-900 p-6 shadow-2xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">Chỉnh sửa hồ sơ</h2>
                <button
                  onClick={() => setEditing(false)}
                  className="rounded-full p-1.5 text-zinc-400 hover:bg-white/[0.07] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                {/* Banner Image Picker */}
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                    <ImageIcon className="h-3.5 w-3.5 text-limeplay-400" />
                    Ảnh nền hồ sơ (Banner)
                  </label>
                  <div className="relative mb-2 h-24 w-full overflow-hidden rounded-2xl border border-white/10 bg-obsidian-950">
                    {editBannerUrl ? (
                      <img
                        src={editBannerUrl}
                        alt="Xem trước ảnh nền"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="bg-grid-pattern flex h-full w-full items-center justify-center text-xs text-zinc-500">
                        Chưa có ảnh nền
                      </div>
                    )}
                    <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-obsidian-950/90 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md transition hover:border-limeplay-500/50 hover:text-limeplay-400">
                        {uploadingBanner ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Upload className="h-3 w-3" />
                        )}
                        {uploadingBanner ? "Đang tải..." : "Tải ảnh nền"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="hidden"
                          disabled={uploadingBanner}
                          onChange={(e) => handleImageUpload(e, "banner")}
                        />
                      </label>
                      {editBannerUrl && (
                        <button
                          type="button"
                          onClick={() => setEditBannerUrl("")}
                          className="rounded-full border border-white/15 bg-obsidian-950/90 px-2.5 py-1 text-[11px] font-semibold text-rose-400 backdrop-blur-md hover:border-rose-500/40"
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={editBannerUrl}
                    onChange={(e) => setEditBannerUrl(e.target.value)}
                    placeholder="Hoặc dán URL ảnh nền (https://...)"
                    className="w-full rounded-xl border border-white/[0.08] bg-obsidian-950 px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-limeplay-500/60"
                  />
                </div>

                {/* Avatar Image Picker */}
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                    <Camera className="h-3.5 w-3.5 text-limeplay-400" />
                    Ảnh đại diện (Avatar)
                  </label>
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/15 text-base font-extrabold text-obsidian-950"
                      style={{
                        backgroundColor: editAvatarUrl ? "#09090b" : editColor,
                      }}
                    >
                      {editAvatarUrl ? (
                        <img
                          src={editAvatarUrl}
                          alt="Xem trước avatar"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        editUsername.slice(0, 2).toUpperCase() || initials
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-obsidian-950 px-3 py-1.5 text-xs font-semibold text-zinc-100 transition hover:border-limeplay-500/50 hover:text-limeplay-400">
                          {uploadingAvatar ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          {uploadingAvatar ? "Đang tải..." : "Tải ảnh đại diện"}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            className="hidden"
                            disabled={uploadingAvatar}
                            onChange={(e) => handleImageUpload(e, "avatar")}
                          />
                        </label>
                        {editAvatarUrl && (
                          <button
                            type="button"
                            onClick={() => setEditAvatarUrl("")}
                            className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold text-rose-400 hover:border-rose-500/40"
                          >
                            Gỡ ảnh
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={editAvatarUrl}
                        onChange={(e) => setEditAvatarUrl(e.target.value)}
                        placeholder="Hoặc dán URL ảnh đại diện (https://...)"
                        className="w-full rounded-xl border border-white/[0.08] bg-obsidian-950 px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-limeplay-500/60"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Tên hiển thị
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.08] bg-obsidian-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-limeplay-500/60"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Giới thiệu bản thân (Bio)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={240}
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    placeholder="Sở thích game của bạn..."
                    className="w-full rounded-xl border border-white/[0.08] bg-obsidian-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-limeplay-500/60"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-zinc-300">
                    Màu Avatar
                  </label>
                  <div className="flex gap-2.5">
                    {AVATAR_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setEditColor(color)}
                        className={`h-8 w-8 rounded-full transition ${
                          editColor === color
                            ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-obsidian-900"
                            : "opacity-75 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                {editError && (
                  <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                    {editError}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="rounded-full border border-white/10 px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="rounded-full bg-limeplay-500 px-5 py-2 text-xs font-extrabold text-obsidian-950 hover:bg-limeplay-400 disabled:opacity-50"
                  >
                    {savingProfile ? "Đang lưu..." : "Lưu thay đổi"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
