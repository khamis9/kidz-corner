import type { AstroCookieSetOptions } from "astro";

export const SESSION_COOKIE_NAME = "admin_session";

const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days, matches local-auth's session lifetime

/** Shared so the login page (which sets the cookie) and middleware (which only reads its name) never drift apart. */
export function sessionCookieOptions(isProd: boolean): AstroCookieSetOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}
