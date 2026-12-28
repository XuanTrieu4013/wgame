import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getGameById, getGameBySlug, isGameFavorited } from "@/lib/db";
import { getGamePlayUrl } from "@/lib/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const game = (await getGameBySlug(id)) ?? (await getGameById(id));
  if (!game) {
    return NextResponse.json({ error: "Không tìm thấy game." }, { status: 404 });
  }

  const user = await getCurrentUser();
  if (game.status !== "published" && user?.role !== "admin") {
    return NextResponse.json({ error: "Không tìm thấy game." }, { status: 404 });
  }

  const favorited = user ? await isGameFavorited(user.id, game.id) : false;
  const playUrl = getGamePlayUrl(game.storageBasePath, game.entryFile);

  return NextResponse.json({ game, favorited, playUrl });
}
