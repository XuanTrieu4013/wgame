import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getPublicProfileByUsername } from "@/lib/db";
import { PlayerProfileClient } from "@/components/PlayerProfileClient";

export const dynamic = "force-dynamic";

export default async function PublicPlayerProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const decoded = decodeURIComponent(username);
  const publicData = await getPublicProfileByUsername(decoded);
  if (!publicData) notFound();

  const currentUser = await getCurrentUser();
  const isOwner = currentUser?.id === publicData.player.id;

  return (
    <PlayerProfileClient
      isOwner={isOwner}
      player={publicData.player}
      stats={publicData.stats}
      history={publicData.history}
      favorites={publicData.favorites}
      bestScores={publicData.bestScores}
    />
  );
}
