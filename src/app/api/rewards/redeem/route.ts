import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserWalletAndInventory, redeemReward } from "@/lib/db";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để đổi quà." },
      { status: 401 }
    );
  }

  const body = (await request.json()) as { rewardId?: string };
  if (!body.rewardId) {
    return NextResponse.json({ error: "Thiếu rewardId." }, { status: 400 });
  }

  const result = await redeemReward(user.id, body.rewardId);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const wallet = await getUserWalletAndInventory(user.id);
  return NextResponse.json({ item: result.item, wallet });
}
