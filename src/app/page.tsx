import { listGames } from "@/lib/db";
import { HomeHero } from "@/components/HomeHero";
import { GameCatalog } from "@/components/GameCatalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const games = await listGames({ sort: "newest" });

  return (
    <div className="space-y-10">
      <HomeHero featuredGame={games[0]} />
      <GameCatalog initialGames={games} />
    </div>
  );
}
