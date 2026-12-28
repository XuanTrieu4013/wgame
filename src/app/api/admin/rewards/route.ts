import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  createAdminReward,
  deleteAdminReward,
  listRewards,
  toggleAdminReward,
} from "@/lib/db";
import type { RewardType } from "@/types";

async function ensureAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

export async function GET() {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Không có quyền quản trị." }, { status: 403 });
  }
  const rewards = await listRewards(true);
  return NextResponse.json({ rewards });
}

export async function POST(request: Request) {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Không có quyền quản trị." }, { status: 403 });
  }
  const body = (await request.json()) as {
    code?: string;
    title?: string;
    description?: string;
    type?: RewardType;
    pointsCost?: number;
    minLevel?: number;
    iconEmoji?: string;
    gameScope?: string;
    stock?: number | null;
  };
  if (!body.code?.trim() || !body.title?.trim()) {
    return NextResponse.json(
      { error: "Thiếu mã vật phẩm (code) hoặc tên quà." },
      { status: 400 }
    );
  }
  const result = await createAdminReward({
    code: body.code,
    title: body.title,
    description: body.description ?? "",
    type: body.type ?? "in_game_item",
    pointsCost: Number(body.pointsCost ?? 100),
    minLevel: Number(body.minLevel ?? 1),
    iconEmoji: body.iconEmoji ?? "🎁",
    gameScope: body.gameScope ?? "all",
    stock:
      body.stock !== undefined && body.stock !== null && String(body.stock) !== ""
        ? Number(body.stock)
        : null,
  });
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ reward: result.reward }, { status: 201 });
}

export async function PATCH(request: Request) {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Không có quyền quản trị." }, { status: 403 });
  }
  const body = (await request.json()) as { id?: string };
  if (!body.id) {
    return NextResponse.json({ error: "Thiếu id." }, { status: 400 });
  }
  const reward = await toggleAdminReward(body.id);
  if (!reward) {
    return NextResponse.json({ error: "Không tìm thấy quà." }, { status: 404 });
  }
  return NextResponse.json({ reward });
}

export async function DELETE(request: Request) {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Không có quyền quản trị." }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Thiếu id." }, { status: 400 });
  }
  const ok = await deleteAdminReward(id);
  if (!ok) {
    return NextResponse.json({ error: "Không tìm thấy quà." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
