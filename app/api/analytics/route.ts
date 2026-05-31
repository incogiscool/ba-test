import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/dal";
import { getAnalyticsForUser } from "@/lib/db/queries/analytics";

/** Auth-protected analytics JSON — the charts can refetch from here. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const analytics = await getAnalyticsForUser(user.id);
  return NextResponse.json(analytics);
}
