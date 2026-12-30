import { NextResponse } from "next/server";
import { listGames } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") ?? undefined;
  const search = searchParams.get("search") ?? undefined;
  const sortParam = searchParams.get("sort");
  const sort =
    sortParam === "popular" ||
    sortParam === "favorites" ||
    sortParam === "playtime" ||
    sortParam === "rating"
      ? sortParam
      : "newest";

  const games = await listGames({ category, search, sort });
  return NextResponse.json({ games });
}
