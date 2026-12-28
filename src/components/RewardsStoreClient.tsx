"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  Backpack,
  CalendarCheck,
  Check,
  Coins,
  Copy,
  Gift,
  History,
  Lock,
  Sparkles,
} from "lucide-react";
import type { RewardItem, UserInventoryItem, WalletTransaction } from "@/types";

interface WalletState {
  points: number;
  level: number;
  checkedInToday: boolean;
  inventory: UserInventoryItem[];
  transactions: WalletTransaction[];
}

interface Props {
  isLoggedIn: boolean;
  initialRewards: RewardItem[];
  initialWallet: WalletState | null;
}

type StoreTab = "store" | "inventory" | "ledger";

const TYPE_LABELS: Record<RewardItem["type"], string> = {
  in_game_item: "Vật phẩm dùng chung mọi game",
  avatar_badge: "Danh hiệu hồ sơ",
  giftcode: "Mã quà tặng (Giftcode)",
};

export function RewardsStoreClient({
  isLoggedIn,
  initialRewards,
  initialWallet,
}: Props) {
  const router = useRouter();
  const [wallet, setWallet] = useState<WalletState | null>(initialWallet);
  const [tab, setTab] = useState<StoreTab>("store");
  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3500);
  }

  async function handleCheckIn() {
    if (!isLoggedIn) {
      router.push("/auth");
      return;
    }
    setCheckingIn(true);
    try {
      const res = await fetch("/api/rewards/checkin", { method: "POST" });
      const json = (await res.json()) as {
        earned?: number;
        wallet?: WalletState;
        error?: string;
      };
      if (!res.ok) {
        showToast(json.error ?? "Không thể điểm danh.");
      } else if (json.wallet) {
        setWallet(json.wallet);
        showToast(`Điểm danh thành công! +${json.earned} W-Points`);
        router.refresh();
      }
    } finally {
      setCheckingIn(false);
    }
  }

  async function handleRedeem(reward: RewardItem) {
    if (!isLoggedIn) {
      router.push("/auth");
      return;
    }
    setRedeemingId(reward.id);
    try {
      const res = await fetch("/api/rewards/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rewardId: reward.id }),
      });
      const json = (await res.json()) as {
        item?: UserInventoryItem;
        wallet?: WalletState;
        error?: string;
      };
      if (!res.ok) {
        showToast(json.error ?? "Đổi quà thất bại.");
      } else if (json.wallet) {
        setWallet(json.wallet);
        showToast(
          json.item?.claimedCode
            ? `Đổi thành công! Mã quà: ${json.item.claimedCode}`
            : `Đã đổi "${reward.title}" vào Kho đồ dùng chung!`
        );
        router.refresh();
      }
    } finally {
      setRedeemingId(null);
    }
  }

  async function handleCopyCode(code: string) {
    await navigator.clipboard.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  const tabs: Array<{ key: StoreTab; label: string; icon: typeof Gift; count?: number }> = [
    { key: "store", label: "Cửa hàng đổi quà", icon: Gift, count: initialRewards.length },
    ...(isLoggedIn
      ? [
          {
            key: "inventory" as StoreTab,
            label: "Kho đồ dùng chung",
            icon: Backpack,
            count: wallet?.inventory.length ?? 0,
          },
          {
            key: "ledger" as StoreTab,
            label: "Lịch sử W-Points",
            icon: History,
            count: wallet?.transactions.length ?? 0,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-8">
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl border border-limeplay-500/35 bg-obsidian-900/95 px-4 py-3 text-sm font-semibold text-white shadow-2xl backdrop-blur-xl"
          >
            <Sparkles className="h-4 w-4 text-limeplay-400" />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Wallet Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-obsidian-900 p-6 sm:p-8"
      >
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-45" />
        <div
          className="animate-ambient-float pointer-events-none absolute -bottom-24 right-10 h-56 w-80 rounded-full blur-[80px]"
          style={{ background: "#C6FF00" }}
        />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-limeplay-500/25 bg-limeplay-500/10 px-3 py-1 text-xs font-bold text-limeplay-400">
              <Coins className="h-3.5 w-3.5" /> Hệ sinh thái W-Points
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              Cửa hàng Đổi quà Chung
            </h1>
            <p className="max-w-xl text-sm text-zinc-400">
              Chơi game Unity WebGL, điểm danh hàng ngày để tích <strong className="text-white">W-Points</strong>. Vật phẩm đã đổi sẽ tự động đồng bộ vào mọi game trên cổng WGAME.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isLoggedIn && wallet ? (
              <>
                <div className="rounded-2xl border border-white/10 bg-obsidian-950/90 px-5 py-3.5">
                  <div className="text-[11px] font-medium text-zinc-400">Số dư hiện tại</div>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="font-mono text-2xl font-extrabold text-limeplay-400">
                      {wallet.points.toLocaleString("vi-VN")}
                    </span>
                    <span className="font-mono text-xs font-bold text-zinc-400">W-PTS</span>
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-zinc-400">
                    <Award className="h-3 w-3 text-limeplay-400" /> Cấp hiện tại: LV.{wallet.level}
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: wallet.checkedInToday ? 1 : 1.04 }}
                  whileTap={{ scale: wallet.checkedInToday ? 1 : 0.96 }}
                  disabled={wallet.checkedInToday || checkingIn}
                  onClick={handleCheckIn}
                  className={`inline-flex items-center gap-2 rounded-2xl px-5 py-4 text-xs font-extrabold transition ${
                    wallet.checkedInToday
                      ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                      : "btn-sheen bg-limeplay-500 text-obsidian-950 shadow-[0_0_24px_rgba(198,255,0,0.28)] hover:bg-limeplay-400"
                  }`}
                >
                  <CalendarCheck className="h-4 w-4" />
                  {wallet.checkedInToday
                    ? "Đã điểm danh hôm nay"
                    : checkingIn
                    ? "Đang nhận..."
                    : "Điểm danh (+50 W-PTS)"}
                </motion.button>
              </>
            ) : (
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link
                  href="/auth"
                  className="btn-sheen inline-block rounded-full bg-limeplay-500 px-6 py-3 text-sm font-extrabold text-obsidian-950 shadow-[0_0_24px_rgba(198,255,0,0.24)] transition hover:bg-limeplay-400"
                >
                  Đăng nhập để tích điểm & đổi quà
                </Link>
              </motion.div>
            )}
          </div>
        </div>
      </motion.section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/[0.06] pb-3">
        {tabs.map((t) => {
          const active = tab === t.key;
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                active ? "text-obsidian-950" : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="rewardsTabPill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-limeplay-500"
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">{t.label}</span>
              {t.count !== undefined && (
                <span
                  className={`relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? "bg-obsidian-950/15 text-obsidian-950" : "bg-white/[0.06] text-zinc-400"
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Store Tab */}
      <AnimatePresence mode="wait">
        {tab === "store" && (
          <motion.div
            key="store"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {initialRewards.map((reward, idx) => {
              const lockedByLevel = Boolean(wallet && wallet.level < reward.minLevel);
              const notEnoughPoints = Boolean(wallet && wallet.points < reward.pointsCost);
              const ownedQty =
                wallet?.inventory
                  .filter((i) => i.code === reward.code)
                  .reduce((s, i) => s + i.quantity, 0) ?? 0;

              return (
                <motion.div
                  key={reward.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.28,
                    delay: Math.min(idx * 0.04, 0.24),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  whileHover={{ y: -5 }}
                  className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-obsidian-900 p-5 transition-colors hover:border-limeplay-500/40 hover:shadow-[0_14px_36px_-16px_rgba(198,255,0,0.18)] will-change-transform"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-obsidian-950 text-2xl">
                        {reward.iconEmoji}
                      </span>
                      <div className="flex flex-col items-end gap-1">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                            lockedByLevel
                              ? "border border-amber-500/30 bg-amber-500/15 text-amber-400"
                              : "border border-white/10 bg-white/[0.05] text-zinc-300"
                          }`}
                        >
                          {lockedByLevel && <Lock className="h-2.5 w-2.5" />}
                          Yêu cầu LV.{reward.minLevel}
                        </span>
                        {ownedQty > 0 && (
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-400">
                            Đang có: x{ownedQty}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      {TYPE_LABELS[reward.type]}
                    </p>
                    <h3 className="mt-1 text-base font-bold text-white">{reward.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                      {reward.description}
                    </p>
                    <p className="mt-2 font-mono text-[10px] text-zinc-500">
                      Mã SDK: <code className="text-zinc-300">{reward.code}</code>
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4">
                    <div>
                      <div className="font-mono text-base font-extrabold text-limeplay-400">
                        {reward.pointsCost.toLocaleString("vi-VN")}
                      </div>
                      <div className="font-mono text-[10px] text-zinc-500">W-POINTS</div>
                    </div>

                    <button
                      type="button"
                      disabled={
                        redeemingId === reward.id ||
                        lockedByLevel ||
                        (isLoggedIn && notEnoughPoints)
                      }
                      onClick={() => handleRedeem(reward)}
                      className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                        lockedByLevel
                          ? "cursor-not-allowed border border-amber-500/20 bg-amber-500/10 text-amber-400/70"
                          : isLoggedIn && notEnoughPoints
                          ? "cursor-not-allowed border border-white/10 bg-white/[0.04] text-zinc-500"
                          : "bg-limeplay-500 text-obsidian-950 hover:bg-limeplay-400"
                      }`}
                    >
                      {redeemingId === reward.id
                        ? "Đang đổi..."
                        : lockedByLevel
                        ? `Cần LV.${reward.minLevel}`
                        : isLoggedIn && notEnoughPoints
                        ? "Thiếu điểm"
                        : "Đổi ngay"}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        {/* Inventory Tab */}
        {tab === "inventory" && wallet && (
          <motion.div
            key="inventory"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            {wallet.inventory.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-white/10 bg-obsidian-900/40 py-14 text-center text-sm text-zinc-500">
                Kho đồ của bạn đang trống. Hãy đổi vật phẩm ở tab Cửa hàng để dùng ngay trong game!
              </div>
            ) : (
              wallet.inventory.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-obsidian-900 p-4"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-obsidian-950 text-2xl">
                      {item.iconEmoji}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">{item.title}</h3>
                        <span className="rounded-full bg-limeplay-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-limeplay-400">
                          x{item.quantity}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-zinc-500">
                        SDK code: {item.code} • {new Date(item.acquiredAt).toLocaleDateString("vi-VN")}
                      </p>
                      {item.claimedCode && (
                        <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-limeplay-500/30 bg-obsidian-950 px-2.5 py-1 font-mono text-xs font-bold text-limeplay-400">
                          {item.claimedCode}
                          <button
                            onClick={() => handleCopyCode(item.claimedCode!)}
                            className="text-zinc-400 hover:text-white"
                            title="Sao chép mã"
                          >
                            {copiedCode === item.claimedCode ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </motion.div>
        )}

        {/* Wallet Ledger Tab */}
        {tab === "ledger" && wallet && (
          <motion.div
            key="ledger"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="overflow-hidden rounded-2xl border border-white/[0.08] bg-obsidian-900"
          >
            <div className="divide-y divide-white/[0.05]">
              {wallet.transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between px-5 py-3.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-zinc-100">{tx.reason}</p>
                    <p className="font-mono text-[11px] text-zinc-500">
                      {new Date(tx.createdAt).toLocaleString("vi-VN")}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-sm font-extrabold ${
                      tx.amount >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} W-PTS
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
