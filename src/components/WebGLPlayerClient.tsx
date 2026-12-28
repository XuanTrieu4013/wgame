"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Cloud,
  Heart,
  Keyboard,
  Maximize2,
  MessageSquare,
  Play,
  RotateCcw,
  Star,
  Trophy,
} from "lucide-react";
import type { Game, LeaderboardEntry, Review, User } from "@/types";

interface WalletBridgeSummary {
  level: number;
  points: number;
  inventory: Array<{ code: string; quantity: number }>;
}

interface Props {
  game: Game;
  playUrl: string;
  user: User | null;
  initialWallet?: WalletBridgeSummary | null;
  initialFavorited: boolean;
  initialLeaderboard: LeaderboardEntry[];
  initialReviews: Review[];
}

export function WebGLPlayerClient({
  game,
  playUrl,
  user,
  initialWallet = null,
  initialFavorited,
  initialLeaderboard,
  initialReviews,
}: Props) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);

  const [iframeKey, setIframeKey] = useState(0);
  const [favorited, setFavorited] = useState(initialFavorited);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(initialLeaderboard);
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [toast, setToast] = useState<string | null>(null);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [sessionSeconds, setSessionSeconds] = useState(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  useEffect(() => {
    fetch(`/api/games/${game.id}/play`, { method: "POST" }).catch(() => {});
  }, [game.id]);

  // Live playtime tracker (counts visible seconds, flushes every 30s & on unload)
  useEffect(() => {
    let unsent = 0;

    const flush = (useBeacon = false) => {
      if (unsent <= 0 || !user) return;
      const toSend = unsent;
      unsent = 0;
      const url = `/api/games/${game.id}/playtime`;
      const body = JSON.stringify({ seconds: toSend });
      if (useBeacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
        const blob = new Blob([body], { type: "application/json" });
        navigator.sendBeacon(url, blob);
      } else {
        fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
        }).catch(() => {});
      }
    };

    const tickInterval = setInterval(() => {
      if (document.visibilityState === "visible") {
        unsent += 1;
        setSessionSeconds((s) => s + 1);
        if (unsent >= 30) {
          flush(false);
        }
      }
    }, 1000);

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        flush(true);
      }
    };
    const handleUnload = () => flush(true);

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("beforeunload", handleUnload);

    return () => {
      clearInterval(tickInterval);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("beforeunload", handleUnload);
      flush(true);
    };
  }, [game.id, user]);

  const sendInitPlayer = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      {
        source: "WGAME_HOST",
        type: "INIT_PLAYER",
        payload: user
          ? {
              isGuest: false,
              userId: user.id,
              username: user.username,
              level: initialWallet?.level ?? 1,
              points: initialWallet?.points ?? 0,
              inventory: initialWallet?.inventory ?? [],
            }
          : {
              isGuest: true,
              userId: null,
              username: "Khách vãng lai",
              level: 1,
              points: 0,
              inventory: [],
            },
      },
      "*"
    );
  }, [initialWallet, user]);

  useEffect(() => {
    async function handleMessage(event: MessageEvent) {
      const data = event.data;
      if (!data || typeof data !== "object" || data.source !== "WGAME_UNITY") {
        return;
      }

      if (data.type === "GAME_READY") {
        sendInitPlayer();
        return;
      }

      if (data.type === "LOAD_CLOUD_DATA") {
        if (!user) {
          iframeRef.current?.contentWindow?.postMessage(
            { source: "WGAME_HOST", type: "CLOUD_DATA_LOADED", payload: null },
            "*"
          );
          return;
        }
        try {
          const res = await fetch(`/api/games/${game.id}/save`);
          const json = (await res.json()) as {
            save?: { saveData?: Record<string, unknown> } | null;
          };
          iframeRef.current?.contentWindow?.postMessage(
            {
              source: "WGAME_HOST",
              type: "CLOUD_DATA_LOADED",
              payload: json.save?.saveData ?? null,
            },
            "*"
          );
        } catch {
          // ignore
        }
        return;
      }

      if (data.type === "SAVE_CLOUD_DATA") {
        if (!user) {
          showToast("Chế độ Khách — đăng nhập để đồng bộ Cloud Save.");
          return;
        }
        try {
          const res = await fetch(`/api/games/${game.id}/save`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ saveData: data.payload }),
          });
          if (res.ok) {
            showToast("Đã đồng bộ tiến độ lên Cloud Save!");
          } else {
            const err = (await res.json()) as { error?: string };
            showToast(err.error ?? "Không thể lưu Cloud Save.");
          }
        } catch {
          showToast("Lỗi kết nối khi lưu Cloud Save.");
        }
        return;
      }

      if (data.type === "SUBMIT_SCORE") {
        const score = Number(data.payload?.score);
        if (!user) {
          showToast(
            `Bạn đạt ${score.toLocaleString("vi-VN")} điểm! Đăng nhập để ghi danh Bảng xếp hạng.`
          );
          return;
        }
        try {
          const res = await fetch(`/api/games/${game.id}/leaderboard`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ score }),
          });
          const json = (await res.json()) as {
            entries?: LeaderboardEntry[];
            error?: string;
          };
          if (res.ok && json.entries) {
            setLeaderboard(json.entries);
            showToast(`Đã ghi nhận ${score.toLocaleString("vi-VN")} điểm lên Bảng xếp hạng!`);
          } else {
            showToast(json.error ?? "Không thể gửi điểm.");
          }
        } catch {
          showToast("Lỗi khi gửi điểm lên Bảng xếp hạng.");
        }
        return;
      }

      if (data.type === "EARN_POINTS") {
        const amount = Number(data.payload?.amount ?? 0);
        const reason = String(data.payload?.reason ?? "");
        if (!user) {
          showToast("Đăng nhập để nhận W-Points tích lũy từ game!");
          return;
        }
        try {
          const res = await fetch(`/api/games/${game.id}/earn-points`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ amount, reason }),
          });
          const json = (await res.json()) as {
            earned?: number;
            points?: number;
            error?: string;
          };
          if (res.ok && json.earned) {
            showToast(`+${json.earned} W-Points! (Tổng: ${json.points} W-PTS)`);
            iframeRef.current?.contentWindow?.postMessage(
              {
                source: "WGAME_HOST",
                type: "POINTS_UPDATED",
                payload: { points: json.points },
              },
              "*"
            );
          }
        } catch {
          // ignore
        }
        return;
      }

      if (data.type === "CONSUME_ITEM") {
        const itemCode = String(data.payload?.itemCode ?? "");
        if (!user || !itemCode) return;
        try {
          const res = await fetch(`/api/games/${game.id}/use-item`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ itemCode }),
          });
          const json = (await res.json()) as { remaining?: number; error?: string };
          if (res.ok) {
            showToast(`Đã sử dụng vật phẩm "${itemCode}" (còn x${json.remaining})`);
            iframeRef.current?.contentWindow?.postMessage(
              {
                source: "WGAME_HOST",
                type: "ITEM_CONSUMED",
                payload: { itemCode, remaining: json.remaining },
              },
              "*"
            );
          }
        } catch {
          // ignore
        }
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [game.id, sendInitPlayer, showToast, user]);

  function handleFullscreen() {
    const el = playerContainerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen().catch(() => {});
    }
  }

  async function handleToggleFavorite() {
    if (!user) {
      showToast("Vui lòng đăng nhập để lưu game yêu thích.");
      return;
    }
    const res = await fetch(`/api/games/${game.id}/favorite`, { method: "POST" });
    if (res.ok) {
      const json = (await res.json()) as { favorited: boolean };
      setFavorited(json.favorited);
      showToast(
        json.favorited ? "Đã thêm vào Game yêu thích!" : "Đã bỏ khỏi Game yêu thích."
      );
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSubmittingReview(true);
    setReviewError(null);

    try {
      const res = await fetch(`/api/games/${game.id}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      const json = (await res.json()) as { reviews?: Review[]; error?: string };
      if (!res.ok) {
        setReviewError(json.error ?? "Gửi đánh giá thất bại.");
      } else if (json.reviews) {
        setReviews(json.reviews);
        setComment("");
        showToast("Cảm ơn bạn đã gửi đánh giá!");
      }
    } catch {
      setReviewError("Lỗi kết nối.");
    } finally {
      setSubmittingReview(false);
    }
  }

  const aspectClass =
    game.aspectRatio === "9:16"
      ? "mx-auto max-w-md aspect-[9/16]"
      : game.aspectRatio === "4:3"
      ? "aspect-[4/3]"
      : game.aspectRatio === "1:1"
      ? "mx-auto max-w-2xl aspect-square"
      : "aspect-video";

  return (
    <div className="space-y-6">
      {/* Animated Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl border border-limeplay-500/30 bg-obsidian-900/95 px-4 py-3 text-sm font-medium text-white shadow-2xl backdrop-blur-xl"
          >
            <span className="h-2 w-2 rounded-full bg-limeplay-500" />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Breadcrumb back */}
      <Link
        href="/"
        className="group inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" /> Quay lại kho game
      </Link>

      {/* Theater Stage */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        ref={playerContainerRef}
        className="overflow-hidden rounded-[24px] border border-white/[0.08] bg-black shadow-[0_24px_80px_-24px_rgba(0,0,0,0.85)]"
      >
        <div className={`relative w-full ${aspectClass}`}>
          <iframe
            key={iframeKey}
            ref={iframeRef}
            src={playUrl}
            title={game.title}
            onLoad={sendInitPlayer}
            className="h-full w-full border-0"
            allow="autoplay; fullscreen; gamepad; pointer-lock"
            allowFullScreen
          />
        </div>

        {/* Theater Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] bg-obsidian-900 px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-bold text-white">{game.title}</h1>
              <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-300">
                {game.category}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
              <span className="font-mono">v{game.version}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Play className="h-3 w-3" /> {game.playCount.toLocaleString("vi-VN")} lượt chơi
              </span>
              <span>•</span>
              {user ? (
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <Cloud className="h-3.5 w-3.5" /> Cloud Save & BXH đang bật
                  <span className="ml-1 rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                    Phiên này: {String(Math.floor(sessionSeconds / 60)).padStart(2, "0")}:
                    {String(sessionSeconds % 60).padStart(2, "0")}
                  </span>
                </span>
              ) : (
                <Link
                  href="/auth"
                  className="font-medium text-limeplay-400 underline-offset-4 hover:underline"
                >
                  Đăng nhập để lưu Cloud Save & BXH
                </Link>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.94 }}
              onClick={handleToggleFavorite}
              className={`flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                favorited
                  ? "border-rose-500/40 bg-rose-500/15 text-rose-400"
                  : "border-white/10 bg-white/[0.04] text-zinc-200 hover:border-white/20"
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${favorited ? "fill-rose-400" : ""}`} />
              {favorited ? "Đã thích" : "Yêu thích"}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => setIframeKey((k) => k + 1)}
              className="group flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-white/20"
            >
              <RotateCcw className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-rotate-90" /> Tải lại
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleFullscreen}
              className="btn-sheen flex items-center gap-1.5 rounded-full bg-limeplay-500 px-4 py-2 text-xs font-extrabold text-obsidian-950 shadow-[0_0_20px_rgba(198,255,0,0.22)] transition hover:bg-limeplay-400"
            >
              <Maximize2 className="h-3.5 w-3.5" /> Toàn màn hình
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Info + Leaderboard Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl border border-white/[0.08] bg-obsidian-900 p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-white">Giới thiệu game</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-300">
              {game.description || game.shortDescription}
            </p>
            {game.controlsGuide && (
              <div className="rounded-xl border border-white/[0.06] bg-obsidian-950 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-limeplay-400">
                  <Keyboard className="h-3.5 w-3.5" />
                  Hướng dẫn điều khiển
                </h3>
                <p className="mt-1.5 whitespace-pre-line text-sm text-zinc-300">
                  {game.controlsGuide}
                </p>
              </div>
            )}
            {game.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {game.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-xs text-zinc-400"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </motion.section>

          {/* Reviews */}
          <section className="rounded-2xl border border-white/[0.08] bg-obsidian-900 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <MessageSquare className="h-4 w-4 text-limeplay-400" />
                Đánh giá & Bình luận ({reviews.length})
              </h2>
              <span className="flex items-center gap-1 rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1 text-xs font-bold text-amber-400">
                <Star className="h-3.5 w-3.5 fill-amber-400" />
                {game.avgRating > 0 ? game.avgRating.toFixed(1) : "Chưa có"}
              </span>
            </div>

            {user ? (
              <form
                onSubmit={handleSubmitReview}
                className="space-y-3 rounded-xl border border-white/[0.06] bg-obsidian-950 p-4"
              >
                <div className="flex items-center gap-1.5">
                  <span className="mr-1 text-xs font-medium text-zinc-400">Chấm điểm:</span>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <motion.button
                      key={star}
                      type="button"
                      whileHover={{ scale: 1.2 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setRating(star)}
                      className="p-0.5"
                    >
                      <Star
                        className={`h-5 w-5 transition-colors ${
                          star <= rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-zinc-700"
                        }`}
                      />
                    </motion.button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Chia sẻ cảm nhận của bạn về game này..."
                  className="w-full rounded-xl border border-white/[0.08] bg-obsidian-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-limeplay-500/60"
                />
                {reviewError && <p className="text-xs text-rose-400">{reviewError}</p>}
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-full bg-limeplay-500 px-5 py-2 text-xs font-extrabold text-obsidian-950 transition hover:bg-limeplay-400 disabled:opacity-50"
                >
                  {submittingReview ? "Đang gửi..." : "Gửi đánh giá"}
                </button>
              </form>
            ) : (
              <div className="rounded-xl border border-white/[0.06] bg-obsidian-950 p-4 text-sm text-zinc-400">
                <Link href="/auth" className="font-semibold text-limeplay-400 hover:underline">
                  Đăng nhập
                </Link>{" "}
                để chấm điểm và bình luận cho game này.
              </div>
            )}

            <div className="space-y-3">
              {reviews.length === 0 ? (
                <p className="text-sm text-zinc-500">Chưa có bình luận nào.</p>
              ) : (
                reviews.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-white/[0.06] bg-obsidian-950/70 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-white">
                        {r.username}
                      </span>
                      <span className="flex items-center gap-0.5 text-amber-400">
                        {Array.from({ length: r.rating }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                        ))}
                      </span>
                    </div>
                    {r.comment && (
                      <p className="mt-2 text-sm text-zinc-300">{r.comment}</p>
                    )}
                    <p className="mt-2 font-mono text-[11px] text-zinc-500">
                      {new Date(r.createdAt).toLocaleString("vi-VN")}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right Col: Leaderboard */}
        <aside className="h-fit rounded-2xl border border-white/[0.08] bg-obsidian-900 p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Trophy className="h-4 w-4 text-limeplay-400" />
              Bảng xếp hạng
            </h2>
            <span className="font-mono text-[11px] text-zinc-500">TOP 20</span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Cập nhật trực tiếp khi người chơi đăng nhập hoàn thành ván.
          </p>

          <div className="mt-4 space-y-2">
            {leaderboard.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 py-10 text-center text-xs text-zinc-500">
                Chưa có điểm số nào. Hãy là người đầu tiên!
              </p>
            ) : (
              leaderboard.map((entry) => {
                const isMe = user?.id === entry.userId;
                return (
                  <motion.div
                    key={entry.id}
                    layout
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm ${
                      isMe
                        ? "border border-limeplay-500/35 bg-limeplay-500/10"
                        : "border border-white/[0.05] bg-obsidian-950/80"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-bold ${
                          entry.rank === 1
                            ? "bg-limeplay-500 text-obsidian-950"
                            : entry.rank === 2
                            ? "bg-zinc-200 text-obsidian-950"
                            : entry.rank === 3
                            ? "bg-amber-600 text-white"
                            : "bg-white/[0.07] text-zinc-400"
                        }`}
                      >
                        {entry.rank}
                      </span>
                      <Link
                        href={`/u/${encodeURIComponent(entry.username)}`}
                        className="font-medium text-zinc-100 transition hover:text-limeplay-400"
                      >
                        {entry.username}
                        {isMe && (
                          <span className="ml-1.5 text-xs text-limeplay-400">(Bạn)</span>
                        )}
                      </Link>
                    </div>
                    <span className="font-mono font-bold text-limeplay-400">
                      {entry.score.toLocaleString("vi-VN")}
                    </span>
                  </motion.div>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
