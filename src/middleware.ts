import { defineMiddleware } from "astro:middleware";
import { randomBytes } from "node:crypto";
import { auth } from "./lib/auth";
import { SESSION_COOKIE_NAME } from "./lib/auth/cookie";
import {
  isAdminArea,
  isProtectedPath,
  isSameOrigin,
  isStateChangingMethod,
  isUnderSegment,
  safeNextPath,
} from "./lib/admin/middleware-helpers";

function withAdminHeaders(response: Response): Response {
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "same-origin");
  response.headers.set("X-Content-Type-Options", "nosniff");
  return response;
}

/**
 * Report-only for now: the site's own inline <script> tags (nonced below)
 * and the Google Maps embed are already accounted for, but this hasn't
 * been observed against real traffic yet. See DEPLOYMENT.md's first-deploy
 * checklist for what to check in the browser console before switching this
 * to an enforcing Content-Security-Policy.
 */
function buildCspReportOnly(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    // Inline style="" attributes (aspect-ratio boxes, decorative animation
    // delays) are load-bearing here — nonces don't apply cleanly to style
    // attributes across browsers, so this stays 'unsafe-inline' by design.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self'",
    "frame-src 'self' https://www.google.com https://google.com",
    "connect-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join("; ");
}

function withPublicHeaders(response: Response, nonce: string): Response {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("Content-Security-Policy-Report-Only", buildCspReportOnly(nonce));
  return response;
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  if (!isAdminArea(pathname)) {
    const nonce = randomBytes(16).toString("base64");
    context.locals.cspNonce = nonce;
    const response = await next();
    return withPublicHeaders(response, nonce);
  }

  // CSRF: every state-changing request under /admin or /api/admin must
  // carry an Origin (or, failing that, Referer) that matches this site —
  // applies even to /admin/login's own POST, as defense in depth.
  if (isStateChangingMethod(context.request.method)) {
    const originHeader = context.request.headers.get("origin") ?? context.request.headers.get("referer");
    if (!isSameOrigin(originHeader, context.url.origin)) {
      return withAdminHeaders(new Response("Forbidden: cross-origin request rejected.", { status: 403 }));
    }
  }

  const token = context.cookies.get(SESSION_COOKIE_NAME)?.value ?? null;
  const session = token ? await auth.readSession(token) : null;
  context.locals.session = session;

  if (isProtectedPath(pathname) && !session) {
    if (isUnderSegment(pathname, "/api/admin")) {
      return withAdminHeaders(jsonResponse(401, { error: "Unauthorized" }));
    }
    const next_ = safeNextPath(`${pathname}${context.url.search}`);
    return withAdminHeaders(context.redirect(`/admin/login?next=${encodeURIComponent(next_)}`));
  }

  const response = await next();
  return withAdminHeaders(response);
});
