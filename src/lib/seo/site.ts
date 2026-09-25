const DEFAULT_SITE_URL = "http://localhost:4321";

/**
 * The public origin this site is served from, e.g. "https://kidzcorner.ng"
 * (no trailing slash). Read from SITE_URL so canonical URLs, absolute
 * Open Graph/Twitter URLs, the sitemap and JSON-LD all agree, in dev and
 * in production alike. Falls back to the local dev server address.
 */
export function getSiteUrl(): string {
  const raw = import.meta.env.SITE_URL || DEFAULT_SITE_URL;
  return raw.replace(/\/+$/, "");
}

/** Resolves `pathname` (e.g. "/about") to an absolute URL under the site origin. */
export function absoluteUrl(pathname: string): string {
  const base = getSiteUrl();
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${base}${path}`;
}
