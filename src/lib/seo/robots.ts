import { absoluteUrl } from "./site";

/** robots.txt: allow everything public, disallow the areas that are never meant to be indexed, point to the sitemap. */
export function buildRobotsTxt(): string {
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api",
    "Disallow: /uploads",
    "Disallow: /styleguide",
    "",
    `Sitemap: ${absoluteUrl("/sitemap.xml")}`,
    "",
  ].join("\n");
}
