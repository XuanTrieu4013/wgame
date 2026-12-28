import { NextResponse } from "next/server";
import { registerUser } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      username?: string;
      password?: string;
    };

    const result = await registerUser(
      body.email ?? "",
      body.username ?? "",
      body.password ?? ""
    );

    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error ?? "Đăng ký thất bại." },
        { status: 400 }
      );
    }

    await setSessionCookie(result.user.id);
    return NextResponse.json({ user: result.user }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Lỗi đăng ký tài khoản." }, { status: 500 });
  }
}
