import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { MAINTENANCE_MESSAGE } from "@/modules/maintenance/constants";
import { maintenanceDecision } from "@/modules/maintenance/utils/maintenance-routing";
import { getMaintenanceStatus } from "@/server/maintenance";

const PROTECTED = ["/articles", "/settings"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const decision = maintenanceDecision(pathname, request.method, await getMaintenanceStatus());
  if (decision.type === "redirect") return NextResponse.redirect(new URL(decision.to, request.url));
  if (decision.type === "refuse") {
    const error = { code: "MAINTENANCE", message: MAINTENANCE_MESSAGE };
    // Our API clients read `error`; Better Auth's client reads the top-level fields.
    return NextResponse.json(
      { ...error, error },
      { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "60" } },
    );
  }

  // Early redirects only: pages and mutations validate database sessions themselves.
  const signedIn = Boolean(getSessionCookie(request, { cookiePrefix: "livedocs" }));
  // The landing page is for visitors; people with a session go straight to their work.
  if (pathname === "/" && signedIn) return NextResponse.redirect(new URL("/articles", request.url));
  if (!signedIn && PROTECTED.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Everything but build assets and public files, so maintenance covers pages and APIs alike.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|brand/|landing/|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|txt|xml)$).*)",
  ],
};
