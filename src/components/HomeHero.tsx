"use client";

import Link from "next/link";
import { motion, useMotionTemplate, useMotionValue } from "framer-motion";
import { ArrowDown, Cloud, Play, Sparkles, Trophy, Zap } from "lucide-react";
import type { Game } from "@/types";

export function HomeHero({ featuredGame }: { featuredGame?: Game }) {
  const mouseX = useMotionValue(-300);
  const mouseY = useMotionValue(-300);
  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${mouseX}px ${mouseY}px, rgba(198, 255, 0, 0.11), transparent 75%)`;

  function handleMouseMove(e: React.MouseEvent<HTMLElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  }

  function handleMouseLeave() {
    mouseX.set(-300);
    mouseY.set(-300);
  }
  const highlights = [
    {
      step: "01",
      icon: Zap,
      title: "Chơi ngay không cài đặt",
      desc: "Mở game Unity WebGL trực tiếp trên trình duyệt — hỗ trợ cả khách vãng lai.",
    },
    {
      step: "02",
      icon: Cloud,
      title: "Đồng bộ Cloud Save",
      desc: "Đăng nhập để tự động lưu tiến độ chơi và tiếp tục trên mọi thiết bị.",
    },
    {
      step: "03",
      icon: Trophy,
      title: "Tranh Top Bảng xếp hạng",
      desc: "Ghi danh điểm số cao nhất theo thời gian thực ngay khi kết thúc ván chơi.",
    },
  ];

  return (
    <motion.section
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      initial={{ opacity: 0.92, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="group/hero relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-obsidian-900 p-5 sm:p-8"
    >
      {/* Interactive cursor spotlight + subtle dot grid + breathing neon glow */}
      <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" />
      <motion.div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/hero:opacity-100"
        style={{ background: spotlight }}
      />
      <div
        className="animate-ambient-breathe pointer-events-none absolute -bottom-24 left-1/2 h-56 w-[85%] rounded-full blur-[90px]"
        style={{
          background:
            "radial-gradient(ellipse at center, #C6FF00 0%, #65A30D 45%, transparent 75%)",
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center">
        <motion.div
          whileHover={{ scale: 1.04 }}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1 text-xs font-semibold text-zinc-100 backdrop-blur-md"
        >
          <Sparkles className="h-3.5 w-3.5 text-limeplay-400" />
          Unity WebGL Instant Arcade
        </motion.div>

        <h1 className="mt-3.5 max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.08]">
          CHƠI GAME WEBGL TRỰC TIẾP{" "}
          <span className="animate-gradient-x bg-gradient-to-r from-limeplay-400 via-emerald-300 to-cyan-300 bg-clip-text text-transparent">
            KHÔNG CẦN CÀI ĐẶT
          </span>
        </h1>

        <p className="mt-2.5 max-w-xl text-sm text-zinc-300 sm:text-base">
          Khám phá kho game Unity WebGL tốc độ cao. Bấm chơi ngay trong trình duyệt, lưu Cloud Save và chinh phục bảng xếp hạng.
        </p>

        {/* 3 Feature cards row */}
        <div className="mt-6 grid w-full max-w-4xl grid-cols-1 gap-3 text-left sm:grid-cols-3">
          {highlights.map((item) => (
            <motion.div
              key={item.step}
              whileHover={{ y: -4 }}
              transition={{ type: "spring", stiffness: 360, damping: 24 }}
              className="group/feat rounded-2xl border border-white/[0.1] bg-obsidian-950/80 p-3.5 backdrop-blur-md transition-colors hover:border-limeplay-500/40 hover:bg-obsidian-950/95 hover:shadow-[0_12px_32px_-14px_rgba(198,255,0,0.22)]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-white/[0.08] font-mono text-[11px] font-bold text-zinc-200 transition-colors group-hover/feat:border-limeplay-500/40 group-hover/feat:text-limeplay-400">
                  {item.step}
                </span>
                <item.icon className="h-4 w-4 text-limeplay-400 transition-transform duration-300 group-hover/feat:scale-110 group-hover/feat:-rotate-6" />
              </div>
              <h3 className="mt-2.5 text-sm font-bold text-white">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-300">{item.desc}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {featuredGame && (
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
              <Link
                href={`/games/${featuredGame.slug}`}
                className="btn-sheen inline-flex items-center gap-2 rounded-full bg-limeplay-500 px-6 py-2.5 text-sm font-extrabold text-obsidian-950 shadow-[0_0_28px_rgba(198,255,0,0.3)] transition hover:bg-limeplay-400 hover:shadow-[0_0_36px_rgba(198,255,0,0.45)]"
              >
                <Play className="h-4 w-4 fill-current" />
                Chơi ngay: {featuredGame.title}
              </Link>
            </motion.div>
          )}
          <motion.a
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.97 }}
            href="#catalog"
            className="group/btn inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-5 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-limeplay-500/40 hover:bg-white/[0.1]"
          >
            Khám phá kho game
            <ArrowDown className="h-4 w-4 text-limeplay-400 transition-transform duration-300 group-hover/btn:translate-y-0.5" />
          </motion.a>
        </div>
      </div>
    </motion.section>
  );
}
