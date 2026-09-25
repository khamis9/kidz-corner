import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { buildSitemapEntries, buildSitemapXml, STATIC_PUBLIC_PAGES } from "./sitemap";

beforeEach(() => {
  vi.stubEnv("SITE_URL", "https://kidzcorner.ng");
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("buildSitemapEntries", () => {
  it("includes every static public page", () => {
    const entries = buildSitemapEntries([]);
    const paths = entries.map((e) => e.path);
    for (const page of STATIC_PUBLIC_PAGES) {
      expect(paths).toContain(page);
    }
  });

  it("never includes admin, api, uploads or styleguide", () => {
    const entries = buildSitemapEntries([]);
    const paths = entries.map((e) => e.path);
    expect(paths.some((p) => p.startsWith("/admin"))).toBe(false);
    expect(paths.some((p) => p.startsWith("/api"))).toBe(false);
    expect(paths.some((p) => p.startsWith("/uploads"))).toBe(false);
    expect(paths).not.toContain("/styleguide");
  });

  it("adds one entry per toy slug", () => {
    const entries = buildSitemapEntries(["lego-farm", "wooden-blocks"]);
    const paths = entries.map((e) => e.path);
    expect(paths).toContain("/shop/lego-farm");
    expect(paths).toContain("/shop/wooden-blocks");
  });

  it("omits lastmod when not supplied", () => {
    const entries = buildSitemapEntries([]);
    expect(entries.every((e) => e.lastmod === undefined)).toBe(true);
  });
});

describe("buildSitemapXml", () => {
  it("renders absolute <loc> URLs from SITE_URL", () => {
    const xml = buildSitemapXml([{ path: "/about" }]);
    expect(xml).toContain("<loc>https://kidzcorner.ng/about</loc>");
  });

  it("is well-formed with the sitemap namespace", () => {
    const xml = buildSitemapXml([{ path: "/" }]);
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain("</urlset>");
  });

  it("includes lastmod only for entries that have one", () => {
    const xml = buildSitemapXml([{ path: "/a" }, { path: "/b", lastmod: "2026-01-15" }]);
    expect(xml).toContain("<lastmod>2026-01-15</lastmod>");
    const urlBlocks = xml.split("<url>");
    expect(urlBlocks[1]).not.toContain("<lastmod>");
  });

  it("escapes XML special characters in the path", () => {
    const xml = buildSitemapXml([{ path: "/shop/rock-&-roll" }]);
    expect(xml).toContain("&amp;");
    expect(xml).not.toContain("rock-&-roll");
  });
});
