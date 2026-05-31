import "server-only";

import { cookies } from "next/headers";
import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { sessions } from "@/lib/db/schema";
import { SESSION_COOKIE, SESSION_DURATION_MS, cookieOptions } from "./config";
import { generateToken, hashToken, signToken, verifyToken } from "./token";

/**
 * Create a session for a user: persist a hashed token row and set a signed
 * httpOnly cookie holding the raw token. Must be called from a Server Action
 * or Route Handler (it writes a cookie).
 */
export async function createSession(userId: string) {
  const rawToken = generateToken();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await db.insert(sessions).values({
    userId,
    tokenHash: hashToken(rawToken),
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, signToken(rawToken), cookieOptions(expiresAt));
}

/** Delete the current session (DB row + cookie). */
export async function destroySession() {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(SESSION_COOKIE)?.value;
  const rawToken = verifyToken(cookie);

  if (rawToken) {
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(rawToken)));
  }
  cookieStore.delete(SESSION_COOKIE);
}
