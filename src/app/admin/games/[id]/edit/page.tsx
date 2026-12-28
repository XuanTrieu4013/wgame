import { notFound } from "next/navigation";
import { getGameById } from "@/lib/db";
import { AdminGameForm } from "@/components/AdminGameForm";

export const dynamic = "force-dynamic";

export default async function AdminEditGamePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const game = await getGameById(id);
  if (!game) notFound();

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-white">Chỉnh sửa: {game.title}</h2>
      <AdminGameForm initialGame={game} />
    </div>
  );
}
