"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import {
  Award,
  ChevronDown,
  Clock,
  Cloud,
  Coins,
  Gamepad2,
  Gift,
  Heart,
  LogOut,
  Menu,
  Shield,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import type { User } from "@/types";
import { useEffect, useRef, useState } from "react";

interface ProfileSummary {
  level: number;
  totalPlayTimeSeconds: number;
  gamesPlayedCount: number;
  points: number;
}

function formatMiniPlayTime(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0 phút";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes} phút`;
  return `${totalSeconds} giây`;
}

export function Navbar({
  initialUser,
  initialSummary,
}: {
  initialUser: User | null;
  initialSummary?: ProfileSummary | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(initialUser);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

  // Keep user synced when server props change after router.refresh()
  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

  // Close dropdowns on route change
  useEffect(() => {
    setMenuOpen(false);
    setMobileNavOpen(false);
  }, [pathname]);

  // Close on click outside or Escape
  useEffect(() => {
    if (!menuOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  async function handleLogout() {
    setLoggingOut(true);
    setMenuOpen(false);
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setLoggingOut(false);
    router.push("/");
    router.refresh();
  }

  const navItems = [
    { href: "/", label: "Khám phá", active: pathname === "/" || pathname.startsWith("/games") },
    { href: "/rewards", label: "Đổi quà", active: pathname.startsWith("/rewards") },
    ...(user?.role === "admin"
      ? [{ href: "/admin", label: "Admin Studio", active: pathname.startsWith("/admin"), isAdmin: true }]
      : []),
  ];

  const profileShortcuts = [
    {
      href: "/profile?tab=history",
      label: "Game đã chơi & Giờ chơi",
      desc: "Lịch sử và tổng thời gian chơi",
      icon: Clock,
    },
    {
      href: "/profile?tab=favorites",
      label: "Game yêu thích",
      desc: "Danh sách game đã lưu",
      icon: Heart,
    },
    {
      href: "/profile?tab=scores",
      label: "Bảng xếp hạng",
      desc: "Điểm cao & thứ hạng của bạn",
      icon: Trophy,
    },
    {
      href: "/profile?tab=cloud",
      label: "Cloud Save",
      desc: "Quản lý tiến độ đồng bộ",
      icon: Cloud,
    },
    {
      href: "/rewards",
      label: "Cửa hàng Đổi quà & Kho đồ",
      desc: "Dùng W-Points đổi vật phẩm chung",
      icon: Gift,
    },
  ];

  const avatarColor = user?.avatarColor || "#C6FF00";
  const initials = user ? user.username.slice(0, 2).toUpperCase() : "";

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-obsidian-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="group flex items-center gap-2.5">
            <motion.span
              whileHover={{ scale: 1.06, rotate: -4 }}
              whileTap={{ scale: 0.96 }}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-limeplay-500 text-obsidian-950 shadow-[0_0_24px_rgba(198,255,0,0.28)]"
            >
              <Gamepad2 className="h-5 w-5 stroke-[2.4]" />
            </motion.span>
            <div className="flex flex-col leading-none">
              <span className="text-base font-extrabold tracking-tight text-white">
                WGAME
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                WebGL Arcade
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 sm:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  item.active
                    ? item.isAdmin
                      ? "text-limeplay-400"
                      : "text-white"
                    : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                <span className="relative z-10 flex items-center gap-1.5">
                  {item.isAdmin && <Shield className="h-3.5 w-3.5" />}
                  {item.label}
                </span>
                {item.active && (
                  <motion.span
                    layoutId="navActivePill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-lg border border-white/[0.08] bg-white/[0.06]"
                  />
                )}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              setMobileNavOpen((o) => !o);
              setMenuOpen(false);
            }}
            aria-expanded={mobileNavOpen}
            aria-label={mobileNavOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-obsidian-900 text-zinc-200 transition hover:border-limeplay-500/40 hover:text-white sm:hidden"
          >
            {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </motion.button>

          {user ? (
            <div ref={menuRef} className="relative">
              {/* Player Avatar Trigger */}
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className={`flex items-center gap-2 rounded-full border py-1 pl-1.5 pr-3 text-sm font-semibold transition ${
                  menuOpen
                    ? "border-limeplay-500/50 bg-obsidian-850 text-white"
                    : "border-white/[0.08] bg-obsidian-900 text-zinc-200 hover:border-white/20"
                }`}
              >
                <span
                  className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full text-[11px] font-extrabold text-obsidian-950"
                  style={{
                    backgroundColor: user.avatarUrl ? "#09090b" : avatarColor,
                  }}
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.username}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </span>
                <span className="hidden max-w-[110px] truncate sm:inline">
                  {user.username}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 ${
                    menuOpen ? "rotate-180 text-limeplay-400" : ""
                  }`}
                />
              </button>

              {/* Animated Dropdown Menu */}
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 mt-2.5 w-72 origin-top-right overflow-hidden rounded-2xl border border-white/10 bg-obsidian-900/95 p-2 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)] backdrop-blur-xl"
                  >
                    {/* Mini Gamer Profile Header */}
                    <Link
                      href="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-obsidian-950/90 p-3 transition hover:border-limeplay-500/40"
                    >
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl text-sm font-extrabold text-obsidian-950"
                        style={{
                          backgroundColor: user.avatarUrl ? "#09090b" : avatarColor,
                        }}
                      >
                        {user.avatarUrl ? (
                          <img
                            src={user.avatarUrl}
                            alt={user.username}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          initials
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-white">
                            {user.username}
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-limeplay-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-limeplay-400">
                            <Award className="h-2.5 w-2.5" />
                            LV.{initialSummary?.level ?? 1}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-400">
                          <span className="flex items-center gap-1 text-limeplay-400 font-bold">
                            <Coins className="h-3 w-3" />
                            {(initialSummary?.points ?? 0).toLocaleString("vi-VN")}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1 text-zinc-300">
                            <Clock className="h-3 w-3 text-zinc-400" />
                            {formatMiniPlayTime(initialSummary?.totalPlayTimeSeconds ?? 0)}
                          </span>
                        </div>
                      </div>
                    </Link>

                    {/* Quick Tab Shortcuts */}
                    <div className="mt-2 space-y-0.5">
                      <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                        Hồ sơ người chơi
                      </p>
                      {profileShortcuts.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMenuOpen(false)}
                            className="group flex items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-white/[0.06]"
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-obsidian-950 text-zinc-400 transition group-hover:border-limeplay-500/30 group-hover:text-limeplay-400">
                              <Icon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-zinc-100 group-hover:text-white">
                                {item.label}
                              </div>
                              <div className="truncate text-[11px] text-zinc-500">
                                {item.desc}
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>

                    {/* Admin Studio shortcut (for admins) */}
                    {user.role === "admin" && (
                      <div className="mt-2 border-t border-white/[0.06] pt-2">
                        <Link
                          href="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-limeplay-400 transition hover:bg-limeplay-500/10"
                        >
                          <Shield className="h-4 w-4" />
                          Mở Admin Studio
                        </Link>
                      </div>
                    )}

                    {/* Logout */}
                    <div className="mt-2 border-t border-white/[0.06] pt-2">
                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-zinc-400 transition hover:bg-rose-500/10 hover:text-rose-400"
                      >
                        <LogOut className="h-4 w-4" />
                        {loggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="hidden items-center gap-1.5 rounded-full border border-white/[0.07] bg-obsidian-900 px-3 py-1.5 text-xs text-zinc-400 md:inline-flex">
                <Sparkles className="h-3 w-3 text-limeplay-400" />
                Chế độ Khách
              </span>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link
                  href="/auth"
                  className="btn-sheen inline-flex items-center rounded-full bg-limeplay-500 px-4 py-2 text-xs font-bold text-obsidian-950 shadow-[0_0_20px_rgba(198,255,0,0.2)] transition hover:bg-limeplay-400"
                >
                  Đăng nhập
                </Link>
              </motion.div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <motion.nav
            aria-label="Điều hướng di động"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-white/[0.08] bg-obsidian-950/95 backdrop-blur-xl sm:hidden"
          >
            <div className="mx-auto flex max-w-[1360px] flex-col gap-1 px-4 py-3">
              {navItems.map((item, idx) => (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.18, delay: idx * 0.04 }}
                >
                  <Link
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      item.active
                        ? item.isAdmin
                          ? "border border-limeplay-500/30 bg-limeplay-500/10 text-limeplay-400"
                          : "border border-white/10 bg-white/[0.08] text-white"
                        : "text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                    }`}
                  >
                    {item.isAdmin && <Shield className="h-4 w-4" />}
                    {item.label}
                  </Link>
                </motion.div>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {/* Global Top Scroll Progress Bar */}
      <motion.div
        style={{ scaleX }}
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] origin-left bg-gradient-to-r from-limeplay-500 via-emerald-400 to-cyan-400"
      />
    </header>
  );
}
