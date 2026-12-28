import { listAllLeaderboardScores, listAllReviews } from "@/lib/db";
import { AdminModerationClient } from "@/components/AdminModerationClient";

export const dynamic = "force-dynamic";

export default async function AdminModerationPage() {
  const [reviews, scores] = await Promise.all([
    listAllReviews(),
    listAllLeaderboardScores(),
  ]);

  return (
    <AdminModerationClient initialReviews={reviews} initialScores={scores} />
  );
}
