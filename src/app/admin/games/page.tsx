import { listGames } from "@/lib/db";
import { AdminGamesTable } from "@/components/AdminGamesTable";

export const dynamic = "force-dynamic";

export default async function AdminGamesPage() {
  const games = await listGames({ includeAllStatuses: true, sort: "newest" });
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-white">Danh sách Game ({games.length})</h2>
      <AdminGamesTable initialGames={games} />
    </div>
  );
}
