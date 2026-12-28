"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Gamepad2, LogIn, UserPlus } from "lucide-react";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { email, username, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        user?: { role: string };
        error?: string;
      };

      if (!res.ok) {
        setError(json.error ?? "Thao tác thất bại.");
        setLoading(false);
        return;
      }

      if (json.user?.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/");
      }
      router.refresh();
    } catch {
      setError("Lỗi kết nối máy chủ.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-10">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-obsidian-900 p-7 sm:p-8 shadow-2xl"
      >
        <div
          className="animate-ambient-breathe pointer-events-none absolute -top-20 left-1/2 h-40 w-72 rounded-full blur-[70px]"
          style={{ background: "#C6FF00" }}
        />

        <div className="relative z-10">
          <div className="mb-6 flex flex-col items-center text-center">
            <motion.div
              whileHover={{ scale: 1.08, rotate: -6 }}
              transition={{ type: "spring", stiffness: 360, damping: 20 }}
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-limeplay-500 text-obsidian-950 shadow-[0_0_24px_rgba(198,255,0,0.3)]"
            >
              <Gamepad2 className="h-6 w-6 stroke-[2.4]" />
            </motion.div>
            <h1 className="mt-4 text-xl font-extrabold text-white">
              {mode === "login" ? "Đăng nhập WGAME" : "Tạo tài khoản mới"}
            </h1>
            <p className="mt-1 text-xs text-zinc-400">
              Lưu game yêu thích, đồng bộ Cloud Save & tranh top Bảng xếp hạng
            </p>
          </div>

          {/* Animated Mode Switcher */}
          <div className="mb-6 grid grid-cols-2 rounded-full border border-white/[0.08] bg-obsidian-950 p-1">
            {(["login", "register"] as const).map((tab) => {
              const active = mode === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setMode(tab);
                    setError(null);
                  }}
                  className={`relative flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-colors ${
                    active ? "text-obsidian-950" : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="authTabPill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-limeplay-500"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    {tab === "login" ? (
                      <>
                        <LogIn className="h-3.5 w-3.5" /> Đăng nhập
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" /> Đăng ký
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence initial={false}>
              {mode === "register" && (
                <motion.div
                  key="username-field"
                  initial={{ opacity: 0, height: 0, y: -6 }}
                  animate={{ opacity: 1, height: "auto", y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Tên hiển thị (Username)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="VD: ProGamerVN"
                    className="w-full rounded-xl border border-white/[0.08] bg-obsidian-950 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-limeplay-500/60"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ban@example.com"
                className="w-full rounded-xl border border-white/[0.08] bg-obsidian-950 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-limeplay-500/60"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Mật khẩu
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/[0.08] bg-obsidian-950 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-limeplay-500/60"
              />
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={loading}
              className="btn-sheen w-full rounded-full bg-limeplay-500 py-3 text-sm font-extrabold text-obsidian-950 shadow-[0_0_24px_rgba(198,255,0,0.2)] transition hover:bg-limeplay-400 disabled:opacity-50"
            >
              {loading
                ? "Đang xử lý..."
                : mode === "login"
                ? "Đăng nhập"
                : "Tạo tài khoản"}
            </motion.button>
          </form>

          <div className="mt-6 rounded-2xl border border-white/[0.06] bg-obsidian-950 p-3.5 text-xs text-zinc-400 space-y-1">
            <p className="font-semibold text-zinc-300">Tài khoản thử nghiệm (Local):</p>
            <p>
              • <strong className="text-limeplay-400">Admin:</strong>{" "}
              <code className="font-mono text-zinc-200">admin@wgame.local</code> /{" "}
              <code className="font-mono text-zinc-200">admin123</code>
            </p>
            <p>
              • <strong className="text-zinc-200">Người chơi:</strong>{" "}
              <code className="font-mono text-zinc-200">player@wgame.local</code> /{" "}
              <code className="font-mono text-zinc-200">player123</code>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
