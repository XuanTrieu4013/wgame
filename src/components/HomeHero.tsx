"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Cloud, Play, Sparkles, Trophy, Zap } from "lucide-react";
import type { Game } from "@/types";

export function HomeHero({ featuredGame }: { featuredGame?: Game }) {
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
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-obsidian-900 p-6 sm:p-10"
    >
      {/* Ambient Higgsfield-inspired bottom lime glow + subtle dot grid */}
      <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" />
      <div
        className="pointer-events-none absolute -bottom-24 left-1/2 h-64 w-[85%] -translate-x-1/2 rounded-full opacity-30 blur-[90px]"
        style={{
          background:
            "radial-gradient(ellipse at center, #C6FF00 0%, #65A30D 45%, transparent 75%)",
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.08 }}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-1.5 text-xs font-semibold text-zinc-200 backdrop-blur-md"
        >
          <Sparkles className="h-3.5 w-3.5 text-limeplay-400" />
          Unity WebGL Instant Arcade
        </motion.div>

        <h1 className="mt-4 max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.1]">
          CHƠI GAME WEBGL TRỰC TIẾP{" "}
          <span className="bg-gradient-to-r from-limeplay-400 via-emerald-300 to-cyan-300 bg-clip-text text-transparent">
            KHÔNG CẦN CÀI ĐẶT
          </span>
        </h1>

        <p className="mt-3 max-w-xl text-sm text-zinc-400 sm:text-base">
          Khám phá kho game Unity WebGL tốc độ cao. Bấm chơi ngay trong trình duyệt, lưu Cloud Save và chinh phục bảng xếp hạng.
        </p>

        {/* 3 Feature cards row (inspired by Higgsfield Games hero) */}
        <div className="mt-8 grid w-full max-w-4xl grid-cols-1 gap-3 text-left sm:grid-cols-3">
          {highlights.map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14 + idx * 0.07 }}
              className="rounded-2xl border border-white/[0.08] bg-obsidian-950/75 p-4 backdrop-blur-md"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white/[0.07] font-mono text-[11px] font-bold text-zinc-400">
                  {item.step}
                </span>
                <item.icon className="h-4 w-4 text-limeplay-400" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-white">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">{item.desc}</p>
            </motion.div>
          ))}
        </div>

        {featuredGame && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="mt-7 flex flex-wrap items-center justify-center gap-3"
          >
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
              <Link
                href={`/games/${featuredGame.slug}`}
                className="inline-flex items-center gap-2 rounded-full bg-limeplay-500 px-6 py-3 text-sm font-extrabold text-obsidian-950 shadow-[0_0_28px_rgba(198,255,0,0.3)] transition hover:bg-limeplay-400"
              >
                <Play className="h-4 w-4 fill-current" />
                Chơi ngay: {featuredGame.title}
              </Link>
            </motion.div>
          </motion.div>
        )}
      </div>
    </motion.section>
  );
}
