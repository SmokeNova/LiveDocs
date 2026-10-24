import { NextResponse } from "next/server";
import type { MaintenanceResponse } from "@/modules/maintenance/types";
import { getMaintenanceStatus } from "@/server/maintenance";

export const dynamic = "force-dynamic";

/** Polled by open tabs; answers during maintenance too. */
export async function GET() {
  const status = await getMaintenanceStatus();
  const body: MaintenanceResponse = {
    maintenance: status === "unknown" ? null : status === "enabled",
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}
