/**
 * Auth configuration shared by the session helpers and the proxy.
 * Intentionally free of `server-only` so the proxy (which runs in its own
 * context) and server modules can both import the constants.
 */

export const SESSION_COOKIE = "session";

/** Sessions live for 7 days; the cookie and DB row share this lifetime. */
export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Secret used to HMAC-sign the session cookie. A dev default keeps the demo
 * zero-config; override via SESSION_SECRET in .env.local for anything real.
 */
export const SESSION_SECRET =
  process.env.SESSION_SECRET || "dev-insecure-secret-change-me";

export function cookieOptions(expires: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  };
}
