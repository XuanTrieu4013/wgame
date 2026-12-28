import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getGameLeaderboard, submitLeaderboardScore } from "@/lib/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const entries = await getGameLeaderboard(id, 20);
  return NextResponse.json({ entries });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Đăng nhập để ghi nhận điểm số lên Bảng xếp hạng." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const body = (await request.json()) as { score?: number };
  const result = await submitLeaderboardScore(id, user, Number(body.score));
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const entries = await getGameLeaderboard(id, 20);
  return NextResponse.json({ entry: result.entry, entries });
}
