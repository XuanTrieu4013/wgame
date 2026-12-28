import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { getUserProfileData, getUserWalletAndInventory } from "@/lib/db";
import { Navbar } from "@/components/Navbar";
import { MotionProvider } from "@/components/MotionProvider";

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
            {children}
          </main>
          <footer className="mt-20 border-t border-white/[0.06] py-8">
            <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-3 px-4 text-xs text-zinc-500 sm:flex-row sm:px-6 lg:px-8">
              <span className="font-semibold text-zinc-400">WGAME Arcade</span>
              <span>Unity WebGL Instant Play • Cloud Save • Leaderboard</span>
            </div>
          </footer>
        </MotionProvider>
      </body>
    </html>
  );
}
