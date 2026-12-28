import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { addPlayTime } from "@/lib/db";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: true, guest: true });
  }

  const { id } = await context.params;
  let seconds = 0;
  try {
    const body = (await request.json()) as { seconds?: number };
    seconds = Number(body.seconds ?? 0);
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  if (!Number.isFinite(seconds) || seconds <= 0) {
    return NextResponse.json({ ok: true, playTimeSeconds: 0 });
  }

  const result = await addPlayTime(user.id, id, seconds);
  return NextResponse.json({ ok: true, ...result });
}
