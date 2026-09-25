/**
 * True for a Google Maps "Share" link: either a short link (goo.gl or
 * maps.app.goo.gl, any path) or a full google.com/maps URL. Used both by
 * the SiteSettings schema (directions_url) and the settings form's
 * server-side validation, so the two can never drift apart.
 */
export function isValidDirectionsUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return false;

  if (url.hostname === "goo.gl" || url.hostname === "maps.app.goo.gl") return true;
  if (url.hostname === "google.com" || url.hostname === "www.google.com") {
    return url.pathname.startsWith("/maps");
  }
  return false;
}

/**
 * The link every "Get directions" button should use: the owner's own
 * Maps share link when set, otherwise a plain address-search URL built
 * from the business address — so the site always has *something* to link
 * to even before the owner pastes a directions link.
 */
export function buildDirectionsUrl(settings: { directions_url: string | null; address: string }): string {
  return settings.directions_url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`;
}
