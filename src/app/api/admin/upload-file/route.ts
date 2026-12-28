import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { saveLocalStorageFile } from "@/lib/storage";

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Không có quyền quản trị." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key");
  if (!key) {
    return NextResponse.json({ error: "Thiếu storage key." }, { status: 400 });
  }

  try {
    const arrayBuffer = await request.arrayBuffer();
    await saveLocalStorageFile(key, Buffer.from(arrayBuffer));
    return NextResponse.json({ ok: true, key });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi lưu file.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
