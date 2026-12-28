import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { deleteCloudSave, getCloudSave, upsertCloudSave } from "@/lib/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ save: null, guest: true });
  }
  const { id } = await context.params;
  const save = await getCloudSave(user.id, id);
  return NextResponse.json({ save });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Đăng nhập để lưu tiến độ Cloud Save." },
      { status: 401 }
    );
  }
  const { id } = await context.params;
  const body = (await request.json()) as { saveData?: Record<string, unknown> };
  if (!body.saveData || typeof body.saveData !== "object") {
    return NextResponse.json({ error: "Dữ liệu save không hợp lệ." }, { status: 400 });
  }

  const result = await upsertCloudSave(user.id, id, body.saveData);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ save: result.save });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }
  const { id } = await context.params;
  const ok = await deleteCloudSave(user.id, id);
  return NextResponse.json({ ok });
}
