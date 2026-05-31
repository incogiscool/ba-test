import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import { SESSION_SECRET } from "./config";

/**
 * Stateless token helpers — deliberately NOT `server-only` so the proxy can
 * verify a cookie signature without a DB hit. Uses only node:crypto.
 *
 * Cookie value format: `<rawToken>.<hmac>`.
 */

export function generateToken(): string {
  return randomBytes(32).toString("hex");
}

/** SHA-256 of the raw token — this is what we persist in the sessions table. */
export function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

function sign(rawToken: string): string {
  return createHmac("sha256", SESSION_SECRET).update(rawToken).digest("hex");
}

/** Produce the signed cookie value for a raw token. */
export function signToken(rawToken: string): string {
  return `${rawToken}.${sign(rawToken)}`;
}

/**
 * Verify a signed cookie value. Returns the raw token if the HMAC matches,
 * otherwise null. Does NOT check the database — that's the DAL's job.
 */
export function verifyToken(cookieValue: string | undefined): string | null {
  if (!cookieValue) return null;
  const dot = cookieValue.lastIndexOf(".");
  if (dot <= 0) return null;
  const rawToken = cookieValue.slice(0, dot);
  const signature = cookieValue.slice(dot + 1);
  const expected = sign(rawToken);
  const a = Buffer.from(signature, "hex");
  const b = Buffer.from(expected, "hex");
  if (a.length !== b.length) return null;
  return timingSafeEqual(a, b) ? rawToken : null;
}
