import { NextResponse } from "next/server";

/** Public, unauthenticated health check. */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "tasklate",
    time: new Date().toISOString(),
  });
}
