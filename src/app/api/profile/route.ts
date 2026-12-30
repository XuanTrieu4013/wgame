import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserProfileData, updateUserProfile } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }
  const profile = await getUserProfileData(user.id);
  return NextResponse.json({ user, ...profile });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      username?: string;
      bio?: string;
      avatarColor?: string;
      avatarUrl?: string;
      bannerUrl?: string;
    };
    const result = await updateUserProfile(user.id, body);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ user: result.user });
  } catch {
    return NextResponse.json({ error: "Lỗi cập nhật hồ sơ." }, { status: 500 });
  }
}
