import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createUploadTarget } from "@/lib/storage";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Không có quyền quản trị." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      storageBasePath?: string;
      relativePath?: string;
    };
    if (!body.storageBasePath || !body.relativePath) {
      return NextResponse.json({ error: "Thiếu đường dẫn file." }, { status: 400 });
    }

    const target = await createUploadTarget(
      body.storageBasePath,
      body.relativePath
    );
    return NextResponse.json(target);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi tạo URL upload.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
