import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { OWNER_SESSION_COOKIE } from "@/lib/owner-auth";

export const dynamic = "force-dynamic";

type RouteContext = { params: { path: string[] } };

async function forward(request: NextRequest, { params }: RouteContext) {
  const backendUrl = (process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL)?.replace(/\/+$/, "");
  if (!backendUrl) {
    return NextResponse.json({ error: "The restaurant backend is not configured." }, { status: 503 });
  }
  if (!params.path.length || params.path[0] !== "api" || params.path.some((part) => part === "." || part === "..")) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const path = params.path.map((part) => encodeURIComponent(part)).join("/");
  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  const token = cookies().get(OWNER_SESSION_COOKIE)?.value;
  if (token) headers.set("authorization", `Bearer ${token}`);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const upstream = await fetch(`${backendUrl}/${path}${request.nextUrl.search}`, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    cache: "no-store",
  });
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
