import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { claimDailyCheckIn, getUserWalletAndInventory } from "@/lib/db";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để điểm danh nhận thưởng." },
      { status: 401 }
    );
  }

  const result = await claimDailyCheckIn(user.id);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const wallet = await getUserWalletAndInventory(user.id);
  return NextResponse.json({ earned: result.earned, wallet });
}
