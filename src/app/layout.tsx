import type { Metadata } from "next";
import Link from "next/link";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { getUserProfileData, getUserWalletAndInventory } from "@/lib/db";
import { Navbar } from "@/components/Navbar";
import { MotionProvider } from "@/components/MotionProvider";
import { PageTransition } from "@/components/PageTransition";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "WGAME — Unity WebGL Arcade",
  description:
    "Chơi game Unity WebGL trực tiếp trên trình duyệt, đồng bộ Cloud Save và tranh tài Bảng xếp hạng.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  const profileSummary = user
    ? await Promise.all([
        getUserProfileData(user.id),
        getUserWalletAndInventory(user.id),
      ]).then(([d, w]) => ({
        level: d.stats.level,
        totalPlayTimeSeconds: d.stats.totalPlayTimeSeconds,
        gamesPlayedCount: d.stats.gamesPlayedCount,
        points: w.points,
      }))
    : null;

  return (
    <html lang="vi" className={`dark ${jakarta.variable} ${mono.variable}`}>
      <body className="bg-obsidian-950 font-sans text-zinc-100 antialiased selection:bg-limeplay-500/30 selection:text-limeplay-400">
        <MotionProvider>
          <Navbar initialUser={user} initialSummary={profileSummary} />
          <main className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8">
            <PageTransition>{children}</PageTransition>
          </main>
          <footer className="mt-16 border-t border-white/[0.08] py-8">
            <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-4 px-4 text-xs text-zinc-400 sm:flex-row sm:px-6 lg:px-8">
              <div className="flex flex-col items-center gap-1 sm:items-start">
                <span className="font-bold text-zinc-200">WGAME Arcade</span>
                <span className="text-zinc-400">
                  Unity WebGL Instant Play • Cloud Save • Leaderboard
                </span>
              </div>
              <nav aria-label="Điều hướng chân trang" className="flex items-center gap-5 font-medium text-zinc-300">
                <Link href="/" className="transition hover:text-limeplay-400">
                  Khám phá
                </Link>
                <Link href="/rewards" className="transition hover:text-limeplay-400">
                  Đổi quà
                </Link>
                <Link href="/profile" className="transition hover:text-limeplay-400">
                  Hồ sơ
                </Link>
              </nav>
            </div>
          </footer>
        </MotionProvider>
      </body>
    </html>
  );
}
