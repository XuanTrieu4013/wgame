import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getGameById, listGameReviews, upsertReview } from "@/lib/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const reviews = await listGameReviews(id);
  return NextResponse.json({ reviews });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để đánh giá và bình luận." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const game = await getGameById(id);
  if (!game) {
    return NextResponse.json({ error: "Không tìm thấy game." }, { status: 404 });
  }

  const body = (await request.json()) as { rating?: number; comment?: string };
  const result = await upsertReview(
    game.id,
    user,
    Number(body.rating ?? 5),
    body.comment ?? ""
  );

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const reviews = await listGameReviews(game.id);
  return NextResponse.json({ review: result.review, reviews });
}
