import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (!getSessionCookie(request, { cookiePrefix: "livedocs" })) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(url);
  }
  // This is an early redirect only. Pages and mutations validate database sessions.
  return NextResponse.next();
}

export const config = { matcher: ["/articles/:path*", "/settings/:path*"] };
