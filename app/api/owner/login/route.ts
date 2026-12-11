import { NextResponse } from "next/server";
import {
  OWNER_SESSION_COOKIE,
  OWNER_SESSION_SECONDS,
} from "@/lib/owner-auth";

function redirectToLogin(request: Request, error: string) {
  const url = new URL("/dashboard/login", request.url);
  url.searchParams.set("error", error);
  return NextResponse.redirect(url, 303);
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/x-www-form-urlencoded")) {
    return NextResponse.json({ error: "Submit the sign-in form to continue." }, { status: 415 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 2048) {
    return redirectToLogin(request, "request");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return redirectToLogin(request, "request");
  }

  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || typeof password !== "string" || email.length > 254 || password.length > 256) {
    return redirectToLogin(request, "request");
  }

  const backendUrl = (process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL)?.replace(/\/+$/, "");
  if (!backendUrl) {
    return redirectToLogin(request, "configuration");
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${backendUrl}/api/owner/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
  } catch (error) {
    console.error("Owner login backend request failed.", error);
    return redirectToLogin(request, "backend");
  }

  if (upstream.status === 401) return redirectToLogin(request, "credentials");
  if (!upstream.ok) return redirectToLogin(request, upstream.status === 503 ? "configuration" : "backend");

  const body = (await upstream.json().catch(() => null)) as { access_token?: unknown } | null;
  if (typeof body?.access_token !== "string" || !body.access_token) {
    return redirectToLogin(request, "backend");
  }

  const response = NextResponse.redirect(new URL("/dashboard", request.url), 303);
  response.cookies.set(OWNER_SESSION_COOKIE, body.access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: OWNER_SESSION_SECONDS,
  });
  return response;
}
