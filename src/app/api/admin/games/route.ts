import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createGame, listGames } from "@/lib/db";
import type { AspectRatio, GameStatus } from "@/types";

async function ensureAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

export async function GET() {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Không có quyền quản trị." }, { status: 403 });
  }
  const games = await listGames({ includeAllStatuses: true, sort: "newest" });
  return NextResponse.json({ games });
}

export async function POST(request: Request) {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Không có quyền quản trị." }, { status: 403 });
  }

  const body = (await request.json()) as {
    title?: string;
    slug?: string;
    shortDescription?: string;
    description?: string;
    controlsGuide?: string;
    category?: string;
    tags?: string[];
    thumbnailUrl?: string;
    storageBasePath?: string;
    entryFile?: string;
    version?: string;
    aspectRatio?: AspectRatio;
    status?: GameStatus;
    maxScoreLimit?: number | null;
  };

  if (!body.title?.trim() || !body.slug?.trim() || !body.storageBasePath?.trim()) {
    return NextResponse.json(
      { error: "Thiếu tên game, slug hoặc đường dẫn bản build." },
      { status: 400 }
    );
  }

  const result = await createGame({
    title: body.title.trim(),
    slug: body.slug.trim(),
    shortDescription: body.shortDescription?.trim() ?? "",
    description: body.description?.trim() ?? "",
    controlsGuide: body.controlsGuide?.trim() ?? "",
    category: body.category?.trim() || "Action",
    tags: Array.isArray(body.tags) ? body.tags : [],
    thumbnailUrl: body.thumbnailUrl?.trim() || "/demo-thumb.svg",
    storageBasePath: body.storageBasePath.trim(),
    entryFile: body.entryFile?.trim() || "index.html",
    version: body.version?.trim() || "1.0.0",
    aspectRatio: body.aspectRatio || "16:9",
    status: body.status || "published",
    maxScoreLimit:
      body.maxScoreLimit !== undefined && body.maxScoreLimit !== null
        ? Number(body.maxScoreLimit)
        : null,
  });

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ game: result.game }, { status: 201 });
}
