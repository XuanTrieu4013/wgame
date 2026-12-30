import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { saveProfileAsset } from "@/lib/storage";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

const ALLOWED_MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  try {
    const form = await request.formData();
    const file = form.get("file");
    const kindRaw = String(form.get("kind") ?? "avatar");
    const kind: "avatar" | "banner" = kindRaw === "banner" ? "banner" : "avatar";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Vui lòng chọn tệp ảnh hợp lệ." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_MIME_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ ảnh PNG, JPG, WEBP hoặc GIF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Ảnh vượt quá giới hạn 5MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const url = await saveProfileAsset(
      user.id,
      kind,
      ext,
      file.type,
      Buffer.from(arrayBuffer)
    );

    return NextResponse.json({ url });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Lỗi tải ảnh hồ sơ lên máy chủ.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
