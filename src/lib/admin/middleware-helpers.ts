const ADMIN_LOGIN_PATHS = new Set(["/admin/login", "/admin/login/"]);
const DEFAULT_NEXT_PATH = "/admin";
const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** Path-segment-aware prefix match: "/admin" matches "/admin" and "/admin/x", never "/administrator". */
export function isUnderSegment(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/** True for any /admin or /api/admin route that requires a session — everything except the login page itself. */
export function isProtectedPath(pathname: string): boolean {
  if (isUnderSegment(pathname, "/api/admin")) {
    return true;
  }
  if (!isUnderSegment(pathname, "/admin")) {
    return false;
  }
  return !ADMIN_LOGIN_PATHS.has(pathname);
}

/** True for the (rarer) admin/api-admin surface as a whole — used to decide whether to attach admin-only headers. */
export function isAdminArea(pathname: string): boolean {
  return isUnderSegment(pathname, "/admin") || isUnderSegment(pathname, "/api/admin");
}

export function isStateChangingMethod(method: string): boolean {
  return STATE_CHANGING_METHODS.has(method.toUpperCase());
}

/**
 * Only ever return a same-site relative path, defending against open
 * redirects: rejects absolute URLs (with a scheme), protocol-relative
 * URLs ("//evil.com"), and backslash tricks some browsers still resolve
 * as protocol-relative ("/\evil.com", "\\evil.com").
 */
export function safeNextPath(input: string | null | undefined): string {
  if (!input) {
    return DEFAULT_NEXT_PATH;
  }

  // Must start with exactly one "/" and not look like "//" or "/\".
  if (!input.startsWith("/") || input.startsWith("//") || input.startsWith("/\\") || input.startsWith("\\")) {
    return DEFAULT_NEXT_PATH;
  }

  // Reject anything zod/URL would parse as having its own scheme, e.g.
  // "/redirect?x=https://evil.com" is fine (that's just a query string on
  // OUR path), but "https://evil.com" or "javascript:alert(1)" must not
  // survive even if a caller forgot the leading-slash check above.
  try {
    const parsed = new URL(input, "http://localhost");
    if (parsed.origin !== "http://localhost") {
      return DEFAULT_NEXT_PATH;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return DEFAULT_NEXT_PATH;
  }
}

/**
 * Compares an Origin (preferred) or Referer header against the request's
 * own host, for CSRF protection on state-changing requests. Returns false
 * (reject) when the header is missing, malformed, or points elsewhere.
 */
export function isSameOrigin(headerValue: string | null | undefined, siteOrigin: string): boolean {
  if (!headerValue) {
    return false;
  }
  try {
    const headerOrigin = new URL(headerValue).host;
    const expectedHost = new URL(siteOrigin).host;
    return headerOrigin === expectedHost;
  } catch {
    return false;
  }
}
