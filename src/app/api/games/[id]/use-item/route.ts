import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { consumeInventoryItem } from "@/lib/db";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const body = (await request.json()) as { itemCode?: string };
  if (!body.itemCode) {
    return NextResponse.json({ error: "Thiếu mã vật phẩm." }, { status: 400 });
  }

  const result = await consumeInventoryItem(user.id, body.itemCode);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json(result);
}
