import { absoluteUrl } from "./site";

export interface SitemapEntry {
  path: string;
  /** ISO date (YYYY-MM-DD). Omitted when there's no real last-modified signal for that page — never fabricated. */
  lastmod?: string;
}

/** Every static public page, kept in one place so the sitemap and any future nav audit stay in sync. */
export const STATIC_PUBLIC_PAGES: readonly string[] = [
  "/",
  "/about",
  "/play-and-prices",
  "/shop",
  "/parties",
  "/events",
  "/gallery",
  "/contact",
];

/** Builds the full list of sitemap entries: every static page plus one per given toy slug. */
export function buildSitemapEntries(toySlugs: readonly string[]): SitemapEntry[] {
  return [
    ...STATIC_PUBLIC_PAGES.map((path) => ({ path })),
    ...toySlugs.map((slug) => ({ path: `/shop/${slug}` })),
  ];
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Renders sitemap entries as a sitemap.xml document. Every `<loc>` is absolute, built from SITE_URL. */
export function buildSitemapXml(entries: readonly SitemapEntry[]): string {
  const urls = entries
    .map((entry) => {
      const loc = `    <loc>${escapeXml(absoluteUrl(entry.path))}</loc>`;
      const lastmod = entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : "";
      return `  <url>\n${loc}${lastmod}\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
