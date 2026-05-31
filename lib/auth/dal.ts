import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";

import { db } from "@/lib/db";
import { sessions, users } from "@/lib/db/schema";
import type { User } from "@/lib/db/schema";
import { SESSION_COOKIE } from "./config";
import { hashToken, verifyToken } from "./token";

export type SessionUser = Pick<User, "id" | "email" | "name" | "role">;

/**
 * The real authorization boundary. Reads the cookie, verifies the HMAC, then
 * looks the token hash up in the database and checks expiry.
 *
 * Wrapped in React `cache()` so multiple calls within one request (layout,
 * page, server action) share a single DB read. Returns null when unauthenticated.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const rawToken = verifyToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!rawToken) return null;

  const row = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.tokenHash, hashToken(rawToken)),
        gt(sessions.expiresAt, new Date()),
      ),
    )
    .limit(1);

  return row[0] ?? null;
});

/**
 * Use in pages/actions/handlers that require auth. Redirects to /login when
 * there is no valid session, otherwise returns the user.
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
