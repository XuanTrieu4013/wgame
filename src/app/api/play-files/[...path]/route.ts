import { NextResponse } from "next/server";
import { readStorageFile } from "@/lib/storage";
import { getWebGLHeaders } from "@/lib/webgl-headers";

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!segments || segments.length === 0) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const file = await readStorageFile(segments);
  if (!file) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const headers = getWebGLHeaders(file.filePath);
  const resHeaders = new Headers();
  resHeaders.set("Content-Type", headers.contentType);
  resHeaders.set("Cache-Control", headers.cacheControl);
  resHeaders.set("CDN-Cache-Control", headers.cacheControl);
  if (headers.contentEncoding) {
    resHeaders.set("Content-Encoding", headers.contentEncoding);
  }

  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: resHeaders,
  });
}
