/**
 * The owner will paste either a raw Google Maps URL or the full
 * <iframe> embed snippet Google's "Share > Embed a map" gives them.
 * This extracts a safe embeddable src URL from either, restricted to
 * Google Maps hosts so the settings page can never be used to embed an
 * arbitrary iframe.
 */
export function extractMapsEmbedSrc(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let candidate = trimmed;
  const iframeMatch = trimmed.match(/<iframe[^>]*\ssrc=["']([^"']+)["']/i);
  if (iframeMatch) {
    candidate = iframeMatch[1];
  }

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.hostname !== "google.com" && url.hostname !== "www.google.com") return null;
  if (!url.pathname.startsWith("/maps")) return null;

  return url.toString();
}
