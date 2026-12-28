import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getGameById, toggleFavorite } from "@/lib/db";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để lưu game yêu thích." },
      { status: 401 }
    );
  }
  const { id } = await context.params;
  const game = await getGameById(id);
  if (!game) {
    return NextResponse.json({ error: "Không tìm thấy game." }, { status: 404 });
  }

  const result = await toggleFavorite(user.id, game.id);
  return NextResponse.json(result);
}
