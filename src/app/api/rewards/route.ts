import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserWalletAndInventory, listRewards } from "@/lib/db";

export async function GET() {
  const [user, rewards] = await Promise.all([getCurrentUser(), listRewards(false)]);
  if (!user) {
    return NextResponse.json({
      rewards,
      wallet: null,
    });
  }
  const wallet = await getUserWalletAndInventory(user.id);
  return NextResponse.json({ rewards, wallet });
}
