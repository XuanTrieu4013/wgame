import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  deleteLeaderboardScore,
  listAllLeaderboardScores,
  listAllReviews,
  toggleReviewVisibility,
} from "@/lib/db";

async function ensureAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

export async function GET() {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Không có quyền quản trị." }, { status: 403 });
  }
  const [reviews, scores] = await Promise.all([
    listAllReviews(),
    listAllLeaderboardScores(),
  ]);
  return NextResponse.json({ reviews, scores });
}

export async function PATCH(request: Request) {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Không có quyền quản trị." }, { status: 403 });
  }
  const body = (await request.json()) as { action?: string; id?: string };
  if (body.action === "toggle_review" && body.id) {
    const review = await toggleReviewVisibility(body.id);
    if (!review) {
      return NextResponse.json({ error: "Không tìm thấy bình luận." }, { status: 404 });
    }
    return NextResponse.json({ review });
  }
  if (body.action === "delete_score" && body.id) {
    const ok = await deleteLeaderboardScore(body.id);
    if (!ok) {
      return NextResponse.json({ error: "Không tìm thấy điểm số." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Hành động không hợp lệ." }, { status: 400 });
}
