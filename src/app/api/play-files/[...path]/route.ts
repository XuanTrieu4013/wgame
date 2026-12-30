import { NextResponse } from "next/server";
import { getSupabasePublicFileUrl, readStorageFile } from "@/lib/storage";
import { getWebGLHeaders } from "@/lib/webgl-headers";

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!segments || segments.length === 0) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const joined = segments.join("/");
  const headers = getWebGLHeaders(joined);
  const lower = joined.toLowerCase();
  const isHtml = lower.endsWith(".html") || lower.endsWith(".htm");

  // For Supabase Storage, redirect non-HTML, uncompressed assets (e.g. large .wav/.png/.wasm/.data)
  // straight to Supabase Public CDN to bypass Vercel's 4.5MB serverless response payload limit.
  if (!isHtml && !headers.contentEncoding) {
    const publicUrl = getSupabasePublicFileUrl(segments);
    if (publicUrl) {
      return NextResponse.redirect(publicUrl, {
        status: 307,
        headers: {
          "Cache-Control": "public, max-age=3600",
        },
      });
    }
  }

  const file = await readStorageFile(segments);
  if (!file) {
    return new NextResponse("Not Found", { status: 404 });
  }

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
