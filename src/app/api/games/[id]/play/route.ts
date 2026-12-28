import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getGameById, recordGamePlay } from "@/lib/db";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const game = await getGameById(id);
  if (!game) {
    return NextResponse.json({ error: "Không tìm thấy game." }, { status: 404 });
  }
  const user = await getCurrentUser();
  await recordGamePlay(game.id, user?.id);
  return NextResponse.json({ ok: true });
}
