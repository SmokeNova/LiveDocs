import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Liveness for uptime checks. Exempt from maintenance and touches no service. */
export function GET() {
  return NextResponse.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
