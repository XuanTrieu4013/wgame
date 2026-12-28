import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import {
  getGameBySlug,
  getGameLeaderboard,
  getUserWalletAndInventory,
  isGameFavorited,
  listGameReviews,
} from "@/lib/db";
import { getGamePlayUrl } from "@/lib/storage";
import { WebGLPlayerClient } from "@/components/WebGLPlayerClient";

export const dynamic = "force-dynamic";

export default async function GamePlayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = await getGameBySlug(slug);
  if (!game) notFound();

  const user = await getCurrentUser();
  if (game.status !== "published" && user?.role !== "admin") {
    notFound();
  }

  const [favorited, leaderboard, reviews, wallet] = await Promise.all([
    user ? isGameFavorited(user.id, game.id) : Promise.resolve(false),
    getGameLeaderboard(game.id, 20),
    listGameReviews(game.id),
    user ? getUserWalletAndInventory(user.id) : Promise.resolve(null),
  ]);

  const playUrl = getGamePlayUrl(game.storageBasePath, game.entryFile);

  return (
    <WebGLPlayerClient
      game={game}
      playUrl={playUrl}
      user={user}
      initialWallet={
        wallet
          ? {
              level: wallet.level,
              points: wallet.points,
              inventory: wallet.inventory.map((i) => ({
                code: i.code,
                quantity: i.quantity,
              })),
            }
          : null
      }
      initialFavorited={favorited}
      initialLeaderboard={leaderboard}
      initialReviews={reviews}
    />
  );
}
