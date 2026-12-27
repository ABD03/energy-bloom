import { NextRequest } from "next/server";

// TinyMCE lives on CloudFront, which sends no Cache-Control, so it is served
// from here to add one.
const EDITOR_ORIGIN = "https://dmx7z3ymn6n14.cloudfront.net/editor";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  if (path.some((part) => part === "..")) {
    return new Response(null, { status: 404 });
  }

  const res = await fetch(
    `${EDITOR_ORIGIN}/${path.map(encodeURIComponent).join("/")}`,
  );
  if (!res.ok) {
    // Don't let a missing or failed file be cached for 30 days.
    return new Response(null, {
      status: res.status,
      headers: { "Cache-Control": "no-store" },
    });
  }

  return new Response(res.body, {
    headers: {
      // 30 days. Set here rather than in next.config.ts so errors aren't cached.
      "Cache-Control": "public, max-age=2592000",
      "Content-Type":
        res.headers.get("content-type") || "application/octet-stream",
    },
  });
}
