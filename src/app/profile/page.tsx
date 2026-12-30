import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getUserProfileData } from "@/lib/db";
import { PlayerProfileClient } from "@/components/PlayerProfileClient";

export const dynamic = "force-dynamic";

type TabKey = "history" | "favorites" | "scores" | "cloud";

function parseTab(raw?: string): TabKey {
  if (raw === "favorites" || raw === "scores" || raw === "cloud") return raw;
  return "history";
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth");

  const [{ tab }, data] = await Promise.all([
    searchParams,
    getUserProfileData(user.id),
  ]);

  const safePlayer = {
    id: user.id,
    username: user.username,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    bannerUrl: user.bannerUrl,
    avatarColor: user.avatarColor,
    role: user.role,
    createdAt: user.createdAt,
  };

  return (
    <PlayerProfileClient
      isOwner
      initialTab={parseTab(tab)}
      player={safePlayer}
      stats={data.stats}
      history={data.history}
      favorites={data.favorites}
      bestScores={data.bestScores}
      cloudSaves={data.cloudSaves}
    />
  );
}
