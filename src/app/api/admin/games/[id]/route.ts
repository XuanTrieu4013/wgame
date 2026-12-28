import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { deleteGame, updateGame } from "@/lib/db";

async function ensureAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Không có quyền quản trị." }, { status: 403 });
  }
  const { id } = await context.params;
  const patch = await request.json();
  const result = await updateGame(id, patch);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ game: result.game });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Không có quyền quản trị." }, { status: 403 });
  }
  const { id } = await context.params;
  const ok = await deleteGame(id);
  if (!ok) {
    return NextResponse.json({ error: "Không tìm thấy game." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
