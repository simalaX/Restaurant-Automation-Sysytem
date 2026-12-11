import { NextResponse, type NextRequest } from "next/server";
import { isValidOwnerSession, OWNER_SESSION_COOKIE } from "./lib/owner-auth";

const LOGIN_PATH = "/dashboard/login";

export async function middleware(request: NextRequest) {
  const isLoggedIn = await isValidOwnerSession(request.cookies.get(OWNER_SESSION_COOKIE)?.value);

  if (request.nextUrl.pathname === LOGIN_PATH) {
    return isLoggedIn
      ? NextResponse.redirect(new URL("/dashboard", request.url))
      : NextResponse.next();
  }

  if (!isLoggedIn) {
    return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
