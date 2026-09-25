import type { APIRoute } from "astro";
import { repo } from "../lib/repo";
import { visibleToys } from "../lib/shop";
import { buildSitemapEntries, buildSitemapXml } from "../lib/seo/sitemap";

export const GET: APIRoute = async () => {
  const allToys = await repo.listToys();
  const toys = visibleToys(allToys, import.meta.env.PROD);
  const entries = buildSitemapEntries(toys.map((toy) => toy.slug));

  return new Response(buildSitemapXml(entries), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
