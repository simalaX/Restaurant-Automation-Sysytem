import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { OWNER_SESSION_COOKIE } from "@/lib/owner-auth";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ path: string[] }> };

async function forward(request: NextRequest, { params }: RouteContext) {
  const { path: routePath } = await params;
  const backendUrl = (process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL)?.replace(/\/+$/, "");
  if (!backendUrl) {
    return NextResponse.json({ error: "The restaurant backend is not configured." }, { status: 503 });
  }
  if (!routePath.length || routePath[0] !== "api" || routePath.some((part) => part === "." || part === "..")) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const path = routePath.map((part) => encodeURIComponent(part)).join("/");
  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  const token = (await cookies()).get(OWNER_SESSION_COOKIE)?.value;
  if (token) headers.set("authorization", `Bearer ${token}`);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  let upstream: Response;
  try {
    upstream = await fetch(`${backendUrl}/${path}${request.nextUrl.search}`, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      cache: "no-store",
    });
  } catch (error) {
    console.error("Restaurant backend request failed", {
      backendUrl,
      path,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "The restaurant backend is unavailable. Start the API server and try again." },
      { status: 503 },
    );
  }
  const body = upstream.status === 204 ? null : await upstream.arrayBuffer();
  return new NextResponse(body, {
    status: upstream.status,
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "application/json",
      "cache-control": "no-store",
    },
  });
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const DELETE = forward;
