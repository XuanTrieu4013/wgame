import { listGames } from "@/lib/db";
import { HomeHero } from "@/components/HomeHero";
import { GameRankings } from "@/components/GameRankings";
import { GameCatalog } from "@/components/GameCatalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const games = await listGames({ sort: "newest" });
  const featuredGame =
    games.find((g) => !/^test(\b|[-_\s])/i.test(g.title.trim())) ?? games[0];

  return (
    <div className="space-y-8">
      <HomeHero featuredGame={featuredGame} />
      <GameRankings games={games} />
      <GameCatalog initialGames={games} />
    </div>
  );
}
