"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Gift, LayoutDashboard, ListVideo, PlusCircle, ShieldAlert } from "lucide-react";

const NAV_GROUPS = [
  {
    label: "STUDIO",
    items: [
      { href: "/admin", label: "Tổng quan", icon: LayoutDashboard, exact: true },
    ],
  },
  {
    label: "KHO GAME",
    items: [
      { href: "/admin/games", label: "Quản lý Game", icon: ListVideo, exact: true },
      { href: "/admin/games/new", label: "Đăng Game mới", icon: PlusCircle, exact: true },
    ],
  },
  {
    label: "CỘNG ĐỒNG",
    items: [
      { href: "/admin/rewards", label: "Quà tặng & Điểm", icon: Gift, exact: true },
      { href: "/admin/moderation", label: "Kiểm duyệt", icon: ShieldAlert, exact: true },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full shrink-0 lg:w-60">
      <div className="sticky top-24 space-y-6 rounded-2xl border border-white/[0.08] bg-obsidian-900 p-4">
        <div className="border-b border-white/[0.06] pb-3">
          <p className="text-xs font-extrabold uppercase tracking-widest text-limeplay-400">
            Admin Studio
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            Quản lý Unity WebGL Portal
          </p>
        </div>

        <nav className="space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-2.5 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                {group.label}
              </p>
              {group.items.map((item) => {
                const active = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? "text-white"
                        : "text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-100"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="adminSideActive"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl border border-white/10 bg-white/[0.07]"
                      />
                    )}
                    <Icon
                      className={`relative z-10 h-4 w-4 ${
                        active ? "text-limeplay-400" : "text-zinc-500"
                      }`}
                    />
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>
    </aside>
  );
}
