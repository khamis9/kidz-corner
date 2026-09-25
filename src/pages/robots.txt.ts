import type { APIRoute } from "astro";
import { buildRobotsTxt } from "../lib/seo/robots";

export const GET: APIRoute = () => {
  return new Response(buildRobotsTxt(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
